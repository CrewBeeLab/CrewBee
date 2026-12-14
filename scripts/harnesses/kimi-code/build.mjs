import { mkdirSync, mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { build } from 'esbuild';

export const root = fileURLToPath(new URL('../../../', import.meta.url));
const require = createRequire(import.meta.url);
export async function buildKimi() {
  const checked = spawnSync(process.execPath, [require.resolve('typescript/bin/tsc'), '-p', 'scripts/harnesses/kimi-code/tsconfig.json'], { cwd: root, stdio: 'inherit' });
  if (checked.error) throw checked.error;
  if (checked.status !== 0) throw new Error('Kimi isolated typecheck failed');
  const artifacts = path.join(root, '.artifacts/harnesses/kimi-code');
  mkdirSync(artifacts, { recursive: true });
  const output = mkdtempSync(path.join(artifacts, 'build-'));
  await build({
    absWorkingDir: root,
    entryPoints: { adapter: 'src/adapters/kimi-code/index.ts', cli: 'src/adapters/kimi-code/cli.ts' },
    outdir: output, outExtension: { '.js': '.mjs' }, bundle: true,
    platform: 'node', target: 'node22', format: 'esm',
    banner: { js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);' },
  });
  return output;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(await buildKimi());
