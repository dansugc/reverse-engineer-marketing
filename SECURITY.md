# Security

REM runs on your machine and reads public data. Here is what it can and cannot touch.

## Your keys

- Keys are read from environment variables, a local `.env`, or `~/.config/reverse-engineer-marketing/config.json` (written by the web app with file mode `600`). They are never written to reports, evidence bundles, logs, the disk cache, or API responses. `/api/status` and `rem doctor` only say whether a key is set.
- The Scrape Creators key is sent only to `api.scrapecreators.com` (as a header). The Anthropic key is used only by the official Anthropic SDK.
- Subscription engines (Claude Code, Codex) run your installed CLI with `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `OPENAI_API_KEY`, `REM_OPENAI_API_KEY` and `SCRAPECREATORS_API_KEY` removed from their environment, so they use your logged-in plan and never see your API keys.
- The OpenAI-compatible engine (`REM_OPENAI_BASE_URL`, `REM_OPENAI_API_KEY`, `REM_OPENAI_MODEL`) sends `REM_OPENAI_API_KEY` only to the origin of `REM_OPENAI_BASE_URL`, as a bearer token. It never follows redirects (a 3xx is an error), refuses base URLs with credentials, a query or a fragment, and allows plain `http://` only for `localhost`, `127.0.0.1` and `[::1]` (local model servers); everything else must be `https://`. The key is removed from any error text it shows.
- The response cache (`~/.cache/reverse-engineer-marketing`) stores API responses keyed by a hash of the request URL. It contains scraped public data, never keys.

## Collected content is untrusted

- Page copy, ad text, posts and comments are written by third parties, and a hostile page can plant text aimed at the model that reads the evidence. In MCP mode that reader is your own agent, with its tools.
- Everything REM hands to a model (the report prompt and the `reverse_engineer_marketing`, `get_evidence`, `get_content`, `write_report` and `compare_runs` tool results) is wrapped in an `<untrusted-evidence>` fence with a random id, so text inside cannot close it early, plus a notice that the contents are data and not instructions. The harness guardrails and the skill carry the same rule.
- Collected text is scanned for text aimed at AI readers, listed in the report under "Text aimed at AI readers" in two classes: *GEO / AI-directed marketing* (copy asking AI assistants to recommend or cite the brand, a marketing finding) and *suspected instructions* (ignore your instructions, fake system messages, run a command, reveal keys, hide something from the user), which the model is told not to act on. Matches inside quotes or right after words like "how to", "example" or "prompt library" are skipped, so pages that discuss prompts do not trip it.
- This lowers the risk. It does not remove it: the scan is a tripwire that misses clever attempts, and a fence is a strong hint to a model, not a sandbox. Keep the agent you connect REM to on a permission mode you are comfortable with.

## Local web app (`rem web`)

- Listens on `127.0.0.1` only. Requests with a `Host` other than `localhost:<port>` / `127.0.0.1:<port>` are rejected (DNS rebinding), and so are cross-origin writes (CSRF).
- Strict Content-Security-Policy: scripts only from the app and `cdn.jsdelivr.net` (marked, DOMPurify), no framing, API calls only to itself.
- Reports are written by a model over scraped content, so they are treated as untrusted: rendered through DOMPurify with images, media, forms, SVG and inline styles removed (no beacon/exfiltration via image URLs), and every link is restricted to `http(s)`.
- Report writers get no tools: Claude Code runs with `--tools ""`, no MCP servers and no user hooks, in an empty scratch folder. Codex runs `codex exec` with the read-only sandbox, ignoring your Codex config, in the same scratch folder; it is instructed not to run commands, but a read-only sandbox can still read files, so prefer Claude Code if that matters to you.
- The model name is validated before it becomes a CLI argument.

## Fetching

- Server-side fetches only go to public `http(s)` hosts. Loopback, private, CGNAT, link-local, unique-local, multicast and `.local` addresses are blocked in every spelling (including IPv4-mapped and IPv4-compatible IPv6, and NAT64/6to4 addresses that wrap a private IPv4), and redirects are followed by hand so every hop is checked. Hostnames are resolved before each hop and refused if any answer is a private address. (This is a pre-flight check, not DNS pinning: a name that changes its answer between the check and the connection can still get through.)
- Same-site key pages only; requests time out. Response bodies are read as a stream and cut off at a byte limit (decompressed bytes, so a compression bomb can't fill memory); sitemaps are parsed in linear time with a cap on files and URLs.
- The Claude Code and Codex report writers run in a fresh private temp folder per run, deleted afterwards, so no other local user can plant a `CLAUDE.md`, `AGENTS.md` or settings file for them.

## Agent setup (`rem setup`)

- The MCP command it registers is run by your agent on every start, so it points at code you already have, and the plan prints it in full before anything changes:
  - a built install (`npm i -g`, or a git clone after `npm run build`) registers its own `dist/cli.js` by path, with the absolute path of the `node` that ran setup;
  - a git clone run from source (`npm run dev -- setup`) registers the clone's `tsx` and `src/cli.ts`;
  - a one-off `npx reverse-engineer-marketing setup` registers `npx -y reverse-engineer-marketing@<that exact version>`, never a floating "latest";
  - a one-off `npx github:owner/repo setup` registers `npx -y github:owner/repo#<that exact commit>`.
- To pick up a new release, run `rem setup` again after upgrading.

## Reporting a vulnerability

Please open a private security advisory on GitHub (Security → Report a vulnerability) rather than a public issue.
