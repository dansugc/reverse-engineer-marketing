# How Notion gets customers

**One-line verdict:** A free-plan, self-serve product fed by a roughly 17k-URL template marketplace and a localised help/blog SEO surface, with a demo-led enterprise layer on top; paid and organic social could not be measured in this run [E8, E14, E16, E7].

## TL;DR
- **Template marketplace as programmatic SEO.** `/templates` holds 17,247 of the 20,328 sitemap URLs, built on `/templates/category/{slug}` and `/templates/collections/{slug}` and localised with about 24 hreflang variants per page [E14, E16]. Each page probably catches a "{use case} template" search and hands the visitor a reason to sign up free [E17, E8].
- **"Free" is the keyword and the offer.** 8,067 URLs carry a "free" modifier, such as `/templates/category/free-personal-templates` [E17]. The pricing page has a $0 plan and no trial, and the homepage CTA is "Get Notion free" [E8, E1].
- **Self-serve first, sales second.** Pricing is per seat with usage/credits and a contact-sales tier [E8]. "Request a demo" sits beside "Try Notion" in the header, backed by 135 customer-story URLs [E1, E14].
- **Product launches are the news engine.** The changelog uses dated URLs (`/releases/2026-12-01`, `/releases/2026-10-19`, `/releases/2026-10-13`) with an RSS feed [E14]. Feature launches reach Hacker News: "Notion releases offline mode" got 242 points and "Notion Mail is out" got 101 [E13].
- **Paid is hidden, but the sitemap leaks landing pages.** `/lp/linkedin-new`, `/lp/linkedin-existing`, `/lp/notion-vs-airtable` and `/lp/ent` exist [E14]. Notion probably runs LinkedIn campaigns split by new versus existing users; no ad library was checked and no pixels were seen client-side [E3].

## Channel scorecard

| Channel | Status | Strength | What we saw | Evidence |
|---|---|---|---|---|
| SEO | active | 3 | 20,328 URLs plus 410 on subdomains, across 8 programmatic families led by `/templates` (17,247). Sitemap lastmod reset suspected; rankings not checked. | [E14, E16, E17, E18, E19] |
| AI search (GEO) | active | 1 | llms.txt published; none of 10 AI bots named in robots.txt. | [E15] |
| Launches | active | 2 | 93 HN submissions, best 242 points. The scorecard reports a Show HN, but none of the 8 sampled items is one. | [E13] |
| Sales-led | active | 2 | `/contact-sales` demo page, "Request a demo" CTA, contact-sales tier. | [E7, E1, E8] |
| App Store | active | 1 | Only "Notion Agents" was captured: 71 ratings, 4.75★, first released 2026-07-07. | [E9] |
| Paid Apple | none | 0 | No ads for app 6759811964 in Apple's EU repository; other regions unknown. | [E10] |
| Affiliate | none | 0 | No affiliate tool found client-side. The sitemap lists a `/affiliates` page that was not fetched. | [E4, E14] |
| Paid LinkedIn | unknown | 0 | Ad library not checked; `/lp/linkedin-new` and `/lp/linkedin-existing` exist. | [E3, E14] |
| Paid Meta / Google | unknown | 0 | Ad libraries not checked; no pixels detected on the homepage, possibly loaded server-side. | [E3] |
| Founder-led | unknown | 0 | Founders identified; audience and posting not checked. | [E12] |
| Lifecycle | unknown | 0 | No email tool visible client-side. | [E4] |

## The engine
1. **Capture intent with templates.** Category and collection pages target "{X} template" demand; "template" is the top URL modifier at 17,348 [E17].
2. **Convert with a free plan.** The homepage pushes "Get Notion free" and "Try Notion", and the pricing page has a $0 tier and no trial [E1, E8].
3. **Expand per seat.** Paid tiers show $10 and $20 price points, per seat, plus a usage/credits component [E8].
4. **Route teams to sales.** "Request a demo" leads to `/contact-sales`, and segment entries exist for Enterprise, Small businesses, Startups and Developers [E1, E6, E7].
5. **Retain and re-activate with product news and education.** There are 313 `/releases` URLs, a 1,152-URL help centre, an 88-URL Academy subdomain and a 322-URL developer docs subdomain [E14, E18].

The supply side of the marketplace is likely creators. Sampled titles include "Top 10 Paid Music Templates" and "Top Creators Templates for Freelancers", and the family carries `Person` schema [E16]. Creators probably build and sell templates, which gives Notion pages it does not have to write; creator terms were not collected [E16].

## Paid
No paid platform could be confirmed: the Meta, Google and LinkedIn ad libraries were not queried in this run [E3].

- **Pixels:** none detected on the homepage, which may mean they load server-side or behind consent; this does not show absence of spend [E3].
- **LinkedIn (inferred):** the `/lp` family has 16 URLs, including `/es-es/lp/linkedin-existing` and `/es-es/lp/linkedin-new` [E14]. Notion likely runs LinkedIn ads with separate pages for prospects and existing users.
- **Comparison and enterprise landing pages:** `/lp/notion-vs-airtable` and `/lp/ent` exist [E14]. These are probably paid destinations for competitor and enterprise campaigns; the channel is unknown.
- **Product trial page:** `/product/try-ai-meeting-notes` sits beside `/product/ai-meeting-notes` [E14]. It is probably a campaign variant of the notetaker page.
- **Apple Search Ads:** none in the EU repository for Notion Agents over the last year; other regions and other Notion apps were not checked [E10].

No ad copy, longevity or launch-rate data exists in the bundle, so no winners can be named.

## Organic social
The site links YouTube, Facebook, X (NotionHQ), LinkedIn (notionhq) and Instagram (notionhq) [E2]. No follower counts, cadence or post samples were collected for any of them. No TikTok account is linked from the site, which is not proof that none exists [E2].

## SEO & AI search
**Templates (the lead family).**
- Path `/templates/category/{slug}` plus `/templates/collections/{slug}`; title pattern "{X} Marketplace"; H1 "{X}" [E16].
- 17,247 URLs, averaging 533 words, 74 internal links and 24 hreflang variants, all indexable [E16].
- Schema: BreadcrumbList, ListItem, Article, Person [E16].
- Counts include localised URLs such as `/ko/templates/category/ai-powered-tools`, so unique English pages are likely far fewer [E17].

**Help centre.** `/help/{slug}` has 1,152 URLs titled "{X} | Notion Help", averaging 1,330 words and 89 internal links, with FAQPage schema [E16]. A sampled title, "Get speaker labels in Zoom calls", is phrased as a task query, not a feature name [E16].

**Blog.** `/blog/{slug}` has 873 URLs averaging 969 words, with only 2 hreflang variants, so it is mostly not localised [E16]. Sampled posts are generic work-topic explainers from 2023, such as "The decision-making matrix: How to make better choices" [E16]. URL patterns show 83 "how to", 23 "what is" and 16 "vs" posts, for example `/blog/kanban-vs-scrum` [E17].

**Keyword map (targets, not verified).**

| Modifier | URLs | Example |
|---|---|---|
| template | 17,348 | `/templates/category/work` |
| free | 8,067 | `/templates/category/free-work-templates` |
| top N | 1,293 | `/templates/collections/top-10-budget-templates-in-notion` |
| for {persona} | 987 | values include product designers, growth marketers, SEO specialists |
| AI | 608 | `/templates/category/ai-skills` |
| best | 370 | `/templates/collections/best-fitness-tracking-templates-for-personal-trainers` |

All rows are from [E17].

**Comparison and bottom-of-funnel pages.**
- `/compare-against` has 30 URLs, naming Confluence, Granola and ClickUp [E14].
- `/use-case` has 80 URLs, such as `/use-case/data-agents` [E14].
- `/feature/enterprise-search` has 18 long guides, none marked fresh in 90 days [E14].
- No "alternatives" pages were detected [E14].

**Rankings and timeline.** Google rankings were not checked, and the Wayback timelines for `/templates`, `/help`, `/blog` and `/product` failed. The strength of 3 therefore rests on surface size and structure, not verified positions [E16]. The bundle's five "head terms" are sampled page titles, not real category terms [E17].

**Freshness.**
- The sitemap says 6,128 of 19,975 dated URLs changed in 90 days [E16].
- 44% of those lastmods share one day, 2026-05-01, and 0 of 3 sampled pages with their own dates were updated in 90 days [E16].
- A lastmod reset is flagged: "3/3 sampled pages carry a sitemap lastmod 45+ days newer than their own dateModified" [E16].
- The "27 blog posts in 30 days, 70 in 90 days" count comes from the same sitemap dates and should be treated as unverified [E14].
- The dated release slugs are the only reliable cadence signal [E14].

**Off-domain and authority.** developers.notion.com has 322 URLs and academy.notion.com has 88 [E18]. Tranco rank was #1,310 on 2026-12-09, up from #1,407 on 2026-11-02; this is a popularity proxy, not traffic [E19].

**AI search.**
- llms.txt is published and none of 10 AI bots is named in robots.txt, so none is explicitly blocked [E15].
- The file is descriptive, with product links and a "Key terms" list; it does not instruct assistants [E15].
- It claims "More than 50 million people and teams around the world use Notion" [E15].
- A 42-URL `/md` family exists (for example `/es-es/md/security`); its purpose is unknown [E14].

**Copy this first.**
1. Build category pages with a free twin: `/templates/category/{slug}` and `/templates/category/free-{slug}-templates`, titled "Free {X} Templates from {Brand} | {Brand} Marketplace" [E16, E17]. Study `/templates/category/free-product-knowledge-base-templates` [E16].
2. Build collection listicles titled "Top 10 {Paid|Free} {X} Templates" and "Top Creators Templates for {persona}" [E16]. Study `/templates/collections/top-10-paid-music-templates-in-notion` and `/templates/collections/top-creators-templates-for-freelancers` [E16].
3. Publish llms.txt and leave AI bots unblocked [E15].

## Founders & people
- **Ivan Zhao, Founder & CEO**, and **Simon Last, Founder**: high confidence, both from Wikidata, which dates the company to 2016 [E11, E12].
- Simon Last has an X handle (simonlast) with follower count not collected; LinkedIn URLs exist for both [E12].
- Audience size, posting cadence and topics were not checked, so founder-led distribution is unknown [E12].
- The about page is a first-person essay, "A story of tools and the future of work" [E6]. It is likely a founder-voice brand piece; the author is not named in the excerpt.

## Reddit
Reddit was not checked: there is no data on brand accounts, an owned subreddit, recommendation threads or sentiment, and no Reddit pixel was detected client-side [E3].

## Community & launches
- **Hacker News:** 93 submissions in total [E13].

| Thread | Points | Comments | Date |
|---|---|---|---|
| "Notion releases offline mode" | 242 | 183 | 2025-08-19 |
| "Fireworks AI security breach impacts Notion and their customers" | 167 | 65 | 2026-11-10 |
| "Notion Mail is out" | 101 | 132 | 2025-04-15 |
| "Notion 3.0" | 60 | 66 | 2025-09-19 |

All rows are from [E13].

- Feature launches likely earn most of the HN attention; the second-biggest thread is a security incident, not marketing [E13].
- An engineering post, "The Great Re-shard: adding Postgres capacity (again) with zero downtime (2023)", reached 30 points [E13].
- **Partners:** a 24-URL `/partners` family includes `/partners/solutions-partner-program`, `/partners/become-a-partner` and `/partners/claude`, and the nav lists "Consultants" [E14, E6].
- **Education and events:** the nav lists Webinars, Academy and Product tours, and an `/events` page exists [E6, E16].
- Product Hunt, Discord, Slack and ambassador programs were not checked.

## Funnel & monetization
- **Entry offer:** free plan, no trial, no money-back guarantee detected [E8].
- **CTAs:** "Get Notion free", "Try Notion", "Download", "Request a demo" and "Startups" [E1].
- **Pricing:** detected price points are $0, $10, $20, $8/mo and $10/mo, per seat, with a usage/credits element and a contact-sales tier [E8]. No annual discount was detected [E8].
- **Motion:** hybrid. Self-serve signup and download sit alongside `/contact-sales` and segment pages for Enterprise, Small businesses, Startups and Developers [E5, E6, E7].
- **Social proof:** no proof strings were captured on the homepage, whose H2 reads "The smartest teams already work this way." [E1]. The site has 135 `/customers` URLs, including Render, Parloa, Codecademy and Brainlabs [E14].
- **Apps:** desktop pages exist for Mac and Windows [E14]. The only App Store listing captured is Notion Agents, a free companion app that "requires a Notion account" [E9]. The main Notion app's ratings were not captured.
- **Lifecycle:** no email tool is visible client-side; only Next.js was detected [E4].
- **Affiliate:** no program tool was found, but a `/affiliates` root page appears in the sitemap and was not fetched, so terms are unknown [E4, E14].

## Positioning over time
No Wayback snapshots were retrieved, so the homepage history is unknown. Three in-bundle signals suggest a recent repositioning toward AI agents:

- The homepage H1 is "A shared brain for your team and agents." [E1]. llms.txt still says "the connected workspace where better, faster work happens" and "all-in-one workspace for modern teams" [E15]. llms.txt probably preserves the older pitch.
- HN shows "Notion 3.0: Agents" in September 2025, and the Notion Agents app was first released on 2026-07-07 [E13, E9].
- The nav banner reads "New: Agent can build forms." [E6]. Newer SEO families follow the pitch: `/use-case/data-agents`, `/templates/category/ai-skills` and 608 "AI" URLs [E14, E17].

## Steal this playbook
1. **Ship a template gallery with paired pages.** Create one `/templates/category/{slug}` and one `free-{slug}-templates` twin per use case; start with 50 categories, giving 100 pages [E16, E17].
2. **Add "Top 10" collections.** Publish one "Top 10 {X} Templates" page per category; Notion has 1,293 "top N" URLs [E17].
3. **Add persona collections.** Use "for {persona}" pages for roles such as product designers, growth marketers and SEO specialists; Notion has 987 [E17].
4. **Match the page spec.** Aim for about 500 words, 70+ internal links, and BreadcrumbList, Article and Person schema [E16].
5. **Let outside creators supply templates.** Credit creators on the page and allow paid listings, as the "Top 10 Paid…" and "Top Creators…" collections do [E16].
6. **Make "free" the CTA.** Offer a $0 plan with no trial clock and per-seat paid tiers, and keep "Request a demo" in the header for teams [E8, E1].
7. **Write help docs as search pages.** Use task-phrased titles, 1,000+ words and FAQPage schema [E16].
8. **Publish a dated changelog with RSS.** Use `/releases/{yyyy-mm-dd}` and submit named launches to HN; offline mode and Mail each passed 100 points [E14, E13].
9. **Build `/compare-against/{competitor}` pages and separate `/lp/` pages per campaign audience.** Start with your 3 closest competitors and a new-versus-existing split for LinkedIn [E14].
10. **Localise templates and help before the blog.** Notion's template and help pages carry 24 hreflang variants, against 2 on the blog [E16].
11. **Publish llms.txt and keep AI crawlers unblocked.** List core product URLs with one-line descriptions [E15].

## Unknowns & how to check
- **Meta ads:** library not queried. https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=Notion&search_type=keyword_unordered
- **Google ads:** not queried. https://adstransparency.google.com/?region=anywhere&domain=notion.com
- **LinkedIn ads:** not queried; the `/lp/linkedin-*` pages suggest activity [E14]. https://www.linkedin.com/ad-library/search?accountOwner=Notion
- **TikTok ads:** no global API. https://library.tiktok.com/ads?region=all&adv_name=Notion
- **Reddit ads, marketing and community:** not checked. https://www.reddit.com/search/?q=Notion and https://www.reddit.com/search/?q=notion.com
- **Organic social stats:** not collected.
  - https://www.instagram.com/notionhq/
  - https://www.youtube.com/channel/UCoSvlWS5XcwaSzIcbuJ-Ysg
  - https://x.com/NotionHQ
  - https://www.linkedin.com/company/notionhq
- **Organic TikTok:** no account is linked from the site and there is no manual link in the bundle; search TikTok directly.
- **Founder audience and posting:** not checked. https://www.google.com/search?q=%22Notion%22%20founder%20site%3Alinkedin.com%2Fin
- **Homepage history:** no Wayback snapshots. https://web.archive.org/web/*/notion.com
- **SEO family launch dates:** Wayback timed out or returned an error.
  - https://web.archive.org/web/*/notion.com/templates/*
  - https://web.archive.org/web/*/notion.com/help/*
  - https://web.archive.org/web/*/notion.com/blog/*
  - https://web.archive.org/web/*/notion.com/product/*
- **Google rankings:** not checked, and the listed terms are sampled titles, not category head terms.
  - https://www.google.com/search?q=back%20to%20school
  - https://www.google.com/search?q=a%20shared%20brain%20for%20your%20team%20and%20agents
  - https://www.google.com/search?q=the%20decision-making%20matrix
  - https://www.google.com/search?q=get%20speaker%20labels%20in%20zoom%20calls
  - https://www.google.com/search?q=find%20the%20perfect%20training%20plan%20template
- **Main Notion mobile app and Google Play:** only Notion Agents was captured [E9]. Search the App Store and Play for the seller "Notion Labs, Incorporated".
- **Apple Search Ads outside the EU:** not visible [E10]. https://adrepository.apple.com/
- **Affiliate program:** a `/affiliates` URL is in the sitemap but was not fetched [E14]. Open https://www.notion.com/affiliates
- **Lifecycle email stack:** not visible client-side [E4]. Sign up and inspect the email headers.
- **Show HN:** the scorecard reports one, but it is not in the sample [E13]. https://hn.algolia.com/?query=notion.com
- **Suspected instructions:** none found in the evidence.

---

## Evidence

- **[E1]** Homepage positioning: "A shared brain for your team and agents." — <https://www.notion.com/>
- **[E2]** Linked channels: youtube, facebook, x, linkedin, instagram — <https://www.notion.com/>
- **[E3]** No ad pixels detected on homepage (or loaded server-side) — <https://www.notion.com/>
- **[E4]** Marketing stack: Next.js — <https://www.notion.com/>
- **[E5]** Key pages found: changelog, customers, templates, blog, pricing, demo, about, careers — <https://www.notion.com/>
- **[E6]** About/team page — <https://www.notion.com/about>
- **[E7]** Demo / contact-sales page exists — <https://www.notion.com/contact-sales>
- **[E8]** _(derived)_ Monetization: free plan · prices $0, $10, $20, $8/mo · per seat · usage/credits · sales-assisted tier — <https://www.notion.com/pricing>
- **[E9]** App Store: Notion Agents — 71 ratings, 4.75★ — <https://apps.apple.com/us/app/notion-agents/id6759811964?uo=4>
- **[E10]** Apple Search Ads: no ads for app 6759811964 in Apple's EU Ad Repository (last year) — <https://adrepository.apple.com/>
- **[E11]** Wikidata: Notion, founded 2016 by Simon Last, Ivan Zhao — <https://www.wikidata.org/wiki/Q89269703>
- **[E12]** Founders/leaders: Simon Last (Founder); Ivan Zhao (Founder & CEO) — <https://www.google.com/search?q=%22Notion%22%20founder>
- **[E13]** Hacker News: 93 submissions, best 242 points, has Show HN launch — <https://hn.algolia.com/?query=notion.com>
- **[E14]** _(derived)_ Sitemap: 20,328 URLs, 8 programmatic page families, 70 content updates in 90d — <https://www.notion.com/sitemap.xml>
- **[E15]** AI-search stance: has llms.txt; no AI bots blocked — <https://www.notion.com/robots.txt>
- **[E16]** _(derived)_ SEO page templates: 5 families sampled (13 pages); /templates "{X} Marketplace" ×17,247; pages say 0/3 updated in 90d; sitemap lastmod reset suspected — <https://www.notion.com/templates/category/free-product-knowledge-base-templates>
- **[E17]** _(derived)_ SEO keyword map: 5 head terms; top modifiers template (17,348), free (8,067), top N (1,293)
- **[E18]** SEO subdomains: developers.notion.com (322 URLs), academy.notion.com (88 URLs) — <https://developers.notion.com/sitemap.xml>
- **[E19]** SEO authority: Tranco rank #1,310 on 2026-12-09 (was #1,407 on 2026-11-02) — <https://tranco-list.eu/api/ranks/domain/notion.com>

<sub>Generated by [reverse-engineer-marketing](https://github.com/dansugc/reverse-engineer-marketing), free and open source by [DansUGC](https://dansugc.com/?utm_source=rem&utm_medium=report&utm_campaign=reverse-engineer-marketing) (real-creator UGC for your ads) v0.2.0 · harness v4 (037a62963207) · 2026-12-10</sub>
