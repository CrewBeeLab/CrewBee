import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, realpath, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { artifactRoot, root } from './build.mjs';
import { previewTag, readValidatedCandidate, sha256 } from './candidate-integrity.mjs';
import { createCnbPatch, marketplaceEntry, materializeOwner } from './marketplace.mjs';

const write = (dir, file, content) => writeFile(path.join(dir, file), content, { flag: 'wx' });
const json = value => JSON.stringify(value, null, 2) + '\n';
const readJson = async file => JSON.parse(await readFile(file, 'utf8'));
const config = await readJson(path.join(root, 'integrations/codebuddy-code/publishing.json'));
const allowed = ['--preflight', '--cnb-manifest', '--cnb-ref', '--tag'];
const options = {};
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i += 2) {
  const name = args[i], value = args[i + 1];
  if (!allowed.includes(name) || !value || value.startsWith('--') || options[name]) {
    throw new Error('Usage: prepare-marketplace.mjs [--preflight FILE] [--cnb-manifest FILE --cnb-ref HEX] [--tag TAG]');
  }
  options[name] = value;
}
if (options['--cnb-ref'] && (!options['--cnb-manifest'] || !/^[a-f0-9]{8,40}$/i.test(options['--cnb-ref']))) {
  throw new Error('--cnb-ref requires --cnb-manifest and an 8–40 digit Git commit');
}

function git(args, allowMissing = false) {
  const run = spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true, timeout: 15000 });
  if (run.status === 0) return run.stdout.trim();
  if (allowMissing && run.status === 128) return null;
  throw new Error(run.error?.message || run.stderr || 'Git source verification failed');
}

async function choosePreflight(revision) {
  if (options['--preflight']) {
    const file = await realpath(options['--preflight']);
    const relative = path.relative(await realpath(artifactRoot), file);
    if (!relative || relative.startsWith('..') || path.isAbsolute(relative) || path.basename(file) !== 'results.json') {
      throw new Error('Preflight evidence must be a results.json file inside the CodeBuddy artifact directory');
    }
    return readJson(file);
  }
  const entries = await readdir(artifactRoot, { withFileTypes: true });
  const reports = [];
  for (const entry of entries.filter(item => item.isDirectory() && item.name.startsWith('preflight-'))) {
    const value = await readJson(path.join(artifactRoot, entry.name, 'results.json'));
    if (value.status === 'passed' && value.sourceClean === true && value.sourceRevision === revision) reports.push(value);
  }
  if (reports.length !== 1) throw new Error('Expected one passing preflight from this clean HEAD; run preflight or select --preflight');
  return reports[0];
}

const blocker = (code, action) => ({ code, action });
const channel = (...blockers) => ({ status: 'blocked', blockers });
const channels = {
  githubRelease: channel(blocker('PUBLISH_APPROVAL_REQUIRED', 'A GitHub maintainer must approve tag creation and separately approve making a draft public.')),
  selfHostedMarketplace: channel(blocker('DISTRIBUTION_REPOSITORY_REQUIRED', 'Approve a Git repository and publish only the generated marketplace root.'),
    blocker('MARKETPLACE_LIFECYCLE_UNVERIFIED', 'Verify installation, versioned update and uninstall in an isolated CodeBuddy configuration.')),
  cnbOfficial: channel(blocker('CNB_CONTRIBUTOR_REQUIRED', 'A maintainer must authorize a CNB contributor to open a fork PR.'),
    blocker('CNB_REVIEW_PENDING', 'Upstream reviewers decide whether to accept the preview and its session-wide hooks.'),
    blocker('NATIVE_TEAM_LIMITS', 'Leader selection and real collaboration remain unverified; submit only with an explicit CLI/subagent preview scope.')),
};
const plan = {
  schemaVersion: 1, harness: 'codebuddy-code', status: 'blocked', localReady: false,
  remoteWritePerformed: false, channels, validation: { candidate: 'not-run', cnbPatch: 'not-run', nativeSession: 'not-run', model: 'not-run' },
};

await mkdir(artifactRoot, { recursive: true });
const output = await mkdtemp(path.join(artifactRoot, 'marketplace-'));
const stage = path.join(output, '.staging');
const market = path.join(stage, 'marketplace');
const plugins = path.join(market, 'plugins');
const marketMetadata = path.join(market, '.codebuddy-plugin');
const cnb = path.join(stage, 'cnb');
const owner = path.join(stage, 'owner');
let failure = false;
try {
  const revision = git(['rev-parse', 'HEAD']);
  plan.sourceCommit = revision;
  if (git(['status', '--porcelain=v1', '--untracked-files=all'])) throw new Error('Marketplace preparation requires a clean checkout');
  const evidence = await choosePreflight(revision);
  const candidates = evidence.artifacts.filter(item => item.mode === 'owner' && item.smoke?.status === 'passed');
  if (candidates.length !== 1) throw new Error('Expected one verified Owner artifact in the selected preflight');
  const { report, bytes, sha256: archiveSha, archiveName } = await readValidatedCandidate(candidates[0], evidence, artifactRoot, revision);
  const { adapterVersion, pluginName, teamId } = report.contract;
  if (teamId !== config.teamId) throw new Error('Marketplace preparation is limited to the curated Buddy Review Team');
  const tag = previewTag(adapterVersion);
  plan.candidate = { adapterVersion, pluginName, teamId, mode: 'owner', archiveSha256: archiveSha, expectedTag: tag,
    historicalObservation: report.contract.support.historicalObservation };

  const proposedTag = options['--tag'] || process.env.RELEASE_TAG;
  if (!proposedTag) {
    channels.githubRelease.blockers.push(blocker('TAG_REQUIRED', `When authorized, create ${tag} at ${revision}.`));
  } else if (proposedTag !== tag || git(['rev-parse', '--verify', `refs/tags/${tag}^{commit}`], true) !== revision) {
    channels.githubRelease.blockers.push(blocker('TAG_MISMATCH', `${tag} must already point at ${revision}; no tag was created.`));
    failure = true;
  }

  for (const dir of [plugins, marketMetadata, cnb, owner]) await mkdir(dir, { recursive: true });
  const archive = path.join(owner, archiveName);
  await write(owner, archiveName, bytes);
  const { plugin, manifest } = await materializeOwner(archive, plugins, report, config.publisher);
  const entry = marketplaceEntry(manifest);
  const marketplace = { name: config.marketplaceName, owner: { name: config.publisher.name },
    description: 'CrewBee CLI plugin previews for CodeBuddy Code.', plugins: [entry] };
  if (marketplace.name === config.cnb.name || path.resolve(market, entry.source) !== plugin) {
    throw new Error('Self-hosted marketplace name or source path is invalid');
  }
  await write(marketMetadata, 'marketplace.json', json(marketplace));
  await write(owner, 'SHA256SUMS', `${archiveSha}  ${archiveName}\n`);

  const cnbEntry = marketplaceEntry(manifest, config.cnb.pluginDirectory);
  await write(cnb, 'marketplace-entry.json', json(cnbEntry));
  const overlay = path.join(cnb, 'overlay', config.cnb.pluginDirectory);
  await mkdir(overlay, { recursive: true });
  await cp(plugin, path.join(overlay, pluginName), { recursive: true, force: false, errorOnExist: true });
  if (options['--cnb-manifest']) {
    try {
      const raw = await readFile(options['--cnb-manifest'], 'utf8');
      const patch = createCnbPatch(raw, cnbEntry, config.cnb);
      await write(cnb, 'marketplace-entry.patch', patch);
      plan.cnbUpstream = { ref: options['--cnb-ref'] ?? null, manifestSha256: sha256(raw) };
      plan.validation.cnbPatch = 'passed';
    } catch (error) {
      channels.cnbOfficial.blockers.push(blocker('CNB_UPSTREAM_INVALID', error.message));
      plan.validation.cnbPatch = 'failed';
      failure = true;
    }
  } else {
    channels.cnbOfficial.blockers.push(blocker('CNB_UPSTREAM_SNAPSHOT_REQUIRED', 'Provide a current public manifest with --cnb-manifest to generate a minimal entry patch.'));
  }

  await write(cnb, 'REVIEW.md', `# CodeBuddy Code marketplace contribution draft

Publisher: **${config.publisher.name}**. Source: ${config.publisher.repository} at \`${revision}\`. Feedback: ${config.publisher.issues}.

Scope: \`${pluginName}@${adapterVersion}\`, Owner CLI/subagent preview. Owner archive SHA-256: \`${archiveSha}\`.
The artifact preflight checks schema, files, checksums, and Hook behavior offline. Native Leader binding, model collaboration, and Web editing remain unverified.

Review the packaged MIT license, README and Hook. Installation invokes no npm installer for this bundle. Enabling the plugin registers session-wide SessionStart and matched PreToolUse hooks, which run the bundled Node script as the current user. It reads the contract and stdin, returns context or denial, and performs no network requests or user file writes. The guard does not authenticate the caller or grant permissions. Node must be on PATH.

Review the entry against ${config.cnb.repository}. The proposed payload location follows the upstream third-party \`${config.cnb.pluginDirectory}/\` layout. If present, run \`git apply --check marketplace-entry.patch\` in a fresh upstream fork at the recorded manifest; review the index separately and copy the verified directory from \`overlay/\`. Keep the wrapper and Owner archive out of the upstream tree. An authorized CrewBee contributor with a CNB account must submit the PR and await upstream safety review.
`);
  await rename(stage, path.join(output, 'candidate'));
  plan.localReady = true;
  plan.validation.candidate = 'passed';
  plan.files = { archive: `candidate/owner/${archiveName}`, checksums: 'candidate/owner/SHA256SUMS',
    marketplace: 'candidate/marketplace', cnb: 'candidate/cnb' };
} catch (error) {
  plan.validation.candidate = 'failed';
  plan.blockers = [blocker('CANDIDATE_INVALID', error.message)];
  failure = true;
}

await write(output, 'release-plan.json', json(plan));
console.log(json({ ...plan, plan: path.join(output, 'release-plan.json') }).trimEnd());
if (failure) process.exitCode = 1;
