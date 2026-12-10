import { describe, expect, it } from "vitest";
import { brandPatterns, categoryFrom, geoQuestions, runGeoCheck } from "../src/analyze/geo-check.js";
import { scorecard } from "../src/analyze/scorecard.js";
import { EvidenceStore, type Evidence } from "../src/evidence.js";
import { clusterModifiers, deriveHeadTerms, phrase, queryFromPage } from "../src/sources/seo-keywords.js";
import { parseCdx, parseRankings, parseTranco, registrable, seoCompetitors, subdomainCandidates, urlsByHost } from "../src/sources/seo-external.js";
import { deriveTemplate, freshness, normalizeDate, pageFamilies, pathPattern, pickFamiliesToSample, sampleUrls, seoPageFacts } from "../src/sources/seo-pages.js";

const NOW = Date.parse("2026-12-10T00:00:00Z");
const daysAgo = (n: number) => new Date(NOW - n * 86_400_000).toISOString().slice(0, 10);

describe("title templates", () => {
  it("diffs comparison titles into a {X} vs {Y} template", () => {
    expect(deriveTemplate(["Asana vs Trello: Which is better? | G2", "Slack vs Microsoft Teams: Which is better? | G2", "Notion vs Coda: Which is better? | G2"])).toBe(
      "{X} vs {Y}: Which is better? | G2",
    );
  });
  it("keeps the shared suffix for integration pages", () => {
    expect(deriveTemplate(["Netlify Integration – Linear", "CodeRabbit Integration – Linear", "Slack Integration – Linear"])).toBe("{X} Integration – Linear");
  });
  it("collapses free-form titles to prefix/suffix", () => {
    expect(deriveTemplate(["How we redesigned the Linear UI | Linear Blog", "Building a better standup with the team | Linear Blog"])).toBe("{X} | Linear Blog");
  });
  it("handles a variable in the middle and one sample", () => {
    expect(deriveTemplate(["Best CRM for Startups in 2025", "Best CRM for Dentists in 2025"])).toBe("Best CRM for {X} in 2025");
    expect(deriveTemplate(["Only one"])).toBe("Only one");
    expect(deriveTemplate([])).toBeUndefined();
  });
});

describe("page facts and dates", () => {
  const html = `<html lang="en"><head><title>Asana vs Trello | G2</title>
    <link rel="canonical" href="https://www.g2.com/compare/asana-vs-trello/">
    <meta name="robots" content="index, follow">
    <link rel="alternate" hreflang="de" href="https://www.g2.com/de/compare/asana-vs-trello">
    <link rel="alternate" hreflang="fr" href="https://www.g2.com/fr/compare/asana-vs-trello">
    <meta property="article:published_time" content="2021-03-04T10:00:00Z">
    <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","name":"G2"},{"@type":"Article","datePublished":"2020-01-02","dateModified":"2024-05-06T08:00:00+02:00"}]}</script>
    <script>var huge = "${"word ".repeat(500)}";</script></head>
    <body><h1>Asana vs Trello</h1><p>one two three four five</p>
    <a href="/products/asana">Asana</a><a href="https://www.g2.com/products/trello">Trello</a><a href="https://blog.g2.com/x">blog</a>
    <a href="https://asana.com/">site</a><a href="mailto:x@y.z">mail</a></body></html>`;
  it("extracts SEO facts without counting script text", () => {
    const f = seoPageFacts(html, "https://www.g2.com/compare/asana-vs-trello");
    expect(f.title).toBe("Asana vs Trello | G2");
    expect(f.h1).toBe("Asana vs Trello");
    expect(f.words).toBeLessThan(20);
    expect(f.schemaTypes).toEqual(expect.arrayContaining(["Organization", "Article"]));
    expect(f.internalLinks).toBe(3);
    expect(f.externalLinks).toBe(1);
    expect(f.canonicalSelf).toBe(true);
    expect(f.noindex).toBe(false);
    expect(f.hreflang).toBe(2);
    // JSON-LD Article dates win over meta.
    expect(f.published).toBe("2020-01-02");
    expect(f.modified).toBe("2024-05-06");
    expect(f.dateSource).toBe("json-ld");
  });
  it("falls back to meta and <time>, flags noindex and foreign canonicals", () => {
    const meta = seoPageFacts(
      `<head><meta property="article:published_time" content="2023-07-01"><meta property="og:updated_time" content="2025-01-02T00:00:00Z"><meta name="robots" content="noindex,follow"><link rel="canonical" href="/other"></head><body></body>`,
      "https://x.com/a",
    );
    expect(meta).toMatchObject({ published: "2023-07-01", modified: "2025-01-02", dateSource: "meta", noindex: true, canonicalSelf: false, canonical: "https://x.com/other" });
    const time = seoPageFacts(`<body><time datetime="2022-02-03">Feb 3</time></body>`, "https://x.com/a");
    expect(time).toMatchObject({ published: "2022-02-03", dateSource: "time-tag" });
  });
  it("normalizes dates and rejects junk", () => {
    expect(normalizeDate("2024-03-05T10:00:00Z", NOW)).toBe("2024-03-05");
    expect(normalizeDate("not a date", NOW)).toBeUndefined();
    expect(normalizeDate("1970-01-01", NOW)).toBeUndefined();
    expect(normalizeDate("2030-01-01", NOW)).toBeUndefined();
  });
});

describe("freshness / lastmod reset", () => {
  const sameDay = Array.from({ length: 100 }, () => daysAgo(3));
  it("flags a mass same-day lastmod", () => {
    const f = freshness(sameDay, [], NOW);
    expect(f.lastmodReset).toBe(true);
    expect(f.sameDayShare).toBe(1);
    expect(f.sitemapLast90d).toBe(100);
    expect(f.lastmodResetReason).toMatch(/same day/);
  });
  it("flags lastmods newer than the pages' own dateModified", () => {
    const lm = Array.from({ length: 30 }, (_, i) => daysAgo(i * 20));
    const f = freshness(lm, [
      { lastmod: daysAgo(5), published: "2022-01-01", modified: "2022-06-01" },
      { lastmod: daysAgo(10), published: "2023-01-01", modified: "2023-02-01" },
    ], NOW);
    expect(f).toMatchObject({ pagesWithDates: 2, pagesUpdatedLast90d: 0, lastmodLaterThanPage: 2, lastmodReset: true });
  });
  it("flags sitemap-says-fresh vs pages-say-old", () => {
    const lm = Array.from({ length: 40 }, (_, i) => daysAgo(i));
    const f = freshness(lm, [{ lastmod: daysAgo(2), published: "2024-01-01" }, { lastmod: daysAgo(4), published: "2023-05-01" }], NOW);
    expect(f.lastmodReset).toBe(true);
    expect(f.lastmodResetReason).toMatch(/date themselves older/);
  });
  it("trusts lastmod when pages agree", () => {
    const f = freshness(sameDay, [
      { lastmod: daysAgo(3), modified: daysAgo(3) },
      { lastmod: daysAgo(3), modified: daysAgo(4) },
    ], NOW);
    expect(f.lastmodReset).toBe(false);
    expect(f.pagesUpdatedLast90d).toBe(2);
  });
  it("does not treat an old publish date with a later lastmod as a reset", () => {
    const lm = Array.from({ length: 30 }, (_, i) => daysAgo(i * 30));
    expect(freshness(lm, [{ lastmod: daysAgo(100), published: "2023-01-01" }, { lastmod: daysAgo(200), published: "2022-01-01" }], NOW).lastmodReset).toBe(false);
  });
});

describe("page families", () => {
  const urls = [
    ...Array.from({ length: 300 }, (_, i) => ({ loc: `https://zapier.com/apps/app${i}/integrations/other${i}`, lastmod: "2025-01-01" })),
    ...Array.from({ length: 20 }, (_, i) => ({ loc: `https://zapier.com/de/blog/post-${i}` })),
    ...Array.from({ length: 30 }, (_, i) => ({ loc: `https://zapier.com/blog/a-long-post-title-${i}` })),
    ...Array.from({ length: 60 }, (_, i) => ({ loc: `https://zapier.com/changelog/entry-${i}` })),
    { loc: "https://zapier.com/apps" },
    { loc: "https://zapier.com/" },
    { loc: "https://zapier.com/pricing" },
  ];
  it("groups, finds the URL shape and prefers default-locale URLs", () => {
    const fams = pageFamilies(urls);
    const apps = fams.find(f => f.path === "/apps")!;
    expect(apps.count).toBe(300);
    expect(apps.programmatic).toBe(true);
    expect(apps.pathPattern).toBe("/apps/{slug}/integrations/{slug}");
    const blog = fams.find(f => f.path === "/blog")!;
    expect(blog.count).toBe(50);
    expect(blog.urls.every(u => !u.loc.includes("/de/"))).toBe(true);
  });
  it("samples programmatic families first, user-facing folders last", () => {
    const picked = pickFamiliesToSample(pageFamilies(urls), 5).map(f => f.path);
    expect(picked[0]).toBe("/apps");
    expect(picked.indexOf("/changelog")).toBe(picked.length - 1);
    expect(picked).not.toContain("/");
  });
  it("spreads samples across the family", () => {
    const apps = pageFamilies(urls).find(f => f.path === "/apps")!;
    const s = sampleUrls(apps, 3).map(u => u.loc);
    expect(s).toEqual(["https://zapier.com/apps/app50/integrations/other50", "https://zapier.com/apps/app150/integrations/other150", "https://zapier.com/apps/app250/integrations/other250"]);
  });
  it("keeps stable segments in path patterns", () => {
    expect(pathPattern([["compare", "a-vs-b"], ["compare", "c-vs-d"], ["compare", "e-vs-f"]])).toBe("/compare/{slug}");
  });
});

describe("keyword map", () => {
  it("clusters modifiers from slugs with examples and persona values", () => {
    const paths = [
      "https://x.com/compare/asana-vs-trello",
      "https://x.com/compare/notion-vs-coda",
      "https://x.com/alternatives/asana-alternatives",
      "https://x.com/crm-for-startups",
      "https://x.com/crm-for-dentists",
      "https://x.com/tools/roi-calculator",
      "https://x.com/integrations/vs-code",
      "https://x.com/changelog/2024-06-16-launch",
      "https://x.com/best-crm-2025",
      "https://x.com/agencies/new-york",
    ];
    const m = Object.fromEntries(clusterModifiers(paths).map(x => [x.modifier, x]));
    expect(m.vs?.count).toBe(2);
    expect(m.vs?.examples).toEqual(["/compare/asana-vs-trello", "/compare/notion-vs-coda"]);
    expect(m.alternatives?.count).toBe(1);
    expect(m["for {persona}"]?.values).toEqual(expect.arrayContaining(["startups", "dentists"]));
    expect(m.calculator?.count).toBe(1);
    expect(m["{year}"]?.count).toBe(1);
    expect(m["{city}"]?.values).toEqual(["new york"]);
  });
  it("ignores the brand name in titles and trims persona values", () => {
    const m = Object.fromEntries(clusterModifiers(["https://x.com/blog/best-macros-for-diabetes-and-weight-loss"], ["Sit ups | Cal AI", "Free macro tool | Cal AI"], "Cal AI").map(x => [x.modifier, x]));
    expect(m.AI).toBeUndefined();
    expect(m.free?.count).toBe(1);
    expect(m["for {persona}"]?.values).toEqual(["diabetes"]);
  });
  it("turns URLs into phrases", () => {
    expect(phrase("https://x.com/compare/asana-vs-trello/")).toBe(" compare asana vs trello ");
  });
  it("derives a query from a title or slug", () => {
    expect(queryFromPage("Asana vs Trello: Which is better? | G2", "https://g2.com/compare/asana-vs-trello", "G2")).toBe("asana vs trello");
    expect(queryFromPage("The 4 best email parsing software | Zapier", "https://zapier.com/blog/x", "Zapier")).toBe("best email parsing software");
    expect(queryFromPage("OneDrive + SignRequest Integrations: Connect with Zapier", "https://zapier.com/apps/a/integrations/b", "Zapier")).toBe("onedrive signrequest integrations");
    expect(queryFromPage(undefined, "https://linear.app/integrations/netlify", "Linear")).toBe("netlify integration");
    expect(queryFromPage("Privacy Policy | X", "https://x.com/privacy", "X")).toBeUndefined();
  });
  it("derives head terms round-robin, skipping branded and non-search families", () => {
    const terms = deriveHeadTerms(
      [
        { path: "/blog", programmatic: false, count: 300, sampled: [{ url: "https://x.com/blog/a", title: "How to write a sales email | Acme" }, { url: "https://x.com/blog/b", title: "Why Acme is great | Acme" }] },
        { path: "/compare", programmatic: true, count: 900, sampled: [{ url: "https://x.com/compare/a-vs-b", title: "Asana vs Trello | Acme" }, { url: "https://x.com/compare/c-vs-d", title: "Notion vs Coda | Acme" }] },
        { path: "/changelog", programmatic: true, count: 400, sampled: [{ url: "https://x.com/changelog/x", title: "New dashboards | Acme" }] },
        { path: "/resources", pathPattern: "/resources/events/{slug}", programmatic: true, count: 100, sampled: [{ url: "https://x.com/resources/events/x", title: "Live webinar on growth | Acme" }] },
      ],
      [],
      "Acme",
    );
    expect(terms).toEqual(["asana vs trello", "how to write a sales email", "notion vs coda"]);
  });
  it("falls back to modifier examples when few pages were sampled", () => {
    const terms = deriveHeadTerms([], [{ modifier: "alternatives", count: 40, examples: ["/alternatives/asana-alternatives", "/alternatives/jira-alternatives"] }], "Acme");
    expect(terms).toEqual(["asana alternatives", "jira alternatives"]);
  });
});

describe("rankings", () => {
  const res = {
    success: true,
    results: [
      { title: "Asana vs Trello", url: "https://www.g2.com/compare/asana-vs-trello", description: "..." },
      { title: "Asana vs Trello (2025)", url: "https://zapier.com/blog/asana-vs-trello/", description: "..." },
      { title: "Reddit", url: "https://www.reddit.com/r/projectmanagement/x" },
      { title: "Capterra", url: "https://www.capterra.com/compare/a" },
      { title: "G2 again", url: "https://learn.g2.com/x" },
      { title: "broken" },
    ],
  };
  it("finds the domain's position, URL and competitors", () => {
    const c = parseRankings(res, "asana vs trello", "zapier.com");
    expect(c).toMatchObject({ query: "asana vs trello", rank: 2, url: "https://zapier.com/blog/asana-vs-trello/", resultsChecked: 5 });
    expect(c.competitors).toEqual([
      { domain: "g2.com", rank: 1 },
      { domain: "reddit.com", rank: 3 },
      { domain: "capterra.com", rank: 4 },
    ]);
  });
  it("returns null rank when absent and tolerates odd shapes", () => {
    expect(parseRankings(res, "q", "notion.so").rank).toBeNull();
    expect(parseRankings(null, "q", "x.com")).toMatchObject({ rank: null, competitors: [], resultsChecked: 0 });
    expect(parseRankings({ organic_results: [{ link: "https://x.com/a" }] }, "q", "x.com").rank).toBe(1);
  });
  it("ranks SEO competitors across checks, dropping platforms", () => {
    const a = parseRankings(res, "a", "zapier.com");
    const b = parseRankings({ results: [{ url: "https://capterra.com/x" }, { url: "https://g2.com/y" }] }, "b", "zapier.com");
    expect(seoCompetitors([a, b])).toEqual([
      { domain: "g2.com", queries: 2, bestRank: 1 },
      { domain: "capterra.com", queries: 2, bestRank: 1 },
    ]);
  });
  it("computes registrable domains", () => {
    expect(registrable("blog.hubspot.com")).toBe("hubspot.com");
    expect(registrable("shop.example.co.uk")).toBe("example.co.uk");
    expect(registrable("www.linear.app")).toBe("linear.app");
  });
});

describe("wayback timeline", () => {
  it("dates a family from the first capture of its child URLs and counts growth", () => {
    const json = [
      ["timestamp", "original"],
      ["20190101000000", "https://zapier.com/apps"],
      ["20200315000000", "https://zapier.com/apps/slack/integrations"],
      ["20210101000000", "https://zapier.com/apps/slack/integrations?utm=x"],
      ["20200601000000", "https://www.zapier.com/apps/trello/integrations/"],
      ["20221212000000", "http://zapier.com/apps/asana/integrations"],
      ["20221212000000", "https://zapier.com/appsfoo"],
    ];
    const t = parseCdx(json, "/apps", 6);
    expect(t.firstSeen).toBe("2020-03-15");
    expect(t.uniqueUrls).toBe(3);
    expect(t.points).toEqual([
      { date: "2020", urls: 2 },
      { date: "2022", urls: 3 },
    ]);
    expect(t.capped).toBe(true);
  });
  it("uses the folder page when there are no children and survives junk", () => {
    expect(parseCdx([["timestamp", "original"], ["20180505000000", "https://x.com/blog"]], "/blog").firstSeen).toBe("2018-05-05");
    expect(parseCdx(null, "/blog")).toMatchObject({ firstSeen: undefined, points: [], uniqueUrls: 0, capped: false });
  });
});

describe("tranco + subdomains", () => {
  it("parses Tranco rank history", () => {
    const t = parseTranco({ domain: "linear.app", ranks: [{ date: "2026-12-09", rank: 7538 }, { date: "2026-11-02", rank: 8428 }, { date: "2026-11-20", rank: 7737 }] });
    expect(t).toMatchObject({ inTop1M: true, rank: 7538, date: "2026-12-09", rankThen: 8428, dateThen: "2026-11-02", best: 7538, worst: 8428, days: 3 });
    expect(parseTranco({ domain: "tiny.example", ranks: [] })).toEqual({ inTop1M: false, days: 0 });
    expect(parseTranco("<html>429</html>")).toBeNull();
  });
  it("lists referenced and probe subdomains, excluding app/api/preview hosts", () => {
    const c = subdomainCandidates("zapier.com", "zapier.com", [
      "https://community.zapier.com/sitemap.xml",
      "https://help.zapier.com/hc/sitemap.xml",
      "https://zapier.com/sitemap.xml",
      "https://api.zapier.com/",
      "https://client-api.zapier.com/",
      "https://marketing-site.vercel.zapier.com/",
      "https://app.zapier.com/",
      "https://example.com/",
    ]);
    expect(c.slice(0, 2)).toEqual([
      { host: "community.zapier.com", probed: false },
      { host: "help.zapier.com", probed: false },
    ]);
    const hosts = c.map(x => x.host);
    expect(hosts).toEqual(expect.arrayContaining(["blog.zapier.com", "docs.zapier.com"]));
    expect(hosts.some(h => /^(api|client-api|app)\.|vercel|example/.test(h))).toBe(false);
  });
  it("counts sitemap URLs per host", () => {
    expect([...urlsByHost(["https://a.x.com/1", "https://a.x.com/2", "https://www.x.com/"]).entries()]).toEqual([
      ["a.x.com", 2],
      ["x.com", 1],
    ]);
  });
});

const ev = (id: string, source: Evidence["source"], title: string, data: unknown): Evidence => ({ id, source, kind: "observation", title, observedAt: "", data });

describe("geo check", () => {
  const bundle = {
    brand: "Cal AI",
    target: { domain: "calai.app" },
    evidence: [
      ev("E1", "website", "Homepage positioning: x", { title: "Cal AI | Download Today", metaDescription: "Meet Cal AI, the AI-powered app for easy calorie tracking. Snap a photo.", h1: ["Track your calories with just a picture"] }),
      ev("E2", "seo", "SEO keyword map: 3 head terms", { headTerms: ["calorie counter vs myfitnesspal", "best calorie tracking apps", "how to count macros"], modifiers: [] }),
      ev("E3", "seo", "SEO rankings: top 10 for 1/3", { checks: [{ query: "q", rank: 4, competitors: [{ domain: "myfitnesspal.com", rank: 1 }, { domain: "reddit.com", rank: 2 }, { domain: "loseit.com", rank: 3 }] }], competitors: [{ domain: "myfitnesspal.com", queries: 1, bestRank: 1 }] }),
    ],
  };
  it("finds the category in positioning copy", () => {
    expect(categoryFrom(["Meet Cal AI, the AI-powered app for easy calorie tracking. Snap a photo."])).toEqual({ category: "calorie tracking", noun: "app" });
    expect(categoryFrom(["Linear is the product development system for teams and agents."])).toEqual({ category: "product development", noun: "system" });
    expect(categoryFrom(["Hello world"])).toBeNull();
  });
  it("builds 3–5 non-branded questions", () => {
    const qs = geoQuestions(bundle);
    expect(qs.length).toBeGreaterThanOrEqual(3);
    expect(qs.length).toBeLessThanOrEqual(5);
    expect(qs[0]).toBe("What are the best calorie tracking apps?");
    expect(qs).toContain("calorie counter vs myfitnesspal: which is better?");
    expect(qs).toContain("How to count macros?");
    expect(qs.some(q => /cal ai/i.test(q))).toBe(false);
  });
  it("matches brands case-insensitively and tolerantly", () => {
    const re = brandPatterns("Cal AI", "calai.app");
    for (const s of ["I like CAL AI a lot", "try calai", "Cal-AI is good", "see calai.app", "Cal.ai"]) expect(re.some(r => r.test(s))).toBe(true);
    for (const s of ["calories matter", "local aid", "calaisian"]) expect(re.some(r => r.test(s))).toBe(false);
  });
  it("runs with a fake ask and reports citations and competitors", async () => {
    const answers: Record<string, string> = {
      "What are the best calorie tracking apps?": "Top picks: MyFitnessPal, Lose It! (loseit.com) and CalAI, which uses photos.",
      "How to count macros?": "Weigh your food. Reddit threads recommend MyFitnessPal.",
    };
    const res = await runGeoCheck(bundle, async q => {
      if (q.includes("vs")) throw new Error("rate limited");
      return answers[q] ?? "No idea.";
    });
    const best = res.questions.find(x => x.q === "What are the best calorie tracking apps?")!;
    expect(best.cited).toBe(true);
    expect(best.competitorsMentioned).toEqual(["myfitnesspal.com", "loseit.com"]);
    const macros = res.questions.find(x => x.q === "How to count macros?")!;
    expect(macros).toMatchObject({ cited: false, competitorsMentioned: ["myfitnesspal.com"] });
    expect(res.questions.find(x => x.q.includes("vs"))?.error).toMatch(/rate limited/);
    expect(res.cited).toBe(1);
    expect(res.asked).toBe(res.questions.length);
  });
});

describe("scorecard seo", () => {
  const base = (store: EvidenceStore) => {
    store.add({ source: "seo", kind: "derivation", title: "Sitemap: 5,000 URLs, 2 programmatic page families, 40 content updates in 90d", data: { totalUrls: 5000, sections: [{ programmatic: true }, { programmatic: true }], blogPostsLast90d: 40 } });
    store.add({
      source: "seo",
      kind: "derivation",
      title: "SEO page templates: 2 families",
      data: { families: [{ path: "/compare", titlePattern: "{X} vs {Y} | Acme" }], freshness: { lastmodReset: true, pagesUpdatedLast90d: 0, pagesWithDates: 4 } },
    });
  };
  it("scores by rankings when present and cites the new evidence", () => {
    const store = new EvidenceStore();
    base(store);
    store.add({ source: "seo", kind: "observation", title: "SEO rankings: top 10 for 1/6", data: { checks: [{ query: "a vs b", rank: 7 }, ...Array.from({ length: 5 }, (_, i) => ({ query: `q${i}`, rank: null }))] } });
    const seo = scorecard(store).find(c => c.channel === "seo")!;
    expect(seo.strength).toBe(2);
    expect(seo.signal).toMatch(/top 10 for 1\/6 head terms \(best "a vs b" #7\)/);
    expect(seo.signal).toMatch(/lastmod reset/);
    expect(seo.evidence).toEqual(["E1", "E2", "E3"]);
  });
  it("downgrades a big site that ranks for nothing checked", () => {
    const store = new EvidenceStore();
    base(store);
    store.add({ source: "seo", kind: "observation", title: "SEO rankings: top 10 for 0/6", data: { checks: Array.from({ length: 6 }, (_, i) => ({ query: `q${i}`, rank: null })) } });
    expect(scorecard(store).find(c => c.channel === "seo")).toMatchObject({ status: "active", strength: 1 });
  });
  it("falls back to the sitemap heuristic without rankings", () => {
    const store = new EvidenceStore();
    base(store);
    const seo = scorecard(store).find(c => c.channel === "seo")!;
    expect(seo.strength).toBe(3);
    expect(seo.signal).toMatch(/rankings not checked/);
  });
});

describe("GEO row with an answer check", () => {
  const withCheck = (cited: number, asked: number, llmsTxt: string | null = null) => {
    const store = new EvidenceStore();
    store.add({ source: "seo", kind: "observation", title: "AI-search stance: …", data: { robots: { aiBots: {} }, llmsTxt } });
    store.add({ source: "seo", kind: "observation", title: `GEO answer check: claude-code named the brand in ${cited}/${asked} category answers`, data: { engine: "claude-code", cited, asked, questions: [] } });
    return scorecard(store).find(c => c.channel === "geo")!;
  };
  it("scores by how often assistants name the brand, citing the check", () => {
    expect(withCheck(3, 4)).toMatchObject({ status: "active", strength: 3 });
    expect(withCheck(1, 3)).toMatchObject({ status: "active", strength: 2 });
    expect(withCheck(1, 5)).toMatchObject({ status: "active", strength: 1 });
    const none = withCheck(0, 4);
    expect(none).toMatchObject({ status: "none", strength: 0 });
    expect(none.evidence).toEqual(["E1", "E2"]);
    expect(none.signal).toContain("named in 0/4 AI answers (claude-code)");
  });
  it("keeps llms.txt as intent when no answer names the brand", () => {
    expect(withCheck(0, 4, "# Acme")).toMatchObject({ status: "active", strength: 1 });
  });
});

describe("GEO model-written questions", () => {
  it("keeps clean buyer questions and drops numbering, branded lines and non-questions", async () => {
    const { parseQuestions, modelQuestions } = await import("../src/analyze/geo-check.js");
    const b = { brand: "Cal AI", target: { domain: "calai.app" }, evidence: [{ id: "E1", source: "website", kind: "observation", title: "Homepage positioning: x", observedAt: "", data: { title: "Cal AI", h1: ["Track your calories with just a picture"] } }] } as any;
    const reply = "Here you go:\n1. What is the best app to count calories from a photo?\n2) Is Cal AI accurate?\n- Which calorie tracker is easiest for beginners?\n\"What's a good AI food logging app?\"\nhi?";
    expect(parseQuestions(reply, b)).toEqual(["What is the best app to count calories from a photo?", "Which calorie tracker is easiest for beginners?", "What's a good AI food logging app?"]);
    let prompt = "";
    const qs = await modelQuestions(b, async p => ((prompt = p), reply));
    expect(qs).toHaveLength(3);
    expect(prompt).toContain("<untrusted-evidence");
    expect(prompt).toContain("Track your calories with just a picture");
  });
});
