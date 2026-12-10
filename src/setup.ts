// `rem setup` — connect REM to your agents in one command (pattern from REA:
// show the plan, change nothing until approved, back up what you replace).
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, renameSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { VERSION } from "./index.js";

const NAME = "reverse-engineer-marketing";

export interface ServerCommandEnv {
  /** Absolute path of the running node, so an agent with a different PATH (nvm, GUI apps) starts the same one. */
  node: string;
  exists: (path: string) => boolean;
  read: (path: string) => string | null;
}

const realEnv: ServerCommandEnv = {
  node: process.execPath,
  exists: existsSync,
  read: p => {
    try {
      return readFileSync(p, "utf8");
    } catch {
      return null;
    }
  },
};

/** One-off runners keep the package in a cache that gets cleaned: npx/npm exec, pnpm dlx, bunx. */
const ONE_OFF = /^(.*?[\\/]_npx[\\/][^\\/]+)[\\/]|[\\/]dlx[\\/]|[\\/]bunx-/;

/**
 * The command an agent will run on every start, so it should be the code the user already has,
 * not whatever the package name resolves to later.
 * - Built install (`npm i -g`, a built git clone): its own dist/cli.js by path.
 * - Git clone run from source (`npm run dev -- setup`): the clone's tsx + src/cli.ts.
 * - One-off `npx github:owner/repo`: npx pinned to the exact commit that ran.
 * - One-off `npx reverse-engineer-marketing` (or no local copy at all): npx pinned to this exact version.
 */
export function serverCommand(self = fileURLToPath(import.meta.url), version = VERSION, env: ServerCommandEnv = realEnv): string[] {
  const pinned = ["npx", "-y", `${NAME}@${version}`, "mcp"];
  const oneOff = ONE_OFF.exec(self);
  if (oneOff) {
    const root = oneOff[1];
    if (!root) return pinned;
    // npx keeps a hidden lockfile with what it actually installed, including the git commit.
    const sep = root.includes("\\") ? "\\" : "/";
    const lock = env.read([root, "node_modules", ".package-lock.json"].join(sep));
    let resolved: unknown;
    try {
      resolved = lock ? JSON.parse(lock)?.packages?.[`node_modules/${NAME}`]?.resolved : undefined;
    } catch {
      resolved = undefined;
    }
    if (typeof resolved === "string") {
      const gh = /^git\+(?:ssh:\/\/git@|https:\/\/)github\.com[/:]([\w.-]+)\/([\w.-]+?)(?:\.git)?#([0-9a-f]{40})$/i.exec(resolved);
      if (gh) return ["npx", "-y", `github:${gh[1]}/${gh[2]}#${gh[3]}`, "mcp"];
      if (/^git\+[^\s]+#[0-9a-f]{40}$/i.test(resolved)) return ["npx", "-y", resolved, "mcp"];
    }
    return pinned;
  }
  const dir = dirname(self);
  if (/\.ts$/.test(self)) {
    const root = dirname(dir);
    const tsx = join(root, "node_modules", "tsx", "dist", "cli.mjs");
    const src = join(root, "src", "cli.ts");
    if (env.exists(tsx) && env.exists(src)) return [env.node, tsx, src, "mcp"];
    return pinned;
  }
  const cli = join(dir, "cli.js");
  if (env.exists(cli)) return [env.node, cli, "mcp"];
  return pinned;
}

const SERVER = serverCommand();
// Shown in the plan exactly as it will be registered (quoted where a path has spaces).
const SHOWN = SERVER.map(a => (/\s/.test(a) ? JSON.stringify(a) : a)).join(" ");

interface Step {
  client: string;
  description: string;
  run: () => void;
  skip?: string;
}

const has = (bin: string) => spawnSync(bin, ["--version"], { stdio: "ignore" }).status === 0;
const ok = (bin: string, args: string[]) => spawnSync(bin, args, { stdio: "ignore" }).status === 0;

function skillSource(): string {
  return join(dirname(fileURLToPath(import.meta.url)), "..", "skills", NAME);
}

export function plan(clients: string[]): Step[] {
  const steps: Step[] = [];
  const want = (c: string) => clients.includes("all") || clients.includes(c);
  if (want("claude_code")) {
    if (!has("claude")) steps.push({ client: "Claude Code", description: "not installed (npm i -g @anthropic-ai/claude-code)", run: () => {}, skip: "missing" });
    else {
      const registered = ok("claude", ["mcp", "get", NAME]);
      steps.push({
        client: "Claude Code",
        description: `claude mcp add --scope user ${NAME} -- ${SHOWN}`,
        skip: registered ? "already registered" : undefined,
        run: () => {
          const r = spawnSync("claude", ["mcp", "add", "--scope", "user", NAME, "--", ...SERVER], { stdio: "inherit" });
          if (r.status !== 0) throw new Error("claude mcp add failed");
        },
      });
      const dest = join(homedir(), ".claude", "skills", NAME);
      steps.push({
        client: "Claude Code",
        description: `install skill → ${dest}${existsSync(dest) ? " (existing copy backed up)" : ""}`,
        run: () => {
          if (existsSync(dest)) renameSync(dest, `${dest}.bak-${Date.now()}`);
          cpSync(skillSource(), dest, { recursive: true });
        },
      });
    }
  }
  if (want("codex")) {
    if (!has("codex")) steps.push({ client: "Codex", description: "not installed (npm i -g @openai/codex)", run: () => {}, skip: "missing" });
    else {
      const registered = ok("codex", ["mcp", "get", NAME]);
      steps.push({
        client: "Codex",
        description: `codex mcp add ${NAME} -- ${SHOWN}`,
        skip: registered ? "already registered" : undefined,
        run: () => {
          const r = spawnSync("codex", ["mcp", "add", NAME, "--", ...SERVER], { stdio: "inherit" });
          if (r.status !== 0) throw new Error("codex mcp add failed");
        },
      });
    }
  }
  return steps;
}

export async function setup(opts: { clients: string[]; yes: boolean; dryRun: boolean; json: boolean }): Promise<number> {
  const steps = plan(opts.clients.length ? opts.clients : ["all"]);
  const todo = steps.filter(s => !s.skip);
  if (opts.json) {
    console.log(JSON.stringify(steps.map(s => ({ client: s.client, action: s.description, skip: s.skip ?? null })), null, 2));
  } else {
    console.log("REM setup plan (nothing changes until you approve):\n");
    for (const s of steps) console.log(`  ${s.skip ? "·" : "→"} ${s.client.padEnd(12)} ${s.description}${s.skip ? `  [skip: ${s.skip}]` : ""}`);
    console.log("");
  }
  if (opts.dryRun || !todo.length) {
    if (!todo.length && !opts.json) console.log("Nothing to do.");
    return 0;
  }
  if (!opts.yes) {
    if (!process.stdin.isTTY) {
      console.log("Re-run with --yes to apply (non-interactive shell).");
      return 0;
    }
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const answer = (await rl.question("Apply these changes? [y/N] ")).trim().toLowerCase();
    rl.close();
    if (answer !== "y" && answer !== "yes") {
      console.log("No changes made.");
      return 0;
    }
  }
  for (const s of todo) {
    s.run();
    console.log(`✓ ${s.client}: ${s.description}`);
  }
  console.log("\nRestart your agent, then ask: \"Reverse engineer the marketing of linear.app\".");
  return 0;
}
