import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createEmbeddedCodingTeam } from "../../dist/src/agent-teams/embedded/coding-team.js";
import { loadTeamDefinitionFromDirectoryWithIssues } from "../../dist/src/agent-teams/filesystem.js";
import { loadDefaultTeamLibrary } from "../../dist/src/agent-teams/library.js";
import { normalizeTeamAgentIds } from "../../dist/src/agent-teams/canonical-agent-id.js";
import { validateTeamLibrary } from "../../dist/src/agent-teams/validation.js";
import { createTeamLibraryProjection } from "../../dist/src/runtime/team-library-projection.js";
import { createOpenCodeAgentPrompt } from "../../dist/src/adapters/opencode/prompt-builder.js";
import { canonicalDefinition } from "./language-helpers.mjs";

const assetDir = fileURLToPath(new URL("../../templates/teams/coding-team-zh-CN/", import.meta.url));
const baseline = JSON.parse(readFileSync(new URL("./fixtures/coding-team-zh-CN-baseline.json", import.meta.url), "utf8"));
const han = /\p{Script=Han}/u;
const sha = value => createHash("sha256").update(value).digest("hex");
const definition = team => canonicalDefinition({ manifest: team.manifest, policy: team.policy, agents: team.agents });
const chineseTeam = () => loadTeamDefinitionFromDirectoryWithIssues(assetDir).team;

function normalize(team) {
  const result = normalizeTeamAgentIds({ team, usedCanonicalIds: new Set() });
  assert.ok(result.team);
  assert.deepEqual(result.issues, []);
  return result.team;
}

function temporaryWorkspace(t) {
  const root = mkdtempSync(path.join(os.tmpdir(), "crewbee-languages-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const configRoot = path.join(root, "global");
  const worktree = path.join(root, "project");
  mkdirSync(configRoot);
  mkdirSync(worktree);
  return { configRoot, worktree };
}

test("Chinese asset preserves the complete pre-translation definition and all eight profiles", () => {
  const loaded = loadTeamDefinitionFromDirectoryWithIssues(assetDir);
  assert.deepEqual(loaded.issues, []);
  assert.equal(readdirSync(assetDir).filter(name => name.endsWith(".agent.md")).length, 8);
  assert.equal(loaded.team.agents.length, 8);
  assert.equal(sha(JSON.stringify(canonicalDefinition(loaded.team))), baseline.definitionSha256);
});

test("English translates all Chinese text while preserving structure and every non-translated value", () => {
  const zh = definition(chineseTeam());
  const en = definition(createEmbeddedCodingTeam());
  let translated = 0;
  function compare(left, right, location = "team") {
    assert.equal(typeof right, typeof left, location);
    if (typeof left === "string" && han.test(left)) {
      assert.ok(right.trim().length > 0, location);
      assert.notEqual(right, left, location);
      assert.doesNotMatch(right, han, location);
      assert.deepEqual(right.match(/[0-9]+/g), left.match(/[0-9]+/g), `${location}: numeric limits`);
      translated++;
    } else if (left && typeof left === "object") {
      assert.equal(Array.isArray(right), Array.isArray(left), location);
      assert.deepEqual(Object.keys(right), Object.keys(left), location);
      for (const key of Object.keys(left)) compare(left[key], right[key], `${location}.${key}`);
    } else {
      assert.deepEqual(right, left, location);
    }
  }
  compare(zh, en);
  assert.ok(translated >= 1160, `expected the full text corpus, got ${translated} translated leaves`);
  assert.doesNotMatch(JSON.stringify(en), han);
});

test("Chinese profiles project complete, stable prompts for the same canonical agents", () => {
  const team = normalize(chineseTeam());
  const library = { version: "test", teams: [team] };
  assert.deepEqual(validateTeamLibrary(library).filter(issue => issue.level === "error"), []);
  const agents = createTeamLibraryProjection(library).agents;
  const hashes = Object.fromEntries(agents.map(agent => [agent.canonicalAgentId, sha(createOpenCodeAgentPrompt(agent))]));
  assert.deepEqual(hashes, baseline.promptSha256);
});

test("default English, enabled Chinese override, and English restoration keep one team and model overrides", t => {
  const { configRoot, worktree } = temporaryWorkspace(t);
  cpSync(assetDir, path.join(configRoot, "teams", "coding-team-zh-CN"), { recursive: true });
  const config = {
    config_version: 3,
    teams: [
      { id: "coding-team", enabled: true, priority: 0, agents: { "coding-leader": { model: "custom/model", options: { reasoningEffort: "high" } } } },
      { path: "@teams/coding-team-zh-CN", enabled: false, priority: 0 },
    ],
  };
  for (const enabled of [false, true, false]) {
    config.teams[1].enabled = enabled;
    writeFileSync(path.join(configRoot, "crewbee.json"), JSON.stringify(config));
    const library = loadDefaultTeamLibrary({ globalConfigRoot: configRoot, projectWorktree: worktree });
    assert.deepEqual(library.loadIssues, []);
    assert.deepEqual(validateTeamLibrary(library).filter(issue => issue.level === "error"), []);
    assert.equal(library.teams.length, 1);
    assert.equal(library.teams[0].agents.length, 8);
    const expected = normalize(enabled ? chineseTeam() : createEmbeddedCodingTeam());
    assert.deepEqual(definition(library.teams[0]), definition(expected));
    assert.equal(library.teams[0].modelConfigOverride.agents["coding-leader"].model, "custom/model");
    assert.deepEqual(library.teams[0].modelConfigOverride.agents["coding-leader"].options, { reasoningEffort: "high" });
  }
});

test("a project can opt into the complete Chinese asset without changing global configuration", t => {
  const { configRoot, worktree } = temporaryWorkspace(t);
  const projectConfigRoot = path.join(worktree, ".crewbee");
  cpSync(assetDir, path.join(projectConfigRoot, "teams", "coding-team-zh-CN"), { recursive: true });
  const globalConfig = JSON.stringify({ teams: [{ id: "coding-team", enabled: true }] });
  writeFileSync(path.join(configRoot, "crewbee.json"), globalConfig);
  writeFileSync(path.join(projectConfigRoot, "crewbee.json"), JSON.stringify({ teams: [{ path: "@teams/coding-team-zh-CN", enabled: true }] }));
  const library = loadDefaultTeamLibrary({ globalConfigRoot: configRoot, projectWorktree: worktree });
  assert.deepEqual(library.loadIssues, []);
  assert.equal(library.teams.length, 1);
  assert.deepEqual(definition(library.teams[0]), definition(normalize(chineseTeam())));
  assert.equal(readFileSync(path.join(configRoot, "crewbee.json"), "utf8"), globalConfig);
});
