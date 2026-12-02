import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createArtifactDirectory, root } from './build.mjs';
import { logoPath, publicHttps, semverPattern, solidText, validateLogo } from './manifest.mjs';
import { packageTeam } from './package.mjs';

const tagPrefix = 'harness-antigravity/v';
const partnerForm = 'https://forms.gle/2EX5RFYPoJe1UgxR9';
const email = value => solidText(value) && /^[^\s@<>]+@[^\s@<>.]+(?:\.[^\s@<>.]+)+$/.test(value);
const domain = value => solidText(value) && /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(value);
const metadataChecks = {
  publisher: solidText, submitterEmail: email, organizationName: solidText,
  organizationDomain: domain, technicalContact: solidText, technicalEmail: email,
  support: value => email(value) || publicHttps(value), documentationUrl: publicHttps,
};
function prepareMetadata(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Publication metadata must be a JSON object.');
  const blockers = [];
  const metadata = {};
  if (Object.keys(value).some(key => !Object.hasOwn(metadataChecks, key) && key !== 'repositoryUrl')) {
    blockers.push({ code: 'UNKNOWN_METADATA_FIELDS', action: 'Keep only the documented submission fields in the local metadata file.' });
  }
  for (const [key, check] of Object.entries(metadataChecks)) {
    const field = typeof value[key] === 'string' ? value[key].trim() : value[key];
    if (check(field)) metadata[key] = field;
    else blockers.push({ code: field === undefined || field === '' ? 'MISSING_METADATA' : 'INVALID_METADATA', field: key });
  }
  if (value.repositoryUrl !== undefined) {
    const field = typeof value.repositoryUrl === 'string' ? value.repositoryUrl.trim() : value.repositoryUrl;
    if (publicHttps(field)) metadata.repositoryUrl = field;
    else blockers.push({ code: 'INVALID_METADATA', field: 'repositoryUrl' });
  }
  return { metadata, blockers };
}

export async function prepareRelease({ team, tag, input = {} }) {
  const version = tag?.startsWith(tagPrefix) ? tag.slice(tagPrefix.length) : '';
  if (!semverPattern.test(version)) throw new Error('Use harness-antigravity/v<SemVer> without build metadata.');
  const { metadata, blockers } = prepareMetadata(input);
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true }).trim();
  const source = { commit: git('rev-parse', 'HEAD'), dirty: Boolean(git('status', '--porcelain', '--untracked-files=normal')) };
  const candidate = await packageTeam(team, 'owner-mediated', {
    version, author: metadata.publisher, homepage: metadata.documentationUrl, repository: metadata.repositoryUrl,
  });
  const manifest = JSON.parse(await readFile(path.join(candidate.pluginDirectory, 'plugin.json'), 'utf8'));
  const projection = JSON.parse(await readFile(path.join(candidate.pluginDirectory, 'crewbee/projection.json'), 'utf8'));
  const dimensions = validateLogo(await readFile(path.join(candidate.pluginDirectory, logoPath)));
  const directory = await createArtifactDirectory('submission-');
  const plan = {
    version, tag, source, approval: 'manual', remoteWrites: false,
    package: { plugin: manifest.name, leader: candidate.leader, archive: candidate.archive,
      normalizedTeamSha256: projection.sourceHash,
      digestFile: `${candidate.archive}.sha256`, sha256: candidate.archiveSha256, pluginDirectory: candidate.pluginDirectory },
    distribution: { status: 'prepared', channel: 'GitHub Release', publishRequiresAuthorization: true,
      githubRepositoryInstall: metadata.repositoryUrl ? 'repository metadata supplied; install not verified' : 'distribution repository not configured' },
    marketplace: {
      status: 'blocked', formUrl: partnerForm, metadataStatus: blockers.length ? 'blocked' : 'prepared',
      blockers: [...blockers,
        { code: 'NATIVE_RUNTIME_UNVERIFIED', action: 'Verify the target native tool names and a scoped Team run on the intended support matrix.' },
        { code: 'LOGO_DISPLAY_REVIEW', action: 'Review icon padding and legibility on Light and Dark backgrounds.' },
      ],
      submitRequiresAuthorization: true,
    },
    evidence: {
      candidate: 'local manifest profile, file allowlist and archive byte checks passed',
      nativeValidation: 'not run by this command',
      historicalCli: { version: '1.5.20', platform: 'Windows x64', scope: 'strict validation and isolated personal discovery of the earlier preview', runtimeToolExecution: 'unverified' },
      logo: { source: 'assets/crewbee-icon-nobg.png', ...dimensions, reviewed: false },
    },
    dossierPath: path.join(directory, 'submission-dossier.json'),
  };
  await writeFile(plan.dossierPath, JSON.stringify({
    intendedAudience: 'internal maintainers; may contain contact details',
    formUrl: partnerForm,
    fields: { submitterEmail: metadata.submitterEmail, organizationName: metadata.organizationName,
      organizationDomain: metadata.organizationDomain, technicalContact: metadata.technicalContact,
      technicalEmail: metadata.technicalEmail, support: metadata.support, pluginDescription: manifest.description,
      documentationUrl: metadata.documentationUrl },
    manifest, source, version, proposedTag: tag, logo: plan.evidence.logo, sha256: candidate.archiveSha256,
    blockers: plan.marketplace.blockers, status: 'draft for human review',
  }, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  plan.planPath = path.join(directory, 'release-plan.json');
  await writeFile(plan.planPath, JSON.stringify(plan, null, 2) + '\n', { flag: 'wx' });
  return plan;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { team: { type: 'string' }, tag: { type: 'string' },
    metadata: { type: 'string' }, 'require-metadata': { type: 'boolean' } } });
  if (!values.team || !values.tag) throw new Error('Usage: node release-plan.mjs --team <directory> --tag harness-antigravity/v<SemVer> [--metadata <local JSON>] [--require-metadata]');
  const input = values.metadata ? JSON.parse(await readFile(values.metadata, 'utf8')) : {};
  const plan = await prepareRelease({ team: path.resolve(values.team), tag: values.tag, input });
  console.log(JSON.stringify(plan, null, 2));
  if (values['require-metadata'] && plan.marketplace.metadataStatus === 'blocked') process.exitCode = 2;
}
