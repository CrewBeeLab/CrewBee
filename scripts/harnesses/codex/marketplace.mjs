import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

const json = value => JSON.stringify(value, null, 2) + '\n';
const name = 'crewbee-codex';

export async function buildMarketplace(dir, projection, copyInput) {
  if (projection.teamId !== 'coding-team' || projection.diagnostics.some(d => d.level === 'error')) {
    throw Error('Expected reviewed coding-team projection');
  }
  const plugin = path.join(dir, 'plugins', name);
  const setup = path.join(plugin, 'skills/crewbee-setup');
  const leader = path.join(plugin, 'skills', projection.skillName);
  async function put(file, value) {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, value, { flag: 'wx' });
  }
  await put(path.join(dir, '.agents/plugins/marketplace.json'), json({
    name: 'crewbee-local', interface: { displayName: 'CrewBee Preview' },
    plugins: [{ name, source: { source: 'local', path: './plugins/' + name },
      policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' }, category: 'Developer Tools' }],
  }));
  const manifestPath = path.join(plugin, 'plugin.json');
  await copyInput('integrations/codex/plugin/plugin.json', manifestPath);
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  if (manifest.name !== name || manifest.version !== projection.adapterVersion) throw Error('Plugin version or name mismatch');
  await copyInput('assets/crewbee-icon-nobg.png', path.join(plugin, 'assets/crewbee.png'));
  await copyInput('LICENSE', path.join(plugin, 'LICENSE'));
  await copyInput('integrations/codex/plugin/README.md', path.join(dir, 'README.md'));
  for (const relative of ['SKILL.md', 'scripts/setup.mjs', 'scripts/project.mjs']) {
    await copyInput('integrations/codex/plugin/skills/crewbee-setup/' + relative, path.join(setup, relative));
  }
  const roles = {};
  for (const id of projection.agentIds) {
    const content = projection.files['.codex/agents/' + id + '.toml'];
    roles[id] = createHash('sha256').update(content).digest('hex');
    await put(path.join(setup, 'references/roles', id + '.toml'), content);
  }
  const index = json({ team: projection.teamId, version: projection.teamVersion, sourceDigest: projection.sourceDigest, roles });
  await put(path.join(setup, 'references/roles.json'), index);
  await put(path.join(leader, 'references/roles.json'), index);
  for (const skill of [leader, setup]) {
    const label = skill === setup ? 'Set up project roles' : 'Delegate coding work';
    await put(path.join(skill, 'agents/openai.yaml'),
      'interface:\n  display_name: CrewBee - ' + label + '\n  short_description: ' + label + '\npolicy:\n  allow_implicit_invocation: false\n');
  }
  const prefix = '.agents/skills/' + projection.skillName + '/';
  for (const file of ['references/projection.json', 'references/team.json', 'references/leader.md']) {
    await put(path.join(leader, file), projection.files[prefix + file]);
  }
  const skill = projection.files[prefix + 'SKILL.md'];
  const gate = 'Before using this plugin Team, check the selected project and compare all project .codex/agents/<name>.toml file bytes with [the role hashes](references/roles.json). Check for shadowing role declarations and duplicate project skills. On missing, changed, ambiguous or unverifiable roles, stop and report the discrepancy. Suggest crewbee-setup for a read-only comparison. Never install or replace roles from this skill. Hashes do not prove active role selection.\n\n';
  await put(path.join(leader, 'SKILL.md'), skill.replace('Read [Leader contract]', gate + 'Read [Leader contract]'));
}
