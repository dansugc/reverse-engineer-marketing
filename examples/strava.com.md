# How Strava gets customers

**One-line verdict:** A free, self-serve mobile app whose installs are captured through scaled Apple Search Ads and sign-up CTAs, sitting on a legacy asset of indexable user-generated club pages. Most other channels (Meta, Google, TikTok, Reddit, organic social) were not checked in this run, so this is a partial picture.

## TL;DR

- **App Store search is the one confirmed paid engine.** Apple's EU repository shows 2,722 App Store ads over the last year, with 50 of 122 sampled still serving [E16]. Likely this works because it intercepts people already searching for a tracker, and the listing carries 383,188 ratings at 4.81★ [E9, E16].
- **One message won, and it is the social one.** "Track & share with friends" appears on 91 of 122 sampled ads, with local-language variants in Dutch, Spanish and Swedish [E16]. The homepage H1 is "Community-Powered Motivation" and an H2 reads "Join for the tracking, stay for the community." [E1]. Probably the pitch is the network, not the tracker.
- **The product is the top of the funnel.** The app is free on the App Store and has 100M+ downloads on Google Play [E9, E10]. Homepage CTAs are "Sign Up", "Get the App" and "Join us for free." [E1]. The subscription is sold afterwards: release notes end with "Available to subscribers." [E9].
- **User-generated club pages are a large, old SEO surface.** 49,999 of the 50,000 sitemap URLs are `/clubs/{slug}` pages titled "{X} | Strava" [E14, E17]. None were updated in the last 90 days and sampled lastmods are from 2016 [E14, E17]. Rankings were not checked, so its current pull is unproven [E18].
- **Four more ad pixels are installed but unconfirmed.** Meta, Google Ads, TikTok, Reddit and Floodlight/DV360 tags all fire from one GTM container [E4]. That shows intent or past use, not current spend; the ad libraries were not checked [E4].

## Channel scorecard

| Channel | Status | Strength | What we saw | Evidence |
|---|---|---|---|---|
| Apple Search Ads | active | 3 | 2,722 App Store ads in the EU in the last year; 50 of 122 sampled still serving; 118 of 122 in search results | [E16] |
| App Store / Play | active | 3 | iOS: 383,188 ratings, 4.81★, live since 2011, updated 2026-12-09. Google Play: 100M+ downloads | [E9, E10] |
| SEO | active | 3 | 50,000 sitemap URLs, 49,999 of them `/clubs/{slug}`; 6,141 more on subdomains; 0 updates in 90 days; rankings not checked | [E14, E17, E18, E19, E20] |
| Launches (Hacker News) | active | 2 | 52 submissions, best 258 points (2014 heatmap); none are Show HN | [E11] |
| Paid Meta | likely | 1 | Meta Pixel in GTM; ad library not checked | [E4] |
| Paid Google | likely | 1 | Google Ads tag AW-982294032 plus Floodlight/DV360 in GTM; transparency centre not checked | [E4] |
| Paid TikTok | likely | 1 | TikTok Pixel in GTM; no ad library confirmation | [E4] |
| Paid Reddit / Reddit marketing | likely | 1 | Reddit Pixel in GTM; Reddit itself not checked | [E4] |
| AI search (GEO) | none | 0 | No llms.txt; GPTBot, ClaudeBot and Google-Extended blocked | [E15] |
| Founder-led | unknown | 0 | Founders named via Wikidata; audience and posting not checked | [E12, E13] |
| Affiliate | none | 0 | No affiliate program or tracking tool found client-side | [E5] |
| Sales-led | none | 0 | Consumer funnel is self-serve; a separate business.strava.com exists (85 URLs) | [E8, E3, E19] |
| Lifecycle | unknown | 0 | No email tool visible client-side (most run server-side) | [E5] |

## The engine

**Entry offer:** a free app. It is "Free" on the App Store, and the homepage says "Join us for free." [E9, E1].

**Main CTA:** account creation, not a demo or a pricing page. The homepage repeats "Sign Up", "Sign Up With Google", "Sign Up With Apple", "Sign Up With Email" and "Get the App" [E1].

**The loop the evidence supports:**

1. **Demand capture.** Apple Search Ads put the listing in front of App Store searchers across at least 10 EU markets [E16].
2. **Landing page.** The App Store listing is the landing page for those ads, with "App Store Award Winner -Apple Watch App of the Year" and 383,188 ratings as proof [E9, E16].
3. **Activation.** Users join free and record activities; the description leads with "Record everything – runs, rides, hikes, yoga and over 50+ other sport types" [E9].
4. **Network content.** Users create clubs, and each club becomes an indexable public page on strava.com [E14, E17]. Likely these pages pull in club members and searchers of club names, but this is unverified because rankings were not checked [E18].
5. **Monetization.** A subscription upsell sits on top: "Here's how a Strava subscription takes your experience to the next level." [E1].
6. **Retention messaging.** Likely product shipping doubles as marketing: the app is on version 493.0.0, was updated the day before this report, and App Store ad promo text announces new features [E9, E16].

Whether Meta, Google, TikTok or Reddit ads feed the same loop is unknown; only the pixels are visible [E4].

## Paid

### Apple Search Ads (confirmed)

- **Volume:** 2,722 ads in the EU repository for the window 2025-12-05 to 2026-12-05 [E16]. In the sample of 122, 50 are still serving (41%) [E16]. Counts outside the EU are unknown [E16].
- **Launch pattern:** sampled ads started in bursts: 22 in 2025-12, 50 in 2026-06, 38 in 2026-11 and 12 so far in 2026-12 [E16]. Probably these are campaign refreshes rather than continuous testing.
- **Longest runners:** the earliest first impression in the sample is 2025-12-02 [E16]. The bundle does not say which individual ads are still live, so no specific 60+ day winner can be named [E16].
- **Placement:** 118 of 122 sampled ads run in search results and 4 in the Search tab [E16]. This is intent capture, not browse inventory.
- **Formats:** 90 "Icon + Asset Ad" and 32 "Icon Ad"; 48 of 122 include video [E16].
- **Messages (subtitles), quoted from the sample [E16]:**
  - "Track & share with friends" (91)
  - "Erleben. Aufzeichnen. Teilen." (12)
  - "Houd bij en deel met vrienden" (6)
  - "Registra y comparte con amigos" (5)
  - "Suivez vos activités sportives" (5)
  - "Registrera och dela med vänner" (3)
- **Reading the messages:** one line dominates and most local versions carry the same track-and-share idea [E16]. Likely message testing is settled.
- **Promo text is product news, not discounts** [E16]:
  - "New! Subscribers with Suunto watches can receive real-time notifications when entering a Strava segment…" (32)
  - "We heard you loud and clear! You can now set default gear (like walking shoes) by sport…" (17)
- **Markets in the sample:** NL 17, FI 17, GR 16, AT 16, DK 15, SE 14, IE 12, ES 5, DE 5, FR 5 [E16].
- **Language:** 91 of 122 ads are en-GB [E16]. Probably smaller markets get the English creative, while German, Spanish, French, Dutch and Swedish get localized subtitles [E16].
- **Targeting:** broad. No sampled ad uses age, gender or location targeting; 5 of 122 use customer-type targeting [E16].
- **Target user:** likely anyone searching the App Store for run, ride or walk tracking; the EU listing name itself is localized ("Strava: spring, cykla, vandra") [E16].

### Meta, Google, TikTok, Reddit, programmatic (pixels only)

- Meta Pixel, Google Ads tag (AW-982294032), TikTok Pixel, Reddit Pixel and Google Floodlight/DV360 are all in GTM-TP845S [E4].
- No ad library was checked for any of them, so creatives, hooks, volumes and landing pages are unknown [E4].
- Floodlight/DV360 suggests programmatic display or video has probably been bought at some point [E4].
- No AppsFlyer, Adjust or Branch tag was seen on the website [E5]. That says nothing about SDKs inside the app.
- The only tagged homepage links are internal referrals to `/bulk-subscriptions` (source "subsfooter") and business.strava.com (source "footer") [E3]. No paid UTM naming is visible.

### LinkedIn

Not checked [E4].

## Organic social

- The site links X (@strava), Instagram (@strava), LinkedIn (strava-inc.), Facebook and GitHub [E2].
- The about-page footer also lists "Youtube" [E7]. No YouTube or TikTok handle was captured, so those accounts are unknown rather than absent [E2, E7].
- Cadence, reach, formats and top hooks were not collected for any platform. Whether organic winners are reused as ads is unknown.

## SEO & AI search

**The template.**
- One programmatic family: `/clubs/{slug}`, 49,999 URLs [E14, E17].
- Title pattern "{X} | Strava", H1 "{X}", where X is the user-given club name [E17].
- Pages are thin: 119 words on average, `Organization` schema, 26 internal links, 7 external links and 28 hreflang alternates per page [E17].
- All 3 sampled pages are indexable, with no noindex and no canonical pointing elsewhere [E17].
- The sitemap holds exactly 50,000 URLs [E14]. That is probably a cap, so treat the club count as a floor.

**Launch and growth.**
- The Wayback timeline for `/clubs` timed out, so its launch date is unknown.
- The sitemap files sit under a path dated 2018-05-10, and sampled lastmods are October 2016 [E14, E17]. Likely the sitemap has not been regenerated in years.

**Rankings.**
- Not checked [E18].
- The only head terms extracted are club names: "單車甜心 cycle sweety asia" and "rss murfreesboro poolees" [E18].
- Likely this family captures long-tail searches for club and group names, not category terms like "running app". That is a target, not a verified result.
- The scorecard rates SEO 3 on indexed size [E14]. Read that as surface area, not proven ranking strength.

**Competitors.** Unknown; no SERP data.

**Keyword map.**
- No comparison, alternatives, integrations, templates, tools or location pages appear in the sitemap [E14].
- The only modifier found is `{year}` (2 URLs, e.g. `/clubs/2020`, `/clubs/2026`), which are probably club slugs, not a real pattern [E18].

**Freshness.**
- The sitemap shows 0 URLs updated in the last 90 days out of 46,731 with a lastmod [E17].
- None of the sampled pages carries its own date, so page-level freshness is 0 of 0 [E17].
- It is not a mass reset: only 1% of URLs share the same day [E17].
- This is a legacy asset, not a publishing program [E14, E17].

**Off-domain surface.** Subdomain sitemaps add 6,141 URLs [E19]:

| Host | URLs |
|---|---|
| support.strava.com | 5,730 |
| stories.strava.com | 163 |
| press.strava.com | 103 |
| business.strava.com | 85 |
| partners.strava.com | 60 |

The help centre is the biggest content library Strava writes itself [E19].

**Authority.** Tranco rank is #2,029 on 2026-12-09, against #1,996 on 2026-11-02, within a 38-day range of #1,959 to #2,073 [E20]. That is flat. It is a popularity proxy, not traffic.

**Money pages.** Not collected. The homepage title targets the category: "Strava | Running, Cycling & Hiking App - Train, Track & Share" [E1].

**AI search.**
- No llms.txt [E15].
- robots.txt blocks GPTBot, ClaudeBot and Google-Extended; OAI-SearchBot, ChatGPT-User, PerplexityBot and others are unspecified [E15].
- robots.txt has 44 disallow rules [E15].
- Likely this is a data-protection stance against model training, not a play for AI citations [E15].

**Copy this first.**
- Build a public, indexable page for every user-created group or object: path `/clubs/{id}`, title "{Name} | Brand", H1 "{Name}" [E17].
- Strava has 49,999+ of these with about 26 internal links each and hreflang across 28 locales [E17].
- Study https://www.strava.com/clubs/234144, https://www.strava.com/clubs/229541 and https://www.strava.com/clubs/229999 [E17].
- Verify the family ranks before investing; that evidence is missing here [E18].
- Strava blocks AI training crawlers; decide your own stance on purpose [E15].

## Founders & people

- **Michael Horvath, Founder.** High confidence per the bundle; the source is Wikidata only [E12, E13].
- **Mark Gainey, Founder.** High confidence per the bundle; the source is Wikidata only [E12, E13].
- Wikidata gives the company's inception as 2009 and lists no CEO [E12].
- The about page exposed no people or LinkedIn profiles [E7].
- Audience size, posting cadence and topics were not checked, so founder-led distribution is unknown.

## Reddit

- A Reddit Pixel is installed, which means Reddit ads have been tested or run at some point [E4].
- Reddit itself was not checked [E4]. Brand or founder replies, an owned subreddit, recommendation threads, Google-ranking threads and sentiment are all unknown.

## Community & launches

**Hacker News.** 52 submissions and no Show HN posts [E11]. Attention comes from data products and news, not launches:

- "Global heatmap of cycling and running routes": 258 points, 139 comments, 2014-05-02 [E11].
- "The World's Athletic Activity Mapped": 77 points, 2017-11-24 [E11].
- "Addressing the recent attention focused on Strava and our global heatmap": 52 points, 66 comments, 2018-01-31 [E11].
- Engineering posts ("Mesos at Strava", "How Strava Merges Code (Butler Merge Queue)") got 5 points each [E11].

Likely the lesson is that visualizations of aggregate user data earn tech-audience attention that engineering blog posts do not [E11]. The heatmap also drew critical attention that the company answered publicly in 2018 [E11]. The top sampled items are all from 2014–2018; nothing recent appears in the sample [E11].

**Owned community.**
- The product is the community: clubs are public pages in the tens of thousands [E14, E17].
- No Discord, Slack or forum link was captured [E2].
- A partners subdomain (60 URLs) and a GitHub org exist [E19, E2]. Probably they serve a developer and partner ecosystem, but their content was not read.

**Product Hunt and ambassador programs.** Not checked.

## Funnel & monetization

- **Entry:** free account and free app [E1, E9]. The automated check flagged no free plan and no pricing page, but the copy "Join us for free." and the App Store price "Free" indicate a free tier [E8, E1, E9].
- **Pricing:** no public prices were found, so the subscription price and any trial length are unknown [E8]. A "Try" CTA exists on the homepage; what it tries is not visible [E1].
- **Upsell:** a subscription pitched from the homepage, with new features gated to it [E1, E9]. The HYROX and guided-series release notes end with "Available to subscribers." [E9].
- **Subscription variants:** the footer lists Family Plan, Bulk Subscriptions, Student Discount, "Teacher, Military & Medical Discount (US Only)" and "Send a Gift" [E7]. Likely these are segmented price points to widen conversion without discounting the main plan.
- **Motion:** self-serve for consumers, with no contact-sales signal on the main site [E8]. business.strava.com (85 URLs) and `/bulk-subscriptions` point to a separate B2B line whose motion was not examined [E3, E19].
- **Sign-up friction:** Google, Apple and email sign-up are offered directly on the homepage [E1].
- **Social proof:** none detected on the homepage [E1]. On the App Store it is the award line and 383,188 ratings at 4.81★ [E9]. The meta description claims "millions of runners, cyclists, hikers, walkers" [E1].
- **Lifecycle:** no email or CRM tool is visible client-side, so it is unknown [E5].
- **Affiliate or referral:** none found [E5].
- **Experimentation tools:** none seen client-side; only GTM and Next.js were detected [E5].

## Positioning over time

- No Wayback snapshots were retrieved, so the homepage history is unknown.
- Current positioning is community first: "Community-Powered Motivation" and "Join for the tracking, stay for the community." [E1].
- The app name is "Strava: Run, Bike, Walk" [E9]. The description puts strength training second, right after "Record everything", and the latest release adds Hybrid Racing/HYROX and "Strength for Runners" [E9].
- Probably Strava is widening from run and ride into gym and hybrid training. This is inferred from the current listing only, not from a dated change [E9].
- "Powered by AI, Athlete Intelligence" is now part of the listing pitch [E9].

## Steal this playbook

1. **Make the entry free and the CTA account creation.** Put Google, Apple and email sign-up on the homepage, with no pricing gate in front [E1].
2. **Run App Store search ads before anything else if you are an app.** Stay in search results (118 of 122 for Strava) and keep targeting broad (117 of 122 had no audience targeting) [E16].
3. **Test 5–6 subtitles, then consolidate on the winner.** Strava's sample shows six, with one on 75% of ads. Lead with the social benefit: "Track & share with friends" [E16].
4. **Localize the subtitle for your biggest languages only.** Strava does German, Dutch, Spanish, French and Swedish, and runs English creative elsewhere (91 of 122) [E16].
5. **Use an asset format and video.** Favour "Icon + Asset" (74% of Strava's sample) and add video to roughly 4 in 10 ads [E16].
6. **Use promo text for shipped features and "we heard you" updates, not discounts.** Example: "We heard you loud and clear! You can now set default gear…" [E16].
7. **Ship visibly and gate new features to the paid tier.** Close release notes with a line like "Available to subscribers." [E9].
8. **Turn every user-created group into an indexable page.** Use `/clubs/{id}`, title "{Name} | Brand", about 26 internal links and hreflang; Strava has 49,999+ [E17]. Check after 30 days that they rank.
9. **Add segmented subscription offers.** Family, student, teacher/military/medical, gift and bulk each get their own footer link [E7].
10. **Publish one data visualization built from aggregate user data.** Strava's heatmap got 258 HN points against 5 for engineering posts [E11]. Review privacy first, since the heatmap also drew critical attention in 2018 [E11].

## Unknowns & how to check

- **Meta ads:** only the pixel was seen; the library was not checked. https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=Strava&search_type=keyword_unordered
- **Google ads:** conversion tag and Floodlight only. https://adstransparency.google.com/?region=anywhere&domain=strava.com
- **TikTok ads:** pixel only; there is no global ad library API. https://library.tiktok.com/ads?region=all&adv_name=Strava
- **Reddit ads:** pixel only; Reddit's ad library was shut down. https://www.reddit.com/search/?q=Strava
- **Reddit marketing and community:** not checked. https://www.reddit.com/search/?q=strava.com
- **LinkedIn ads:** not checked. https://www.linkedin.com/ad-library/search?accountOwner=Strava
- **Apple Search Ads outside the EU:** the repository is EU-only, so US and other markets are unknown [E16]. https://adrepository.apple.com/
- **Instagram:** account found, no stats. https://www.instagram.com/strava/
- **X:** account found, no stats. https://x.com/strava
- **LinkedIn page:** account found, no stats. https://www.linkedin.com/company/strava-inc.
- **TikTok and YouTube organic:** no handle captured from the site, though the footer lists "Youtube" [E7]. Check the footer links on https://www.strava.com/about
- **Founder audiences:** names come from Wikidata only; audience and posting were not checked. https://www.google.com/search?q=%22Strava%22%20founder%20site%3Alinkedin.com%2Fin
- **SEO rankings for club pages:** not checked. https://www.google.com/search?q=%E5%96%AE%E8%BB%8A%E7%94%9C%E5%BF%83%20cycle%20sweety%20asia and https://www.google.com/search?q=rss%20murfreesboro%20poolees
- **`/clubs` launch and growth timeline:** the Wayback lookup timed out. https://web.archive.org/web/*/strava.com/clubs/*
- **True club page count and other page families:** the sitemap is probably capped at 50,000 and dated 2018 [E14]. Check https://sitemap.strava.com/sitemap.xml
- **Positioning history:** no Wayback snapshots. https://web.archive.org/web/*/strava.com
- **Subscription price and trial:** no pricing page found [E8]. Check the "Subscription" link on https://www.strava.com/
- **Lifecycle email, in-app SDKs and experimentation:** not visible client-side [E5]. Sign up and inspect the emails received.
- **B2B motion:** business.strava.com and partners.strava.com content was not read [E19]. https://business.strava.com/

---

## Evidence

- **[E1]** Homepage positioning: "Community-Powered Motivation" — <https://www.strava.com/>
- **[E2]** Linked channels: x, instagram, linkedin, facebook, github — <https://www.strava.com/>
- **[E3]** 2 tagged links (utm/ref) on homepage — <https://www.strava.com/>
- **[E4]** Ad/attribution pixels: Meta Pixel, Google Ads conversion tag, TikTok Pixel, Reddit Pixel, Google Floodlight / DV360 — <https://www.strava.com/>
- **[E5]** Marketing stack: Google Tag Manager, Next.js — <https://www.strava.com/>
- **[E6]** Key pages found: changelog, about, careers — <https://www.strava.com/>
- **[E7]** About/team page — <https://www.strava.com/about>
- **[E8]** _(derived)_ Monetization: no public pricing found — <https://www.strava.com/>
- **[E9]** App Store: Strava: Run, Bike, Walk — 383,188 ratings, 4.81★ — <https://apps.apple.com/us/app/strava-run-bike-walk/id426826309?uo=4>
- **[E10]** Google Play: Strava: Run, Bike, Walk — 100M+ downloads — <https://play.google.com/store/apps/details?id=com.strava&hl=en_US>
- **[E11]** Hacker News: 52 submissions, best 258 points — <https://hn.algolia.com/?query=strava.com>
- **[E12]** Wikidata: Strava, founded 2009 by Michael Horvath, Mark Gainey — <https://www.wikidata.org/wiki/Q13884156>
- **[E13]** Founders/leaders: Michael Horvath (Founder); Mark Gainey (Founder) — <https://www.google.com/search?q=%22Strava%22%20founder>
- **[E14]** _(derived)_ Sitemap: 50,000 URLs, 1 programmatic page families, 0 content updates in 90d — <https://sitemap.strava.com/sitemap.xml>
- **[E15]** AI-search stance: no llms.txt; GPTBot, ClaudeBot, Google-Extended — <https://strava.com/robots.txt>
- **[E16]** Apple Search Ads: 2,722 App Store ads for Strava: spring, cykla, vandra in the EU over the last year (50 of 122 sampled still serving) — <https://adrepository.apple.com/>
- **[E17]** _(derived)_ SEO page templates: 1 family sampled (3 pages); /clubs "{X} \| Strava" ×49,999; no page dates — <https://www.strava.com/clubs/234144>
- **[E18]** _(derived)_ SEO keyword map: 2 head terms; top modifiers {year} (2)
- **[E19]** SEO subdomains: support.strava.com (5,730 URLs), stories.strava.com (163 URLs), press.strava.com (103 URLs), business.strava.com (85 URLs), partners.strava.com (60 URLs) — <https://support.strava.com/sitemap.xml>
- **[E20]** SEO authority: Tranco rank #2,029 on 2026-12-09 (was #1,996 on 2026-11-02) — <https://tranco-list.eu/api/ranks/domain/strava.com>

<sub>Generated by [reverse-engineer-marketing](https://github.com/dansugc/reverse-engineer-marketing), free and open source by [DansUGC](https://dansugc.com/?utm_source=rem&utm_medium=report&utm_campaign=reverse-engineer-marketing) (real-creator UGC for your ads) v0.2.0 · harness v4 (037a62963207) · 2026-12-10</sub>
