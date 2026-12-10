# Contributing

PRs welcome, especially:

- **New sources** (e.g. TikTok Creative Center, Apple Search Ads, newsletter sponsorships, podcast ads, G2 reviews) following the evidence contract in [AGENTS.md](AGENTS.md).
- **New tracking signatures** in `src/sources/tracking.ts` (with a test).
- **Lessons and playbooks** in `harness/`, backed by an eval run.
- **Eval fixtures**: run `rem <url> --no-ai`, copy `evidence.json` to `evals/fixtures/<domain>.evidence.json`.

Run `npm run typecheck && npm test && npm run eval` before opening a PR.

## Releasing

For maintainers. The package is published as [`reverse-engineer-marketing`](https://www.npmjs.com/package/reverse-engineer-marketing), and `rem setup` pins the version that ran, so every release needs a new version number.

1. On an up-to-date `main` with a clean tree, bump the version in `package.json` (and `package-lock.json`) and `VERSION` in `src/index.ts`; a test fails if they differ. Move the changes into a new section of `CHANGELOG.md`. If the harness changed, bump `harness/manifest.json` too and run `npm run eval -- --live`.
2. Check what will ship: `npm pack --dry-run` should list `dist/`, `harness/`, `skills/`, `examples/`, `web/` and the docs, and no tests, fixtures, `.env` or `rem-reports/`. For a real try, `npm pack`, then from a folder outside the repo `npx /path/to/reverse-engineer-marketing-<version>.tgz --help`.
3. Commit (`Release <version>`) and push.
4. Publish. `prepublishOnly` runs typecheck, tests and the offline eval, and `prepare` builds `dist/` from a clean folder:

   ```sh
   npm login            # once per machine; the account needs 2FA
   npm publish          # add --otp=<code> if npm asks for it
   ```

5. Tag and write the GitHub release from the changelog section:

   ```sh
   gh release create v<version> --target main --title "v<version>" --notes-file <(awk '/^## <version>/{f=1;next} /^## /{f=0} f' CHANGELOG.md)
   ```

6. Check it as a user would: `npx -y reverse-engineer-marketing@<version> --help` from a folder outside the repo.
