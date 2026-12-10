# How Duolingo gets customers

**One-line verdict:** A free app with a very large App Store footprint is the only engine this bundle can prove; the web is a thin routing layer into it, and most paid, social and community sources were not collected [E7, E1, E3].

## TL;DR
- **The App Store listing is the proven asset.** "Duolingo: Learn Languages" has 5,678,006 ratings at 4.72★, was first released 2012-11-13 and was updated 2026-12-09, the day before this report [E7]. At the playbook's rough proxy of 50–200 installs per rating, that suggests hundreds of millions of installs, which matches the listing's "loved by hundreds of millions worldwide" [E7].
- **Free is the entry offer.** The homepage meta description says "It's 100% free, fun and science-based", the app is priced Free, and no pricing page was found [E1, E7, E6]. Probably this removes any purchase decision before install, with monetisation inside the app, where we could not see it [E6].
- **New subjects are bolted onto the existing app.** The listing opens "Learn a new language, chess & more", the German listing is named "Duolingo: Sprachen und Schach", and the most-used Apple ad subtitle is "Englisch, Schach, Mathe, Musik" [E7, E9]. Likely the aim is to reuse one install base and one ranking for several subjects.
- **The paid plumbing is in place, but live spend is unconfirmed.** One GTM container holds Google Ads conversion tags (three AW- IDs), Floodlight/DV360, the LinkedIn Insight Tag, the Reddit Pixel and Adjust [E3]. The only ad library actually checked (Apple, EU) shows 16 ads in the last year and none of the 16 sampled still serving [E9].
- **SEO is a small on-domain footprint plus a big blog.** The main sitemap has 103 URLs, with 40 `/course` pages and 24 chess-term pages, and blog.duolingo.com has 3,159 URLs [E11, E18]. Rankings were not checked, and the sampled pages returned 0 words to the crawler [E16].

## Channel scorecard

| Channel | Status | Strength | What we saw | Evidence |
|---|---|---|---|---|
| App Store | active | 3 | Main app: 5,678,006 ratings, 4.72★, v7.151.1, updated 2026-12-09. Duolingo ABC: 3,894 ratings, 4.25★, last updated 2023-08-02 | [E7, E8] |
| SEO | active | 1 | 103 sitemap URLs plus 3,229 on subdomains; one programmatic family (`/course`, 40 pages); 0 updates in 90 days; rankings not checked | [E11, E16, E17, E18, E19] |
| Paid Apple Search Ads | dormant | 1 | 16 EU ads in the last year (DE 14, FR 2), all in search results, 0 of 16 sampled live | [E9, E10] |
| Paid Google | likely | 1 | Three Google Ads conversion tags plus Floodlight/DV360 in GTM; ad library not checked | [E3] |
| Paid LinkedIn | likely | 1 | Insight Tag installed; ad library not checked | [E3] |
| Paid Reddit | likely | 1 | Reddit Pixel installed; no public ad library | [E3] |
| Reddit marketing | likely | 1 | Rated on the pixel only; Reddit itself was not checked | [E3] |
| Paid Meta | unknown | 0 | Notable gap: ad library not queried, and no Meta pixel was among the tags detected in the scanned container | [E3] |
| Paid TikTok | unknown | 0 | No global ad library API; no TikTok pixel among the detected tags | [E3] |
| Organic social (TikTok, Instagram, YouTube, X, LinkedIn) | unknown | 0 | Scorecard records no linked accounts; an X handle "duolingo" was discovered but not analysed | [E2] |
| Founder-led | unknown | 0 | Two founders named via Wikidata; audience and posting not checked | [E13, E14] |
| GEO | none | 0 | No llms.txt; no AI bots named in robots.txt | [E12] |
| Lifecycle | unknown | 0 | Only Google Tag Manager visible client-side | [E4] |
| Affiliate | none | 0 | No affiliate program found | [E4] |
| Sales-led | none | 0 | Self-serve only; no contact-sales or pricing page found | [E6, E4] |
| Launches | none | 0 | No footprint recorded, but the Hacker News lookup timed out, so this is a failed check | (sourcesFailed) |

## The engine
- **Entry offer:** a free app. The homepage promises "100% free, fun and science-based" and the App Store price is Free [E1, E7].
- **Main CTA:** not captured. The homepage scrape returned no H1, no CTAs and 127 words [E1]. The meta description routes people to "Practice online on duolingo.com or on the apps!" [E1].
- **Landing pages:** on the web, 40 `/course/{slug}/en/{slug}` pages such as `/course/ar/en/learn-arabic` [E11, E16]. For Apple ads, the App Store listing is the landing page, since all 16 ran in App Store search results [E9].
- **Measurement:** Adjust (app attribution) sits beside the Google Ads and Floodlight tags [E3]. Likely web visits are being attributed through to app installs, which fits paid install campaigns, though no library confirms them [E3].
- **Retention:** not visible. No email or CRM tool shows client-side, and in-app mechanics were not in the bundle [E4].
- **Loop:** Probably free positioning and course pages feed App Store installs, the rating base lifts store conversion, and new subjects (chess, math, music) are sold to the same audience [E1, E7, E11]. This is an inference from few sources. The organic social and Meta/TikTok parts of any loop are unseen.

## Paid

**Apple Search Ads (the only platform with library data)**
- Volume: 16 ads in the EU between 2025-12-05 and 2026-12-05, with 0 of 16 sampled still serving [E9].
- Timing: three bursts, with 5 ads started in 2026-03, 6 in 2026-06 and 5 in 2026-07; first impression in the sample was 2026-03-17 [E9].
- Markets: Germany 14, France 2 [E9].
- Placement and format: all 16 in App Store search results; 13 "Icon + Asset Ad", 3 "Icon Ad", none with video [E9].
- Messages: "Englisch, Schach, Mathe, Musik" (11 ads), "Lerne Englisch, Spanisch u. a." (3), "Apprends l'anglais et plus" (2) [E9].
- Targeting: none of the 16 used age, gender, location or customer-type targeting [E9].
- Winners: none can be named. Nothing is live, and ad durations are not in the evidence [E9].
- Reading: Likely a small, Germany-led test of multi-subject versus language-only messaging, not a scaled channel [E9]. The repository covers the EU only, so spend elsewhere is unknown [E9].
- Duolingo ABC has no ads in the repository [E10].

**Google (Search, Display, YouTube, DV360)**
- Three conversion tags (AW-728842606, AW-387532680, AW-397119219) and Floodlight/DV360 are installed via GTM-TX6Z97C [E3].
- Probably the three IDs mean multiple ad accounts (regions, products or agencies), and Floodlight suggests programmatic or YouTube buying [E3].
- A tag proves intent or past use, not current spend. No creatives, hooks or landing pages were collected [E3].

**LinkedIn and Reddit**
- Insight Tag and Reddit Pixel are installed [E3]. No ads were observed on either.

**Meta and TikTok**
- Unknown. The Meta ad library was not queried, and neither a Meta nor a TikTok pixel was among the detected tags [E3]. That is not proof of absence; tags can load outside the scanned container.

No UTM naming, ad copy (beyond the Apple subtitles) or longest-running ads are available.

## Organic social
- No platform was analysed, so cadence, reach and hooks are all unknown.
- An X handle "duolingo" was discovered [E2].
- The app's release notes push social: "follow us on Facebook, Twitter, and Instagram @duolingo" [E7].
- The release notes carry a mascot voice: "Our mascot owl, Duo, is trading in his usual diet of mice for bugs this week" [E7]. Likely the mascot is a deliberate brand device across channels, but that cannot be confirmed here.
- Whether organic winners are reused as ads is unknown.

## SEO & AI search

**Templates**
- `/course/{slug}/en/{slug}`: 40 URLs, programmatic, indexable, e.g. `/course/it/en/Learn-Italian` and `/course/tlh/en/Learn-Klingon` [E11, E16]. The crawler saw title "Duolingo", no H1, 0 words, no schema and 0 internal links on all three sampled pages [E16]. Probably the pages render client-side and the fetch saw an empty shell, so their real content is unverified [E16].
- `/chess/terms/{slug}`: 24 URLs, title pattern "{X} in Chess?", e.g. "What Is a Knight Fork in Chess?" [E16]. The sitemap counts 25 glossary-pattern URLs, and "what is" is the top modifier with 9 URLs [E11, E17]. Likely this is a new glossary cluster built to support the chess course [E7, E16].
- Root pages: 29, including `/chess`, `/math` and `/courses` [E11].

**Timeline:** unknown; the Wayback timelines for `/course` and `/chess` timed out.

**Rankings and competitors:** not checked. The head terms "learn english", "learn italian" and "learn klingon" are targets, not verified [E17].

**Freshness:** the sitemap shows 0 URLs updated in 90 days, but no URLs carry a lastmod and no sampled page had a date [E11, E16]. Freshness is therefore unmeasurable, not zero. No lastmod reset was flagged [E16].

**Off-domain footprint**
- blog.duolingo.com: 3,159 URLs, by far the largest content asset; its cadence was not measured [E18].
- ar.duolingo.com (28 URLs) and bn.duolingo.com (27): locale subdomains [E18].
- englishtest.duolingo.com (9) and schools.duolingo.com (2): Probably separate test-taker and teacher funnels [E18].
- The homepage carries 34 hreflang entries, pointing to heavy localisation [E16].

**Authority:** Tranco rank #449 on 2026-12-09, up from #469 on 2026-11-02 (popularity proxy, not traffic) [E19].

**Money pages:** no "Top Google results for site:" data is in the bundle.

**AI search:** no llms.txt, and no AI bot is named in robots.txt, which has 25 disallow rules [E12]. AI crawlers are neither blocked nor courted.

**Copy this first**
1. A per-item landing family at `/course/{from}/{to}/learn-{language}`, one page per course; Duolingo has 40 [E11]. Study `/course/ar/en/learn-arabic`, `/course/it/en/Learn-Italian` and `/course/tlh/en/Learn-Klingon` [E11, E16]. Render it server-side with a unique title and H1, since the crawler got neither here [E16].
2. A question-titled glossary at `/{vertical}/terms/{slug}` with titles "What Is {X} in {Vertical}?"; Duolingo has 24 [E16]. Study `/chess/terms/knight-fork`, `/chess/terms/what-is-check-in-chess` and `/chess/terms/how-does-the-bishop-move-in-chess` [E16].
3. AI crawlers: leave them unblocked, as Duolingo does [E12].

## Founders & people
- **Luis von Ahn**, Founder. High confidence per the bundle, from Wikidata only [E13, E14]. X handle LuisvonAhn; follower count not collected [E14].
- **Severin Guey**, Founder. High confidence per the bundle, from Wikidata only [E13, E14]. The linked handles read "severinhacker" and "severin-hacker", which do not match the surname in the Wikidata label, so verify the name before quoting it [E13].
- No CEO is listed in Wikidata [E13].
- Audience size, posting cadence and themes were not checked, so founder-led distribution is unknown [E14].

## Reddit
- The Reddit Pixel is installed, which means Duolingo tests or has run Reddit ads [E3].
- The "likely" scorecard status rests on that pixel alone. Reddit itself was not checked.
- Brand or founder replies, an owned subreddit, comparison threads, Google-ranking threads and sentiment are all unknown.
- The sitemap lists a root `/discussion` page; whether it is an active owned forum was not checked [E11].

## Community & launches
- Hacker News: the lookup timed out, so the scorecard's "none" is a failed check, not a negative observation.
- Product Hunt, Discord and Slack: not checked.
- Owned programme hosts exist: schools.duolingo.com (2 URLs), incubator.duolingo.com (2) and contest.duolingo.com (1) [E18]. Probably these are teacher, contributor and contest programmes; their content was not fetched.
- The release notes mention "Duolingo news, contests and product releases" on social [E7].

## Funnel & monetization
- **Pricing model:** not visible. No pricing page, prices, trial or contact-sales were found on the web [E6]. Paid tiers, if any, sit in-app and were not captured [E7].
- **Entry offer:** free app; "100% free" on the web and "the fun, free app for learning 40+ languages" in the store [E1, E7].
- **Motion:** self-serve only [E6].
- **Lifecycle:** unknown. Only Google Tag Manager is visible client-side, and most email and push runs server-side [E4].
- **Affiliate/referral:** none found [E4].
- **Social proof:**
  - "the world's most popular way to learn a language" [E1]
  - "the world's most downloaded education app" and "loved by hundreds of millions worldwide" [E7]
  - 5,678,006 ratings at 4.72★ [E7]
- **Product line:** Duolingo ABC is a separate free kids' reading app with 3,894 ratings, last updated 2023-08-02 [E8]. Likely the standalone app is no longer a focus, and new subjects go into the main app instead [E7, E8].
- **Experimentation tools:** none visible client-side [E4].

## Positioning over time
- Homepage history is unusable. The first archive is 2010-10-10 and there are 193 monthly snapshots, but every sampled snapshot returned "429 Too Many Requests" [E15].
- Current web pitch: "the world's most popular way to learn a language. It's 100% free, fun and science-based." [E1]
- Current store pitch: "Learn a new language, chess & more", with Chess, Math and Music sections [E7].
- Likely the web meta description lags a move from language app to multi-subject learning app. The German app name and the dominant Apple ad subtitle both lead with multiple subjects [E1, E7, E9].

## Steal this playbook
1. **Make the front door free and say it in the first sentence.** Duolingo's is "100% free, fun and science-based", with a Free app and no pricing page between visitor and product [E1, E7, E6].
2. **Put new verticals in the app name and subtitle.** Test them per market, as with "Duolingo: Sprachen und Schach" and "Englisch, Schach, Mathe, Musik" [E9].
3. **Run Apple Search Ads as cheap message tests.** Use one market, three subtitle variants, bursts of 5–6 ads, mostly Icon + Asset, search-results placement, no audience targeting [E9]. Duolingo's split was 11/3/2 across variants [E9].
4. **Build one landing page per thing you teach or sell.** Use a fixed path like `/course/{from}/{to}/learn-{x}`; start with your top 10 and work towards 40 [E11]. Server-render them so crawlers see more than an empty shell [E16].
5. **Launch each new vertical with a 20–25 page question glossary.** Use "What Is {X} in {Vertical}?" titles under `/{vertical}/terms/` [E16, E17].
6. **Wire attribution before spending.** Put a mobile measurement SDK (Duolingo uses Adjust) and ad conversion tags in a single GTM container [E3, E4].
7. **Use release notes as a brand and distribution surface.** Write them in a mascot voice and end with a follow-us line, as Duolingo does [E7].
8. **Localise early.** Duolingo runs 34 hreflang variants, locale subdomains and localised store names and ad copy [E16, E18, E9].
9. **Keep a blog on its own host as the long-form library.** Duolingo's is 3,159 URLs [E18]. Check its cadence before copying a target.
10. **Ship app updates often.** The main app is at v7.151.1, updated the day before this report, with notes that say "this week" [E7]. Probably that means a roughly weekly release train.

## Unknowns & how to check
- **Meta ads:** library not queried. https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=ALL&q=Duolingo&search_type=keyword_unordered
- **Google ads:** tags installed but creatives not checked [E3]. https://adstransparency.google.com/?region=anywhere&domain=duolingo.com
- **LinkedIn ads:** tag only [E3]. https://www.linkedin.com/ad-library/search?accountOwner=Duolingo
- **TikTok ads:** no global API. https://library.tiktok.com/ads?region=all&adv_name=Duolingo
- **Reddit ads, marketing and community:** pixel only; threads, sentiment and any owned subreddit not checked [E3]. https://www.reddit.com/search/?q=Duolingo and https://www.reddit.com/search/?q=duolingo.com
- **Apple Search Ads outside the EU:** not visible in the repository [E9]. https://adrepository.apple.com/
- **Organic TikTok, Instagram, YouTube, X, LinkedIn:** no accounts analysed and no check link in the bundle. Start from the @duolingo handle named in the release notes and the discovered X handle [E7, E2].
- **Founder audiences and posting:** not checked [E14]. https://www.google.com/search?q=%22Duolingo%22%20founder%20site%3Alinkedin.com%2Fin
- **Google rankings:** not checked for the three head terms [E17]. https://www.google.com/search?q=learn%20english, https://www.google.com/search?q=learn%20italian, https://www.google.com/search?q=learn%20klingon
- **Page-family launch dates:** Wayback timed out. https://web.archive.org/web/*/duolingo.com/course/* and https://web.archive.org/web/*/duolingo.com/chess/*
- **Homepage positioning history:** snapshots returned 429 [E15]. https://web.archive.org/web/*/duolingo.com
- **Real page content and CTAs:** the crawler saw 0 words on sampled pages [E16]. Open the pages in a browser.
- **Blog cadence and topics:** only the URL count is known [E18]. https://blog.duolingo.com/sitemap.xml
- **Hacker News / Product Hunt:** the HN source timed out; no check link in the bundle.
- **Google Play:** no Play IDs discovered, so the download band is unknown [E2].
- **Pricing, paywall, trial and lifecycle messaging:** not visible on the web [E6, E4]. Install the app and record the onboarding, paywall and notification sequence.

---

## Evidence

- **[E1]** Homepage positioning: "Duolingo" — <https://www.duolingo.com/>
- **[E2]** Linked channels: none found — <https://www.duolingo.com/>
- **[E3]** Ad/attribution pixels: Google Ads conversion tag, LinkedIn Insight Tag, Reddit Pixel, Google Floodlight / DV360, Adjust — <https://www.duolingo.com/>
- **[E4]** Marketing stack: Google Tag Manager — <https://www.duolingo.com/>
- **[E5]** Key pages found: none — <https://www.duolingo.com/>
- **[E6]** _(derived)_ Monetization: no public pricing found — <https://www.duolingo.com/>
- **[E7]** App Store: Duolingo: Learn Languages — 5,678,006 ratings, 4.72★ — <https://apps.apple.com/us/app/duolingo-learn-languages/id570060128?uo=4>
- **[E8]** App Store: Learn to Read - Duolingo ABC — 3,894 ratings, 4.25★ — <https://apps.apple.com/us/app/learn-to-read-duolingo-abc/id1440502568?uo=4>
- **[E9]** Apple Search Ads: 16 App Store ads for Duolingo: Sprachen und Schach in the EU over the last year (0 of 16 sampled still serving) — <https://adrepository.apple.com/>
- **[E10]** Apple Search Ads: no ads for app 1440502568 in Apple's EU Ad Repository (last year) — <https://adrepository.apple.com/>
- **[E11]** _(derived)_ Sitemap: 103 URLs, 1 programmatic page families, 0 content updates in 90d — <https://www.duolingo.com/sitemap_index.xml>
- **[E12]** AI-search stance: no llms.txt; no AI bots blocked — <https://duolingo.com/robots.txt>
- **[E13]** Wikidata: Duolingo by Luis von Ahn, Severin Guey — <https://www.wikidata.org/wiki/Q2918660>
- **[E14]** Founders/leaders: Luis von Ahn (Founder); Severin Guey (Founder) — <https://www.google.com/search?q=%22Duolingo%22%20founder>
- **[E15]** Homepage history: first archived 2010-10-10, 193 monthly snapshots — <https://web.archive.org/web/*/duolingo.com>
- **[E16]** _(derived)_ SEO page templates: 2 families sampled (6 pages); /course "Duolingo" ×40; no page dates — <https://www.duolingo.com/course/en/en/Learn-English>
- **[E17]** _(derived)_ SEO keyword map: 3 head terms; top modifiers what is (9)
- **[E18]** SEO subdomains: blog.duolingo.com (3,159 URLs), ar.duolingo.com (28 URLs), bn.duolingo.com (27 URLs), englishtest.duolingo.com (9 URLs), schools.duolingo.com (2 URLs), incubator.duolingo.com (2 URLs), contest.duolingo.com (1 URLs), pillow.duolingo.com (1 URLs) — <https://blog.duolingo.com/sitemap.xml>
- **[E19]** SEO authority: Tranco rank #449 on 2026-12-09 (was #469 on 2026-11-02) — <https://tranco-list.eu/api/ranks/domain/duolingo.com>

<sub>Generated by [reverse-engineer-marketing](https://github.com/dansugc/reverse-engineer-marketing), free and open source by [DansUGC](https://dansugc.com/?utm_source=rem&utm_medium=report&utm_campaign=reverse-engineer-marketing) (real-creator UGC for your ads) v0.2.0 · harness v4 (037a62963207) · 2026-12-10</sub>
