// Only read known files. Never evaluate code from an export or a project.
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const stat = file => lstatSync(file, { throwIfNoEntry: false });
const safeId = id => typeof id === 'string' && /^[a-z][a-z0-9-]{0,49}$/.test(id);
const plain = entry => entry?.isFile() && entry.nlink === 1;
const own = file => {
  if (!plain(stat(file))) throw Error('Expected a regular unlinked file: ' + file);
  return readFileSync(file);
};

export function readTeam(source, checkDirectories) {
  const setup = fileURLToPath(new URL('../references/', import.meta.url));
  const base = source ? path.resolve(source) : setup;
  checkDirectories(base);
  const meta = JSON.parse(own(path.join(base, source ? 'crewbee-codex-receipt.json' : 'roles.json')));
  const team = source ? meta.teamId : meta.team;
  if (!safeId(team) || !/^[a-f0-9]{64}$/.test(meta.sourceDigest)) throw Error('Invalid Team identity');
  const skill = source ? path.join(base, '.agents/skills', 'crewbee-' + team)
    : path.resolve(setup, '../../crewbee-coding-team');
  const templates = path.join(base, source ? '.codex/agents' : 'roles');
  checkDirectories(templates);
  checkDirectories(path.join(skill, 'references'));
  const files = {};
  function read(dir, name) {
    const data = own(path.join(dir, name));
    if (source) {
      const key = path.relative(base, path.join(dir, name)).split(path.sep).join('/');
      if (meta.files?.[key] !== sha(data)) throw Error('Export drift: ' + key);
      files[key] = true;
    }
    return data;
  }
  const playbook = {};
  for (const name of ['leader.md', 'projection.json', 'team.json']) {
    playbook[name] = read(skill, 'references/' + name);
  }
  const info = JSON.parse(playbook['projection.json']);
  if (info.schemaVersion !== 1 || info.teamId !== team || info.skillName !== 'crewbee-' + team ||
      !Array.isArray(info.agentIds) || !info.agentIds.every(safeId) || !info.agentIds.includes(info.leaderId) ||
      new Set(info.agentIds).size !== info.agentIds.length || info.sourceDigest !== meta.sourceDigest ||
      sha(playbook['team.json']) !== info.sourceDigest || info.diagnostics.some(item => item.level === 'error')) {
    throw Error('Invalid Team projection');
  }
  const roles = Object.fromEntries(info.agentIds.map(id => {
    const bytes = read(templates, id + '.toml');
    if (!bytes.toString('utf8').startsWith('name = "' + id + '"\n')) throw Error('Unexpected role identity: ' + id);
    return [id, sha(bytes)];
  }));
  const index = { team, version: info.teamVersion, sourceDigest: info.sourceDigest, roles };
  if (source) {
    read(skill, 'SKILL.md');
    if (meta.schemaVersion !== 1 || meta.teamVersion !== index.version || meta.mode !== info.mode ||
        Object.keys(meta.files).length !== Object.keys(files).length) throw Error('Unexpected export inventory');
  } else if (JSON.stringify(meta) !== JSON.stringify(index)) throw Error('Bundled Team changed');
  playbook['roles.json'] = Buffer.from(JSON.stringify(index, null, 2) + '\n');
  return { index, templates, playbook };
}

const begin = '<!-- CrewBee project team -->';
const end = '<!-- /CrewBee project team -->';

export function prepareActivation({ root, index, playbook, rows, checkDirectories }) {
  const directory = path.join(root, '.codex/crewbee');
  const target = path.join(root, 'AGENTS.md');
  checkDirectories(directory);
  const conflicts = [];
  const configPath = path.join(root, '.codex/config.toml');
  const config = stat(configPath) ? own(configPath) : null;
  // Catch common incompatible settings. This is not a substitute for host config resolution.
  const lines = config?.toString('utf8').split(/\r?\n/) ?? [];
  let section = '';
  for (const line of lines) {
    const key = line.split('#')[0].replace(/[\s"']/g, '');
    if (key.startsWith('[')) section = key;
    if (key === 'agents.enabled=false' || (section === '[agents]' && key === 'enabled=false')) {
      conflicts.push('Project configuration disables subagents');
    }
    if (/^\[agents\./.test(key) || /^agents\.[^.]+\./.test(key)) {
      conflicts.push('Review existing role declarations in .codex/config.toml');
      break;
    }
  }
  const entries = Object.entries(playbook);
  const hashes = Object.fromEntries(entries.map(([name, bytes]) => [name, sha(bytes)]));
  const leader = JSON.parse(playbook['projection.json']).leaderId;
  const block = [
    begin,
    '## CrewBee project team: ' + index.team,
    'Team digest: ' + index.sourceDigest,
    'For substantive work within this Team scope, including investigations and reviews, use this project Team automatically unless the user opts out. Keep trivial tasks local.',
    'The main chat owns the ' + leader + ' role. First read .codex/crewbee/leader.md and .codex/crewbee/projection.json. Respect the allowed delegation edges and report capability gaps.',
    'Check .codex/crewbee/roles.json and the installed .codex/agents/*.toml against the pinned Team. Stop if roles are missing, changed, shadowed or unselectable. Never substitute a task label for a role.',
    'Explicitly delegate independent work in parallel to the appropriate native subagents using exact agent_type names. Collect evidence, then pass it to a separate permitted reviewer for independent verification. Report actual assignments, gaps and results.',
    'Available roles: ' + Object.keys(index.roles).join(', ') + '.',
    'Respect project constraints, parent sandbox and approvals. Never claim role isolation. If the user limits the task to one agent, do not delegate.',
    end,
  ].join('\n');
  const shadow = path.join(root, 'AGENTS.override.md');
  if (stat(shadow)) conflicts.push('AGENTS.override.md may supersede AGENTS.md');
  const prior = stat(target);
  const old = prior ? own(target) : Buffer.alloc(0);
  const text = old.toString('utf8');
  if (!Buffer.from(text).equals(old) || text.includes('\0')) conflicts.push('Expected UTF-8 AGENTS.md');
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  const normalized = text.replaceAll('\r\n', '\n');
  const found = normalized.includes(begin) || normalized.includes(end);
  if (found && (!normalized.includes(block) || normalized.split(begin).length !== 2 ||
      normalized.split(end).length !== 2)) conflicts.push('Existing CrewBee instructions differ');
  const addition = found ? '' : ((old.length ? newline + newline : '') + block.replaceAll('\n', newline) + newline);
  const configuredLimit = config?.toString('utf8').match(/^\s*project_doc_max_bytes\s*=\s*([0-9_]+)/m);
  const limit = configuredLimit ? Number(configuredLimit[1].replaceAll('_', '')) : 32768;
  if (old.length + Buffer.byteLength(addition) > limit) conflicts.push('Project instructions exceed the configured or default limit');
  const missing = [];
  for (const [name, bytes] of entries) {
    const file = path.join(directory, name);
    if (!stat(file)) missing.push(name);
    else if (!own(file).equals(bytes)) conflicts.push('Modified project copy: ' + name);
  }
  if (stat(directory) && readdirSync(directory).some(name => !Object.hasOwn(playbook, name))) {
    conflicts.push('Unrecognized project Team files');
  }
  const plan = sha(JSON.stringify({ root, index, hashes, missing, config: config && sha(config), existing: prior ? sha(old) : null,
    addition, roles: rows.map(row => [row.id, row.state]) }));
  return {
    plan, conflicts, pending: Boolean(addition || missing.length || rows.some(row => row.state === 'missing')),
    addFiles: missing.map(name => '.codex/crewbee/' + name), appendInstructions: addition,
    apply() {
      checkDirectories(directory);
      if (missing.length) mkdirSync(directory, { recursive: true });
      for (const name of missing) writeFileSync(path.join(directory, name), playbook[name], { flag: 'wx' });
      for (const [name, bytes] of entries) {
        if (!own(path.join(directory, name)).equals(bytes)) throw Error('Team changed during activation');
      }
      for (const row of rows) if (!own(row.target).equals(row.bytes)) throw Error('Role changed during activation');
      if (stat(shadow) || (prior ? !own(target).equals(old) : stat(target))) throw Error('Instructions changed during activation');
      if (addition) writeFileSync(target, addition, { flag: prior ? 'a' : 'wx' });
      if (!own(target).equals(Buffer.concat([old, Buffer.from(addition)]))) throw Error('Check project instructions');
      this.pending = false;
    },
  };
}
