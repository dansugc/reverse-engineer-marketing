import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  // Agent worktrees live under .claude/; their copies of the tests must not run with ours.
  test: { exclude: [...configDefaults.exclude, ".claude/**"] },
});
