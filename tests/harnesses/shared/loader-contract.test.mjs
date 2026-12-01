import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import { parse, stringify } from 'yaml';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const artifacts = path.join(root, '.artifacts/harnesses/shared');
mkdirSync(artifacts, { recursive: true });
const run = mkdtempSync(path.join(artifacts, 'loader-contract-'));
const bundle = path.join(run, 'loader.cjs');
buildSync({
  stdin: {
    contents: 'export { assertSnakeCaseOnly } from "./src/loader/profile-loader"; export { mapTeamManifest, mapAgentProfile } from "./src/agent-teams/parsers"; export { loadTeamDefinitionFromDirectoryWithIssues } from "./src/agent-teams/filesystem"; export { loadDefaultTeamLibrary } from "./src/agent-teams/library";',
    resolveDir: root,
    loader: 'ts',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile: bundle,
});
const { assertSnakeCaseOnly, mapTeamManifest, mapAgentProfile, loadTeamDefinitionFromDirectoryWithIssues, loadDefaultTeamLibrary } = createRequire(import.meta.url)(bundle);

test('real Team manifest accepts the reserved runtime default', () => {
  const source = readFileSync(path.join(root, 'templates/teams/general-team/team.manifest.yaml'), 'utf8');
  const manifest = parse(source);
  manifest.agent_runtime = { ...manifest.agent_runtime, $default: { model: 'inherit' } };
  const fixture = path.join(run, 'team.manifest.yaml');
  writeFileSync(fixture, stringify(manifest), { flag: 'wx' });
  assert.equal(mapTeamManifest(fixture).agentRuntime.$default.model, 'inherit');
});

test('runtime default does not relax validation of nested field names', () => {
  assert.throws(() => assertSnakeCaseOnly({ agent_runtime: { $default: { fallbackModels: [] } } }), /fallbackModels/);
});

test('reserved runtime key is not accepted in other maps or at the document root', () => {
  for (const input of [{ $default: {} }, { members: { $default: {} } }, { agent_runtime: { $other: {} } }]) {
    assert.throws(() => assertSnakeCaseOnly(input), /snake_case/);
  }
});

test('existing role identifiers and normal snake_case validation remain supported', () => {
  assert.doesNotThrow(() => assertSnakeCaseOnly({ agent_runtime: { 'general-researcher': { model: 'inherit', fallback_models: [] } } }));
  assert.throws(() => assertSnakeCaseOnly({ agentRuntime: {} }), /agentRuntime/);
});

const profileSource = readFileSync(path.join(root, 'templates/teams/general-team/general-researcher.agent.md'), 'utf8');
function profileFixture(name, body) {
  const file = path.join(run, name + '.agent.md');
  writeFileSync(file, profileSource.trimEnd() + '\n\n' + body, { flag: 'wx' });
  return file;
}

test('strict body loading rejects dropped preamble and duplicate normalized keys', () => {
  for (const [name, body, error] of [
    ['plain', 'Critical instruction', /outside ##/],
    ['preamble', 'Critical instruction\n\n## Notes\nKeep this', /outside ##/],
    ['duplicate', '## Review Rules\nFirst\n\n## Review-Rules\nSecond', /Duplicate/],
    ['unmapped', '## 中文标题\nCritical instruction', /ASCII-keyed/],
    ['empty', '## Notes\n', /nonempty/],
  ]) {
    const file = profileFixture(name, body);
    assert.throws(() => mapAgentProfile(file, { strictBody: true }), error);
    assert.doesNotThrow(() => mapAgentProfile(file), 'legacy loading stays compatible');
  }
});

test('strict body loading preserves valid supplemental content', () => {
  const file = profileFixture('valid', '## Evidence Notes\nRetain marker 2718.');
  assert.deepEqual(mapAgentProfile(file, { strictBody: true }), mapAgentProfile(file));
  assert.match(JSON.stringify(mapAgentProfile(file, { strictBody: true })), /marker 2718/);
});

test('strict body self-review rejects frontmatter-shadowed body content', () => {
  for (const [name, heading, extra] of [
    ['metadata', 'ID', ''],
    ['structured', 'Responsibility Core', ''],
    ['supplemental', 'Evidence Notes', 'evidence_notes: Existing YAML note\n'],
  ]) {
    const file = path.join(run, `shadowed-${name}.agent.md`);
    const source = profileSource.replace(/^---\r?\n/, `---\n${extra}`)
      .trimEnd() + `\n\n## ${heading}\nRetain shadowed marker 9876.`;
    writeFileSync(file, source, { flag: 'wx' });
    assert.doesNotThrow(() => mapAgentProfile(file), 'legacy loading remains compatible');
    assert.doesNotMatch(JSON.stringify(mapAgentProfile(file)), /shadowed marker 9876/,
      'the fixture must reproduce silently omitted body content');
    assert.throws(() => mapAgentProfile(file, { strictBody: true }), /conflicts with.*frontmatter/);
    assert.equal(readFileSync(file, 'utf8'), source, 'diagnosis must not rewrite customization');
  }
});

test('strict body self-review reports a shadowed profile through directory issues', () => {
  const directory = path.join(run, 'shadowed-team');
  cpSync(path.join(root, 'templates/teams/general-team'), directory, { recursive: true, errorOnExist: true });
  const profile = path.join(directory, 'general-researcher.agent.md');
  writeFileSync(profile, profileSource.trimEnd() + '\n\n## ID\nRetain conflict marker.');
  const strict = loadTeamDefinitionFromDirectoryWithIssues(directory, run, { strictBody: true });
  assert.equal(strict.issues.length, 1);
  assert.equal(strict.issues[0].code, 'agent_profile_load_failed');
  assert.equal(strict.issues[0].filePath, profile);
  assert.match(strict.issues[0].message, /conflicts with.*frontmatter/);
});

test('directory strict mode reports the affected profile and retains valid peers', () => {
  const directory = path.join(run, 'strict-team');
  cpSync(path.join(root, 'templates/teams/general-team'), directory, { recursive: true, errorOnExist: true });
  writeFileSync(path.join(directory, 'general-researcher.agent.md'), profileSource.trimEnd() + '\n\nDropped critical instruction');
  const legacy = loadTeamDefinitionFromDirectoryWithIssues(directory, run);
  const strict = loadTeamDefinitionFromDirectoryWithIssues(directory, run, { strictBody: true });
  assert.equal(legacy.issues.length, 0);
  assert.equal(strict.issues.length, 1);
  assert.equal(strict.issues[0].code, 'agent_profile_load_failed');
  assert.match(strict.issues[0].filePath, /general-researcher\.agent\.md$/);
  assert.match(strict.issues[0].message, /outside ##/);
  assert.equal(strict.team.agents.length, legacy.team.agents.length - 1);
});

for (const scope of ['global', 'project']) {
  test(`configured library strict body diagnoses ${scope} sources without changing default behavior`, () => {
    const base = mkdtempSync(path.join(run, `library-${scope}-`));
    const globalConfigRoot = path.join(base, 'global');
    const projectWorktree = path.join(base, 'project');
    const projectConfigRoot = path.join(projectWorktree, '.crewbee');
    mkdirSync(globalConfigRoot, { recursive: true });
    mkdirSync(projectConfigRoot, { recursive: true });
    const configRoot = scope === 'global' ? globalConfigRoot : projectConfigRoot;
    const directory = path.join(configRoot, 'custom-team');
    cpSync(path.join(root, 'templates/teams/general-team'), directory, { recursive: true, errorOnExist: true });
    const profile = path.join(directory, 'general-researcher.agent.md');
    const config = path.join(configRoot, 'crewbee.json');
    writeFileSync(config, JSON.stringify({ config_version: 3, teams: [{ path: './custom-team', enabled: true }] }));
    const configBytes = readFileSync(config);
    const options = { globalConfigRoot, projectWorktree };
    for (const body of ['Unmapped critical instruction', '## Evidence Notes\nFirst\n\n## Evidence-Notes\nSecond']) {
      writeFileSync(profile, profileSource.trimEnd() + '\n\n' + body);
      const sourceBytes = readFileSync(profile);
      const legacy = loadDefaultTeamLibrary(options);
      assert.ok(!legacy.loadIssues.some(issue => issue.code === 'agent_profile_load_failed'));
      assert.deepEqual(loadDefaultTeamLibrary({ ...options, strictBody: false }), legacy);
      const strict = loadDefaultTeamLibrary({ ...options, strictBody: true });
      assert.ok(strict.loadIssues.some(issue => issue.code === 'agent_profile_load_failed' && issue.filePath === profile));
      assert.deepEqual(readFileSync(profile), sourceBytes);
      assert.deepEqual(readFileSync(config), configBytes);
    }
    writeFileSync(profile, profileSource.trimEnd() + '\n\n## Evidence Notes\nRetain library marker 3141.');
    const legacy = loadDefaultTeamLibrary(options);
    const strict = loadDefaultTeamLibrary({ ...options, strictBody: true });
    assert.deepEqual(strict, legacy);
    assert.match(JSON.stringify(strict.teams), /Retain library marker 3141/);
  });
}
