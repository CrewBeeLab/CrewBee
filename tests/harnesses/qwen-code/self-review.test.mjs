import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, cpSync, existsSync, symlinkSync } from "node:fs";
import { resolve, join } from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { projectQwenTeam } from "../../../.artifacts/harnesses/qwen-code/build/adapters/qwen-code/index.mjs";
import { loadTeamDefinitionFromDirectoryWithIssues as load } from "../../../.artifacts/harnesses/qwen-code/build/agent-teams/filesystem.mjs";
import { writePackage } from "../../../scripts/harnesses/qwen-code/package-output.mjs";
import { recordBuild, assertCurrentBuild } from "../../../scripts/harnesses/qwen-code/build-state.mjs";

const source = resolve("integrations/qwen-code/teams/inspection-team");
const binding = JSON.parse(readFileSync("integrations/qwen-code/inspection.binding.json", "utf8"));
const parent = mkdtempSync(resolve(".artifacts/harnesses/qwen-code/self-review-"));
const fixture = () => load(source, process.cwd(), { strictBody: true }).team;
const project = () => projectQwenTeam(fixture(), binding);

test("strict sample preserves body, unknown content and manifest governance; leader can delegate", () => {
  assert.deepEqual(load(source, process.cwd(), { strictBody: true }).issues, []);
  const team = fixture();
  team.manifest.audit_note = "MANIFEST-CUSTOM-73";
  team.agents[1].extraSections.custom_probe = "ROLE-CUSTOM-83";
  const p = projectQwenTeam(team, binding);
  const leader = p.files["commands/crewbee/inspection-team.md"];
  assert.match(leader, /As owner, delegate/);
  assert.doesNotMatch(leader, /Members do not delegate\. Ask the owner/);
  assert.match(leader, /MANIFEST-CUSTOM-73/);
  assert.match(leader, /forbiddenActions/);
  for (const id of p.contract.members) {
    assert.match(p.files[`agents/${id}.md`], /Return evidence that the owner and independent reviewer can verify/);
    assert.match(p.files[`agents/${id}.md`], /Members do not delegate/);
  }
  assert.ok(Object.values(p.files).some(content => content.includes("ROLE-CUSTOM-83")));
});

test("duplicate source IDs and per-edge runtime changes are rejected", () => {
  const duplicate = fixture(); duplicate.agents.push(structuredClone(duplicate.agents[0]));
  assert.throws(() => projectQwenTeam(duplicate, binding), /Duplicate source Agent id/);
  const team = fixture();
  team.agents[0].collaboration.defaultConsults.push({agentRef: "reviewer", description: "Restricted edge",
    runtimeConfig: {requestedTools: ["read"], permission: []}});
  assert.throws(() => projectQwenTeam(team, binding), /per-edge runtime/);
});

test("CLI rejects unstructured body before creating any output", () => {
  const input = join(parent, "invalid-body"); cpSync(source, input, {recursive: true});
  const agent = join(input, "explorer.agent.md");
  writeFileSync(agent, readFileSync(agent, "utf8").replace("## Evidence guidance", "Unstructured preamble"));
  const out = join(parent, "invalid-body-output");
  const result = spawnSync(process.execPath, ["scripts/harnesses/qwen-code/package.mjs", "--team", input,
    "--binding", "integrations/qwen-code/inspection.binding.json", "--out", out], {encoding: "utf8", windowsHide: true});
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Incomplete Team.*outside ## sections/s);
  assert.equal(existsSync(out), false);
});

test("failed tar never exposes a final archive or install directory", () => {
  const out = join(parent, "failed-tar");
  assert.throws(() => writePackage(project(), out, {runTar: (_exe, args) => {
    writeFileSync(args[1], "TRUNCATED"); return {status: 2};
  }}), /tar packaging failed/);
  assert.equal(existsSync(join(out, "crewbee-qwen-code.tar.gz")), false);
  assert.equal(existsSync(join(out, "archive.sha256")), false);
  assert.equal(existsSync(join(out, "extension")), false);
  assert.equal(existsSync(join(out, "crewbee-qwen-code.tar.gz.partial")), true);
});

test("archive contains only projected files and refuses existing output", () => {
  const out = join(parent, "success"); const p = project();
  writePackage(p, out);
  const archive = join(out, "crewbee-qwen-code.tar.gz");
  const list = spawnSync("tar", ["-tzf", archive], {encoding: "utf8", windowsHide: true});
  assert.equal(list.status, 0, list.stderr);
  assert.deepEqual(list.stdout.trim().split(/\r?\n/).sort(), [...Object.keys(p.files), "LICENSE", "checksums.json"].sort());
  const installedLicense = readFileSync(join(out, "extension", "LICENSE"));
  assert.deepEqual(installedLicense, readFileSync("LICENSE"));
  const checksums = JSON.parse(readFileSync(join(out, "extension", "checksums.json"), "utf8"));
  assert.equal(checksums.LICENSE, createHash("sha256").update(installedLicense).digest("hex"));
  const bytes = readFileSync(archive);
  assert.equal(readFileSync(join(out, "archive.sha256"), "utf8").trim(), createHash("sha256").update(bytes).digest("hex"));
  assert.throws(() => writePackage(p, out), /EEXIST/);
  assert.deepEqual(readFileSync(archive), bytes);
  const bad = project(); bad.files["../escape.txt"] = "do not write";
  assert.throws(() => writePackage(bad, join(parent, "bad-name")), /Unexpected projection filename/);
  assert.equal(existsSync(join(parent, "bad-name")), false);
});

test("linked output ancestors are rejected without touching target", (t) => {
  const target = join(parent, "link-target"); mkdirSync(target);
  const link = join(parent, "output-link");
  try { symlinkSync(target, link, process.platform === "win32" ? "junction" : "dir"); }
  catch (error) { if (error.code === "EPERM") return t.skip("symlink permission unavailable"); throw error; }
  assert.throws(() => writePackage(project(), join(link, "release")), /Linked output path/);
  assert.equal(existsSync(join(target, "release")), false);
});

test("build provenance detects source and emitted bundle drift", () => {
  // Run only the provenance helper against synthetic files, never mutate repository source.
  const root = join(parent, "provenance"); mkdirSync(root);
  const previous = process.cwd();
  try {
    process.chdir(root);
    for (const file of ["input.ts", "output.mjs", "scripts/harnesses/qwen-code/build.mjs",
      "scripts/harnesses/qwen-code/build-state.mjs", "package.json", "package-lock.json", "tsconfig.base.json"]) {
      mkdirSync(resolve(file, ".."), {recursive: true}); writeFileSync(file, "v1");
    }
    mkdirSync(".artifacts/harnesses/qwen-code/build", {recursive: true});
    recordBuild({inputs: {"input.ts": {}}, outputs: {"output.mjs": {}}});
    assertCurrentBuild(); writeFileSync("input.ts", "v2");
    assert.throws(assertCurrentBuild, /Stale Qwen build: input.ts/);
    writeFileSync("input.ts", "v1"); writeFileSync("output.mjs", "v2");
    assert.throws(assertCurrentBuild, /Stale Qwen build: output.mjs/);
  } finally { process.chdir(previous); }
});
