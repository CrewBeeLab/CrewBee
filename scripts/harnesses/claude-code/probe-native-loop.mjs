// Credential-free real-host probe. Does not start a model turn or log in.
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, statSync, createReadStream } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { root } from "./build.mjs";
const round = path.resolve(process.argv[2] ?? "");
if (![3, 4].includes(process.argv.length) || !round.startsWith(path.join(root, ".artifacts/harnesses/claude-code") + path.sep)) throw new Error("Expected isolated round directory and optional complete 2.1.332 executable path");
const fixture = JSON.parse(readFileSync(path.join(round, "fixture-receipt.json"), "utf8"));
const nativeDirectory = path.join(round, "official-native-2.1.332");
const executable = process.argv[3] ? path.resolve(process.argv[3]) : path.join(nativeDirectory, "claude.exe");
const logDirectory = mkdtempSync(path.join(round, "probe-"));
const receipt = { date: "2026-11-29", packageVersion: "2.1.332", modelCalls: 0, authEnvironmentInherited: false, executable, commands: [], runtimeCollaborationVerified: false };
const osEnvironment = Object.fromEntries(["PATH", "Path", "SystemRoot", "WINDIR", "ComSpec", "TEMP", "TMP", "PATHEXT", "ProgramFiles", "ProgramFiles(x86)", "PROCESSOR_ARCHITECTURE", "NUMBER_OF_PROCESSORS"].filter(key => process.env[key]).map(key => [key, process.env[key]]));
function finish() { writeFileSync(path.join(logDirectory, "native-probe-receipt.json"), JSON.stringify(receipt, null, 2), { flag: "wx" }); }
// A partial download must never reach CreateProcess, even for --version.
try {
  const manifest = JSON.parse(readFileSync(path.join(nativeDirectory, "manifest.json"), "utf8"));
  const expected = manifest.platforms["win32-x64"];
  if (manifest.version !== receipt.packageVersion) throw new Error("Unexpected manifest version");
  receipt.actualBytes = statSync(executable).size;
  receipt.expectedBytes = expected.size;
  if (receipt.actualBytes !== expected.size) throw new Error("Incomplete binary; host commands skipped");
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(executable)) hash.update(chunk);
  receipt.sha256 = hash.digest("hex");
  if (receipt.sha256 !== expected.checksum) throw new Error("SHA-256 mismatch; host commands skipped");
  const signature = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", "$s = Get-AuthenticodeSignature -LiteralPath $env:CREWBEE_PROBE_BINARY; @{status=[string]$s.Status;subject=$s.SignerCertificate.Subject} | ConvertTo-Json -Compress"], { env: { ...osEnvironment, CREWBEE_PROBE_BINARY: executable }, windowsHide: true, encoding: "utf8", timeout: 20000 });
  if (signature.status !== 0) throw new Error("Authenticode check did not complete");
  receipt.signature = JSON.parse(signature.stdout);
  if (receipt.signature.status !== "Valid" || !receipt.signature.subject.includes("Anthropic")) throw new Error("Authenticode signature not verified; host commands skipped");
} catch (error) {
  receipt.blocker = error.message;
  finish();
  console.log(JSON.stringify({ ...receipt, logDirectory }, null, 2));
  process.exit(2);
}
const config = path.join(round, "isolated-config");
const home = path.join(round, "isolated-home");
for (const d of [config, home, path.join(home, "AppData/Roaming"), path.join(home, "AppData/Local")]) mkdirSync(d, { recursive: true });
// Allowlist operating-system variables only. No auth/provider environment is inherited.
const env = { ...osEnvironment };
Object.assign(env, { USERPROFILE: home, HOME: home, APPDATA: path.join(home, "AppData/Roaming"), LOCALAPPDATA: path.join(home, "AppData/Local"), CLAUDE_CONFIG_DIR: config, DISABLE_AUTOUPDATER: "1", DISABLE_UPDATES: "1", CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1" });
const logs = [];
function run(label, args, cwd = path.join(round, "workspace")) {
  const result = spawnSync(executable, args, { cwd, env, encoding: "utf8", timeout: 20000, maxBuffer: 2 * 1024 * 1024, windowsHide: true });
  const log = { label, args, exitCode: result.status, error: result.error?.code, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
  writeFileSync(path.join(logDirectory, `${label}.json`), JSON.stringify(log, null, 2), { flag: "wx" });
  logs.push(log);
  console.log(JSON.stringify(log));
  return log;
}
const version = run("version", ["--version"]);
if (version.exitCode !== 0 || !/^2\.1\.332\b/m.test(version.stdout)) {
  receipt.blocker = "Client version not confirmed; remaining commands skipped";
  receipt.commands = logs;
  finish();
  process.exit(2);
}
run("help", ["--help"]);
run("agents-help", ["agents", "--help"]);
run("plugin-validate", ["plugin", "validate", fixture.packages["v1-custom"].plugin]);
run("isolated-auth-status", ["auth", "status"]);
Object.assign(receipt, { configRoot: config, commands: logs.map(({ label, exitCode, error }) => ({ label, exitCode, error })) });
finish();
console.log(JSON.stringify({ logDirectory }));
