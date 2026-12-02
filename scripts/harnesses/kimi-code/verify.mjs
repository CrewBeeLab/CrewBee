import { readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { buildKimi, root } from './build.mjs';

const output = await buildKimi();
function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { cwd: root, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} failed (${result.status})`);
}
run(process.execPath, ['--test', ...readdirSync(path.join(root, 'tests/harnesses/kimi-code')).filter((name) => name.endsWith('.test.mjs')).map((name) => `tests/harnesses/kimi-code/${name}`)], {
  ...process.env, KIMI_ADAPTER_BUNDLE: path.join(output, 'adapter.mjs'), KIMI_TEST_ROOT: output,
});
run(process.execPath, [path.join(output, 'cli.mjs'), 'list', '--team-root', 'integrations/kimi-code']);
run(process.execPath, [path.join(output, 'cli.mjs'), 'export', '--team-dir', 'integrations/kimi-code/example-team', '--bindings', 'integrations/kimi-code/bindings.json', '--out', path.join(output, 'plugin')]);
run(process.execPath, [path.join(output, 'cli.mjs'), 'verify', '--directory', path.join(output, 'plugin')]);
run(process.env.PYTHON ?? 'python', ['scripts/harnesses/kimi-code/package.py', path.join(output, 'plugin'), path.join(output, 'crewbee-audit-team-0.1.0-preview.1.zip')]);
writeFileSync(path.join(output, 'verification.json'), JSON.stringify({
  kind: 'local-contract-and-package', nativeHostRun: false, output,
  checks: ['isolated-typecheck', 'node-tests', 'cli-list', 'cli-export', 'content-hashes', 'zip-readback'],
}, null, 2) + '\n', { flag: 'wx' });
console.log(`Verification artifacts: ${output}`);
