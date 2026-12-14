// Explicit project only. No network, Codex process or automatic replacement of existing files.
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { homedir } from 'node:os';
import { parseArgs } from 'node:util';

import { prepareActivation, readTeam } from './project.mjs';

const { values } = parseArgs({ options: {
  project: { type: 'string' }, apply: { type: 'boolean' }, activate: { type: 'boolean' },
  'from-export': { type: 'string' }, 'approve-plan': { type: 'string' },
} });
if (values['from-export'] !== undefined && (!values.activate || !path.isAbsolute(values['from-export']))) {
  throw Error('A trusted export needs --activate and an absolute --from-export directory');
}
if (values['approve-plan'] && !(values.activate && values.apply)) throw Error('Use --approve-plan with --activate --apply');
if (!values.project || !path.isAbsolute(values.project)) throw Error('Specify --project ABSOLUTE_DIRECTORY');
const root = path.resolve(values.project);
const personal = homedir();
const protectedRoots = [path.join(personal, '.codex'), process.env.CODEX_HOME].filter(Boolean);
if (root === path.parse(root).root || !path.relative(personal, root) || protectedRoots.some(dir => {
  const rel = path.relative(dir, root);
  return !path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep);
})) throw Error('Choose a project directory outside personal configuration');
const roles = path.join(root, '.codex', 'agents');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const stat = file => lstatSync(file, { throwIfNoEntry: false });
function checkDirectories(dir) {
  for (let p = dir; ; p = path.dirname(p)) {
    const entry = stat(p);
    if (entry && (!entry.isDirectory() || entry.isSymbolicLink())) throw Error('Unsafe directory: ' + p);
    if (p === path.dirname(p)) break;
  }
}
checkDirectories(roles);
if (!stat(root)?.isDirectory()) throw Error('Project must already exist');
const { index, templates, playbook } = readTeam(values['from-export'], checkDirectories);
const names = Object.keys(index.roles);
if (!names.length || names.some(id => !/^[a-z][a-z0-9-]{0,49}$/.test(id))) throw Error('Invalid role index');
const rows = names.map(id => {
  const file = id + '.toml';
  const template = path.join(templates, file);
  if (!stat(template)?.isFile()) throw Error('Invalid template: ' + file);
  const bytes = readFileSync(template);
  if (digest(bytes) !== index.roles[id]) throw Error('Template changed: ' + file);
  const target = path.join(roles, file);
  const entry = stat(target);
  const state = !entry ? 'missing' : entry.isFile() && entry.nlink === 1 && digest(readFileSync(target)) === index.roles[id] ? 'match' : 'conflict';
  return { id, target, state, bytes };
});
// Codex resolves roles by name, even in nested directories. Do not merge with unreviewed files.
const extras = stat(roles) ? readdirSync(roles).filter(file => !rows.some(row => path.basename(row.target) === file)) : [];
const activation = values.activate && prepareActivation({ root, index, playbook, rows, checkDirectories });
const conflicts = extras.length > 0 || rows.some(row => row.state === 'conflict') || Boolean(activation?.conflicts.length);
if (values.apply && !conflicts) {
  if (activation && values['approve-plan'] !== activation.plan) throw Error('Preview again and supply --approve-plan with the exact plan digest');
  if (!stat(roles)) mkdirSync(roles, { recursive: true });
  for (const row of rows) {
    if (row.state !== 'missing') continue;
    checkDirectories(roles);
    writeFileSync(row.target, row.bytes, { flag: 'wx' });
    if (digest(readFileSync(row.target)) !== index.roles[row.id]) throw Error('Verification failed: ' + row.id);
    row.state = 'created';
  }
  if (activation) activation.apply();
}
console.log(JSON.stringify({ team: index.team, version: index.version, sourceDigest: index.sourceDigest,
  project: root, extras, roles: Object.fromEntries(rows.map(r => [r.id, r.state])),
  activation: activation ? { ...activation, apply: undefined } : undefined,
  nativeSelectionVerified: false }, null, 2));
if (conflicts) process.exitCode = 2;
else if (rows.some(row => row.state === 'missing') || (activation && !values.apply && activation.pending)) process.exitCode = 3;
