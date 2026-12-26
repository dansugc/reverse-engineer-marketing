// Report writers. "claude-code" and "codex" run the locally installed CLIs,
// so the report is billed to the user's Claude or ChatGPT subscription, not an
// API key. API keys are stripped from their env so the subscription login wins.
// "anthropic-api" and "openai-compatible" are billed per token to an API key
// (or run free on a local model server such as Ollama or LM Studio).
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { DEFAULT_MODEL, synthesize, userPrompt } from "./analyze/synthesize.js";
import { loadHarness, systemPrompt } from "./harness.js";
import type { EvidenceBundle } from "./index.js";

/** Every engine, in the order the web app offers them (first available wins when nothing is saved). */
export const ENGINE_IDS = ["claude-code", "codex", "anthropic-api", "openai-compatible", "none"] as const;
export type EngineId = (typeof ENGINE_IDS)[number];

export interface EngineInfo {
  id: EngineId;
  label: string;
  available: boolean;
  detail: string;
}

export async function detectEngines(): Promise<EngineInfo[]> {
  const [claude, codex] = await Promise.all([version("claude"), version("codex")]);
  const api = Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
  const oa = openAIConfig();
  return [
    { id: "claude-code", label: "Claude Code", available: Boolean(claude), detail: claude ? `${claude} · uses your Claude subscription` : "not installed (npm i -g @anthropic-ai/claude-code)" },
    { id: "codex", label: "Codex", available: Boolean(codex), detail: codex ? `${codex} · uses your ChatGPT subscription` : "not installed (npm i -g @openai/codex)" },
    { id: "anthropic-api", label: "Anthropic API", available: api, detail: api ? "ANTHROPIC_API_KEY · billed per token" : "set ANTHROPIC_API_KEY" },
    { id: "openai-compatible", label: "OpenAI-compatible", available: "baseUrl" in oa, detail: "baseUrl" in oa ? `${oa.model} · ${oa.baseUrl.host}` : oa.error },
    { id: "none", label: "Evidence only", available: true, detail: "no AI, raw evidence report" },
  ];
}

function version(bin: string): Promise<string | null> {
  return new Promise(resolve => {
    const p = spawn(bin, ["--version"], { stdio: ["ignore", "pipe", "ignore"] });
    let out = "";
    p.stdout.on("data", d => (out += d));
    p.on("error", () => resolve(null));
    p.on("close", code => resolve(code === 0 ? out.trim().split("\n")[0]!.slice(0, 60) : null));
    setTimeout(() => (p.kill(), resolve(null)), 8000);
  });
}

export interface WriteOptions {
  model?: string;
  onText?: (delta: string) => void;
  onStatus?: (msg: string) => void;
  signal?: AbortSignal;
  /** Replace the harness + evidence prompt (used by askEngine for plain questions). */
  prompt?: { system: string; user: string };
}

export async function writeReport(engine: EngineId, bundle: EvidenceBundle, opts: WriteOptions = {}): Promise<{ markdown: string; model?: string }> {
  // The model name becomes a CLI argument: never let it look like a flag.
  if (opts.model && !/^[A-Za-z0-9][A-Za-z0-9._:/\[\]-]{0,80}$/.test(opts.model)) throw new Error("Invalid model name");
  if (engine === "claude-code") return claudeCode(bundle, opts);
  if (engine === "codex") return codex(bundle, opts);
  if (engine === "anthropic-api" && opts.prompt) return anthropicAsk(opts.prompt, opts);
  if (engine === "anthropic-api") {
    const res = await synthesize(bundle, { model: opts.model, onText: opts.onText });
    return { markdown: res.markdown, model: res.model };
  }
  if (engine === "openai-compatible") return openAICompatible(bundle, opts);
  throw new Error(`Engine ${engine} does not write reports`);
}

/** Plain assistant system prompt for askEngine: what a buyer would get, not an analyst. */
export const ASK_SYSTEM = "You are a helpful assistant. Answer the user's question directly and concisely, naming specific products where relevant. Do not use tools or browse.";

/**
 * Ask an engine one plain question (no harness, no evidence), e.g. for the GEO answer check.
 * Same engines and the same key handling as report writing.
 */
export async function askEngine(engine: EngineId, question: string, opts: Omit<WriteOptions, "prompt" | "onText"> = {}): Promise<string> {
  if (engine === "none") throw new Error("The evidence-only engine cannot answer questions");
  const res = await writeReport(engine, EMPTY_BUNDLE, { ...opts, prompt: { system: ASK_SYSTEM, user: question } });
  return res.markdown;
}

// askEngine never reads the bundle: every engine uses opts.prompt instead.
const EMPTY_BUNDLE = {} as EvidenceBundle;

async function anthropicAsk(prompt: { system: string; user: string }, opts: WriteOptions): Promise<{ markdown: string; model?: string }> {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const model = opts.model ?? process.env.REM_MODEL ?? DEFAULT_MODEL;
  const msg = await new Anthropic().messages.create({ model, max_tokens: 2_000, system: prompt.system, messages: [{ role: "user", content: prompt.user }] }, { signal: opts.signal });
  const text = msg.content.flatMap(b => (b.type === "text" ? [b.text] : [])).join("").trim();
  if (!text) throw new Error(`Empty answer from ${model} (stop_reason: ${msg.stop_reason})`);
  return { markdown: text, model: msg.model };
}

/** A scratch cwd so the CLIs don't pick up a project's CLAUDE.md / AGENTS.md. */
function scratchDir(): string {
  // A fresh 0700 folder per run: a fixed name in a shared /tmp could be pre-created by another
  // local user with a CLAUDE.md, AGENTS.md or .claude/settings.json the CLI would load.
  return mkdtempSync(join(tmpdir(), "rem-engine-"));
}

const cleanup = (dir: string) => rmSync(dir, { recursive: true, force: true });

/**
 * Keys REM knows about. Subscription CLIs get none of them: Claude Code and Codex use the
 * user's logged-in plan, and a report writer never needs the others (Codex's read-only
 * sandbox can still run `env`).
 */
export const SECRET_ENV = ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "OPENAI_API_KEY", "REM_OPENAI_API_KEY", "SCRAPECREATORS_API_KEY", "SCRAPE_CREATORS_API_KEY", "GROUNDSOCIAL_API_KEY"] as const;

export function subprocessEnv(env: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const out = { ...env };
  for (const k of SECRET_ENV) delete out[k];
  return out;
}

function claudeCode(bundle: EvidenceBundle, opts: WriteOptions): Promise<{ markdown: string; model?: string }> {
  const args = [
    "-p",
    "--output-format", "stream-json",
    "--verbose",
    "--include-partial-messages",
    "--tools", "",
    "--no-session-persistence",
    "--strict-mcp-config",
    "--setting-sources", "project",
    "--system-prompt", opts.prompt?.system ?? systemPrompt(loadHarness()),
  ];
  if (opts.model) args.push("--model", opts.model);
  return new Promise((resolve, reject) => {
    const cwd = scratchDir();
    const p = spawn("claude", args, { cwd, env: subprocessEnv(), signal: opts.signal });
    p.on("close", () => cleanup(cwd));
    p.on("error", () => cleanup(cwd));
    let text = "";
    let model: string | undefined;
    let final: string | undefined;
    let error: string | undefined;
    let stderr = "";
    p.stderr.on("data", d => (stderr = (stderr + d).slice(-2000)));
    createInterface({ input: p.stdout }).on("line", line => {
      let m: any;
      try {
        m = JSON.parse(line);
      } catch {
        return;
      }
      if (m.type === "system" && m.subtype === "init") {
        model = m.model;
        opts.onStatus?.(`Claude Code (${m.model}${m.apiKeySource && m.apiKeySource !== "none" ? `, ${m.apiKeySource}` : ", subscription"}) is writing…`);
      } else if (m.type === "stream_event" && m.event?.type === "content_block_delta" && m.event.delta?.type === "text_delta") {
        text += m.event.delta.text;
        opts.onText?.(m.event.delta.text);
      } else if (m.type === "result") {
        if (m.is_error) error = String(m.result || m.subtype || "Claude Code failed");
        else final = m.result;
      }
    });
    p.on("error", err => reject(err));
    p.on("close", code => {
      const markdown = (final ?? text).trim();
      if (error) reject(new Error(error));
      else if (!markdown) reject(new Error(`Claude Code exited ${code} with no output${stderr ? `: ${stderr.trim().slice(-400)}` : ""}`));
      else resolve({ markdown, model });
    });
    p.stdin.end(opts.prompt?.user ?? userPrompt(bundle));
  });
}

function codex(bundle: EvidenceBundle, opts: WriteOptions): Promise<{ markdown: string; model?: string }> {
  const args = ["exec", "--skip-git-repo-check", "--ephemeral", "--ignore-user-config", "--ignore-rules", "-s", "read-only", "--json"];
  if (opts.model) args.push("-m", opts.model);
  args.push("-");
  const prompt = [
    "<instructions>",
    opts.prompt?.system ?? systemPrompt(loadHarness()),
    "</instructions>",
    "",
    opts.prompt?.user ?? userPrompt(bundle),
    "",
    opts.prompt ? "Do not run shell commands or read files. Answer from what you know." : "Do not run shell commands or read files: everything you need is above. Reply with only the Markdown report.",
  ].join("\n");
  return new Promise((resolve, reject) => {
    const cwd = scratchDir();
    const p = spawn("codex", args, { cwd, env: subprocessEnv(), signal: opts.signal });
    p.on("close", () => cleanup(cwd));
    p.on("error", () => cleanup(cwd));
    let last = "";
    let failure: string | undefined;
    let stderr = "";
    p.stderr.on("data", d => (stderr = (stderr + d).slice(-2000)));
    opts.onStatus?.("Codex (subscription) is thinking…");
    createInterface({ input: p.stdout }).on("line", line => {
      let m: any;
      try {
        m = JSON.parse(line);
      } catch {
        return;
      }
      const item = m.item;
      if (m.type === "item.completed" && item?.type === "agent_message" && item.text) {
        last = item.text;
        opts.onText?.(item.text);
      } else if ((m.type === "item.started" || m.type === "item.completed") && item?.type === "reasoning") {
        opts.onStatus?.("Codex is reasoning…");
      } else if ((m.type === "item.started" || m.type === "item.completed") && item?.type === "command_execution") {
        opts.onStatus?.(`Codex ran: ${String(item.command ?? "").slice(0, 80)}`);
      } else if (m.type === "turn.failed" || m.type === "error") {
        failure = m.error?.message ?? m.message ?? "Codex failed";
      }
    });
    p.on("error", err => reject(err));
    p.on("close", code => {
      if (last.trim()) resolve({ markdown: last.trim() });
      else reject(new Error(failure ?? `Codex exited ${code} with no output${stderr ? `: ${stderr.trim().slice(-400)}` : ""}`));
    });
    p.stdin.end(prompt);
  });
}

// ---------------------------------------------------------------------------
// OpenAI-compatible chat completions: OpenRouter, Together, Groq, a local Ollama or
// LM Studio, or any server that speaks POST {base}/chat/completions with SSE streaming.
// Plain fetch, no SDK. The key goes only to the configured origin, redirects are never
// followed, and plain http is allowed only for a model server on this machine.

export interface OpenAIConfig {
  baseUrl: URL;
  apiKey: string;
  model: string;
  maxTokens?: number;
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Validate a base URL the key may be sent to. Throws with a reason a user can act on. */
export function assertOpenAIBaseUrl(raw: string): URL {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    throw new Error("REM_OPENAI_BASE_URL is not a valid URL");
  }
  if (u.username || u.password) throw new Error("REM_OPENAI_BASE_URL must not contain credentials; put the key in REM_OPENAI_API_KEY");
  if (u.search || u.hash) throw new Error("REM_OPENAI_BASE_URL must not have a query or fragment");
  if (u.protocol === "http:" && !LOCAL_HOSTS.has(u.hostname)) throw new Error("REM_OPENAI_BASE_URL must use https (http is only allowed for localhost / 127.0.0.1)");
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error("REM_OPENAI_BASE_URL must use https");
  u.pathname = u.pathname.replace(/\/+$/, "");
  return u;
}

/** The three variables are all required; anything missing or unsafe comes back as an error string for the engine card. */
export function openAIConfig(env: NodeJS.ProcessEnv = process.env): OpenAIConfig | { error: string } {
  const base = env.REM_OPENAI_BASE_URL?.trim();
  const apiKey = env.REM_OPENAI_API_KEY?.trim();
  const model = env.REM_OPENAI_MODEL?.trim();
  const missing = [!base && "REM_OPENAI_BASE_URL", !apiKey && "REM_OPENAI_API_KEY", !model && "REM_OPENAI_MODEL"].filter(Boolean);
  if (missing.length) return { error: `set ${missing.join(", ")}` };
  // A key with spaces or control characters (a paste with a line break) would make fetch() throw an
  // error that quotes the whole Authorization header, key included.
  if (!/^[\x21-\x7e]+$/.test(apiKey!)) return { error: "REM_OPENAI_API_KEY contains spaces or invisible characters; paste it again on one line" };
  try {
    const max = Number(env.REM_OPENAI_MAX_TOKENS);
    return { baseUrl: assertOpenAIBaseUrl(base!), apiKey: apiKey!, model: model!, maxTokens: Number.isInteger(max) && max > 0 ? max : undefined };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

export interface OpenAIOptions extends WriteOptions {
  /** For tests. */
  fetch?: typeof fetch;
  env?: NodeJS.ProcessEnv;
}

export async function openAICompatible(bundle: EvidenceBundle, opts: OpenAIOptions = {}): Promise<{ markdown: string; model?: string }> {
  const cfg = openAIConfig(opts.env);
  if (!("baseUrl" in cfg)) throw new Error(`OpenAI-compatible engine is not configured: ${cfg.error}`);
  const url = new URL(`${cfg.baseUrl.href.replace(/\/+$/, "")}/chat/completions`);
  // Belt and braces: the request must stay on the configured origin.
  if (url.origin !== cfg.baseUrl.origin) throw new Error("Refusing to send the key outside REM_OPENAI_BASE_URL");
  const model = opts.model ?? cfg.model;
  const redact = (t: string) => t.split(cfg.apiKey).join("[key]");
  opts.onStatus?.(`${model} on ${cfg.baseUrl.host} is writing…`);

  let res: Response;
  try {
    res = await (opts.fetch ?? fetch)(url, {
      method: "POST",
      // Never follow a redirect: the key must not travel to wherever a Location header points.
      redirect: "manual",
      signal: opts.signal,
      headers: { authorization: `Bearer ${cfg.apiKey}`, "content-type": "application/json", accept: "text/event-stream, application/json" },
      body: JSON.stringify({
        model,
        stream: true,
        ...(cfg.maxTokens ? { max_tokens: cfg.maxTokens } : {}),
        messages: [
          { role: "system", content: opts.prompt?.system ?? systemPrompt(loadHarness()) },
          { role: "user", content: opts.prompt?.user ?? userPrompt(bundle) },
        ],
      }),
    });
  } catch (err) {
    // fetch errors can quote request headers; never let the key through.
    throw new Error(redact(err instanceof Error ? err.message : String(err)));
  }
  if ((res.status >= 300 && res.status < 400) || res.type === "opaqueredirect") throw new Error(`${cfg.baseUrl.host} answered with a redirect (${res.status}); not following it. Check REM_OPENAI_BASE_URL.`);
  if (!res.ok || !res.body) {
    const detail = redact((await res.text().catch(() => "")).replace(/\s+/g, " ").trim()).slice(0, 400);
    throw new Error(`${cfg.baseUrl.host} error ${res.status}${detail ? `: ${detail}` : ""}`);
  }

  let markdown = "";
  let usedModel: string | undefined;
  let finish: string | undefined;
  const take = (m: any) => {
    if (m?.error) throw new Error(`${cfg.baseUrl.host} error: ${redact(String(m.error.message ?? JSON.stringify(m.error))).slice(0, 300)}`);
    if (typeof m?.model === "string" && m.model) usedModel = m.model;
    const choice = m?.choices?.[0];
    const text = choice?.delta?.content ?? choice?.message?.content;
    if (typeof text === "string" && text) {
      markdown += text;
      opts.onText?.(text);
    }
    if (choice?.finish_reason) finish = choice.finish_reason;
  };

  if (!/event-stream/i.test(res.headers.get("content-type") ?? "") && /json/i.test(res.headers.get("content-type") ?? "")) {
    // A server that ignored stream: true and answered in one piece.
    take(await res.json());
  } else {
    const decoder = new TextDecoder();
    let buf = "";
    const onLine = (line: string) => {
      if (!line.startsWith("data:")) return;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") return;
      let m: unknown;
      try {
        m = JSON.parse(data);
      } catch {
        return;
      }
      take(m);
    };
    for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
      buf += decoder.decode(chunk, { stream: true });
      let nl: number;
      while ((nl = buf.indexOf("\n")) >= 0) {
        onLine(buf.slice(0, nl).replace(/\r$/, ""));
        buf = buf.slice(nl + 1);
      }
    }
    onLine((buf + decoder.decode()).trim());
  }

  markdown = markdown.trim();
  if (finish === "content_filter") throw new Error("The model declined to write this report.");
  if (!markdown) throw new Error(`Empty report from ${cfg.baseUrl.host} (finish_reason: ${finish ?? "none"})`);
  return { markdown, model: usedModel ?? model };
}
