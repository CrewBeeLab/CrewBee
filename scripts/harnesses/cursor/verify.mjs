import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../../", import.meta.url));
for (const args of [
  ["node_modules/typescript/bin/tsc", "-p", "integrations/cursor/tsconfig.json"],
  ["scripts/harnesses/cursor/build.mjs"],
  ["--test", "tests/harnesses/cursor/adapter.test.mjs", "tests/harnesses/cursor/marketplace-release.test.mjs"],
]) {
  const result = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log(`Cursor checks passed; outputs isolated under ${path.join(".artifacts", "harnesses", "cursor")}.`);
