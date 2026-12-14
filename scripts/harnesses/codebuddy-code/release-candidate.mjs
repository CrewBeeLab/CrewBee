import { readFile, readdir, mkdir, writeFile, appendFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { artifactRoot, root } from './build.mjs';
import { previewTag, readValidatedCandidate } from './candidate-integrity.mjs';

const git = args => {
  const result = spawnSync('git', args, { cwd:root, encoding:'utf8', windowsHide:true });
  if (result.status !== 0) throw new Error(result.stderr || 'Git source verification failed');
  return result.stdout.trim();
};
if (git(['status', '--porcelain=v1', '--untracked-files=all'])) throw new Error('Candidate preparation requires a clean checkout');
const sourceCommit = git(['rev-parse', 'HEAD']);

const candidates = [];
for (const name of await readdir(artifactRoot)) {
  if (!name.startsWith('preflight-')) continue;
  const evidence = JSON.parse(await readFile(path.join(artifactRoot, name, 'results.json'), 'utf8'));
  if (evidence.status !== 'passed' || evidence.sourceClean !== true || evidence.sourceRevision !== sourceCommit) continue;
  candidates.push(...evidence.artifacts.filter(item => item.mode === 'owner' && item.smoke?.status === 'passed').map(selected => ({ selected, evidence })));
}
if (candidates.length !== 1) throw new Error('Release preparation requires one clean CI preflight; use a fresh checkout.');
const { selected, evidence } = candidates[0];
const { report, bytes, sha256, archiveName } = await readValidatedCandidate(selected, evidence, artifactRoot, sourceCommit);
const expectedTag = previewTag(report.contract.adapterVersion);
if (process.env.PUBLISH_DRAFT === 'true') {
  if (process.env.RELEASE_TAG !== expectedTag) throw new Error(`Expected ${expectedTag}`);
  const rev = value => {
    const result = spawnSync('git', ['rev-parse', '--verify', value], { cwd:root, encoding:'utf8', windowsHide:true });
    if (result.status !== 0) throw new Error('Existing release tag is required');
    return result.stdout.trim();
  };
  if (rev(`refs/tags/${expectedTag}^{commit}`) !== sourceCommit) throw new Error('Release tag must point to the validated checkout');
}
const target = path.join(artifactRoot, 'release-candidate');
await mkdir(target); // fail rather than replace a previous candidate
await writeFile(path.join(target, archiveName), bytes, { flag:'wx' });
await writeFile(path.join(target, 'SHA256SUMS'), `${sha256}  ${archiveName}\n`, { flag:'wx' });
await writeFile(path.join(target, 'release-notes.md'), `# CodeBuddy Code adapter ${report.contract.adapterVersion}\n\nExperimental CLI plugin/subagent candidate. Preflight and archive smoke passed. See the archive README for instructions and support limits.\n\n${report.contract.limitations.map(x => '- ' + x).join('\n')}\n\nReference CLI: ${report.contract.hostReferenceVersion}. Team: ${report.contract.teamId}@${report.contract.teamVersion}.\n`, { flag:'wx' });
const receipt = { schemaVersion: 1, sourceCommit, expectedTag, archiveName, sha256, files: report.files, contract: report.contract };
await writeFile(path.join(target, 'release-receipt.json'), JSON.stringify(receipt, null, 2) + '\n', { flag:'wx' });
if (process.env.GITHUB_OUTPUT) {
  await appendFile(process.env.GITHUB_OUTPUT, `source_commit=${sourceCommit}\narchive_name=${archiveName}\narchive_sha256=${sha256}\n`);
}
console.log(JSON.stringify({ target, expectedTag, sourceCommit, sha256, published:false }));
