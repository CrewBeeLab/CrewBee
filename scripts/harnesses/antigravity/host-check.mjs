import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function checkHost(pluginDirectory, required = false) {
  // No install, sign-in, session creation, secret lookup or model invocation.
  const version = spawnSync('agy', ['--version'], { encoding: 'utf8', timeout: 15000 });
  if (version.error?.code === 'ENOENT') {
    if (required) throw new Error('agy is unavailable: native validation is required for this release gate.');
    return { status: 'skipped', reason: 'agy is not on PATH', nativeValidated: false };
  }
  if (version.status !== 0) throw new Error(`agy version failed: ${version.error?.message ?? version.stderr}`);
  const validation = spawnSync('agy', ['plugin', 'validate', '--strict', path.resolve(pluginDirectory)], { encoding: 'utf8', timeout: 30000 });
  if (validation.status !== 0) throw new Error(`Native validation failed: ${validation.error?.message ?? validation.stderr ?? validation.stdout}`);
  return { status: 'passed', clientVersion: version.stdout.trim(), nativeValidated: true, modelRunVerified: false, output: validation.stdout.trim() };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error('Usage: node host-check.mjs <plugin-directory> [--required]');
  console.log(JSON.stringify(checkHost(process.argv[2], process.argv.includes('--required')), null, 2));
}
