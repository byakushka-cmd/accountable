import { execFileSync } from "node:child_process";
import { accessSync, constants } from "node:fs";

for (const name of ["pre-commit", "pre-push"]) {
  const file = execFileSync(
    "git",
    ["rev-parse", "--git-path", `hooks/${name}`],
    {
      encoding: "utf8",
    },
  ).trim();
  accessSync(file, constants.X_OK);
  console.log(`Installed ${name}: ${file}`);
}
