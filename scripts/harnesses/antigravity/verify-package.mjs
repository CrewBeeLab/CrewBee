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
  const hashes = JSON.parse(await readFile(path.join(directory, 'checksums.json'), 'utf8'));
  const actual = await listFiles(directory);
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
