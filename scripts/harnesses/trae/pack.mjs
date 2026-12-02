import { mkdir, mkdtemp, readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { output } from './build.mjs';
import { copyPackageFile, packageSourceFiles, verifyThenPromoteArchive } from './package-files.mjs';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const require = createRequire(import.meta.url);
const { TRAE_ADAPTER_VERSION } = require(path.join(output, 'adapter.cjs'));
const release = await mkdtemp(path.join(root, 'integrations/trae/.artifacts/release-'));
const stage = path.join(release, 'crewbee-trae');
await mkdir(stage);
for (const name of ['adapter.cjs', 'cli.cjs', 'BUILD.json']) await copyPackageFile(output, name, path.join(stage, name));
for (const [source, target] of packageSourceFiles) await copyPackageFile(root, source, path.join(stage, target));
// Bundled dependencies retain their own notices; there is no install-time lifecycle script.
for (const name of ['yaml', 'zod']) {
  const target = path.join(stage, 'licenses', name);
  await mkdir(target, { recursive: true });
  await copyPackageFile(path.dirname(require.resolve(`${name}/package.json`)), 'LICENSE', path.join(target, 'LICENSE'));
}
await writeFile(path.join(stage, 'package.json'), JSON.stringify({
  name: 'crewbee-trae-candidate', version: TRAE_ADAPTER_VERSION, private: true, license: 'MIT', engines: { node: '>=20' },
  description: 'Offline native asset candidate exporter; not a TRAE runtime plugin',
}, null, 2) + '\n');
async function inventory(directory, prefix = '') {
  const files = {};
  for (const entry of (await readdir(directory, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const relative = prefix + entry.name;
    if (entry.isSymbolicLink()) throw new Error('Symlink in package');
    if (entry.isDirectory()) Object.assign(files, await inventory(path.join(directory, entry.name), relative + '/'));
    else files[relative] = createHash('sha256').update(await readFile(path.join(directory, entry.name))).digest('hex');
  }
  return files;
}
const checksums = await inventory(stage);
await writeFile(path.join(stage, 'checksums.json'), JSON.stringify(checksums, null, 2) + '\n');
function run(command, args, cwd = release) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', windowsHide: true });
  if (result.error || result.status !== 0) throw new Error(`${command}: ${result.error?.message ?? result.stderr}`);
  return result.stdout;
}
const archive = path.join(release, `crewbee-trae-${TRAE_ADAPTER_VERSION}.tar.gz`);
const candidate = `${archive}.pending`;
run('tar', ['-czf', candidate, '-C', release, 'crewbee-trae']);
await verifyThenPromoteArchive(candidate, archive, async () => {
  const entries = run('tar', ['-tzf', candidate]).split(/\r?\n/).filter(Boolean);
  if (entries.some((entry) => !entry.startsWith('crewbee-trae/') || entry.includes('..'))) throw new Error('Unsafe archive entry');
  const unpack = path.join(release, 'smoke'); await mkdir(unpack);
  run('tar', ['-xzf', candidate, '-C', unpack]);
  const unpacked = path.join(unpack, 'crewbee-trae');
  const actual = await inventory(unpacked);
  delete actual['checksums.json'];
  if (JSON.stringify(actual) !== JSON.stringify(checksums)) throw new Error('Archive content mismatch');
  run(process.execPath, [path.join(unpacked, 'cli.cjs'), '--team', path.join(unpacked, 'example-team'),
    '--out', path.join(unpack, 'exported'), '--mode', 'native', '--acknowledge-owner-policy'], unpack);
  const manifest = JSON.parse(await readFile(path.join(unpack, 'exported/manifest.json'), 'utf8'));
  if (manifest.members.length !== 3 || manifest.runtimeVerified !== false) throw new Error('Packed CLI smoke failed');
});
const sha256 = createHash('sha256').update(await readFile(archive)).digest('hex');
await writeFile(`${archive}.sha256`, `${sha256}  ${path.basename(archive)}\n`);
await writeFile(path.join(release, 'verification.json'), JSON.stringify({ archive: path.basename(archive), sha256,
  fileCount: Object.keys(checksums).length, smoke: 'passed-offline', runtimeVerified: false }, null, 2) + '\n');
console.log(JSON.stringify({ archive, sha256, smoke: 'passed-offline', runtimeVerified: false }));
