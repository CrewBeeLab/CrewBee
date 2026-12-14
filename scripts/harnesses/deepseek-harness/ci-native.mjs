import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import path from 'node:path';
import { HOST } from './release-asset.mjs';

const archive = process.argv[2];
assert.ok(archive && process.env.RUNNER_TEMP, 'Expected CI runner home and a preview archive');
const hostDir = mkdtempSync(path.join(process.env.RUNNER_TEMP, 'crewbee-dsh-'));
execFileSync('npm', ['install', '--prefix', hostDir, '--ignore-scripts', '--no-audit', '--no-fund',
  '@deepseek-ai/dsh@' + HOST, 'pnpm@11.25.0'], { stdio: 'inherit', windowsHide: true });
execFileSync(process.execPath, ['scripts/harnesses/deepseek-harness/smoke-release.mjs',
  path.join(hostDir, 'node_modules/@deepseek-ai/dsh/lib/bin.js'), archive], {
  stdio: 'inherit', windowsHide: true,
  env: { ...process.env, PATH: [path.join(hostDir, 'node_modules/.bin'), process.env.PATH].join(path.delimiter) },
});
