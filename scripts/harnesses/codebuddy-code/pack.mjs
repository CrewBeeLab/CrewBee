import path from 'node:path';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { compileAdapter, writeProjection, listFiles, root } from './build.mjs';

const argv = process.argv.slice(2);
const values = {};
for (let i = 0; i < argv.length; i += 2) {
  if (!['--team-root', '--team', '--mode'].includes(argv[i]) || !argv[i + 1]) throw new Error('Usage: pack.mjs [--team-root PATH --team ID --mode owner|direct-preview]');
  if (values[argv[i]]) throw new Error('Duplicate option');
  values[argv[i]] = argv[i + 1];
}
const { api, output } = await compileAdapter();
const source = values['--team-root'] ?? path.join(root, 'integrations/codebuddy-code/teams');
const projection = api.projectCodeBuddyPlugin(api.loadCodeBuddyLibrary(source), {
  teamId: values['--team'] ?? 'buddy-review-team', collaboration: values['--mode'] ?? 'owner',
});
const plugin = path.join(output, projection.contract.pluginName);
await writeProjection(projection, plugin, await readFile(path.join(output, 'guard.cjs'), 'utf8'));
const files = await listFiles(plugin);
const hashes = {};
for (const file of files) hashes[file] = createHash('sha256').update(await readFile(path.join(plugin, file))).digest('hex');
await writeFile(path.join(plugin, 'checksums.json'), JSON.stringify(hashes, null, 2) + '\n', { flag: 'wx' });
const modeSuffix = projection.contract.mode === 'owner' ? '' : '-direct-preview';
const archive = `${projection.contract.pluginName}-${api.ADAPTER_VERSION}${modeSuffix}.tar.gz`;
const pendingArchive = path.join(output, `${archive}.partial`);
const result = spawnSync('tar', ['-czf', pendingArchive, '-C', output, ...[...files, 'checksums.json'].map(file => `${projection.contract.pluginName}/${file}`)], { encoding: 'utf8', windowsHide: true });
if (result.status !== 0) throw new Error(result.error?.message ?? result.stderr);
const sha256 = createHash('sha256').update(await readFile(pendingArchive)).digest('hex');
await rename(pendingArchive, path.join(output, archive));
const validation = { projectionGenerated: true, archiveCreated: true, artifactSmokeExecuted: false, realHostExecuted: false, modelExecuted: false };
const report = { plugin, archive: path.join(output, archive), sha256, files: [...files, 'checksums.json'], contract: projection.contract, support: projection.contract.support, validation };
await writeFile(path.join(output, 'pack-report.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ plugin, archive: report.archive, sha256, report: path.join(output, 'pack-report.json'), support: report.support, validation }, null, 2));
