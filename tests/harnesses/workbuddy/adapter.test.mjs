import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, cpSync, existsSync, symlinkSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { buildAdapter, repoRoot, outputRoot } from "../../../scripts/harnesses/workbuddy/build.mjs";
import { writePackage, verifyPackage, placeholderAvatar, validateAvatar } from "../../../scripts/harnesses/workbuddy/artifacts.mjs";
import { pack, parseArgs } from "../../../scripts/harnesses/workbuddy/pack.mjs";
import { releasePreflight } from "../../../scripts/harnesses/workbuddy/preflight.mjs";

const require = createRequire(import.meta.url);
const adapter = require(await buildAdapter());
const metadata = JSON.parse(readFileSync(path.join(repoRoot, "integrations/workbuddy/metadata.example.json"), "utf8"));
const template = path.join(repoRoot, "templates/teams/general-team");
const team = () => adapter.loadWorkBuddyTeam({ teamDir: template });
const preview = (value = team(), meta = metadata) => adapter.projectWorkBuddyTeam({ team: value, metadata: meta, mode: "preview" });
mkdirSync(path.join(outputRoot, "tests"), { recursive: true });
const temp = () => mkdtempSync(path.join(outputRoot, "tests", "case-"));

test("native package identity, roster, prompts and shared rules are coherent", () => {
  const result = preview();
  const manifest = JSON.parse(result.files[".codebuddy-plugin/plugin.json"]);
  assert.equal(manifest.expertType, "team");
  assert.equal(manifest.agentName, "crewbee-general-team-lead");
  assert.equal(JSON.parse(result.files["settings.json"]).agent, manifest.agentName);
  assert.equal(manifest.members.length, team().agents.length);
  assert.deepEqual(manifest.profession, manifest.displayName);
  assert.deepEqual(manifest.defaultInitPrompt, manifest.quickPrompts[0]);
  const leader = result.files[`agents/${manifest.agentName}.md`];
  assert.match(leader, /TeamCreate/);
  assert.match(leader, /Unique Heuristics/);
  assert.match(leader, /Team Contract/);
  assert.match(leader, /independent review/);
  for (const name of manifest.agents) assert.ok(result.files[name.slice(2)]);
  assert.ok(!JSON.stringify(result.files).includes(repoRoot));
});
test("strict mode blocks permission loss and preview records it", () => {
  assert.throws(() => adapter.projectWorkBuddyTeam({ team: team(), metadata }), /PERMISSION_NOT_ENFORCEABLE/);
  assert.ok(preview().diagnostics.some((d) => d.code === "PERMISSION_NOT_ENFORCEABLE"));
});
test("strict projection works with explicit system-assigned permission intent", () => {
  const input = team();
  // Contract fixture only: deliberately author a host-assigned Team, not a migration workaround.
  delete input.manifest.agentRuntime;
  for (const agent of input.agents) {
    agent.runtimeConfig.permission = [{ permission: "*", pattern: "*", action: "allow" }];
    delete agent.runtimeConfig.instructions;
  }
  const result = adapter.projectWorkBuddyTeam({ team: input, metadata });
  assert.equal(result.mode, "strict");
  assert.ok(!result.diagnostics.some((d) => d.severity === "error"));
  assert.equal(JSON.parse(result.files["crewbee-projection.json"]).hostVerified, false);
});
test("unsupported models, peer routing, runtime and edge bindings are never silently applied", () => {
  const input = adapter.loadWorkBuddyTeam({ embedded: "coding-team" });
  input.agents[0].runtimeConfig.hooks = "custom-hook";
  const binding = input.agents[0].collaboration.defaultConsults[0];
  input.agents[0].collaboration.defaultConsults[0] = { agentRef: typeof binding === "string" ? binding : binding.agentRef, description: "edge", runtimeConfig: { hooks: "edge-hook" } };
  const result = preview(input, { ...metadata, routing: "member-direct" });
  for (const code of ["MODEL_MAPPING_UNSUPPORTED", "MEMBER_DIRECT_UNVERIFIED", "RUNTIME_BINDING_UNSUPPORTED", "EDGE_RUNTIME_UNSUPPORTED"]) assert.ok(result.diagnostics.some((d) => d.code === code), code);
});
test("invalid identifiers, incomplete metadata and duplicate roles fail", () => {
  assert.throws(() => adapter.projectWorkBuddyTeam({ team: team(), metadata, mode: "typo" }), /Invalid WorkBuddy projection mode/);
  assert.throws(() => preview(team(), { ...metadata, name: "../bad" }));
  assert.throws(() => preview(team(), { ...metadata, tags: [] }));
  assert.throws(() => preview(team(), { ...metadata, tools: ["Write"] }));
  const input = team(); input.agents.push(input.agents[0]);
  assert.throws(() => preview(input), /Duplicate/);
});
test("unknown delegation targets fail even in preview mode", () => {
  const input = team(); input.agents[0].collaboration.defaultConsults.push("external-team-agent");
  assert.throws(() => preview(input), /unknown collaboration target/);
});
test("native identity aliases are used in all structured collaboration bindings", () => {
  const result = preview();
  for (const [id, native] of Object.entries(result.agentIds)) {
    assert.ok(native.startsWith(metadata.name));
    assert.ok(result.files[`agents/${native}.md`]);
    assert.ok(id !== native);
  }
});
test("custom copied assets load precisely and invalid profiles cannot be silently omitted", () => {
  const dir = path.join(temp(), "my-team"); cpSync(template, dir, { recursive: true });
  const file = path.join(dir, "general-leader.agent.md");
  writeFileSync(file, readFileSync(file, "utf8") + "\n## Custom Check\nKeep my custom acceptance marker.\n");
  const custom = preview(adapter.loadWorkBuddyTeam({ teamDir: dir }));
  assert.notEqual(custom.sourceHash, preview().sourceHash);
  assert.match(custom.files["agents/crewbee-general-team-lead.md"], /custom acceptance marker/);
  writeFileSync(path.join(dir, "broken.agent.md"), "---\nmetadata: [\n---\n");
  assert.throws(() => adapter.loadWorkBuddyTeam({ teamDir: dir }), /Incomplete Team load/);
});
test("package verification checks checksums, required native entries and PNGs", () => {
  const dir = path.join(temp(), "package");
  const report = writePackage(preview(), dir);
  assert.ok(report.fileCount > 10);
  assert.equal(report.projection.placeholderAvatars, true);
  assert.throws(() => writePackage(preview(), dir), /EEXIST/);
  assert.deepEqual(verifyPackage(dir), report);
  writeFileSync(path.join(dir, "settings.json"), "{}");
  assert.throws(() => verifyPackage(dir), /Checksum mismatch/);
  assert.throws(() => validateAvatar(Buffer.alloc(30)), /Avatar/);
  validateAvatar(placeholderAvatar("test"));
});
test("package inventory refuses extra files and traversal", () => {
  const dir = path.join(temp(), "package"); writePackage(preview(), dir);
  writeFileSync(path.join(dir, "unexpected.txt"), "unexpected");
  assert.throws(() => verifyPackage(dir), /inventory/);
  const p = preview(); p.files["../escape.txt"] = "bad";
  const destination = path.join(temp(), "package");
  assert.throws(() => writePackage(p, destination), /Unsafe package path/);
  assert.equal(existsSync(destination), false);
});
test("preflight blocks preview, placeholder artwork/identity and missing host evidence", () => {
  const dir = path.join(temp(), "package"); writePackage(preview(), dir);
  const result = releasePreflight(dir);
  assert.equal(result.publishable, false);
  for (const blocker of ["preview-package", "placeholder-artwork", "placeholder-author", "missing-matching-host-evidence", "unresolved-capabilities"]) assert.ok(result.blockers.includes(blocker));
  const command = spawnSync(process.execPath, [path.join(repoRoot, "scripts/harnesses/workbuddy/preflight.mjs"), dir], { encoding: "utf8" });
  assert.equal(command.status, 2);
});
test("copy command creates an editable sibling and refuses overwrite/nesting", () => {
  const source = path.join(temp(), "source"); cpSync(template, source, { recursive: true });
  const target = path.join(path.dirname(source), "custom");
  const script = path.join(repoRoot, "scripts/harnesses/workbuddy/copy-team.mjs");
  const run = (destination) => spawnSync(process.execPath, [script, source, destination], { encoding: "utf8" });
  const copied = run(target);
  assert.equal(copied.status, 0, copied.stderr);
  assert.notEqual(run(target).status, 0);
  assert.notEqual(run(path.join(source, "nested")).status, 0);
  assert.ok(existsSync(path.join(target, "team.manifest.yaml")));
});
test("copy command rejects nesting through a linked parent without modifying the source", (t) => {
  const parent = temp();
  const source = path.join(parent, "source");
  mkdirSync(source);
  writeFileSync(path.join(source, "custom.txt"), "user-owned fixture");
  const alias = path.join(parent, "alias");
  try { symlinkSync(source, alias, process.platform === "win32" ? "junction" : "dir"); }
  catch (error) { if (error.code === "EPERM") return t.skip("Directory links unavailable"); throw error; }
  const result = spawnSync(process.execPath, [path.join(repoRoot, "scripts/harnesses/workbuddy/copy-team.mjs"), source, path.join(alias, "nested")], { encoding: "utf8", timeout: 5000 });
  assert.equal(result.error, undefined);
  assert.notEqual(result.status, 0);
  assert.deepEqual(readdirSync(source), ["custom.txt"]);
  assert.equal(readFileSync(path.join(source, "custom.txt"), "utf8"), "user-owned fixture");
  assert.match(result.stderr, /Destination must be outside source/);
});
test("pack CLI rejects misspelled and duplicate flags", () => {
  assert.throws(() => parseArgs(["--team-dir", template, "--metadata", "m", "--mode", "preveiw"]));
  assert.throws(() => parseArgs(["--embedded", "coding-team", "--team-dir", template, "--metadata", "m"]));
  assert.throws(() => parseArgs(["--metadata", "a", "--metadata", "b"]));
});
test("deterministic ZIP packages verify using isolated output directories", async () => {
  const options = { "team-dir": template, metadata: path.join(repoRoot, "integrations/workbuddy/metadata.example.json"), mode: "preview" };
  const first = await pack(options); const second = await pack(options);
  assert.equal(first.sha256, second.sha256);
  assert.equal(first.hostVerified, false);
  const checked = spawnSync("python", ["-c", "import zipfile,sys; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; assert any(n.endswith('/settings.json') for n in z.namelist()); assert not any('..' in n.split('/') for n in z.namelist()); print(len(z.namelist()))", first.archive], { encoding: "utf8" });
  assert.equal(checked.status, 0, checked.stderr);
  assert.equal(Number(checked.stdout.trim()), first.fileCount);
});
