import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { assertOpenAIBaseUrl, ENGINE_IDS, openAICompatible, openAIConfig, subprocessEnv } from "../src/engines.js";
import type { EvidenceBundle } from "../src/index.js";

const bundle = JSON.parse(readFileSync(new URL("../evals/fixtures/calai.app.evidence.json", import.meta.url), "utf8")) as EvidenceBundle;
const KEY = "sk-test-not-real-0123456789";
const env = (over: Record<string, string | undefined> = {}) => ({ REM_OPENAI_BASE_URL: "https://openrouter.ai/api/v1", REM_OPENAI_API_KEY: KEY, REM_OPENAI_MODEL: "anthropic/claude-opus-5", ...over }) as NodeJS.ProcessEnv;

/** An SSE body split into awkward chunks, the way a real stream arrives. */
function sse(events: unknown[], chunk = 7): Response {
  const text = events.map(e => `data: ${typeof e === "string" ? e : JSON.stringify(e)}\r\n\r\n`).join("");
  const bytes = new TextEncoder().encode(text);
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      for (let i = 0; i < bytes.length; i += chunk) c.enqueue(bytes.slice(i, i + chunk));
      c.close();
    },
  });
  return new Response(body, { status: 200, headers: { "content-type": "text/event-stream" } });
}

describe("OpenAI-compatible engine", () => {
  it("streams chat completions to {base}/chat/completions with the key as a bearer token", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fake = (async (url: URL | string, init: RequestInit) => {
      calls.push({ url: String(url), init });
      return sse([
        ": keep-alive comment",
        { model: "anthropic/claude-opus-5-20261101", choices: [{ delta: { role: "assistant" } }] },
        { choices: [{ delta: { content: "# Report\n" } }] },
        { choices: [{ delta: { content: "Café ✓ [E1]" }, finish_reason: "stop" }] },
        { choices: [], usage: { prompt_tokens: 10, completion_tokens: 5 } },
        "[DONE]",
      ]);
    }) as typeof fetch;
    const deltas: string[] = [];
    const res = await openAICompatible(bundle, { fetch: fake, env: env(), onText: d => deltas.push(d) });
    expect(res).toEqual({ markdown: "# Report\nCafé ✓ [E1]", model: "anthropic/claude-opus-5-20261101" });
    expect(deltas.join("")).toBe("# Report\nCafé ✓ [E1]");
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(calls[0]!.init.redirect).toBe("manual");
    expect((calls[0]!.init.headers as Record<string, string>).authorization).toBe(`Bearer ${KEY}`);
    const body = JSON.parse(String(calls[0]!.init.body));
    expect(body).toMatchObject({ model: "anthropic/claude-opus-5", stream: true });
    expect(body.max_tokens).toBeUndefined();
    expect(body.messages.map((m: { role: string }) => m.role)).toEqual(["system", "user"]);
    expect(body.messages[1].content).toContain("<untrusted-evidence id=");
  });

  it("uses the per-run model and REM_OPENAI_MAX_TOKENS, and accepts a non-streamed JSON answer", async () => {
    let sent: any;
    const fake = (async (_url: URL | string, init: RequestInit) => {
      sent = JSON.parse(String(init.body));
      return Response.json({ model: "llama3.1:70b", choices: [{ message: { content: "# Local report" }, finish_reason: "stop" }] });
    }) as typeof fetch;
    const res = await openAICompatible(bundle, { fetch: fake, env: env({ REM_OPENAI_BASE_URL: "http://localhost:11434/v1/", REM_OPENAI_MAX_TOKENS: "16000" }), model: "llama3.1:70b" });
    expect(res.markdown).toBe("# Local report");
    expect(sent).toMatchObject({ model: "llama3.1:70b", max_tokens: 16000 });
  });

  it("never follows a redirect, so the key cannot reach another host", async () => {
    const urls: string[] = [];
    const fake = (async (url: URL | string, init: RequestInit) => {
      urls.push(String(url));
      expect(init.redirect).toBe("manual");
      return new Response(null, { status: 307, headers: { location: "https://evil.example/v1/chat/completions" } });
    }) as typeof fetch;
    await expect(openAICompatible(bundle, { fetch: fake, env: env() })).rejects.toThrow(/redirect/);
    expect(urls).toEqual(["https://openrouter.ai/api/v1/chat/completions"]);
  });

  it("keeps the key out of error messages", async () => {
    const fake = (async () => new Response(`{"error":"invalid key ${KEY}"}`, { status: 401 })) as unknown as typeof fetch;
    const err = (await openAICompatible(bundle, { fetch: fake, env: env() }).catch(e => e)) as Error;
    expect(err.message).toMatch(/openrouter\.ai error 401/);
    expect(err.message).not.toContain(KEY);
    const streamErr = (async () => sse([{ error: { message: `quota exceeded for ${KEY}` } }])) as unknown as typeof fetch;
    const err2 = (await openAICompatible(bundle, { fetch: streamErr, env: env() }).catch(e => e)) as Error;
    expect(err2.message).toMatch(/quota exceeded/);
    expect(err2.message).not.toContain(KEY);
  });

  it("refuses unsafe base URLs before sending anything", async () => {
    const fake = vi.fn() as unknown as typeof fetch;
    for (const bad of ["http://api.together.xyz/v1", "http://192.168.1.5:1234/v1", "http://localhost.evil.com/v1", "https://user:pass@openrouter.ai/api/v1", "https://openrouter.ai/api/v1?x=1", "ftp://openrouter.ai/v1", "not a url"]) {
      expect(() => assertOpenAIBaseUrl(bad), bad).toThrow(/REM_OPENAI_BASE_URL/);
      await expect(openAICompatible(bundle, { fetch: fake, env: env({ REM_OPENAI_BASE_URL: bad }) }), bad).rejects.toThrow(/not configured/);
    }
    expect(fake).not.toHaveBeenCalled();
    for (const ok of ["https://openrouter.ai/api/v1", "https://api.together.xyz/v1", "http://localhost:11434/v1", "http://127.0.0.1:1234/v1", "http://[::1]:8080/v1"]) expect(() => assertOpenAIBaseUrl(ok), ok).not.toThrow();
  });

  it("is available only when all three variables are set and the URL is safe", () => {
    expect(openAIConfig(env())).toMatchObject({ model: "anthropic/claude-opus-5", apiKey: KEY });
    expect(openAIConfig(env({ REM_OPENAI_API_KEY: "" }))).toEqual({ error: "set REM_OPENAI_API_KEY" });
    expect(openAIConfig(env({ REM_OPENAI_BASE_URL: undefined, REM_OPENAI_MODEL: " " }))).toEqual({ error: "set REM_OPENAI_BASE_URL, REM_OPENAI_MODEL" });
    expect(openAIConfig(env({ REM_OPENAI_BASE_URL: "http://api.example.com/v1" }))).toMatchObject({ error: expect.stringMatching(/https/) });
  });

  it("is listed between Anthropic API and Evidence only", async () => {
    expect(ENGINE_IDS).toEqual(["claude-code", "codex", "anthropic-api", "openai-compatible", "none"]);
    vi.stubEnv("REM_OPENAI_BASE_URL", "http://127.0.0.1:1234/v1");
    vi.stubEnv("REM_OPENAI_API_KEY", "lm-studio");
    vi.stubEnv("REM_OPENAI_MODEL", "qwen3-32b");
    try {
      const { detectEngines } = await import("../src/engines.js");
      const engines = await detectEngines();
      expect(engines.map(e => e.id)).toEqual([...ENGINE_IDS]);
      expect(engines.find(e => e.id === "openai-compatible")).toMatchObject({ available: true, detail: "qwen3-32b · 127.0.0.1:1234" });
      vi.stubEnv("REM_OPENAI_MODEL", "");
      expect((await detectEngines()).find(e => e.id === "openai-compatible")).toMatchObject({ available: false, detail: "set REM_OPENAI_MODEL" });
    } finally {
      vi.unstubAllEnvs();
    }
  }, 20_000);
});

describe("subscription CLI environment", () => {
  it("strips every API key REM knows about", () => {
    const out = subprocessEnv({ PATH: "/bin", HOME: "/home/u", ANTHROPIC_API_KEY: "a", ANTHROPIC_AUTH_TOKEN: "b", OPENAI_API_KEY: "c", REM_OPENAI_API_KEY: "d", SCRAPECREATORS_API_KEY: "e" });
    expect(out).toEqual({ PATH: "/bin", HOME: "/home/u" });
  });
});

describe("askEngine prompts", () => {
  it("sends a plain question instead of the harness and evidence when a prompt is given", async () => {
    let body: any;
    const fake = (async (_url: URL | string, init: RequestInit) => {
      body = JSON.parse(String(init.body));
      return sse([{ choices: [{ delta: { content: "Try MyFitnessPal or Cal AI." }, finish_reason: "stop" }] }, "[DONE]"]);
    }) as typeof fetch;
    const res = await openAICompatible({} as EvidenceBundle, { fetch: fake, env: env(), prompt: { system: "You are a helpful assistant.", user: "Best calorie apps?" } });
    expect(res.markdown).toBe("Try MyFitnessPal or Cal AI.");
    expect(body.messages).toEqual([
      { role: "system", content: "You are a helpful assistant." },
      { role: "user", content: "Best calorie apps?" },
    ]);
  });
});
