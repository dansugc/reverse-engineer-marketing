import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { EvidenceBundle } from "../src/index.js";
import { CSP, escapeHtml, jsonForScript, markdownToHtml, renderHtml, safeHref, safeImg, stripAppendix, summarize } from "../src/report/html.js";

const XSS = `<img src=x onerror=alert(1)>"'&`;

function bundle(over: Partial<EvidenceBundle> = {}): EvidenceBundle {
  return {
    tool: { name: "reverse-engineer-marketing", version: "0.2.0" },
    harness: { version: "1.0.0", sha: "abc1234" },
    target: { input: "evil.example", kind: "website", url: "https://evil.example", domain: "evil.example", brand: "Evil" } as EvidenceBundle["target"],
    generatedAt: "2026-11-02T10:00:00.000Z",
    brand: `Acme ${XSS}<script>alert("brand")</script>`,
    discovered: {} as EvidenceBundle["discovered"],
    scorecard: [{ channel: "paid_meta", status: "active", strength: 3, signal: `40 active <b>ads</b>`, evidence: ["E1"] }],
    evidence: [
      { id: "E1", source: "meta_ads", kind: "observation", title: `Meta ads </details><script>alert(1)</script>`, url: "javascript:alert(1)", observedAt: "2026-11-02T10:00:00.000Z", data: { copy: "</pre><script>alert(2)</script>" } },
      { id: "E2", source: "seo", kind: "derivation", title: "Sitemap: 10 URLs", url: "https://evil.example/sitemap.xml", observedAt: "2026-11-02T10:00:00.000Z", data: { totalUrls: 10 } },
    ],
    unknowns: [{ channel: "paid_tiktok", reason: `No library <svg onload=alert(3)>`, manualCheck: "javascript:alert(4)" }],
    sources: [],
    credits: { scrapecreators: null },
    content: [{ id: "c1", platform: "meta_ads", kind: "ad", url: "javascript:alert(5)", title: `<i>t</i>`, thumb: "http://insecure.example/x.jpg" }],
    identity: { logo: "javascript:alert(6)", logos: [{ url: "https://cdn.example/logo.png" } as any], founders: [] },
    ...over,
  };
}

/** The page without our own two <script> blocks. */
function markupOnly(html: string): string {
  return html.replace(/<script>[\s\S]*?<\/script>/g, "").replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");
}

/** Every real tag a browser would parse, with quoted attribute values blanked (escaped text inside them is inert). */
function tags(html: string): string[] {
  return [...markupOnly(html).matchAll(/<[a-z][^>]*>/gi)].map(m => m[0].replace(/"[^"]*"/g, '""'));
}

describe("html escaping", () => {
  it("escapes the five specials", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  });
  it("only keeps http(s) links and https images", () => {
    expect(safeHref("javascript:alert(1)")).toBe("#");
    expect(safeHref(" JaVaScRiPt:alert(1)")).toBe("#");
    expect(safeHref("data:text/html,x")).toBe("#");
    expect(safeHref("https://a.example/x?y=1")).toBe("https://a.example/x?y=1");
    expect(safeHref("#ev-E1")).toBe("#ev-E1");
    expect(safeImg("http://a.example/x.png")).toBeNull();
    expect(safeImg("https://a.example/x.png")).toBe("https://a.example/x.png");
  });
  it("keeps JSON-LD from closing its script tag", () => {
    expect(jsonForScript({ name: "</script><script>alert(1)</script>" })).not.toMatch(/<\/script/i);
  });

  it("renders an XSS-ish bundle inert", () => {
    const html = renderHtml(bundle(), {
      markdown: `# Title\n\nThey run ads [E1]. <script>alert("md")</script> [click](javascript:alert(7)) ![img](https://x/y.png) <img src=x onerror=alert(8)>`,
      jsonLd: { headline: "</script><script>alert(9)</script>" },
    });
    const markup = markupOnly(html);
    // exactly our two script blocks: the JSON-LD data block and the hashed inline script
    expect(html.match(/<script\b/g)).toHaveLength(2);
    expect(markup).not.toMatch(/<script/i);
    const t = tags(html);
    expect(t.filter(x => /^<(script|svg|iframe|object|embed|style|link|base|form)\b/i.test(x))).toEqual(["<style>"]); // our own stylesheet only
    expect(t.filter(x => /\son\w+\s*=/i.test(x))).toEqual([]);
    expect(t.filter(x => /^<img\b/i.test(x))).toHaveLength(1);
    expect(markup).not.toMatch(/href="javascript:/i);
    expect(markup).not.toMatch(/src="javascript:/i);
    expect(markup).not.toMatch(/src="http:\/\//i);
    expect(markup).toContain("Acme &lt;img src=x onerror=alert(1)&gt;&quot;&#39;&amp;");
    expect(markup).toContain("Meta ads &lt;/details&gt;&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(markup).toContain("&lt;/pre&gt;&lt;script&gt;alert(2)&lt;/script&gt;");
    expect(markup).toContain("<title>How Acme &lt;img");
    expect(markup).toContain('src="https://cdn.example/logo.png"');
  });

  it("renders the notice banner escaped, with only http(s) links", () => {
    const html = renderHtml(bundle(), { notice: { text: `Moved ${XSS}`, href: "https://dansugc.com/teardowns/evil.example", label: "Read it" } });
    expect(html).toContain('<aside class="cta"><span>Moved &lt;img');
    expect(html).toContain('href="https://dansugc.com/teardowns/evil.example"');
    expect(renderHtml(bundle(), { notice: { text: "x", href: "javascript:alert(1)", label: "y" } })).not.toContain("javascript:alert(1)\"");
  });
  it("pins the inline script with a CSP hash and allows only https images", () => {
    const html = renderHtml(bundle());
    expect(html).toContain(`content="${CSP}"`);
    expect(CSP).toMatch(/script-src 'sha256-[A-Za-z0-9+/=]+'/);
    expect(CSP.match(/script-src([^;]*)/)![1]).not.toContain("unsafe");
    expect(CSP).toContain("img-src https: data:");
    expect(html).not.toMatch(/<script src=/);
    expect(html).not.toMatch(/<link[^>]+stylesheet/);
  });
});

describe("citations", () => {
  const known = ["E1", "E2", "E22"];
  it("links known ids, single, grouped and bare", () => {
    const html = markdownToHtml("Meta video [E22]. Offer [E1, E2]. Also E2 and E99 and [E99].", { known });
    expect(html).toContain('<a class="cite" href="#ev-E22" data-ev="E22"');
    expect(html.match(/class="cite"/g)).toHaveLength(4);
    expect(html).toContain("E99 and [E99]");
  });
  it("does not link inside code", () => {
    expect(markdownToHtml("`E1` and\n\n```\nE2 [E1]\n```", { known })).not.toContain('class="cite"');
  });
  it("every citation in the page resolves to an evidence block", () => {
    const html = renderHtml(bundle(), { markdown: "Ads [E1] and SEO [E2]." });
    const cites = [...html.matchAll(/href="#ev-(E\d+)"/g)].map(m => m[1]);
    expect(cites.length).toBeGreaterThan(2);
    for (const id of cites) expect(html).toContain(`<details class="ev" id="ev-${id}">`);
  });
});

describe("markdown", () => {
  it("handles headings, lists, tables, quotes and emphasis", () => {
    const html = markdownToHtml("# H1\n## TL;DR\n- **bold** and *it*\n  - nested\n- two\n\n1. one\n2. two\n\n| a | b |\n|---|---|\n| x \\| y | [l](https://e.x) |\n\n> quote\n\n---\n\npara", { dropFirstH1: true });
    expect(html).not.toContain("<h1");
    expect(html).toContain('<h2 id="tl-dr">TL;DR</h2>');
    expect(html).toContain("<li><strong>bold</strong> and <em>it</em><ul><li>nested</li></ul></li>");
    expect(html).toContain("<ol><li>one</li><li>two</li></ol>");
    expect(html).toContain("<td>x | y</td>");
    expect(html).toContain('<a href="https://e.x/" rel="noopener noreferrer" target="_blank">l</a>');
    expect(html).toContain("<blockquote><p>quote</p></blockquote>");
    expect(html).toContain("<hr>");
  });
  it("strips the evidence appendix and summarizes the verdict", () => {
    const md = "# How X gets customers\n\n**One-line verdict:** Meta video at scale [E1].\n\n## TL;DR\n- a\n\n---\n\n## Evidence\n\n- **[E1]** x";
    expect(stripAppendix(md)).not.toContain("## Evidence");
    expect(summarize(bundle(), md)).toBe("Meta video at scale.");
  });
  it("renders the recorded Cal AI example", () => {
    const b = JSON.parse(readFileSync("examples/calai.app.evidence.json", "utf8")) as EvidenceBundle;
    const md = readFileSync("examples/calai.app.md", "utf8");
    const html = renderHtml(b, { markdown: md });
    expect(html).toContain("<title>How Cal AI does marketing</title>");
    expect(html).toContain('<meta property="og:description" content="An always-on Meta video machine');
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain('id="ev-E22"');
    expect(html).toContain("Unknowns &amp; how to check");
    expect(html).toContain("utm_medium=html_export");
  });
});
