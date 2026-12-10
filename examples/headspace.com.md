# How Headspace gets customers

**One-line verdict:** A 14-year-old app brand harvesting demand through scaled, localized Apple Search Ads and a ~2,700-URL evergreen content library into a free-trial checkout, with a separate sales-led arm for employers and health plans. Meta, Google, TikTok, organic social and Reddit were not checked in this run, so the engine picture is partial [E18, E13, E1, E9].

## TL;DR

- **App Store search is a scaled, seasonal paid channel.** Apple's EU repository shows 996 App Store ads in the last year, with 31 of 146 sampled still serving, all in search results [E18]. They land on a listing with 973,701 ratings at 4.84★, which does the converting [E11].
- **They test App Store messages in threes per language.** The sample has 3 English, 3 German and 3 French subtitles and 1 Spanish, plus at least 4 promotional texts on different angles (soundscapes, focus, breathwork, stress) [E18]. This is cheap, copyable message testing done in the open.
- **The product catalog is the SEO surface.** 1,236 `/content/...` pages (one per sleepcast, workout or playlist) sit beside 1,113 articles and 58 `/meditation/` pillar pages, all indexable [E13, E20]. It is probably a legacy asset still compounding: 0 of 9 sampled pages were updated in 90 days and only 1 article is fresh [E20, E13]. Rankings were not checked.
- **One homepage serves two funnels.** Consumer CTAs ("Try for free", "Try for $0", "Try 14-days free", "Get started with therapy") sit next to "Request a demo" for employers and health plans [E1, E9]. The only UTM-tagged homepage link goes to a gated B2B report [E3].
- **The infrastructure is built for optimisation.** Branch (app attribution), a Google Ads conversion tag, Floodlight/DV360, Statsig and Braze are installed [E4, E5]. Likely the web-to-app funnel is actively tested and paid Google/programmatic has been used, but pixels prove intent, not current spend [E4].

## Channel scorecard

| Channel | Status | Strength | What we saw | Evidence |
|---|---|---|---|---|
| Apple Search Ads | active | 3 | 996 EU ads in 12 months; 31 of 146 sampled live; 10 countries, 4 languages, 10 subtitles; search-results placement only | [E18] |
| App Store | active | 3 | Main app has 973,701 ratings at 4.84★, live since 2012, updated 2026-12-08. Headspace Care (Ginger) has 1,934 ratings at 3.89★ and no EU Apple ads | [E11, E12, E19] |
| SEO | active | 3 | 2,728 URLs plus 1,914 on subdomains; 3 programmatic families; Tranco #9,656. Rankings not checked, so strength rests on size, not proven positions | [E13, E20, E22, E23] |
| Sales-led (B2B) | active | 2 | Demo page on organizations.headspace.com; contact-sales tier; gated 2026 workforce report | [E9, E10, E3] |
| Paid Google | likely | 1 | Conversion tag AW-853908637 and Floodlight/DV360 in GTM; ad library not checked | [E4] |
| GEO / AI search | active | 1 | llms.txt published; no AI bot explicitly blocked or allowed | [E14] |
| Lifecycle | active | 1 | Braze loaded via GTM | [E5] |
| Affiliate / partners | active | 1 | `/partners` page pitching "Custom-made partnerships"; no affiliate tracking tool detected | [E8, E5] |
| Launches (HN) | active | 1 | 10 submissions, best 6 points, none Show HN; not a real channel | [E15] |
| Founder-led | unknown | 0 | Andy Puddicombe (Wikidata); audience not checked | [E16, E17] |
| Paid Meta | unknown | 0 | Not checked (API key missing); notable gap for a consumer app | [E4] |
| Organic IG / YouTube / X / LinkedIn | unknown | 0 | Accounts linked from the site; no stats collected | [E2] |

## The engine

**1. Consumer app loop (self-serve).**
- **Entry offer:** a free trial. The homepage repeats "Try for free", "Try for $0" and "Try 14-days free", and the meta description ends "Try for free." [E1]
- **Checkout:** llms.txt lists "Try for free" pointing to `checkout.headspace.com/checkout`, so the web path is a dedicated checkout host, not only the App Store [E14].
- **Top of funnel:** App Store search ads go straight to the listing [E18, E11]. Indexable content and article pages each carry 23–77 internal links [E20].
- **Web-to-app bridge:** Branch is installed, which probably means web visitors and ad clicks are deep-linked and attributed into the app [E4].
- **Conversion testing:** Statsig is on the page, so the funnel is likely A/B tested [E5].
- **Retention:** Braze is loaded for lifecycle messaging [E5].
- **Upsell:** the navigation lists online therapy, mental health coaching and the "Ebb AI companion" beyond the subscription [E7]. "Get started with therapy" is a homepage CTA [E1].

**2. B2B loop (sales-led).**
- **Audience:** employers, small businesses, health plans and consultants, with a "Full EAP replacement" offer [E7].
- **Lead magnet:** the homepage links to `get.headspace.com/2026-workforce-state-of-mind`, tagged `43883552-b2b-growth_Workforce_State_of_Mind_2026-May_report` [E3]. Likely this is a gated annual research report feeding the demo pipeline; an earlier `/work/2021-trends-report` suggests the format repeats [E13].
- **Conversion:** "Request a demo" on organizations.headspace.com, which has its own 272-URL sitemap [E9, E22].
- **Proof:** "Trusted by thousands of employers, health plans, and partners globally" [E1]. Resources include customer stories, white papers, and events and webinars [E7].

**How they connect.** Probably the consumer brand (ratings, content library) is the credibility asset the B2B team sells on. The same homepage carries both the 4.7 / 1,284,000 aggregate rating in schema and the employer trust line [E1].

## Paid

**Apple Search Ads (confirmed, EU only)**
- **Volume:** 996 ads in the EU from 2025-12-05 to 2026-12-05; 146 sampled, 31 still serving [E18].
- **Longevity:** the earliest first impression in the sample is 2025-12-02 [E18]. Per-ad longevity is not in the bundle, so no single winner can be named.
- **Flighting:** starts in the sample cluster in 2025-12 (46), 2026-05 (49), 2026-11 (39) and 2026-12 (11 so far), with 1 in 2026-06 [E18]. Probably these are seasonal bursts around New Year, a spring push and Black Friday/holiday; the site has a `/buy/black-friday-gift` page [E13].
- **Markets in the sample:** FR 40, DE 30, NL 23, AT 16, ES 16, SE 8, DK 5, IE 4, BE 3, IT 1 [E18].
- **Languages in the sample:** en-GB 80, de-DE 32, fr-FR 18, es-ES 16 [E18]. With only 4 sampled ads in Ireland, English creatives are clearly running in non-English markets such as NL, SE, DK and parts of FR/DE/AT [E18].
- **Format:** 112 "Icon + Asset Ad" and 34 "Icon Ad"; no video; 146 of 146 in search results [E18].
- **Targeting:** 0 of 146 use age, gender, location or customer-type targeting [E18]. Likely keyword-only buying.
- **Subtitles tested (in the sample):**
  - English: "Relax, Mindfulness & Wellbeing" (34), "Relax, Stress & Anxiety Relief" (27), "Mental Health, Stress, Anxiety" (19) [E18]
  - German: "Schlafhilfe Stress Achtsamkeit" (15), "Entspannung Stress Atemübungen" (12), "Entspannung Achtsamkeit Stress" (5) [E18]
  - French: "Respire, Relax, Santé & Dormir" (8), "Méditation Sommeil Relaxation" (7), "Méditation, Sommeil, Anxiété" (3) [E18]
  - Spanish: "Medita, Relájate y Duerme" (16), the only variant [E18]
- **Promotional-text angles:**
  - Soundscapes: "Relax with soundscapes, orange and white noise, binaural beats, and meditation music…" (28) [E18]
  - Focus: "Unlock deep focus with calming music and science-backed meditations…" (11) [E18]
  - Breathwork: "Experience the power of breathwork: manage stress and improve well-being with guided exercises…" (10) [E18]
  - Stress: "Reduce your stress with mindfulness meditation from Headspace. Start your next chapter today!" (9) [E18]
- Probably each angle maps to a tailored App Store page; that is not verifiable from the bundle [E18].
- **Headspace Care (Ginger):** no ads in the EU repository [E19]. Likely it is distributed through employers and health plans, since its seller URL is the organizations members page [E12].

**Google / programmatic (pixel only)**
- A Google Ads conversion tag (AW-853908637) and Floodlight/DV360 fire from GTM-M92JXMV [E4]. This shows intent or past use; the Transparency Center was not checked.

**Meta, LinkedIn, TikTok, Reddit**
- Not checked. No Meta, TikTok, LinkedIn or Reddit pixel was reported in the scanned page and GTM container, but that does not prove absence, since tags can load server-side or on other hosts [E4].

## Organic social

- The site links Facebook (Headspace), Instagram (headspace), LinkedIn (headspaceapp), X (Headspace) and YouTube (user/Getsomeheadspace) [E2].
- No cadence, reach or hook data was collected, and no TikTok account is linked from the site [E2].
- Nothing can be said about organic-to-paid reuse; see Unknowns.

## SEO & AI search

**Templates**
- **`/content/{type}/{slug}/{id}`: 1,236 pages.** Title pattern `{X} - {Type} | Headspace`, e.g. "Moonlit Olympic - Sleepcast | Headspace" [E20]. Pages average 646 words and 23 internal links, carry WebPage + BreadcrumbList schema, and are indexable [E20]. This is the in-app catalog exposed as landing pages (sleepcasts, workouts, mindful activities, focus music) [E13, E20].
- **`/articles/{slug}`: 1,113 pages.** Title pattern `{X} - Headspace`; average 969 words, 74 internal and 10 external links; NewsArticle + Person schema [E20].
- **`/meditation/{slug}`: 58 pillar pages.** Titles like "Meditation for stress" and "Meditation for creativity"; average 1,725 words and 77 internal links [E20].
- Smaller hubs: `/mindfulness` (47, averaging 1,929 words), `/sleep` (28), `/work` (29) and `/stress` (10) [E13, E20].

**Launch and growth**
- Unknown. Wayback timelines failed for every family; see Unknowns.
- All six sampled article and pillar pages show published dates of 2023-10-13 to 2023-10-25, despite covering old topics [E20]. Probably a CMS migration in October 2023 reset the dates.

**Rankings and competitors**
- Not checked. The "head terms" in the keyword map are just the sampled page titles, so they are targets, not verified [E21].

**Keyword map**
- `how to`: 97, e.g. `/articles/how-to-know-if-therapy-is-working` [E21].
- `for {x}`: 69, e.g. `/articles/therapy-for-bipolar-disorder` [E21].
- `vs`: 17, e.g. `/articles/group-therapy-vs-individual-therapy`. These are concept comparisons, not competitor pages [E21].
- `tips`: 17; `best`: 16; `what is`: 10, e.g. `/articles/what-is-attachment-based-therapy` [E21].
- The sitemap patterns show 14 comparison and 2 alternatives URLs [E13].
- Likely the newer content targets therapy-intent queries to feed the "Get started with therapy" funnel [E21, E1].

**Freshness**
- The sitemap says 1,331 URLs were updated in 90 days, but 45% of all lastmods fall on one day (2026-12-10, the crawl date), and all 1,236 `/content` pages count as fresh [E20, E13].
- The tool did not flag a formal lastmod reset, but the `/content` dates look build-generated [E20].
- Page dates say 0 of 9 sampled pages were updated in 90 days, and only 1 article is fresh in 90 days (0 in 30) [E20, E13].
- Verdict: a legacy library, not an active publishing engine.

**Off-domain surface**
- help.headspace.com has 1,642 URLs and organizations.headspace.com has 272 [E22].
- work.headspace.com and get.headspace.com exist without sitemaps; get. hosts the campaign landing page [E22, E3].

**Authority**
- Tranco rank is #9,656 on 2026-12-09, up from #10,622 on 2026-11-02 [E23]. This is a popularity proxy, not traffic.

**Money pages**
- Site-level Google results were not collected.
- The homepage carries SoftwareApplication + AggregateRating (4.7, 1,284,000) + Offer + FAQPage schema [E1]. Likely this targets rich results on brand and "meditation app" queries.

**AI search (GEO)**
- llms.txt is published, opening "# Mental Health App for Meditation & Sleep - Headspace" [E14].
- It maps assistants to the homepage, topic hubs and a "[Try for free](https://checkout.headspace.com/checkout)" link, described as "An invitation to experience the app without any initial cost." [E14]
- robots.txt has 27 disallow rules but names no AI bot (all "unspecified"), so crawlers are allowed by default [E14].
- No GEO answer check is in the bundle.

**Copy this first**
1. **Catalog-as-pages.** Build `/content/{type}/{slug}/{id}` with titles `{Item} - {Type} | Brand`, about 650 words, breadcrumb schema and 20+ internal links; their count is 1,236 [E20]. Study:
   - `/content/sleepcast/moonlit-olympic/8009` [E20]
   - `/content/mindful-activity/take-your-time/1170` [E20]
   - `/content/focus-music/erykah-badus-playlist/1380` [E20]
2. **"{Category} for {problem}" pillars.** Build `/meditation/{slug}` at 1,300–2,300 words with article + author schema and about 77 internal links; they have 58 [E20]. Study:
   - `/meditation/stress` [E20]
   - `/meditation/creativity` [E20]
   - `/meditation/guided-imagery` [E20]
3. **AI crawlers.** Publish an llms.txt with your trial link in it, and don't block AI bots [E14].

## Founders & people

- **Andy Puddicombe, Founder.** High confidence from Wikidata, though it is a single source; the company was founded in 2010 [E16, E17].
- His X handle is @andypuddicombe; follower count and posting were not checked [E17].
- He is used as a product and brand asset: there is a `/teachers/andy-puddicombe` page, the About page's H1 is "Our Teachers", and an article is titled "andys-tips-on-generous-giving" [E13, E7, E21].
- Likely this is founder-as-teacher (voice of the product) rather than founder-led social. Other teacher pages exist (`/teachers/sam`, `/teachers/eve`, `/teachers/kessonga`), which probably spreads the brand across several faces [E13].
- No CEO or current leadership names are in the bundle [E16].

## Reddit

- Not checked (API key missing), so brand activity, an owned subreddit, recommendation threads and sentiment are all unknown [E4].
- No Reddit pixel appeared among the detected tags [E4].
- Manual check links are in Unknowns.

## Community & launches

- **Hacker News:** 10 submissions, best 6 points ("How to Relax", 2020), none Show HN [E15]. It is not a channel.
- **Product Hunt, Discord, Slack:** not checked or not found in the bundle.
- **Brand partnerships as community reach:**
  - The `/partners` page pitches "You're in good company", "Custom-made partnerships" and "Grow with us" [E8].
  - Partner pages exist for `/partners/pvolve`, `/partners/cocomelon`, `/partners/national-park` and `/partners/raheem` [E13].
  - Co-branded content includes `/app/star-wars` and "Erykah Badu's Playlist" [E13, E20].
  - Likely they borrow audiences through licensed IP and talent rather than a creator or ambassador program.
- **Device integrations:** `/integrations/oura`, `/integrations/apple` and `/integrations/apple-watch` [E13].

## Funnel & monetization

- **Entry offer:** a free trial ("Try 14-days free", "Try for $0") [E1]. The automated monetization scan flagged `freeTrial: false` and found no pricing page, which conflicts with those CTAs [E10, E1]. Trust the CTAs and verify the terms by hand.
- **App model:** the app is free to download [E11]. The navigation lists Annual, Monthly, Family plan and "Pay with HSA/FSA" subscriptions; prices were not captured [E7, E10].
- **Price-objection lever:** a sitewide banner reads "HSA/FSA eligible: save with pre-tax dollars", backed by an article on using HSA/FSA for mental health [E7, E6].
- **Growth loops in the navigation:** "Gifts", "Refer a friend" and "Redeem a code", plus `/buy/gift` and `/buy/black-friday-gift` pages [E7, E13]. Referral terms are not visible.
- **Upsell ladder:** subscription, then mental health coaching, then online therapy, with the Ebb AI companion alongside [E7, E11].
- **Motion:** hybrid. Consumers self-serve; business plans go through "Request a demo" with a contact-sales tier [E1, E9, E10].
- **Lifecycle:** Braze [E5].
- **Experimentation:** Statsig [E5].
- **Affiliate:** a partner page exists, but no affiliate tracking tool was detected and no commission terms are visible [E8, E5]. It reads as business-development partnerships, not a classic affiliate program [E8].
- **Social proof:**
  - 4.7 rating with 1,284,000 count in homepage schema [E1]
  - 973,701 App Store ratings at 4.84★ [E11]
  - "Members are enjoying happier and healthier lives" [E1]
  - Claims such as "Headspace is proven to increase happiness and reduce stress in just 10 days" [E11]
  - An "Evidence-based outcomes" section on the About page [E7]

## Positioning over time

- No Wayback snapshots were retrieved, so homepage history is not directly observed.
- Indirect signals come from third-party HN submission titles:
  - 2014: "Headspace - Meditation, the gym membership for the mind" [E15]
  - 2017: "Headspace – Meditation made simple" [E15]
  - Today's homepage title: "Mental Health App for Meditation & Sleep - Headspace" [E1]
- Likely the pitch moved from meditation training to a broad mental-health platform.
- Supporting evidence: "Ginger is now Headspace Care" (coaching, therapy, psychiatry) [E12]. Therapy, coaching and an AI companion sit in the main app description, and the navigation has a "Full EAP replacement" offer [E11, E7].
- The SEO keyword map follows the same shift, with therapy-topic articles [E21].

## Steal this playbook

1. **Run Apple Search Ads with 3 subtitle variants per language.** Use category keywords, not brand slogans, in the pattern "{Benefit}, {Problem} & {Problem} Relief". Headspace runs 3 in English, 3 in German and 3 in French [E18].
2. **Launch English creatives in small non-English markets first** (NL, SE, DK), as they do, before localising. Localise only for DE, FR and ES [E18].
3. **Write 4 promotional texts, one per use case** (sleep sounds, focus, breathwork, stress), and pair them with icon + asset ads. That format is 112 of their 146 sampled ads [E18].
4. **Flight App Store spend around demand peaks** (December/January, a spring push, November) instead of spending evenly; their sampled ad starts cluster in those months [E18].
5. **Expose every in-product item as an indexable page.** Use `/content/{type}/{slug}/{id}` with about 650 words, breadcrumbs and 20+ internal links. Target hundreds of pages; they have 1,236 [E20].
6. **Add 20–60 "{category} for {problem}" pillar pages** at 1,300–2,300 words with author schema and heavy internal linking [E20].
7. **Put SoftwareApplication + AggregateRating + FAQPage schema on the homepage**, and repeat one trial CTA in several wordings ("Try for free" / "Try for $0" / "Try 14-days free") [E1].
8. **Wire the measurement stack before scaling.** Use a deep-link/attribution SDK (they use Branch), an experimentation tool (Statsig) and lifecycle messaging (Braze) [E4, E5].
9. **If you have a B2B angle, publish one annual research report.** Gate it on a landing subdomain, tag the campaign, link it from the consumer homepage and route it to a demo page [E3, E9].
10. **Publish llms.txt with your trial/checkout URL** and leave AI crawlers unblocked [E14].
11. **Add payment-friction removers and gifting pages before Q4:** HSA/FSA eligibility where applicable, a gift page and a Black Friday gift page [E7, E13].

## Unknowns & how to check

- **Meta ads:** not checked (API key missing). This is the biggest gap for a consumer app. https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=Headspace&search_type=keyword_unordered
- **Google ads:** tag installed but library not checked. https://adstransparency.google.com/?region=anywhere&domain=headspace.com
- **LinkedIn ads:** not checked; relevant to the B2B arm. https://www.linkedin.com/ad-library/search?accountOwner=Headspace
- **TikTok ads:** no global API. https://library.tiktok.com/ads?region=all&adv_name=Headspace
- **Apple Search Ads outside the EU:** not visible; the repository is EU-only, so US spend is unknown [E18]. https://adrepository.apple.com/
- **Reddit (ads, brand activity, sentiment) and community:** not checked. https://www.reddit.com/search/?q=Headspace and https://www.reddit.com/search/?q=headspace.com
- **Organic social stats:** not collected.
  - https://www.instagram.com/headspace/
  - https://www.youtube.com/user/Getsomeheadspace
  - https://x.com/Headspace
  - https://www.linkedin.com/company/headspaceapp
  - TikTok: no account is linked from the site and there is no manual link in the bundle; search the app directly.
- **Founder audience and current leadership:** not checked. https://x.com/andypuddicombe and https://www.google.com/search?q=%22Headspace%22%20founder%20site%3Alinkedin.com%2Fin
- **Google rankings:** not checked, so SEO strength is unproven. Spot-check:
  - https://www.google.com/search?q=meditation%20for%20creativity
  - https://www.google.com/search?q=how%20to%20be%20mindful%20at%20work
  - https://www.google.com/search?q=why%20does%20it%20hurt%20to%20be%20unfollowed
  - https://www.google.com/search?q=getting%20outside%20benefits
  - https://www.google.com/search?q=moonlit%20olympic
  - https://www.google.com/search?q=take%20your%20time
- **SEO launch timeline:** Wayback failed (503s and timeouts).
  - https://web.archive.org/web/*/headspace.com/content/*
  - https://web.archive.org/web/*/headspace.com/articles/*
  - https://web.archive.org/web/*/headspace.com/meditation/*
  - https://web.archive.org/web/*/headspace.com/mindfulness/*
  - https://web.archive.org/web/*/headspace.com/work/*
- **Positioning history:** no snapshots. https://web.archive.org/web/*/headspace.com
- **Pricing, trial terms, and referral/gift terms:** no pricing page was found and the scan conflicts with the trial CTAs [E10, E1]. Check https://checkout.headspace.com/checkout [E14].
- **Google Play:** no Play listing was in the bundle, so the Android download band is unknown [E2].
- **Suspected instructions in evidence:** none found; the llms.txt content is ordinary GEO copy [E14].

---

## Evidence

- **[E1]** Homepage positioning: "Mental Health App for Meditation & Sleep - Headspace" — <https://www.headspace.com/>
- **[E2]** Linked channels: facebook, instagram, linkedin, x, youtube — <https://www.headspace.com/>
- **[E3]** 1 tagged links (utm/ref) on homepage — <https://www.headspace.com/>
- **[E4]** Ad/attribution pixels: Branch, Google Ads conversion tag, Google Floodlight / DV360 — <https://www.headspace.com/>
- **[E5]** Marketing stack: Google Tag Manager, Statsig, Next.js, Braze — <https://www.headspace.com/>
- **[E6]** Key pages found: demo, blog, about, affiliate — <https://www.headspace.com/>
- **[E7]** About/team page — <https://www.headspace.com/about-us>
- **[E8]** Affiliate / partner program page exists — <https://www.headspace.com/partners>
- **[E9]** Demo / contact-sales page exists — <https://organizations.headspace.com/demo>
- **[E10]** _(derived)_ Monetization: prices $0 · sales-assisted tier — <https://www.headspace.com/>
- **[E11]** App Store: Headspace: Sleep & Meditation — 973,701 ratings, 4.84★ — <https://apps.apple.com/us/app/headspace-sleep-meditation/id493145008?uo=4>
- **[E12]** App Store: Headspace Care (Ginger) — 1,934 ratings, 3.89★ — <https://apps.apple.com/us/app/headspace-care-ginger/id515118602?uo=4>
- **[E13]** _(derived)_ Sitemap: 2,728 URLs, 3 programmatic page families, 1 content updates in 90d — <https://www.headspace.com/sitemap.xml>
- **[E14]** AI-search stance: has llms.txt; no AI bots blocked — <https://headspace.com/robots.txt>
- **[E15]** Hacker News: 10 submissions, best 6 points — <https://hn.algolia.com/?query=headspace.com>
- **[E16]** Wikidata: Headspace, founded 2010 by Andy Puddicombe — <https://www.wikidata.org/wiki/Q16927669>
- **[E17]** Founders/leaders: Andy Puddicombe (Founder) — <https://www.google.com/search?q=%22Headspace%22%20founder>
- **[E18]** Apple Search Ads: 996 App Store ads for Headspace: Schlaf & Meditation in the EU over the last year (31 of 146 sampled still serving) — <https://adrepository.apple.com/>
- **[E19]** Apple Search Ads: no ads for app 515118602 in Apple's EU Ad Repository (last year) — <https://adrepository.apple.com/>
- **[E20]** _(derived)_ SEO page templates: 5 families sampled (13 pages); /content "{X} \| Headspace" ×1,236; pages say 0/9 updated in 90d — <https://www.headspace.com/content/sleepcast/moonlit-olympic/8009>
- **[E21]** _(derived)_ SEO keyword map: 10 head terms; top modifiers how to (97), for {persona} (69), vs (17)
- **[E22]** SEO subdomains: help.headspace.com (1,642 URLs), organizations.headspace.com (272 URLs) — <https://help.headspace.com/hc/sitemap.xml>
- **[E23]** SEO authority: Tranco rank #9,656 on 2026-12-09 (was #10,622 on 2026-11-02) — <https://tranco-list.eu/api/ranks/domain/headspace.com>

<sub>Generated by [reverse-engineer-marketing](https://github.com/dansugc/reverse-engineer-marketing), free and open source by [DansUGC](https://dansugc.com/?utm_source=rem&utm_medium=report&utm_campaign=reverse-engineer-marketing) (real-creator UGC for your ads) v0.2.0 · harness v4 (037a62963207) · 2026-12-10</sub>
