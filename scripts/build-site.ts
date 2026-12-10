// Static teardown gallery for GitHub Pages: every examples/<domain>.evidence.json
// (+ <domain>.md if present) becomes site/teardowns/<domain>/index.html, plus a
// landing page, sitemap.xml, robots.txt and llms.txt.
//
//   npx tsx scripts/build-site.ts            (REM_SITE_URL overrides the base URL)
//
// Each teardown's canonical home is dansugc.com/teardowns/<domain> (REM_CANONICAL_URL overrides): the
// GitHub Pages copy carries a canonical tag and a link there, and the sitemap / llms.txt list the
// dansugc.com URLs, so search ranking goes to one page instead of two.
//
// Output is reproducible: no build timestamps, dates come from each run's
// generatedAt, and teardowns are sorted by domain. site/README.md is hand-written
// and never touched.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { engines } from "../src/analyze/scorecard.js";
import type { EvidenceBundle } from "../src/index.js";
import { DANSUGC_URL, escapeHtml, jsonForScript, REPO_URL, renderHtml, safeImg, stripAppendix, summarize } from "../src/report/html.js";
import { channelLabel } from "../src/report/markdown.js";

export const BASE_URL = (process.env.REM_SITE_URL ?? "https://dansugc.github.io/reverse-engineer-marketing").replace(/\/+$/, "");
/** Where each teardown is canonically published: `${CANONICAL_BASE}/<domain>`. */
export const CANONICAL_BASE = (process.env.REM_CANONICAL_URL ?? "https://dansugc.com/teardowns").replace(/\/+$/, "");
const EXAMPLES = "examples";
const OUT = "site";
const SITE_UTM = DANSUGC_URL.replace("utm_medium=html_export", "utm_medium=site");

interface Teardown {
  domain: string;
  slug: string;
  bundle: EvidenceBundle;
  markdown?: string;
  title: string;
  description: string;
  /** The GitHub Pages copy. */
  url: string;
  /** The canonical copy on dansugc.com. */
  canonical: string;
  month: string;
}

const monthYear = (iso: string) => new Date(iso).toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

function load(): Teardown[] {
  const files = readdirSync(EXAMPLES).filter(f => f.endsWith(".evidence.json")).sort();
  return files
    .map(f => {
      const name = f.replace(/\.evidence\.json$/, "");
      const bundle = JSON.parse(readFileSync(join(EXAMPLES, f), "utf8")) as EvidenceBundle;
      const mdPath = join(EXAMPLES, `${name}.md`);
      const raw = existsSync(mdPath) ? readFileSync(mdPath, "utf8") : undefined;
      // A deterministic evidence report is not a written strategy; only pass narratives.
      const markdown = raw && !raw.includes("Raw evidence report (no AI)") ? stripAppendix(raw) : undefined;
      const domain = (bundle.target?.domain ?? name).toLowerCase();
      const slug = domain.replace(/[^a-z0-9.-]/g, "_");
      const month = monthYear(bundle.generatedAt);
      return {
        domain,
        slug,
        bundle,
        markdown,
        month,
        title: `How ${bundle.brand} does marketing: ads, SEO, social (${month})`,
        description: summarize(bundle, markdown, 160),
        url: `${BASE_URL}/teardowns/${slug}/`,
        canonical: `${CANONICAL_BASE}/${slug}`,
      };
    })
    .sort((a, b) => a.domain.localeCompare(b.domain));
}

function teardownPage(t: Teardown): string {
  const logo = safeImg(t.bundle.identity?.logo);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: t.title,
    description: t.description,
    datePublished: t.bundle.generatedAt,
    dateModified: t.bundle.generatedAt,
    mainEntityOfPage: t.canonical,
    url: t.canonical,
    ...(logo ? { image: logo } : {}),
    about: { "@type": "Organization", name: t.bundle.brand, ...(t.bundle.target?.url ? { url: t.bundle.target.url } : {}) },
    author: { "@type": "Organization", name: "REM (Reverse Engineer Marketing)", url: REPO_URL },
    publisher: { "@type": "Organization", name: "DansUGC", url: "https://dansugc.com" },
  };
  return renderHtml(t.bundle, {
    markdown: t.markdown,
    title: t.title,
    description: t.description,
    canonical: t.canonical,
    jsonLd,
    nav: { href: "../../", label: "All teardowns" },
    notice: {
      text: "This teardown now lives on dansugc.com, with its evidence and FAQ.",
      href: t.canonical,
      label: "Read it on dansugc.com",
    },
    cta: {
      title: "Run this teardown on any company",
      body: "REM is free and open source. One command pulls ads, SEO, social, founders and funnel from public sources: npx reverse-engineer-marketing <url>",
      href: REPO_URL,
      label: "Get REM on GitHub",
    },
  });
}

const CSS = `
:root{--bg:#f7f7f5;--surface:#fff;--surface-2:#f1f1ee;--border:#e4e4df;--text:#171717;--muted:#6b6b66;--faint:#9a9a94;--accent:#ff4f00;--accent-soft:#fff0e8;--radius:14px;color-scheme:light dark}
@media (prefers-color-scheme:dark){:root{--bg:#0d0d0c;--surface:#161615;--surface-2:#1d1d1b;--border:#2a2a27;--text:#ededea;--muted:#a3a39d;--faint:#6f6f69;--accent:#ff6a24;--accent-soft:#2a1608}}
*{box-sizing:border-box}html,body{margin:0}
body{background:var(--bg);color:var(--text);font:16px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.wrap{max-width:980px;margin:0 auto;padding:56px 20px 64px}
.eyebrow{font-size:13px;color:var(--muted);margin:0 0 14px}.eyebrow b{color:var(--accent)}
h1{font-size:clamp(34px,6vw,56px);line-height:1.04;letter-spacing:-1.8px;margin:0 0 16px;text-wrap:balance}
h2{font-size:24px;letter-spacing:-.6px;margin:52px 0 14px}
h3{font-size:16px;margin:0 0 6px}
.lede{font-size:18px;color:var(--muted);max-width:680px;margin:0 0 26px;text-wrap:pretty}
.install{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 12px}
.install code{font:15px ui-monospace,SFMono-Regular,Menlo,monospace;background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:12px 16px}
.btn{display:inline-flex;align-items:center;height:46px;padding:0 18px;border-radius:11px;background:var(--text);color:var(--bg);font-weight:600}
.btn:hover{text-decoration:none;opacity:.9}
.note{font-size:14px;color:var(--faint);margin:0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr));gap:12px}
.card{background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:18px}
a.card{color:var(--text);display:flex;flex-direction:column;gap:8px}a.card:hover{text-decoration:none;border-color:var(--faint)}
.brand{display:flex;gap:12px;align-items:center}
.brand img,.brand .ini{width:40px;height:40px;border-radius:10px;flex:none;object-fit:contain;background:var(--surface-2);border:1px solid var(--border)}
.brand .ini{display:grid;place-items:center;font-weight:700;color:var(--accent);background:var(--accent-soft)}
.brand small{display:block;color:var(--faint);font-size:12.5px}
.card p{margin:0;font-size:14px;color:var(--muted)}
.tags{display:flex;flex-wrap:wrap;gap:5px}.tags span{font-size:11.5px;border:1px solid var(--border);border-radius:999px;padding:0 8px;color:var(--muted)}
.what{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:12px}
.what .card p{font-size:14px}
dl.faq dt{font-weight:650;margin-top:18px}dl.faq dd{margin:4px 0 0;color:var(--muted)}
footer{margin-top:56px;padding-top:20px;border-top:1px solid var(--border);color:var(--muted);font-size:14px}
`;

function indexPage(list: Teardown[]): string {
  const title = "Reverse Engineer Marketing: free competitor marketing analysis tool (REM)";
  const description =
    "Reverse engineer any company's marketing from one link: ad libraries, SEO page templates, organic social, founders and funnel, with evidence for every claim. Free, open source, runs on your machine.";
  const ld = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "REM: Reverse Engineer Marketing",
    applicationCategory: "BusinessApplication",
    operatingSystem: "macOS, Linux, Windows (Node.js 22+)",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    url: `${BASE_URL}/`,
    sameAs: [REPO_URL],
    description,
  };
  const cards = list
    .map(t => {
      const logo = safeImg(t.bundle.identity?.logo);
      const top = engines(t.bundle.scorecard).slice(0, 3);
      return `<a class="card" href="${escapeHtml(t.canonical)}"><div class="brand">${
        logo ? `<img src="${escapeHtml(logo)}" alt="" width="40" height="40" loading="lazy" referrerpolicy="no-referrer">` : `<span class="ini">${escapeHtml(t.bundle.brand.slice(0, 2).toUpperCase())}</span>`
      }<div><h3>How does ${escapeHtml(t.bundle.brand)} market itself?</h3><small>${escapeHtml(t.domain)} · ${escapeHtml(t.month)}</small></div></div><p>${escapeHtml(t.description)}</p>${
        top.length ? `<div class="tags">${top.map(c => `<span>${escapeHtml(channelLabel(c.channel))}</span>`).join("")}</div>` : ""
      }</a>`;
    })
    .join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; script-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<meta name="color-scheme" content="light dark">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${escapeHtml(BASE_URL)}/">
<meta property="og:type" content="website">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${escapeHtml(BASE_URL)}/">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${escapeHtml(title)}">
<meta name="twitter:description" content="${escapeHtml(description)}">
<script type="application/ld+json">${jsonForScript(ld)}</script>
<style>${CSS}</style>
</head>
<body>
<div class="wrap">
<p class="eyebrow"><b>●</b> Open source · MIT · runs on your machine</p>
<h1>Reverse engineer any company's marketing</h1>
<p class="lede">Paste a website or app link. REM collects the public evidence of how that company gets customers (ad libraries, tracking pixels, SEO page templates and rankings, organic social, founders, funnel, positioning history) and writes the playbook. Every claim cites its evidence, and whatever it couldn't see is listed as unknown, never as "they don't do it".</p>
<div class="install"><code>npx reverse-engineer-marketing &lt;url&gt;</code><a class="btn" href="${REPO_URL}">View on GitHub</a></div>
<p class="note">Works without API keys for website, pixels, SEO, AI-crawler stance, Wayback history and app stores. A Scrape Creators key adds ad libraries, social stats and founders (about 25 to 50 credits per company).</p>

<h2>Teardowns</h2>
<p class="note" style="margin-bottom:14px">Real REM runs, published as-is with their evidence on <a href="${escapeHtml(CANONICAL_BASE)}">dansugc.com/teardowns</a>. Each page shows the written playbook, the channel scorecard and every source.</p>
${list.length ? `<div class="grid">${cards}</div>` : `<p class="note">No teardowns yet.</p>`}

<h2>A competitor marketing analysis tool that shows its work</h2>
<div class="what">
<div class="card"><h3>Paid ads</h3><p>Meta, Google and LinkedIn ad libraries plus Apple Search Ads (EU): active vs paused ads, the longest-running winners with hooks, formats and landing pages.</p></div>
<div class="card"><h3>SEO</h3><p>Sitemaps, programmatic page templates (/integrations/{app}, /{a}-vs-{b}), keyword modifiers, ranking checks against competitors, growth over time, subdomains, AI-crawler stance.</p></div>
<div class="card"><h3>Organic social and founders</h3><p>TikTok, Instagram, YouTube, X and LinkedIn cadence and reach, founders' audiences and posts, Reddit and Hacker News.</p></div>
<div class="card"><h3>Funnel and positioning</h3><p>Offer, trial, pricing model, pixels and attribution SDKs, and every homepage repositioning from the Wayback Machine.</p></div>
</div>

<h2>FAQ</h2>
<dl class="faq">
<dt>How is this different from SimilarWeb or SEMrush?</dt>
<dd>Those estimate traffic and keyword volume from panels and clickstream data. REM doesn't estimate traffic. It reads public sources directly (ad libraries, sitemaps, robots.txt, pages, social profiles) and shows the evidence behind each finding. Use both: estimates for size, REM for how the machine is built.</dd>
<dt>Is it legal?</dt>
<dd>REM reads public pages and public ad transparency libraries only. It never logs in or touches private data. Study the strategy, ship your own: don't republish competitors' ads or copy.</dd>
<dt>Does it work with my agent?</dt>
<dd>Yes. REM is an MCP server for Claude Code, Codex, Cursor and other clients, and a local web app that writes reports with your Claude Code or Codex subscription.</dd>
</dl>

<footer>
<p>Generated by <a href="${REPO_URL}">REM</a>, free and open source. Built by <a href="${escapeHtml(SITE_UTM)}">DansUGC</a>: real-creator UGC for the ads you just found.</p>
</footer>
</div>
</body>
</html>
`;
}

function sitemap(list: Teardown[]): string {
  const latest = list.map(t => t.bundle.generatedAt).sort().at(-1);
  const urls = [
    { loc: `${BASE_URL}/`, lastmod: latest?.slice(0, 10) },
  ];
  // Teardown pages are canonical on dansugc.com (and listed in its sitemap), so they're left out here.
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${escapeHtml(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`;
}

function llms(list: Teardown[]): string {
  return `# REM: Reverse Engineer Marketing

> Free, open-source CLI, MCP server and local web app that reverse engineers a company's marketing from one link: ad libraries, SEO page templates and rankings, organic social, founders, funnel and positioning history. Every claim in a report cites an evidence id; anything not checked is listed as unknown.

Install: \`npx reverse-engineer-marketing <url>\` (Node 22+). Source: ${REPO_URL}

## Teardowns

${list.map(t => `- [${t.title}](${t.canonical}): ${t.description}`).join("\n")}

## Docs

- [README](${REPO_URL}#readme): install, keys, web app, MCP tools, FAQ
- [Evidence contract and harness](${REPO_URL}/blob/main/AGENTS.md)
`;
}

function main(): void {
  const list = load();
  rmSync(join(OUT, "teardowns"), { recursive: true, force: true });
  for (const t of list) {
    const dir = join(OUT, "teardowns", t.slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "index.html"), teardownPage(t));
  }
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "index.html"), indexPage(list));
  writeFileSync(join(OUT, "sitemap.xml"), sitemap(list));
  writeFileSync(join(OUT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${BASE_URL}/sitemap.xml\n`);
  writeFileSync(join(OUT, "llms.txt"), llms(list));
  writeFileSync(join(OUT, ".nojekyll"), "");
  console.log(`Built ${list.length} teardown${list.length === 1 ? "" : "s"} into ${OUT}/ for ${BASE_URL}`);
  for (const t of list) console.log(`  ${t.url} (canonical: ${t.canonical})`);
}

main();
