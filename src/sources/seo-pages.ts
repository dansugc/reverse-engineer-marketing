// Pure page-template helpers for the SEO collector (unit-tested in tests/seo.test.ts):
// sitemap families → which pages to sample, per-page SEO facts, title templates,
// real publish/modified dates, and the sitemap-lastmod reset check.
import { parse, type HTMLElement } from "node-html-parser";
import { clip } from "../http.js";
import { sameSite } from "../target.js";
import { collapseRepeats } from "./html.js";

const LOCALE = /^[a-z]{2}(?:-[a-z]{2})?$/i;
const DAY = 86_400_000;

/** A big folder whose slugs share a template ("x-vs-y", "best-x-for-y") is programmatic SEO. */
export function isProgrammatic(count: number, slugs: string[]): boolean {
  if (count < 40 || !slugs.length) return false;
  const shapes = new Map<string, number>();
  for (const slug of slugs) {
    const shape = slug.replace(/[a-z0-9]+/g, "w").replace(/(w-)+w/g, m => (m.length > 9 ? "w-…-w" : m));
    shapes.set(shape, (shapes.get(shape) ?? 0) + 1);
  }
  const top = Math.max(...shapes.values());
  return count >= 200 || top / slugs.length > 0.5;
}

export interface SitemapUrl {
  loc: string;
  lastmod?: string;
}

export interface PageFamily {
  path: string;
  count: number;
  programmatic: boolean;
  /** URL shape with stable segments kept, e.g. "/apps/{slug}/integrations/{slug}". */
  pathPattern: string;
  urls: SitemapUrl[];
}

/** Groups sitemap URLs by first path segment (locale prefixes folded in), like analyzeSitemap, but keeps every URL. */
export function pageFamilies(urls: SitemapUrl[]): PageFamily[] {
  const groups = new Map<string, { urls: SitemapUrl[]; segs: string[][]; slugs: string[]; localized: boolean[] }>();
  for (const u of urls) {
    let path: string;
    try {
      path = new URL(u.loc).pathname.toLowerCase();
    } catch {
      continue;
    }
    let segs = path.split("/").filter(Boolean);
    let localized = false;
    if (segs[0] && LOCALE.test(segs[0]) && segs.length > 1) {
      segs = segs.slice(1);
      localized = true;
    }
    const key = segs.length > 1 ? `/${segs[0]}` : segs.length === 1 ? "/(root pages)" : "/";
    const g = groups.get(key) ?? { urls: [], segs: [], slugs: [], localized: [] };
    g.urls.push(u);
    g.segs.push(segs);
    g.localized.push(localized);
    if (g.slugs.length < 200) g.slugs.push(segs[segs.length - 1] ?? "");
    groups.set(key, g);
  }
  return [...groups.entries()]
    .map(([path, g]) => {
      // Prefer the default-locale copies for sampling when a site is translated.
      const plain = g.urls.filter((_, i) => !g.localized[i]);
      return { path, count: g.urls.length, programmatic: path !== "/" && isProgrammatic(g.urls.length, g.slugs), pathPattern: pathPattern(g.segs), urls: plain.length ? plain : g.urls };
    })
    .sort((a, b) => b.count - a.count);
}

/** "/apps/slack/integrations/trello" × N → "/apps/{slug}/integrations/{slug}". */
export function pathPattern(segsList: string[][]): string {
  if (!segsList.length) return "/";
  const depths = new Map<number, number>();
  for (const s of segsList) depths.set(s.length, (depths.get(s.length) ?? 0) + 1);
  const depth = [...depths.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]![0];
  const rows = segsList.filter(s => s.length === depth);
  if (!depth) return "/";
  const parts: string[] = [];
  for (let i = 0; i < depth; i++) {
    const counts = new Map<string, number>();
    for (const r of rows) counts.set(r[i]!, (counts.get(r[i]!) ?? 0) + 1);
    const [top, n] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]!;
    parts.push(rows.length > 1 && n / rows.length < 0.6 ? "{slug}" : top);
  }
  return `/${parts.join("/")}`;
}

/** Families worth fetching: programmatic first, then the biggest content folders. */
export function pickFamiliesToSample(families: PageFamily[], max = 5): PageFamily[] {
  const ok = families.filter(f => f.path !== "/" && (f.path !== "/(root pages)" || f.programmatic) && f.count >= 5);
  const rank = (f: PageFamily) => (NOT_SEARCH.test(f.path) ? 2 : f.programmatic ? 0 : 1);
  return [...ok].sort((a, b) => rank(a) - rank(b) || b.count - a.count).slice(0, max);
}

/** Folders that exist for users, not searchers (changelogs, jobs, legal…): sampled last, never head terms. */
export const NOT_SEARCH = /^\/(changelog|changelogs|releases?|release-notes|updates|careers|jobs|legal|policies|terms|privacy|press|newsroom|status|events|webinars|team|authors?|tags?|categor(y|ies)|page|archive|login|signin|signup|account|shop|checkout|cart|cdn-cgi|wp-content|wp-json|api|static|assets)$/;

/** Evenly spread, deterministic sample (sitemaps are often chronological: old, middle, new). */
export function sampleUrls(family: PageFamily, n = 3): SitemapUrl[] {
  const depth = family.pathPattern.split("/").filter(Boolean).length;
  const same = family.urls.filter(u => {
    try {
      const segs = new URL(u.loc).pathname.split("/").filter(Boolean);
      return (segs[0] && LOCALE.test(segs[0]) && segs.length > 1 ? segs.length - 1 : segs.length) === depth;
    } catch {
      return false;
    }
  });
  const pool = same.length >= n ? same : family.urls;
  if (pool.length <= n) return pool.slice();
  return Array.from({ length: n }, (_, i) => pool[Math.floor((pool.length * (i + 0.5)) / n)]!);
}

// ---------------------------------------------------------------------------
// Page facts

export interface SeoPageFacts {
  title: string;
  h1: string;
  words: number;
  schemaTypes: string[];
  internalLinks: number;
  externalLinks: number;
  canonical?: string;
  /** Canonical points at this page (or there is none). */
  canonicalSelf: boolean;
  robots?: string;
  noindex: boolean;
  hreflang: number;
  published?: string;
  modified?: string;
  dateSource?: string;
  lang?: string;
}

export function seoPageFacts(html: string, url: string): SeoPageFacts {
  const root = parse(html, { comment: false, blockTextElements: { script: true, style: false, noscript: false } });
  const meta = (sel: string) => root.querySelector(sel)?.getAttribute("content")?.trim() || undefined;

  const schema = new Set<string>();
  const ldNodes: any[] = [];
  for (const s of root.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      walk(JSON.parse(s.rawText), n => {
        ldNodes.push(n);
        const t = n["@type"];
        for (const x of Array.isArray(t) ? t : [t]) if (typeof x === "string") schema.add(x);
      });
    } catch {
      // invalid JSON-LD is common
    }
  }

  const internal = new Set<string>();
  const external = new Set<string>();
  for (const a of root.querySelectorAll("a[href]")) {
    const href = a.getAttribute("href") ?? "";
    if (!href || href.startsWith("#") || /^(javascript|mailto|tel):/i.test(href)) continue;
    try {
      const u = new URL(href, url);
      if (!/^https?:$/.test(u.protocol)) continue;
      const key = `${u.hostname}${u.pathname}`.replace(/\/$/, "");
      (sameSite(u.toString(), url) ? internal : external).add(key);
    } catch {
      // ignore malformed
    }
  }

  const canonicalRaw = root.querySelector('link[rel="canonical"]')?.getAttribute("href")?.trim();
  let canonical: string | undefined;
  try {
    canonical = canonicalRaw ? new URL(canonicalRaw, url).toString() : undefined;
  } catch {
    canonical = undefined;
  }
  const robots = [meta('meta[name="robots"]'), meta('meta[name="googlebot"]')].filter(Boolean).join(", ") || undefined;
  const hreflang = new Set(
    root
      .querySelectorAll('link[rel="alternate"][hreflang]')
      .map(l => (l.getAttribute("hreflang") ?? "").toLowerCase())
      .filter(Boolean),
  ).size;

  const dates = extractPageDates(root, ldNodes);

  // Word count from visible text only (inline scripts/styles would inflate it).
  const body = root.querySelector("body") ?? root;
  for (const el of body.querySelectorAll("script, style, noscript, template, svg")) el.remove();
  const words = body.text.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;

  const text = (el: HTMLElement | null) => (el ? collapseRepeats(el.text.replace(/\s+/g, " ").trim()) : "");
  return {
    title: clip(text(root.querySelector("title")), 160),
    h1: clip(text(root.querySelector("h1")), 160),
    words,
    schemaTypes: [...schema].slice(0, 12),
    internalLinks: internal.size,
    externalLinks: external.size,
    canonical,
    canonicalSelf: !canonical || samePage(canonical, url),
    robots,
    noindex: /noindex/i.test(robots ?? ""),
    hreflang,
    ...dates,
    lang: root.querySelector("html")?.getAttribute("lang") ?? undefined,
  };
}

function samePage(a: string, b: string): boolean {
  const n = (s: string) => {
    try {
      const u = new URL(s);
      return `${u.hostname.replace(/^www\./, "")}${u.pathname.replace(/\/$/, "")}`.toLowerCase();
    } catch {
      return s;
    }
  };
  return n(a) === n(b);
}

function walk(node: any, visit: (n: any) => void, depth = 0): void {
  if (!node || typeof node !== "object" || depth > 6) return;
  if (Array.isArray(node)) {
    for (const x of node) walk(x, visit, depth + 1);
    return;
  }
  visit(node);
  for (const v of Object.values(node)) if (v && typeof v === "object") walk(v, visit, depth + 1);
}

/** "2024-03-05T10:00:00Z" → "2024-03-05"; rejects junk and impossible dates. */
export function normalizeDate(raw: unknown, now = Date.now()): string | undefined {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  const t = Date.parse(raw.trim());
  if (!Number.isFinite(t) || t < Date.UTC(1995, 0, 1) || t > now + 2 * DAY) return undefined;
  return new Date(t).toISOString().slice(0, 10);
}

const ARTICLE = /Article|BlogPosting|Posting|NewsArticle|WebPage|Report|HowTo|Recipe|VideoObject|Review|FAQPage|QAPage/;

/** Real publish/modified dates: JSON-LD first (article-like nodes win), then meta tags, then <time>. */
export function extractPageDates(root: HTMLElement, ldNodes: any[], now = Date.now()): { published?: string; modified?: string; dateSource?: string } {
  const ordered = [...ldNodes.filter(n => ARTICLE.test(String(n["@type"]))), ...ldNodes.filter(n => !ARTICLE.test(String(n["@type"])))];
  let published: string | undefined;
  let modified: string | undefined;
  let source: string | undefined;
  for (const n of ordered) {
    published ??= normalizeDate(n.datePublished ?? n.uploadDate ?? n.dateCreated, now);
    modified ??= normalizeDate(n.dateModified, now);
  }
  if (published || modified) source = "json-ld";
  const metaVal = (sel: string) => root.querySelector(sel)?.getAttribute("content") ?? root.querySelector(sel)?.getAttribute("datetime");
  if (!published) {
    const p = normalizeDate(
      metaVal('meta[property="article:published_time"]') ??
        metaVal('meta[name="article:published_time"]') ??
        metaVal('[itemprop="datePublished"]') ??
        metaVal('meta[name="date"]') ??
        metaVal('meta[name="publish-date"]') ??
        metaVal('meta[name="publish_date"]') ??
        metaVal('meta[name="pubdate"]'),
      now,
    );
    if (p) {
      published = p;
      source ??= "meta";
    }
  }
  if (!modified) {
    const m = normalizeDate(
      metaVal('meta[property="article:modified_time"]') ?? metaVal('meta[name="article:modified_time"]') ?? metaVal('meta[property="og:updated_time"]') ?? metaVal('[itemprop="dateModified"]') ?? metaVal('meta[name="last-modified"]'),
      now,
    );
    if (m) {
      modified = m;
      source ??= "meta";
    }
  }
  if (!published && !modified) {
    const t = normalizeDate(root.querySelector("time[datetime]")?.getAttribute("datetime"), now);
    if (t) {
      published = t;
      source = "time-tag";
    }
  }
  return { published, modified, dateSource: source };
}

// ---------------------------------------------------------------------------
// Title templates

interface Tok {
  t: string;
  sp: boolean;
}

const TOKEN = /[\p{L}\p{N}][\p{L}\p{N}'’&.+]*[\p{L}\p{N}]|[\p{L}\p{N}]|[^\s\p{L}\p{N}]/gu;

function tokenize(s: string): Tok[] {
  const out: Tok[] = [];
  for (const m of s.matchAll(TOKEN)) out.push({ t: m[0], sp: m.index! > 0 && /\s/.test(s[m.index! - 1]!) });
  return out;
}

/** Longest common subsequence of two token lists (case-insensitive); returns matched index pairs. */
function lcs(a: Tok[], b: Tok[]): [number, number][] {
  const A = a.map(x => x.t.toLowerCase());
  const B = b.map(x => x.t.toLowerCase());
  const dp = Array.from({ length: A.length + 1 }, () => new Array<number>(B.length + 1).fill(0));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) dp[i]![j] = A[i] === B[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const out: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < A.length && j < B.length) {
    if (A[i] === B[j]) {
      out.push([i, j]);
      i++;
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) i++;
    else j++;
  }
  return out;
}

const STOP = new Set("a an the of to in on for and or with by is are your you our how what why when best new my at from vs".split(" "));

/**
 * Diff 2–3 sampled titles into a template: "Asana vs Trello: Which is better? | G2" +
 * "Slack vs Teams: Which is better? | G2" → "{X} vs {Y}: Which is better? | G2".
 * Free-form titles collapse to their shared prefix/suffix ("{X} | Linear Blog").
 */
export function deriveTemplate(samples: string[]): string | undefined {
  const list = samples.map(s => s.replace(/\s+/g, " ").trim()).filter(Boolean);
  if (!list.length) return undefined;
  if (list.length === 1) return clip(list[0], 160);
  const toks = list.map(tokenize);
  const base = toks[0]!;
  let keep = base.map((_, i) => i);
  for (const other of toks.slice(1)) {
    const kept = keep.map(i => base[i]!);
    keep = lcs(kept, other).map(([i]) => keep[i]!);
  }
  const K = keep.length;
  const kept = keep.map(i => base[i]!);
  // Positions of the kept tokens in every sample → which gaps are non-empty anywhere.
  const positions = toks.map((t, si) => (si === 0 ? keep : lcs(kept, t).map(([, j]) => j)));
  const gapUsed = Array.from({ length: K + 1 }, (_, g) =>
    toks.some((t, si) => {
      const pos = positions[si]!;
      const start = g === 0 ? 0 : pos[g - 1]! + 1;
      const end = g === K ? t.length : pos[g]!;
      return end > start;
    }),
  );
  type Seg = { ph: true; sp: boolean } | { ph: false; toks: Tok[] };
  let segs: Seg[] = [];
  for (let g = 0; g <= K; g++) {
    if (gapUsed[g]) {
      const start = g === 0 ? 0 : keep[g - 1]! + 1;
      const end = g === K ? base.length : keep[g]!;
      segs.push({ ph: true, sp: end > start ? base[start]!.sp : g > 0 });
    }
    if (g < K) {
      const last = segs[segs.length - 1];
      if (last && !last.ph) last.toks.push(kept[g]!);
      else segs.push({ ph: false, toks: [kept[g]!] });
    }
  }
  // Mostly-variable titles: keep only the shared prefix and suffix around one {X}.
  const literalWords = kept.filter(t => /[\p{L}\p{N}]/u.test(t.t)).length;
  const allWords = base.filter(t => /[\p{L}\p{N}]/u.test(t.t)).length || 1;
  if (literalWords / allWords < 0.35) {
    const first = segs.findIndex(s => s.ph);
    let last = -1;
    segs.forEach((s, i) => s.ph && (last = i));
    if (first >= 0) segs = [...segs.slice(0, first), { ph: true, sp: (segs[first] as { sp: boolean }).sp }, ...segs.slice(last + 1)];
  }
  // Drop middle literal runs that are only stopwords/punctuation (chance matches).
  segs = segs.filter((s, i) => s.ph || i === 0 || i === segs.length - 1 || !s.toks.every(t => STOP.has(t.t.toLowerCase()) || !/[\p{L}\p{N}]/u.test(t.t)) || s.toks.some(t => /^(vs|for|in|with|to)$/i.test(t.t)));
  const merged: Seg[] = [];
  for (const s of segs) {
    const prev = merged[merged.length - 1];
    if (s.ph && prev?.ph) continue;
    merged.push(s);
  }
  const NAMES = ["X", "Y", "Z", "W", "V", "U"];
  let n = 0;
  let out = "";
  for (const s of merged) {
    if (s.ph) out += `${out && s.sp ? " " : ""}{${NAMES[Math.min(n++, NAMES.length - 1)]}}`;
    else for (const t of s.toks) out += `${out && t.sp ? " " : ""}${t.t}`;
  }
  return clip(out.replace(/\s+/g, " ").trim(), 160);
}

// ---------------------------------------------------------------------------
// Freshness

export interface Freshness {
  /** Site-wide: sitemap URLs whose lastmod is within 90 days. */
  sitemapLast90d: number;
  sitemapWithLastmod: number;
  /** Share of lastmods that fall on the single most common day (build-time stamps). */
  sameDayShare: number;
  sameDay?: string;
  /** Sampled pages that expose a publish or modified date. */
  pagesWithDates: number;
  /** Of those, how many say they were published/updated in the last 90 days. */
  pagesUpdatedLast90d: number;
  /** Sampled pages whose sitemap lastmod is 45+ days later than the page's own dateModified. */
  lastmodLaterThanPage: number;
  lastmodReset: boolean;
  lastmodResetReason?: string;
}

/** Compare what the sitemap says with what the pages say. */
export function freshness(allLastmods: (string | undefined)[], sampled: { lastmod?: string; published?: string; modified?: string }[], now = Date.now()): Freshness {
  const lm = allLastmods.map(l => normalizeDate(l, now)).filter((x): x is string => !!x);
  const recent = (d: string) => now - Date.parse(d) <= 90 * DAY;
  const days = new Map<string, number>();
  for (const d of lm) days.set(d, (days.get(d) ?? 0) + 1);
  const [sameDay, sameN] = [...days.entries()].sort((a, b) => b[1] - a[1])[0] ?? [undefined, 0];
  const sameDayShare = lm.length ? Math.round((sameN / lm.length) * 100) / 100 : 0;

  const dated = sampled
    .map(s => {
      const mod = normalizeDate(s.modified, now);
      const pub = normalizeDate(s.published, now);
      return { lm: normalizeDate(s.lastmod, now), mod, page: [mod, pub].filter(Boolean).sort().pop() };
    })
    .filter(s => s.page);
  const updated = dated.filter(s => recent(s.page!)).length;
  // Only a page's own dateModified can contradict lastmod (a 2023 post edited in 2025 is legit).
  const pairs = dated.filter(s => s.lm && s.mod).map(s => ({ lm: s.lm, page: s.mod }));
  const later = pairs.filter(s => Date.parse(s.lm!) - Date.parse(s.page!) > 45 * DAY).length;
  const disagree = pairs.length >= 2 && later / pairs.length >= 0.6;
  const agree = pairs.length >= 2 && later / pairs.length < 0.3;
  const massSameDay = lm.length >= 50 && sameDayShare >= 0.8 && !!sameDay && recent(sameDay);
  // Sitemap says nearly everything is fresh, but the pages' own newest dates are mostly old.
  const sitemapShare = lm.length ? lm.filter(recent).length / lm.length : 0;
  const stale = dated.filter(s => !recent(s.page!)).length;
  const gap = lm.length >= 20 && sitemapShare >= 0.8 && dated.length >= 2 && stale / dated.length >= 0.6;
  const lastmodReset = disagree || ((massSameDay || gap) && !agree);
  const reasons = [
    disagree ? `${later}/${pairs.length} sampled pages carry a sitemap lastmod 45+ days newer than their own dateModified` : "",
    massSameDay ? `${Math.round(sameDayShare * 100)}% of ${lm.length} sitemap lastmods are the same day (${sameDay})` : "",
    gap ? `sitemap marks ${Math.round(sitemapShare * 100)}% of URLs as changed in 90d but ${stale}/${dated.length} sampled pages date themselves older` : "",
  ].filter(Boolean);
  return {
    sitemapLast90d: lm.filter(recent).length,
    sitemapWithLastmod: lm.length,
    sameDayShare,
    sameDay,
    pagesWithDates: dated.length,
    pagesUpdatedLast90d: updated,
    lastmodLaterThanPage: later,
    lastmodReset,
    lastmodResetReason: lastmodReset ? reasons.join("; ") : undefined,
  };
}
