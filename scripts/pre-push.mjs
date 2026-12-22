import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const refs = readFileSync(0, "utf8").trim().split("\n").filter(Boolean);
const outgoing = refs
  .map((line) => line.split(/\s+/)[1])
  .filter((sha) => !/^0+$/.test(sha));
// A deletion has no outgoing code to verify.
if (outgoing.length === 0) process.exit(0);

const head = spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" });
const status = spawnSync("git", ["status", "--porcelain"], {
  encoding: "utf8",
});
if (head.status !== 0 || status.status !== 0) process.exit(1);
if (
  status.stdout.trim() ||
  outgoing.some((sha) => sha !== head.stdout.trim())
) {
  console.error(
    "Pre-push requires a clean checkout of the revision being pushed. Commit or stash changes and push that checkout.",
  );
  process.exit(1);
}

const result = spawnSync("npm", ["run", "check"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});
if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
