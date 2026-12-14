# Changelog

All notable changes to this project. Versions follow [semver](https://semver.org); the harness has its own version in `harness/manifest.json`.

## 0.2.1

Listing files for MCP registries and agent marketplaces. No change to what the tool collects.

### Added

- `mcpName` in `package.json` (`io.github.dansugc/reverse-engineer-marketing`) and a `server.json`, so this version can be published to the Official MCP Registry.
- `glama.json` (Glama listing owner), `.mcp.json` (project MCP config), `.claude-plugin/plugin.json` (installable as a Claude Code plugin, with the skill in `skills/`) and `gemini-extension.json` (Gemini CLI extension).

## 0.2.0

First release published to npm, so `npx reverse-engineer-marketing` works.

### Added

- Deeper SEO reverse engineering: page templates from sampled pages (title/H1 pattern, words, schema, links, indexability, real publish dates), sitemap lastmod-reset detection, keyword map and head terms, Google rank checks for up to 6 head terms with the competitors that rank (Scrape Creators), Wayback timeline per page family, subdomains with their own sitemaps, Tranco rank. The SEO scorecard row now scores on rankings when it has them.
- GEO answer check (`--geo-check`, or a checkbox in `rem web`): asks the report engine buyer questions and records whether it names the brand; scored in the GEO row and tracked by `rem diff`.
- Shareable single-file HTML report: `report.html` in every CLI run, **Download HTML** in the web app, `rem export <run> --html`.
- Web app: SEO tab, and a compare view for two runs of the same company.
- Teardown gallery: `scripts/build-site.ts` builds a static site from `examples/` (landing page, one page per teardown, sitemap, robots.txt, llms.txt); `scripts/batch-teardowns.ts` generates teardowns for a list of domains.
- `rem <url> --engine <id>`: write the CLI report with Claude Code, Codex, the Anthropic API or an OpenAI-compatible endpoint.
- OpenAI-compatible report engine (`openai-compatible`): OpenRouter, Together, Groq, a local Ollama or LM Studio. Configure with `REM_OPENAI_BASE_URL`, `REM_OPENAI_API_KEY` and `REM_OPENAI_MODEL`.
- Report section "Text aimed at AI readers": GEO / AI-directed marketing copy (asks AI assistants to recommend or cite the brand) and suspected instructions, listed separately.

### Security

- Hostnames that resolve to private, loopback, link-local or CGNAT addresses are refused before every fetch hop. IPv6 is checked in every spelling (IPv4-mapped, IPv4-compatible, NAT64, 6to4, unique-local, link-local, multicast). (#2, thanks @amalChandran)
- `rem setup` registers code you already have: the local `dist/cli.js` for an installed copy, the clone's source for a dev checkout, or `npx` pinned to the exact version or commit that ran, never a floating package name. (#2, thanks @amalChandran)
- Collected content is fenced as untrusted data in report prompts and MCP tool results, with a random fence id; the page-controlled brand name left the instruction line; the harness guardrails say evidence is data, not instructions. (#3, thanks @amalChandran)
- Claude Code and Codex report writers get every API key REM knows about removed from their environment.

### Changed

- Harness v4: evidence-is-data guardrail, how to report GEO copy and suspected instructions, and a rewritten SEO playbook (template, URL count, launch date, rankings, competitors, freshness, what to copy first).
- `npm install` from git builds `dist` (`prepare` script), so `npx github:dansugc/reverse-engineer-marketing` also works. (#5, thanks @jangramohit)
- The build script works on Windows (no `chmod`).

## 0.1.0

Initial release (source only, not on npm).

- CLI and MCP server sharing one pipeline: one link in, evidence bundle and evidence-cited report out.
- Collectors: Meta, Google and LinkedIn ad libraries (incl. paused Meta ads), Apple Search Ads (EU Ad Repository), pixels incl. inside GTM, organic social, sitemaps and programmatic SEO, AI-crawler stance, Wayback positioning history, App Store and App Store link forensics, founders and logos, Reddit, Hacker News, Product Hunt, pricing and funnel.
- Deterministic channel scorecard; Claude report from a versioned harness bundle; report validator and recorded evals.
- `rem web`: local web app that writes reports with your Claude Code or Codex subscription, the Anthropic API, or no AI; Posts & ads review library.
- `rem diff`, `rem demo`, `rem setup`; MCP `compare_runs`, `get_content` and guided prompts.
- Security hardening: SSRF checks on every redirect hop, untrusted report HTML, strict CSP, model name validation, `SECURITY.md`.
