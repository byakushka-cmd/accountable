import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkgPath = require.resolve("@typescript/native/package.json", { paths: [root] });
const tsc = path.join(path.dirname(pkgPath), "bin", "tsc");
const result = spawnSync(process.execPath, [tsc, ...process.argv.slice(2)], {
  stdio: "inherit",
  cwd: path.join(root, "frontend"),
});
process.exit(result.status ?? 1);
