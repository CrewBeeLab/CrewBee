import { build } from 'esbuild';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
export const artifactRoot = resolve('.artifacts/harnesses/copilot-cli');
export async function buildAdapter() {
  mkdirSync(artifactRoot, { recursive: true });
  const dir = mkdtempSync(resolve(artifactRoot, 'build-'));
  for (const [name, entry] of [['adapter', 'index'], ['guard', 'guard']]) {
    await build({ entryPoints: [`src/adapters/copilot-cli/${entry}.ts`], outfile: resolve(dir, `${name}.mjs`), bundle: true, platform: 'node', format: 'esm', target: 'node22',
      banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' },
    });
  }
  writeFileSync(resolve(dir, 'build.json'), JSON.stringify({ formatVersion: 1, target: 'copilot-cli' }) + '\n');
  return dir;
}
if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) console.log(await buildAdapter());
