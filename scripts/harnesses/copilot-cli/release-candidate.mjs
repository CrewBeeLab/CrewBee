import assert from 'node:assert/strict';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { archiveProjection, packageTeam, writeProjection } from './package.mjs';
import { manifestFile, releaseVersion, validateArchive, validateMarketplace, validatePlugin, versionDefault } from './release-validation.mjs';

const marketplaceName = 'crewbee-copilot';
const listing = { author: { name: 'CrewBeeLab' }, keywords: ['copilot-cli', 'agent-teams', 'code-review'] };
const issueForm = 'https://github.com/github/awesome-copilot/issues/new?template=external-plugin.yml';
const json = value => JSON.stringify(value, null, 2) + '\n';
const fullSha = /^[0-9a-f]{40}$/;

function command(file, args, cwd) {
  const result = spawnSync(file, args, { cwd, encoding: 'utf8', windowsHide: true });
  if (result.error || result.status !== 0) throw new Error(result.error?.message || result.stderr.trim() || file + ' failed');
  return result.stdout.trim();
}

export function resolveReleaseSource(ref, cwd = process.cwd()) {
  if (!/^[a-z0-9][a-z0-9/_.-]*$/i.test(ref)) throw new Error('Provide a Git ref or full SHA.');
  const sourceSha = command('git', ['rev-parse', '--verify', '--end-of-options', ref + '^{commit}'], cwd);
  const head = command('git', ['rev-parse', 'HEAD'], cwd);
  assert.equal(sourceSha, head, 'Check out the requested source ref in a separate worktree before building');
  assert.equal(command('git', ['status', '--porcelain', '--untracked-files=all'], cwd), '', 'The source worktree must be clean');
  return { ref, sha: sourceSha };
}

export function distributionTarget(repository, sha) {
  if (repository && !/^[a-z0-9][a-z0-9-]*\/[a-z0-9_.-]+$/i.test(repository)) throw new Error('Distribution repository must be a GitHub owner/repo.');
  if (sha && (!repository || !fullSha.test(sha))) throw new Error('Distribution SHA requires its repository and a full lowercase 40-character Git SHA.');
  return { repository: repository ?? null, sha: sha ?? null };
}

function lintCandidate(vallyPath, pluginRoot) {
  if (!vallyPath) return { status: 'not-run', reason: 'An explicit trusted Vally executable was not provided.' };
  command(resolve(vallyPath), ['lint', pluginRoot]);
  return { status: 'passed', command: 'vally lint <plugin-directory>' };
}

export function planPublication({ source, version, tag, plugin, distribution, vally, artifactNames }) {
  const pluginPath = 'plugins/' + plugin.name;
  const gitRelease = [
    { code: 'release-approval', detail: 'Obtain repository write access and authorization to push the Copilot tag and create a GitHub prerelease.' },
  ];
  const marketplace = [
    { code: 'native-marketplace-smoke', detail: 'Verify install, plugin source and role IDs, and uninstall in an isolated official CLI.' },
    { code: 'marketplace-publication', detail: 'Approve publishing the generated marketplace tree and confirm the GitHub repository and immutable revision.' },
  ];
  const awesomeCopilot = [
    { code: 'external-submission-approval', detail: 'An authorized GitHub account must confirm publication, repository policy, and absence of a duplicate listing, then submit the issue.' },
  ];
  if (!distribution.repository) awesomeCopilot.push({ code: 'public-distribution-repository', detail: 'Provide the owner/repo where the generated tree will be published.' });
  if (!distribution.sha) awesomeCopilot.push({ code: 'immutable-distribution-sha', detail: 'Provide the commit SHA that contains the materialized plugin directory, separate from the build source SHA.' });
  else awesomeCopilot.push({ code: 'verify-distribution-content', detail: 'Independently verify that the supplied immutable revision is public and matches the candidate file inventory.' });
  if (vally.status !== 'passed') awesomeCopilot.push({ code: 'vally-lint', detail: 'Run the official Vally static check against the exact plugin directory.' });
  return {
    schemaVersion: 1,
    status: 'blocked',
    source,
    version,
    tag,
    artifacts: artifactNames,
    checks: {
      manifest: 'passed-local-agent-plugins-1.0-subset',
      inventory: 'passed',
      archiveIntegrity: 'passed',
      skillLintApplicability: 'no-skills-bundled',
      vally,
      nativeInstall: 'not-run',
      nativeHooksAndFleet: 'not-run',
    },
    channels: {
      githubPrerelease: { status: 'blocked', blocked: gitRelease },
      marketplace: { status: 'blocked', name: marketplaceName, path: manifestFile, blocked: marketplace },
      awesomeCopilot: {
        status: 'blocked', issueForm, blocked: [...marketplace, ...awesomeCopilot],
        draftListing: {
          name: plugin.name, description: plugin.description, version, license: plugin.license,
          author: plugin.author, keywords: plugin.keywords,
          repository: distribution.repository ? 'https://github.com/' + distribution.repository : null,
          source: { source: 'github', repo: distribution.repository, path: pluginPath, sha: distribution.sha },
        },
      },
    },
  };
}

function submissionDraft(plan) {
  const channel = plan.channels.awesomeCopilot;
  const entry = channel.draftListing;
  return [
    '# Awesome Copilot external plugin submission draft',
    '',
    'Status: blocked. Review the exact published Git tree before submitting.',
    '',
    'Issue form: ' + channel.issueForm,
    '',
    '- Plugin name: ' + entry.name,
    '- Short description: ' + entry.description,
    '- GitHub repository: ' + (entry.source.repo ?? 'Pending public distribution repository'),
    '- Plugin path: ' + entry.source.path,
    '- Commit SHA to review: ' + (entry.source.sha ?? 'Pending immutable distribution commit'),
    '- Plugin version: ' + entry.version,
    '- License: ' + entry.license,
    '- Author name: ' + entry.author.name,
    '- Keywords: ' + entry.keywords.join(', '),
    '',
    'Reviewer notes: four Copilot CLI role profiles and optional launcher-bound local hooks. Node.js 22+ is required for the launcher and hooks. The bounded tool guard is advisory. Native installation, hook activation and Fleet remain unverified.',
    '',
    '- [ ] Confirm that the plugin directory is in a public GitHub repository.',
    '- [ ] Confirm that the cited distribution revision is immutable and matches the archive.',
    '- [ ] Confirm the contribution, security and responsible AI policies.',
    '- [ ] Confirm that this plugin is not already listed.',
    '',
    'Open the issue only after authorization. The maintainers handle intake automation, smoke tests, review, and any catalog change.',
    '',
  ].join('\n');
}

export async function prepareRelease({ sourceRef = 'HEAD', version = versionDefault, tag, distributionRepo, distributionSha, vallyPath } = {}) {
  const release = releaseVersion(version, tag);
  const distribution = distributionTarget(distributionRepo, distributionSha);
  const source = resolveReleaseSource(sourceRef);
  const candidate = await packageTeam({
    teamDir: 'integrations/copilot-cli/teams/copilot-demo-team',
    binding: JSON.parse(readFileSync('integrations/copilot-cli/cli.json', 'utf8')),
    version,
    listing,
  });
  const plugin = validatePlugin(candidate.root, version);
  const inventoryFile = resolve(candidate.releaseDir, 'contents.sha256.json');
  assert.deepEqual(JSON.parse(readFileSync(inventoryFile, 'utf8')), plugin.files, 'Recorded plugin inventory differs from its files');
  const sha256 = validateArchive(candidate.archive, plugin.files);
  assert.equal(sha256, candidate.sha256, 'Builder and verifier disagree on the archive checksum');
  const pluginPath = 'plugins/' + plugin.manifest.name;
  const marketplaceRoot = resolve(candidate.releaseDir, 'marketplace');
  const catalog = {
    name: marketplaceName, owner: plugin.manifest.author,
    plugins: [{ name: plugin.manifest.name, description: plugin.manifest.description, version, source: './' + pluginPath }],
  };
  const marketplaceTree = Object.fromEntries(Object.keys(plugin.files).map(path => [
    pluginPath + '/' + path, readFileSync(resolve(candidate.root, path)),
  ]));
  writeProjection(marketplaceRoot, { ...marketplaceTree, [manifestFile]: json(catalog) });
  const marketplaceFiles = validateMarketplace(marketplaceRoot, plugin, marketplaceName);
  const marketplaceArchive = resolve(candidate.releaseDir, 'crewbee-copilot-marketplace-' + version + '.tgz');
  const marketplaceHash = archiveProjection(marketplaceRoot, marketplaceArchive);
  assert.equal(validateArchive(marketplaceArchive, marketplaceFiles), marketplaceHash, 'Marketplace archive checksum changed');
  const artifactNames = {
    pluginArchive: 'crewbee-cli-' + version + '.tgz', pluginSha256: sha256,
    marketplaceArchive: 'crewbee-copilot-marketplace-' + version + '.tgz', marketplaceSha256: marketplaceHash,
    files: 'contents.sha256.json',
  };
  const plan = planPublication({
    ...release, source, plugin: plugin.manifest, distribution, vally: lintCandidate(vallyPath, candidate.root), artifactNames,
  });
  const planFile = resolve(candidate.releaseDir, 'release-plan.json');
  const submissionFile = resolve(candidate.releaseDir, 'awesome-copilot-submission.md');
  writeFileSync(planFile, json(plan), { flag: 'wx' });
  writeFileSync(submissionFile, submissionDraft(plan), { flag: 'wx' });
  return {
    ...candidate, ...release, source, marketplaceRoot, marketplaceArchive, planFile, submissionFile,
    inventory: inventoryFile,
    status: plan.status,
    blocked: Object.fromEntries(Object.entries(plan.channels).map(([name, value]) => [name, value.blocked])),
  };
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      'source-ref': { type: 'string' }, version: { type: 'string' }, tag: { type: 'string' },
      'distribution-repo': { type: 'string' }, 'distribution-sha': { type: 'string' },
      'vally-bin': { type: 'string' }, 'ci-output': { type: 'string' },
    },
  });
  const result = await prepareRelease({
    sourceRef: values['source-ref'], version: values.version, tag: values.tag,
    distributionRepo: values['distribution-repo'], distributionSha: values['distribution-sha'],
    vallyPath: values['vally-bin'],
  });
  if (values['ci-output']) {
    const outputs = ['archive', 'marketplaceArchive', 'planFile', 'submissionFile', 'inventory'];
    // CI uses fixed generated paths. Reject unexpected line separators before writing the Actions env file.
    assert.ok(outputs.every(key => !/[\r\n]/.test(result[key])), 'Invalid CI output path');
    appendFileSync(values['ci-output'], outputs.map(key => key + '=' + result[key] + '\n').join(''));
  }
  console.log(json(result).trimEnd());
}
