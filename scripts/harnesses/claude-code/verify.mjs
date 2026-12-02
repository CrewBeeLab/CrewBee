import { spawnSync } from "node:child_process";
import path from "node:path";
import { appendFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { root } from "./build.mjs";
import { packTeam } from "./pack.mjs";
import { smokeArchive } from "./smoke.mjs";
import { buildDistribution } from "./distribution.mjs";
const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");
for (const args of [[tsc, "-p", "scripts/harnesses/claude-code/tsconfig.json"], ["--test", "tests/harnesses/claude-code/adapter.test.mjs", "tests/harnesses/claude-code/distribution.test.mjs"]]) {
  const result = spawnSync(process.execPath, args, { windowsHide: true, cwd: root, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const packed = await packTeam(path.join(root, "integrations/claude-code/example-team"));
const smoke = smokeArchive(packed.archive, packed.sha256);
const distribution = await buildDistribution(packed);
export const result = { ...packed, smoke, distribution };
// Unique receipt; never mutate another session's output or global configuration.
const verification = path.join(path.dirname(packed.archive), "verification.json");
const relative = file => path.relative(root, file).split(path.sep).join("/");
writeFileSync(verification, JSON.stringify({
  ...packed,
  smoke,
  distribution: { version: distribution.version, zip: distribution.zip, sha256: distribution.sha256, nativeVerified: distribution.nativeVerified },
  archive: path.basename(packed.archive),
  plugin: path.basename(packed.plugin),
  ...(process.env.GITHUB_SHA ? { revision: process.env.GITHUB_SHA } : {}),
}, null, 2) + "\n", { flag: "wx" });
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, [
    `archive=${relative(packed.archive)}`,
    `checksum=${relative(packed.archive + ".sha256")}`,
    `verification=${relative(verification)}`,
    `distribution=${relative(distribution.directory)}`,
    "",
  ].join("\n"));
}
console.log(JSON.stringify(result, null, 2));
