import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { prepareTeamProject, inspectTeamProject } from "../../../scripts/harnesses/opencode/team-assets.mjs";

const stage = process.env.CREWBEE_OPENCODE_BUILD_ROOT ?? fileURLToPath(new URL("../../../", import.meta.url));
const fixtureRoot = process.env.CREWBEE_OPENCODE_BUILD_ROOT ? path.dirname(stage) : os.tmpdir();
const require = createRequire(import.meta.url);
const { unwrapSdkResponse } = require(path.join(stage, "dist/src/adapters/opencode/delegation/sdk-response.js"));

test("copy, customize, save and inspect Team using the shared loader without touching global config", () => {
  const fixture = mkdtempSync(path.join(fixtureRoot, "asset-test-"));
  const project = path.join(fixture, "project");
  const global = path.join(fixture, "missing-global");
  prepareTeamProject("general-team", project);
  const manifest = path.join(project, ".crewbee/teams/general-team/team.manifest.yaml");
  writeFileSync(manifest, readFileSync(manifest, "utf8").replace("name: General Team", "name: My Research Team"));
  const report = inspectTeamProject(stage, project, global, "general-team");
  assert.equal(report.teams[0].name, "My Research Team");
  assert.ok(report.agents.length > 1);
  assert.ok(report.agents.every((agent) => /^[a-f0-9]{64}$/.test(agent.promptSha256)));
  assert.ok(report.sources.some((source) => source.sourceScope === "project" && source.kind === "filesystem"));
  assert.equal(report.issues.filter((issue) => issue.level === "error").length, 0);
  assert.equal(existsSync(global), false);
  assert.throws(() => prepareTeamProject("general-team", project), /EEXIST/);
  assert.match(readFileSync(manifest, "utf8"), /My Research Team/);
  assert.throws(() => inspectTeamProject(stage, project, global, "absent-team"), /not loaded/);
});

test("preview changes its prompt fingerprint after an Agent profile is customized", () => {
  const fixture = mkdtempSync(path.join(fixtureRoot, "asset-test-"));
  const project = prepareTeamProject("general-team", path.join(fixture, "project"));
  const config = path.join(fixture, "global");
  const before = inspectTeamProject(stage, project, config, "general-team");
  const profile = path.join(project, ".crewbee/teams/general-team/general-leader.agent.md");
  const source = readFileSync(profile, "utf8");
  writeFileSync(profile, source.replace("description:", "description: Customized research role. #"));
  const after = inspectTeamProject(stage, project, config, "general-team");
  assert.notDeepEqual(after.agents.map((agent) => agent.promptSha256), before.agents.map((agent) => agent.promptSha256));
});

test("SDK errors returned as values fail instead of being accepted as successful requests", () => {
  assert.throws(() => unwrapSdkResponse({ error: { name: "Denied", message: "Permission denied" } }), /Permission denied/);
  assert.deepEqual(unwrapSdkResponse({ data: { id: "child" } }), { id: "child" });
  assert.deepEqual(unwrapSdkResponse({ id: "child" }), { id: "child" });
});
