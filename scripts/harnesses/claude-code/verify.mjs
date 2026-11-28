import { spawnSync } from "node:child_process";
import path from "node:path";
import { writeFileSync } from "node:fs";
import { root } from "./build.mjs";
import { packTeam } from "./pack.mjs";
import { smokeArchive } from "./smoke.mjs";
for (const args of [["node_modules/typescript/bin/tsc", "-p", "scripts/harnesses/claude-code/tsconfig.json"], ["--test", "tests/harnesses/claude-code/adapter.test.mjs"]]) {
  const result = spawnSync(process.execPath, args, { windowsHide: true, cwd: root, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const packed = await packTeam(path.join(root, "integrations/claude-code/example-team"));
const smoke = smokeArchive(packed.archive, packed.sha256);
export const result = { ...packed, smoke };
// Unique receipt; never mutate another session's output or global configuration.
writeFileSync(path.join(path.dirname(packed.archive), "verification.json"), JSON.stringify(result, null, 2) + "\n", { flag: "wx" });
console.log(JSON.stringify(result, null, 2));
