// Pure parsers for the SEO collector's outside sources (unit-tested in tests/seo.test.ts):
// Google SERPs (Scrape Creators), Wayback CDX family timelines, Tranco ranks, and
// subdomain candidates.

/** "blog.hubspot.com" → "hubspot.com", "shop.example.co.uk" → "example.co.uk". */
export function registrable(host: string): string {
  const parts = host.toLowerCase().replace(/^www\./, "").replace(/\.$/, "").split(".");
  if (parts.length <= 2) return parts.join(".");
  const secondLevel = /^(co|com|org|net|ac|gov|edu)$/.test(parts[parts.length - 2]!) && parts[parts.length - 1]!.length === 2;
  return parts.slice(secondLevel ? -3 : -2).join(".");
}

const hostOf = (u: string): string | null => {
  try {
    return new URL(u).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
};

export interface RankCheck {
  query: string;
  /** 1-based position of the first result on the domain (or a subdomain); null = not in the results checked. */
  rank: number | null;
  url?: string;
  competitors: { domain: string; rank: number }[];
  resultsChecked: number;
}

/**
 * Scrape Creators /v1/google/search response → where the domain ranks. Response
 * shape is read defensively (`results[]` with title/url/description, as the site:
 * query uses); unverified fields fall back to common SERP-API names.
 */
export function parseRankings(res: any, query: string, domain: string): RankCheck {
  const raw: any[] = Array.isArray(res?.results) ? res.results : Array.isArray(res?.organic_results) ? res.organic_results : Array.isArray(res?.organic) ? res.organic : [];
  const site = registrable(domain);
  let rank: number | null = null;
  let url: string | undefined;
  const competitors = new Map<string, number>();
  let n = 0;
  for (const r of raw.slice(0, 20)) {
    const link = typeof r?.url === "string" ? r.url : typeof r?.link === "string" ? r.link : null;
    const host = link ? hostOf(link) : null;
    if (!host) continue;
    n++;
    const reg = registrable(host);
    if (reg === site) {
      if (rank == null) {
        rank = n;
        url = link!;
      }
      continue;
    }
    if (!competitors.has(reg)) competitors.set(reg, n);
  }
  return { query, rank, url, competitors: [...competitors.entries()].slice(0, 10).map(([d, r]) => ({ domain: d, rank: r })), resultsChecked: n };
}

/** Domains that rank across several head terms = the real SEO competitors. */
export function seoCompetitors(checks: RankCheck[], max = 8): { domain: string; queries: number; bestRank: number }[] {
  const PLATFORMS = /^(youtube|reddit|wikipedia|quora|medium|linkedin|facebook|instagram|tiktok|x|twitter|pinterest|amazon|google|apple)\./;
  const m = new Map<string, { queries: number; bestRank: number }>();
  for (const c of checks)
    for (const x of c.competitors) {
      if (PLATFORMS.test(x.domain)) continue;
      const o = m.get(x.domain) ?? { queries: 0, bestRank: 99 };
      o.queries++;
      o.bestRank = Math.min(o.bestRank, x.rank);
      m.set(x.domain, o);
    }
  return [...m.entries()]
    .map(([domain, o]) => ({ domain, ...o }))
    .sort((a, b) => b.queries - a.queries || a.bestRank - b.bestRank)
    .slice(0, max);
}

export interface FamilyTimeline {
  path: string;
  firstSeen?: string;
  points: { date: string; urls: number }[];
  /** Unique URLs in the CDX sample. */
  uniqueUrls: number;
  /** The CDX row limit was hit: counts are a floor (alphabetical sample). */
  capped: boolean;
  method?: string;
}

/**
 * Wayback CDX (`fl=timestamp,original&collapse=urlkey`, prefix match) → when a URL
 * family first appeared and how many distinct URLs had been archived by each year.
 */
export function parseCdx(json: unknown, path: string, limit = Infinity): FamilyTimeline {
  const rows = Array.isArray(json) ? (json as unknown[][]).filter(r => Array.isArray(r) && /^\d{8,14}$/.test(String(r[0]))) : [];
  const prefix = path.replace(/\/$/, "").toLowerCase();
  const first = new Map<string, string>();
  for (const r of rows) {
    const ts = String(r[0]);
    let p: string;
    try {
      const u = new URL(/^https?:\/\//i.test(String(r[1])) ? String(r[1]) : `http://${r[1]}`);
      p = decodeURIComponent(u.pathname).toLowerCase().replace(/\/+$/, "");
    } catch {
      continue;
    }
    if (p !== prefix && !p.startsWith(`${prefix}/`)) continue;
    const prev = first.get(p);
    if (!prev || ts < prev) first.set(p, ts);
  }
  const children = [...first.entries()].filter(([p]) => p.length > prefix.length + 1);
  const pool = children.length ? children : [...first.entries()];
  const stamps = pool.map(([, ts]) => ts).sort();
  const fmt = (ts: string) => `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`;
  const years = new Map<string, number>();
  for (const ts of stamps) years.set(ts.slice(0, 4), (years.get(ts.slice(0, 4)) ?? 0) + 1);
  let cum = 0;
  const points = [...years.entries()].sort().map(([y, n]) => ({ date: y, urls: (cum += n) }));
  return { path, firstSeen: stamps[0] ? fmt(stamps[0]) : undefined, points, uniqueUrls: pool.length, capped: rows.length >= limit };
}

export interface TrancoFacts {
  inTop1M: boolean;
  rank?: number;
  date?: string;
  /** Oldest rank in the returned window (~30 days). */
  rankThen?: number;
  dateThen?: string;
  best?: number;
  worst?: number;
  days: number;
}

/** tranco-list.eu /api/ranks/domain/{domain} → { ranks: [{ date, rank }], domain }. */
export function parseTranco(json: any): TrancoFacts | null {
  if (!json || !Array.isArray(json.ranks)) return null;
  const ranks = (json.ranks as any[])
    .map(r => ({ date: String(r?.date ?? ""), rank: Number(r?.rank) }))
    .filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r.date) && Number.isFinite(r.rank) && r.rank > 0)
    .sort((a, b) => b.date.localeCompare(a.date));
  if (!ranks.length) return { inTop1M: false, days: 0 };
  const last = ranks[ranks.length - 1]!;
  return {
    inTop1M: true,
    rank: ranks[0]!.rank,
    date: ranks[0]!.date,
    rankThen: last.rank,
    dateThen: last.date,
    best: Math.min(...ranks.map(r => r.rank)),
    worst: Math.max(...ranks.map(r => r.rank)),
    days: ranks.length,
  };
}

const CONTENT_SUBS = ["blog", "docs", "help", "support", "learn", "community"];
const NOT_CONTENT =
  /^(app|apps|my|dashboard|console|login|auth|sso|id|accounts?|status|static|images?|img|media|files|mail|email|go|links?|click|pay|billing|checkout|admin|staging|dev|beta|demo|sandbox|forms?|calendly|meet|link|uploads?|downloads?|ws|socket|edge|cache)\.|^[^.]*(api|cdn|assets?|static|track|pixel|analytics|metrics|telemetry|events|webhooks?|vercel|netlify|heroku|preview|staging)[^.]*\.|\.(vercel|netlify|preview|staging|dev)\./;

/**
 * Subdomains that may carry their own SEO surface: hosts named by robots/sitemaps/links,
 * plus the usual content subdomains to probe. Main host and app/login-style hosts excluded.
 */
export function subdomainCandidates(domain: string, mainHost: string, seenUrls: string[], max = 8): { host: string; probed: boolean }[] {
  const site = registrable(domain);
  const main = mainHost.toLowerCase().replace(/^www\./, "");
  const out = new Map<string, boolean>();
  for (const u of seenUrls) {
    const h = hostOf(u);
    if (!h || h === main || h === site || registrable(h) !== site || NOT_CONTENT.test(`${h}`)) continue;
    if (!out.has(h)) out.set(h, false);
  }
  for (const s of CONTENT_SUBS) {
    const h = `${s}.${site}`;
    if (h !== main && !out.has(h)) out.set(h, true);
  }
  return [...out.entries()].slice(0, max).map(([host, probed]) => ({ host, probed }));
}

/** Count sitemap URLs per host (the main sitemap sometimes lists other subdomains). */
export function urlsByHost(urls: string[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const u of urls) {
    const h = hostOf(u);
    if (h) m.set(h, (m.get(h) ?? 0) + 1);
  }
  return m;
}
