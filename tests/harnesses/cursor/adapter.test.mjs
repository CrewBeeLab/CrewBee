import assert from "node:assert/strict";
import test from "node:test";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync, symlinkSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { parse } from "yaml";
import { loadCursorTeam, projectCursorTeam, sha256 } from "../../../.artifacts/harnesses/cursor/build/adapter.mjs";
import { writeProjection, readVerifiedProjection, installProject, planProjectInstall, copyTeam, safePath, writeNewFiles } from "../../../.artifacts/harnesses/cursor/build/files.mjs";

import { copyPackagedTemplate, createCheckedArchive, TEMPLATE_FILES } from "../../../scripts/harnesses/cursor/package-files.mjs";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const artifacts = path.join(root, ".artifacts/harnesses/cursor");
mkdirSync(artifacts, { recursive: true });
const temp = () => mkdtempSync(path.join(artifacts, "test-"));
const options = { constraintMode: "advisory", layout: "project" };
const coding = () => projectCursorTeam(loadCursorTeam(), options);
const frontmatter = text => parse(text.match(/^---\n([\s\S]*?)\n---/)[1]);

test("real embedded assets produce canonical native subagents, readonly and parent Team skill", () => {
  const result = coding();
  assert.equal(result.agents.length, 8);
  assert.equal(result.team.leader, "coding-leader");
  const reviewer = frontmatter(result.files[".cursor/agents/coding-reviewer.md"]);
  assert.equal(reviewer.readonly, true);
  assert.equal(reviewer.model, "inherit");
  assert.equal(frontmatter(result.files[".cursor/agents/coding-executor.md"]).readonly, false);
  assert.match(result.files[".cursor/skills/crewbee-coding-team/SKILL.md"], /parent Owner coding-leader/);
  assert.match(result.files[".cursor/agents/coding-reviewer.md"], /taskId/);
  assert.ok(result.diagnostics.some(d => d.agentId === "coding-reviewer" && d.code === "runtime-policy-not-enforced"));
  assert.equal(result.files["crewbee-source.json"].includes("teamReadme"), false);
});
test("projection is deterministic and never mutates Team input", () => {
  const input = loadCursorTeam();
  const before = JSON.stringify(input);
  assert.deepEqual(projectCursorTeam(input, options), projectCursorTeam(input, options));
  assert.equal(JSON.stringify(input), before);
});
test("strict mode and direct communication fail closed", () => {
  assert.throws(() => projectCursorTeam(loadCursorTeam()), /Strict Cursor projection refused/);
  assert.throws(() => projectCursorTeam(loadCursorTeam(), { ...options, communication: "direct-required" }), /cannot be satisfied/);
});
test("unknown options and unknown canonical overrides are rejected", () => {
  assert.throws(() => projectCursorTeam(loadCursorTeam(), { ...options, imaginaryFlag: true }));
  assert.throws(() => projectCursorTeam(loadCursorTeam(), { ...options, readonlyAgents: ["reviewer"] }), /Unknown canonical/);
  assert.throws(() => projectCursorTeam(loadCursorTeam(), { ...options, models: { "coding-reviewer": "x\nreadonly: false" } }));
});
test("invalid references, duplicates and unsafe Team ids are rejected", () => {
  const unknown = loadCursorTeam(); unknown.agents[0].collaboration.defaultConsults.push("ghost");
  assert.throws(() => projectCursorTeam(unknown, options));
  const duplicate = loadCursorTeam(); duplicate.agents.push(duplicate.agents[0]);
  assert.throws(() => projectCursorTeam(duplicate, options), /Duplicate/);
  const unsafe = loadCursorTeam(); unsafe.manifest.id = "../../escape";
  assert.throws(() => projectCursorTeam(unsafe, options));
});
test("file Team copy, customization, reload and prompt projection use the shared loader", () => {
  const target = path.join(temp(), "my-team");
  const template = path.join(root, "templates/teams/general-team");
  copyTeam(template, target);
  const file = path.join(target, "team.manifest.yaml");
  writeFileSync(file, readFileSync(file, "utf8").replace("name: General Team", "name: My Research Team"));
  const result = projectCursorTeam(loadCursorTeam(target), options);
  assert.equal(result.agents.length, 6);
  assert.match(result.files[".cursor/skills/crewbee-general-team/SKILL.md"], /My Research Team/);
  const preview = path.join(temp(), "custom-preview");
  writeProjection(preview, result);
  assert.equal(readVerifiedProjection(preview).metadata.team.id, "general-team");
  assert.throws(() => copyTeam(template, target), /must not exist/);
  writeFileSync(path.join(target, "broken.agent.md"), "not frontmatter");
  assert.throws(() => loadCursorTeam(target), /Team load issues/);
});
test("preview integrity detects changed files and preserves existing output", () => {
  const dir = path.join(temp(), "preview");
  writeProjection(dir, coding());
  assert.equal(readVerifiedProjection(dir).metadata.team.id, "coding-team");
  assert.throws(() => writeProjection(dir, coding()), /must not exist/);
  writeFileSync(path.join(dir, ".cursor/agents/coding-reviewer.md"), "modified");
  assert.throws(() => readVerifiedProjection(dir), /Projection drift/);
});
test("project install needs explicit advisory acknowledgement and is idempotent", () => {
  const dir = temp(), preview = path.join(dir, "preview"), project = path.join(dir, "project");
  writeProjection(preview, coding());
  assert.throws(() => installProject(preview, project), /accept-advisory/);
  assert.equal(existsSync(project), false);
  installProject(preview, project, true);
  installProject(preview, project, true);
  assert.ok(planProjectInstall(preview, project).plan.every(p => p.state === "unchanged"));
});
test("one conflict prevents all installation writes", () => {
  const dir = temp(), preview = path.join(dir, "preview"), project = path.join(dir, "project");
  writeProjection(preview, coding());
  mkdirSync(path.join(project, ".cursor/agents"), { recursive: true });
  const existing = path.join(project, ".cursor/agents/coding-reviewer.md");
  writeFileSync(existing, "user custom content");
  assert.throws(() => installProject(preview, project, true), /Install conflict/);
  assert.equal(readFileSync(existing, "utf8"), "user custom content");
  assert.equal(existsSync(path.join(project, ".cursor/agents/coding-executor.md")), false);
});
test("path traversal and symlinked configuration roots are refused", () => {
  const dir = temp();
  for (const bad of ["../escape", "/absolute", "C:/escape", ".cursor/../escape", ".cursor\\agents\\x"]) assert.throws(() => safePath(dir, bad));
  const outside = path.join(dir, "outside"), project = path.join(dir, "project");
  mkdirSync(outside); mkdirSync(project);
  symlinkSync(outside, path.join(project, ".cursor"), process.platform === "win32" ? "junction" : "dir");
  assert.throws(() => safePath(project, ".cursor/agents/x.md"), /Symlink/);
});
test("plugin paths, explicit model/background values and CLI no-credentials smoke", () => {
  const result = projectCursorTeam(loadCursorTeam(), { ...options, layout: "plugin", client: "cli", models: { "coding-reviewer": "inherit" }, backgroundAgents: ["coding-codebase-explorer"] });
  const manifest = JSON.parse(result.files[".cursor-plugin/plugin.json"]);
  assert.equal(manifest.agents, "./agents/");
  assert.equal(frontmatter(result.files["agents/coding-codebase-explorer.md"]).is_background, true);
  const cli = path.join(root, ".artifacts/harnesses/cursor/build/crewbee-cursor.mjs");
  assert.match(execFileSync(process.execPath, [cli, "--help"], { encoding: "utf8" }), /never launches models/);
});


test("self-review: explicit empty Team and unsectioned role body fail closed", () => {
  assert.throws(() => loadCursorTeam(""), /must not be empty/);
  const source = path.join(temp(), "team");
  copyTeam(path.join(root, "templates/teams/general-team"), source);
  const role = path.join(source, "general-researcher.agent.md");
  const text = readFileSync(role, "utf8");
  const end = text.indexOf("\n---", 3) + 4;
  writeFileSync(role, `${text.slice(0, end)}\nCUSTOM-BODY-MUST-NOT-DISAPPEAR\n`);
  assert.throws(() => loadCursorTeam(source), /Team load issues:.*outside ## sections/);
});

test("self-review: receipt identity and diagnostics are bound to regenerated source", () => {
  for (const mutate of [r => { r.team.id = "other-team"; }, r => { r.diagnostics = []; }, r => { delete r.hashes[".cursor/agents/coding-reviewer.md"]; }]) {
    const preview = path.join(temp(), "preview"); writeProjection(preview, coding());
    const file = path.join(preview, "crewbee-projection.json");
    const receipt = JSON.parse(readFileSync(file, "utf8")); mutate(receipt);
    writeFileSync(file, JSON.stringify(receipt));
    assert.throws(() => readVerifiedProjection(preview), /receipt does not match/);
  }
  const preview = path.join(temp(), "plugin");
  writeProjection(preview, projectCursorTeam(loadCursorTeam(), { ...options, layout: "plugin" }));
  assert.equal(readVerifiedProjection(preview).metadata.options.layout, "plugin");
});

test("self-review: extra discoverable assets and forged hashes cannot extend installation", () => {
  for (const addHash of [false, true]) {
    const dir = temp(), preview = path.join(dir, "preview"), project = path.join(dir, "project");
    writeProjection(preview, coding());
    const extra = ".cursor/mcp.json";
    writeFileSync(path.join(preview, extra), "{}");
    if (addHash) {
      const file = path.join(preview, "crewbee-projection.json"), receipt = JSON.parse(readFileSync(file, "utf8"));
      receipt.hashes[extra] = sha256("{}");
      writeFileSync(file, JSON.stringify(receipt));
    }
    assert.throws(() => installProject(preview, project, true), /file set differs|receipt does not match/);
    assert.equal(existsSync(project), false);
  }
});

test("self-review: non-directory ancestor prevents every preflight write", () => {
  const dir = temp(); writeFileSync(path.join(dir, "blocked"), "user data");
  assert.throws(() => writeNewFiles(dir, { "first.txt": "must not appear", "blocked/child.txt": "x" }));
  assert.equal(existsSync(path.join(dir, "first.txt")), false);
  assert.equal(readFileSync(path.join(dir, "blocked"), "utf8"), "user data");
});

test("self-review: package allowlist excludes local extras and rejects template links", () => {
  const dir = temp(), source = path.join(dir, "source"), dest = path.join(dir, "packaged");
  mkdirSync(source);
  for (const name of TEMPLATE_FILES) writeFileSync(path.join(source, name), name);
  writeFileSync(path.join(source, ".env"), "PRIVATE_FIXTURE");
  mkdirSync(path.join(source, "cache")); writeFileSync(path.join(source, "cache/notes.txt"), "PRIVATE_FIXTURE");
  copyPackagedTemplate(source, dest);
  assert.deepEqual(readdirSync(dest).sort(), [...TEMPLATE_FILES].sort());
  const link = path.join(dir, "linked-template");
  symlinkSync(source, link, process.platform === "win32" ? "junction" : "dir");
  assert.throws(() => copyPackagedTemplate(link, path.join(dir, "refused")), /symlink refused/);
  assert.equal(existsSync(path.join(dir, "refused")), false);
});

test("self-review: failed package validation leaves no distributable archive", () => {
  const failed = temp(); mkdirSync(path.join(failed, "crewbee-cursor"));
  writeFileSync(path.join(failed, "crewbee-cursor/file.txt"), "fixture");
  assert.throws(() => createCheckedArchive(failed, "fixture.tgz", () => { throw new Error("injected verification failure"); }), /injected verification failure/);
  assert.equal(existsSync(path.join(failed, "fixture.tgz")), false);
  assert.equal(existsSync(path.join(failed, "fixture.tgz.pending")), true);
  const passed = temp(); mkdirSync(path.join(passed, "crewbee-cursor"));
  copyPackagedTemplate(path.join(root, "templates/teams/general-team"), path.join(passed, "crewbee-cursor/templates"));
  const entries = createCheckedArchive(passed, "fixture.tgz", pending => execFileSync("tar", ["-tzf", pending], { encoding: "utf8" }).trim().split(/\r?\n/).filter(name => !name.endsWith("/")));
  assert.deepEqual(entries.sort(), TEMPLATE_FILES.map(name => `crewbee-cursor/templates/${name}`).sort());
  assert.equal(existsSync(path.join(passed, "fixture.tgz")), true);
  assert.equal(existsSync(path.join(passed, "fixture.tgz.pending")), false);
});


test("Cursor Team entry respects Agent Skills name and description limits", () => {
  const team = loadCursorTeam();
  team.manifest.id = "a".repeat(56);
  team.manifest.name = "extended-display-name-".repeat(50);
  const expected = `crewbee-${team.manifest.id}`;
  for (const layout of ["project", "plugin"]) {
    const result = projectCursorTeam(team, { ...options, layout });
    const prefix = layout === "project" ? ".cursor/" : "";
    const skill = result.files[`${prefix}skills/${expected}/SKILL.md`];
    const metadata = frontmatter(skill);
    assert.equal(metadata.name, expected);
    assert.equal(metadata.name.length, 64);
    assert.ok(Array.from(metadata.description).length <= 1024);
    assert.match(metadata.description, new RegExp(team.manifest.id));
    assert.ok(skill.includes(team.manifest.name));
  }
  team.manifest.id += "a";
  assert.throws(() => projectCursorTeam(team, options), /Team id must be at most 56 characters/);
});


test("installation receipt excludes pre-existing identical files and preserves legacy ownership uncertainty", () => {
  const dir = temp(), preview = path.join(dir, "preview"), project = path.join(dir, "project");
  const projection = coding();
  const unchanged = ".cursor/agents/coding-reviewer.md";
  const added = ".cursor/agents/coding-executor.md";
  writeProjection(preview, projection);
  mkdirSync(path.join(project, ".cursor/agents"), { recursive: true });
  writeFileSync(path.join(project, unchanged), projection.files[unchanged]);
  installProject(preview, project, true);
  const receipts = path.join(project, ".crewbee/cursor/receipts");
  const receipt = path.join(receipts, readdirSync(receipts)[0]);
  const text = readFileSync(receipt, "utf8");
  const data = JSON.parse(text);
  assert.ok(data.files.some(x => x.relative === unchanged));
  assert.ok(data.addedFiles.includes(added));
  assert.ok(!data.addedFiles.includes(unchanged));
  installProject(preview, project, true);
  assert.equal(readFileSync(receipt, "utf8"), text);
  delete data.addedFiles;
  const legacy = JSON.stringify(data);
  writeFileSync(receipt, legacy);
  installProject(preview, project, true);
  assert.equal(readFileSync(receipt, "utf8"), legacy);
});
