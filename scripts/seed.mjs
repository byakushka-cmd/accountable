import { spawn } from "node:child_process";
import readline from "node:readline";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

rl.question("This will replace all data with the sample set. Type yes to continue: ", (answer) => {
  rl.close();
  if (answer.trim() !== "yes") {
    console.log("Seed cancelled.");
    process.exit(1);
  }
  const child = spawn("uv", ["run", "python", "-m", "app.seed"], { stdio: "inherit" });
  child.on("exit", (code) => process.exit(code ?? 1));
});
