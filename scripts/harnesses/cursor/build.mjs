import { build } from "esbuild";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const root = fileURLToPath(new URL("../../../", import.meta.url));
export const output = path.join(root, ".artifacts/harnesses/cursor/build");
mkdirSync(output, { recursive: true });
await build({ absWorkingDir: root, entryPoints: {
  adapter: "src/adapters/cursor/index.ts", files: "src/adapters/cursor/files.ts", "crewbee-cursor": "src/adapters/cursor/cli.ts",
}, outdir: output, bundle: true, platform: "node", target: "node18", format: "esm", outExtension: { ".js": ".mjs" },
  banner: { js: 'import { createRequire as __createRequire } from "node:module"; const require = __createRequire(import.meta.url);' },
});
console.log("Built isolated Cursor adapter and CLI.");
