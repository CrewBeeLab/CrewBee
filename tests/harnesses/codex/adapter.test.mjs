import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { stringify } from 'yaml';
import { loadCodexLibrary, projectCodexTeam, writeCodexArtifact, verifyCodexArtifact, tomlString } from '../../../integrations/codex/.artifacts/build/adapter.mjs';

const artifacts = fileURLToPath(new URL('../../../integrations/codex/.artifacts/tests/', import.meta.url));
mkdirSync(artifacts, { recursive: true });
function fixture() {
  const base = mkdtempSync(path.join(artifacts, 'case-'));
  const global = path.join(base, 'global');
  const project = path.join(base, 'project');
  mkdirSync(global); mkdirSync(project);
  writeFileSync(path.join(global, 'crewbee.json'), JSON.stringify({ config_version: 1, teams: [{ id: 'coding-team', enabled: true }] }));
  const library = loadCodexLibrary(global, project);
  assert.equal(library.teams.length, 1);
  return { base, global, project, team: library.teams[0] };
}
const snake = (value) => Array.isArray(value) ? value.map(snake) : value && typeof value === 'object'
  ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase()), snake(v)])) : value;

test('strict projection blocks unsupported built-in permissions and tool requirements', () => {
  const { team, base } = fixture();
  const p = projectCodexTeam(team);
  assert.ok(p.diagnostics.some((d) => d.level === 'error' && d.code === 'permission-rules-unmapped'));
  assert.throws(() => writeCodexArtifact(p, path.join(base, 'out')), /Projection blocked/);
  assert.equal(existsSync(path.join(base, 'out')), false);
});

test('explicit guidance produces native roles, Leader entry, original requirements and reproducible digest', () => {
  const { team, base } = fixture();
  const p = projectCodexTeam(team, { mode: 'guidance' });
  assert.equal(p.diagnostics.some((d) => d.level === 'error'), false);
  assert.ok(p.diagnostics.some((d) => d.code === 'normalized-source-not-lossless' && d.level === 'warning'));
  assert.equal(p.sourceDigest, projectCodexTeam(team, { mode: 'guidance' }).sourceDigest);
  assert.equal(p.agentIds.length, team.agents.length);
  for (const id of p.agentIds) {
    const role = p.files[`.codex/agents/${id}.toml`];
    assert.ok(role.includes(`name = "${id}"`));
    assert.ok(role.includes('developer_instructions = '));
    assert.equal(/^sandbox_mode\s*=/m.test(role), false);
    assert.equal(/^model\s*=/m.test(role), false);
  }
  const entry = p.files[`.agents/skills/${p.skillName}/SKILL.md`];
  assert.match(entry, /current main chat takes/);
  assert.match(entry, /parallel/);
  assert.match(entry, /not enforced/);
  const out = path.join(base, 'out');
  writeCodexArtifact(p, out);
  assert.deepEqual(verifyCodexArtifact(out), { teamId: team.manifest.id, fileCount: Object.keys(p.files).length });
});

test('fresh-only output retains an existing user file', () => {
  const { team, base } = fixture();
  const out = path.join(base, 'existing'); mkdirSync(out);
  writeFileSync(path.join(out, 'config.toml'), 'user owned');
  assert.throws(() => writeCodexArtifact(projectCodexTeam(team, { mode: 'guidance' }), out), /already exists/);
  assert.equal(readFileSync(path.join(out, 'config.toml'), 'utf8'), 'user owned');
});

test('artifact verification detects changed and untracked instructions', () => {
  const { team, base } = fixture();
  const p = projectCodexTeam(team, { mode: 'guidance' });
  const out = path.join(base, 'out'); writeCodexArtifact(p, out);
  const role = `.codex/agents/${p.leaderId}.toml`;
  writeFileSync(path.join(out, role), 'changed');
  assert.throws(() => verifyCodexArtifact(out), /Artifact drift/);
  writeFileSync(path.join(out, role), p.files[role]);
  writeFileSync(path.join(out, '.codex/agents/extra.toml'), 'untracked');
  assert.throws(() => verifyCodexArtifact(out), /Untracked artifact/);
});

test('reject traversal ids, traversal artifact paths and duplicate native identities', () => {
  const { team, base } = fixture();
  const invalid = structuredClone(team); invalid.manifest.id = '../escape';
  assert.throws(() => projectCodexTeam(invalid), /Unsafe/);
  const p = projectCodexTeam(team, { mode: 'guidance' }); p.files['../escape'] = 'bad';
  assert.throws(() => writeCodexArtifact(p, path.join(base, 'out')), /Unsafe/);
  const duplicate = structuredClone(team); duplicate.agents[1].canonicalAgentId = duplicate.agents[0].canonicalAgentId;
  assert.throws(() => projectCodexTeam(duplicate, { mode: 'guidance' }), /Duplicate/);
});

test('reject symlink output ancestors', (t) => {
  const { team, base } = fixture();
  const target = path.join(base, 'target'); mkdirSync(target);
  const link = path.join(base, 'link');
  try { symlinkSync(target, link, process.platform === 'win32' ? 'junction' : 'dir'); }
  catch (error) { if (error.code === 'EPERM') return t.skip('Host denies symlink creation'); throw error; }
  assert.throws(() => writeCodexArtifact(projectCodexTeam(team, { mode: 'guidance' }), path.join(link, 'out')), /Symlink/);
});

test('shared loader resolves a saved project customization above embedded source', () => {
  const { team, project, global } = fixture();
  const configRoot = path.join(project, '.crewbee');
  const teamDir = path.join(configRoot, 'teams', 'custom'); mkdirSync(teamDir, { recursive: true });
  writeFileSync(path.join(configRoot, 'crewbee.json'), JSON.stringify({ teams: [{ path: './teams/custom', enabled: true }] }));
  writeFileSync(path.join(teamDir, 'team.manifest.yaml'), stringify(snake({ ...team.manifest, name: 'Saved customized Team' })));
  writeFileSync(path.join(teamDir, 'team.policy.yaml'), stringify(snake({ ...team.policy, workingRules: ['CUSTOMIZATION_MARKER'] })));
  const library = loadCodexLibrary(global, project);
  assert.equal(library.teams[0].manifest.name, 'Saved customized Team');
  const p = projectCodexTeam(library.teams[0], { mode: 'guidance' });
  assert.ok(p.files[`.codex/agents/${p.leaderId}.toml`].includes('CUSTOMIZATION_MARKER'));
  assert.notEqual(p.sourceDigest, projectCodexTeam(team, { mode: 'guidance' }).sourceDigest);
});

test('explicit graph enforcement stays blocked even with guidance opt-in', () => {
  const { team } = fixture();
  const enforce = projectCodexTeam(team, { mode: 'guidance', requireEnforcedDelegation: true });
  assert.ok(enforce.diagnostics.some((d) => d.level === 'error' && d.code === 'delegation-enforcement-unavailable'));
});

test('does not bypass the shared validator to invent a native-only Team shape', () => {
  const { team } = fixture();
  for (const agent of team.agents) agent.runtimeConfig = { requestedTools: [], permission: [] };
  assert.throws(() => projectCodexTeam(team), /must declare at least one/);
});

test('unknown collaboration targets cannot silently become native fallback roles', () => {
  const { team } = fixture();
  team.agents[0].collaboration.defaultConsults.push('unknown-role');
  assert.throws(() => projectCodexTeam(team, { mode: 'guidance' }), /unknown-role/);
});

test('TOML strings preserve quotes, multiline and control characters without code execution', () => {
  const text = '"quoted"\n第二行\\path\t\u007f';
  assert.equal(JSON.parse(tomlString(text)), text);
  assert.ok(tomlString(text).includes('\\u007f'));
});

test('CLI requires explicit selection/roots and refuses unsafe mode', () => {
  const { global, project } = fixture();
  const cli = fileURLToPath(new URL('../../../integrations/codex/.artifacts/build/cli.mjs', import.meta.url));
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', windowsHide: true });
  assert.equal(run('list').status, 1);
  assert.equal(run('inspect', '--global-root', global, '--project', project).status, 1);
  assert.equal(run('inspect', '--global-root', global, '--project', project, '--team', 'coding-team', '--mode', 'typo').status, 1);
  assert.equal(run('list', '--global-root', global, '--project', project).status, 0);
});
