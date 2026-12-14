import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile } from 'node:fs/promises';
import path from 'node:path';
import { previewTag, verifyDraftAssets } from './candidate-integrity.mjs';
import { materializeOwner } from './marketplace.mjs';

assert.equal(process.env.GITHUB_EVENT_NAME, 'workflow_dispatch', 'Only a manually authorized workflow may create a draft');
assert.equal(process.env.PUBLISH_DRAFT, 'true', 'Draft publication must be explicitly selected');

const { publisher, teamId } = JSON.parse(await readFile(new URL('../../../integrations/codebuddy-code/publishing.json', import.meta.url), 'utf8'));
const repository = new URL(publisher.repository).pathname.slice(1);
assert.equal(process.env.GH_REPO, repository, 'Draft target must be the CrewBee repository');
const tag = process.env.RELEASE_TAG;
const sourceCommit = process.env.CANDIDATE_SOURCE_COMMIT;
assert.match(sourceCommit, /^[a-f0-9]{40}$/, 'Missing candidate source commit');
assert.equal(process.env.GITHUB_SHA, sourceCommit, 'Manual workflow ref differs from candidate source commit');
const candidate = path.resolve(process.argv[2] ?? 'candidate');
const receipt = JSON.parse(await readFile(path.join(candidate, 'release-receipt.json'), 'utf8'));
assert.equal(receipt.schemaVersion, 1);
assert.equal(receipt.sourceCommit, sourceCommit, 'Downloaded receipt source mismatch');
assert.equal(receipt.expectedTag, tag, 'Downloaded receipt tag mismatch');
assert.equal(receipt.contract.teamId, teamId, 'Downloaded contract is not the curated Team');
assert.equal(tag, previewTag(receipt.contract.adapterVersion), 'Downloaded contract version mismatch');
assert.equal(receipt.archiveName, process.env.CANDIDATE_ARCHIVE_NAME, 'Downloaded receipt filename mismatch');
assert.equal(receipt.sha256, process.env.CANDIDATE_ARCHIVE_SHA256, 'Downloaded receipt digest mismatch');
await verifyDraftAssets(candidate, { tag, archiveName: receipt.archiveName, digest: receipt.sha256 });
const archive = path.join(candidate, receipt.archiveName);
const extracted = await mkdtemp(path.join(process.env.RUNNER_TEMP ?? path.dirname(candidate), 'codebuddy-draft-'));
await materializeOwner(archive, extracted, receipt, publisher);

function run(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8', windowsHide: true, timeout: 60000 });
  if (result.status !== 0) throw new Error(result.error?.message || result.stderr || `${command} failed`);
  return result.stdout.trim();
}

assert.equal(run('git', ['rev-parse', 'HEAD']), sourceCommit, 'Publish script checkout differs from candidate');
const ref = `refs/tags/${tag}`;
const peeled = `${ref}^{}`;
const refs = new Map(run('git', ['ls-remote', '--tags', 'origin', ref, peeled]).split('\n')
  .map(line => line.trim().split(/\s+/)).map(([sha, name]) => [name, sha]));
assert.equal(refs.get(peeled) ?? refs.get(ref), sourceCommit, 'Remote tag does not match the verified source');
console.log(run('gh', ['release', 'create', tag, archive, path.join(candidate, 'SHA256SUMS'),
  '--repo', repository, '--verify-tag', '--draft', '--prerelease', '--latest=false',
  '--title', tag, '--notes-file', path.join(candidate, 'release-notes.md')]));
