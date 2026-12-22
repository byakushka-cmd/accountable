import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const mode = process.argv[2];
const event = JSON.parse(readFileSync(0, "utf8"));
const root = fileURLToPath(new URL("..", import.meta.url));
const message =
  "Local environment files may contain credentials. Ask the user to edit them directly.";

function isEnvPath(value) {
  if (typeof value !== "string") return false;
  const name = value.split(/[\\/]/).at(-1);
  return (
    name === ".env" || (name.startsWith(".env.") && name !== ".env.example")
  );
}

function editsEnv() {
  const tool = event.tool_name ?? "";
  const input = event.tool_input ?? {};
  if (/apply_patch/i.test(tool)) {
    const patch = input.command ?? input.patch ?? "";
    return patch.split("\n").some((line) => {
      const match = line.match(
        /^\*\*\* (?:Add File|Update File|Delete File|Move to): (.+)$/,
      );
      return match && isEnvPath(match[1]);
    });
  }
  if (/write|edit|delete|rename|move/i.test(tool)) {
    return [
      input.file_path,
      input.path,
      input.target_file,
      input.old_path,
      input.new_path,
      input.destination,
    ].some(isEnvPath);
  }
  if (/^(shell|bash|exec_command)$/i.test(tool)) {
    const command = input.command ?? input.cmd ?? "";
    const mentionsEnv =
      /(?:^|[\s/\\'"=<>])\.env(?:\.(?!example\b)[\w.-]+)?(?=$|[\s'";<>|&),])/m.test(
        command,
      );
    return (
      mentionsEnv &&
      /[<>]|\b(?:tee|touch|cp|mv|rm|sed|perl|python\d*|node|ruby|install|truncate)\b/.test(
        command,
      )
    );
  }
  return false;
}

function completion() {
  if (
    mode === "cursor-stop" &&
    (event.status !== "completed" || event.loop_count > 0)
  )
    return {};
  if (mode === "codex-stop" && event.stop_hook_active) return {};
  const result = spawnSync("npm", ["run", "check:quick"], {
    cwd: root,
    encoding: "utf8",
    timeout: 540_000,
    maxBuffer: 4 * 1024 * 1024,
    shell: process.platform === "win32",
  });
  if (result.status === 0) return {};
  const details = [result.error?.message, result.stdout, result.stderr]
    .filter(Boolean)
    .join("\n")
    .slice(-6000);
  const reason = `npm run check:quick failed. Fix the reported problems or tell the user what requires their action. Do not bypass the checks.\n${details}`;
  return mode === "cursor-stop"
    ? { followup_message: reason }
    : { decision: "block", reason };
}

let response;
if (mode === "cursor-env") {
  response = editsEnv()
    ? { permission: "deny", user_message: message, agent_message: message }
    : { permission: "allow" };
} else if (mode === "codex-env") {
  response = editsEnv()
    ? {
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "deny",
          permissionDecisionReason: message,
        },
      }
    : {};
} else if (mode === "cursor-stop" || mode === "codex-stop") {
  response = completion();
} else {
  throw new Error(`Unknown hook: ${mode}`);
}
console.log(JSON.stringify(response));
