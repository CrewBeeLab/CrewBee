import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { root } from "./pack.mjs";
import { hostVersions } from "./release-plan.mjs";

const summaryFile = path.resolve(process.argv[2] ?? path.join(root, ".artifacts/release/summary.json"));
for (const version of hostVersions) {
  const result = spawnSync(process.execPath, [path.join(root, "scripts/harnesses/opencode/host-smoke.mjs"), version, "--summary", summaryFile], {
    cwd: root, stdio: "inherit", windowsHide: true, timeout: 12 * 60_000,
  });
  assert.equal(result.status, 0, `OpenCode ${version} loading failed: ${result.error ?? result.signal ?? result.status}`);
}
