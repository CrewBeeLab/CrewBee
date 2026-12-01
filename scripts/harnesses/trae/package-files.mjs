import { constants } from 'node:fs';
import { copyFile, lstat, mkdir, rename } from 'node:fs/promises';
import path from 'node:path';

// Deliberately enumerate files: local notes, fixtures and future evidence are not release inputs.
export const packageSourceFiles = [
  ['LICENSE', 'LICENSE'],
  ['integrations/trae/README.md', 'README.md'],
  ...['README.md', 'owner.agent.md', 'structure.agent.md', 'tests.agent.md', 'reviewer.agent.md',
    'team.manifest.yaml', 'team.policy.yaml'].map(name => [`integrations/trae/example-team/${name}`, `example-team/${name}`]),
  ...['research.md', 'design.md', 'collaboration.md', 'release.md', 'status.md', 'host-acceptance.md',
    'integration-requests.md', 'follow-up.md', 'evidence/2026-11-28-native-loop/environment-probe.json',
    'evidence/2026-11-28-native-loop/offline-roundtrip.json'].map(name => [`docs/harnesses/trae/${name}`, `docs/${name}`]),
];

export async function copyPackageFile(root, relative, destination) {
  if (path.isAbsolute(relative) || relative.split(/[\\/]/).includes('..')) throw new Error('Unsafe package source path');
  let source = root;
  for (const part of ['', ...relative.split(/[\\/]/)]) {
    source = path.join(source, part);
    if ((await lstat(source)).isSymbolicLink()) throw new Error('Symlink in package source');
  }
  if (!(await lstat(source)).isFile()) throw new Error('Package source must be a regular file');
  await mkdir(path.dirname(destination), { recursive: true });
  await copyFile(source, destination, constants.COPYFILE_EXCL);
}

export async function verifyThenPromoteArchive(candidate, archive, verify) {
  await verify(candidate);
  // Both paths belong to the packer's fresh release directory. Failed checks retain only .pending.
  await rename(candidate, archive);
}
