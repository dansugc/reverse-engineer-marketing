import { createHash } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

const UA =
  process.env.REM_USER_AGENT ||
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36";

export interface FetchedPage {
  url: string;
  finalUrl: string;
  status: number;
  contentType: string;
  body: string;
}

/**
 * REM only reads public websites. Block loopback / private / link-local targets so a
 * hostile robots.txt, sitemap or redirect can't point it at the user's machine or LAN
 * (including REM's own local web server). This blocks literal addresses and localhost
 * names; hostnames that *resolve* to private IPs are caught by assertPublicHost.
 */
export function assertPublicUrl(raw: string): URL {
  const u = new URL(raw);
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error(`Blocked non-http URL: ${u.protocol}`);
  // A trailing dot is the same name ("localhost." is localhost).
  const host = u.hostname.replace(/^\[|\]$/g, "").toLowerCase().replace(/\.+$/, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || !host.includes(".") && !isIP(host)) throw new Error(`Blocked private host: ${host}`);
  if (isPrivateAddress(host)) throw new Error(`Blocked private address: ${host}`);
  return u;
}

function privateV4(o: number[]): boolean {
  const [a, b] = o as [number, number];
  return (
    a === 0 || // "this network"
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) || // CGNAT
    (a === 169 && b === 254) || // link-local, cloud metadata
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0 && o[2] === 0) || // IETF protocol assignments
    (a === 198 && (b === 18 || b === 19)) || // benchmarking, often used on internal networks
    a >= 224 // multicast, reserved, broadcast
  );
}

/** Parse an IPv6 literal (any spelling: "::1", "0:0:0:0:0:0:0:1", "::ffff:127.0.0.1", zone ids) into 8 16-bit groups. */
function v6Groups(host: string): number[] | null {
  let h = host.replace(/%.*$/, "").toLowerCase();
  const v4 = /(\d+\.\d+\.\d+\.\d+)$/.exec(h);
  if (v4) {
    const o = v4[1]!.split(".").map(Number);
    h = `${h.slice(0, v4.index)}${((o[0]! << 8) | o[1]!).toString(16)}:${((o[2]! << 8) | o[3]!).toString(16)}`;
  }
  const parts = h.split("::");
  if (parts.length > 2) return null;
  const head = parts[0] ? parts[0].split(":") : [];
  const tail = parts.length === 2 && parts[1] ? parts[1].split(":") : [];
  const fill = parts.length === 2 ? 8 - head.length - tail.length : 0;
  if (fill < 0) return null;
  const groups = [...head, ...Array<string>(fill).fill("0"), ...tail].map(g => parseInt(g, 16));
  return groups.length === 8 && groups.every(g => Number.isInteger(g) && g >= 0 && g <= 0xffff) ? groups : null;
}

/** True for loopback / private / link-local / CGNAT / multicast / reserved literals, in any IPv4 or IPv6 spelling. Non-IP strings return false. */
export function isPrivateAddress(host: string): boolean {
  const bare = host.replace(/^\[|\]$/g, "");
  const v = isIP(bare);
  if (v === 4) return privateV4(bare.split(".").map(Number));
  if (v !== 6) return false;
  const g = v6Groups(bare);
  if (!g) return true; // isIP says IPv6 but we can't read it: refuse rather than guess
  const embedded = (hi: number, lo: number) => privateV4([hi >> 8, hi & 0xff, lo >> 8, lo & 0xff]);
  const zeros = (n: number) => g.slice(0, n).every(x => x === 0);
  if (zeros(8)) return true; // ::
  if (zeros(7) && g[7] === 1) return true; // ::1
  if (zeros(5) && g[5] === 0xffff) return true; // IPv4-mapped ::ffff:a.b.c.d (any, as before)
  if (zeros(6)) return true; // IPv4-compatible ::a.b.c.d (deprecated)
  // NAT64: DNS64 networks answer 64:ff9b::a.b.c.d for every IPv4-only site, so judge the IPv4 inside.
  if (g[0] === 0x64 && g[1] === 0xff9b) return g[2] === 1 || embedded(g[6]!, g[7]!); // 64:ff9b:1::/48 is local-use
  if (g[0] === 0x2002) return embedded(g[1]!, g[2]!); // 6to4 with a private IPv4 inside
  if (g[0] === 0x100 && g[1] === 0 && g[2] === 0 && g[3] === 0) return true; // 100::/64 discard
  if ((g[0]! & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
  if ((g[0]! & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
  if ((g[0]! & 0xffc0) === 0xfec0) return true; // fec0::/10 site-local (deprecated)
  if ((g[0]! & 0xff00) === 0xff00) return true; // ff00::/8 multicast
  return false;
}

/**
 * Resolve the hostname and refuse it if ANY answer is private. Closes the "public-looking name that
 * points at 127.0.0.1 / 192.168.x.x" gap. Not a full DNS pin: a name that changes its answer between
 * this check and the connection (rebinding) can still slip through.
 */
export async function assertPublicHost(
  u: URL,
  resolve: (host: string) => Promise<{ address: string }[]> = host => lookup(host, { all: true }),
): Promise<void> {
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host)) return;
  let answers: { address: string }[];
  try {
    answers = await resolve(host);
  } catch {
    return; // unresolvable: fetch will fail on its own
  }
  const bad = answers.find(a => isPrivateAddress(a.address));
  if (bad) throw new Error(`Blocked: ${host} resolves to private address ${bad.address}`);
}

/** fetch() with redirects followed by hand so every hop is checked with assertPublicUrl. */
async function safeFetch(url: string, init: RequestInit & { signal: AbortSignal }): Promise<Response> {
  let current = url;
  for (let hop = 0; hop < 6; hop++) {
    await assertPublicHost(assertPublicUrl(current));
    const res = await fetch(current, { ...init, redirect: "manual" });
    const loc = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
    if (!loc) {
      Object.defineProperty(res, "url", { value: current });
      return res;
    }
    current = new URL(loc, current).toString();
  }
  throw new Error(`Too many redirects: ${url}`);
}

export async function fetchText(
  url: string,
  opts: { timeoutMs?: number; headers?: Record<string, string>; maxBytes?: number } = {},
): Promise<FetchedPage> {
  const res = await safeFetch(url, {
    headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,application/xml,*/*;q=0.8", ...opts.headers },
    signal: AbortSignal.timeout(opts.timeoutMs ?? 15_000),
  });
  const body = await readCapped(res, opts.maxBytes ?? 3_000_000);
  return { url, finalUrl: res.url || url, status: res.status, contentType: res.headers.get("content-type") ?? "", body };
}

export async function fetchJson<T = unknown>(
  url: string,
  opts: { timeoutMs?: number; headers?: Record<string, string> } = {},
): Promise<{ status: number; json: T | null }> {
  const res = await safeFetch(url, {
    headers: { "user-agent": UA, accept: "application/json", ...opts.headers },
    signal: AbortSignal.timeout(opts.timeoutMs ?? 20_000),
  });
  let json: T | null = null;
  try {
    json = JSON.parse(await readCapped(res, 20_000_000)) as T;
  } catch {
    // not JSON, or cut off at the size cap
  }
  return { status: res.status, json };
}

/**
 * Read at most `max` bytes of a response body, then stop the download. fetch() decompresses gzip/br
 * transparently, so this caps decoded bytes too: a hostile sitemap or a compression bomb can't fill memory.
 */
export async function readCapped(res: Response, max: number): Promise<string> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let n = 0;
  try {
    while (n < max) {
      const { done, value } = await reader.read();
      if (done) break;
      const take = value.byteLength > max - n ? value.subarray(0, max - n) : value;
      chunks.push(take);
      n += take.byteLength;
    }
  } finally {
    if (n >= max) await reader.cancel().catch(() => {});
    else reader.releaseLock();
  }
  return new TextDecoder().decode(Buffer.concat(chunks, n));
}

// Small disk cache so agents re-calling tools don't re-spend paid API credits.
const CACHE_DIR = process.env.REM_CACHE_DIR || join(homedir(), ".cache", "reverse-engineer-marketing");
const TTL_MS = Number(process.env.REM_CACHE_TTL_HOURS ?? 24) * 3_600_000;

export async function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  if (process.env.REM_NO_CACHE) return fn();
  const file = join(CACHE_DIR, `${createHash("sha256").update(key).digest("hex").slice(0, 32)}.json`);
  try {
    const raw = JSON.parse(await readFile(file, "utf8")) as { at: number; value: T };
    if (Date.now() - raw.at < TTL_MS) return raw.value;
  } catch {
    // miss
  }
  const value = await fn();
  try {
    await mkdir(CACHE_DIR, { recursive: true });
    await writeFile(file, JSON.stringify({ at: Date.now(), value }));
  } catch {
    // cache is best-effort
  }
  return value;
}

export function clip(s: unknown, n = 400): string {
  const t = typeof s === "string" ? s : s == null ? "" : String(s);
  const flat = t.replace(/\s+/g, " ").trim();
  return flat.length > n ? `${flat.slice(0, n - 1)}…` : flat;
}

export function median(xs: number[]): number | null {
  const v = xs.filter(n => Number.isFinite(n)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m]! : Math.round((v[m - 1]! + v[m]!) / 2);
}

/** Posts per week across a set of unix-second timestamps. */
export function perWeek(unixSeconds: number[]): number | null {
  const t = unixSeconds.filter(n => Number.isFinite(n) && n > 0).sort((a, b) => a - b);
  if (t.length < 2) return null;
  const spanDays = Math.max(1, (t[t.length - 1]! - t[0]!) / 86_400);
  return Math.round((t.length / spanDays) * 7 * 10) / 10;
}

export function daysAgo(unixSeconds: number): number {
  return Math.round((Date.now() / 1000 - unixSeconds) / 86_400);
}
