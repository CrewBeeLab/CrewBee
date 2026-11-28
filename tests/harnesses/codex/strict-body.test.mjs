import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { stringify } from 'yaml';
import { loadCodexLibrary, projectCodexTeam } from '../../../integrations/codex/.artifacts/build/adapter.mjs';

const artifacts = fileURLToPath(new URL('../../../integrations/codex/.artifacts/strict-body-tests/', import.meta.url));
const cli = fileURLToPath(new URL('../../../integrations/codex/.artifacts/build/cli.mjs', import.meta.url));
mkdirSync(artifacts, { recursive: true });
const snake = (value) => Array.isArray(value) ? value.map(snake) : value && typeof value === 'object'
  ? Object.fromEntries(Object.entries(value).map(([key, val]) => [key.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase()), snake(val)])) : value;

function overrideFixture(scope, body, includeBody) {
  const root = mkdtempSync(path.join(artifacts, scope + '-'));
  const global = path.join(root, 'global');
  const project = path.join(root, 'project');
  mkdirSync(global); mkdirSync(project);
  writeFileSync(path.join(global, 'crewbee.json'), JSON.stringify({ config_version: 3, teams: [{ id: 'coding-team', enabled: true }] }));
  const base = loadCodexLibrary(global, project).teams.find((team) => team.manifest.id === 'coding-team');
  assert.ok(base);
  const configRoot = scope === 'global' ? global : path.join(project, '.crewbee');
  const teamRoot = path.join(configRoot, 'teams/custom'); mkdirSync(teamRoot, { recursive: true });
  const sources = scope === 'global' ? [{ id: 'coding-team', enabled: true }] : [];
  sources.push({ path: './teams/custom', enabled: true });
  writeFileSync(path.join(configRoot, 'crewbee.json'), JSON.stringify({ config_version: 3, teams: sources }));
  writeFileSync(path.join(teamRoot, 'team.manifest.yaml'), stringify(snake({ ...base.manifest, name: 'Strict body override' })));
  const agent = base.agents.find((item) => item.metadata.id === base.manifest.leader.agentRef);
  const { metadata, canonicalAgentId, promptProjection, ...fields } = agent;
  const raw = { id: metadata.id, name: 'Custom Leader', ...snake(fields) };
  if (includeBody !== undefined) raw.prompt_projection = { include: ['responsibility_core', ...(includeBody ? ['supplemental_notes'] : [])] };
  const profile = path.join(teamRoot, 'leader.agent.md');
  writeFileSync(profile, `---\n${stringify(raw)}---\n${body}\n`);
  return { root, global, project, profile, leaderId: metadata.id, base };
}

for (const scope of ['global', 'project']) {
  for (const [kind, body, diagnostic] of [
    ['unsectioned', 'BODY_PREAMBLE_MUST_NOT_DISAPPEAR', /outside ## sections/],
    ['duplicate-normalized-key', '## Supplemental Notes\nFIRST_BODY_VALUE\n\n## Supplemental-Notes\nSECOND_BODY_VALUE', /Duplicate markdown body section key/],
  ]) {
    test(`${scope} ${kind} override is diagnosed and cannot export an embedded fallback`, () => {
      const fixture = overrideFixture(scope, body);
      const library = loadCodexLibrary(fixture.global, fixture.project);
      assert.ok(library.loadIssues.some((issue) => diagnostic.test(issue.message)), JSON.stringify(library.loadIssues));
      const fallback = library.teams.find((team) => team.manifest.id === 'coding-team');
      assert.ok(fallback, 'Shared loader may preserve an embedded fallback, but export must not silently accept it');
      const fallbackLeader = fallback.agents.find((agent) => agent.metadata.id === fixture.leaderId);
      assert.notEqual(fallbackLeader.metadata.name, 'Custom Leader');
      const output = path.join(fixture.root, 'export');
      const result = spawnSync(process.execPath, [cli, 'export', '--global-root', fixture.global, '--project', fixture.project, '--team', 'coding-team', '--mode', 'guidance', '--out', output], { encoding: 'utf8', windowsHide: true });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /Resolve loader diagnostics before exporting/);
      assert.match(result.stderr, diagnostic);
      assert.equal(existsSync(output), false);
    });
  }
  for (const include of [undefined, true, false]) {
    test(`${scope} supplemental body survives loading and respects projection include=${include}`, () => {
      const marker = 'CODEX_VALID_SUPPLEMENT_2718';
      const fixture = overrideFixture(scope, `## Supplemental Notes\n${marker}`, include);
      const sourceBefore = readFileSync(fixture.profile, 'utf8');
      const library = loadCodexLibrary(fixture.global, fixture.project);
      assert.deepEqual(library.loadIssues, []);
      const team = library.teams.find((item) => item.manifest.id === 'coding-team');
      const leader = team.agents.find((item) => item.metadata.id === fixture.leaderId);
      assert.match(JSON.stringify(leader.extraSections), new RegExp(marker));
      const projection = projectCodexTeam(team, { mode: 'guidance' });
      const role = projection.files[`.codex/agents/${fixture.leaderId}.toml`];
      assert.equal(role.includes(marker), include !== false);
      assert.match(projection.files[`.agents/skills/${projection.skillName}/references/team.json`], new RegExp(marker));
      assert.equal(readFileSync(fixture.profile, 'utf8'), sourceBefore);
    });
  }
}
