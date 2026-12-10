// Generate many teardowns for the gallery with your own keys:
//
//   npx tsx scripts/batch-teardowns.ts --dry-run notion.so linear.app
//   npx tsx scripts/batch-teardowns.ts --file domains.txt --engine claude-code --max-credits 40
//   npx tsx scripts/build-site.ts
//
// For each domain: run the pipeline (reverseEngineer), write the report with the
// chosen engine, and save examples/<domain>.evidence.json + examples/<domain>.md.
// Existing teardowns are skipped unless --force. Runs one domain at a time so the
// Scrape Creators budget (--max-credits per domain) stays predictable.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { applyConfig } from "../src/config.js";
import { detectEngines, writeReport, type EngineId } from "../src/engines.js";
import { reverseEngineer } from "../src/index.js";
import { renderMarkdown } from "../src/report/markdown.js";
import { validateReport } from "../src/report/validate.js";
import { parseTarget } from "../src/target.js";

const HELP = `usage: npx tsx scripts/batch-teardowns.ts [options] <domain|url> ...

  --file <path>         read domains from a file (one per line, # comments)
  --engine <id>         auto (default) | claude-code | codex | anthropic-api | none
  --model <id>          model for the report engine
  --max-credits <n>     Scrape Creators budget per domain (default 50)
  --out <dir>           where to save (default examples)
  --force               overwrite existing teardowns
  --dry-run             print the plan; no network, no credits, no files`;

interface Opts {
  domains: string[];
  engine: string;
  model?: string;
  maxCredits: number;
  out: string;
  force: boolean;
  dryRun: boolean;
}

function parse(argv: string[]): Opts {
  const o: Opts = { domains: [], engine: "auto", maxCredits: 50, out: "examples", force: false, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    const val = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`${a} needs a value`);
      return v;
    };
    if (a === "--dry-run") o.dryRun = true;
    else if (a === "--force") o.force = true;
    else if (a === "--engine") o.engine = val();
    else if (a === "--model") o.model = val();
    else if (a === "--max-credits") o.maxCredits = Number(val());
    else if (a === "--out") o.out = val();
    else if (a === "--file")
      o.domains.push(
        ...readFileSync(val(), "utf8")
          .split("\n")
          .map(l => l.replace(/#.*/, "").trim())
          .filter(Boolean),
      );
    else if (a === "-h" || a === "--help") {
      console.log(HELP);
      process.exit(0);
    } else if (a.startsWith("--")) throw new Error(`unknown option ${a}\n\n${HELP}`);
    else o.domains.push(a);
  }
  o.domains = [...new Set(o.domains)];
  if (!o.domains.length) throw new Error(HELP);
  if (!Number.isFinite(o.maxCredits) || o.maxCredits < 0) throw new Error("--max-credits must be a number");
  if (!["auto", "claude-code", "codex", "anthropic-api", "none"].includes(o.engine)) throw new Error(`unknown engine ${o.engine}`);
  return o;
}

/** File stem for a target: the domain when we can tell it up front. */
function stem(input: string): string {
  try {
    const t = parseTarget(input);
    return (t.domain ?? t.appleId ?? t.playId ?? input).toString().toLowerCase().replace(/[^a-z0-9.-]/g, "_");
  } catch {
    return input.toLowerCase().replace(/[^a-z0-9.-]/g, "_");
  }
}

async function main(): Promise<void> {
  try {
    process.loadEnvFile(".env");
  } catch {
    // optional
  }
  applyConfig();
  const o = parse(process.argv.slice(2));
  const sc = Boolean(process.env.SCRAPECREATORS_API_KEY || process.env.SCRAPE_CREATORS_API_KEY);
  const api = Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
  const plan = o.domains.map(d => ({ input: d, stem: stem(d), exists: existsSync(join(o.out, `${stem(d)}.evidence.json`)) }));
  const todo = plan.filter(p => o.force || !p.exists);

  if (o.dryRun) {
    console.log(`Dry run: nothing is fetched, spent or written.\n`);
    for (const p of plan) console.log(`  ${p.exists && !o.force ? "skip " : "run  "} ${p.input.padEnd(32)} → ${o.out}/${p.stem}.evidence.json${p.exists ? (o.force ? " (overwrite)" : " (exists)") : ""}`);
    console.log(`\n  ${todo.length} to run, ${plan.length - todo.length} skipped`);
    console.log(`  Scrape Creators: ${sc ? `key set, budget up to ${todo.length * o.maxCredits} credits (${o.maxCredits} per domain, usually 25–50 used)` : "no key: free sources only (website, pixels, SEO, history, app stores)"}`);
    console.log(`  Report engine:   ${o.engine === "auto" ? `auto → ${api ? "anthropic-api" : "claude-code / codex if installed, else evidence only"}` : o.engine}${o.engine === "anthropic-api" && !api ? " (ANTHROPIC_API_KEY missing!)" : ""}`);
    console.log(`\nThen: npx tsx scripts/build-site.ts`);
    return;
  }

  let engine = o.engine as EngineId | "auto";
  if (engine === "auto") {
    const found = (await detectEngines()).filter(e => e.available && e.id !== "none").map(e => e.id);
    engine = api ? "anthropic-api" : (found.find(id => id === "claude-code" || id === "codex") ?? "none");
  }
  console.log(`Engine: ${engine} · Scrape Creators: ${sc ? `on (${o.maxCredits} credits max per domain)` : "off"} · ${todo.length} domain(s)\n`);
  mkdirSync(o.out, { recursive: true });

  let ok = 0;
  let credits = 0;
  for (const [i, p] of todo.entries()) {
    const t0 = Date.now();
    console.log(`[${i + 1}/${todo.length}] ${p.input}`);
    try {
      const bundle = await reverseEngineer(p.input, { maxCredits: o.maxCredits, log: m => (m.trim().startsWith("!") ? console.log(`    ${m.trim()}`) : undefined) });
      credits += bundle.credits.scrapecreators ?? 0;
      let narrative: string | undefined;
      if (engine !== "none") {
        try {
          narrative = (await writeReport(engine, bundle, { model: o.model })).markdown;
          const v = validateReport(narrative, bundle);
          console.log(`    report: validation ${Math.round(v.score * 100)}%${v.ok ? "" : ` (${v.checks.filter(c => !c.ok).map(c => c.name).join(", ")})`}`);
        } catch (err) {
          console.log(`    ! report failed (${err instanceof Error ? err.message : err}); saving the evidence report`);
        }
      }
      const name = (bundle.target.domain ?? p.stem).toLowerCase().replace(/[^a-z0-9.-]/g, "_");
      writeFileSync(join(o.out, `${name}.evidence.json`), `${JSON.stringify(bundle, null, 2)}\n`);
      writeFileSync(join(o.out, `${name}.md`), renderMarkdown(bundle, { narrative }));
      ok++;
      console.log(`    ✓ ${bundle.evidence.length} evidence, ${bundle.credits.scrapecreators ?? 0} credits, ${((Date.now() - t0) / 1000).toFixed(0)}s → ${o.out}/${name}.md`);
    } catch (err) {
      console.log(`    ✗ ${err instanceof Error ? err.message : err}`);
    }
  }
  console.log(`\nDone: ${ok}/${todo.length} saved, ${credits} Scrape Creators credits. Next: npx tsx scripts/build-site.ts`);
  if (ok < todo.length) process.exitCode = 1;
}

main().catch(err => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
