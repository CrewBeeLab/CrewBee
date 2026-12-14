import { build } from 'esbuild';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const base = path.join(root, 'integrations/trae/.artifacts');
await mkdir(base, { recursive: true });
export const output = await mkdtemp(path.join(base, 'build-'));
await build({ absWorkingDir: root, entryPoints: {
  adapter: 'src/adapters/trae/index.ts', cli: 'integrations/trae/cli.mjs',
}, outdir: output, bundle: true, platform: 'node', target: 'node20', format: 'cjs', outExtension: { '.js': '.cjs' }, legalComments: 'eof' });
await writeFile(path.join(output, 'BUILD.json'), JSON.stringify({ adapter: 'trae', format: 'commonjs', node: '>=20', runtimeVerified: false }, null, 2));
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(output);
