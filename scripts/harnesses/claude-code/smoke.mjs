import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, mkdtempSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { parse } from "yaml";
import { root } from "./build.mjs";
export function smokePlugin(plugin) {
  const json = name => JSON.parse(readFileSync(path.join(plugin, name), "utf8"));
  const sums = json("checksums.json");
  for (const [name, expected] of Object.entries(sums)) {
    assert(!name.includes("..") && !path.isAbsolute(name));
    assert.equal(createHash("sha256").update(readFileSync(path.join(plugin, name))).digest("hex"), expected, name);
  }
  const manifest = json(".claude-plugin/plugin.json");
  const policy = json("crewbee-policy.json");
  assert.equal(manifest.name, policy.pluginName);
  const agentFiles = readdirSync(path.join(plugin, "agents"));
  assert.equal(agentFiles.length, Object.keys(policy.roles).length);
  for (const file of agentFiles) {
    const text = readFileSync(path.join(plugin, "agents", file), "utf8");
    const fm = parse(text.split("---")[1]);
    assert.deepEqual(Object.keys(fm).sort(), ["description", "model", "name", "tools"]);
    assert.deepEqual(fm.tools, policy.roles[`${manifest.name}:${fm.name}`].tools);
  }
  const call = event => spawnSync(process.execPath, [path.join(plugin, "scripts/guard.mjs")], { windowsHide: true, input: JSON.stringify(event), encoding: "utf8", env: { ...process.env, CLAUDE_PLUGIN_ROOT: plugin } });
  const denied = call({ hook_event_name: "PreToolUse", agent_type: policy.leader, tool_name: "Agent", tool_input: { subagent_type: "Explore" } });
  assert.equal(denied.status, 0, denied.stderr);
  assert.equal(JSON.parse(denied.stdout).hookSpecificOutput.permissionDecision, "deny");
  const permitted = call({ hook_event_name: "PreToolUse", agent_type: policy.leader, tool_name: "Read", tool_input: {} });
  assert.equal(permitted.status, 0, permitted.stderr);
  assert.deepEqual(JSON.parse(permitted.stdout), {});
  return { kind: "offline-package-smoke", agents: agentFiles.length, files: Object.keys(sums).length, hostValidated: false };
}
export function smokeArchive(archive, expectedDigest) {
  assert.equal(createHash("sha256").update(readFileSync(archive)).digest("hex"), expectedDigest);
  const listing = spawnSync("tar", ["-tzf", archive], { windowsHide: true, encoding: "utf8" });
  assert.equal(listing.status, 0, listing.stderr);
  const names = listing.stdout.trim().split(/\r?\n/);
  assert(names.every(n => !n.startsWith("/") && !n.split("/").includes("..")));
  const parent = path.join(root, ".artifacts/harnesses/claude-code");
  mkdirSync(parent, { recursive: true });
  const extracted = mkdtempSync(path.join(parent, "smoke-"));
  const result = spawnSync("tar", ["-xzf", archive, "-C", extracted], { windowsHide: true, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  const entries = readdirSync(extracted);
  assert.equal(entries.length, 1);
  assert(statSync(path.join(extracted, entries[0])).isDirectory());
  return smokePlugin(path.join(extracted, entries[0]));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) throw new Error("Usage: node smoke.mjs <generated-plugin-directory>");
  console.log(JSON.stringify(smokePlugin(path.resolve(process.argv[2])), null, 2));
}
