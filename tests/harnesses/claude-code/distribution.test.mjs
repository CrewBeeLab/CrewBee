import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { buildDistribution, checkDistribution } from "../../../scripts/harnesses/claude-code/distribution.mjs";
import { releasePlan } from "../../../scripts/harnesses/claude-code/release.mjs";
import { candidateRevision, validatePublicationEvidence, validatePublicationInput } from "../../../scripts/harnesses/claude-code/publish-preview.mjs";

const candidate = await buildDistribution();
function copy() {
  const directory = mkdtempSync(path.join(path.dirname(candidate.directory), "distribution-test-"));
  cpSync(candidate.directory, directory, { recursive: true, errorOnExist: true });
  return directory;
}
const read = file => JSON.parse(readFileSync(file, "utf8"));
const write = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + "\n");

test("builds and rechecks a scoped native ZIP, relative marketplace and unsigned submission material", () => {
  assert.deepEqual(checkDistribution(candidate.directory), candidate);
  const index = read(path.join(candidate.directory, "marketplace/.claude-plugin/marketplace.json"));
  assert.equal(path.resolve(candidate.directory, "marketplace", index.plugins[0].source), candidate.plugin);
  assert.equal(index.plugins[0].name, read(path.join(candidate.plugin, ".claude-plugin/plugin.json")).name);
  const submission = read(path.join(candidate.directory, "submission.json"));
  assert.equal(submission.publisherName, null);
  assert.equal(submission.contactEmail, null);
  assert.equal(candidate.nativeVerified, false);
});

test("rejects unexpected artifacts, escaping source paths and invalid checksums", () => {
  const withExtra = copy();
  writeFileSync(path.join(withExtra, "unexpected.txt"), "excluded test data", { flag: "wx" });
  assert.throws(() => checkDistribution(withExtra), /Distribution file allowlist/);

  const escaping = copy();
  const market = path.join(escaping, "marketplace/.claude-plugin/marketplace.json");
  const index = read(market);
  index.plugins[0].source = "../private/";
  write(market, index);
  assert.throws(() => checkDistribution(escaping), /relative source mismatch/);

  const tampered = copy();
  writeFileSync(path.join(tampered, candidate.zip + ".sha256"), "invalid\n");
  assert.throws(() => checkDistribution(tampered), /Distribution integrity mismatch/);
});

test("rejects a different Hook even if the plugin checksum has been regenerated", () => {
  const directory = copy();
  const plugin = path.relative(candidate.directory, candidate.plugin);
  const hook = path.join(directory, plugin, "hooks/hooks.json");
  const document = read(hook);
  document.hooks.PreToolUse[0].hooks[0].command = "unexpected";
  write(hook, document);
  const sumsPath = path.join(directory, plugin, "checksums.json");
  const sums = read(sumsPath);
  sums["hooks/hooks.json"] = createHash("sha256").update(readFileSync(hook)).digest("hex");
  write(sumsPath, sums);
  assert.throws(() => checkDistribution(directory), /Unexpected Hook invocation/);
});

test("the plan remains blocked locally and a root release tag cannot select the candidate", () => {
  const plan = releasePlan(candidate);
  assert.equal(plan.status, "blocked");
  assert.equal(plan.remoteWrites, false);
  assert(plan.channels.anthropicDirectory.includes("publisher-and-account"));
  assert(plan.blocked.some(item => item.code === "portal-review"));
  assert.throws(() => releasePlan(candidate, "v" + candidate.version), /independent Claude Code tag/);
  const release = (args) => spawnSync(process.execPath, ["scripts/harnesses/claude-code/release.mjs", ...args], { windowsHide: true, encoding: "utf8" });
  const strict = release(["--candidate", candidate.directory, "--require-ready"]);
  assert.equal(strict.status, 2, strict.stderr);
  assert.deepEqual(JSON.parse(strict.stdout), plan);
  const publish = release(["--publish"]);
  assert.equal(publish.status, 1);
  assert.match(publish.stderr, /Usage:/);
});

test("publication requires an approved, immutable ZIP from the exact tested CI inputs", () => {
  const revision = "0123456789abcdef0123456789abcdef01234567";
  const artifact = { ...candidate, revision };
  const input = { tag: candidate.tag, sha256: candidate.sha256, runId: "123", evidencePath: "docs/harnesses/claude-code/evidence/preview.2.json" };
  assert.doesNotThrow(() => validatePublicationInput(input));
  assert.throws(() => validatePublicationInput({ ...input, tag: "v" + candidate.version }), /independent/);
  assert.throws(() => validatePublicationInput({ ...input, evidencePath: "../secret.json" }), /committed Claude Code evidence/);
  const run = {
    path: ".github/workflows/harness-claude-code-ci.yml", event: "workflow_dispatch",
    head_repository: { full_name: "CrewBeeLab/CrewBee" }, head_sha: revision, conclusion: "success",
  };
  assert.equal(candidateRevision(run), revision);
  assert.throws(() => candidateRevision({ ...run, event: "pull_request" }), /explicit CI build/);
  assert.throws(() => candidateRevision({ ...run, head_repository: { full_name: "different/CrewBee" } }), /source repository/);
  const evidence = {
    revision, candidateSha256: candidate.sha256, client: "cli", version: "2.1.332",
    references: ["https://example.test/synthetic-evidence"],
    nativePluginValidation: true, parallelWorkers: true, messageHandoff: true, independentReview: true,
    userIntervention: true, readonlyDenied: true, outOfTeamDenied: true, failureCancelResume: true,
  };
  assert.doesNotThrow(() => validatePublicationEvidence(evidence, revision, artifact, input.sha256, input.tag));
  assert.throws(() => validatePublicationEvidence(evidence, revision, artifact, "a".repeat(64), input.tag), /approved digest/);
  assert.throws(() => validatePublicationEvidence(evidence, revision, { ...artifact, revision: null }, input.sha256, input.tag), /CI revision/);
  assert.throws(() => validatePublicationEvidence({ ...evidence, independentReview: false }, revision, artifact, input.sha256, input.tag), /incomplete/);
});
