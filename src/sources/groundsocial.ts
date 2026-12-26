import { cached } from "../http.js";

const BASE = "https://api.groundsocial.dev";

/** The slice of the Scrape Creators client that the Reddit collector uses. */
export interface RedditClient {
  spent: number;
  readonly budget: number;
  can(n?: number): boolean;
  get<T = any>(path: string, params: Record<string, string | number | undefined>): Promise<T | null>;
}

const toIso = (utc: unknown) => (typeof utc === "number" && utc > 0 ? new Date(utc * 1000).toISOString() : undefined);

/** Reddit Thing (`{kind, data}`) → the flat post shape the collector reads. */
export function flatPost(d: any): any {
  return { ...d, created_at_iso: toIso(d?.created_utc) };
}

/** Reddit comment Listing → nested `{author, body, score, url, created_at_iso, replies: [...]}`. */
export function flatComments(listing: any): any[] {
  const children: any[] = listing?.data?.children ?? [];
  return children
    .filter(c => c?.kind === "t1" && c.data)
    .map(c => ({
      ...c.data,
      url: c.data.permalink ? `https://www.reddit.com${c.data.permalink}` : undefined,
      created_at_iso: toIso(c.data.created_utc),
      replies: flatComments(c.data.replies),
    }));
}

const COST: Record<string, number> = { "/v1/reddit/search": 2, "/v1/reddit/post/comments": 1, "/v1/reddit/subreddit/details": 1, "/v1/google/search": 1 };

/**
 * Optional Groundsocial backend for the Reddit collector. It answers the four
 * Scrape Creators paths that `reddit.ts` calls and returns the same shapes, so
 * the collector code stays the same. Groundsocial returns Reddit's own Thing and
 * Listing JSON; this maps it. `spent` counts credits (Reddit post search costs 2).
 */
export class Groundsocial implements RedditClient {
  spent = 0;
  constructor(
    private readonly apiKey: string,
    readonly budget: number,
    private readonly base = BASE,
  ) {}

  can(n = 1): boolean {
    return this.spent + n <= this.budget;
  }

  private async call(path: string, params: Record<string, string | number | undefined>, cost: number): Promise<any> {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") qs.set(k, String(v));
    const url = `${this.base}${path}${qs.size ? `?${qs}` : ""}`;
    return cached(`gs:${url}`, async () => {
      if (!this.can(cost)) throw new Error(`Groundsocial credit budget (${this.budget}) reached`);
      this.spent += cost;
      const res = await fetch(url, { headers: { authorization: `Bearer ${this.apiKey}`, accept: "application/json" }, signal: AbortSignal.timeout(45_000) });
      const json = (await res.json().catch(() => null)) as any;
      if (!res.ok) {
        this.spent -= cost; // failed calls are not charged
        throw new Error(`groundsocial ${path}: ${json?.error?.message || json?.error?.code || `HTTP ${res.status}`}`);
      }
      return json;
    });
  }

  async get<T = any>(path: string, params: Record<string, string | number | undefined>): Promise<T | null> {
    const cost = COST[path];
    if (cost === undefined) throw new Error(`groundsocial: ${path} has no mapping`);
    switch (path) {
      case "/v1/reddit/search": {
        const res = await this.call("/v1/reddit/search/posts", { q: params.query, sort: params.sort, t: params.timeframe, limit: 100 }, cost);
        return { posts: (res?.data?.children ?? []).map((c: any) => flatPost(c?.data)) } as T;
      }
      case "/v1/reddit/post/comments": {
        const id = String(params.url ?? "").match(/\/comments\/([a-z0-9]+)/i)?.[1];
        if (!id) return null;
        const res = await this.call(`/v1/reddit/posts/${id}`, {}, cost);
        return { comments: flatComments(res?.comments) } as T;
      }
      case "/v1/reddit/subreddit/details": {
        const name = String(params.subreddit ?? "").replace(/[^A-Za-z0-9_]/g, "");
        if (!name) return null;
        const d = (await this.call(`/v1/reddit/subreddits/${name}`, {}, cost))?.data;
        if (!d?.display_name) return null;
        return { ...d, created_at: toIso(d.created_utc), description: d.public_description || d.description } as T;
      }
      case "/v1/google/search": {
        const res = await this.call("/v1/google/search", { q: params.query }, cost);
        return { results: (res?.organic ?? []).map((r: any) => ({ url: r.link, title: r.title, description: r.snippet })) } as T;
      }
    }
    return null;
  }
}

export function groundsocialFromEnv(budget: number): Groundsocial | null {
  const key = process.env.GROUNDSOCIAL_API_KEY;
  return key ? new Groundsocial(key, budget) : null;
}
