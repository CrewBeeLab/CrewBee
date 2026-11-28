import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import path from "node:path";
import { root } from "./build.mjs";
const plugin = process.argv[2];
if (!plugin || process.argv.length !== 3) throw new Error("Usage: node preflight.mjs <generated-plugin-directory>");
const base = path.join(root, ".artifacts/harnesses/claude-code");
mkdirSync(base, { recursive: true });
const isolated = mkdtempSync(path.join(base, "host-preflight-"));
// Deliberately do not inherit auth/provider variables or the real user home.
const env = Object.fromEntries(["PATH", "Path", "SystemRoot", "WINDIR", "ComSpec", "TEMP", "TMP", "PATHEXT", "ProgramFiles", "ProgramFiles(x86)", "PROCESSOR_ARCHITECTURE", "NUMBER_OF_PROCESSORS"].filter(key => process.env[key]).map(key => [key, process.env[key]]));
const home = path.join(isolated, "home");
for (const directory of [home, path.join(home, "AppData/Roaming"), path.join(home, "AppData/Local")]) mkdirSync(directory, { recursive: true });
Object.assign(env, { CLAUDE_CONFIG_DIR: isolated, HOME: home, USERPROFILE: home, APPDATA: path.join(home, "AppData/Roaming"), LOCALAPPDATA: path.join(home, "AppData/Local"), DISABLE_UPDATES: "1", DISABLE_AUTOUPDATER: "1", CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1" });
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
