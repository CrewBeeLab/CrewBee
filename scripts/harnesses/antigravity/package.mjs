import { mkdir, writeFile, readFile, rename } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildAdapter, createArtifactDirectory, root } from './build.mjs';
import { verifyArchive, verifyPackage } from './verify-package.mjs';
import { logoPath } from './manifest.mjs';

export async function packageTeam(teamDirectory, routing = 'owner-mediated', release) {
  const { modulePath } = await buildAdapter();
  const adapter = await import(pathToFileURL(modulePath).href);
  const team = adapter.loadAntigravityTeam(teamDirectory);
  if (release && release.version !== team.manifest.version) throw new Error('Release tag must match team.manifest.yaml version.');
  const bundle = adapter.projectAntigravityTeam(team, { routing });
  const directory = await createArtifactDirectory('package-');
  const pluginDirectory = path.join(directory, bundle.pluginName);
  const files = { ...bundle.files, 'LICENSE': await readFile(path.join(root, 'LICENSE'), 'utf8') };
  if (release) {
    const manifest = JSON.parse(files['plugin.json']);
    manifest.logo = logoPath;
    if (release.author) manifest.author = release.author;
    if (release.homepage) manifest.homepage = release.homepage;
    if (release.repository) manifest.repository = release.repository;
    files['plugin.json'] = JSON.stringify(manifest, null, 2) + '\n';
    files[logoPath] = await readFile(path.join(root, 'assets/crewbee-icon-nobg.png'));
  }
  const hashes = {};
  for (const [name, body] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    const target = path.join(pluginDirectory, name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, body, { flag: 'wx' });
    hashes[name] = createHash('sha256').update(body).digest('hex');
  }
  await writeFile(path.join(pluginDirectory, 'checksums.json'), JSON.stringify(hashes, null, 2) + '\n', { flag: 'wx' });
  const archive = path.join(directory, `${bundle.pluginName}.tgz`);
  await verifyPackage(pluginDirectory);
  // Explicit files prevent unrelated entries from entering the archive. Incomplete
  // archives never receive the final .tgz name, even when tar writes then fails.
  const pendingArchive = `${archive}.partial`;
  const archiveEntries = [...Object.keys(hashes), 'checksums.json'].sort().map(name => `${bundle.pluginName}/${name}`);
  const tar = spawnSync('tar', ['-czf', pendingArchive, '-C', directory, '--', ...archiveEntries], { encoding: 'utf8' });
  if (tar.status !== 0) throw new Error(`tar failed: ${tar.error?.message ?? tar.stderr}`);
  const archiveSha256 = createHash('sha256').update(await readFile(pendingArchive)).digest('hex');
  if (release) await verifyArchive(pluginDirectory, pendingArchive, archiveSha256);
  await writeFile(`${archive}.sha256`, `${archiveSha256}  ${path.basename(archive)}\n`, { flag: 'wx' });
  await rename(pendingArchive, archive);
  return { pluginDirectory, archive, archiveSha256, leader: bundle.leader, warnings: bundle.warnings };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [teamDirectory, routing, ...extra] = process.argv.slice(2);
  if (!teamDirectory || extra.length) throw new Error('Usage: node package.mjs <complete-Team-directory> [owner-mediated|team-defined]');
  console.log(JSON.stringify(await packageTeam(path.resolve(teamDirectory), routing), null, 2));
}
