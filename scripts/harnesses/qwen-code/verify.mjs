import { spawnSync } from "node:child_process";
for (const args of [
  ["node_modules/typescript/bin/tsc", "-p", "scripts/harnesses/qwen-code/tsconfig.json"],
  ["scripts/harnesses/qwen-code/build.mjs"],
  ["--test", "tests/harnesses/qwen-code/adapter.test.mjs", "tests/harnesses/qwen-code/self-review.test.mjs",
    "tests/harnesses/qwen-code/release-preflight.test.mjs"],
]) {
  const result = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
