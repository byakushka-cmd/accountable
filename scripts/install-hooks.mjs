import { spawnSync } from "node:child_process";

if (process.env.CI && !["false", "0"].includes(process.env.CI)) process.exit(0);
const git = spawnSync("git", ["rev-parse", "--is-inside-work-tree"], {
  encoding: "utf8",
});
if (git.status !== 0 || git.stdout.trim() !== "true") process.exit(0);
const result = spawnSync("npm", ["run", "hooks:install"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exitCode = result.status ?? 1;
