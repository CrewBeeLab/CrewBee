import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, readdirSync, symlinkSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prepareTeamProject } from "../../../scripts/harnesses/opencode/team-assets.mjs";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const build = process.env.CREWBEE_OPENCODE_BUILD_ROOT ?? root;
const require = createRequire(import.meta.url);
const { inspectOpenCodeTeams } = require(path.join(build, "dist/src/adapters/opencode/team-inspection.js"));
const { OpenCodeCrewBeePlugin } = require(path.join(build, "dist/src/adapters/opencode/plugin-v1.js"));
const { setupCrewBeeV2 } = require(path.join(build, "dist/src/adapters/opencode/v2/plugin.js"));
const artifacts = path.join(root, "integrations/opencode/.artifacts");
mkdirSync(artifacts, { recursive: true });
function fixture() {
  const temp = mkdtempSync(path.join(artifacts, "load-boundary-"));
  const projectWorktree = prepareTeamProject("general-team", path.join(temp, "project"));
  return { projectWorktree, globalConfigRoot: path.join(temp, "global") };
}

test("inspector rejects ignored Markdown body instead of previewing a fallback role", () => {
  const input = fixture();
  const profile = path.join(input.projectWorktree, ".crewbee/teams/general-team/general-leader.agent.md");
  writeFileSync(profile, readFileSync(profile, "utf8").replace("## Unique Heuristics", "This custom rule must never disappear.\n\n## Unique Heuristics"));
  assert.throws(() => inspectOpenCodeTeams(input), /agent_profile_load_failed/);
});

test("inspector rejects a skipped invalid configured Team despite a valid embedded default", () => {
  const input = fixture();
  const manifest = path.join(input.projectWorktree, ".crewbee/teams/general-team/team.manifest.yaml");
  writeFileSync(manifest, "id: [invalid\n");
  assert.throws(() => inspectOpenCodeTeams(input), /team_load_failed/);
});

test("unknown configured embedded Team cannot silently become the coding Team", () => {
  const input = fixture();
  writeFileSync(path.join(input.projectWorktree, ".crewbee/crewbee.json"), JSON.stringify({ teams: [{ id: "missing-team" }] }));
  assert.throws(() => inspectOpenCodeTeams(input), /unknown embedded Team|crewbee_config_/);
});

test("a validation failure demoted to a shared-loader warning still blocks projection", () => {
  const input = fixture();
  const manifest = path.join(input.projectWorktree, ".crewbee/teams/general-team/team.manifest.yaml");
  writeFileSync(manifest, readFileSync(manifest, "utf8").replace("agent_ref: general-leader", "agent_ref: absent-leader"));
  assert.throws(() => inspectOpenCodeTeams(input), /Skipped Team/);
});

test("valid template retains unknown source fields and original bytes when inspected", () => {
  const input = fixture();
  const manifest = path.join(input.projectWorktree, ".crewbee/teams/general-team/team.manifest.yaml");
  const original = readFileSync(manifest, "utf8") + "\n# preserve comment\nfuture_field: keep-me\n";
  writeFileSync(manifest, original);
  const report = inspectOpenCodeTeams({ ...input, teamId: "general-team" });
  assert.equal(report.teams[0].id, "general-team");
  assert.equal(report.agents.length, 6);
  assert.equal(readFileSync(manifest, "utf8"), original);
  assert.throws(() => prepareTeamProject("../outside", path.join(input.projectWorktree, "new")), /Choose/);
});

test("template prepare refuses an existing linked destination without changing its target", () => {
  const input = fixture();
  const link = path.join(path.dirname(input.projectWorktree), "linked-project");
  const before = readdirSync(input.projectWorktree);
  symlinkSync(input.projectWorktree, link, process.platform === "win32" ? "junction" : "dir");
  assert.throws(() => prepareTeamProject("general-team", link), /EEXIST/);
  assert.deepEqual(readdirSync(input.projectWorktree), before);
});

for (const [version, setup, context] of [
  ["V1", OpenCodeCrewBeePlugin, (directory) => ({ worktree: directory })],
  ["V2", setupCrewBeeV2, (directory) => ({ location: { directory } })],
]) {
  test(`${version} rejects malformed config before repair, model discovery or host mutation`, async (t) => {
    const input = fixture();
    mkdirSync(input.globalConfigRoot);
    const config = path.join(input.globalConfigRoot, "crewbee.json");
    const original = "{ invalid user config: preserve exactly\n";
    writeFileSync(config, original);
    const previous = process.env.OPENCODE_CONFIG_DIR;
    process.env.OPENCODE_CONFIG_DIR = input.globalConfigRoot;
    t.after(() => previous === undefined ? delete process.env.OPENCODE_CONFIG_DIR : process.env.OPENCODE_CONFIG_DIR = previous);
    await assert.rejects(setup(context(input.projectWorktree)), /crewbee_config_parse_failed/);
    assert.equal(readFileSync(config, "utf8"), original);
    assert.deepEqual(readdirSync(input.globalConfigRoot), ["crewbee.json"]);
  });
}
