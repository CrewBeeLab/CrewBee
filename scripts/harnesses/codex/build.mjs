import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const root = fileURLToPath(new URL('../../../', import.meta.url));
export const output = path.join(root, 'integrations/codex/.artifacts/build');
await mkdir(output, { recursive: true });
await build({
  absWorkingDir: root,
  entryPoints: { adapter: 'src/adapters/codex/index.ts', cli: 'src/adapters/codex/cli.ts' },
  outdir: output, outExtension: { '.js': '.mjs' }, bundle: true,
  platform: 'node', target: 'node24', format: 'esm',
  banner: { js: 'import { createRequire as crewbeeCreateRequire } from "node:module"; const require = crewbeeCreateRequire(import.meta.url);' },
  // yaml/zod are bundled; node builtins remain external. No dependency install or shared dist.
});
console.log(`Codex isolated build: ${output}`);
