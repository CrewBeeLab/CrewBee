import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** V2 recognizes file:// URLs as local directories, not npm-style file: specs. */
export function createHostSmokeConfig(major, candidate) {
  assert.ok(major === 1 || major === 2, "Expected host major 1 or 2");
  return major === 1
    ? { plugin: [pathToFileURL(path.join(candidate, "dist/opencode-plugin.mjs")).href] }
    : { plugins: [{ package: pathToFileURL(candidate).href }] };
}
