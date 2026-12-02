import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync, mkdtempSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { root } from "./build.mjs";
import { checkDistribution } from "./distribution.mjs";

const repository = "CrewBeeLab/CrewBee";
const workflow = ".github/workflows/harness-claude-code-ci.yml";
const buildInputs = [
  "src", "integrations/claude-code", "scripts/harnesses/claude-code", "tests/harnesses/claude-code",
  workflow, ".github/workflows/harness-claude-code-release.yml",
  "package.json", "package-lock.json", "tsconfig.json", "tsconfig.base.json", "LICENSE",
];
const tagRule = /^harness-claude-code-v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)-preview\.(?:0|[1-9]\d*)$/;
const requiredEvidence = [
  "nativePluginValidation", "parallelWorkers", "messageHandoff", "independentReview",
  "userIntervention", "readonlyDenied", "outOfTeamDenied", "failureCancelResume",
];

export function validatePublicationInput({ tag, runId, sha256, evidencePath }) {
  assert(tagRule.test(tag), "Expected an independent harness-claude-code-vX.Y.Z-preview.N tag");
  assert(/^[1-9]\d*$/.test(runId), "Expected numeric candidate run ID");
  assert(/^[a-f0-9]{64}$/.test(sha256), "Expected the reviewed ZIP SHA-256");
  assert(/^docs\/harnesses\/claude-code\/evidence\/[a-z0-9][a-z0-9.-]*\.json$/.test(evidencePath), "Expected committed Claude Code evidence JSON");
}

export function candidateRevision(run) {
  assert.equal(run.path, workflow, "Unexpected candidate workflow");
  assert.equal(run.event, "workflow_dispatch", "Candidate must come from an explicit CI build of the release revision");
  assert.equal(run.head_repository?.full_name, repository, "Unexpected candidate source repository");
  assert(/^[a-f0-9]{40}$/.test(run.head_sha), "Candidate source SHA is unavailable");
  assert.equal(run.conclusion, "success", "Candidate CI run did not pass");
  return run.head_sha;
}

export function validatePublicationEvidence(evidence, revision, candidate, sha256, tag) {
  assert.equal(candidate.tag, tag, "Tag does not match the candidate manifest");
  assert.equal(candidate.sha256, sha256, "Candidate ZIP SHA-256 does not match the approved digest");
  assert.equal(candidate.revision, revision, "Candidate bytes are not from the CI revision");
  assert.equal(evidence.revision, revision, "Evidence is not from the CI revision");
  assert.equal(evidence.candidateSha256, sha256, "Evidence is not for the selected ZIP");
  assert.equal(evidence.client, "cli");
  const match = /^2\.1\.(\d+)$/.exec(evidence.version);
  assert(match && Number(match[1]) >= 319, "Unexpected evidence CLI version");
  assert(requiredEvidence.every(key => evidence[key] === true), "Recorded native checks are incomplete");
  assert(Array.isArray(evidence.references) && evidence.references.some(reference => typeof reference === "string" && reference.trim()), "Reviewable evidence references are required");
}

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, encoding: "utf8", windowsHide: true, timeout: 120_000 });
  if (result.status !== 0) throw new Error(command + " failed: " + (result.error?.message ?? result.stderr.trim()));
  return result.stdout.trim();
}

function prepareRequest() {
  assert(process.env.GITHUB_ACTIONS === "true" && process.env.GITHUB_REPOSITORY === repository, "Use the approved CrewBee GitHub Actions workflow");
  const { CLAUDE_RELEASE_TAG: tag, CLAUDE_CANDIDATE_RUN: runId, CLAUDE_CANDIDATE_SHA256: sha256, CLAUDE_RELEASE_EVIDENCE: evidencePath } = process.env;
  validatePublicationInput({ tag, runId, sha256, evidencePath });
  const revision = run("git", ["rev-parse", "HEAD"]);
  assert.equal(run("git", ["status", "--porcelain", "--untracked-files=normal"]), "", "Expected a clean release checkout");
  const ref = "refs/tags/" + tag;
  assert.equal(run("git", ["rev-list", "-n", "1", ref]), revision, "Existing host tag must point to HEAD");
  const remoteRefs = new Map(run("git", ["ls-remote", "--exit-code", "--tags", "https://github.com/" + repository + ".git", ref, ref + "^{}"])
    .split("\n").map(line => line.trim().split(/\s+/).reverse()));
  assert.equal(remoteRefs.get(ref + "^{}") ?? remoteRefs.get(ref), revision, "Remote host tag must point to HEAD");
  const candidateRun = JSON.parse(run("gh", ["api", "repos/" + repository + "/actions/runs/" + runId]));
  const testedRevision = candidateRevision(candidateRun);
  // Evidence can be committed after testing. Every build input must still match the tested ancestor.
  run("git", ["merge-base", "--is-ancestor", testedRevision, revision]);
  run("git", ["diff", "--exit-code", testedRevision, revision, "--", ...buildInputs]);
  const evidence = JSON.parse(run("git", ["show", revision + ":" + evidencePath]));
  return { runId, testedRevision, tag, sha256, evidence };
}

function checkApprovedDirectory(directory, request) {
  const candidate = checkDistribution(directory);
  validatePublicationEvidence(request.evidence, request.testedRevision, candidate, request.sha256, request.tag);
  return candidate;
}

function stageCandidate(request) {
  assert(process.env.GITHUB_OUTPUT, "The staging workflow requires GITHUB_OUTPUT");
  const out = path.join(root, ".artifacts/harnesses/claude-code");
  mkdirSync(out, { recursive: true });
  const candidateDir = mkdtempSync(path.join(out, "reviewed-distribution-"));
  run("gh", ["run", "download", request.runId, "--repo", repository, "--name", "claude-code-distribution-ubuntu-latest", "--dir", candidateDir]);
  const candidate = checkApprovedDirectory(candidateDir, request);
  appendFileSync(process.env.GITHUB_OUTPUT, "distribution=" + path.relative(root, candidate.directory).split(path.sep).join("/") + "\n");
  console.log(JSON.stringify({ status: "staged", sha256: candidate.sha256, revision: candidate.revision }));
}

function publish(directory, request) {
  // This directory comes from the staging job in this workflow run. Never rebuild it here.
  const candidate = checkApprovedDirectory(directory, request);
  const zip = path.join(candidate.directory, candidate.zip);
  const url = run("gh", ["release", "create", request.tag, zip, zip + ".sha256", "--repo", repository, "--verify-tag",
    "--prerelease", "--latest=false", "--title", "Claude Code " + candidate.version, "--notes-file", "docs/harnesses/claude-code/release-notes.md"]);
  console.log(url);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--stage-candidate") stageCandidate(prepareRequest());
  else if (args.length === 2 && args[0] === "--publish") publish(path.resolve(args[1]), prepareRequest());
  else throw new Error("Use --stage-candidate or --publish <staged-directory> in the authorized workflow");
}
