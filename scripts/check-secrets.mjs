import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const mode = process.argv[2] ?? "all";
const configurations = [".gitleaks.toml", ".gitleaks-strict.toml"];

function scan(config, command, target = ".", flags = []) {
  const result = spawnSync(
    "gitleaks",
    [
      command,
      "--config",
      path.join(root, config),
      "--redact",
      ...flags,
      target,
    ],
    { cwd: root, stdio: "inherit" },
  );
  if (result.error) {
    throw new Error(
      "Could not run Gitleaks. Install Gitleaks 8.30.1 (brew install gitleaks).",
      {
        cause: result.error,
      },
    );
  }
  if (result.status !== 0) {
    return result.status ?? 1;
  }
  return 0;
}

function scanWorkingTree() {
  const result = spawnSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    { cwd: root, encoding: "utf8" },
  );
  if (result.status !== 0)
    throw new Error("Could not enumerate repository files");

  // Keep the existing whole-directory scan. The supplemental scan uses only
  // source files, avoiding dependencies, databases and ignored local credentials.
  const snapshot = mkdtempSync(path.join(tmpdir(), "accountable-secrets-"));
  try {
    for (const name of new Set(result.stdout.split("\0").filter(Boolean))) {
      const source = path.join(root, name);
      const stat = lstatSync(source, { throwIfNoEntry: false });
      if (!stat?.isFile()) continue;
      const destination = path.join(snapshot, name);
      mkdirSync(path.dirname(destination), { recursive: true });
      copyFileSync(source, destination);
      if (path.basename(name) === ".env") {
        const status = scan(".gitleaks.toml", "dir", source);
        if (status !== 0) return status;
      }
    }
    return (
      scan(".gitleaks-dir.toml", "dir") ||
      scan(".gitleaks-strict.toml", "dir", snapshot)
    );
  } finally {
    rmSync(snapshot, { recursive: true, force: true });
  }
}

if (!["all", "staged"].includes(mode))
  throw new Error(`Unknown scan mode: ${mode}`);
const scans =
  mode === "staged" ? ["--staged"] : ["--log-opts=--all", "--staged"];
for (const flag of scans) {
  for (const config of configurations) {
    const status = scan(config, "git", ".", [flag]);
    if (status !== 0) process.exit(status);
  }
}
if (mode === "all") process.exitCode = scanWorkingTree();
