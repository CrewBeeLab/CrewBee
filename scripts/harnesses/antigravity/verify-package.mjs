import { readFile, readdir, lstat } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

async function listFiles(directory, prefix = '') {
  const found = [];
  for (const name of await readdir(directory)) {
    const stat = await lstat(path.join(directory, name));
    if (stat.isSymbolicLink()) throw new Error('Symlinks are not accepted in a release bundle.');
    const relative = prefix + name;
    if (stat.isDirectory()) found.push(...await listFiles(path.join(directory, name), `${relative}/`));
    else if (stat.isFile()) found.push(relative);
    else throw new Error('Unsupported filesystem entry.');
  }
  return found.sort();
}
export async function verifyPackage(directory) {
  const rootStat = await lstat(directory);
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) throw new Error('Bundle root must be a real directory.');
  const actual = await listFiles(directory);
  const hashes = JSON.parse(await readFile(path.join(directory, 'checksums.json'), 'utf8'));
  const expected = [...Object.keys(hashes), 'checksums.json'].sort();
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error('Bundle file inventory mismatch.');
  for (const name of Object.keys(hashes)) {
    if (name.includes('\\') || name.split('/').some(part => part === '..' || part === '' || part === '.')) throw new Error('Unsafe checksum path.');
    const body = await readFile(path.join(directory, name));
    if (createHash('sha256').update(body).digest('hex') !== hashes[name]) throw new Error(`Checksum mismatch: ${name}`);
  }
  const manifest = JSON.parse(await readFile(path.join(directory, 'plugin.json'), 'utf8'));
  const projection = JSON.parse(await readFile(path.join(directory, 'crewbee/projection.json'), 'utf8'));
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(manifest.name)) throw new Error('Invalid plugin name.');
  if (projection.sourceHash !== hashes['crewbee/team.json']) throw new Error('Source provenance mismatch.');
  const team = JSON.parse(await readFile(path.join(directory, 'crewbee/team.json'), 'utf8'));
  const agentIds = team.agents.map(agent => agent.canonicalAgentId ?? agent.metadata.id);
  if (!agentIds.length || new Set(agentIds).size !== agentIds.length || agentIds.some(id => typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))) throw new Error('Invalid source agent inventory.');
  const allowed = ['plugin.json', 'README.md', 'LICENSE', 'checksums.json', 'crewbee/team.json', 'crewbee/projection.json', ...agentIds.map(id => `agents/${id}.md`)].sort();
  if (JSON.stringify(actual) !== JSON.stringify(allowed)) throw new Error('Bundle release allowlist mismatch.');
  if (manifest.name !== `crewbee-${team.manifest.id}` || manifest.version !== team.manifest.version || projection.leader !== team.manifest.leader.agentRef) throw new Error('Bundle Team identity mismatch.');
  const agents = actual.filter(name => /^agents\/[^/]+\.md$/.test(name));
  for (const name of agents) {
    const text = await readFile(path.join(directory, name), 'utf8');
    const metadata = parse(text.split('---\n')[1]);
    if (`agents/${metadata.name}.md` !== name || !Array.isArray(metadata.tools) || metadata.inheritMcp !== false) throw new Error('Invalid agent metadata.');
  }
  if (!agents.includes(`agents/${projection.leader}.md`)) throw new Error('Leader profile missing.');
  return { plugin: manifest.name, version: manifest.version, files: actual.length, agents: agents.length, hostVerified: false };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(JSON.stringify(await verifyPackage(process.argv[2])));
