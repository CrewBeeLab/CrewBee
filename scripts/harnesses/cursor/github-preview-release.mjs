import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { verifyPreviewArchive } from "./preview-archive.mjs";

const { values } = parseArgs({ options: {
  candidate: { type: "string" },
  tag: { type: "string" },
  "host-evidence": { type: "string" },
  "expected-sha256": { type: "string" },
  execute: { type: "boolean" },
} });
const root = fileURLToPath(new URL("../../../", import.meta.url));
const source = readFileSync(new URL("../../../src/adapters/cursor/index.ts", import.meta.url), "utf8");
const version = /CURSOR_ADAPTER_VERSION = "([^"]+)"/.exec(source)?.[1];
const tag = "cursor-v" + version;
const name = "crewbee-cursor-" + version + ".tgz";
const blocked = [];
const block = (code, message) => blocked.push({ code, message });
let evidence;
try {
  evidence = new URL(values["host-evidence"]);
  if (evidence.protocol !== "https:" || evidence.username || evidence.password) throw new Error();
} catch {
  block("host_evidence", "Provide the HTTPS URL of the reviewed host acceptance record.");
}
if (!version || values.tag !== tag) block("tag", "Use the exact independent tag " + tag + ".");
let files;
try {
  if (!values.candidate) throw new Error("--candidate is required.");
  const allowed = [name, name + ".sha256", "pack-report.json"];
  const collected = new Map();
  function walk(dir) {
    const info = lstatSync(dir);
    if (!info.isDirectory() || info.isSymbolicLink()) throw new Error("Expected a regular candidate directory.");
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) walk(full);
      else {
        if (!item.isFile() || !allowed.includes(item.name) || collected.has(item.name)) {
          throw new Error("Unexpected candidate entry: " + item.name);
        }
        collected.set(item.name, full);
      }
    }
  }
  walk(values.candidate);
  if (collected.size !== allowed.length) throw new Error("Expected exactly the archive, checksum and pack report.");
  const sourceCommit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  const report = JSON.parse(readFileSync(collected.get("pack-report.json"), "utf8"));
  const hash = createHash("sha256").update(readFileSync(collected.get(name))).digest("hex");
  if ((values.execute || values["expected-sha256"] !== undefined) && values["expected-sha256"] !== hash) {
    throw new Error("Archive digest does not match the approved candidate job output.");
  }
  const checksum = readFileSync(collected.get(name + ".sha256"), "utf8").trim();
  if (report.version !== version || report.published !== false || report.extractedCliSmoke !== "passed" ||
      report.extractedGeneralProjectSmoke !== "passed" || report.archiveSha256 !== hash ||
      checksum !== hash + "  " + name) throw new Error("Archive hash, checksum or pack report mismatch.");
  if (report.sourceCommit !== sourceCommit || report.sourceState !== "clean") {
    throw new Error("Pack report does not match the clean checked-out source commit.");
  }
  const verified = verifyPreviewArchive(path.resolve(collected.get(name)), { version, sourceCommit });
  if (verified !== report.filesVerified) throw new Error("Pack report file count does not match the archive.");
  files = allowed.map(file => path.resolve(collected.get(file)));
} catch (error) {
  block("candidate_integrity", error.message);
}

if (values.execute && (process.env.GITHUB_EVENT_NAME !== "workflow_dispatch" ||
    process.env.GITHUB_REPOSITORY !== "CrewBeeLab/CrewBee" || process.env.GITHUB_REF !== "refs/tags/" + tag)) {
  block("authorization_context", "Use the protected CrewBeeLab release workflow on the reviewed tag.");
}
console.log(JSON.stringify({
  route: "github-prerelease",
  status: blocked.length ? "blocked" : "ready-for-human-review",
  blocked, tag, mode: values.execute ? "execute" : "plan",
}, null, 2));
if (blocked.length && values.execute) {
  process.exitCode = 1;
} else if (!blocked.length && values.execute) {
  execFileSync("gh", [
    "release", "create", tag, ...files, "--repo", "CrewBeeLab/CrewBee",
    "--verify-tag", "--prerelease", "--latest=false", "--title", tag,
    "--notes", "Experimental Cursor adapter " + version + "\n\nHost acceptance record: " + evidence.href +
      "\n\nMarketplace submission is a separate manual step.",
  ], { stdio: "inherit" });
}
