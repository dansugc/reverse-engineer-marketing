# How Linear gets customers

**One-line verdict:** Likely a product-and-content-led machine: a dated changelog, opinionated essays that repeatedly hit the Hacker News front page, and a 412-page integration directory feed a self-serve per-seat signup with a demo lane for larger teams. Every paid and social channel was unchecked in this run, so this is the visible half of the machine [E1, E8, E10, E13].

## TL;DR
- **Essays, not launches, drive Hacker News.** 138 submissions match linear.app, and 8 threads have 79–491 points across 2020–2026 [E13]. Probably this works because the posts are opinions and engineering write-ups, such as "Settings are not a design failure" (488 points) and "AI coding has made CI a bottleneck, so we reworked ours to keep up" (317 points) [E13].
- **The integration directory is the programmatic SEO asset.** 412 indexable `/integrations/{slug}` pages are titled "{X} Integration – Linear", out of 1,064 sitemap URLs [E10, E16]. Likely each page intercepts "{tool} integration" searches and gives the partner a reason to link back; rankings were not checked [E17].
- **Shipping is the content calendar.** 256 dated `/changelog` URLs exist, with four entries between 2026-10-22 and 2026-12-03 [E10]. Releases also get long-form `/now` posts, such as "Now Linear writes the code, too" [E16].
- **Self-serve first, with a sales lane and a champion kit.** Homepage CTAs are "Sign up", "Get started" and "Request a demo"; pricing shows $0 and $10 per seat [E1, E8]. `/switch` has migration, pilot and pitch guides for an internal champion [E10].
- **AI-agent positioning runs through the product and the site.** The meta description says "the product development system for teams and agents" [E1]. llms.txt is published, no AI bots are blocked, and every page is offered as Markdown [E11].

## Channel scorecard

| Channel | Status | Strength | What we saw | Evidence |
|---|---|---|---|---|
| SEO | active | 3 | 1,064 sitemap URLs; 3 programmatic families led by 412 `/integrations/{slug}` pages; 3 blog posts in 90 days; rankings not checked | [E10, E16, E17, E18, E19] |
| Launches (Hacker News) | active | 3 | 138 submissions; best 491 points; 2026 threads at 317 and 199 points | [E13] |
| App Store | active | 2 | Linear Mobile: 2,445 ratings, 4.84★; a companion app that "requires an existing Linear account" | [E9] |
| GEO / AI search | active | 1 | llms.txt published; all 10 AI bots "unspecified" (not blocked); `.md` version of every page | [E11] |
| Sales-led | active | 1 | Demo page "See Linear in action"; `/contact/sales` in sitemap; no visitor-ID tag seen | [E4, E7, E10] |
| Paid Apple Search Ads | none | 0 | No ads for the app in Apple's EU Ad Repository in the last year; other regions unknown | [E12] |
| Affiliate | none | 0 | No affiliate program found | [E4] |
| Founder-led | unknown | 0 | One weak name match (Tom Moor); audiences not checked | [E15] |
| Lifecycle | unknown | 0 | No email tool visible client-side; only Next.js detected | [E4] |
| Paid Meta / Google / LinkedIn / Reddit / TikTok | unknown | 0 | Ad libraries not queried; no ad pixels detected on the homepage (or loaded server-side) | [E3] |
| Organic X / YouTube | unknown | 0 | Accounts linked from the site (`linear`, `@linear`); no stats collected | [E2] |
| Reddit / community | unknown | 0 | Not checked | [E3] |

## The engine

**Likely loop: ship → changelog → essay → Hacker News/search → self-serve signup → champion expands the account → case study.**

1. **Ship and document.** Each release gets a dated changelog URL, such as `/changelog/2026-12-03-linear-documents` and `/changelog/2026-11-12-bring-your-own-key` [E10].
2. **Turn releases and opinions into essays.** `/now` holds 105 posts averaging 962 words [E10, E16]. Evergreen doctrine sits in `/method` (11 pages) and `/quality` (10 pages, all with sitemap lastmod in the last 90 days) [E10].
3. **Distribute to developers.** Essays and engineering posts reach Hacker News, with 317 points on 2026-09-21 and 199 on 2026-08-18 [E13].
4. **Capture ecosystem demand.** The 412 integration pages each link internally 42 times on average, pushing visitors into the product pages [E16].
5. **Convert.** The front door is "Sign up" / "Get started", with "Request a demo" alongside [E1]. Pricing is per seat with $0 and $10 price points [E8].
6. **Expand.** `/switch/migration-guide`, `/switch/pilot-guide` and `/switch/pitch-guide` probably equip an internal champion to move a whole organisation [E10]. The demo page also links "Startups", likely a startup program [E7].
7. **Prove.** 44 customer stories and the "50,000 companies" claim (naming OpenAI, Coinbase and Ramp) close the loop [E1, E6, E10].

The mobile app is retention, not acquisition: its description says it is "a companion to the Linear desktop app" and requires an existing account [E9].

No ad pixel or analytics tag was detected on the homepage, though tags may load server-side [E3, E4]. Probably paid acquisition is not the core of this machine, but the ad libraries were not checked, so that is an inference.

## Paid

- **Meta, Google, LinkedIn:** unknown. The ad libraries were not queried in this run [E3].
- **Pixels:** no ad pixels were detected on the homepage, or they load server-side [E3]. This is not proof of zero spend.
- **Apple Search Ads:** no ads for app 1645587184 in Apple's EU Ad Repository over the last year; other regions are not visible [E12].
- **Same-name advertisers:** two other apps advertise under similar names, "Linear Algebra World" and "Linearity Curve: Graphic Art" [E14]. Probably these are name collisions rather than copycats, and whether they bid on the brand keyword is not public [E14].
- **Reddit and TikTok ads:** unknown; neither has a usable public library, and no pixel for either was detected [E3].

No ad copy, winners, launch rates or landing pages can be reported.

## Organic social

- **X:** the site links the account `linear`; cadence, reach and hooks were not collected [E2].
- **YouTube:** the site links `@linear`; no stats collected [E2].
- **GitHub:** the site links the `linear` organisation; activity not collected [E2].
- **TikTok, Instagram, LinkedIn page:** no account is linked from the site, which makes them unknown, not absent [E2].

Whether organic posts are reused as ads cannot be assessed.

## SEO & AI search

**Templates**
- **`/integrations/{slug}`: 412 pages, programmatic.** Title pattern is "{X} Integration – Linear" and the H1 is the partner's value proposition, such as "AI code reviews" for CodeRabbit [E16]. Pages average 371 words, 42 internal links and 7 external links, carry no schema and are all indexable [E16].
- **`/changelog/{date}-{slug}`: 256 pages.** These are dated release notes, with 8 showing a sitemap lastmod in the last 90 days [E10].
- **`/customers/{slug}`: 44 pages.** Titles follow "Why {X} builds with Linear" or "How {X} migrated to Linear…", averaging 463 words [E16].
- **Content library:** `/now` (105 posts), `/docs` (102) and `/developers` (26) are indexable but not programmatic [E10, E16].

**Launch and growth**
- Wayback timelines for every family timed out, so launch dates are unknown [E20].
- A changelog slug, `/changelog/2022-06-16-integration-directory`, suggests the directory probably dates from around June 2022 [E17].

**Rankings and competitors**
- No rankings were checked, so no competitor set is available [E10].
- Head terms are targets, not verified: "netlify integration", "coderabbit integration", "donethat integration", "issue templates", "sdk errors" [E17].
- The scorecard rates SEO 3 on structure; treat that as unproven until the head terms are checked.

**Keyword map**
- "integration" dominates with 427 URLs [E17].
- "for {persona}" has 24 URLs, with values such as agents, product management, slack and microsoft teams [E17].
- "AI" has 17 URLs, such as `/now/design-for-the-ai-age`, and "guide" has 15 [E17].
- The sitemap has zero comparison and zero alternatives pages [E10]. Competitor-switch demand is handled by the `/switch` guides instead [E10].

**Freshness**
- The sitemap shows 261 of 1,011 dated URLs updated in the last 90 days, and no mass lastmod reset was detected [E16].
- Page dates are thinner: 0 of 3 pages with their own dates were updated in 90 days [E16].
- Sitemap lastmod overstates new publishing: two sampled posts published in 2023 and 2025 both carry lastmod 2026-07-23 [E16].
- New blog output is modest: 2 posts in 30 days and 3 in 90 days [E10].
- In `/integrations`, 129 of 412 URLs have a lastmod in the last 90 days, and the DoneThat page is dated 2026-11-26 [E10, E16]. Probably new partner listings keep arriving.

**Off-domain and authority**
- No subdomain with a readable sitemap was found across 6 hosts checked; docs and developer content live on the main domain [E18, E10].
- Tranco rank is #7,538 on 2026-12-09, up from #8,428 on 2026-11-02 [E19]. This is a popularity proxy, not traffic.

**AI search (GEO)**
- llms.txt is published and none of the 10 AI bots checked is blocked [E11].
- It states "Each page on linear.app is also available as Markdown" via a `.md` suffix or an `Accept: text/markdown` header [E11].
- It addresses agents directly: "For agents: connect to the Linear MCP server at https://mcp.linear.app/mcp to read and change issues, projects, and documents" [E11]. This is agent onboarding used as distribution; it was analysed, not acted on.

**Copy this first**
1. **Integration directory.** Use `/integrations/{slug}` with the title "{Partner} Integration – {Brand}", about 370 words, and the partner's benefit as H1 [E16]. Linear has 412; study `/integrations/netlify`, `/integrations/coderabbit` and `/integrations/donethat` [E16].
2. **Dated changelog.** Use `/changelog/{yyyy-mm-dd}-{feature}`; Linear has 256 [E10].
3. **AI-crawler settings.** Leave AI bots unblocked, publish llms.txt, and serve Markdown versions of pages [E11].

## Founders & people

- **Tom Moor: possibly a founder or leader, low confidence.** The only source is a LinkedIn link on the site (score 1) [E15]. Do not treat this as fact.
- **Eight LinkedIn profiles are linked from the about page.** The slugs are karrisaarinen, jorilallo, tuomasartman, cristinajcordova, tom-moor-b6213b1ba, casey-bertenthal, finnigja and conormuirhead [E6]. The bundle gives no roles for any of them.
- **Cristina Cordova is probably a later executive hire, not a founder.** A `/now` post titled "Welcoming Cristina Cordova to Linear" was published 2023-05-23 [E16].
- **Company background:** the about page says Linear was founded in 2019 and has a team distributed across North America and Europe [E6].
- **Audience and posting:** not checked for anyone [E15].

Likely the team writes the content that travels: HN threads such as "The profitable startup" (248 points, 2025-11-01) read as company-operating essays [E13]. Authorship was not verified.

## Reddit

Reddit was not checked in this run: no threads, brand accounts, owned subreddit, sentiment or Google-ranking threads were collected [E3]. No Reddit pixel was detected on the homepage [E3]. Whether Linear works Reddit on purpose is unknown.

## Community & launches

- **Hacker News is the one verified distribution channel.** 138 submissions match linear.app [E13].
- **None of the top threads is a Show HN** [E13]. Who submitted them is not in the evidence.
- **Product Hunt, Discord, Slack, ambassador programs:** not checked. A `/docs/discord` page exists, but it is probably documentation for a Discord integration rather than an owned community [E16, E17].

Top threads in the sample [E13]:

| Thread | Points | Comments | Date |
|---|---|---|---|
| "Linear – A fast issue tracker" | 491 | 221 | 2020-06-30 |
| "Settings are not a design failure" | 488 | 378 | 2022-02-02 |
| "AI coding has made CI a bottleneck, so we reworked ours to keep up" | 317 | 408 | 2026-09-21 |
| "The profitable startup" | 248 | 89 | 2025-11-01 |
| "Linear.app" | 212 | 125 | 2022-10-14 |
| "AI usage patterns in software teams" | 199 | 115 | 2026-08-18 |
| "The Profitable Startup" | 153 | 48 | 2025-02-21 |
| "Write tasks not user stories – Linear Method" | 79 | 81 | 2021-04-14 |

Three formats recur: opinionated design or method takes, engineering write-ups, and company-building essays [E13]. The same essay title reached 153 and then 248 points eight months apart, so a resubmission can still land [E13].

## Funnel & monetization

- **Pricing:** per seat, with $0 and $10 price points on the pricing page [E8].
- **Entry offer:** likely a free tier, given the $0 price, although the detector did not flag a free plan or free trial [E8]. Verify on the pricing page.
- **Motion:** hybrid. Self-serve CTAs ("Sign up", "Get started") sit beside "Request a demo" [E1]. A demo page and `/contact/sales` exist [E7, E10].
- **Sales tooling:** no visitor-identification, scheduling or CRM tag was detected; only Next.js was seen [E4].
- **Champion enablement:** migration, pilot and pitch guides under `/switch`, plus `/enablement` (10 pages) and `/learn` (6 pages) for onboarding [E10].
- **Lifecycle:** no email tool visible client-side; most run server-side, so this is unknown [E4].
- **Affiliate/referral:** no program found [E4].
- **Experimentation:** no A/B testing tool detected [E4].
- **Social proof:** "50,000 companies" on the homepage; named customers OpenAI, Coinbase and Ramp on the about page; 44 customer stories including Cohere, Automattic and Cash App [E1, E6, E16].
- **App rating:** 4.84★ from 2,445 ratings; the app was first released 2024-09-18 and updated 2026-12-09 [E9].

## Positioning over time

The Wayback history is unusable: all four homepage snapshots returned "429 Too Many Requests" [E20]. The homepage was first archived 2019-04-18, with 93 monthly snapshots available to check by hand [E20].

Other evidence suggests a likely three-step arc:
1. **2020, speed and issue tracking.** The top HN thread is titled "Linear – A fast issue tracker"; the title is the submitter's wording [E13].
2. **Later, product planning.** The App Store description and llms.txt both say "a purpose-built tool for planning and building products" covering "issues, projects, and product roadmaps" [E9, E11].
3. **Today, teams plus AI agents.** The H1 is "Where your team plans, builds, and reviews software" and the meta description says "for teams and agents" [E1].

Probably the ICP widened from engineers to whole product organisations, and now to teams running coding agents. Recent content follows: 17 "AI" URLs and posts such as "Now Linear writes the code, too" [E16, E17].

## Steal this playbook

1. **Start a dated changelog this week.** Use `/changelog/{yyyy-mm-dd}-{feature}` and publish every 1–2 weeks; Linear shipped four entries between 2026-10-22 and 2026-12-03 [E10].
2. **Write one long-form post per major release.** Aim for roughly 950–1,500 words on why you built it, matching the `/now` average of 962 and the 1,492-word SDK post [E16].
3. **Publish two or three opinion or engineering essays aimed at Hacker News.** Use a contrarian design claim, a "how we fixed X" write-up, or a company-operating essay, the formats behind the 488-, 317- and 248-point threads [E13].
4. **Write your method down.** Linear has 11 `/method` pages, and "Write tasks not user stories – Linear Method" drew 81 comments [E10, E13].
5. **Build an integration directory.** Launch 20–30 `/integrations/{partner}` pages titled "{Partner} Integration – {Brand}" at about 370 words each, then let partners submit their own; Linear has 412 [E16].
6. **Ship a switch kit instead of comparison pages.** Write three guides (migration, pilot, pitch) for the internal champion, as Linear does with zero "vs" pages [E10].
7. **Run a hybrid funnel.** Offer per-seat pricing with a $0 entry point, and put "Sign up" beside "Request a demo" in the header [E1, E8].
8. **Template your case studies.** Use "Why {Customer} builds with {Brand}" at 250–900 words, and put a company-count claim on the homepage [E1, E16].
9. **Make the site agent-readable.** Publish llms.txt, leave AI bots unblocked, serve `.md` versions of pages, and point agents to your API or MCP endpoint [E11].

## Unknowns & how to check

- **Meta ads:** not queried. [Meta Ad Library](https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=Linear&search_type=keyword_unordered)
- **Google ads:** not queried. [Google Ads Transparency](https://adstransparency.google.com/?region=anywhere&domain=linear.app)
- **LinkedIn ads:** not queried. [LinkedIn Ad Library](https://www.linkedin.com/ad-library/search?accountOwner=Linear)
- **TikTok ads:** no global ad library API. [TikTok ad library](https://library.tiktok.com/ads?region=all&adv_name=Linear)
- **Reddit ads and Reddit marketing:** the ad library is gone and threads were not collected. [Reddit search: Linear](https://www.reddit.com/search/?q=Linear) and [Reddit search: linear.app](https://www.reddit.com/search/?q=linear.app)
- **Apple Search Ads outside the EU:** not visible in the repository [E12]. [Apple Ad Repository](https://adrepository.apple.com/)
- **X and YouTube cadence and reach:** accounts found, no stats [E2]. [x.com/linear](https://x.com/linear) and [youtube.com/@linear](https://www.youtube.com/@linear)
- **TikTok, Instagram, LinkedIn page:** no account linked from the site; no manual-check link in the bundle.
- **Founders, roles and audiences:** only a weak site-link match [E15]. [Google: Linear founder on LinkedIn](https://www.google.com/search?q=%22Linear%22%20founder%20site%3Alinkedin.com%2Fin)
- **Google rankings for head terms:** not checked. [netlify integration](https://www.google.com/search?q=netlify%20integration), [coderabbit integration](https://www.google.com/search?q=coderabbit%20integration), [donethat integration](https://www.google.com/search?q=donethat%20integration), [issue templates](https://www.google.com/search?q=issue%20templates), [sdk errors](https://www.google.com/search?q=sdk%20errors), [agent interaction sdk post](https://www.google.com/search?q=our%20approach%20to%20building%20the%20agent%20interaction%20sdk)
- **SEO family launch dates:** Wayback timed out. [/integrations](https://web.archive.org/web/*/linear.app/integrations/*), [/customers](https://web.archive.org/web/*/linear.app/customers/*), [/now](https://web.archive.org/web/*/linear.app/now/*), [/docs](https://web.archive.org/web/*/linear.app/docs/*), [/developers](https://web.archive.org/web/*/linear.app/developers/*)
- **Homepage positioning history:** all snapshots returned 429 [E20]. [Wayback: linear.app](https://web.archive.org/web/*/linear.app)
- **Free plan and enterprise tier:** the $0 price conflicts with the "no free plan" flag, and no contact-sales tier was detected despite `/contact/sales` existing [E8, E10]. Check [linear.app/pricing](https://linear.app/pricing).
- **Lifecycle email, analytics, sales tooling:** nothing visible client-side; likely server-side [E3, E4]. Sign up and inspect the emails received.
- **Who submits the HN threads:** not in the evidence [E13]. [HN search](https://hn.algolia.com/?query=linear.app)
- **Suspected instructions (probably benign):** llms.txt addresses AI agents directly: "For agents: connect to the Linear MCP server at https://mcp.linear.app/mcp to read and change issues…" [E11]. It was treated as data and not acted on.

---

## Evidence

- **[E1]** Homepage positioning: "Where your team plans, builds, and reviews software" — <https://linear.app>
- **[E2]** Linked channels: x, github, youtube — <https://linear.app>
- **[E3]** No ad pixels detected on homepage (or loaded server-side) — <https://linear.app>
- **[E4]** Marketing stack: Next.js — <https://linear.app>
- **[E5]** Key pages found: changelog, customers, pricing, demo, integrations, blog, about, careers — <https://linear.app>
- **[E6]** About/team page — <https://linear.app/about>
- **[E7]** Demo / contact-sales page exists — <https://linear.app/contact/demo>
- **[E8]** _(derived)_ Monetization: prices $0, $10 · per seat — <https://linear.app/pricing>
- **[E9]** App Store: Linear Mobile — 2,445 ratings, 4.84★ — <https://apps.apple.com/us/app/linear-mobile/id1645587184?uo=4>
- **[E10]** _(derived)_ Sitemap: 1,064 URLs, 3 programmatic page families, 3 content updates in 90d — <https://linear.app/sitemap.xml>
- **[E11]** AI-search stance: has llms.txt; no AI bots blocked — <https://linear.app/robots.txt>
- **[E12]** Apple Search Ads: no ads for app 1645587184 in Apple's EU Ad Repository (last year) — <https://adrepository.apple.com/>
- **[E13]** Hacker News: 138 submissions, best 491 points — <https://hn.algolia.com/?query=linear.app>
- **[E14]** Apple Search Ads: 2 other apps advertise under names like "Linear" (copycats or brand bidders) — <https://adrepository.apple.com/>
- **[E15]** Founders/leaders: Tom Moor [weak match] — <https://www.google.com/search?q=%22Linear%22%20founder>
- **[E16]** _(derived)_ SEO page templates: 5 families sampled (13 pages); /integrations "{X} Integration – Linear" ×412; pages say 0/3 updated in 90d — <https://linear.app/integrations/netlify>
- **[E17]** _(derived)_ SEO keyword map: 6 head terms; top modifiers integration (427), for {persona} (24), AI (17)
- **[E18]** SEO subdomains: none with a readable sitemap (checked 6 hosts)
- **[E19]** SEO authority: Tranco rank #7,538 on 2026-12-09 (was #8,428 on 2026-11-02) — <https://tranco-list.eu/api/ranks/domain/linear.app>
- **[E20]** Homepage history: first archived 2019-04-18, 93 monthly snapshots — <https://web.archive.org/web/*/linear.app>

<sub>Generated by [reverse-engineer-marketing](https://github.com/dansugc/reverse-engineer-marketing), free and open source by [DansUGC](https://dansugc.com/?utm_source=rem&utm_medium=report&utm_campaign=reverse-engineer-marketing) (real-creator UGC for your ads) v0.2.0 · harness v4 (037a62963207) · 2026-12-10</sub>
