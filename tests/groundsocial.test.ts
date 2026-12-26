import { afterEach, describe, expect, it, vi } from "vitest";
import { Groundsocial, flatComments } from "../src/sources/groundsocial.js";

process.env.REM_NO_CACHE = "1";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

afterEach(() => vi.unstubAllGlobals());

describe("groundsocial reddit adapter", () => {
  it("maps Reddit search Listings to flat posts and counts 2 credits", async () => {
    const fetchMock = vi.fn(async (_url: string) =>
      json({ kind: "Listing", data: { children: [{ kind: "t3", data: { id: "abc", title: "I built Cal AI", subreddit: "SideProject", author: "zach", score: 40, num_comments: 12, permalink: "/r/SideProject/comments/abc/x/", created_utc: 1767225600 } }] } }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const gs = new Groundsocial("k", 10, "https://gs.test");
    const res = await gs.get<any>("/v1/reddit/search", { query: '"Cal AI"', sort: "top", timeframe: "year" });
    expect(String(fetchMock.mock.calls[0]![0])).toBe("https://gs.test/v1/reddit/search/posts?q=%22Cal+AI%22&sort=top&t=year&limit=100");
    expect(res.posts[0]).toMatchObject({ id: "abc", num_comments: 12, created_at_iso: "2026-01-01T00:00:00.000Z" });
    expect(gs.spent).toBe(2);
  });

  it("flattens nested comment Listings with urls", () => {
    const listing = { data: { children: [{ kind: "t1", data: { author: "a", body: "top", score: 3, permalink: "/r/x/comments/abc/x/c1/", created_utc: 1767225600, replies: { data: { children: [{ kind: "t1", data: { author: "b", body: "reply", score: 1, replies: "" } }, { kind: "more", data: {} }] } } } }] } };
    const out = flatComments(listing);
    expect(out[0]).toMatchObject({ author: "a", url: "https://www.reddit.com/r/x/comments/abc/x/c1/" });
    expect(out[0].replies).toHaveLength(1);
    expect(out[0].replies[0]).toMatchObject({ author: "b", body: "reply" });
  });

  it("reads the post id from a thread url, maps subreddit + Google results, and refunds failed calls", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.includes("/posts/abc")) return json({ post: {}, comments: { data: { children: [] } } });
        if (url.includes("/subreddits/calai")) return json({ kind: "t5", data: { display_name: "calai", weekly_active_users: 120, created_utc: 1767225600, public_description: "Cal AI fans" } });
        if (url.includes("/google/search")) return json({ organic: [{ link: "https://www.reddit.com/r/x/comments/abc/x/", title: "t", snippet: "s" }] });
        return json({ error: { code: "not_found", message: "nope" } }, 404);
      }),
    );
    const gs = new Groundsocial("k", 10, "https://gs.test");
    expect(await gs.get<any>("/v1/reddit/post/comments", { url: "https://www.reddit.com/r/x/comments/abc/title/" })).toEqual({ comments: [] });
    expect(await gs.get<any>("/v1/reddit/subreddit/details", { subreddit: "calai" })).toMatchObject({ display_name: "calai", weekly_active_users: 120, created_at: "2026-01-01T00:00:00.000Z", description: "Cal AI fans" });
    expect((await gs.get<any>("/v1/google/search", { query: "site:reddit.com" })).results[0]).toEqual({ url: "https://www.reddit.com/r/x/comments/abc/x/", title: "t", description: "s" });
    await expect(gs.get("/v1/reddit/subreddit/details", { subreddit: "missing" })).rejects.toThrow("nope");
    expect(gs.spent).toBe(3);
  });

  it("stops at the budget", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ data: { children: [] } })));
    const gs = new Groundsocial("k", 1, "https://gs.test");
    await expect(gs.get("/v1/reddit/search", { query: "x" })).rejects.toThrow("budget");
  });
});
