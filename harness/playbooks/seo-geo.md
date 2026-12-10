# Playbook: SEO and AI search (GEO)

Evidence to read (source `seo`): `Sitemap`, `SEO page templates`, `SEO keyword map`, `SEO rankings`, `SEO timeline`, `SEO subdomains`, `SEO authority`, `Top Google results for site:`, `AI-search stance`. Cite the id on every number.

## What the SEO section must say

1. **The template.** Lead with the biggest programmatic family from `SEO page templates`: its path pattern (`/apps/{slug}/integrations/{slug}`), title pattern (`{X} vs {Y}: Which is better? | G2`), URL count, average words, schema types, internal links per page, and whether it's indexable. One line per family, at most three families. If no family is programmatic, say the SEO surface is a blog/content library and give its size.
2. **When it launched and how it grew.** `SEO timeline` firstSeen + points (Wayback). "First archived" is when Wayback first saw it, not a launch date: say "live since at least". If the scan was capped, the counts are a floor. Missing timeline = unknown, don't guess.
3. **What it ranks for.** From `SEO rankings`: head term → position (or "not in top N") → ranking URL. Ranking for the head terms beats URL count: 40,000 pages that rank for nothing checked is a weak engine; 200 pages that hold #1–3 is a strong one. Without ranking evidence, list the head terms from `SEO keyword map` as "targets, not verified" and point to the Unknowns' Google links.
4. **The competitors.** `SEO rankings` competitors = the domains Google actually puts next to them. Name the top 3 and how many head terms each shows up on. Reddit/YouTube/Wikipedia are platforms, not competitors (but note if Reddit outranks them).
5. **The keyword map.** Top modifiers with counts and one example each (`vs` 224, `alternatives` 40, `for {persona}` 196 → startups, agencies…). This is the demand they intercept: `vs`/`alternatives` = bottom-of-funnel competitor demand; `for {persona}`/`{city}` = long-tail scale; `calculator`/`generator`/`template` = free-tool lead magnets.
6. **Freshness, honestly.** Report both "sitemap says N updated in 90d" and "pages say X of Y sampled updated in 90d". If `freshness.lastmodReset` is true, say the sitemap lastmod is a mass reset (quote `lastmodResetReason`) and use the page dates instead. Never call a site "actively publishing" from sitemap lastmod alone.
7. **Off-domain surface.** `SEO subdomains`: help/docs/community hosts with their URL counts are part of the SEO footprint (a 38k-URL community forum is UGC SEO).
8. **Authority.** `SEO authority` Tranco rank and its 30-day direction as a popularity proxy (lower = bigger). It is not traffic; don't convert it into visits.
9. **Money pages.** `Top Google results for site:` ≈ what Google surfaces first for the domain; brand/utility pages only = SEO is supporting, not an engine.

## AI search (GEO)

llms.txt published? AI bots blocked or allowed in robots.txt? Allowing GPTBot/ClaudeBot/PerplexityBot + llms.txt = actively courting AI citations. If a GEO answer check is in the bundle, report how many category questions name the brand and which competitors get named instead.

## Copy this first

End the section with the 1–2 families to build first: path pattern, title pattern, how many pages they have (your target count), the modifier they use, and 2–3 sampled URLs from the evidence as the pages to study. Prefer families that rank (or, without ranking data, the biggest indexable programmatic family). Add the AI-crawler settings.
