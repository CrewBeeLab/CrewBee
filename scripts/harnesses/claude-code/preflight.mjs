import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import path from "node:path";
import { root } from "./build.mjs";
const plugin = process.argv[2];
if (!plugin || process.argv.length !== 3) throw new Error("Usage: node preflight.mjs <generated-plugin-directory>");
const base = path.join(root, ".artifacts/harnesses/claude-code");
mkdirSync(base, { recursive: true });
const isolated = mkdtempSync(path.join(base, "host-preflight-"));
const env = { ...process.env, CLAUDE_CONFIG_DIR: isolated };
const version = spawnSync("claude", ["--version"], { windowsHide: true, env, cwd: isolated, encoding: "utf8", timeout: 30000 });
if (version.error?.code === "ENOENT") {
  console.log(JSON.stringify({ hostAvailable: false, hostValidated: false, reason: "claude executable not found", modelCalls: 0 }));
  process.exitCode = 2;
} else {
  if (version.status !== 0) throw new Error("claude --version failed");
  const match = version.stdout.match(/\b(\d+)\.(\d+)\.(\d+)\b/);
  if (!match || Number(match[1]) !== 2 || Number(match[2]) !== 1 || Number(match[3]) < 319) throw new Error("Preview preflight requires documented CLI 2.1.319+ in the 2.1 series; other versions need review");
  const validation = spawnSync("claude", ["plugin", "validate", path.resolve(plugin)], { windowsHide: true, env, cwd: isolated, encoding: "utf8", timeout: 30000 });
  console.log(JSON.stringify({ hostAvailable: true, version: match[0], nativePluginValidation: validation.status === 0, hostValidated: false, modelCalls: 0, stdout: validation.stdout, stderr: validation.stderr }, null, 2));
  if (validation.status !== 0) process.exitCode = 1;
}
