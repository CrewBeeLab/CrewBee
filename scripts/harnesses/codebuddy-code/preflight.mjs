import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { writeFile, mkdir, mkdtemp } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { root, artifactRoot } from './build.mjs';

function git(args) {
  const result = spawnSync('git', args, { cwd:root, encoding:'utf8', windowsHide:true });
  if (result.status !== 0) throw new Error(result.stderr || 'Cannot record candidate source revision');
  return result.stdout.trim();
}
const sourceRevision = git(['rev-parse', 'HEAD']);
const sourceClean = git(['status', '--porcelain=v1', '--untracked-files=all']) === '';

function run(args, capture = false) {
  const result = spawnSync(process.execPath, args, { cwd:root, encoding:'utf8', stdio:capture ? 'pipe' : 'inherit', windowsHide:true });
  if (result.status !== 0) throw new Error(result.error?.message ?? result.stderr ?? `Command failed: ${args.join(' ')}`);
  return result.stdout;
}
const require = createRequire(import.meta.url);
run([require.resolve('typescript/bin/tsc'), '-p', 'integrations/codebuddy-code/tsconfig.json']);
run(['--test', 'tests/harnesses/codebuddy-code/adapter.test.mjs']);
run(['--test', 'tests/harnesses/codebuddy-code/candidate-integrity.test.mjs']);
run(['--test', 'tests/harnesses/codebuddy-code/marketplace.test.mjs']);
const artifacts = [];
for (const mode of ['owner', 'direct-preview']) {
  const packed = JSON.parse(run(['scripts/harnesses/codebuddy-code/pack.mjs', '--mode', mode], true));
  const smoke = JSON.parse(run(['scripts/harnesses/codebuddy-code/smoke.mjs', packed.report], true));
  artifacts.push({ mode, ...packed, smoke });
}
await mkdir(artifactRoot, { recursive:true });
const evidenceDir = await mkdtemp(path.join(artifactRoot, 'preflight-'));
const results = { status:'passed', kind:'local-contract-and-artifact-checks', artifacts, support:artifacts[0].support,
  sourceRevision, sourceClean:sourceClean && git(['rev-parse', 'HEAD']) === sourceRevision && git(['status', '--porcelain=v1', '--untracked-files=all']) === '',
  realHostExecuted:false, modelExecuted:false };
await writeFile(path.join(evidenceDir, 'results.json'), JSON.stringify(results, null, 2) + '\n', { flag:'wx' });
console.log(JSON.stringify({ ...results, evidence:path.join(evidenceDir, 'results.json') }, null, 2));
