// GEO answer check: ask an assistant the category questions a buyer would ask and
// see whether the brand is named (cited) and which SEO competitors are. Pure apart
// from the injected `ask`, so any engine (Claude, Codex, a search-grounded API) can
// be plugged in by the caller.
import type { EvidenceBundle } from "../index.js";
import { clip } from "../http.js";
import { fence } from "../untrusted.js";
import { registrable } from "../sources/seo-external.js";

type Bundle = Pick<EvidenceBundle, "evidence" | "brand"> & { target?: Pick<EvidenceBundle["target"], "domain"> };

const ev = (b: Bundle, source: string, prefix: string): any => b.evidence.find(e => e.source === source && e.title.startsWith(prefix))?.data;

const NOUNS = "apps?|tools?|platforms?|software|systems?|solutions?|services?|trackers?|assistants?|workspaces?|suites?|crms?|cms|apis?|editors?|builders?|generators?|managers?";

/**
 * Category phrase from the homepage pitch: "The product development system for teams"
 * → "product development"; "AI-powered app for easy calorie tracking" → "calorie tracking".
 */
export function categoryFrom(texts: string[]): { category: string; noun: string } | null {
  for (const raw of texts) {
    const t = raw.replace(/\s+/g, " ").trim();
    if (!t) continue;
    // "... app for (easy) calorie tracking" / "tool for planning and building products"
    let m = t.match(new RegExp(`\\b(${NOUNS})\\s+for\\s+(?:easy\\s+|simple\\s+|modern\\s+|better\\s+)?([a-z][a-z -]{2,40}?)(?=[.,!|–—:;]|\\s+(?:with|that|in|by|and|to)\\b|$)`, "i"));
    if (m && !/^(teams?|you|everyone|people|businesses|companies|agents?)$/i.test(m[2]!.trim())) return { category: m[2]!.trim().toLowerCase(), noun: m[1]!.toLowerCase() };
    // "The product development system", "an AI calorie tracker"
    m = t.match(new RegExp(`\\b(?:the|an?|#1|best)\\s+((?:[A-Za-z-]+\\s+){0,3}?[A-Za-z-]+)\\s+(${NOUNS})\\b`, "i"));
    if (m && !/^(new|best|only|first|easiest|simplest|fastest)$/i.test(m[1]!)) return { category: m[1]!.toLowerCase().replace(/^(ai-powered|purpose-built|modern|simple|easy)\s+/, ""), noun: m[2]!.toLowerCase() };
  }
  return null;
}

/** 3–5 non-branded category questions built from the keyword map and positioning. */
export function geoQuestions(bundle: Bundle): string[] {
  const pos = ev(bundle, "website", "Homepage positioning") ?? {};
  const kw = ev(bundle, "seo", "SEO keyword map") ?? {};
  const rk = ev(bundle, "seo", "SEO rankings") ?? {};
  const cat = categoryFrom([pos.metaDescription, ...(pos.h1 ?? []), pos.title].filter((x): x is string => typeof x === "string"));
  const out: string[] = [];
  const add = (q: string) => {
    const t = q.replace(/\s+/g, " ").trim();
    if (t && !out.some(o => o.toLowerCase() === t.toLowerCase()) && out.length < 5) out.push(t);
  };
  if (cat) {
    const plural = /s$/.test(cat.noun) || cat.noun === "software" ? cat.noun : `${cat.noun}s`;
    add(`What are the best ${cat.category} ${plural}?`);
  }
  for (const term of (kw.headTerms ?? []) as string[]) {
    if (out.length >= 4) break;
    const t = term.toLowerCase();
    if (/\bvs\b/.test(t)) add(`${term}: which is better?`);
    else if (/^(how|what|why|when|which|can|does|do|is|are|should)\b/.test(t)) add(`${term.charAt(0).toUpperCase()}${term.slice(1)}?`);
    else if (/^(best|top)\b/.test(t)) add(`What are the ${t}?`);
    else if (/\balternatives?\b/.test(t)) add(`What are the best ${t}?`);
    else add(`What is the best option for ${t}?`);
  }
  const rival = (rk.competitors ?? [])[0]?.domain as string | undefined;
  if (rival && out.length < 5) add(`What are the best alternatives to ${rival.split(".")[0]}?`);
  if (cat && out.length < 3) add(`Which ${cat.category} ${cat.noun} would you recommend for a small team?`);
  if (cat && out.length < 3) add(`What are popular ${cat.category} ${cat.noun}s right now?`);
  if (out.length < 3) add(`What are the best alternatives to ${bundle.brand}?`);
  return out.slice(0, 5);
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Case-insensitive, spacing/punctuation-tolerant patterns for a brand: "Cal AI" ↔ "CalAI", "cal-ai", "calai.app". */
export function brandPatterns(brand: string, domain?: string): RegExp[] {
  const out: RegExp[] = [];
  const words = brand.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (words.length) out.push(new RegExp(`(?<![a-z0-9])${words.map(escape).join("[\\s.\\-_]?")}(?![a-z0-9])`, "i"));
  if (domain) {
    const host = domain.toLowerCase().replace(/^www\./, "");
    out.push(new RegExp(`(?<![a-z0-9])(?:www\\.)?${escape(host)}(?![a-z0-9])`, "i"));
    const label = registrable(host).split(".")[0]!;
    if (label.length >= 4 && label !== words.join("")) out.push(new RegExp(`(?<![a-z0-9])${escape(label)}(?![a-z0-9])`, "i"));
  }
  return out;
}

export function mentions(text: string, patterns: RegExp[]): number {
  for (const re of patterns) {
    const m = re.exec(text);
    if (m) return m.index;
  }
  return -1;
}

const PLATFORMS = /^(youtube|reddit|wikipedia|quora|medium|linkedin|facebook|instagram|tiktok|x|twitter|pinterest|amazon|google|apple|github)\./;

/** Competitor domains worth looking for: SEO ranking competitors (platforms excluded). */
function competitorDomains(bundle: Bundle): string[] {
  const rk = ev(bundle, "seo", "SEO rankings") ?? {};
  const fromChecks = ((rk.checks ?? []) as any[]).flatMap(c => (c.competitors ?? []).map((x: any) => String(x.domain)));
  const list = [...((rk.competitors ?? []) as any[]).map(c => String(c.domain)), ...fromChecks];
  return [...new Set(list.filter(d => d.includes(".") && !PLATFORMS.test(d)))].slice(0, 20);
}

export interface GeoCheckResult {
  questions: { q: string; excerpt: string; cited: boolean; competitorsMentioned: string[]; error?: string }[];
  cited: number;
  asked: number;
}

/** Ask each question; record whether the brand is named and which competitors are. */
export async function runGeoCheck(bundle: Bundle, ask: (q: string) => Promise<string>, questions = geoQuestions(bundle)): Promise<GeoCheckResult> {
  const brandRe = brandPatterns(bundle.brand, bundle.target?.domain);
  const rivals = competitorDomains(bundle).map(d => ({ domain: d, re: brandPatterns(d.split(".")[0]!, d) }));
  const out: GeoCheckResult["questions"] = [];
  for (const q of questions) {
    let answer = "";
    let error: string | undefined;
    try {
      // Plain text for matching and the excerpt: drop Markdown emphasis and code marks.
      answer = String((await ask(q)) ?? "").replace(/\*\*|__|`/g, "");
    } catch (err) {
      error = clip(err instanceof Error ? err.message : String(err), 160);
    }
    const at = mentions(answer, brandRe);
    // Excerpt around the brand mention when there is one, else the start of the answer.
    const start = at > 120 ? at - 120 : 0;
    const excerpt = clip(`${start ? "…" : ""}${answer.slice(start, start + 400)}`, 400);
    out.push({ q, excerpt, cited: at >= 0, competitorsMentioned: rivals.filter(r => mentions(answer, r.re) >= 0).map(r => r.domain), ...(error ? { error } : {}) });
  }
  return { questions: out, cited: out.filter(x => x.cited).length, asked: out.length };
}

/** Parse a model's one-question-per-line reply, dropping numbering, the brand, and anything that isn't a question. */
export function parseQuestions(reply: string, bundle: Bundle, max = 5): string[] {
  const brandRe = brandPatterns(bundle.brand, bundle.target?.domain);
  const out: string[] = [];
  for (const raw of reply.split(/\r?\n/)) {
    const q = raw.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").replace(/^["'“]|["'”]$/g, "").trim();
    if (q.length < 12 || q.length > 160 || !q.endsWith("?") || mentions(q, brandRe) >= 0) continue;
    if (!out.some(o => o.toLowerCase() === q.toLowerCase())) out.push(q);
    if (out.length >= max) break;
  }
  return out;
}

/**
 * Buyer questions written by the same engine from the homepage pitch: "What's the best app to count
 * calories from a photo?" beats questions built from blog keywords. The pitch is third-party text, so
 * it goes in a fence; the reply is only ever used as questions.
 */
export async function modelQuestions(bundle: Bundle, ask: (q: string) => Promise<string>): Promise<string[]> {
  const pos = ev(bundle, "website", "Homepage positioning") ?? {};
  const pitch = [pos.title, pos.metaDescription, ...(pos.h1 ?? []).slice(0, 2), ...(pos.h2 ?? []).slice(0, 4)].filter((x): x is string => typeof x === "string" && x.trim() !== "");
  if (!pitch.length) return [];
  const prompt = [
    "Below is the homepage copy of a product. Write 4 questions a potential buyer would type into an AI assistant when looking for this kind of product, before they know which brand to pick.",
    "Rules: do not name the product, its company or its website; ask about the category or the job to be done (e.g. \"What is the best app for …?\", \"Which tool should I use to …?\"); make at least two of them broad (the category in general, e.g. \"What are the best calorie tracking apps?\") rather than describing this product's distinctive features; one question per line, nothing else.",
    fence(pitch.map(t => clip(t, 200)).join("\n")),
  ].join("\n\n");
  return parseQuestions(await ask(prompt), bundle, 4);
}
