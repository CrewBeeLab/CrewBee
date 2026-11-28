import { build } from "esbuild";
import { mkdirSync } from "node:fs";
mkdirSync(".artifacts/harnesses/qwen-code/build", { recursive: true });
await build({ entryPoints: ["src/adapters/qwen-code/index.ts", "src/adapters/qwen-code/collaboration.ts",
  "src/agent-teams/filesystem.ts"], outdir: ".artifacts/harnesses/qwen-code/build", outbase: "src",
  bundle: true, platform: "node", target: "node22", format: "esm", outExtension: { ".js": ".mjs" }, packages: "external" });
