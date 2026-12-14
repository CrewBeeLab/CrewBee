import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildKimi } from "./harnesses/kimi-code/build.mjs";
import { build as buildGemini } from "./harnesses/gemini-cli/lib.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);

// These suites import isolated bundles rather than the root TypeScript output.
await import("./harnesses/codex/build.mjs");
await import("./harnesses/cursor/build.mjs");
await import("./harnesses/qwen-code/build.mjs");
await import("./harnesses/deepseek-harness/build.mjs");
const kimiOutput = await buildKimi();
const geminiOutput = buildGemini();

const result = spawnSync(process.execPath, ["--test", "tests/**/*.test.mjs"], {
  cwd: root,
  stdio: "inherit",
  windowsHide: true,
  env: {
    ...process.env,
    KIMI_ADAPTER_BUNDLE: path.join(kimiOutput, "adapter.mjs"),
    KIMI_TEST_ROOT: kimiOutput,
    CREWBEE_GEMINI_BUILD: geminiOutput,
  },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
