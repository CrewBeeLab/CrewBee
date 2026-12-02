import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import test from "node:test";
import { writePackage } from "../../../scripts/harnesses/qwen-code/package-output.mjs";
import { archiveFile, checksumFile, digest } from "../../../scripts/harnesses/qwen-code/release-candidate.mjs";

const parent = resolve(".artifacts/harnesses/qwen-code");
mkdirSync(parent, { recursive: true });
const scratch = mkdtempSync(join(parent, "release-test-"));
const candidate = join(scratch, "candidate");
const version = "0.1.0";
const extension = "crewbee-inspection-team";
const command = "commands/crewbee/inspection-team.md";
const member = "inspection-explorer";
const agent = "agents/" + member + ".md";
const projection = {
  files: {
    "qwen-extension.json": JSON.stringify({ name: extension, version, description: "Inspection Team" }),
    "crewbee-projection.json": JSON.stringify({
      schemaVersion: 1, hostVersion: "0.29.0", teamId: "inspection-team", teamVersion: version,
      sourceHash: "a".repeat(64), leader: "inspection-leader", members: [member],
    }),
    [command]: "---\ndescription: Run the Inspection Team\n---\nUse the sample Team.\n",
    [agent]: "---\nname: " + member + "\ndescription: Explore read-only\n" +
      "tools: [read_file]\ndisallowedTools: [run_shell_command]\n---\nCollect evidence.\n",
  },
};
writePackage(projection, candidate);

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}
function run(input, out, versionArg) {
  const result = spawnSync(process.execPath, [
    "scripts/harnesses/qwen-code/release-preflight.mjs", "--candidate", input, "--out", out,
    ...(versionArg ? ["--version", versionArg] : []),
  ], { encoding: "utf8", windowsHide: true });
  assert.ok(result.stdout, result.stderr);
  return { status: result.status, plan: JSON.parse(result.stdout) };
}

test("preflight preserves bytes and plans a fixed native URL without authorizing publication", () => {
  const out = join(scratch, "release");
  const { plan, status } = run(candidate, out, version);
  assert.equal(status, 0);
  assert.equal(plan.status, "ready-for-review");
  assert.equal(plan.candidate.hostTarget, "0.29.0");
  assert.equal(plan.githubRelease.tag, "harness-qwen-code-v0.1.0");
  assert.equal(plan.githubRelease.makeLatest, false);
  assert.equal(plan.githubRelease.status, "blocked");
  assert.equal(plan.githubRelease.archiveUrlStatus, "planned");
  assert.equal(plan.officialCatalog.blockers[0].code, "no_public_submission_mechanism_found");
  assert.equal(plan.nativeVerification.status, "pending");
  const asset = "crewbee-qwen-code-0.1.0.tar.gz";
  const url = "https://github.com/CrewBeeLab/CrewBee/releases/download/harness-qwen-code-v0.1.0/" + asset;
  assert.equal(plan.githubRelease.archiveUrl, url);
  assert.equal(plan.githubRelease.install, "qwen extensions install " + url + " --scope project");
  assert.deepEqual(readFileSync(join(out, asset)), readFileSync(join(candidate, archiveFile)));
  const sha256 = digest(readFileSync(join(out, asset)));
  assert.equal(plan.candidate.sha256, sha256);
  assert.equal(readFileSync(join(out, asset + ".sha256"), "utf8"), sha256 + "  " + asset + "\n");
  const market = readJson(join(out, "marketplace.json"));
  assert.equal(market.owner.name, "CrewBeeLab");
  assert.deepEqual(market.plugins[0].source, { source: "url", url });
  assert.equal(market.plugins[0].name, extension);
  assert.equal(market.plugins[0].version, version);
  assert.match(readFileSync(join(out, "release-notes.md"), "utf8"), /releases\/download\/harness-qwen-code-v0\.1\.0/);
  assert.deepEqual(readJson(join(out, "release-plan.json")), plan);
  assert.equal(run(candidate, out).status, 2);
  assert.deepEqual(readJson(join(out, "release-plan.json")), plan);
  assert.equal(run(candidate, join(candidate, "nested")).plan.blockers[0].code, "invalid_output");
  assert.equal(existsSync(join(candidate, "nested")), false);
});

test("missing candidates and version mismatches produce blocked plans and no release files", () => {
  for (const [label, input, selected, code] of [
    ["missing", join(scratch, "missing-input"), undefined, "candidate_file_missing"],
    ["wrong-version", candidate, "0.1.1", "version_mismatch"],
    ["root-tag", candidate, "v0.1.0", "invalid_version"],
  ]) {
    const out = join(scratch, label);
    const { status, plan } = run(input, out, selected);
    assert.equal(status, 2);
    assert.equal(plan.blockers[0].code, code);
    assert.deepEqual(readJson(join(out, "release-plan.json")), plan);
    assert.equal(existsSync(join(out, "marketplace.json")), false);
  }
});

function changedArchive(name, update, additional = []) {
  const input = join(scratch, name);
  cpSync(candidate, input, { recursive: true });
  const source = join(input, "extension");
  update(source);
  execFileSync("tar", ["-czf", join(input, archiveFile), "-C", source, "--",
    ...Object.keys(projection.files), "LICENSE", "checksums.json", ...additional], { windowsHide: true });
  writeFileSync(join(input, checksumFile), digest(readFileSync(join(input, archiveFile))) + "\n");
  return input;
}

test("preflight rejects a digest mismatch, altered members, and unexpected paths", () => {
  const badHash = join(scratch, "bad-hash-input");
  cpSync(candidate, badHash, { recursive: true });
  writeFileSync(join(badHash, checksumFile), "0".repeat(64));
  const badMember = changedArchive("bad-member-input", dir => writeFileSync(join(dir, agent), "replaced"));
  const extra = changedArchive("extra-input", dir => writeFileSync(join(dir, "package.json"), "{}"), ["package.json"]);
  const badManifest = changedArchive("bad-manifest-input", dir =>
    writeFileSync(join(dir, "qwen-extension.json"), JSON.stringify({ name: "qwen-other", version, description: "wrong" })));
  for (const [label, input, code] of [
    ["bad-hash", badHash, "archive_checksum_mismatch"],
    ["bad-member", badMember, "member_checksum_mismatch"],
    ["extra", extra, "archive_member_not_allowed"],
    ["bad-manifest", badManifest, "invalid_schema"],
  ]) {
    const out = join(scratch, label);
    const { status, plan } = run(input, out);
    assert.equal(status, 2);
    assert.equal(plan.blockers[0].code, code);
    assert.equal(existsSync(join(out, "release-notes.md")), false);
  }
});
