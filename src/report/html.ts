// Shareable single-file HTML report: brand header, scorecard, the written
// report (Markdown → HTML, no dependencies), clickable [E#] citations that
// expand the evidence inline, unknowns, and the full evidence appendix.
//
// Everything in a bundle is third-party text (page titles, ad copy, posts), and
// the narrative is model-written, so every string is escaped. Only http(s)
// links survive, only https images load, and a CSP meta tag pins the one inline
// script by hash: even if escaping were bypassed, injected script can't run.
import { createHash } from "node:crypto";
import { engines, type ChannelScore } from "../analyze/scorecard.js";
import type { ContentItem, Evidence } from "../evidence.js";
import type { EvidenceBundle } from "../index.js";
import { channelLabel } from "./markdown.js";

export const REPO_URL = "https://github.com/dansugc/reverse-engineer-marketing";
export const DANSUGC_URL = "https://dansugc.com/?utm_source=rem&utm_medium=html_export&utm_campaign=reverse-engineer-marketing";

export interface HtmlOptions {
  /** The written report (LLM / agent). The `## Evidence` appendix, if present, is stripped. */
  markdown?: string;
  /** <title> and og:title. Default "How {brand} does marketing". */
  title?: string;
  /** meta/og description. Default: the report's TL;DR. */
  description?: string;
  /** Absolute canonical URL (also og:url). */
  canonical?: string;
  /** JSON-LD object, embedded as application/ld+json. */
  jsonLd?: Record<string, unknown>;
  /** A link above the header, e.g. back to a gallery. */
  nav?: { href: string; label: string };
  /** Extra call to action under the report (gallery pages). */
  cta?: { title: string; body: string; href: string; label: string };
  /** A banner above the header, e.g. "this page moved" with a link to the canonical copy. */
  notice?: { text: string; href: string; label: string };
}

// ---------------------------------------------------------------- escaping

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export function escapeHtml(s: unknown): string {
  return String(s ?? "").replace(/[&<>"']/g, c => ESC[c]!);
}

/** http(s) or in-page anchors only; anything else (javascript:, data:, relative tricks) becomes "#". */
export function safeHref(u: unknown): string {
  const s = String(u ?? "").trim();
  if (/^#[A-Za-z0-9_-]*$/.test(s)) return s;
  try {
    const x = new URL(s);
    return x.protocol === "https:" || x.protocol === "http:" ? x.href : "#";
  } catch {
    return "#";
  }
}

/** Remote images must be https (mixed content and tracking pixels over http are dropped). */
export function safeImg(u: unknown): string | null {
  try {
    const x = new URL(String(u ?? "").trim());
    return x.protocol === "https:" && !/\s/.test(x.href) ? x.href : null;
  } catch {
    return null;
  }
}

/** JSON for a <script type="application/ld+json"> block: nothing can close the tag. */
export function jsonForScript(v: unknown): string {
  return JSON.stringify(v)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

// ---------------------------------------------------------------- markdown

const CITE_GROUP = /\[(E\d+(?:\s*[,;]\s*E\d+)*)\]/g;

/** Drop the evidence appendix that renderMarkdown appends under a narrative. */
export function stripAppendix(md: string): string {
  // renderMarkdown puts "---", then an optional "Text aimed at AI readers" section (kept), then "## Evidence" (dropped).
  const m = md.match(/\n-{3,}\s*\n+(?=## (?:Evidence|Text aimed at AI readers)\b)/);
  if (!m) return md.trim();
  let tail = md.slice(m.index! + m[0].length);
  const ev = tail.search(/(?:^|\n)## Evidence\b/);
  if (ev >= 0) tail = tail.slice(0, ev);
  return [md.slice(0, m.index).trim(), tail.trim()].filter(Boolean).join("\n\n");
}

/** Plain text for meta descriptions: no markdown, no citations. */
export function plainText(md: string): string {
  return md
    .replace(CITE_GROUP, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]*>/g, "")
    .replace(/^\s*(#{1,6}|>)\s*/gm, "")
    .replace(/[*`~]+|(^|\W)_+|_+(?=\W|$)/g, "$1")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function clipWords(s: string, n: number): string {
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), n * 0.6)).replace(/[\s,;:.-]+$/, "")}…`;
}

/** One- or two-sentence summary: the verdict line, else the first TL;DR bullet, else the likely engines. */
export function summarize(bundle: EvidenceBundle, markdown?: string, max = 200): string {
  if (markdown) {
    const md = stripAppendix(markdown);
    const verdict = md.match(/\*\*One-line verdict:?\*\*:?\s*(.+)/i)?.[1];
    if (verdict) return clipWords(plainText(verdict), max);
    const tldr = md.split(/^##\s+TL;?DR.*$/im)[1];
    const first = tldr?.split("\n").map(l => l.trim()).find(l => /^([-*+]|\d+\.)\s+/.test(l) || (l && !l.startsWith("#")));
    if (first) return clipWords(plainText(first.replace(/^([-*+]|\d+\.)\s+/, "")), max);
  }
  const top = engines(bundle.scorecard);
  const lead = `${bundle.brand}'s marketing, reverse engineered from public evidence`;
  if (!top.length) return clipWords(`${lead}: ads, SEO, social, founders and funnel, every claim linked to its source.`, max);
  return clipWords(`${lead}. Likely growth engines: ${top.map(c => `${channelLabel(c.channel)} (${c.signal})`).join("; ")}.`, max);
}

interface Ctx {
  known: Set<string>;
}

/** Inline Markdown → HTML. The input is escaped first; only our own tags are emitted. */
function inline(src: string, ctx: Ctx, slots: string[] = [], nested = false): string {
  const hold = (html: string) => `\u0000${slots.push(html) - 1}\u0000`;
  // Only the outer call strips NULs from the source; a nested call (link text) shares the slots and keeps them.
  let s = nested ? src : src.replace(/\u0000/g, "");
  // code spans
  s = s.replace(/(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/g, (_, _t, code) => hold(`<code>${escapeHtml(String(code).trim())}</code>`));
  // [text](url "title")
  s = s.replace(/\[([^\]\n]+)\]\(\s*<?([^\s)>]+)>?(?:\s+"[^"]*")?\s*\)/g, (m, text: string, url: string) => {
    if (/^E\d+(\s*[,;]\s*E\d+)*$/.test(text)) return m;
    const href = safeHref(url);
    return hold(`<a href="${escapeHtml(href)}" rel="noopener noreferrer" target="_blank">${inline(text, ctx, slots, true)}</a>`);
  });
  // <https://autolinks>
  s = s.replace(/<(https?:\/\/[^\s<>]+)>/g, (_, url: string) => hold(`<a href="${escapeHtml(safeHref(url))}" rel="noopener noreferrer" target="_blank">${escapeHtml(url)}</a>`));
  // bare URLs
  s = s.replace(/\bhttps?:\/\/[^\s<>()\[\]"']+[^\s<>()\[\]"'.,;:!?]/g, url => hold(`<a href="${escapeHtml(safeHref(url))}" rel="noopener noreferrer" target="_blank">${escapeHtml(url)}</a>`));
  // a few harmless attribute-less tags models like to use
  s = s.replace(/<(\/?)(sub|sup|kbd|mark|br)\s*\/?>/gi, (_, close: string, tag: string) => hold(tag.toLowerCase() === "br" ? "<br>" : `<${close}${tag.toLowerCase()}>`));
  // citations: [E1], [E1, E6], and bare E12 (only ids that exist in the bundle)
  s = s.replace(CITE_GROUP, (m, ids: string) => {
    const list = ids.split(/\s*[,;]\s*/);
    return list.every(id => ctx.known.has(id)) ? hold(list.map(cite).join("")) : m;
  });
  s = s.replace(/\bE\d+\b/g, id => (ctx.known.has(id) ? hold(cite(id)) : id));

  s = escapeHtml(s);
  s = s
    .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^\w])__(?=\S)([\s\S]*?\S)__(?!\w)/g, "$1<strong>$2</strong>")
    .replace(/~~(?=\S)([\s\S]*?\S)~~/g, "<del>$1</del>")
    .replace(/(^|[^*\w])\*(?=[^\s*])([^*\n]*?[^\s*])\*(?!\*)/g, "$1<em>$2</em>")
    .replace(/(^|[^\w])_(?=[^\s_])([^_\n]*?[^\s_])_(?!\w)/g, "$1<em>$2</em>");
  // restore placeholders (they may nest: link text containing a citation)
  for (let i = 0; i < 3 && s.includes("\u0000"); i++) s = s.replace(/\u0000(\d+)\u0000/g, (_, n) => slots[Number(n)] ?? "");
  return s;
}

function cite(id: string): string {
  return `<a class="cite" href="#ev-${id}" data-ev="${id}" aria-expanded="false" title="Show evidence ${id}">${id}</a>`;
}

function splitRow(line: string): string[] {
  const t = line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "");
  return t.split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, "|"));
}

const isTableSep = (l: string | undefined) => !!l && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l) && l.includes("-");
const LIST = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

/** Block-level Markdown → HTML: headings, paragraphs, lists (nested), quotes, code, tables, rules. */
export function markdownToHtml(md: string, opts: { known?: Iterable<string>; dropFirstH1?: boolean } = {}): string {
  const ctx: Ctx = { known: new Set(opts.known ?? []) };
  let lines = md.replace(/\r\n?/g, "\n").split("\n");
  if (opts.dropFirstH1) {
    const i = lines.findIndex(l => l.trim());
    if (i >= 0 && /^#\s/.test(lines[i]!)) lines = lines.slice(i + 1);
  }
  return blocks(lines, ctx);
}

function blocks(lines: string[], ctx: Ctx): string {
  const out: string[] = [];
  let i = 0;
  const startsBlock = (l: string, next?: string) =>
    /^\s*(#{1,6}\s|>|```|~~~)/.test(l) || LIST.test(l) || /^\s*([-*_])(\s*\1){2,}\s*$/.test(l) || (l.trim().startsWith("|") && isTableSep(next));
  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = line.match(/^\s*(```|~~~)\s*([\w-]*)/);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i]!.trim().startsWith(fence[1]!)) body.push(lines[i++]!);
      i++;
      out.push(`<pre><code${fence[2] ? ` class="lang-${escapeHtml(fence[2])}"` : ""}>${escapeHtml(body.join("\n"))}</code></pre>`);
      continue;
    }
    const h = line.match(/^\s*(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (h) {
      const level = Math.max(2, h[1]!.length); // the page owns the only <h1>
      const text = h[2]!;
      const id = slug(plainText(text));
      out.push(`<h${level}${id ? ` id="${id}"` : ""}>${inline(text, ctx)}</h${level}>`);
      i++;
      continue;
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      out.push("<hr>");
      i++;
      continue;
    }
    if (line.trim().startsWith("|") && isTableSep(lines[i + 1])) {
      const head = splitRow(line);
      const align = splitRow(lines[i + 1]!).map(c => (c.startsWith(":") && c.endsWith(":") ? "center" : c.endsWith(":") ? "right" : ""));
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i]!.trim().startsWith("|")) rows.push(splitRow(lines[i++]!));
      const td = (tag: string, c: string, k: number) => `<${tag}${align[k] ? ` style="text-align:${align[k]}"` : ""}>${inline(c, ctx)}</${tag}>`;
      out.push(
        `<div class="table"><table><thead><tr>${head.map((c, k) => td("th", c, k)).join("")}</tr></thead><tbody>${rows
          .map(r => `<tr>${head.map((_, k) => td("td", r[k] ?? "", k)).join("")}</tr>`)
          .join("")}</tbody></table></div>`,
      );
      continue;
    }
    if (/^\s*>/.test(line)) {
      const body: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i]!)) body.push(lines[i++]!.replace(/^\s*>\s?/, ""));
      out.push(`<blockquote>${blocks(body, ctx)}</blockquote>`);
      continue;
    }
    const li = line.match(LIST);
    if (li) {
      const base = li[1]!.length;
      const ordered = /\d/.test(li[2]!);
      const start = ordered ? parseInt(li[2]!, 10) : 1;
      const items: string[][] = [];
      while (i < lines.length) {
        const l = lines[i]!;
        const m = l.match(LIST);
        if (m && m[1]!.length <= base + 1 && /\d/.test(m[2]!) === ordered) {
          items.push([m[3]!]);
          i++;
        } else if (m && m[1]!.length <= base + 1) break; // switched list type
        else if (!l.trim()) {
          // a blank line ends the list unless the next line continues it (indented or another item)
          const n = lines[i + 1];
          if (n !== undefined && (/^\s{2,}\S/.test(n) || (LIST.test(n) && n.match(LIST)![1]!.length <= base + 1 && /\d/.test(n.match(LIST)![2]!) === ordered))) {
            items[items.length - 1]!.push("");
            i++;
          } else break;
        } else if (l.match(/^\s*/)![0].length > base || (!startsBlock(l, lines[i + 1]) && items.length)) {
          items[items.length - 1]!.push(l.slice(Math.min(base + 2, l.match(/^\s*/)![0].length)));
          i++;
        } else break;
      }
      const tag = ordered ? "ol" : "ul";
      out.push(
        `<${tag}${ordered && start !== 1 ? ` start="${start}"` : ""}>${items
          .map(it => {
            const [first, ...rest] = it;
            const sub = rest.join("\n").trim() ? blocks(rest, ctx) : "";
            return `<li>${inline(first!, ctx)}${sub}</li>`;
          })
          .join("")}</${tag}>`,
      );
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i]!.trim() && !(para.length && startsBlock(lines[i]!, lines[i + 1]))) para.push(lines[i++]!.trim());
    out.push(`<p>${para.map(p => inline(p, ctx)).join("<br>")}</p>`);
  }
  return out.join("\n");
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

// ---------------------------------------------------------------- page parts

const AREAS: [string, string[]][] = [
  ["Website, offer & funnel", ["website", "tracking"]],
  ["Paid", ["meta_ads", "google_ads", "linkedin_ads", "apple_ads", "reddit_ads"]],
  ["Organic social", ["tiktok", "instagram", "youtube", "x", "linkedin", "threads"]],
  ["SEO & AI search", ["seo"]],
  ["Founders & people", ["founders", "wikidata"]],
  ["Community & launches", ["reddit", "hackernews", "producthunt"]],
  ["Apps", ["appstore"]],
  ["Positioning over time", ["wayback"]],
];

const DOTS = (n: number) => `<span class="bars" aria-label="strength ${n} of 3">${[1, 2, 3].map(i => `<i${i <= n ? ' class="on"' : ""}></i>`).join("")}</span>`;

function scorecardHtml(card: ChannelScore[]): string {
  const rows = card.filter(c => c.status !== "unknown" || c.strength > 0).sort((a, b) => b.strength - a.strength);
  if (!rows.length) return `<p class="muted">Not enough evidence to score any channel. See the unknowns below.</p>`;
  return `<div class="table"><table class="scorecard"><thead><tr><th>Channel</th><th>Status</th><th>Strength</th><th>What we saw</th><th>Evidence</th></tr></thead><tbody>${rows
    .map(
      c =>
        `<tr><td><b>${escapeHtml(channelLabel(c.channel))}</b></td><td><span class="status s-${escapeHtml(c.status)}">${escapeHtml(c.status)}</span></td><td>${DOTS(c.strength)}</td><td>${escapeHtml(c.signal)}</td><td class="cites">${c.evidence
          .map(id => cite(escapeHtml(id)))
          .join("")}</td></tr>`,
    )
    .join("")}</tbody></table></div>`;
}

function evidenceCard(e: Evidence): string {
  let json = JSON.stringify(e.data, null, 2) ?? "null";
  if (json.length > 5000) json = `${json.slice(0, 5000)}\n… (clipped, ${json.length.toLocaleString("en-US")} chars in evidence.json)`;
  const url = e.url ? safeHref(e.url) : null;
  return `<div class="ev-body"><p class="ev-meta">${escapeHtml(e.source)} · ${e.kind === "derivation" ? "derived" : "observed"} ${escapeHtml(String(e.observedAt ?? "").slice(0, 10))}${
    url && url !== "#" ? ` · <a href="${escapeHtml(url)}" rel="noopener noreferrer" target="_blank">source ↗</a>` : ""
  }</p><pre>${escapeHtml(json)}</pre></div>`;
}

function evidenceHtml(bundle: EvidenceBundle): string {
  const seen = new Set<string>();
  const groups = AREAS.map(([title, sources]) => {
    const items = bundle.evidence.filter(e => sources.includes(e.source));
    items.forEach(e => seen.add(e.id));
    return [title, items] as const;
  });
  const rest = bundle.evidence.filter(e => !seen.has(e.id));
  if (rest.length) groups.push(["Other", rest]);
  return groups
    .filter(([, items]) => items.length)
    .map(
      ([title, items]) =>
        `<h3>${escapeHtml(title)}</h3>${items
          .map(e => `<details class="ev" id="ev-${escapeHtml(e.id)}"><summary><span class="eid">${escapeHtml(e.id)}</span><span class="et">${escapeHtml(e.title)}</span></summary>${evidenceCard(e)}</details>`)
          .join("")}`,
    )
    .join("");
}

function unknownsHtml(bundle: EvidenceBundle): string {
  if (!bundle.unknowns.length) return "";
  return `<section class="card" id="unknowns"><h2>Unknowns &amp; how to check</h2><p class="muted">Not checked, blocked or unavailable. Unknown never means "they don't do it".</p><ul class="unknowns">${bundle.unknowns
    .map(u => {
      const href = u.manualCheck ? safeHref(u.manualCheck) : "#";
      return `<li><b>${escapeHtml(channelLabel(String(u.channel)))}</b> ${escapeHtml(u.reason)}${href !== "#" ? ` <a href="${escapeHtml(href)}" rel="noopener noreferrer" target="_blank">check by hand ↗</a>` : ""}</li>`;
    })
    .join("")}</ul></section>`;
}

const PLATFORM: Record<string, string> = {
  meta_ads: "Meta ad",
  google_ads: "Google ad",
  linkedin_ads: "LinkedIn ad",
  apple_ads: "Apple Search Ad",
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
  x: "X",
  linkedin: "LinkedIn",
  reddit: "Reddit",
};

function fmtN(n: number): string {
  return n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}K` : n.toLocaleString("en-US");
}

function contentHtml(items: ContentItem[]): string {
  const score = (c: ContentItem) => c.metrics?.views ?? c.metrics?.likes ?? c.metrics?.score ?? c.metrics?.runningDays ?? 0;
  const top = [...items].sort((a, b) => (b.tags?.length ? 1 : 0) - (a.tags?.length ? 1 : 0) || score(b) - score(a)).slice(0, 12);
  if (!top.length) return "";
  return `<section class="card" id="posts"><h2>Posts &amp; ads sample</h2><p class="muted">The top ${top.length} of ${items.length} collected. Thumbnails are the platforms' own links and can expire.</p><div class="posts">${top
    .map(c => {
      const thumb = safeImg(c.thumb);
      const m = c.metrics ?? {};
      const stats = [
        m.runningDays != null ? `${m.runningDays}d running` : "",
        m.views != null ? `${fmtN(m.views)} views` : "",
        m.likes != null ? `${fmtN(m.likes)} likes` : "",
        m.score != null ? `${fmtN(m.score)} upvotes` : "",
        (m.variants ?? 0) > 1 ? `${m.variants} variants` : "",
      ].filter(Boolean);
      return `<a class="post" href="${escapeHtml(safeHref(c.url))}" rel="noopener noreferrer" target="_blank">${
        thumb ? `<img src="${escapeHtml(thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-hide-on-error>` : ""
      }<span class="pl">${escapeHtml(PLATFORM[c.platform] ?? c.platform)}${c.status ? ` · ${c.status === "active" ? "active" : "inactive"}` : ""}${c.date ? ` · ${escapeHtml(c.date)}` : ""}</span>${
        c.title ? `<b>${escapeHtml(clipWords(c.title, 120))}</b>` : ""
      }${c.text ? `<span class="tx">${escapeHtml(clipWords(c.text, 220))}</span>` : ""}${stats.length ? `<span class="st">${escapeHtml(stats.join(" · "))}</span>` : ""}</a>`;
    })
    .join("")}</div></section>`;
}

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .map(w => w[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?"
  );
}

function logoHtml(bundle: EvidenceBundle): string {
  const urls = [bundle.identity?.logo, ...(bundle.identity?.logos ?? []).map(l => l.url)].map(safeImg).filter((u): u is string => !!u);
  const uniq = [...new Set(urls)];
  const fallback = `<span class="logo-fallback"${uniq.length ? " hidden" : ""}>${escapeHtml(initials(bundle.brand))}</span>`;
  if (!uniq.length) return fallback;
  return `<img class="logo" src="${escapeHtml(uniq[0]!)}" data-next="${escapeHtml(uniq.slice(1, 5).join(" "))}" alt="${escapeHtml(bundle.brand)} logo" width="56" height="56" referrerpolicy="no-referrer">${fallback}`;
}

// The only script on the page. Its hash goes into the CSP, so nothing else can run.
const SCRIPT = `(function(){
var d=document;
function panelFor(host,id){var list=host.tagName==="LI"?host.children:[];for(var i=0;i<list.length;i++){if(list[i].classList.contains("ev-inline")&&list[i].getAttribute("data-ev")===id)return list[i];}
for(var n=host.nextElementSibling;n&&n.classList.contains("ev-inline");n=n.nextElementSibling){if(n.getAttribute("data-ev")===id)return n;}return null;}
d.addEventListener("click",function(e){
var x=e.target.closest&&e.target.closest(".ev-close");if(x){var p=x.closest(".ev-inline");if(p){var o=d.querySelector('a.cite[aria-expanded="true"][data-ev="'+p.getAttribute("data-ev")+'"]');p.remove();if(o){o.setAttribute("aria-expanded","false");o.focus();}}return;}
var a=e.target.closest&&e.target.closest("a.cite");if(!a)return;
var id=a.getAttribute("data-ev"),src=d.getElementById("ev-"+id);if(!src||a.closest(".ev-inline"))return;
e.preventDefault();
var host=a.closest("li,p,blockquote,h2,h3,h4,table")||a.parentNode;
var open=panelFor(host,id);if(open){open.remove();a.setAttribute("aria-expanded","false");return;}
var p=d.createElement("div");p.className="ev-inline";p.setAttribute("data-ev",id);p.setAttribute("role","region");
var h=d.createElement("div");h.className="ev-head";var t=d.createElement("b");t.textContent=src.querySelector(".eid").textContent+" · "+src.querySelector(".et").textContent;
var c=d.createElement("button");c.type="button";c.className="ev-close";c.setAttribute("aria-label","Close evidence");c.textContent="✕";h.appendChild(t);h.appendChild(c);
p.setAttribute("aria-label","Evidence "+id);p.appendChild(h);p.appendChild(src.querySelector(".ev-body").cloneNode(true));
if(host.tagName==="LI")host.appendChild(p);else host.parentNode.insertBefore(p,host.nextSibling);
a.setAttribute("aria-expanded","true");
});
function openHash(){var h=location.hash;if(/^#ev-E\\d+$/.test(h)){var el=d.getElementById(h.slice(1));if(el)el.open=true;}}
window.addEventListener("hashchange",openHash);openHash();
window.addEventListener("beforeprint",function(){d.querySelectorAll("details.ev").forEach(function(x){x.open=true;});});
d.querySelectorAll("img.logo").forEach(function(img){img.addEventListener("error",function(){var next=(img.getAttribute("data-next")||"").split(" ").filter(Boolean);if(next.length){img.setAttribute("data-next",next.slice(1).join(" "));img.src=next[0];}else{img.hidden=true;var f=img.nextElementSibling;if(f)f.hidden=false;}});});
d.querySelectorAll("img[data-hide-on-error]").forEach(function(img){img.addEventListener("error",function(){img.remove();});});
})();`;
const SCRIPT_HASH = createHash("sha256").update(SCRIPT).digest("base64");
export const CSP = `default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; script-src 'sha256-${SCRIPT_HASH}'; base-uri 'none'; form-action 'none'`;

const CSS = `
:root{--bg:#f7f7f5;--surface:#fff;--surface-2:#f1f1ee;--border:#e4e4df;--text:#171717;--muted:#6b6b66;--faint:#9a9a94;--accent:#ff4f00;--accent-soft:#fff0e8;--ok:#15803d;--warn:#b45309;--radius:14px;color-scheme:light dark}
@media (prefers-color-scheme:dark){:root{--bg:#0d0d0c;--surface:#161615;--surface-2:#1d1d1b;--border:#2a2a27;--text:#ededea;--muted:#a3a39d;--faint:#6f6f69;--accent:#ff6a24;--accent-soft:#2a1608;--ok:#4ade80;--warn:#fbbf24}}
*{box-sizing:border-box}html,body{margin:0}
body{background:var(--bg);color:var(--text);font:16px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}
.wrap{max-width:960px;margin:0 auto;padding:28px 20px 64px}
.nav{font-size:14px;margin-bottom:18px;display:inline-block}
header.hero{display:flex;gap:18px;align-items:center;margin-bottom:10px}
.logo,.logo-fallback{width:56px;height:56px;border-radius:14px;flex:none;object-fit:contain;background:var(--surface-2);border:1px solid var(--border)}
.logo-fallback{display:grid;place-items:center;font-weight:700;color:var(--accent);background:var(--accent-soft)}
.logo-fallback[hidden],.logo[hidden]{display:none}
h1{font-size:clamp(28px,5vw,42px);line-height:1.08;letter-spacing:-1.2px;margin:0;text-wrap:balance}
.sub{color:var(--muted);font-size:14px;margin:4px 0 0}
.summary{font-size:18px;color:color-mix(in srgb,var(--text) 85%,var(--muted));margin:18px 0 22px;max-width:760px;text-wrap:pretty}
.stats{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:26px}
.stats span{font-size:13px;color:var(--muted);border:1px solid var(--border);background:var(--surface);border-radius:999px;padding:3px 11px}
.stats b{color:var(--text)}
.card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:clamp(18px,3.5vw,36px);margin:0 0 18px}
.card>h2:first-child{margin-top:0;padding-top:0;border-top:0}
h2{font-size:22px;letter-spacing:-.5px;margin:36px 0 12px;padding-top:20px;border-top:1px solid var(--border)}
h3{font-size:17px;margin:26px 0 8px}h4{font-size:15px;margin:20px 0 6px}
.report>:first-child{margin-top:0;padding-top:0;border-top:0}
.report p,.report li{color:color-mix(in srgb,var(--text) 90%,var(--muted))}
ul,ol{padding-left:22px}li{margin:5px 0}
blockquote{margin:16px 0;padding:2px 16px;border-left:3px solid var(--accent);color:var(--muted)}
code{font:13.5px ui-monospace,SFMono-Regular,Menlo,monospace;background:var(--surface-2);padding:1px 5px;border-radius:5px}
pre{background:var(--surface-2);padding:14px;border-radius:10px;overflow:auto;font:12.5px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap;word-break:break-word;margin:0}
pre code{background:none;padding:0}
hr{border:0;border-top:1px solid var(--border);margin:28px 0}
.table{overflow-x:auto;margin:14px 0}
table{width:100%;border-collapse:collapse;font-size:14px}
th,td{border-bottom:1px solid var(--border);padding:8px 10px;text-align:left;vertical-align:top}
th{font-weight:600;color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.4px}
.muted{color:var(--muted);font-size:14px}
.status{font-size:12px;font-weight:600;border:1px solid var(--border);border-radius:999px;padding:1px 8px;white-space:nowrap}
.s-active{color:var(--ok)}.s-likely{color:var(--accent)}.s-dormant{color:var(--warn)}.s-none,.s-unknown{color:var(--faint)}
.bars{display:inline-flex;gap:3px}.bars i{width:14px;height:6px;border-radius:3px;background:var(--border)}.bars i.on{background:var(--accent)}
.cites{white-space:nowrap}
.cite{display:inline-block;padding:0 5px;margin:0 1px;border-radius:5px;background:var(--accent-soft);color:var(--accent);font:600 11.5px/18px ui-monospace,SFMono-Regular,Menlo,monospace;vertical-align:1px;text-decoration:none}
.cite:hover{text-decoration:none;filter:brightness(.95)}.cite[aria-expanded=true]{background:var(--accent);color:#fff}
.cite:focus-visible,.ev summary:focus-visible,.ev-close:focus-visible,a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.ev-inline{margin:10px 0 14px;border:1px solid color-mix(in srgb,var(--accent) 35%,var(--border));border-radius:12px;background:var(--bg);padding:12px 14px}
.ev-head{display:flex;gap:10px;align-items:flex-start;font-size:14px;margin-bottom:6px}
.ev-close{margin-left:auto;flex:none;width:26px;height:26px;border-radius:7px;border:1px solid var(--border);background:var(--surface);color:var(--text);cursor:pointer}
.ev-inline pre{max-height:320px}
.ev-meta{font-size:12.5px;color:var(--faint);margin:0 0 8px}
details.ev{border-top:1px solid var(--border)}
details.ev summary{cursor:pointer;padding:9px 0;display:flex;gap:10px;font-size:14px;list-style:none}
details.ev summary::-webkit-details-marker{display:none}
details.ev summary::before{content:"▸";color:var(--faint);width:10px;flex:none}
details.ev[open] summary::before{content:"▾"}
details.ev .ev-body{padding:0 0 14px 20px}
details.ev:target{background:var(--accent-soft);border-radius:8px}
.eid{font:600 12px/22px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--accent);flex:none;min-width:34px}
.et{min-width:0}
.unknowns li{margin:8px 0}
.posts{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
.post{display:flex;flex-direction:column;gap:6px;border:1px solid var(--border);border-radius:12px;overflow:hidden;color:var(--text);background:var(--bg);padding:0 0 12px}
.post:hover{text-decoration:none;border-color:var(--faint)}
.post img{width:100%;aspect-ratio:4/5;object-fit:cover;background:var(--surface-2)}
.post>span,.post>b{padding:0 12px}.post .pl{font-size:12px;color:var(--muted);padding-top:10px}.post b{font-size:14px;line-height:1.35}
.post .tx{font-size:13px;color:var(--muted);display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
.post .st{font-size:12px;color:var(--faint)}
.cta{display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:18px 20px;border-radius:var(--radius);background:var(--accent-soft);border:1px solid color-mix(in srgb,var(--accent) 25%,var(--border));margin:0 0 18px}
.cta b{display:block}.cta span{font-size:14px;color:var(--muted)}
.btn{display:inline-flex;align-items:center;height:40px;padding:0 16px;border-radius:10px;background:var(--text);color:var(--bg);font-weight:600;font-size:14px;white-space:nowrap}
.btn:hover{text-decoration:none;opacity:.9}
footer{margin-top:28px;color:var(--muted);font-size:13.5px;text-align:center}
footer p{margin:4px 0}
@media (max-width:640px){header.hero{align-items:flex-start}.wrap{padding-top:18px}th,td{padding:7px 6px}
.scorecard thead{display:none}.scorecard,.scorecard tbody{display:block}.scorecard tr{display:grid;grid-template-columns:1fr auto auto;gap:4px 10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--border)}.scorecard td{border:0;padding:0}.scorecard td:nth-child(4){grid-column:1/-1;color:var(--muted);font-size:14px}.scorecard td:nth-child(5){grid-column:1/-1}}
@media print{
:root{--bg:#fff;--surface:#fff;--surface-2:#f4f4f2;--border:#ddd;--text:#111;--muted:#555;--faint:#777;--accent:#c2410c;--accent-soft:#fff3ec}
body{font-size:12pt}.wrap{max-width:none;padding:0}.card{border:0;padding:0;margin-bottom:12pt}.nav,.ev-close,.cta{display:none}
details.ev{break-inside:avoid}pre{white-space:pre-wrap;max-height:none}a{color:inherit}.report a[href^="http"]::after{content:" (" attr(href) ")";font-size:9pt;color:#777;word-break:break-all}
h2{break-after:avoid}.posts{display:none}
}`;

// ---------------------------------------------------------------- page

export function renderHtml(bundle: EvidenceBundle, opts: HtmlOptions = {}): string {
  const known = new Set(bundle.evidence.map(e => e.id));
  let narrative = opts.markdown?.trim() ? stripAppendix(opts.markdown) : "";
  // The verdict line becomes the hero summary (with live citations) instead of repeating inside the report.
  const verdictLine = narrative.match(/^\s*\*\*One-line verdict:?\*\*:?\s*(.+)$/im);
  const hero = verdictLine
    ? markdownToHtml(verdictLine[1]!, { known }).replace(/^<p>|<\/p>$/g, "")
    : escapeHtml(summarize(bundle, narrative || undefined, 320));
  const title = opts.title ?? `How ${bundle.brand} does marketing`;
  const description = opts.description ?? summarize(bundle, narrative || undefined);
  const date = bundle.generatedAt.slice(0, 10);
  const logo = [bundle.identity?.logo, ...(bundle.identity?.logos ?? []).map(l => l.url)].map(safeImg).find(Boolean);
  const canonical = opts.canonical ? safeHref(opts.canonical) : null;
  const top = engines(bundle.scorecard);

  const head = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1">`,
    `<meta http-equiv="Content-Security-Policy" content="${CSP}">`,
    `<meta name="referrer" content="no-referrer">`,
    `<meta name="color-scheme" content="light dark">`,
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
    canonical && canonical !== "#" ? `<link rel="canonical" href="${escapeHtml(canonical)}">` : "",
    `<meta property="og:type" content="article">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    canonical && canonical !== "#" ? `<meta property="og:url" content="${escapeHtml(canonical)}">` : "",
    logo ? `<meta property="og:image" content="${escapeHtml(logo)}">` : "",
    `<meta property="og:site_name" content="REM: Reverse Engineer Marketing">`,
    `<meta property="article:published_time" content="${escapeHtml(bundle.generatedAt)}">`,
    `<meta name="twitter:card" content="summary">`,
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(description)}">`,
    logo ? `<meta name="twitter:image" content="${escapeHtml(logo)}">` : "",
    `<meta name="generator" content="reverse-engineer-marketing ${escapeHtml(bundle.tool?.version ?? "")}">`,
    opts.jsonLd ? `<script type="application/ld+json">${jsonForScript(opts.jsonLd)}</script>` : "",
    `<style>${CSS}</style>`,
  ].filter(Boolean);

  const stats = [
    `<span><b>${bundle.evidence.length}</b> evidence items</span>`,
    `<span><b>${bundle.unknowns.length}</b> unknowns</span>`,
    bundle.content?.length ? `<span><b>${bundle.content.length}</b> posts &amp; ads</span>` : "",
    top.length ? `<span>Likely engines: <b>${top.map(c => escapeHtml(channelLabel(c.channel))).join(", ")}</b></span>` : "",
    `<span>Harness <b>v${escapeHtml(bundle.harness?.version ?? "?")}</b></span>`,
  ].filter(Boolean);

  const report = narrative
    ? `<section class="card report" id="report">${markdownToHtml(verdictLine ? narrative.replace(verdictLine[0], "") : narrative, { known, dropFirstH1: true })}</section>`
    : `<section class="card report" id="report"><h2>Evidence report</h2><p class="muted">No written strategy for this run: this page lists what REM observed. Run REM with Claude Code, Codex or an Anthropic key for the written playbook. Every row cites its evidence; click an id to see it.</p></section>`;

  const cta = opts.cta
    ? `<aside class="cta"><div><b>${escapeHtml(opts.cta.title)}</b><span>${escapeHtml(opts.cta.body)}</span></div><a class="btn" href="${escapeHtml(safeHref(opts.cta.href))}" rel="noopener">${escapeHtml(opts.cta.label)}</a></aside>`
    : "";

  const notice = opts.notice
    ? `<aside class="cta"><span>${escapeHtml(opts.notice.text)}</span><a class="btn" href="${escapeHtml(safeHref(opts.notice.href))}" rel="noopener">${escapeHtml(opts.notice.label)}</a></aside>`
    : "";

  const body = `<div class="wrap">
${opts.nav ? `<a class="nav" href="${escapeHtml(opts.nav.href.startsWith("/") || opts.nav.href.startsWith("../") ? opts.nav.href : safeHref(opts.nav.href))}">← ${escapeHtml(opts.nav.label)}</a>` : ""}
${notice}
<header class="hero">${logoHtml(bundle)}<div><h1>How ${escapeHtml(bundle.brand)} does marketing</h1><p class="sub">${escapeHtml(bundle.target?.domain ?? bundle.target?.input ?? "")} · teardown from ${escapeHtml(date)} · public evidence only</p></div></header>
<p class="summary">${hero}</p>
<div class="stats">${stats.join("")}</div>
<section class="card" id="scorecard"><h2>Channel scorecard</h2><p class="muted">Deterministic, no AI: what was observed per channel, with the evidence behind each row.</p>${scorecardHtml(bundle.scorecard)}</section>
${report}
${cta}
${contentHtml(bundle.content ?? [])}
${unknownsHtml(bundle)}
<section class="card" id="evidence"><h2>Evidence</h2><p class="muted">Every item is an observation (seen at a URL or API) or a derivation (computed from observations).</p>${evidenceHtml(bundle)}</section>
<footer><p>Generated by <a href="${REPO_URL}" rel="noopener">REM</a>, free and open source · <code>npx reverse-engineer-marketing &lt;url&gt;</code></p><p>Need UGC creatives to run what you found? <a href="${DANSUGC_URL}" rel="noopener">DansUGC</a>, real-creator UGC for your ads.</p><p class="muted">Harness v${escapeHtml(bundle.harness?.version ?? "?")} (${escapeHtml(bundle.harness?.sha ?? "")}) · REM v${escapeHtml(bundle.tool?.version ?? "")} · ${escapeHtml(bundle.generatedAt)}</p></footer>
</div>`;

  return `<!doctype html>\n<html lang="en">\n<head>\n${head.join("\n")}\n</head>\n<body>\n${body}\n<script>${SCRIPT}</script>\n</body>\n</html>\n`;
}

/** File name for a downloaded report: calai.app-2026-10-18.html */
export function htmlFileName(bundle: EvidenceBundle): string {
  return `${(bundle.target?.domain ?? bundle.brand).replace(/[^a-z0-9.-]/gi, "_")}-${bundle.generatedAt.slice(0, 10)}.html`;
}
