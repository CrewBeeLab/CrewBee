import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../../../scripts/harnesses/opencode/g3-entry.mjs", import.meta.url));
for (const flags of [[], ["--provider-ready"], ["--allow-model-request"]]) {
  test(`G3 refuses model execution without both explicit declarations: ${flags.join(" ") || "none"}`, () => {
    // A deliberately nonexistent path proves rejection precedes profile reads/host startup.
    const result = spawnSync(process.execPath, [script, "run", "missing-g3-experiment", ...flags], { encoding: "utf8", windowsHide: true, timeout: 5_000 });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Run requires/);
    assert.doesNotMatch(result.stderr, /ENOENT|realpath/);
  });
}
