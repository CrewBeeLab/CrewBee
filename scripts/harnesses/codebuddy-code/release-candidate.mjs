import { readFile, readdir, mkdir, copyFile, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { artifactRoot, root } from './build.mjs';

const candidates = [];
for (const name of await readdir(artifactRoot)) {
  if (!name.startsWith('preflight-')) continue;
  const evidence = JSON.parse(await readFile(path.join(artifactRoot, name, 'results.json'), 'utf8'));
  candidates.push(...evidence.artifacts.filter(item => item.mode === 'owner' && item.smoke?.status === 'passed'));
}
if (candidates.length !== 1) throw new Error('Release preparation requires one clean CI preflight; use a fresh checkout.');
const selected = candidates[0];
const report = JSON.parse(await readFile(selected.report, 'utf8'));
const expectedTag = `codebuddy-code-v${report.contract.adapterVersion}`;
if (process.env.PUBLISH_DRAFT === 'true') {
  if (process.env.RELEASE_TAG !== expectedTag) throw new Error(`Expected ${expectedTag}`);
  const rev = value => {
    const result = spawnSync('git', ['rev-parse', '--verify', value], { cwd:root, encoding:'utf8', windowsHide:true });
    if (result.status !== 0) throw new Error('Existing release tag is required');
    return result.stdout.trim();
  };
  if (rev(`refs/tags/${expectedTag}^{commit}`) !== rev('HEAD')) throw new Error('Release tag must point to the validated checkout');
}
const target = path.join(artifactRoot, 'release-candidate');
await mkdir(target); // fail rather than replace a previous candidate
const archiveName = path.basename(selected.archive);
await copyFile(selected.archive, path.join(target, archiveName));
await writeFile(path.join(target, 'SHA256SUMS'), `${selected.sha256}  ${archiveName}\n`, { flag:'wx' });
await writeFile(path.join(target, 'release-notes.md'), `# CodeBuddy Code adapter ${report.contract.adapterVersion}\n\nExperimental CLI plugin/subagent candidate. Selected local preflight and archive smoke passed; this candidate has not been run on a real host or model. Web GUI integration is unsupported by this adapter and deferred. Ordinary project-role edits required normal host restart in the observed 2.187.0 path. Historical loading observations apply only to adapter 0.1.0-preview.1, not this archive.\n\n${report.contract.limitations.map(x => '- ' + x).join('\n')}\n\nReference CLI: ${report.contract.hostReferenceVersion}. Team: ${report.contract.teamId}@${report.contract.teamVersion}.\n`, { flag:'wx' });
console.log(JSON.stringify({ target, expectedTag, published:false }));
