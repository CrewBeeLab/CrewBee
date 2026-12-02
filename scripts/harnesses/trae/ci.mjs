import assert from 'node:assert/strict';
import { appendFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pack } from './pack.mjs';
import { readConfig, root, run } from './release-contract.mjs';
import { createReleasePlan, writeReviewMaterials } from './release-plan.mjs';

const require = createRequire(import.meta.url);
console.log(run(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', 'integrations/trae/tsconfig.json']));
console.log(run(process.execPath, ['--test', 'tests/harnesses/trae/adapter.test.mjs', 'tests/harnesses/trae/release.test.mjs']));
const result = await pack();
const plan = await createReleasePlan(await readConfig(), {
  candidate: result.directory, commit: result.identity.source.commit,
});
await writeReviewMaterials(result.directory, plan, { create: false });
assert.equal(plan.status, 'ready-for-review', JSON.stringify(plan.blocked));
const directory = path.relative(root, result.directory).split(path.sep).join('/');
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `directory=${directory}\n`);
console.log(JSON.stringify({ ...result, status: plan.status }));
