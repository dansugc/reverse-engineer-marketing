import { describe, expect, it } from "vitest";

describe("private address checks", () => {
  it("flags private literals, passes public ones", async () => {
    const { isPrivateAddress } = await import("../src/http.js");
    for (const bad of ["127.0.0.1", "10.1.2.3", "192.168.0.9", "172.20.0.1", "169.254.169.254", "100.64.0.1", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"])
      expect(isPrivateAddress(bad), bad).toBe(true);
    for (const ok of ["8.8.8.8", "1.1.1.1", "2606:4700:4700::1111", "notion.so"]) expect(isPrivateAddress(ok), ok).toBe(false);
  });
  it("blocks a hostname that resolves to a private address", async () => {
    const { assertPublicHost } = await import("../src/http.js");
    const to = (...ips: string[]) => async () => ips.map(address => ({ address }));
    await expect(assertPublicHost(new URL("https://evil.example/"), to("127.0.0.1"))).rejects.toThrow(/private address/);
    await expect(assertPublicHost(new URL("https://evil.example/"), to("93.184.216.34", "192.168.1.1"))).rejects.toThrow(/private address/);
    await expect(assertPublicHost(new URL("https://ok.example/"), to("93.184.216.34"))).resolves.toBeUndefined();
    await expect(assertPublicHost(new URL("https://gone.example/"), async () => { throw new Error("ENOTFOUND"); })).resolves.toBeUndefined();
  });
});

describe("setup server command", () => {
  it("pins the version for one-off npx runs and when there is no built cli", async () => {
    const { serverCommand } = await import("../src/setup.js");
    expect(serverCommand("/home/u/.npm/_npx/abc123/node_modules/reverse-engineer-marketing/dist/setup.js", "1.2.3")).toEqual(["npx", "-y", "reverse-engineer-marketing@1.2.3", "mcp"]);
    expect(serverCommand("/nowhere/dist/setup.js", "1.2.3")).toEqual(["npx", "-y", "reverse-engineer-marketing@1.2.3", "mcp"]);
  });
  it("keeps the pinned version in step with package.json", async () => {
    const { VERSION } = await import("../src/index.js");
    const { readFileSync } = await import("node:fs");
    expect(VERSION).toBe(JSON.parse(readFileSync("package.json", "utf8")).version);
  });
});

describe("private address checks: every spelling", () => {
  it("blocks IPv4-mapped, IPv4-compatible, expanded, unique-local, link-local, site-local and multicast IPv6", async () => {
    const { isPrivateAddress } = await import("../src/http.js");
    for (const bad of [
      "::ffff:7f00:1", "::ffff:c0a8:101", "[::ffff:127.0.0.1]", "0:0:0:0:0:ffff:7f00:1", "::7f00:1", "::127.0.0.1",
      "0:0:0:0:0:0:0:1", "0000:0000:0000:0000:0000:0000:0000:0000", "::",
      "fc00::1", "FD12:3456::1", "fe80::1", "fe80::1%en0", "febf::1", "fec0::1", "ff02::1",
      "64:ff9b::7f00:1", "64:ff9b::10.0.0.1", "64:ff9b:1::1", "2002:c0a8:0101::1", "100::1",
      "0.0.0.0", "198.18.0.1", "192.0.0.8", "255.255.255.255", "224.0.0.1",
    ])
      expect(isPrivateAddress(bad), bad).toBe(true);
    for (const ok of ["2606:4700:4700::1111", "2a00:1450:4001::200e", "64:ff9b::8.8.8.8", "2002:0808:0808::1", "fbff::1", "fe7f::1", "93.184.216.34", "172.32.0.1", "100.128.0.1", "example.com"])
      expect(isPrivateAddress(ok), ok).toBe(false);
  });

  it("refuses literal URLs in any spelling, and localhost with a trailing dot", async () => {
    const { assertPublicUrl } = await import("../src/http.js");
    for (const bad of ["http://[::ffff:127.0.0.1]/", "http://[0:0:0:0:0:0:0:1]/", "http://[::127.0.0.1]/", "http://2130706433/", "http://0x7f.1/", "http://localhost./", "http://app.local./", "http://[fd00::1]:8080/", "file:///etc/passwd"])
      expect(() => assertPublicUrl(bad), bad).toThrow(/Blocked/);
    expect(assertPublicUrl("https://example.com/").hostname).toBe("example.com");
  });

  it("blocks a name whose AAAA answer is a mapped or unique-local address", async () => {
    const { assertPublicHost } = await import("../src/http.js");
    const to = (...ips: string[]) => async () => ips.map(address => ({ address }));
    await expect(assertPublicHost(new URL("https://evil.example/"), to("::ffff:7f00:1"))).rejects.toThrow(/private address/);
    await expect(assertPublicHost(new URL("https://evil.example/"), to("2606:4700::1", "fd00::5"))).rejects.toThrow(/private address/);
    await expect(assertPublicHost(new URL("https://ok.example/"), to("64:ff9b::5db8:d822"))).resolves.toBeUndefined();
  });
});

describe("setup server command: every install shape", () => {
  const fake = (files: Record<string, string>) => ({ node: "/opt/node/bin/node", exists: (p: string) => p in files, read: (p: string) => files[p] ?? null });

  it("global install or built clone: the local cli.js with an absolute node", async () => {
    const { serverCommand } = await import("../src/setup.js");
    const g = "/usr/local/lib/node_modules/reverse-engineer-marketing/dist";
    expect(serverCommand(`${g}/setup.js`, "0.2.0", fake({ [`${g}/cli.js`]: "" }))).toEqual(["/opt/node/bin/node", `${g}/cli.js`, "mcp"]);
  });

  it("git clone run from source with tsx: the clone's tsx and src/cli.ts", async () => {
    const { serverCommand } = await import("../src/setup.js");
    const r = "/home/u/code/rem";
    const env = fake({ [`${r}/node_modules/tsx/dist/cli.mjs`]: "", [`${r}/src/cli.ts`]: "" });
    expect(serverCommand(`${r}/src/setup.ts`, "0.2.0", env)).toEqual(["/opt/node/bin/node", `${r}/node_modules/tsx/dist/cli.mjs`, `${r}/src/cli.ts`, "mcp"]);
    expect(serverCommand(`${r}/src/setup.ts`, "0.2.0", fake({}))).toEqual(["npx", "-y", "reverse-engineer-marketing@0.2.0", "mcp"]);
  });

  it("npx github:owner/repo: pinned to the exact commit that ran", async () => {
    const { serverCommand } = await import("../src/setup.js");
    const root = "/home/u/.npm/_npx/0123abcd";
    const sha = "5b78198b2578997412853ab0858b10670fa74984";
    const lock = (resolved: string) => JSON.stringify({ packages: { "node_modules/reverse-engineer-marketing": { version: "0.2.0", resolved } } });
    const self = `${root}/node_modules/reverse-engineer-marketing/dist/setup.js`;
    const cli = `${root}/node_modules/reverse-engineer-marketing/dist/cli.js`;
    expect(serverCommand(self, "0.2.0", fake({ [cli]: "", [`${root}/node_modules/.package-lock.json`]: lock(`git+ssh://git@github.com/dansugc/reverse-engineer-marketing.git#${sha}`) }))).toEqual(["npx", "-y", `github:dansugc/reverse-engineer-marketing#${sha}`, "mcp"]);
    expect(serverCommand(self, "0.2.0", fake({ [`${root}/node_modules/.package-lock.json`]: lock(`git+https://github.com/someone/fork.git#${sha}`) }))).toEqual(["npx", "-y", `github:someone/fork#${sha}`, "mcp"]);
  });

  it("published npx run: pinned to the exact version, never the local cache path", async () => {
    const { serverCommand } = await import("../src/setup.js");
    const root = "/home/u/.npm/_npx/0123abcd";
    const self = `${root}/node_modules/reverse-engineer-marketing/dist/setup.js`;
    const env = fake({
      [`${root}/node_modules/reverse-engineer-marketing/dist/cli.js`]: "",
      [`${root}/node_modules/.package-lock.json`]: JSON.stringify({ packages: { "node_modules/reverse-engineer-marketing": { resolved: "https://registry.npmjs.org/reverse-engineer-marketing/-/reverse-engineer-marketing-0.2.0.tgz" } } }),
    });
    expect(serverCommand(self, "0.2.0", env)).toEqual(["npx", "-y", "reverse-engineer-marketing@0.2.0", "mcp"]);
    expect(serverCommand("C:\\Users\\u\\AppData\\Local\\npm-cache\\_npx\\ab12\\node_modules\\reverse-engineer-marketing\\dist\\setup.js", "0.2.0", fake({}))).toEqual(["npx", "-y", "reverse-engineer-marketing@0.2.0", "mcp"]);
    expect(serverCommand("/home/u/.cache/pnpm/dlx/xyz/node_modules/reverse-engineer-marketing/dist/setup.js", "0.2.0", fake({ "/home/u/.cache/pnpm/dlx/xyz/node_modules/reverse-engineer-marketing/dist/cli.js": "" }))).toEqual(["npx", "-y", "reverse-engineer-marketing@0.2.0", "mcp"]);
  });
});
