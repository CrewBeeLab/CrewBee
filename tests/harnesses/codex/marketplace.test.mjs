import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { loadCodexLibrary, projectCodexTeam, writeCodexArtifact } from '../../../integrations/codex/.artifacts/build/adapter.mjs';
import { buildMarketplace } from '../../../scripts/harnesses/codex/marketplace.mjs';

const repo = fileURLToPath(new URL('../../../', import.meta.url));
const base = mkdtempSync(path.join(repo, 'integrations/codex/.artifacts/test-market-'));
const market = path.join(base, 'market');
const plugin = path.join(market, 'plugins/crewbee-codex');
const setup = path.join(plugin, 'skills/crewbee-setup');
const runSkill = path.join(plugin, 'skills/crewbee-coding-team');
const read = file => readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file));
writeFileSync(path.join(base, 'crewbee.json'), JSON.stringify({ teams: [{ id: 'coding-team', enabled: true }] }));
const team = loadCodexLibrary(base, base).teams[0];
const projection = projectCodexTeam(team, { mode: 'guidance' });
await buildMarketplace(market, projection, async (file, dest) => {
  mkdirSync(path.dirname(dest), { recursive: true });
  copyFileSync(path.join(repo, file), dest);
});
const fixture = () => mkdtempSync(path.join(base, 'project-'));
const roles = project => path.join(project, '.codex/agents');
function run(project, apply = false) {
  return spawnSync(process.execPath, [path.join(setup, 'scripts/setup.mjs'), '--project', project, ...(apply ? ['--apply'] : [])],
    { windowsHide: true, cwd: base, encoding: 'utf8', timeout: 5000 });
}

test('catalog, desktop onboarding and explicit skills point only at bundled resources', () => {
  const catalog = json(path.join(market, '.agents/plugins/marketplace.json'));
  assert.equal(catalog.plugins.length, 1);
  assert.equal(path.resolve(market, catalog.plugins[0].source.path), plugin);
  const manifest = json(path.join(plugin, 'plugin.json'));
  const ext = manifest.extensions['com.openai'];
  assert.equal(manifest.name, catalog.plugins[0].name);
  assert.equal(ext.requires_local_executor, true);
  assert.equal(path.resolve(plugin, ext.onboardingSkill), path.join(setup, 'SKILL.md'));
  assert.deepEqual(readdirSync(plugin).sort(), ['LICENSE', 'assets', 'plugin.json', 'skills']);
  for (const dir of [setup, runSkill]) {
    const skill = read(path.join(dir, 'SKILL.md'));
    assert.equal(parse(skill.split('---')[1]).name, path.basename(dir));
    const ui = parse(read(path.join(dir, 'agents/openai.yaml')));
    assert.ok(ui.interface.display_name && ui.interface.short_description);
    assert.equal(ui.policy.allow_implicit_invocation, false);
    for (const [, target] of skill.matchAll(/\]\(([^)]+)\)/g)) assert.ok(existsSync(path.join(dir, target)), target);
  }
  assert.deepEqual(json(path.join(setup, 'references/roles.json')), json(path.join(runSkill, 'references/roles.json')));
  assert.match(read(path.join(runSkill, 'SKILL.md')), /agent_type.*task_name/);
  assert.match(read(path.join(runSkill, 'SKILL.md')), /Hash.*do not prove active role selection/);
});

test('preview writes nothing, apply projects exact bytes, repeat preserves all copies', () => {
  const project = fixture();
  assert.equal(run(project).status, 3);
  assert.deepEqual(readdirSync(project), []);
  const first = run(project, true);
  assert.equal(first.status, 0, first.stderr);
  assert.equal(JSON.parse(first.stdout).sourceDigest, projection.sourceDigest);
  const second = JSON.parse(run(project, true).stdout);
  for (const id of projection.agentIds) {
    assert.equal(second.roles[id], 'match');
    assert.equal(read(path.join(roles(project), id + '.toml')), projection.files['.codex/agents/' + id + '.toml']);
  }
  assert.equal(existsSync(path.join(project, '.codex/config.toml')), false);
});

test('changed role or unrelated nested roles stop before writing missing files', () => {
  for (const name of ['coding-reviewer.toml', 'additional']) {
    const project = fixture();
    mkdirSync(roles(project), { recursive: true });
    const dest = path.join(roles(project), name);
    if (name === 'additional') mkdirSync(dest);
    else writeFileSync(dest, '# custom edit');
    assert.equal(run(project, true).status, 2);
    assert.deepEqual(readdirSync(roles(project)), [name]);
    if (name !== 'additional') assert.equal(read(dest), '# custom edit');
  }
});

test('setup refuses a linked project role directory and relative project paths', () => {
  const project = fixture(), other = fixture();
  mkdirSync(path.join(project, '.codex'));
  symlinkSync(other, roles(project), process.platform === 'win32' ? 'junction' : 'dir');
  assert.match(run(project, true).stderr, /Unsafe directory/);
  assert.deepEqual(readdirSync(other), []);
  assert.match(run('.', true).stderr, /ABSOLUTE_DIRECTORY/);
});

test('setup will not write into its own isolated Codex home', () => {
  const home = fixture();
  const result = spawnSync(process.execPath, [path.join(setup, 'scripts/setup.mjs'), '--project', home, '--apply'],
    { cwd: base, env: { CODEX_HOME: home, HOME: home, USERPROFILE: home, SystemRoot: process.env.SystemRoot }, windowsHide: true, encoding: 'utf8' });
  assert.match(result.stderr, /outside personal configuration/);
  assert.deepEqual(readdirSync(home), []);
});

function activate(project, flags = [], code = 3) {
  const result = spawnSync(process.execPath, [path.join(setup, 'scripts/setup.mjs'), '--project', project, '--activate', ...flags],
    { cwd: base, windowsHide: true, encoding: 'utf8', timeout: 5000 });
  assert.equal(result.status, code, result.stderr || result.stdout);
  return code === 1 ? result.stderr : JSON.parse(result.stdout);
}
const approve = preview => ['--apply', '--approve-plan', preview.activation.plan];

test('project activation needs an exact preview, preserves instructions, and is idempotent', () => {
  const project = fixture(), file = path.join(project, 'AGENTS.md');
  const prior = 'Keep user rules.\r\n保留项目说明。';
  writeFileSync(file, prior);
  const preview = activate(project);
  assert.deepEqual(readdirSync(project), ['AGENTS.md']);
  assert.match(preview.activation.appendInstructions, /Explicitly delegate/);
  assert.equal(preview.activation.addFiles.length, 4);
  assert.match(activate(project, ['--apply'], 1), /Preview again/);
  writeFileSync(file, prior + '!');
  assert.match(activate(project, approve(preview), 1), /Preview again/);
  assert.equal(existsSync(roles(project)), false);
  const current = activate(project);
  assert.equal(activate(project, approve(current), 0).activation.pending, false);
  assert.equal(read(file), prior + '!' + current.activation.appendInstructions);
  const again = activate(project, [], 0);
  assert.equal(again.activation.pending, false);
  assert.equal(again.activation.appendInstructions, '');
  assert.equal(existsSync(path.join(project, '.codex/config.toml')), false);
  writeFileSync(file, read(file).replace('Explicitly delegate', 'Local customization'));
  assert.match(activate(project, [], 2).activation.conflicts.join(' '), /instructions differ/);
});

test('shadowed, oversized and linked instructions cannot trigger partial activation', () => {
  for (const name of ['AGENTS.override.md', 'AGENTS.md']) {
    const project = fixture();
    writeFileSync(path.join(project, name), 'A'.repeat(32768));
    assert.equal(activate(project, ['--apply'], 2).activation.conflicts.length, 1);
    assert.equal(existsSync(roles(project)), false);
  }
  const project = fixture(), dir = fixture();
  symlinkSync(dir, path.join(project, 'AGENTS.md'), process.platform === 'win32' ? 'junction' : 'dir');
  assert.match(activate(project, ['--apply'], 1), /regular unlinked/);
  assert.equal(existsSync(roles(project)), false);
});

test('activation does not override disabled agents, conflicting declarations or a tiny instruction budget', () => {
  for (const content of ['[agents]\nenabled = false', 'agents.enabled = false', '[agents.other]', 'project_doc_max_bytes = 128']) {
    const project = fixture();
    mkdirSync(path.join(project, '.codex'));
    const config = path.join(project, '.codex/config.toml');
    writeFileSync(config, content);
    assert.ok(activate(project, ['--apply'], 2).activation.conflicts.length > 0);
    assert.equal(read(config), content);
    assert.equal(existsSync(roles(project)), false);
  }
});

test('trusted custom Team uses its own export and stops on tampered inputs or project drift', () => {
  const custom = structuredClone(team);
  custom.manifest.id = 'fixture-team';
  custom.manifest.name = 'Fixture Team';
  const generated = projectCodexTeam(custom, { mode: 'guidance' });
  const source = path.join(base, 'reviewed-export'), project = fixture();
  writeCodexArtifact(generated, source);
  const args = ['--from-export', source];
  const preview = activate(project, args);
  assert.equal(preview.team, 'fixture-team');
  activate(project, [...args, ...approve(preview)], 0);
  assert.ok(read(path.join(project, 'AGENTS.md')).includes(generated.sourceDigest));
  assert.equal(activate(project, args, 0).activation.pending, false);
  const copy = path.join(project, '.codex/crewbee/leader.md');
  writeFileSync(copy, 'local team customization');
  assert.match(activate(project, [...args, '--apply'], 2).activation.conflicts.join(' '), /Modified project copy/);
  assert.equal(read(copy), 'local team customization');
  writeFileSync(path.join(source, '.codex/agents', generated.agentIds[0] + '.toml'), 'tampered');
  assert.match(activate(fixture(), args, 1), /Export drift/);
});
