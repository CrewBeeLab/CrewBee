import { constants } from 'node:fs';
import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { root } from './build.mjs';
import { prepareRelease } from './release-plan.mjs';

if (!process.env.RUNNER_TEMP || !path.isAbsolute(process.env.RUNNER_TEMP)) {
  throw new Error('An absolute RUNNER_TEMP is required.');
}
const plan = await prepareRelease({
  team: path.join(root, 'integrations/antigravity/example-teams/audit-team'),
  tag: 'harness-antigravity/v0.1.0',
});
const staging = path.join(process.env.RUNNER_TEMP, 'antigravity-preview');
await mkdir(staging);
for (const file of [plan.package.archive, plan.package.digestFile]) {
  await copyFile(file, path.join(staging, path.basename(file)), constants.COPYFILE_EXCL);
}
console.log(JSON.stringify({ artifactDirectory: staging, sha256: plan.package.sha256 }));
