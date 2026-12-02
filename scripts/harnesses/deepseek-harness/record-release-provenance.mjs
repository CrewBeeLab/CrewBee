import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { REPOSITORY } from './release-asset.mjs';

const pack = path.resolve(process.argv[2] ?? '');
const base = path.resolve('.artifacts/harnesses/deepseek-harness');
assert.ok(pack.startsWith(base + path.sep), 'Expected owned pack directory');
const git = (...arguments_) => execFileSync('git', ['rev-parse', ...arguments_], { encoding: 'utf8' }).trim();
const commit = git('HEAD');
const dirty = Boolean(execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim());
const event = process.env.GITHUB_EVENT_NAME ?? 'local';
const ref = event === 'local' ? git('--symbolic-full-name', 'HEAD') : process.env.GITHUB_REF;
const verified = JSON.parse(readFileSync(path.join(pack, 'verification.json'), 'utf8'));
const provenance = { repository: REPOSITORY, event, ref, commit, tree: git('HEAD^{tree}'), dirty, archiveSha256: verified.tarballSha256 };
if (event !== 'local') {
  assert.equal(commit, process.env.GITHUB_SHA);
  assert.equal(process.env.GITHUB_SERVER_URL + '/' + process.env.GITHUB_REPOSITORY, REPOSITORY);
  assert.equal(dirty, false, 'Expected a clean CI source tree');
}
if (event === 'pull_request') {
  assert.match(ref, /^refs\/pull\/\d+\/merge$/);
  const { pull_request: pr } = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  assert.equal(git('HEAD^'), pr.base.sha, 'Checkout did not use the PR event base');
  assert.equal(git('HEAD^2'), pr.head.sha, 'Checkout did not use the PR event head');
  provenance.base = { ref: pr.base.ref, commit: pr.base.sha };
  provenance.head = pr.head.sha;
} else if (event === 'workflow_dispatch') {
  assert.match(ref, /^refs\/heads\/(main|dev|release-readiness\/deepseek-harness)$/, 'Expected a DeepSeek preview branch');
} else if (event !== 'local') {
  assert.equal(event, 'push');
  assert.match(ref, /^refs\/heads\/(main|dev)$/, 'Expected a main or dev preview build');
}
writeFileSync(path.join(pack, 'build-provenance.json'), JSON.stringify(provenance, null, 2) + '\n', { flag: 'wx' });
