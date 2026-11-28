import { mkdir, mkdtemp, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildAdapter, artifactRoot, root } from './build.mjs';

export async function packageTeam(teamDirectory, routing = 'owner-mediated') {
  const { modulePath } = await buildAdapter();
  const adapter = await import(pathToFileURL(modulePath).href);
  const bundle = adapter.projectAntigravityTeam(adapter.loadAntigravityTeam(teamDirectory), { routing });
  const directory = await mkdtemp(path.join(artifactRoot, 'package-'));
  const pluginDirectory = path.join(directory, bundle.pluginName);
  const files = { ...bundle.files, 'LICENSE': await readFile(path.join(root, 'LICENSE'), 'utf8') };
  const hashes = {};
  for (const [name, body] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    const target = path.join(pluginDirectory, name);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, body, { flag: 'wx' });
    hashes[name] = createHash('sha256').update(body).digest('hex');
  }
  await writeFile(path.join(pluginDirectory, 'checksums.json'), JSON.stringify(hashes, null, 2) + '\n', { flag: 'wx' });
  const archive = path.join(directory, `${bundle.pluginName}.tgz`);
  const tar = spawnSync('tar', ['-czf', archive, '-C', directory, bundle.pluginName], { encoding: 'utf8' });
  if (tar.status !== 0) throw new Error(`tar failed: ${tar.error?.message ?? tar.stderr}`);
  const archiveSha256 = createHash('sha256').update(await readFile(archive)).digest('hex');
  await writeFile(`${archive}.sha256`, `${archiveSha256}  ${path.basename(archive)}\n`, { flag: 'wx' });
  return { pluginDirectory, archive, archiveSha256, leader: bundle.leader, warnings: bundle.warnings };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [teamDirectory, routing, ...extra] = process.argv.slice(2);
  if (!teamDirectory || extra.length) throw new Error('Usage: node package.mjs <complete-Team-directory> [owner-mediated|team-defined]');
  console.log(JSON.stringify(await packageTeam(path.resolve(teamDirectory), routing), null, 2));
}
