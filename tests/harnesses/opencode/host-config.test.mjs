import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHostSmokeConfig } from "../../../scripts/harnesses/opencode/host-config.mjs";

test("V2 smoke uses a host-recognized local directory URL rather than npm file: syntax", () => {
  const candidate = path.resolve("fixture package", "中文 #100%", "package");
  const reference = createHostSmokeConfig(2, candidate).plugins[0].package;
  // Official v2.4.2 ConfigPluginSource only converts targets starting with file://.
  assert.ok(reference.startsWith("file://"));
  assert.equal(fileURLToPath(reference), candidate);
  assert.equal(new URL(reference).hash, "");
  assert.equal(new URL(reference).search, "");
  assert.ok(!`file:${candidate.replaceAll("\\", "/")}`.startsWith("file://"), "Regression control must reproduce the old unrecognized reference");
});

test("V1 smoke preserves the single bundled plugin file entry", () => {
  const candidate = path.resolve("fixture package", "package");
  const config = createHostSmokeConfig(1, candidate);
  assert.deepEqual(Object.keys(config), ["plugin"]);
  assert.equal(config.plugin.length, 1);
  assert.equal(fileURLToPath(config.plugin[0]), path.join(candidate, "dist/opencode-plugin.mjs"));
});

test("unsupported host majors fail before a smoke config is produced", () => {
  assert.throws(() => createHostSmokeConfig(3, path.resolve("package")), /Expected host major/);
});
