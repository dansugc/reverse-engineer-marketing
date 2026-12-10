import type { Ctx } from "../context.js";
import { clip, fetchJson, fetchText } from "../http.js";
import { clusterModifiers, deriveHeadTerms } from "./seo-keywords.js";
import { parseCdx, parseRankings, parseTranco, registrable, seoCompetitors, subdomainCandidates, urlsByHost, type FamilyTimeline, type RankCheck } from "./seo-external.js";
import { deriveTemplate, freshness, isProgrammatic, pageFamilies, pickFamiliesToSample, sampleUrls, seoPageFacts, type SeoPageFacts } from "./seo-pages.js";

export { isProgrammatic };

const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "CCBot", "Applebot-Extended", "Bytespider"];

export interface RobotsFacts {
  sitemaps: string[];
  aiBots: Record<string, "blocked" | "allowed" | "unspecified">;
  disallowCount: number;
}

export function parseRobots(txt: string): RobotsFacts {
  const sitemaps = [...txt.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map(m => m[1]!).slice(0, 20);
  const groups: { agents: string[]; rules: string[] }[] = [];
  let cur: { agents: string[]; rules: string[] } | null = null;
  for (const line of txt.split(/\r?\n/)) {
    const l = line.replace(/#.*/, "").trim();
    const ua = l.match(/^user-agent:\s*(.+)$/i);
    if (ua) {
      if (!cur || cur.rules.length) groups.push((cur = { agents: [], rules: [] }));
      cur.agents.push(ua[1]!.trim().toLowerCase());
      continue;
    }
    const rule = l.match(/^(dis)?allow:\s*(.*)$/i);
    if (rule && cur) cur.rules.push(`${rule[1] ? "D" : "A"}${rule[2]!.trim()}`);
  }
  const aiBots: RobotsFacts["aiBots"] = {};
  for (const bot of AI_BOTS) {
    const g = groups.find(x => x.agents.includes(bot.toLowerCase()));
    aiBots[bot] = !g ? "unspecified" : g.rules.includes("D/") ? "blocked" : "allowed";
  }
  return { sitemaps, aiBots, disallowCount: groups.reduce((n, g) => n + g.rules.filter(r => r.startsWith("D") && r.length > 1).length, 0) };
}

/**
 * Linear-time sitemap parser: split on closing tags instead of lazy `<url>[\s\S]*?</url>` matching,
 * which goes quadratic on unclosed tags (a hostile sitemap could freeze the event loop for hours).
 */
export function parseSitemap(xml: string, maxUrls = 50_000): { urls: { loc: string; lastmod?: string }[]; children: string[] } {
  const LOC = /<loc>\s*([^<\s]+)\s*<\/loc>/i;
  const LASTMOD = /<lastmod>\s*([^<\s]+)\s*<\/lastmod>/i;
  // Each element ends at its closing tag; the text after the last one is not an element.
  const elements = (closing: RegExp, open: string) => {
    const parts = xml.split(closing);
    parts.pop();
    return parts.map(p => {
      const i = p.toLowerCase().lastIndexOf(open);
      return i < 0 ? null : p.slice(i);
    });
  };
  const children: string[] = [];
  if (/<sitemapindex/i.test(xml.slice(0, 5000))) {
    for (const el of elements(/<\/sitemap>/i, "<sitemap>")) {
      const loc = el?.match(LOC)?.[1];
      if (loc) children.push(decode(loc));
      if (children.length >= 1000) break;
    }
  }
  const urls: { loc: string; lastmod?: string }[] = [];
  if (!children.length) {
    for (const el of elements(/<\/url>/i, "<url>")) {
      const loc = el?.match(LOC)?.[1];
      if (loc) urls.push({ loc: decode(loc), lastmod: el!.match(LASTMOD)?.[1] });
      if (urls.length >= maxUrls) break;
    }
  }
  return { urls, children };
}

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

const LOCALE = /^[a-z]{2}(?:-[a-z]{2})?$/i;

export interface SitemapAnalysis {
  totalUrls: number;
  sections: { path: string; count: number; examples: string[]; programmatic: boolean; freshLast90d: number }[];
  locales: string[];
  patterns: Record<"comparison" | "alternatives" | "integrations" | "templates" | "tools" | "glossary" | "useCases" | "locations" | "howTo" | "listicles", number>;
  blogPostsLast30d: number;
  blogPostsLast90d: number;
}

/** Groups URLs by first path segment and spots programmatic-SEO page families. */
export function analyzeSitemap(urls: { loc: string; lastmod?: string }[], now = Date.now()): SitemapAnalysis {
  const sections = new Map<string, { count: number; examples: string[]; slugs: string[]; fresh: number }>();
  const locales = new Set<string>();
  const patterns: SitemapAnalysis["patterns"] = { comparison: 0, alternatives: 0, integrations: 0, templates: 0, tools: 0, glossary: 0, useCases: 0, locations: 0, howTo: 0, listicles: 0 };
  let blog30 = 0;
  let blog90 = 0;
  for (const { loc, lastmod } of urls) {
    let path: string;
    try {
      path = new URL(loc).pathname.toLowerCase();
    } catch {
      continue;
    }
    let segs = path.split("/").filter(Boolean);
    if (segs[0] && LOCALE.test(segs[0]) && segs.length > 1) {
      locales.add(segs[0]);
      segs = segs.slice(1);
    }
    const key = segs.length > 1 ? `/${segs[0]}` : segs.length === 1 ? "/(root pages)" : "/";
    const s = sections.get(key) ?? { count: 0, examples: [], slugs: [], fresh: 0 };
    s.count++;
    if (s.examples.length < 4) s.examples.push(path);
    if (s.slugs.length < 200) s.slugs.push(segs[segs.length - 1] ?? "");
    const ageDays = lastmod ? (now - Date.parse(lastmod)) / 86_400_000 : NaN;
    if (ageDays <= 90) s.fresh++;
    sections.set(key, s);

    if (/-vs-|\/vs\/|\/compare\//.test(path)) patterns.comparison++;
    if (/alternative/.test(path)) patterns.alternatives++;
    if (/\/integrations?\//.test(path)) patterns.integrations++;
    if (/\/templates?\//.test(path)) patterns.templates++;
    if (/\/(tools?|free-tools?|generators?|calculators?)\//.test(path)) patterns.tools++;
    if (/\/(glossary|dictionary|terms|definitions?|what-is)\b/.test(path)) patterns.glossary++;
    if (/\/(use-cases?|for|solutions?|industries)\//.test(path)) patterns.useCases++;
    if (/\/(locations?|cities|near-me|in-[a-z-]+)\b/.test(path)) patterns.locations++;
    if (/how-to-/.test(path)) patterns.howTo++;
    if (/\/(best|top)-|-best-|top-\d+/.test(path)) patterns.listicles++;
    if (/^\/(blog|articles|posts|news|resources|insights|learn|guides?)\b/.test(`/${segs[0] ?? ""}`) && segs.length > 1) {
      if (ageDays <= 30) blog30++;
      if (ageDays <= 90) blog90++;
    }
  }
  const out = [...sections.entries()]
    .map(([path, s]) => ({ path, count: s.count, examples: s.examples, programmatic: isProgrammatic(s.count, s.slugs), freshLast90d: s.fresh }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);
  return { totalUrls: urls.length, sections: out, locales: [...locales].slice(0, 30), patterns, blogPostsLast30d: blog30, blogPostsLast90d: blog90 };
}

/** Run fn over items with at most n in flight, keeping order. */
async function mapLimit<T, R>(items: T[], n: number, fn: (x: T, i: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]!, i);
      }
    }),
  );
  return out;
}

const hostOf = (u: string): string | null => {
  try {
    return new URL(u).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
};

const isText = (r: { status: number; body: string }) => r.status === 200 && !/<html/i.test(r.body.slice(0, 500));

/** Reads sitemaps breadth-first, a few files at a time; follows index files. */
export async function readSitemaps(
  start: string[],
  opts: { maxFiles?: number; maxUrls?: number; timeoutMs?: number; concurrency?: number; seen?: Set<string> } = {},
): Promise<{ urls: { loc: string; lastmod?: string }[]; seen: Set<string> }> {
  const maxFiles = opts.maxFiles ?? 25;
  const maxUrls = opts.maxUrls ?? 50_000;
  const seen = opts.seen ?? new Set<string>();
  const urls: { loc: string; lastmod?: string }[] = [];
  const queue = [...start];
  while (queue.length && seen.size < maxFiles && urls.length < maxUrls) {
    const batch: string[] = [];
    while (queue.length && batch.length < Math.min(opts.concurrency ?? 4, maxFiles - seen.size)) {
      const sm = queue.shift()!;
      if (seen.has(sm) || batch.includes(sm)) continue;
      batch.push(sm);
    }
    if (!batch.length) break;
    for (const b of batch) seen.add(b);
    const parsed = await Promise.all(
      batch.map(async sm => {
        try {
          const r = await fetchText(sm, { timeoutMs: opts.timeoutMs ?? 15_000, maxBytes: 20_000_000 });
          return r.status === 200 && /<(urlset|sitemapindex)/i.test(r.body.slice(0, 2000)) ? parseSitemap(r.body) : null;
        } catch {
          return null;
        }
      }),
    );
    for (const p of parsed) {
      if (!p) continue;
      queue.push(...p.children.slice(0, 40));
      for (const u of p.urls) urls.push(u); // no spread: a 100k+ array overflows the call stack
    }
  }
  return { urls: urls.slice(0, maxUrls), seen };
}

interface FetchedSeoPage {
  url: string;
  family: string;
  lastmod?: string;
  status: number;
  facts?: SeoPageFacts & { linkHosts: string[] };
  error?: string;
}

async function fetchSeoPage(url: string, family: string, lastmod?: string): Promise<FetchedSeoPage> {
  try {
    const r = await fetchText(url, { timeoutMs: 8_000, maxBytes: 1_500_000 });
    if (r.status !== 200 || (r.contentType && !/html/i.test(r.contentType))) return { url, family, lastmod, status: r.status, error: `HTTP ${r.status}` };
    const facts = seoPageFacts(r.body, r.finalUrl);
    const linkHosts = [...new Set([...r.body.matchAll(/href=["']https?:\/\/([a-z0-9.-]+)/gi)].map(m => m[1]!.toLowerCase()))].slice(0, 60);
    return { url, family, lastmod, status: r.status, facts: { ...facts, linkHosts } };
  } catch (err) {
    return { url, family, lastmod, status: 0, error: clip(err instanceof Error ? err.message : String(err), 120) };
  }
}

const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);

export async function collectSeo(ctx: Ctx): Promise<void> {
  const { target, store } = ctx;
  if (!target.url) throw new Error("no website URL");
  const origin = new URL(target.url).origin;
  const mainHost = new URL(target.url).hostname.toLowerCase().replace(/^www\./, "");
  const domain = (target.domain ?? mainHost).replace(/^www\./, "");

  const [robotsRes, llmsRes] = await Promise.allSettled([fetchText(`${origin}/robots.txt`, { timeoutMs: 10_000 }), fetchText(`${origin}/llms.txt`, { timeoutMs: 10_000 })]);
  const robotsBody = robotsRes.status === "fulfilled" && isText(robotsRes.value) ? robotsRes.value.body : null;
  const robots = robotsBody ? parseRobots(robotsBody) : null;
  const llms = llmsRes.status === "fulfilled" && isText(llmsRes.value) ? llmsRes.value.body : null;
  // Homepage in parallel with the sitemap: template baseline + links to subdomains.
  const homeP = fetchSeoPage(target.url, "/");

  // Sitemaps: robots-declared first, then the usual suspects; follow index files.
  const seen = new Set<string>();
  const urls: { loc: string; lastmod?: string }[] = [];
  for (const u of (await readSitemaps(robots?.sitemaps ?? [], { seen })).urls) urls.push(u);
  for (const fallback of ["sitemap.xml", "sitemap_index.xml", "sitemap-index.xml"]) {
    if (urls.length) break;
    for (const u of (await readSitemaps([`${origin}/${fallback}`], { seen })).urls) urls.push(u);
  }

  const analysis = analyzeSitemap(urls);
  store.add({
    source: "seo",
    kind: "derivation",
    title: urls.length ? `Sitemap: ${analysis.totalUrls.toLocaleString("en-US")} URLs, ${analysis.sections.filter(s => s.programmatic).length} programmatic page families, ${analysis.blogPostsLast90d} content updates in 90d` : "No readable sitemap found",
    url: [...seen][0],
    data: { ...analysis, sitemapsRead: [...seen].slice(0, 10) },
  });

  store.add({
    source: "seo",
    kind: "observation",
    title: `AI-search stance: ${llms ? "has llms.txt" : "no llms.txt"}; ${robots ? Object.entries(robots.aiBots).filter(([, v]) => v === "blocked").map(([k]) => k).join(", ") || "no AI bots blocked" : "robots.txt missing"}`,
    url: `${origin}/robots.txt`,
    data: { robots, llmsTxt: llms ? llms.slice(0, 1500) : null },
  });

  if (ctx.sc && target.domain && ctx.sc.can()) {
    // What Google surfaces first for the domain ≈ their SEO money pages.
    const res = await ctx.sc.get<any>("/v1/google/search", { query: `site:${target.domain}` }).catch(() => null);
    const results = (res?.results ?? []).slice(0, 10).map((r: any) => ({ title: r.title, url: r.url, description: r.description }));
    if (results.length) store.add({ source: "seo", kind: "observation", title: `Top Google results for site:${target.domain}`, url: `https://www.google.com/search?q=site:${target.domain}`, data: results });
  }

  // Deep pass: page templates, keyword map, rankings, timeline, subdomains, authority.
  const now = Date.now();
  const onMain = urls.filter(u => hostOf(u.loc) === mainHost);
  const siteUrls = onMain.length ? onMain : urls;
  const families = pageFamilies(siteUrls);
  const toSample = pickFamiliesToSample(families, 5);
  const brand = ctx.found.brandName ?? target.brand ?? "";

  const samplePages = async (): Promise<FetchedSeoPage[]> => {
    const jobs = toSample.flatMap((f, i) => sampleUrls(f, i < 3 ? 3 : 2).map(u => ({ url: u.loc, family: f.path, lastmod: u.lastmod })));
    return mapLimit(jobs, 5, j => fetchSeoPage(j.url, j.family, j.lastmod));
  };
  const timelines = async () => {
    // One CDX call per family (≤5). Prefix scans with collapse are slow on Wayback's side,
    // so only the two biggest families get the full URL-growth scan; the rest get the
    // first capture of the folder page (fast exact match).
    const fams = toSample.filter(f => f.path !== "/(root pages)").slice(0, 5);
    const LIMIT = 1000;
    const cdx = "https://web.archive.org/cdx/search/cdx";
    // Wayback is often slow or 503s: the whole timeline gets a 14s budget.
    const deadline = Date.now() + 14_000;
    const one = async (f: (typeof fams)[number], i: number): Promise<FamilyTimeline | { path: string; error: string }> => {
      const deep = i < 2;
      const api = deep
        ? `${cdx}?url=${encodeURIComponent(`${domain}${f.path}/`)}&matchType=prefix&output=json&fl=timestamp,original&collapse=urlkey&filter=statuscode:200&limit=${LIMIT}`
        : `${cdx}?url=${encodeURIComponent(`${domain}${f.path}`)}&output=json&fl=timestamp,original&filter=statuscode:200&limit=1`;
      const budget = Math.min(deep ? 14_000 : 6_000, deadline - Date.now());
      if (budget < 1_500) return { path: f.path, error: "skipped: time budget used up" };
      try {
        const { status, json } = await fetchJson<unknown>(api, { timeoutMs: budget });
        if (status !== 200 || !Array.isArray(json)) return { path: f.path, error: `HTTP ${status}` };
        const t = parseCdx(json, f.path, deep ? LIMIT : Infinity);
        return deep ? { ...t, method: "url-prefix scan" } : { ...t, points: [], method: "folder page first capture" };
      } catch (err) {
        return { path: f.path, error: /abort|timeout/i.test(String(err)) ? "timed out" : clip(err instanceof Error ? err.message : String(err), 80) };
      }
    };
    // Wayback answers 503 to bursts: two deep scans in parallel, the quick lookups in one lane.
    const [a, b, rest] = await Promise.all([
      fams[0] ? one(fams[0], 0) : null,
      fams[1] ? one(fams[1], 1) : null,
      (async () => {
        const out: Awaited<ReturnType<typeof one>>[] = [];
        for (let i = 2; i < fams.length; i++) out.push(await one(fams[i]!, i));
        return out;
      })(),
    ]);
    return [a, b, ...rest].filter((x): x is NonNullable<typeof x> => !!x);
  };
  const subdomains = async () => {
    const home = await homeP;
    const mainByHost = urlsByHost(urls.map(u => u.loc));
    const refs = [...(robots?.sitemaps ?? []), ...seen, ...[...mainByHost.keys()].map(h => `https://${h}/`), ...(home.facts?.linkHosts ?? []).map(h => `https://${h}/`)];
    const candidates = subdomainCandidates(domain, mainHost, refs, 8);
    const hosts: { host: string; urls: number; sitemap?: string; capped?: boolean; source: string }[] = [];
    const withoutSitemap: string[] = [];
    await mapLimit(candidates, 4, async ({ host, probed }) => {
      let r: Awaited<ReturnType<typeof fetchText>> | null = null;
      try {
        r = await fetchText(`https://${host}/robots.txt`, { timeoutMs: 5_000 });
      } catch {
        r = null;
      }
      const sameHost = r ? hostOf(r.finalUrl) === host : false;
      if (probed && (!r || !sameHost)) return; // no such host, or it redirects to the main site
      const robotsTxt = r && sameHost && isText(r) && r.body !== robotsBody ? r.body : null;
      const declared = robotsTxt ? parseRobots(robotsTxt).sitemaps.filter(s => hostOf(s) === host) : [];
      const sm = await readSitemaps(declared.length ? declared : [`https://${host}/sitemap.xml`], { maxFiles: 6, timeoutMs: 8_000 });
      const count = Math.max(sm.urls.filter(u => hostOf(u.loc) === host).length, mainByHost.get(host) ?? 0);
      if (count) hosts.push({ host, urls: count, sitemap: [...sm.seen][0], capped: sm.seen.size >= 6 || undefined, source: probed ? "probe" : "referenced" });
      else if (robotsTxt) withoutSitemap.push(host);
    });
    return { hosts: hosts.sort((a, b) => b.urls - a.urls), withoutSitemap, checked: candidates.map(c => c.host) };
  };
  const authority = async (): Promise<{ reg: string; status: number; facts: ReturnType<typeof parseTranco>; error?: string }> => {
    const reg = registrable(domain);
    try {
      const { status, json } = await fetchJson<any>(`https://tranco-list.eu/api/ranks/domain/${encodeURIComponent(reg)}`, { timeoutMs: 8_000 });
      return { reg, status, facts: status === 200 ? parseTranco(json) : null };
    } catch (err) {
      return { reg, status: 0, facts: null, error: clip(err instanceof Error ? err.message : String(err), 80) };
    }
  };

  const [sampled, home, timeline, subs, auth] = await Promise.all([samplePages(), homeP, timelines(), subdomains(), authority()]);

  // 1. Page templates ------------------------------------------------------
  const ok = sampled.filter(p => p.facts);
  const fresh = freshness(
    siteUrls.map(u => u.lastmod),
    ok.map(p => ({ lastmod: p.lastmod, published: p.facts!.published, modified: p.facts!.modified })),
    now,
  );
  const famOut = toSample
    .map(f => {
      const pages = ok.filter(p => p.family === f.path);
      if (!pages.length) return null;
      const facts = pages.map(p => p.facts!);
      const good = facts.filter(x => !x.noindex && x.canonicalSelf).length;
      return {
        path: f.path,
        count: f.count,
        pathPattern: f.pathPattern,
        programmatic: f.programmatic,
        titlePattern: deriveTemplate(facts.map(x => x.title)) ?? "",
        h1Pattern: deriveTemplate(facts.map(x => x.h1)) ?? "",
        avgWords: avg(facts.map(x => x.words)),
        schemaTypes: [...new Set(facts.flatMap(x => x.schemaTypes))].slice(0, 8),
        internalLinksAvg: avg(facts.map(x => x.internalLinks)),
        externalLinksAvg: avg(facts.map(x => x.externalLinks)),
        indexable: good * 2 > facts.length,
        noindexPages: facts.filter(x => x.noindex).length,
        canonicalElsewhere: facts.filter(x => !x.canonicalSelf).length,
        hreflangAvg: avg(facts.map(x => x.hreflang)),
        sampled: pages.map(p => ({
          url: p.url,
          title: clip(p.facts!.title, 140),
          h1: clip(p.facts!.h1, 140),
          words: p.facts!.words,
          ...(p.facts!.published ? { published: p.facts!.published } : {}),
          ...(p.facts!.modified ? { modified: p.facts!.modified } : {}),
          ...(p.lastmod ? { lastmod: p.lastmod.slice(0, 10) } : {}),
          ...(p.facts!.canonicalSelf ? {} : { canonical: p.facts!.canonical }),
          ...(p.facts!.noindex ? { noindex: true } : {}),
        })),
      };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
  const failed = sampled.filter(p => !p.facts);
  for (const f of toSample.filter(f => !famOut.some(o => o.path === f.path))) {
    const why = failed.find(p => p.family === f.path)?.error ?? "not fetched";
    store.unknown({ channel: "seo", reason: `Page template for ${f.path} (${f.count} URLs) not read: ${why}`, manualCheck: sampleUrls(f, 1)[0]?.loc });
  }
  const hf = home.facts;
  if (famOut.length || hf) {
    const lead = famOut[0];
    const bits = [
      `${famOut.length} ${famOut.length === 1 ? "family" : "families"} sampled (${ok.length} pages)`,
      lead ? `${lead.path} "${clip(lead.titlePattern, 60)}" ×${lead.count.toLocaleString("en-US")}` : "",
      fresh.pagesWithDates ? `pages say ${fresh.pagesUpdatedLast90d}/${fresh.pagesWithDates} updated in 90d` : "no page dates",
      fresh.lastmodReset ? "sitemap lastmod reset suspected" : "",
    ].filter(Boolean);
    store.add({
      source: "seo",
      kind: "derivation",
      title: `SEO page templates: ${bits.join("; ")}`,
      url: lead?.sampled[0]?.url ?? target.url,
      data: {
        families: famOut,
        freshness: fresh,
        programmaticFamilies: families.filter(f => f.programmatic).length,
        pagesWithDates: fresh.pagesWithDates,
        pagesUpdatedLast90d: fresh.pagesUpdatedLast90d,
        homepage: hf
          ? { url: target.url, title: hf.title, h1: hf.h1, words: hf.words, schemaTypes: hf.schemaTypes, canonicalSelf: hf.canonicalSelf, noindex: hf.noindex, hreflang: hf.hreflang, internalLinks: hf.internalLinks }
          : null,
        pagesFetched: ok.length,
        pagesFailed: failed.length,
      },
    });
  } else if (toSample.length || home.error) {
    store.unknown({ channel: "seo", reason: `SEO page templates: pages could not be read (${home.error ?? failed[0]?.error ?? "blocked"})`, manualCheck: target.url });
  }

  // 2. Keyword map ----------------------------------------------------------
  const titles = ok.map(p => p.facts!.title).filter(Boolean);
  const modifiers = clusterModifiers(siteUrls.slice(0, 20_000).map(u => u.loc), titles, brand).slice(0, 15);
  const headTerms = deriveHeadTerms(
    famOut.map(f => ({ path: f.path, pathPattern: f.pathPattern, programmatic: f.programmatic, count: f.count, sampled: f.sampled.map(s => ({ url: s.url, title: s.title })) })),
    modifiers,
    brand,
  );
  if (modifiers.length || headTerms.length) {
    store.add({
      source: "seo",
      kind: "derivation",
      title: `SEO keyword map: ${headTerms.length} head terms${modifiers.length ? `; top modifiers ${modifiers.slice(0, 3).map(m => `${m.modifier} (${m.count.toLocaleString("en-US")})`).join(", ")}` : ""}`,
      data: { modifiers, headTerms, urlsScanned: Math.min(siteUrls.length, 20_000) },
    });
  } else if (urls.length) store.unknown({ channel: "seo", reason: "SEO keyword map: no modifiers or head terms found in sitemap slugs and sampled titles" });

  // 3. Rankings (paid, bounded) ----------------------------------------------
  const terms = headTerms.slice(0, 6);
  const google = (q: string) => `https://www.google.com/search?q=${encodeURIComponent(q)}`;
  let n = 0;
  if (ctx.sc) {
    n = terms.length;
    while (n > 0 && !ctx.sc.can(n)) n--;
  }
  const checks: RankCheck[] = [];
  if (n > 0) {
    const res = await Promise.all(terms.slice(0, n).map(q => ctx.sc!.get<any>("/v1/google/search", { query: q }).then(r => ({ q, r }), () => ({ q, r: null }))));
    for (const { q, r } of res) {
      const c = r ? parseRankings(r, q, domain) : null;
      if (c && c.resultsChecked) checks.push(c);
      else store.unknown({ channel: "seo", reason: `Google ranking for "${q}" not checked: search call failed or returned no results`, manualCheck: google(q) });
    }
  }
  for (const q of terms.slice(n)) {
    store.unknown({ channel: "seo", reason: `Google ranking for "${q}" not checked: ${ctx.sc ? "Scrape Creators credit budget reached" : "no SCRAPECREATORS_API_KEY"}`, manualCheck: google(q) });
  }
  if (checks.length) {
    const top10 = checks.filter(c => c.rank != null && c.rank <= 10).length;
    const top3 = checks.filter(c => c.rank != null && c.rank <= 3).length;
    const best = checks.filter(c => c.rank != null).sort((a, b) => a.rank! - b.rank!)[0];
    const competitors = seoCompetitors(checks);
    store.add({
      source: "seo",
      kind: "observation",
      title: `SEO rankings: top 10 for ${top10}/${checks.length} head terms${best ? ` (best: "${clip(best.query, 50)}" #${best.rank})` : ""}${competitors.length ? `; competitors ${competitors.slice(0, 3).map(c => c.domain).join(", ")}` : ""}`,
      url: google(checks[0]!.query),
      data: { checks, checked: checks.length, top10, top3, competitors },
    });
  }

  // 4. Timeline ---------------------------------------------------------------
  const tl = timeline.filter((t): t is FamilyTimeline => !("error" in t) && t.uniqueUrls > 0);
  for (const t of timeline) {
    if ("error" in t) store.unknown({ channel: "seo", reason: `Wayback timeline for ${t.path} not available (${t.error})`, manualCheck: `https://web.archive.org/web/*/${domain}${t.path}/*` });
    else if (!t.uniqueUrls) store.unknown({ channel: "seo", reason: `Wayback has no archived URLs under ${t.path}`, manualCheck: `https://web.archive.org/web/*/${domain}${t.path}/*` });
  }
  if (tl.length) {
    store.add({
      source: "seo",
      kind: "observation",
      title: `SEO timeline: ${tl.map(t => `${t.path} first archived ${t.firstSeen?.slice(0, 7) ?? "?"}`).join(", ")} (Wayback)`,
      url: `https://web.archive.org/web/*/${domain}${tl[0]!.path}/*`,
      data: { families: tl },
    });
  }

  // 5. Subdomains ---------------------------------------------------------------
  store.add({
    source: "seo",
    kind: "observation",
    title: subs.hosts.length
      ? `SEO subdomains: ${subs.hosts.map(h => `${h.host} (${h.urls.toLocaleString("en-US")} URLs)`).join(", ")}`
      : `SEO subdomains: none with a readable sitemap (checked ${subs.checked.length} hosts)`,
    url: subs.hosts[0]?.sitemap,
    data: { hosts: subs.hosts, withoutSitemap: subs.withoutSitemap, checked: subs.checked, totalUrls: subs.hosts.reduce((s, h) => s + h.urls, 0) },
  });

  // 6. Authority (Tranco popularity rank) ----------------------------------------
  const tr = auth.facts;
  if (tr) {
    store.add({
      source: "seo",
      kind: "observation",
      title: tr.inTop1M
        ? `SEO authority: Tranco rank #${tr.rank!.toLocaleString("en-US")} on ${tr.date}${tr.rankThen && tr.rankThen !== tr.rank ? ` (was #${tr.rankThen.toLocaleString("en-US")} on ${tr.dateThen})` : ""}`
        : `SEO authority: ${auth.reg} not in the Tranco top 1M`,
      url: `https://tranco-list.eu/api/ranks/domain/${auth.reg}`,
      data: { source: "tranco", domain: auth.reg, ...tr, note: "Tranco: research top-1M popularity list (aggregates Cloudflare Radar, Chrome UX Report, Majestic, Farsight); lower is bigger." },
    });
  } else {
    store.unknown({ channel: "seo", reason: `Tranco popularity rank not available (${auth.error ?? `HTTP ${auth.status}`})`, manualCheck: `https://tranco-list.eu/api/ranks/domain/${auth.reg}` });
  }
}

