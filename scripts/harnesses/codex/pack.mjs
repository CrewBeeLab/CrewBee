// Local packaging only. Deliberately no npm publish, install hooks, registry mutation or root build.
import { mkdtemp, mkdir, copyFile, readFile, writeFile, readdir, lstat, rename } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { buildMarketplace } from './marketplace.mjs';

// ESM resolves static imports before evaluating build.mjs. Load only after it finishes.
await import('./build.mjs');
const { CODEX_ADAPTER_VERSION, loadCodexLibrary, projectCodexTeam, writeCodexArtifact, verifyCodexArtifact } = await import('../../../integrations/codex/.artifacts/build/adapter.mjs');

const root = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const releases = path.join(root, 'integrations/codex/.artifacts/releases');
await mkdir(releases, { recursive: true });
const release = await mkdtemp(path.join(releases, `${CODEX_ADAPTER_VERSION}-`));
const bundle = path.join(release, 'crewbee-codex'); await mkdir(bundle);
const config = path.join(release, 'fixture-global'); await mkdir(config);
await writeFile(path.join(config, 'crewbee.json'), JSON.stringify({ teams: [{ id: 'coding-team', enabled: true }] }));
const library = loadCodexLibrary(config, release);
const team = library.teams.find((candidate) => candidate.manifest.id === 'coding-team');
if (library.loadIssues?.length || !team || library.teams.length !== 1) throw new Error('Package fixture must load exactly coding-team without diagnostics');
const projection = projectCodexTeam(team, { mode: 'guidance' });
writeCodexArtifact(projection, path.join(bundle, 'project'));
verifyCodexArtifact(path.join(bundle, 'project'));
await mkdir(path.join(bundle, 'bin'));
await copyFile(path.join(root, 'integrations/codex/.artifacts/build/cli.mjs'), path.join(bundle, 'bin/crewbee-codex.mjs'));
await copyFile(path.join(root, 'integrations/codex/.artifacts/build/adapter.mjs'), path.join(bundle, 'bin/adapter.mjs'));
// Explicit reviewed inputs only: future notes, caches or symlinked files are not package inputs.
async function copyInput(relative, target) {
  const source = path.join(root, relative);
  for (let cursor = source; cursor !== root; cursor = path.dirname(cursor)) {
    if ((await lstat(cursor)).isSymbolicLink()) throw new Error(`Symlink package input: ${relative}`);
  }
  if (!(await lstat(source)).isFile()) throw new Error(`Non-file package input: ${relative}`);
  await mkdir(path.dirname(target), { recursive: true });
  await copyFile(source, target);
}
await copyInput('integrations/codex/plugin/README.md', path.join(bundle, 'README.md'));
await copyInput('LICENSE', path.join(bundle, 'licenses/CrewBee-LICENSE'));
const lock = JSON.parse(await readFile(path.join(root, 'package-lock.json'), 'utf8'));
const require = createRequire(import.meta.url);
for (const dep of ['yaml', 'zod']) {
  const pkg = require.resolve(dep + '/package.json');
  if (JSON.parse(await readFile(pkg, 'utf8')).version !== lock.packages['node_modules/' + dep].version) throw Error('Dependency version mismatch: ' + dep);
  const license = path.join(path.dirname(pkg), 'LICENSE');
  if (!(await lstat(license)).isFile()) throw Error('Invalid license: ' + dep);
  await copyFile(license, path.join(bundle, 'licenses', dep + '-LICENSE'));
}
const market = path.join(bundle, 'marketplace');
await buildMarketplace(market, projection, copyInput);
await writeFile(path.join(bundle, 'release.json'), JSON.stringify({
  name: 'crewbee-codex', version: CODEX_ADAPTER_VERSION, maturity: 'preview',
  node: '>=24', target: 'codex-cli 0.177.4', sourceDigest: projection.sourceDigest,
  collaborationAcceptance: 'not-run', policyMode: 'guidance',
}, null, 2) + '\n');
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
async function hashFiles(dir, prefix = '', hashes = {}) {
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const relative = prefix + entry.name;
    if (entry.isSymbolicLink()) throw new Error(`Symlink package content: ${relative}`);
    if (entry.isDirectory()) await hashFiles(path.join(dir, entry.name), relative + '/', hashes);
    else if (entry.isFile()) hashes[relative] = digest(await readFile(path.join(dir, entry.name)));
    else throw new Error(`Non-file package content: ${relative}`);
  }
  return hashes;
}
const hashes = await hashFiles(bundle);
await writeFile(path.join(bundle, 'SHA256SUMS.json'), JSON.stringify(hashes, null, 2) + '\n');
const tarball = path.join(release, `crewbee-codex-${CODEX_ADAPTER_VERSION}.tgz`);
const pendingTarball = tarball + '.pending';
const tar = spawnSync('tar', ['-czf', pendingTarball, '-C', release, 'crewbee-codex'], { encoding: 'utf8', windowsHide: true });
if (tar.status !== 0) throw new Error(`tar failed: ${tar.error?.message ?? tar.stderr}`);
// Archive validation checks exact file list and unpacked checksums in a new directory.
const unpacked = path.join(release, 'unpacked'); await mkdir(unpacked);
const extract = spawnSync('tar', ['-xzf', pendingTarball, '-C', unpacked], { encoding: 'utf8', windowsHide: true });
if (extract.status !== 0) throw new Error(`tar verification failed: ${extract.stderr}`);
const expected = { ...hashes, 'SHA256SUMS.json': digest(await readFile(path.join(bundle, 'SHA256SUMS.json'))) };
const actual = await hashFiles(unpacked);
const expectedPaths = Object.keys(expected).map((file) => `crewbee-codex/${file}`).sort();
if (JSON.stringify(Object.keys(actual).sort()) !== JSON.stringify(expectedPaths)) throw new Error('Packed file list mismatch');
for (const [relative, hash] of Object.entries(expected)) {
  if (actual[`crewbee-codex/${relative}`] !== hash) throw new Error(`Packed checksum mismatch: ${relative}`);
}
verifyCodexArtifact(path.join(unpacked, 'crewbee-codex/project'));
const smoke = spawnSync(process.execPath, [path.join(unpacked, 'crewbee-codex/bin/crewbee-codex.mjs'), '--help'], { encoding: 'utf8', cwd: unpacked, windowsHide: true });
if (smoke.status !== 0 || !smoke.stdout.includes('CrewBee Codex')) throw new Error(`Packed CLI smoke failed: ${smoke.stderr}`);
// Local marketplace ZIP always has the catalog at archive root, never a plugin-only portal ZIP.
const zip = path.join(release, 'crewbee-local-' + CODEX_ADAPTER_VERSION + '.zip');
const skillsZip = path.join(release, 'crewbee-skills-' + CODEX_ADAPTER_VERSION + '.zip');
async function zipAndVerify(file, src, paths, output) {
  const staging = file + '.pending';
  const dest = path.join(release, output);
  await mkdir(dest);
  for (const args of [['--format', 'zip', '-cf', staging, '-C', src, ...paths], ['-xf', staging, '-C', dest]]) {
    const run = spawnSync('tar', args, { encoding: 'utf8', windowsHide: true });
    if (run.status !== 0) throw Error('ZIP operation failed: ' + (run.error?.message ?? run.stderr));
  }
  const hashes = await hashFiles(src);
  if (JSON.stringify(await hashFiles(dest)) !== JSON.stringify(hashes)) throw Error('ZIP drift: ' + output);
  return Object.keys(hashes).length;
}
const marketplaceFiles = await zipAndVerify(zip, market, ['.agents', 'plugins', 'README.md'], 'market-check');
const pluginFiles = await zipAndVerify(skillsZip, path.join(market, 'plugins/crewbee-codex'),
  ['plugin.json', 'assets', 'skills', 'LICENSE'], 'skills-check');
const sha256 = {};
for (const file of [tarball, zip, skillsZip]) sha256[path.basename(file)] = digest(await readFile(file + '.pending'));
await writeFile(path.join(release, 'SHA256SUMS'), Object.entries(sha256).map(([file, hash]) => hash + '  ' + file + '\n').join(''));
await rename(pendingTarball, tarball);
await rename(zip + '.pending', zip);
await rename(skillsZip + '.pending', skillsZip);
const report = { version: CODEX_ADAPTER_VERSION, tarball, zip, skillsZip, sha256, teamDigest: projection.sourceDigest,
  files: Object.keys(hashes).length, marketplaceFiles, pluginFiles,
  unpackedChecksumVerification: true, standaloneCliSmoke: true, published: false };
await writeFile(path.join(release, 'pack-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
