// One bounded official download; never installs, retries, or executes the binary.
import { mkdirSync, readFileSync, writeFileSync, statSync, createReadStream } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { root } from "./build.mjs";
const round = path.resolve(process.argv[2] ?? "");
const base = path.join(root, ".artifacts/harnesses/claude-code");
if (process.argv.length !== 3 || !round.startsWith(base + path.sep)) throw new Error("Expected isolated round directory");
const directory = path.join(round, "official-native-2.1.332");
mkdirSync(directory); // Existing attempts are preserved; no retry or overwrite.
const origin = "https://downloads.claude.ai/claude-code-releases/2.1.332";
const receipt = { date: "2026-11-29", version: "2.1.332", origin, binaryAttempts: 0, integrityVerified: false, executable: path.join(directory, "claude.exe"), installed: false, executed: false };
function download(url, output, seconds) {
  const result = spawnSync("curl.exe", ["--fail", "--silent", "--show-error", "--location", "--proto", "=https", "--proto-redir", "=https", "--connect-timeout", "10", "--max-time", String(seconds), "--retry", "0", "--output", output, url], { encoding: "utf8", windowsHide: true, timeout: (seconds + 5) * 1000 });
  return { exitCode: result.status, error: result.error?.code, stderr: result.stderr };
}
try {
  const manifestPath = path.join(directory, "manifest.json");
  receipt.manifestDownload = download(`${origin}/manifest.json`, manifestPath, 20);
  if (receipt.manifestDownload.exitCode !== 0) throw new Error("Manifest acquisition failed");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (manifest.version !== receipt.version) throw new Error("Unexpected manifest version");
  const expected = manifest.platforms["win32-x64"];
  if (expected.binary !== "claude.exe" || !/^[a-f0-9]{64}$/.test(expected.checksum) || !Number.isSafeInteger(expected.size)) throw new Error("Invalid manifest");
  receipt.expected = expected;
  receipt.binaryAttempts = 1;
  receipt.binaryDownload = download(`${origin}/win32-x64/claude.exe`, receipt.executable, 120);
  try { receipt.bytesReceived = statSync(receipt.executable).size; } catch { receipt.bytesReceived = 0; }
  if (receipt.binaryDownload.exitCode !== 0) throw new Error("Bounded binary acquisition failed; partial data retained and must not execute");
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(receipt.executable)) hash.update(chunk);
  receipt.sha256 = hash.digest("hex");
  receipt.integrityVerified = receipt.sha256 === expected.checksum && receipt.bytesReceived === expected.size;
  if (!receipt.integrityVerified) throw new Error("Binary integrity mismatch; must not execute");
} catch (error) {
  receipt.failure = error.message;
  process.exitCode = 2;
} finally {
  writeFileSync(path.join(directory, "acquisition-receipt.json"), JSON.stringify(receipt, null, 2), { flag: "wx" });
  console.log(JSON.stringify(receipt, null, 2));
}
