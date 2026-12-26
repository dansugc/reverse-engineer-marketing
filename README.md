<div align="center">

# REM: Reverse Engineer Marketing

### Paste a link. Get the whole marketing machine behind it, with the evidence for every claim.

```bash
npx reverse-engineer-marketing <url>
```

<img src="docs/screenshot.png" alt="REM web app: the Cal AI teardown with its channel scorecard, written playbook and clickable evidence citations" width="900">

[What you get](#what-you-get) · [Quick start](#quick-start) · [Web app](#web-app-use-your-claude-code-or-codex-plan) · [What it finds](#what-it-finds) · [SEO](#seo-depth) · [MCP](#use-it-from-your-agent-mcp) · [FAQ](#faq)

</div>

---

REM is a free, open-source competitor marketing analysis tool. Give it a website, App Store or Google Play link and it collects the public evidence of how that company gets customers: ad libraries (which ads have run for months, i.e. the winners), tracking pixels, SEO page templates and rankings, organic social, founders, funnel and every homepage repositioning. Then it writes the playbook. Every fact cites the evidence it came from, and everything REM couldn't see is listed as unknown, with a link to check it yourself.

Not to be confused with the reverse-engineer-marketing *skill* in [marketingskills](https://github.com/coreyhaines31/marketingskills); REM is a standalone collector + MCP server.

> [!TIP]
> **Found their winning ads? Make your own.** REM is built by [DansUGC](https://dansugc.com/?utm_source=github&utm_medium=oss&utm_campaign=reverse-engineer-marketing&utm_content=tip): 7,500+ UGC clips filmed by real creators, ready for paid ads and organic, from $9 a clip. Copy the hooks, skip the creator hunt. **[Browse the clip library →](https://dansugc.com/broll?utm_source=github&utm_medium=oss&utm_campaign=reverse-engineer-marketing&utm_content=tip)** · [Let your agent buy clips (MCP)](https://dansugc.com/agents?utm_source=github&utm_medium=oss&utm_campaign=reverse-engineer-marketing&utm_content=tip)

## What you get

One report per company, as Markdown, a shareable single-file HTML page, and the raw evidence JSON:

- **A verdict and TL;DR**: the growth engine in one line, then the 4–6 facts behind it, each with `[E12]`-style citations.
- **A deterministic channel scorecard** (no AI): paid Meta/Google/LinkedIn/Apple, TikTok, Instagram, YouTube, X, LinkedIn, SEO, AI search, founder-led, Reddit, launches, app stores, lifecycle, affiliate, sales-led.
- **A playbook to copy**: hooks, offers, page templates and channels, grounded in what they actually run.
- **Unknowns**: what wasn't checkable and the URL to check it by hand.

See a live teardown: **[How Cal AI does marketing](https://dansugc.github.io/reverse-engineer-marketing/teardowns/calai.app/)** ([all teardowns](https://dansugc.github.io/reverse-engineer-marketing/), or the [Markdown version](examples/calai.app.md)).

## Quick start

Try it with zero setup, no keys: a recorded Cal AI teardown opens in the web app.

```bash
npx reverse-engineer-marketing demo
```

Then run it on any company:

```bash
npx reverse-engineer-marketing linear.app
```

That works with **no API keys**: website, tracking pixels (including pixels hidden inside Google Tag Manager containers), SEO/sitemaps, AI-crawler stance, Wayback positioning history, App Store/Google Play and Hacker News. Add keys to unlock the rest:

```bash
export SCRAPECREATORS_API_KEY=...   # ad libraries, social stats, founders, Reddit (~25–50 credits per run)
# or, for Reddit + Product Hunt only: export GROUNDSOCIAL_API_KEY=...   (~10–15 credits per run)
export ANTHROPIC_API_KEY=...        # the written strategy report from the CLI
npx reverse-engineer-marketing calai.app

# no API key? write it with your Claude Code or Codex subscription instead
npx reverse-engineer-marketing calai.app --engine claude-code
```

Output goes to `./rem-reports/<domain>-<date>/`: `report.md`, `report.html` (shareable, self-contained) and `evidence.json` (the raw evidence bundle). App Store and Google Play links work too: `rem https://apps.apple.com/us/app/…/id123`.

```
rem <url> [--engine claude-code|codex|anthropic-api|openai-compatible] [--geo-check]
          [--no-ai] [--json] [--only paid,social,seo] [--handle tiktok=name] [--out dir]
rem web                    # local web app (Claude Code / Codex subscription)
rem demo                   # recorded Cal AI teardown in the web app, no keys
rem diff <domain>          # what changed since the last run
rem export <run> --html    # shareable HTML for a saved run (run id, domain or evidence.json)
rem setup                  # connect REM to Claude Code / Codex (shows the plan, asks first)
rem doctor                 # which sources your keys unlock
rem mcp                    # run the MCP server
```

## Web app: use your Claude Code or Codex plan

```bash
npx reverse-engineer-marketing web
```

Opens `http://localhost:4321`. Paste a link, pick who writes the report, and watch the evidence come in and the playbook stream out. Every `E12` citation opens the raw evidence behind it.

- **Report**: the written playbook, with Copy Markdown, Download .md and **Download HTML**.
- **Posts & ads**: a review library of everything collected: Meta ads (active *and* paused, with creatives, inline video, run length, variants), Google and LinkedIn ads, TikTok, Instagram, YouTube, X and LinkedIn posts, Reddit threads. Filter by platform, sort by top / newest / longest running.
- **SEO**: page templates, freshness, keyword map, rankings, growth timeline, subdomains and AI crawlers (see [SEO depth](#seo-depth)).
- **Compare**: shows up once a company has two or more saved runs (see [Watch competitors over time](#watch-competitors-over-time)).

The rail shows the brand logo, the founders (photo, role, LinkedIn/X audience, confidence badge) and the channel scorecard.

| Report writer | How it runs | Cost |
|---|---|---|
| **Claude Code** | your installed `claude` CLI, headless, no tools | your Claude subscription |
| **Codex** | your installed `codex exec`, read-only sandbox | your ChatGPT subscription |
| Anthropic API | `ANTHROPIC_API_KEY` | per token |
| OpenAI-compatible | `REM_OPENAI_BASE_URL`, `REM_OPENAI_API_KEY`, `REM_OPENAI_MODEL` (OpenRouter, local Ollama, any `/v1/chat/completions` server) | per token at your provider, free locally |
| Evidence only | no AI | free |

Subscription engines run the CLI you're already logged into. REM strips every API key it knows about (`ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `OPENAI_API_KEY`, `REM_OPENAI_API_KEY`, `SCRAPECREATORS_API_KEY`, `GROUNDSOCIAL_API_KEY`) from their environment so your plan is used, not an API key, and runs them in a scratch folder with your MCP servers and hooks disabled. The server listens on `127.0.0.1` only and rejects other hosts and origins. Your Scrape Creators key (top-right pill) is saved to `~/.config/reverse-engineer-marketing/config.json` (mode 600).

## What it finds

| Area | What REM pulls | Needs a key? |
|---|---|---|
| **Paid: Meta** | All ads incl. paused campaigns, active count, most-shown ads, ads launched in the last 30 days, **longest-running active ads (the proven winners)** with hooks, formats, CTAs, landing pages, UTM campaign names, variant counts | Scrape Creators |
| **Paid: Google** | Ads pointing at the domain, formats, recency, and **other advertisers bidding on the brand** (affiliates/resellers) | Scrape Creators |
| **Paid: LinkedIn** | Ads by the company, ad types, headlines, CTAs | Scrape Creators |
| **Paid: Apple Search Ads** | From Apple's public Ad Repository (EU): App Store ads over the last year, how many still serve, placements, formats, the message each ad shows, markets, audience targeting, and **copycat apps advertising under the same name** | Free |
| **App Store link forensics** | In Meta ads that point at the App Store: custom product pages (`ppid`), campaign tokens (`ct`/`pt`), attribution parameters | Scrape Creators |
| **Pixels & stack** | Meta/Google/TikTok/LinkedIn/Reddit/X/Pinterest/Snap pixels with IDs, **including inside GTM containers**; attribution SDKs (AppsFlyer, Adjust, Branch); affiliate tools; email/CRM; visitor-ID tools (RB2B, Warmly, Koala, Clearbit) that reveal an outbound motion; A/B testing | Free |
| **Organic social** | TikTok, Instagram, YouTube, X, LinkedIn: followers, posts/week, median reach, top posts and hooks, spark ads, days since last post. Finds TikTok even when the site doesn't link it | Scrape Creators |
| **SEO** | Sitemap size and folders, **programmatic page templates** with their title/H1 patterns, keyword modifiers, ranking checks vs competitors, growth timeline, subdomains, freshness, top Google results ([details](#seo-depth)) | Free (+ a few credits) |
| **AI search (GEO)** | llms.txt, which AI crawlers are blocked or allowed | Free |
| **Founders** | Names from Wikidata, the site's JSON-LD and about page (free), plus LinkedIn and Google search; ranked by confidence; LinkedIn/X audience, photo, recent posts | Free names; enrichment Scrape Creators |
| **Reddit marketing** | Brand/founder posts and replies, owned subreddit activity, comparison and "what should I use" threads, organic recommendations, Reddit threads ranking on Google | Scrape Creators |
| **Brand logo** | apple-touch-icon, LinkedIn logo, App Store icon, JSON-LD, Wikidata, Instagram avatar (best first, with fallbacks) | Free |
| **Community & launches** | Reddit threads and subreddits, Hacker News launches and points, Product Hunt | HN free; rest Scrape Creators |
| **Funnel & monetization** | Positioning, CTAs, pricing model, free plan/trial, per-seat/usage, sales-led signals, affiliate program and commission, social proof | Free |
| **Apps** | App Store ratings (download proxy), release age, update cadence, Play installs | Free |
| **Positioning history** | Homepage title/H1/CTAs over time from the Wayback Machine: pivots and repositioning | Free |

## SEO depth

The SEO tab (and the `seo` evidence your agent gets over MCP) answers "how does their SEO machine actually work", not just "how many pages":

- **Page templates**: each programmatic family (`/integrations/{app}/{app}`, `/compare/{a}-vs-{b}`, `/templates/{slug}`) with its page count, title and H1 pattern, average words, schema types, internal links per page, whether it's indexable, and sampled pages with publish/update dates.
- **Freshness**: sitemap lastmod vs the dates on the pages themselves, with a warning when sitemap dates look reset on every deploy.
- **Keyword map**: the modifiers their URLs target (`integration`, `template`, `vs`, `alternative`, `how to`…) with counts and examples, plus head terms.
- **Rankings**: up to 6 head terms those templates target, checked on Google: their rank (or "not in top N") and which competitor domains rank around them. Needs a Scrape Creators key (~1 credit per query); without one, each query is listed as an unknown with a link to check by hand.
- **Growth timeline**: when each family first appeared in the Wayback Machine and how many of its URLs were archived per year, drawn as a small chart per family.
- **Subdomains**: blog, docs, help, community and learn hosts with their own sitemaps, and how many URLs each has.
- **Authority**: the domain's [Tranco](https://tranco-list.eu) rank over the last weeks (free, no key).
- **AI crawlers**: llms.txt and the robots.txt rule for each AI bot (GPTBot, ClaudeBot, PerplexityBot, Google-Extended…).
- **AI answers (optional)**: `--geo-check` (or the checkbox in the web app) asks your report engine 4 buyer questions ("What are the best calorie tracking apps?") and records whether it names the company and which competitors it names instead. One model, no web search: a proxy for AI-assistant visibility, not a measurement.

Older runs that only have the sitemap summary still render (sections, URL patterns, cadence); re-run the company for the rest.

## Share a report as one HTML file

Every CLI run writes `report.html` next to `report.md`. In the web app, click **Download HTML**; for a saved run, `rem export calai.app --html` (or a run id, or a path to `evidence.json`).

It's a single self-contained file: brand header, scorecard, the written report, `[E12]` citations that expand the evidence inline, unknowns and the full evidence appendix. Light/dark aware, prints cleanly, and has Open Graph tags so the link previews well. All collected text is escaped, links are http(s) only, only https images load, and a CSP pins the one inline script by hash. No external scripts or fonts.

## Watch competitors over time

Run REM on the same company again next week. In the web app, open the run and click **Compare with previous run** (or pick any two runs of that company in the Compare tab). From the terminal:

```bash
rem diff calai.app
```

You get the deltas: Meta ads in the library and live now, ads launched, Apple Search Ads volume, follower growth per platform, sitemap growth, channels that switched on or off, homepage repositioning, and which ads and posts are new or no longer seen.

## Teardown gallery

[dansugc.github.io/reverse-engineer-marketing](https://dansugc.github.io/reverse-engineer-marketing/) publishes REM runs as static pages. `scripts/batch-teardowns.ts` runs a list of domains with your own keys, `scripts/build-site.ts` rebuilds `site/`. See [site/README.md](site/README.md).

## Use it from your agent (MCP)

REM is an MCP server, so Claude Code, Codex, Cursor, or any MCP client can run it. With MCP you don't need an Anthropic key: your agent writes the report itself.

One command, with a plan you approve first (it backs up anything it replaces). It registers the exact version you ran, so re-run it after upgrading:

```bash
npx reverse-engineer-marketing setup        # detects Claude Code / Codex, shows the plan, asks
npx reverse-engineer-marketing setup --dry-run
```

Or by hand:

```bash
# Claude Code
claude mcp add reverse-engineer-marketing -e SCRAPECREATORS_API_KEY=... -- npx -y reverse-engineer-marketing mcp

# Codex
codex mcp add reverse-engineer-marketing --env SCRAPECREATORS_API_KEY=... -- npx -y reverse-engineer-marketing mcp
```

Any other client:

```json
{
  "mcpServers": {
    "reverse-engineer-marketing": {
      "command": "npx",
      "args": ["-y", "reverse-engineer-marketing", "mcp"],
      "env": { "SCRAPECREATORS_API_KEY": "..." }
    }
  }
}
```

Then ask:

> Reverse engineer the marketing of linear.app and give me a playbook I can copy.

| Tool | What it does |
|---|---|
| `reverse_engineer_marketing` | Collects everything for a URL. Returns a compact scorecard + evidence index + unknowns (token-cheap) and a `run_id` |
| `get_evidence` | Full data for specific evidence ids or a source (ad copy, top posts, sitemap families…) |
| `get_playbook` | The analysis method: role, evidence rules, report template, lessons, and per-channel playbooks |
| `get_content` | The actual ads, videos and posts (media URLs, run length, live/paused) to quote or show |
| `compare_runs` | What changed between two runs of the same company |
| `validate_report` | Checks the agent's report: citations resolve, sections exist, playbook grounded, no invented spend |
| `write_report` | Optional server-side report (needs `ANTHROPIC_API_KEY` in the server env) |

Guided workflows (MCP prompts your client can run in one click): `investigate_company` (full teardown → cited report → validation), `compare_competitors` (2–4 companies side by side), `what_changed` (re-run + diff), `steal_the_playbook` (a 30-day plan for your product with ad hooks, UGC briefs, landing outline, posting calendar, SEO template) and `audit_unknowns`.

Prompts to paste once REM is connected:

```text
Reverse engineer the marketing of calai.app. Lead with their longest-running ads and quote the hooks.

Compare notion.so, coda.io and clickup.com: which channel does each one win, and what's the one play I should copy from each?

What changed at linear.app since my last run? New ad angles, ads they killed, audience growth.

Steal the playbook: reverse engineer calai.app, then build a 30-day plan for my app (myapp.com) with 10 ad hooks adapted from their winners and 3 UGC video briefs.
```

Install the bundled skill to teach your agent the workflow: copy `skills/reverse-engineer-marketing/` into `~/.claude/skills/` (or your agent's skills folder).

## How it works

```
link ──► website scan ──► discovers socials, apps, people, brand
              │
              ├─► pixels + GTM containers      ├─► Meta / Google / LinkedIn ad libraries
              ├─► robots, sitemaps, llms.txt   ├─► TikTok / IG / YouTube / X / LinkedIn
              ├─► Wayback history              ├─► founders (LinkedIn + X)
              └─► App Store / Play / HN        └─► Reddit / Product Hunt
                                │
                    evidence bundle (E1…En) + unknowns
                                │
                  deterministic channel scorecard (no AI)
                                │
             Claude / your agent + the harness ──► report.md + report.html
                                │
                    validator (citations, grounding)
```

Inspired by [REA (Reverse Engineer Anything)](https://github.com/morluto/rea), but for marketing instead of binaries.

**Evidence contract.** Every item is an *observation* (seen at a URL or API) or a *derivation* (computed, e.g. posts/week). The report's interpretations must cite evidence ids and label inferences. Anything not checked is an *unknown*, never "they don't do it". A pixel means intent, not current spend, and dollar spend is never invented.

**The harness is a versioned file bundle** ([`harness/`](harness)): analyst role, guardrails, report template, a cue → lesson library, and one playbook per channel. Every report records the harness version and SHA. Change a playbook, run `npm run eval`, and compare scores. Recorded evidence bundles in `evals/fixtures/` let you iterate on the prompt without re-scraping.

## FAQ

**Is it legal?**
REM reads public information only: public web pages, robots.txt and sitemaps, public ad transparency libraries (Meta, Google, LinkedIn, Apple's EU repository) and public social profiles. It never logs in as anyone, never touches private data, and never runs anything on the target. That's the same information anyone can see in a browser. What you do with it is on you: study the strategy, don't republish their ads, footage, copy or brand assets, and respect each site's terms and your local laws. (Not legal advice.)

**Do I need API keys?**
No. Without keys you get the website, pixels and GTM, SEO and sitemaps, AI-crawler stance, Wayback history, App Store / Google Play and Hacker News, plus a deterministic evidence report. A [Scrape Creators](https://scrapecreators.com) key adds ad libraries, social stats, founders and Reddit. For the written strategy, use the web app or MCP with your Claude Code / Codex plan, or set `ANTHROPIC_API_KEY` or an OpenAI-compatible endpoint.

**What does it cost in credits?**
A full run uses about 25–50 Scrape Creators credits, capped at 50 per run by default (`--max-credits <n>` to change it). Responses are cached for 24 hours in `~/.cache/reverse-engineer-marketing`, so re-running the same company the same day costs nothing extra. The written report is one model call: free on your Claude Code / Codex subscription, per token on the API (default model `claude-opus-5`, override with `REM_MODEL`), free on a local Ollama model.

**How is it different from SimilarWeb or SEMrush?**
They estimate traffic, keyword volume and ad spend from panels and clickstream data, across the whole web, on a subscription. REM doesn't estimate traffic or spend. It reads one company's public sources directly and tells you *how the machine is built*: which ads have run longest, which page templates they generate, which pixels and attribution SDKs they load, how often founders post, when they repositioned. Every claim links to its source, unknowns are labeled, and it's free and runs on your machine. They're complementary: estimates for size, REM for mechanics.

**Can my agent use it?**
Yes, that's the main design: it's an MCP server with token-cheap tools ([above](#use-it-from-your-agent-mcp)).

## Limits (honest)

- **Apple Search Ads** are only visible for the EU (Apple's DSA repository); other regions are unknown.
- **TikTok and X ads** have no global public library; REM reports the pixel and gives you the manual library link. **Reddit's** ad library was shut down.
- Ad library counts come from samples (first pages); REM says "in the sample".
- Founder, TikTok-handle and Product Hunt matches come from search and can be wrong; weak matches are flagged.
- Server-side tracking and email tools are invisible from the browser, so they're reported as unknown.

## Develop

```bash
git clone https://github.com/dansugc/reverse-engineer-marketing && cd reverse-engineer-marketing
npm install
npm run dev -- notion.so --no-ai   # run from source
npm test                           # unit tests (parsers, scorecard, validator, HTML export, web server)
npm run eval                       # validate example reports against recorded fixtures
npm run eval -- --live             # regenerate with Claude and score (costs tokens)
npx tsx scripts/build-site.ts      # rebuild the teardown gallery in site/
```

Adding a source: write a collector in `src/sources/` that adds evidence to the store (observations or derivations, never conclusions) and records unknowns with a manual-check link, then teach `src/analyze/scorecard.ts` what it means. See [AGENTS.md](AGENTS.md).

## Built by DansUGC

<a href="https://dansugc.com/?utm_source=github&utm_medium=oss&utm_campaign=reverse-engineer-marketing&utm_content=built-by"><b>DansUGC</b></a> is where the ads in these reports come from: real human creators, real reactions, no AI faces. If REM showed you a competitor winning with UGC, here's the shortcut:

- **[Clip library](https://dansugc.com/broll?utm_source=github&utm_medium=oss&utm_campaign=reverse-engineer-marketing&utm_content=built-by)**: 7,500+ reaction clips, app demos and b-roll. $15 a clip on the website, $13 through the MCP without a subscription, $9 with one.
- **[DansUGC MCP](https://dansugc.com/agents?utm_source=github&utm_medium=oss&utm_campaign=reverse-engineer-marketing&utm_content=built-by)**: search, preview and buy clips from Claude Code, Codex or any MCP client, next to REM.
- **[Packages and custom videos](https://dansugc.com/packages?utm_source=github&utm_medium=oss&utm_campaign=reverse-engineer-marketing&utm_content=built-by)**: themed clip packs, or videos filmed to your brief by vetted creators.
- **[How DansUGC compares](https://dansugc.com/compare?utm_source=github&utm_medium=oss&utm_campaign=reverse-engineer-marketing&utm_content=built-by)** with Billo, Insense, UGCdrop and others.

## License

MIT. Built by [DansUGC](https://dansugc.com/?utm_source=github&utm_medium=oss&utm_campaign=reverse-engineer-marketing&utm_content=license).
