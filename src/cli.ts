#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";
import { applyConfig } from "./config.js";
import { askEngine, detectEngines, ENGINE_IDS, openAIConfig, writeReport, type EngineId } from "./engines.js";
import { AREAS, reverseEngineer, VERSION, type Area } from "./index.js";
import { renderHtml } from "./report/html.js";
import { renderMarkdown } from "./report/markdown.js";
import { validateReport } from "./report/validate.js";

try {
  process.loadEnvFile(".env");
} catch {
  // no .env in cwd
}
applyConfig();

const HELP = `reverse-engineer-marketing v${VERSION}

Reverse engineer any company's marketing from one link.

Usage
  rem <url>                 website, App Store or Google Play link
  rem web                   open the local web app (uses your Claude Code / Codex plan)
  rem mcp                   run the MCP server (stdio) for Claude Code, Codex, Cursor…
  rem doctor                show which sources your keys unlock
  rem setup                 connect REM to Claude Code / Codex (shows the plan, asks first)
  rem diff <domain>         what changed since the previous run (or: rem diff <runA> <runB>)
  rem export <run> --html   shareable single-file HTML report (run id, domain or evidence.json)
  rem demo                  open a recorded Cal AI teardown in the web app — no keys needed

Options
  --no-ai                   skip the written strategy; evidence report only
  --json                    print the evidence bundle as JSON to stdout
  --out <dir>               output folder (default ./rem-reports/<domain>-<date>); export: output file
  --only <areas>            comma list: ${AREAS.join(",")}
  --handle <platform=name>  override a discovered handle, e.g. --handle tiktok=notionhq
  --engine <id>             who writes the report: ${ENGINE_IDS.join(", ")}
                            (default: anthropic-api if ANTHROPIC_API_KEY is set, else openai-compatible if configured)
  --geo-check               also ask the report engine 3–5 category questions and record whether it names the brand
  --model <id>              model for the report (default claude-opus-5 on the Anthropic API)
  --max-credits <n>         Scrape Creators budget per run (default 50)
  --port <n>                web app port (default 4321)
  --client <list>           setup: claude_code,codex (default: all detected)
  --dry-run / --yes         setup: only show the plan / apply without asking
  --no-open                 don't open the browser for rem web
  -q, --quiet               no progress output

Keys (all optional): SCRAPECREATORS_API_KEY, ANTHROPIC_API_KEY, REM_OPENAI_BASE_URL + REM_OPENAI_API_KEY + REM_OPENAI_MODEL — see .env.example`;

async function main(argv: string[]): Promise<number> {
  const args = parseArgs(argv);
  const cmd = args._[0];
  if (args.version) {
    console.log(VERSION);
    return 0;
  }
  if (!cmd || args.help) {
    console.log(HELP);
    return cmd || args.help ? 0 : 1;
  }
  if (cmd === "mcp") {
    const { startMcp } = await import("./mcp.js");
    await startMcp();
    return -1; // keep running
  }
  if (cmd === "web") {
    const { startWeb } = await import("./web/server.js");
    const url = await startWeb(Number(args.port ?? process.env.REM_PORT ?? 4321));
    console.log(`REM is running at ${url}  (Ctrl+C to stop)`);
    if (!args["no-open"]) openBrowser(url);
    return -1;
  }
  if (cmd === "doctor") return doctor();
  if (cmd === "setup") {
    const { setup } = await import("./setup.js");
    return setup({ clients: args.client ? String(args.client).split(",") : [], yes: Boolean(args.yes), dryRun: Boolean(args["dry-run"]), json: Boolean(args.json) });
  }
  if (cmd === "diff") return diff(args._.slice(1), Boolean(args.json));
  if (cmd === "export") return exportRun(args._[1], args.out ? String(args.out) : undefined);
  if (cmd === "demo") return demo(Boolean(args["no-open"]), Number(args.port ?? process.env.REM_PORT ?? 4321));

  const log = args.quiet || args.json ? () => {} : (m: string) => console.error(m);
  const only = args.only ? (String(args.only).split(",").map(s => s.trim()) as Area[]) : undefined;
  const bad = only?.filter(a => !AREAS.includes(a));
  if (bad?.length) throw new Error(`Unknown area(s): ${bad.join(", ")}. Use: ${AREAS.join(", ")}`);
  const handles = Object.fromEntries(([] as string[]).concat(args.handle ?? []).map(h => h.split("=") as [string, string]).filter(([k, v]) => k && v));

  // Resolve the report writer before collecting, so a bad --engine fails fast.
  const engine = (args["no-ai"] || args.json) && !args["geo-check"] ? null : await pickEngine(args.engine ? String(args.engine) : undefined);
  if (args["geo-check"] && !engine) throw new Error("--geo-check needs a report engine: pass --engine claude-code (or codex / anthropic-api / openai-compatible)");
  const geoCheck = args["geo-check"] && engine ? { engine, ask: (q: string) => askEngine(engine, q, { model: args.model }) } : undefined;

  const t0 = Date.now();
  const bundle = await reverseEngineer(cmd, { only, handles, maxCredits: args["max-credits"] ? Number(args["max-credits"]) : undefined, log, geoCheck });
  log(`✓ ${bundle.evidence.length} evidence items, ${bundle.unknowns.length} unknowns in ${((Date.now() - t0) / 1000).toFixed(1)}s${bundle.credits.scrapecreators != null ? ` (${bundle.credits.scrapecreators} credits)` : bundle.credits.groundsocial != null ? ` (${bundle.credits.groundsocial} Groundsocial credits)` : ""}`);

  if (args.json) {
    process.stdout.write(`${JSON.stringify(bundle, null, 2)}\n`);
    return 0;
  }

  let narrative: string | undefined;
  if (!args["no-ai"]) {
    if (engine) {
      log(`→ writing strategy report with ${engine}…`);
      try {
        const res = await writeReport(engine, bundle, { model: args.model });
        narrative = res.markdown;
        const v = validateReport(narrative, bundle);
        log(`✓ report by ${res.model ?? engine} · validation ${Math.round(v.score * 100)}%${v.ok ? "" : ` — ${v.checks.filter(c => !c.ok).map(c => `${c.name}: ${c.detail}`).join("; ")}`}`);
      } catch (err) {
        log(`! report failed: ${err instanceof Error ? err.message : err} — writing evidence report instead`);
      }
    } else log("· no report writer configured — writing the evidence report. Use --engine claude-code or --engine codex to write it with your subscription, set ANTHROPIC_API_KEY, or use MCP and let your agent write it");
  }

  const dir = resolve(args.out ?? join("rem-reports", `${(bundle.target.domain ?? bundle.brand).replace(/[^a-z0-9.-]/gi, "_")}-${bundle.generatedAt.slice(0, 10)}`));
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "evidence.json"), JSON.stringify(bundle, null, 2));
  await writeFile(join(dir, "report.md"), renderMarkdown(bundle, { narrative }));
  await writeFile(join(dir, "report.html"), renderHtml(bundle, { markdown: narrative }));
  console.log(join(dir, "report.md"));
  log(`  ${join(dir, "report.html")}  (shareable single-file HTML)`);
  log("\nNeed UGC creatives to run what you just found? → https://dansugc.com/?utm_source=rem&utm_medium=cli&utm_campaign=reverse-engineer-marketing");
  return 0;
}

/** The engine named by --engine (must be available), else the per-token engine that is configured, else none. */
async function pickEngine(wanted?: string): Promise<EngineId | null> {
  if (wanted === "none") return null;
  if (!wanted) {
    // No flag: only per-token engines are picked automatically, so env checks are enough (no CLI spawns).
    if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) return "anthropic-api";
    return "baseUrl" in openAIConfig() ? "openai-compatible" : null;
  }
  if (!(ENGINE_IDS as readonly string[]).includes(wanted)) throw new Error(`Unknown engine "${wanted}". Use: ${ENGINE_IDS.join(", ")}`);
  const e = (await detectEngines()).find(x => x.id === wanted)!;
  if (!e.available) throw new Error(`Engine ${wanted} is not available: ${e.detail}`);
  return e.id;
}

function openBrowser(url: string): void {
  const cmd = process.platform === "darwin" ? "open" : process.platform === "win32" ? "cmd" : "xdg-open";
  const argv = process.platform === "win32" ? ["/c", "start", "", url] : [url];
  spawn(cmd, argv, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
}

function doctor(): number {
  const sc = Boolean(process.env.SCRAPECREATORS_API_KEY || process.env.SCRAPE_CREATORS_API_KEY);
  const gs = Boolean(process.env.GROUNDSOCIAL_API_KEY);
  const ai = Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
  const row = (ok: boolean, name: string, what: string) => console.log(`${ok ? "✓" : "·"} ${name.padEnd(24)} ${what}`);
  console.log(`reverse-engineer-marketing v${VERSION} · node ${process.version}\n`);
  row(true, "free sources", "website, pixels + GTM, SEO/sitemaps, AI-crawler stance, Wayback history, App Store/Play, Hacker News");
  row(sc, "SCRAPECREATORS_API_KEY", sc ? "Meta/Google/LinkedIn ad libraries, TikTok/IG/YouTube/X/LinkedIn stats, founders, Reddit, Product Hunt" : "not set — paid/social/founders become manual-check links (https://scrapecreators.com)");
  row(gs, "GROUNDSOCIAL_API_KEY", gs ? (sc ? "set, unused: Scrape Creators takes precedence" : "Reddit marketing and Reddit threads ranking on Google") : "optional — Reddit without Scrape Creators (https://groundsocial.dev)");
  row(ai, "ANTHROPIC_API_KEY", ai ? `written strategy report (${process.env.REM_MODEL ?? "claude-opus-5"})` : "not set — use --engine claude-code / codex / openai-compatible, or MCP where your agent writes the strategy");
  const oa = Boolean(process.env.REM_OPENAI_BASE_URL && process.env.REM_OPENAI_API_KEY && process.env.REM_OPENAI_MODEL);
  row(oa, "REM_OPENAI_*", oa ? `OpenAI-compatible report writer (${process.env.REM_OPENAI_MODEL})` : "not set — optional OpenRouter / Ollama / any OpenAI-compatible report writer");
  return 0;
}

async function diff(refs: string[], asJson: boolean): Promise<number> {
  const { diffRuns, renderDiff } = await import("./report/diff.js");
  const { resolveRun, runsForDomain, loadRun } = await import("./runs.js");
  let a, b;
  if (refs.length === 1) {
    const runs = await runsForDomain(refs[0]!);
    if (runs.length < 2) throw new Error(`Need two saved runs of ${refs[0]} to diff (found ${runs.length}). Run \`rem ${refs[0]}\` again later.`);
    [b, a] = [await loadRun(runs[0]!.id), await loadRun(runs[1]!.id)];
  } else if (refs.length === 2) {
    [a, b] = [await resolveRun(refs[0]!), await resolveRun(refs[1]!)];
  } else throw new Error("usage: rem diff <domain>  |  rem diff <runA> <runB>");
  const d = diffRuns(a, b);
  console.log(asJson ? JSON.stringify(d, null, 2) : renderDiff(d));
  return 0;
}

/** `rem export <run-id | domain | evidence.json> [--html] [--out file]`: the shareable HTML report. */
async function exportRun(ref: string | undefined, out?: string): Promise<number> {
  if (!ref) throw new Error("usage: rem export <run-id | domain | path/to/evidence.json> --html [--out report.html]");
  const { readFile } = await import("node:fs/promises");
  const { dirname } = await import("node:path");
  const { loadRun, loadReport, runsForDomain } = await import("./runs.js");
  const { htmlFileName } = await import("./report/html.js");
  let bundle;
  let markdown: string | undefined;
  if (/\.json$/i.test(ref)) {
    bundle = JSON.parse(await readFile(ref, "utf8"));
    // A CLI output folder: evidence.json + report.md (only a written report counts, not the raw evidence one).
    const md = await readFile(join(dirname(ref), "report.md"), "utf8").catch(() => undefined);
    if (md && !md.includes("Raw evidence report (no AI)")) markdown = md;
  } else {
    let id = ref;
    bundle = await loadRun(ref).catch(() => null);
    if (!bundle) {
      const latest = (await runsForDomain(ref))[0];
      if (!latest) throw new Error(`No saved run for "${ref}". Run \`rem ${ref}\` or \`rem web\` first, or pass an evidence.json path.`);
      id = latest.id;
      bundle = await loadRun(id);
    }
    markdown = (await loadReport(id))?.markdown;
  }
  const file = resolve(out ?? htmlFileName(bundle));
  await writeFile(file, renderHtml(bundle, { markdown }));
  console.log(file);
  return 0;
}

/** Keyless demo: load the bundled Cal AI run (evidence + written report) and open it in the web app. */
async function demo(noOpen: boolean, port: number): Promise<number> {
  const { readFile } = await import("node:fs/promises");
  const { fileURLToPath } = await import("node:url");
  const { dirname } = await import("node:path");
  const { saveReport, RUNS_DIR } = await import("./runs.js");
  const root = join(dirname(fileURLToPath(import.meta.url)), "..", "examples");
  const bundle = JSON.parse(await readFile(join(root, "calai.app.evidence.json"), "utf8"));
  const report = (await readFile(join(root, "calai.app.md"), "utf8")).split(/\n---\n\n## Evidence/)[0]!;
  const id = "demo-calai.app";
  await mkdir(RUNS_DIR, { recursive: true });
  await writeFile(join(RUNS_DIR, `${id}.json`), JSON.stringify(bundle, null, 2));
  await saveReport(id, report, { engine: "claude-code", model: "recorded example" });
  console.log(`Demo run saved (no keys used): ${id}`);
  const { startWeb } = await import("./web/server.js");
  const url = await startWeb(port);
  console.log(`Open ${url}/#/run/${id}  (Ctrl+C to stop)`);
  if (!noOpen) openBrowser(`${url}/#/run/${id}`);
  return -1;
}

interface Args {
  _: string[];
  [k: string]: any;
}

function parseArgs(argv: string[]): Args {
  const out: Args = { _: [] };
  const flags = new Set(["no-ai", "json", "quiet", "help", "version", "no-open", "yes", "dry-run", "html", "geo-check"]);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "-q") out.quiet = true;
    else if (a === "-h") out.help = true;
    else if (a === "-v") out.version = true;
    else if (a.startsWith("--")) {
      const [k, inline] = a.slice(2).split(/=(.*)/s) as [string, string | undefined];
      if (flags.has(k)) out[k] = true;
      else {
        const v = inline ?? argv[++i];
        if (v === undefined) throw new Error(`--${k} needs a value`);
        out[k] = k === "handle" ? [...(out.handle ?? []), v] : v;
      }
    } else out._.push(a);
  }
  return out;
}

main(process.argv.slice(2)).then(
  code => {
    if (code >= 0) process.exitCode = code;
  },
  err => {
    console.error(`error: ${err instanceof Error ? err.message : err}`);
    process.exitCode = 1;
  },
);
