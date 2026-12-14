import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { archiveName, channel, gitOid, jsonText, readConfig, repository, sourceIdentity } from './release-contract.mjs';
import { verifyCandidate } from './verify-archive.mjs';

const officialMarketplace = 'trae-marketplace';
const marketplaceBlockers = [
  { code: 'public-submission-contract-unverified', detail: 'No public third-party submission mechanism was verified for this carrier.' },
  { code: 'marketplace-carrier-unverified', detail: 'An accepted Team/Subagent package manifest, layout and validation rules are unverified.' },
  { code: 'publisher-review-requirements-unverified', detail: 'Publisher eligibility, review inputs and update/removal rules need confirmation from TRAE.' },
];
const manualChecks = [
  'Obtain explicit release and tag authorization from the repository maintainer.',
  'Confirm the pinned source commit is approved for release and the remote tag and release do not exist.',
  'Pick one verified archive and attach it, its SHA-256 sidecar and its verification receipt to a draft GitHub release.',
  'Review the draft with its TRAE-specific tag and target SHA, select pre-release, leave Latest disabled, then publish when authorized.',
  'Download the published assets and compare the archive SHA-256 against the reviewed receipt.',
];

export async function createReleasePlan(config, options) {
  const { candidate, commit, tag = config.tag, target = channel } = options;
  assert([channel, officialMarketplace].includes(target), 'Unknown channel; use github-prerelease or trae-marketplace');
  const blocked = target === officialMarketplace ? [...marketplaceBlockers] : [];
  if (tag !== config.tag) blocked.push({ code: 'tag-mismatch', detail: `Expected the independent TRAE tag ${config.tag}.` });
  if (!commit || !gitOid.test(commit)) blocked.push({ code: 'invalid-source-commit', detail: 'Provide the full reviewed source commit SHA.' });
  let verified;
  if (!candidate) blocked.push({ code: 'candidate-missing', detail: 'Supply a candidate delivery directory from pack.mjs.' });
  else {
    try {
      verified = await verifyCandidate(candidate, config);
    } catch {
      blocked.push({ code: 'candidate-invalid', detail: 'Archive, checksum or manifest validation failed. Run verify-archive.mjs for details.' });
    }
  }
  if (verified) {
    if (verified.identity.source.commit !== commit) {
      blocked.push({ code: 'source-mismatch', detail: 'The archive source commit differs from the reviewed commit.' });
    }
    if (verified.identity.source.dirty) {
      blocked.push({ code: 'source-dirty', detail: 'Rebuild from a clean checkout of the reviewed source commit.' });
    }
  }
  return {
    schemaVersion: 1, status: blocked.length ? 'blocked' : 'ready-for-review', channel: target, repository,
    product: 'crewbee-trae-exporter', version: config.version, tag, commit: commit ?? null, blocked,
    preview: true, latest: false, runtimeVerified: false, releaseAuthorized: false,
    candidate: verified ? { ...verified.receipt, build: verified.identity.build } : null,
    attachments: [archiveName(config), archiveName(config) + '.sha256', 'verification.json'],
    manualChecks: target === channel ? manualChecks : ['Obtain a documented submission contract from TRAE before building a marketplace carrier.'],
  };
}

export async function writeReviewMaterials(directory, plan, { create = true } = {}) {
  if (create) {
    await mkdir(directory);
  }
  await writeFile(path.join(directory, 'release-plan.json'), jsonText(plan), { flag: 'wx' });
  const lines = [
    `# CrewBee TRAE exporter ${plan.version}`, '',
    'This preview generates reviewable project Subagent files for TRAE China desktop. It runs offline with Node.js 20 or later.',
    'Native discovery, GUI editing, and full Team collaboration still await validation.', '',
    `- Channel: ${plan.channel}`, `- Review status: ${plan.status}`, `- Proposed tag: ${plan.tag}`,
    `- Reviewed commit: ${plan.commit ?? 'missing'}`, `- SHA-256: ${plan.candidate?.sha256 ?? 'missing'}`, '',
    'See the packaged README for installation, update, rollback, and removal instructions. Use the same archive and checksum throughout review.',
    '', '## Remaining checks', '',
    ...plan.blocked.map(item => `- ${item.code}: ${item.detail}`),
    ...plan.manualChecks.map(item => `- ${item}`),
  ];
  await writeFile(path.join(directory, 'release-notes.md'), lines.join('\n') + '\n', { flag: 'wx' });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: {
      candidate: { type: 'string' }, commit: { type: 'string' }, tag: { type: 'string' },
      channel: { type: 'string' }, out: { type: 'string' },
    } });
    const plan = await createReleasePlan(await readConfig(), {
      candidate: values.candidate && path.resolve(values.candidate),
      commit: values.commit ?? sourceIdentity().commit, tag: values.tag, target: values.channel,
    });
    if (values.out) await writeReviewMaterials(path.resolve(values.out), plan);
    console.log(JSON.stringify(plan, null, 2));
    if (plan.blocked.length) process.exitCode = 2;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
