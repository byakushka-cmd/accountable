import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { devNull, tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const env = {
  ...process.env,
  CI: "",
  LEFTHOOK: "1",
  PATH: [path.join(root, "node_modules", ".bin"), process.env.PATH].join(
    path.delimiter,
  ),
};

// Pre-push may run with repository-specific Git variables. Disposable repos
// must use their own Git metadata even when this suite is called from a hook.
const gitEnvironment = spawnSync("git", ["rev-parse", "--local-env-vars"], {
  encoding: "utf8",
});
assert.equal(gitEnvironment.status, 0, gitEnvironment.stderr);
for (const variable of gitEnvironment.stdout.trim().split(/\s+/)) {
  delete env[variable];
}
env.GIT_CONFIG_GLOBAL = devNull;
env.GIT_CONFIG_NOSYSTEM = "1";

function run(cwd, command, args, input) {
  const result = spawnSync(command, args, {
    cwd,
    env,
    input,
    encoding: "utf8",
    timeout: 120_000,
    shell: process.platform === "win32" && command === "npm",
  });
  if (result.error) throw result.error;
  return {
    code: result.status,
    output: result.stdout + result.stderr,
    stdout: result.stdout,
  };
}

function succeeds(cwd, command, ...args) {
  const result = run(cwd, command, args);
  assert.equal(result.code, 0, result.output);
  return result.stdout.trim();
}

function rejects(cwd, command, args, reason) {
  const result = run(cwd, command, args);
  assert.notEqual(result.code, 0, result.output);
  assert.match(result.output, reason);
  return result;
}

function configuredHook(repo, agent, event, input) {
  const config = JSON.parse(
    readFileSync(path.join(repo, `.${agent}/hooks.json`), "utf8"),
  );
  const registration = config.hooks[event][0];
  const command =
    agent === "cursor" ? registration.command : registration.hooks[0].command;
  const result = spawnSync(command, {
    cwd: repo,
    env,
    shell: true,
    input: JSON.stringify(input),
    encoding: "utf8",
    timeout: 120_000,
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return JSON.parse(result.stdout);
}

function fixture(t) {
  const directory = mkdtempSync(path.join(tmpdir(), "accountable-harness-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const repo = path.join(directory, "repo");
  const sink = path.join(directory, "sink.git");
  mkdirSync(path.join(repo, "scripts"), { recursive: true });
  for (const file of [
    ".gitleaks.toml",
    ".gitleaks-dir.toml",
    ".gitleaks-strict.toml",
    ".cursor/hooks.json",
    ".codex/hooks.json",
    "lefthook.yml",
    "scripts/check-secrets.mjs",
    "scripts/pre-push.mjs",
    "scripts/agent-hooks.mjs",
    "scripts/verify-hooks.mjs",
  ]) {
    const destination = path.join(repo, file);
    mkdirSync(path.dirname(destination), { recursive: true });
    copyFileSync(path.join(root, file), destination);
  }

  // Exercise the real secret commands and gate composition. The app-specific
  // checks run on the actual project separately in CI's full quality check.
  const { scripts } = JSON.parse(
    readFileSync(path.join(root, "package.json"), "utf8"),
  );
  const pass = 'node -e "process.exit(0)"';
  writeFileSync(
    path.join(repo, "package.json"),
    JSON.stringify({
      scripts: {
        "check:secrets": scripts["check:secrets"],
        "check:secrets:staged": scripts["check:secrets:staged"],
        "check:quick": scripts["check:quick"],
        check: scripts.check,
        "hooks:install": scripts["hooks:install"],
        "check:lint": pass,
        "check:types": pass,
        "test:coverage": pass,
        "check:harness": pass,
        "check:dependencies": pass,
        "test:e2e": pass,
      },
    }),
  );
  writeFileSync(path.join(repo, ".gitignore"), ".env\n");
  succeeds(repo, "git", "init", "--initial-branch=main", "--template=");
  succeeds(repo, "git", "config", "user.name", "Harness test");
  succeeds(repo, "git", "config", "user.email", "harness@example.invalid");
  succeeds(repo, "git", "add", ".");
  succeeds(repo, "git", "commit", "--no-verify", "-m", "Clean fixture");
  succeeds(repo, "git", "init", "--bare", sink);
  succeeds(repo, "git", "remote", "add", "origin", sink);
  rejects(repo, "node", ["scripts/verify-hooks.mjs"], /ENOENT|EACCES/);
  succeeds(repo, "npm", "run", "hooks:install");
  return { repo, sink };
}

// Generate the previously missed pattern at runtime, never as a stored key.
function credential() {
  return [
    "sk",
    "abcdefghijklmnopqrstuvwxyz" + randomBytes(8).toString("hex"),
  ].join("-");
}

test("secret scanning, installed Git hooks and agent completion reject the regression", (t) => {
  const { repo, sink } = fixture(t);
  const file = path.join(repo, "audit.txt");
  const dotenv = path.join(repo, ".env");
  const clean = succeeds(repo, "git", "rev-parse", "HEAD");
  succeeds(repo, "npm", "run", "check:secrets");
  succeeds(repo, "git", "push", "--dry-run", "origin", "HEAD:refs/heads/clean");

  // Seed a second local remote with the clean baseline before generating any
  // credentials. Git can otherwise treat its first push as entirely new files.
  const historySink = path.join(path.dirname(sink), "history.git");
  succeeds(repo, "git", "init", "--bare", historySink);
  succeeds(
    repo,
    "git",
    "--git-dir",
    historySink,
    "fetch",
    repo,
    "HEAD:refs/heads/main",
  );
  succeeds(repo, "git", "remote", "add", "history", historySink);
  succeeds(repo, "git", "fetch", "history");
  succeeds(repo, "git", "branch", "--set-upstream-to=history/main");
  succeeds(
    repo,
    "git",
    "commit",
    "--allow-empty",
    "--no-verify",
    "-m",
    "Empty fixture commit",
  );
  const original = succeeds(repo, "git", "rev-parse", "HEAD");
  writeFileSync(file, "Uncommitted fixture change\n");
  rejects(
    repo,
    "git",
    ["push", "--dry-run", "history", "HEAD:refs/heads/main"],
    /requires a clean checkout/,
  );
  rmSync(file);
  succeeds(repo, "git", "push", "--dry-run", "history", "HEAD:refs/heads/main");

  assert.deepEqual(
    configuredHook(repo, "cursor", "stop", {
      status: "completed",
      loop_count: 0,
    }),
    {},
  );

  // Verify the original provider rules independently of the supplemental rule.
  const providerCredential = ["ghp", randomBytes(18).toString("hex")].join("_");
  writeFileSync(file, `token = "${providerCredential}"\n`);
  succeeds(repo, "git", "add", "audit.txt");
  rejects(repo, "git", ["commit", "-m", "Provider credential"], /leaks found/i);
  assert.equal(succeeds(repo, "git", "rev-parse", "HEAD"), original);
  succeeds(repo, "git", "restore", "--staged", "audit.txt");
  rmSync(file);

  writeFileSync(dotenv, `API_KEY="${credential()}"\n`);
  succeeds(repo, "npm", "run", "check:secrets");
  succeeds(repo, "git", "add", "-f", ".env");
  rejects(
    repo,
    "git",
    ["commit", "-m", "Force-staged environment"],
    /leaks found/i,
  );
  assert.equal(succeeds(repo, "git", "rev-parse", "HEAD"), original);
  succeeds(repo, "git", "restore", "--staged", ".env");
  rmSync(dotenv);

  writeFileSync(file, `apiKey = "${credential()}"\n`);
  rejects(repo, "npm", ["run", "check:secrets"], /leaks found/i);
  succeeds(repo, "git", "add", "audit.txt");
  rejects(
    repo,
    "git",
    ["commit", "-m", "Synthetic credential"],
    /leaks found/i,
  );
  assert.equal(succeeds(repo, "git", "rev-parse", "HEAD"), original);
  // Simulate a bypassed pre-commit hook exclusively inside the fixture.
  succeeds(repo, "git", "commit", "--no-verify", "-m", "Synthetic credential");
  const secretCommit = succeeds(repo, "git", "rev-parse", "HEAD");
  rejects(
    repo,
    "git",
    ["push", "--dry-run", "origin", "HEAD:refs/heads/audit"],
    /leaks found/i,
  );
  assert.match(
    succeeds(repo, "git", "--git-dir", sink, "count-objects", "-v"),
    /^count: 0\n/m,
  );
  rmSync(file);
  succeeds(repo, "git", "add", "-u");
  succeeds(
    repo,
    "git",
    "commit",
    "--no-verify",
    "-m",
    "Remove fixture credential",
  );
  rejects(repo, "npm", ["run", "check:secrets"], /leaks found/i);
  rejects(
    repo,
    "git",
    ["push", "--dry-run", "history", "HEAD:refs/heads/main"],
    /leaks found/i,
  );
  assert.equal(
    succeeds(
      repo,
      "git",
      "--git-dir",
      historySink,
      "rev-parse",
      "refs/heads/main",
    ),
    clean,
  );
  const transferred = run(repo, "git", [
    "--git-dir",
    historySink,
    "cat-file",
    "-e",
    secretCommit,
  ]);
  assert.notEqual(
    transferred.code,
    0,
    "The dry run transferred a synthetic credential commit",
  );

  for (const [agent, event, input, field] of [
    [
      "cursor",
      "stop",
      { status: "completed", loop_count: 0 },
      "followup_message",
    ],
    ["codex", "Stop", { stop_hook_active: false }, "reason"],
  ]) {
    const response = configuredHook(repo, agent, event, input);
    assert.match(response[field], /check:quick failed/);
  }
  assert.deepEqual(
    configuredHook(repo, "cursor", "stop", {
      status: "completed",
      loop_count: 1,
    }),
    {},
  );
  assert.deepEqual(
    configuredHook(repo, "codex", "Stop", { stop_hook_active: true }),
    {},
  );
});

test("secret scanning fails closed when Gitleaks is unavailable", () => {
  const result = spawnSync(
    process.execPath,
    ["scripts/check-secrets.mjs", "staged"],
    {
      cwd: root,
      env: { ...env, PATH: "" },
      encoding: "utf8",
    },
  );
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Could not run Gitleaks/);
});

test("agent environment hooks block direct file edits and explicit shell writes", (t) => {
  const { repo } = fixture(t);
  const event = {
    tool_name: "Write",
    tool_input: { file_path: "backend/.env" },
  };
  const cursor = configuredHook(repo, "cursor", "preToolUse", event);
  assert.equal(cursor.permission, "deny");
  const codex = configuredHook(repo, "codex", "PreToolUse", {
    tool_name: "apply_patch",
    tool_input: { command: "*** Add File: .env\n+VALUE=placeholder" },
  });
  assert.equal(codex.hookSpecificOutput.permissionDecision, "deny");
  const shell = configuredHook(repo, "cursor", "preToolUse", {
    tool_name: "Shell",
    tool_input: { command: "echo VALUE=placeholder > .env" },
  });
  assert.equal(shell.permission, "deny");
  const allowed = configuredHook(repo, "cursor", "preToolUse", {
    tool_name: "Write",
    tool_input: { file_path: ".env.example" },
  });
  assert.equal(allowed.permission, "allow");
});

test("frontend and backend security lint reject injection-prone code", () => {
  const frontend = run(
    path.join(root, "frontend"),
    "eslint",
    ["--stdin", "--stdin-filename", "src/audit.ts"],
    "export const audit = (value: string) => eval(value);\n",
  );
  assert.notEqual(frontend.code, 0, frontend.output);
  assert.match(frontend.output, /no-eval/);
  const backend = run(
    root,
    "uv",
    [
      "run",
      "ruff",
      "check",
      "--select",
      "S",
      "--stdin-filename",
      "backend/app/audit.py",
      "-",
    ],
    "import subprocess\n\ndef audit(command: str) -> None:\n    subprocess.run(command, shell=True, check=True)\n",
  );
  assert.notEqual(backend.code, 0, backend.output);
  assert.match(backend.output, /S602/);
});
