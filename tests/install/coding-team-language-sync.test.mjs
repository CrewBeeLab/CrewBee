import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { ensureCrewBeeConfigFile } from "../../dist/src/agent-teams/filesystem.js";
import { CREWBEE_CONFIG_VERSION } from "../../dist/src/agent-teams/constants.js";

const chinesePath = "@teams/coding-team-zh-CN";
function fixture(t) {
  const root = mkdtempSync(path.join(os.tmpdir(), "crewbee-language-sync-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const configRoot = path.join(root, "config");
  const configPath = path.join(configRoot, "crewbee.json");
  const assetRoot = path.join(configRoot, "teams", "coding-team-zh-CN");
  function write(config) {
    mkdirSync(configRoot, { recursive: true });
    writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
  }
  return { configRoot, configPath, assetRoot, write, read: () => JSON.parse(readFileSync(configPath, "utf8")) };
}
function assertAssets(assetRoot) {
  assert.ok(existsSync(path.join(assetRoot, "team.manifest.yaml")));
  assert.ok(existsSync(path.join(assetRoot, "team.policy.yaml")));
  assert.equal(readdirSync(assetRoot).filter(name => name.endsWith(".agent.md")).length, 8);
}

for (const mode of ["install", "startup"]) {
  test(`${mode} provisions all Chinese assets but defaults to English`, t => {
    const f = fixture(t);
    ensureCrewBeeConfigFile({ configRoot: f.configRoot, mode });
    const config = f.read();
    assert.equal(config.config_version, CREWBEE_CONFIG_VERSION);
    assert.equal(config.teams.find(team => team.id === "coding-team").enabled, true);
    assert.deepEqual(config.teams.find(team => team.path === chinesePath), { path: chinesePath, enabled: false, priority: 0 });
    assertAssets(f.assetRoot);
  });

  test(`${mode} upgrades version 2 and preserves custom team settings`, t => {
    const f = fixture(t);
    const builtin = { id: "coding-team", enabled: true, priority: 4, model_preset: "custom", agents: { "coding-leader": { model: "local/custom", options: { temperature: 0.4 } } } };
    const custom = { path: "@private-team", enabled: false, priority: 7 };
    f.write({ config_version: 2, custom_key: "keep", teams: [builtin, custom] });
    const result = ensureCrewBeeConfigFile({ configRoot: f.configRoot, mode });
    assert.equal(result.reason, "migrated-config-version");
    const config = f.read();
    assert.equal(config.config_version, CREWBEE_CONFIG_VERSION);
    assert.equal(config.custom_key, "keep");
    assert.deepEqual(config.teams[0].agents["coding-leader"], builtin.agents["coding-leader"]);
    assert.equal(config.teams[0].model_preset, "custom");
    assert.equal(config.teams[0].priority, 4);
    assert.deepEqual(config.teams[1], custom);
    assert.equal(config.teams.filter(team => team.path === chinesePath).length, 1);
    assert.equal(config.teams.find(team => team.path === chinesePath).enabled, false);
    assertAssets(f.assetRoot);
    const before = readFileSync(f.configPath, "utf8");
    assert.equal(ensureCrewBeeConfigFile({ configRoot: f.configRoot, mode }).changed, false);
    assert.equal(readFileSync(f.configPath, "utf8"), before);
  });

  test(`${mode} preserves an already enabled Chinese registration and customized asset`, t => {
    const f = fixture(t);
    const registration = { path: chinesePath, enabled: true, priority: -2, agents: { reviewer: { model: "custom/reviewer" } } };
    f.write({ config_version: 2, teams: [{ id: "coding-team", enabled: false }, registration] });
    mkdirSync(f.assetRoot, { recursive: true });
    const customPath = path.join(f.assetRoot, "reviewer.agent.md");
    writeFileSync(customPath, "user-owned contents\n");
    ensureCrewBeeConfigFile({ configRoot: f.configRoot, mode });
    assert.deepEqual(f.read().teams.find(team => team.path === chinesePath), registration);
    assert.equal(f.read().teams.find(team => team.id === "coding-team").enabled, false);
    assert.equal(readFileSync(customPath, "utf8"), "user-owned contents\n");
    assertAssets(f.assetRoot);
  });

  test(`${mode} fills missing assets at the current version without rewriting config`, t => {
    const f = fixture(t);
    f.write({ config_version: CREWBEE_CONFIG_VERSION, teams: [{ id: "coding-team", enabled: true }, { path: chinesePath, enabled: false }] });
    const before = readFileSync(f.configPath, "utf8");
    assert.equal(ensureCrewBeeConfigFile({ configRoot: f.configRoot, mode }).changed, false);
    assert.equal(readFileSync(f.configPath, "utf8"), before);
    assertAssets(f.assetRoot);
  });

  test(`${mode} dry-run neither creates assets nor changes existing configuration`, t => {
    const f = fixture(t);
    ensureCrewBeeConfigFile({ configRoot: f.configRoot, mode, dryRun: true });
    assert.equal(existsSync(f.configRoot), false);
    f.write({ config_version: 2, teams: [{ id: "coding-team", enabled: true }] });
    const before = readFileSync(f.configPath, "utf8");
    assert.equal(ensureCrewBeeConfigFile({ configRoot: f.configRoot, mode, dryRun: true }).changed, true);
    assert.equal(readFileSync(f.configPath, "utf8"), before);
    assert.equal(existsSync(path.join(f.configRoot, "teams")), false);
  });
}
