import assert from "node:assert/strict";
import test from "node:test";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync, symlinkSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { parse } from "yaml";
import { loadCursorTeam, projectCursorTeam } from "../../../.artifacts/harnesses/cursor/build/adapter.mjs";
import { writeProjection, readVerifiedProjection, installProject, planProjectInstall, copyTeam, safePath } from "../../../.artifacts/harnesses/cursor/build/files.mjs";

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
