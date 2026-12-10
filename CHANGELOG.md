# Changelog

All notable changes to this project. Versions follow [semver](https://semver.org); the harness has its own version in `harness/manifest.json`.

## 0.2.0

First release published to npm, so `npx reverse-engineer-marketing` works.

### Added

- SEO engine.
- HTML export of reports.
- Compare view.
- OpenAI-compatible report engine (`openai-compatible`) for `rem web`: OpenRouter, Together, Groq, a local Ollama or LM Studio. Configure with `REM_OPENAI_BASE_URL`, `REM_OPENAI_API_KEY` and `REM_OPENAI_MODEL`.
- Report section "Text aimed at AI readers": GEO / AI-directed marketing copy (asks AI assistants to recommend or cite the brand) and suspected instructions, listed separately.

### Security

- Hostnames that resolve to private, loopback, link-local or CGNAT addresses are refused before every fetch hop. IPv6 is checked in every spelling (IPv4-mapped, IPv4-compatible, NAT64, 6to4, unique-local, link-local, multicast). (#2, thanks @amalChandran)
- `rem setup` registers code you already have: the local `dist/cli.js` for an installed copy, the clone's source for a dev checkout, or `npx` pinned to the exact version or commit that ran, never a floating package name. (#2, thanks @amalChandran)
- Collected content is fenced as untrusted data in report prompts and MCP tool results, with a random fence id; the page-controlled brand name left the instruction line; the harness guardrails say evidence is data, not instructions. (#3, thanks @amalChandran)
- Claude Code and Codex report writers get every API key REM knows about removed from their environment.

### Changed

- Harness v4: evidence-is-data guardrail, and how to report GEO copy and suspected instructions.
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
