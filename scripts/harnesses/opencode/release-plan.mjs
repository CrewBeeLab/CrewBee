import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { artifacts, inspectArchive, readJson, root, sha256, writeJson } from "./pack.mjs";
import { versionPattern } from "./package-layout.mjs";

export const hostVersions = ["1.18.29", "2.2.0", "2.4.2"];
const repo = "https://github.com/CrewBeeLab/CrewBee";
const registry = "https://registry.npmjs.org";
const index = "https://github.com/anomalyco/opencode/blob/dev/services/site/src/docs/v1/content/ecosystem.mdx";
const formalSummary = path.join(root, ".artifacts/release/summary.json");
const shaPattern = /^[a-f0-9]{64}$/;
const commitPattern = /^[a-f0-9]{40}$/;

export function releaseVersion(version, tag) {
  assert.match(version ?? "", versionPattern, "Expected a release version that matches the root npm version scheme");
  assert.equal(tag, `v${version}`, "The crewbee npm tag must equal v<package version>");
  const prerelease = version.split("-").slice(1).join("-").split(".")[0];
  if (prerelease) {
    assert.match(prerelease, /^[a-zA-Z][a-zA-Z0-9-]*$/, "Prerelease must begin with a valid named dist-tag");
    assert.notEqual(prerelease.toLowerCase(), "latest", "Prerelease cannot publish to the stable latest dist-tag");
  }
  return { version, tag, distTag: prerelease || "next", stable: !prerelease };
}

export function classifyHosts(reports, digest) {
  return hostVersions.map((version) => ({
    version,
    status: reports.some((report) => report.version === version && report.candidateSha256 === digest &&
      report.result === "real-host-agent-loading-passed" && report.modelRequest === false &&
      /^sha512-[A-Za-z0-9+/]+=*$/.test(report.integrity)) ? "verified-on-candidate" : "not-verified-on-candidate",
  }));
}

export function readCandidate(summaryFile) {
  const summary = readJson(summaryFile);
  assert.equal(summary.schemaVersion, 1);
  assert.match(summary.sourceCommit, commitPattern);
  assert.match(summary.sha256, shaPattern);
  assert.equal(summary.packageVerification, "archive-entries-and-bytes-cli-dual-entrypoints-passed");
  assert.equal(summary.published, false);
  const bytes = readFileSync(summary.tarball);
  assert.equal(sha256(bytes), summary.sha256, "Candidate digest differs from the packaging record");
  assert.equal(`sha512-${createHash("sha512").update(bytes).digest("base64")}`, summary.integrity, "Candidate npm integrity differs");
  assert.ok(Array.isArray(summary.files) && summary.packageFileCount === summary.files.length, "Missing archive inventory");
  inspectArchive(summary.tarball, summary.files, summary.packageVersion);
  const reports = readdirSync(summary.runRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.startsWith("host-"))
    .flatMap((entry) => {
      try { return [readJson(path.join(summary.runRoot, entry.name, "summary.json"))]; } catch { return []; }
    });
  return { ...summary, hosts: classifyHosts(reports, summary.sha256) };
}

export async function registryVersion(version) {
  const response = await fetch(`${registry}/crewbee/${encodeURIComponent(version)}`,
    { redirect: "error", signal: AbortSignal.timeout(20_000) });
  if (response.status === 404) return { state: "available" };
  assert.equal(response.status, 200, `npm version lookup returned HTTP ${response.status}`);
  const meta = await response.json();
  assert.equal(meta.name, "crewbee");
  assert.equal(meta.version, version);
  assert.equal(new URL(meta.dist.tarball).origin, registry);
  return { state: "published", integrity: meta.dist.integrity, url: meta.dist.tarball };
}

export function assertRegistryArtifact(candidate, metadata, bytes) {
  assert.equal(metadata.integrity, candidate.integrity, "Registry package integrity differs from the tested archive");
  assert.equal(sha256(bytes), candidate.sha256, "Registry tarball differs from the tested archive");
}

async function verifyRegistry(candidate) {
  let metadata;
  for (let attempt = 0; attempt < 12; attempt++) {
    metadata = await registryVersion(candidate.packageVersion);
    if (metadata.state === "published") break;
    if (attempt < 11) await new Promise((resolve) => setTimeout(resolve, 10_000));
  }
  assert.equal(metadata?.state, "published", "The exact npm version did not become visible");
  const response = await fetch(metadata.url, { redirect: "error", signal: AbortSignal.timeout(30_000) });
  assert.equal(response.status, 200, "Could not read the npm tarball");
  assertRegistryArtifact(candidate, metadata, Buffer.from(await response.arrayBuffer()));
  console.log(`Registry archive matches the tested candidate: ${candidate.sha256}`);
}

function git(args) {
  const result = spawnSync("git", args, { cwd: root, windowsHide: true, encoding: "utf8", timeout: 10_000 });
  assert.equal(result.status, 0, `Cannot verify the release source with git ${args[0]}`);
  return result.stdout.trim();
}

function checkoutVersion() {
  const manifest = readJson(path.join(root, "package.json"));
  const lock = readJson(path.join(root, "package-lock.json"));
  assert.equal(lock.version, manifest.version);
  assert.equal(lock.packages[""].version, manifest.version);
  return manifest.version;
}

export function makePlan({ version, tag, packageVersion, candidate, candidateError, registryState, sourceCommit }) {
  const proposed = releaseVersion(version, tag);
  const candidateBlocked = [];
  const add = (list, code, detail) => list.push({ code, detail });
  if (!candidate) add(candidateBlocked, candidateError ?? "candidate_missing", "Build and validate the OpenCode tarball before release.");
  if (candidate && !candidate.sourceClean) add(candidateBlocked, "source_dirty", "Rebuild from the clean release commit.");
  if (candidate && candidate.sourceCommit !== sourceCommit) add(candidateBlocked, "source_mismatch", "The candidate must come from the checked-out release commit.");
  if (packageVersion !== version || (candidate && candidate.packageVersion !== version)) {
    add(candidateBlocked, "version_mismatch", "Align candidate, package.json, lockfile and release tag.");
  }
  const hosts = candidate?.hosts ?? classifyHosts([], "");
  const hostBlockers = hosts.filter((host) => host.status !== "verified-on-candidate").map(({ version: host }) =>
    ({ code: "host_evidence_missing", host, detail: "Run native CLI loading against this exact archive digest." }));
  const npm = [...candidateBlocked, ...hostBlockers];
  if (registryState === "published") add(npm, "version_already_published", "Choose a new version for a fresh npm publication.");
  if (registryState !== "published" && registryState !== "available") add(npm, "registry_status_unverified", "Check the official registry before creating a release tag.");
  add(npm, "publication_authorization_required", "A maintainer must authorize the release and have publishing access.");
  const testCounts = Object.fromEntries((Array.isArray(candidate?.testSummary) ? candidate.testSummary : [])
    .flatMap((line) => {
      const match = typeof line === "string" && line.match(/^# (tests|pass|fail|skipped) (\d+)$/);
      return match ? [[match[1], Number(match[2])]] : [];
    }));
  const artifact = candidate ? { name: `crewbee-${candidate.packageVersion}.tgz`, sha256: candidate.sha256,
    integrity: candidate.integrity, fileCount: candidate.packageFileCount, sourceCommit: candidate.sourceCommit,
    checks: ["archive-inventory-and-file-bytes", "unpacked-cli", "unpacked-v1-v2-exports"], testCounts } : null;
  return {
    schemaVersion: 1, package: "crewbee", status: "blocked", remoteWrites: false, ...proposed,
    registry: registryState, artifact, hosts, candidateBlocked, hostBlockers,
    channels: {
      npm: { status: "blocked", blockers: npm },
      githubRelease: { status: "blocked", blockers: [...candidateBlocked, ...hostBlockers,
        { code: "github_release_authorization_required", detail: "A maintainer must authorize the tag and GitHub Release." }] },
      ecosystemIndex: { status: "blocked", url: index, blockers: [
        { code: "upstream_pr_authorization_required", detail: "Review the listing and submit a docs-only PR from a GitHub account." },
      ] },
      marketplace: { status: "blocked", blockers: [
        { code: "no_public_submission_mechanism_verified", detail: "No public OpenCode marketplace submission process was verified on 2026-12-03." },
      ] },
    },
  };
}

function materials(plan, candidate) {
  mkdirSync(artifacts, { recursive: true });
  const folder = mkdtempSync(path.join(artifacts, "release-materials-"));
  writeJson(path.join(folder, "release-plan.json"), plan);
  if (candidate) {
    writeJson(path.join(folder, "package-files.json"), candidate.files);
    writeFileSync(path.join(folder, "SHA256SUMS"), `${candidate.sha256}  ${plan.artifact.name}\n`);
  }
  writeFileSync(path.join(folder, "ecosystem-entry.md"), `# OpenCode V1 ecosystem listing draft

Target: [OpenCode ecosystem index](${index}), under Plugins.

\`| [CrewBee](${repo}) | Reusable AI agent teams for OpenCode with project-level roles, Team rules and review workflows. |\`

- Install: [CrewBee installation guide](${repo}/blob/main/docs/guide/installation.md)
- Distribution: [crewbee on npm](https://www.npmjs.com/package/crewbee)
- License: [MIT](${repo}/blob/main/LICENSE)
- Compatibility: OpenCode 1.18.29+ within 1.x and 2.2.0+ within 2.x. See the [verification record](${repo}/blob/main/docs/harnesses/opencode/status.md) for specific tested versions and limits.
`);
  writeFileSync(path.join(folder, "release-notes.md"), `# CrewBee ${plan.version} release review

Release tag: \`${plan.tag}\`. Staging dist-tag: \`${plan.distTag}\`.

${plan.artifact ? `Archive: \`${plan.artifact.name}\`. Source: \`${plan.artifact.sourceCommit}\`.
SHA-256: \`${plan.artifact.sha256}\`.` : "A verified local archive is required."}

${plan.hosts.map(({ version, status }) => `- OpenCode ${version} — ${status}`).join("\n")}

See the [setup and removal guide](${repo}/blob/main/docs/guide/installation.md).
Model collaboration and Desktop Team editing are outside the native loading check.
`);
  return folder;
}

function actionsTag(tag) {
  assert.equal(process.env.GITHUB_REPOSITORY, "CrewBeeLab/CrewBee");
  assert.equal(process.env.GITHUB_EVENT_NAME, "push");
  assert.equal(process.env.GITHUB_REF_TYPE, "tag");
  const declaration = releaseVersion(checkoutVersion(), tag);
  const sourceCommit = git(["rev-parse", "HEAD"]);
  assert.equal(git(["rev-parse", `refs/tags/${tag}^{commit}`]), sourceCommit);
  assert.equal(git(["rev-parse", `${process.env.GITHUB_SHA}^{commit}`]), sourceCommit);
  git(["merge-base", "--is-ancestor", sourceCommit, "refs/remotes/origin/main"]);
  return { declaration, sourceCommit };
}

function output(values) {
  assert.ok(process.env.GITHUB_OUTPUT, "Expected a GitHub Actions output file");
  const lines = Object.entries(values).map(([name, value]) => {
    assert.ok(!/[\r\n]/.test(String(value)), "Unexpected multiline action output");
    return `${name}=${value}\n`;
  });
  writeFileSync(process.env.GITHUB_OUTPUT, lines.join(""), { flag: "a" });
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { summary: { type: "string" }, version: { type: "string" }, tag: { type: "string" },
      "check-registry": { type: "boolean" }, "require-hosts": { type: "boolean" } },
  });
  const [command = "plan"] = positionals;
  assert.equal(positionals.length > 0 ? positionals.length : 1, 1);
  const summaryFile = path.resolve(values.summary ?? formalSummary);
  if (["action-tag", "action-candidate", "action-registry"].includes(command)) {
    const { declaration, sourceCommit } = actionsTag(process.env.GITHUB_REF_NAME);
    if (command === "action-tag") {
      const registry = await registryVersion(declaration.version);
      output({ version: declaration.version, dist_tag: declaration.distTag, stable: declaration.stable, already_published: registry.state === "published" });
    } else {
      const candidate = readCandidate(summaryFile);
      assert.equal(candidate.packageVersion, declaration.version);
      assert.equal(candidate.sourceCommit, sourceCommit);
      assert.equal(candidate.sourceClean, true);
      assert.equal(candidate.tarball, path.join(root, ".artifacts/release", `crewbee-${declaration.version}.tgz`));
      assert.ok(candidate.hosts.every((host) => host.status === "verified-on-candidate"), "The exact release archive needs all native CLI loading checks");
      if (command === "action-registry") await verifyRegistry(candidate);
      else output({ tarball: candidate.tarball, sha256: candidate.sha256 });
    }
    return;
  }
  assert.equal(command, "plan", "Expected plan, action-tag, action-candidate or action-registry");
  const packageVersion = checkoutVersion();
  const version = values.version ?? packageVersion;
  const tag = values.tag ?? `v${version}`;
  let candidate, candidateError;
  try { candidate = readCandidate(summaryFile); } catch (error) {
    candidateError = error.code === "ENOENT" ? "candidate_missing" : "candidate_invalid";
  }
  let registryState = "not-checked";
  if (values["check-registry"]) {
    try { registryState = (await registryVersion(version)).state; } catch { registryState = "unavailable"; }
  }
  const plan = makePlan({ version, tag, packageVersion, candidate, candidateError, registryState, sourceCommit: git(["rev-parse", "HEAD"]) });
  const folder = materials(plan, candidate);
  console.log(`Wrote release review to ${folder}`);
  console.log(JSON.stringify(plan, null, 2));
  if (values["require-hosts"] && (plan.candidateBlocked.length || plan.hostBlockers.length)) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
