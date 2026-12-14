import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { loadCursorTeam, projectCursorTeam } from "../../../.artifacts/harnesses/cursor/build/adapter.mjs";
import { buildMarketplaceCandidate, inspectMarketplacePlugin, marketplaceTag, planMarketplaceRelease } from "../../../scripts/harnesses/cursor/marketplace.mjs";

import { previewArchiveFiles } from "../../../scripts/harnesses/cursor/preview-archive.mjs";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const work = path.join(root, ".artifacts/harnesses/cursor/marketplace-tests");
mkdirSync(work, { recursive: true });
const temp = () => mkdtempSync(path.join(work, "case-"));
const options = JSON.parse(readFileSync(path.join(root, "integrations/cursor/coding-preview.json"), "utf8"));
const source = { sourceCommit: "a".repeat(40), sourceState: "clean" };
const projection = () => projectCursorTeam(loadCursorTeam(), options);
const build = (state = source) => buildMarketplaceCandidate(work, projection(), state);
const codes = report => report.blocked.map(({ code }) => code);

function reviewedMaterials(pluginSha256) {
  const commit = "b".repeat(40);
  return {
    distribution: {
      publicGithubRepository: "https://github.com/CrewBeeLab/crewbee-cursor",
      commit,
      pluginSha256,
      logoUrl: "https://raw.githubusercontent.com/CrewBeeLab/crewbee-cursor/" + commit + "/assets/icon.svg",
    },
    publisher: { organization: "CrewBeeLab", handle: "crewbeelab", authorizedRepresentative: true, workEmailConfirmed: true, publisherTermsAccepted: true },
    desktopEvidence: { url: "https://example.com/redacted-evidence", hostVersion: "test-fixture", pluginSha256, verifiedLocally: true, verifiedInApp: true },
  };
}

test("desktop marketplace candidate contains native assets separately from review materials", () => {
  const candidate = build();
  const plugin = path.join(candidate, "plugin");
  const checked = inspectMarketplacePlugin(plugin);
  assert.equal(checked.manifest.version, "0.1.0-preview.2");
  assert.equal(Object.keys(checked.hashes).length, 13);
  assert.equal(checked.hashes["assets/icon.svg"].length, 64);
  assert.equal(checked.pluginSha256, inspectMarketplacePlugin(path.join(build(), "plugin")).pluginSha256);
  assert.equal(existsSync(path.join(plugin, "crewbee-source.json")), false);
  assert.equal(existsSync(path.join(plugin, "submission-draft.md")), false);
  const report = planMarketplaceRelease(candidate, { tag: marketplaceTag });
  assert.equal(report.verified.localCandidateIntegrity, true);
  assert.deepEqual(codes(report), ["public_distribution", "public_logo", "publisher_identity", "publisher_terms", "desktop_app_evidence"]);
  assert.equal(report.remoteWritten, false);
});

test("release preflight rejects extra files, invalid manifests and changed allowed file bytes", () => {
  for (const change of ["extra", "manifest", "content"]) {
    const candidate = build();
    const plugin = path.join(candidate, "plugin");
    if (change === "extra") writeFileSync(path.join(plugin, "notes.txt"), "excluded");
    if (change === "manifest") {
      const file = path.join(plugin, ".cursor-plugin/plugin.json");
      writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, "utf8")), logo: "../icon.svg" }));
    }
    if (change === "content") {
      const file = path.join(plugin, "README.md");
      writeFileSync(file, readFileSync(file, "utf8") + "\nchanged after review\n");
    }
    assert.ok(codes(planMarketplaceRelease(candidate, { tag: marketplaceTag })).includes("candidate_integrity"), change);
  }
});

test("desktop plan binds version, target and digest to reviewer-supplied materials", () => {
  const candidate = build();
  const { integrity } = planMarketplaceRelease(candidate);
  const materials = reviewedMaterials(integrity.pluginSha256);
  const ready = planMarketplaceRelease(candidate, { tag: marketplaceTag, materials });
  assert.equal(ready.status, "ready-for-human-review");
  assert.equal(ready.remoteWritten, false);
  assert.deepEqual(codes(planMarketplaceRelease(candidate, { tag: "v0.1.0-preview.2", materials })), ["tag"]);
  materials.desktopEvidence.verifiedInApp = false;
  assert.deepEqual(codes(planMarketplaceRelease(candidate, { tag: marketplaceTag, materials })), ["desktop_app_evidence"]);
  materials.desktopEvidence.verifiedInApp = true;
  materials.desktopEvidence.pluginSha256 = "c".repeat(64);
  assert.deepEqual(codes(planMarketplaceRelease(candidate, { tag: marketplaceTag, materials })), ["desktop_app_evidence"]);
  const dirty = build({ ...source, sourceState: "dirty" });
  assert.ok(codes(planMarketplaceRelease(dirty, { tag: marketplaceTag, materials })).includes("source_not_clean"));
});

test("preflight CLI keeps blocked plan usable and optionally exits nonzero", () => {
  const args = ["scripts/harnesses/cursor/release-plan.mjs", "--candidate", build(), "--tag", marketplaceTag];
  const plan = JSON.parse(execFileSync(process.execPath, args, { cwd: root, encoding: "utf8" }));
  assert.equal(plan.status, "blocked");
  assert.throws(() => execFileSync(process.execPath, [...args, "--require-ready"], { cwd: root, stdio: "pipe" }), error => {
    assert.equal(error.status, 1);
    assert.equal(JSON.parse(error.stdout).status, "blocked");
    return true;
  });
});

test("GitHub prerelease defaults to plan and blocks wrong tag, modified artifact and unapproved execution", () => {
  const directory = temp();
  const version = "0.1.0-preview.1";
  const name = "crewbee-cursor-" + version + ".tgz";
  const archive = path.join(directory, name);
  const stage = temp(), plugin = path.join(stage, "crewbee-cursor");
  const digest = input => createHash("sha256").update(input).digest("hex");
  const sourceCommit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  const identity = { version, sourceCommit, sourceState: "clean" };
  const sums = {};
  for (const file of previewArchiveFiles) {
    const location = path.join(plugin, file);
    mkdirSync(path.dirname(location), { recursive: true });
    const contents = file === "crewbee-build-source.json" ? JSON.stringify(identity)
      : file === "plugin/.cursor-plugin/plugin.json" ? JSON.stringify({ name: "crewbee-coding-team", version, agents: "./agents/", skills: "./skills/" })
      : "fixture";
    writeFileSync(location, contents);
    sums[file] = digest(contents);
  }
  writeFileSync(path.join(plugin, "SHA256SUMS.json"), JSON.stringify(sums));
  const createArchive = (reportIdentity = identity) => {
    execFileSync("tar", ["-czf", archive, "-C", stage, "crewbee-cursor"]);
    const hash = digest(readFileSync(archive));
    writeFileSync(path.join(directory, name + ".sha256"), hash + "  " + name + "\n");
    writeFileSync(path.join(directory, "pack-report.json"), JSON.stringify({
      ...reportIdentity, archiveSha256: hash, filesVerified: previewArchiveFiles.length, published: false,
      extractedCliSmoke: "passed", extractedGeneralProjectSmoke: "passed",
    }));
  };
  createArchive();
  const args = ["scripts/harnesses/cursor/github-preview-release.mjs", "--candidate", directory,
    "--host-evidence", "https://example.com/evidence", "--tag"];
  const run = (...extra) => JSON.parse(execFileSync(process.execPath, [...args, ...extra], { cwd: root, encoding: "utf8" }));
  assert.equal(run("cursor-v" + version).mode, "plan");
  assert.equal(run("cursor-v" + version).status, "ready-for-human-review");
  assert.deepEqual(codes(run("v" + version)), ["tag"]);
  assert.match(run("cursor-v" + version, "--expected-sha256", "c".repeat(64)).blocked[0].message, /approved candidate job output/);
  assert.throws(() => run("cursor-v" + version, "--execute"), error => {
    assert.ok(codes(JSON.parse(error.stdout)).includes("authorization_context"));
    return true;
  });
  writeFileSync(archive, "modified");
  assert.deepEqual(codes(run("cursor-v" + version)), ["candidate_integrity"]);
  createArchive({ ...identity, sourceCommit: "f".repeat(40) });
  assert.match(run("cursor-v" + version).blocked[0].message, /Pack report does not match/);
  writeFileSync(path.join(plugin, "README.md"), "changed after review");
  createArchive();
  assert.match(run("cursor-v" + version).blocked[0].message, /Internal archive checksum mismatch/);
});
