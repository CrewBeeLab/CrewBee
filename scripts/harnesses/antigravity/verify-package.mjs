import { readFile, readdir, lstat } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { validateManifest, validateLogo } from './manifest.mjs';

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
  validateManifest(manifest);
  if (projection.sourceHash !== hashes['crewbee/team.json']) throw new Error('Source provenance mismatch.');
  const team = JSON.parse(await readFile(path.join(directory, 'crewbee/team.json'), 'utf8'));
  const agentIds = team.agents.map(agent => agent.canonicalAgentId ?? agent.metadata.id);
  if (!agentIds.length || new Set(agentIds).size !== agentIds.length || agentIds.some(id => typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))) throw new Error('Invalid source agent inventory.');
  const allowed = ['plugin.json', 'README.md', 'LICENSE', 'checksums.json', 'crewbee/team.json', 'crewbee/projection.json', ...agentIds.map(id => `agents/${id}.md`), ...(manifest.logo ? [manifest.logo] : [])].sort();
  if (JSON.stringify(actual) !== JSON.stringify(allowed)) throw new Error('Bundle release allowlist mismatch.');
  if (manifest.logo) validateLogo(await readFile(path.join(directory, manifest.logo)));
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
// Read the candidate without extracting it into the filesystem.
export async function verifyArchive(directory, archive, digest) {
  const actualHash = createHash('sha256').update(await readFile(archive)).digest('hex');
  if (actualHash !== digest) throw new Error('Archive SHA-256 mismatch.');
  const prefix = path.basename(path.resolve(directory));
  const files = await listFiles(directory);
  const opts = { maxBuffer: 8 * 1024 * 1024, windowsHide: true };
  const members = execFileSync('tar', ['-tzf', archive], opts).toString('utf8').trimEnd().split(/\r?\n/);
  if (JSON.stringify(members.sort()) !== JSON.stringify(files.map(file => `${prefix}/${file}`))) {
    throw new Error('Archive inventory mismatch.');
  }
  for (const file of files) {
    const bytes = execFileSync('tar', ['-xOzf', archive, '--', `${prefix}/${file}`], opts);
    if (!bytes.equals(await readFile(path.join(directory, file)))) throw new Error(`Archive file mismatch: ${file}`);
  }
  return actualHash;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [directory, archive, ...extra] = process.argv.slice(2);
  if (!directory || extra.length) throw new Error('Usage: node verify-package.mjs <plugin-directory> [archive.tgz]');
  const result = await verifyPackage(directory);
  if (archive) {
    const sidecar = (await readFile(`${archive}.sha256`, 'utf8')).trimEnd();
    const [digest, filename] = sidecar.split('  ');
    if (!/^[a-f0-9]{64}$/.test(digest) || filename !== path.basename(archive) ||
        sidecar !== `${digest}  ${filename}`) throw new Error('Invalid archive digest sidecar.');
    result.archiveSha256 = await verifyArchive(directory, archive, digest);
  }
  console.log(JSON.stringify(result));
}
