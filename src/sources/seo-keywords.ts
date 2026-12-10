// Pure keyword-map helpers (unit-tested in tests/seo.test.ts): which search
// modifiers the URL families target, and the head terms a site is plainly trying
// to rank for. Deterministic, no API calls.
import { clip } from "../http.js";

const CITIES = [
  "new york", "nyc", "los angeles", "chicago", "houston", "phoenix", "philadelphia", "san antonio", "san diego", "dallas", "austin", "san jose",
  "san francisco", "seattle", "denver", "boston", "miami", "atlanta", "las vegas", "portland", "nashville", "detroit", "orlando", "tampa",
  "charlotte", "minneapolis", "toronto", "vancouver", "montreal", "london", "manchester", "birmingham", "dublin", "paris", "berlin", "munich",
  "hamburg", "madrid", "barcelona", "lisbon", "rome", "milan", "amsterdam", "brussels", "zurich", "vienna", "stockholm", "copenhagen", "oslo",
  "warsaw", "prague", "dubai", "singapore", "hong kong", "tokyo", "seoul", "sydney", "melbourne", "auckland", "mumbai", "bangalore", "delhi",
  "mexico city", "sao paulo", "buenos aires", "cape town", "johannesburg", "lagos", "nairobi", "cairo", "istanbul", "tel aviv",
];
const CITY_RE = new RegExp(`\\b(${CITIES.join("|")})\\b`);

/** [label, test, optional capture for the variable part]. */
const MODIFIERS: [string, RegExp][] = [
  ["vs", /\b(vs|versus)\b(?! code\b)/],
  ["alternatives", /\balternatives?\b/],
  ["best", /\bbest\b/],
  ["top N", /\btop \d+\b/],
  ["for {persona}", /\bfor (?!free\b|the\b|a\b|an\b|your\b|you\b)([a-z][a-z0-9]+(?: (?!and\b|or\b|with\b|in\b|on\b|at\b|to\b|of\b|the\b|vs\b|from\b|by\b)[a-z][a-z0-9]+)?)/],
  ["{city}", CITY_RE],
  ["near me", /\bnear me\b/],
  ["how to", /\bhow to\b/],
  ["what is", /\bwhat (is|are)\b/],
  ["template", /\btemplates?\b/],
  ["examples", /\bexamples?\b/],
  ["free", /\bfree\b/],
  ["calculator", /\bcalculators?\b/],
  ["generator", /\bgenerators?\b/],
  ["converter", /\bconverters?\b/],
  ["checker", /\bcheckers?\b/],
  ["integration", /\bintegrations?\b/],
  ["tool / software / app", /\b(tools?|software|apps?|platforms?)\b/],
  ["pricing / cost", /\b(pricing|prices?|costs?)\b/],
  ["reviews", /\breviews?\b/],
  ["guide", /\bguides?\b/],
  ["ideas", /\bideas\b/],
  ["tips", /\btips\b/],
  ["checklist", /\bchecklists?\b/],
  ["statistics", /\b(statistics|stats)\b/],
  ["definition / glossary", /\b(meaning|definitions?|glossary)\b/],
  ["online", /\bonline\b/],
  // A year as a keyword ("best crm 2025"), not a date slug ("2024-06-16-launch").
  ["{year}", /\b20[12]\d\b(?! \d{1,2}\b)/],
  ["AI", /\bai\b/],
];

export interface Modifier {
  modifier: string;
  count: number;
  examples: string[];
  /** For "for {persona}" / "{city}": the most common values. */
  values?: string[];
}

/** URL path or title → lowercase words ("/compare/asana-vs-trello/" → "compare asana vs trello"). */
export function phrase(s: string): string {
  let t = s;
  try {
    if (/^https?:\/\//i.test(t)) t = new URL(t).pathname;
  } catch {
    // keep as is
  }
  return ` ${t.toLowerCase().replace(/[/_\-–—|:.,!?()[\]"'’+]+/g, " ").replace(/\s+/g, " ").trim()} `;
}

/** Count which modifiers the site's URLs (and sampled titles) target. */
export function clusterModifiers(paths: string[], titles: string[] = [], brand = ""): Modifier[] {
  const b = brand.toLowerCase().trim();
  // The brand name in every title ("… | Cal AI") is not a modifier.
  const words = b.split(/[^a-z0-9]+/).filter(Boolean);
  const brandRe = words.length ? new RegExp(` ${words.join(" ?")} `, "g") : null;
  const strip = (t: string) => (brandRe ? t.replace(brandRe, " ") : t);
  const out = new Map<string, { count: number; examples: string[]; extra: string[]; values: Map<string, number> }>();
  const items = [...paths.map(p => ({ raw: p, text: phrase(p) })), ...titles.map(t => ({ raw: t, text: strip(phrase(t)) }))];
  for (const { raw, text } of items) {
    for (const [label, re] of MODIFIERS) {
      const m = text.match(re);
      if (!m) continue;
      const o = out.get(label) ?? { count: 0, examples: [] as string[], extra: [] as string[], values: new Map<string, number>() };
      o.count++;
      let ex = raw;
      try {
        if (/^https?:\/\//i.test(raw)) ex = new URL(raw).pathname;
      } catch {
        // keep
      }
      // Folder index pages ("/integrations") make poor examples; keep them as a fallback.
      const list = ex.startsWith("/") && ex.split("/").filter(Boolean).length < 2 ? o.extra : o.examples;
      if (list.length < 3 && !list.includes(ex)) list.push(clip(ex, 120));
      if (label === "for {persona}" || label === "{city}") {
        const v = m[1]!.trim();
        if (!b || !v.includes(b)) o.values.set(v, (o.values.get(v) ?? 0) + 1);
      }
      out.set(label, o);
    }
  }
  return [...out.entries()]
    .map(([modifier, o]) => ({
      modifier,
      count: o.count,
      examples: [...o.examples, ...o.extra].slice(0, 3),
      ...(o.values.size ? { values: [...o.values.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([v]) => v) } : {}),
    }))
    .sort((a, b) => b.count - a.count);
}

const UTILITY = /\b(privacy|terms|cookie|login|log in|sign in|sign up|signup|careers?|jobs?|404|not found|page not found|access denied|just a moment|attention required|legal|imprint|security)\b/i;
const SEP = /\s+[|–—·•»-]\s+|:\s+|\s+::\s+/;
const FAMILY_SUFFIX: Record<string, string> = {
  integrations: "integration",
  integration: "integration",
  templates: "template",
  template: "template",
  alternatives: "alternatives",
  calculators: "calculator",
  calculator: "calculator",
  tools: "tool",
  generators: "generator",
  examples: "examples",
  glossary: "meaning",
};

/**
 * The query a page is built to rank for: the title's first meaningful chunk with the
 * brand stripped ("Asana vs Trello: Which is better? | G2" → "asana vs trello"),
 * falling back to the URL slug.
 */
export function queryFromPage(title: string | undefined, url: string, brand = ""): string | undefined {
  const b = brand.toLowerCase().replace(/[^a-z0-9]/g, "");
  const isBrand = (c: string) => {
    const x = c.toLowerCase().replace(/[^a-z0-9]/g, "");
    return !x || (!!b && x.includes(b) && x.length <= b.length + 8);
  };
  if (title && !UTILITY.test(title)) {
    const chunks = title.split(SEP).map(c => c.trim()).filter(c => !isBrand(c));
    const first = chunks[0]
      ?.toLowerCase()
      .replace(/[“”"?!.]+$/g, "")
      .replace(/\s+[+&]\s+/g, " ")
      // "The 4 best email parsing apps" → "best email parsing apps"
      .replace(/^(?:the\s+)?(?:\d+\s+)?(best|top)\b/, "$1")
      .replace(/^the\s+(?=\d+\s)/, "")
      .replace(/\s+/g, " ")
      .trim();
    const words = first?.split(" ").length ?? 0;
    if (first && words >= 2 && words <= 8) return first;
  }
  try {
    const segs = new URL(url).pathname.toLowerCase().split("/").filter(Boolean);
    const slug = [...segs].reverse().find(s => /[a-z]/.test(s) && !/^[a-z]{2}(-[a-z]{2})?$/.test(s) && !/\d{4,}/.test(s));
    if (!slug || UTILITY.test(slug.replace(/-/g, " "))) return undefined;
    let q = slug.replace(/[-_]+/g, " ").replace(/\.\w+$/, "").trim();
    const suffix = segs.length > 1 ? FAMILY_SUFFIX[segs[0]!] : undefined;
    if (suffix && !q.includes(suffix.replace(/s$/, ""))) q = `${q} ${suffix}`;
    return q.split(" ").length >= 1 && q.length >= 3 ? q : undefined;
  } catch {
    return undefined;
  }
}

/** Folder segments that are not built around a search query (changelogs, case studies, events…). */
const NOT_TARGETED = /^(changelog|changelogs|releases?|release-notes|updates|careers|jobs|legal|policies|terms|privacy|press|newsroom|status|events|webinars|team|authors?|tags?|categor(y|ies)|page|archive|customers|customer-stories|case-studies|stories|login|signin|signup|account|shop|checkout|cart)$/;
const targeted = (f: { path: string; pathPattern?: string }) => ![f.path, f.pathPattern ?? ""].some(p => p.split("/").some(seg => NOT_TARGETED.test(seg)));

export interface HeadTermFamily {
  path: string;
  programmatic: boolean;
  count: number;
  pathPattern?: string;
  sampled: { url: string; title?: string }[];
}

/**
 * 5–10 terms the site plainly targets: one per sampled family first (programmatic
 * families lead), then second samples, then examples of the strongest modifiers.
 */
export function deriveHeadTerms(families: HeadTermFamily[], modifiers: Modifier[], brand = "", max = 10): string[] {
  const out: string[] = [];
  const b = brand.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
  const branded = b ? new RegExp(`\\b${b.replace(/\s+/g, "\\s?")}\\b`, "i") : null;
  const add = (q: string | undefined) => {
    const t = q?.replace(/\s+/g, " ").trim();
    // Branded queries rank trivially and one-word slugs are too vague to check.
    if (!t || t.length < 3 || t.length > 80 || t.split(" ").length < 2 || branded?.test(t) || out.includes(t) || out.length >= max) return;
    out.push(t);
  };
  const fams = [...families]
    .filter(targeted)
    .sort((a, b) => Number(b.programmatic) - Number(a.programmatic) || b.count - a.count);
  const depth = Math.max(0, ...fams.map(f => f.sampled.length));
  for (let i = 0; i < depth; i++) for (const f of fams) if (f.sampled[i]) add(queryFromPage(f.sampled[i]!.title, f.sampled[i]!.url, brand));
  if (out.length < 5) {
    for (const m of modifiers) {
      if (!/^(vs|alternatives|best|template|calculator|generator|for \{persona\}|integration|how to)$/.test(m.modifier)) continue;
      for (const ex of m.examples) if (ex.startsWith("/")) add(queryFromPage(undefined, `https://x.invalid${ex}`, brand));
    }
  }
  return out;
}
