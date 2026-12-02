import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { outputRoot, repoRoot } from "../../../scripts/harnesses/workbuddy/build.mjs";
import { packProject } from "../../../scripts/harnesses/workbuddy/pack-project.mjs";
import { pack } from "../../../scripts/harnesses/workbuddy/pack.mjs";
import { assessExpertRelease } from "../../../scripts/harnesses/workbuddy/preflight.mjs";
import { createReleasePlan, writeReviewMaterials } from "../../../scripts/harnesses/workbuddy/release-plan.mjs";
import { verifyArchive } from "../../../scripts/harnesses/workbuddy/verify-archive.mjs";
import { defaultPreviewVersion } from "../../../scripts/harnesses/workbuddy/version.mjs";

const parent = path.join(outputRoot, "release-tests");
mkdirSync(parent, { recursive: true });
const temp = mkdtempSync(path.join(parent, "case-"));
const source = path.join(repoRoot, "templates/teams/general-team");
const metadata = path.join(repoRoot, "integrations/workbuddy/metadata.example.json");
const project = await packProject({ source: { sample: "general-team" }, out: path.join(temp, "project"), version: defaultPreviewVersion });
const expert = await pack({
  sample: "general-team", metadata, out: path.join(temp, "expert"), mode: "preview",
});
const codes = (plan) => plan.blockers.map(({ code }) => code);

test("project archive and plan are versioned, licensed and reviewable offline", () => {
  const checked = verifyArchive(project.archive, "project");
  assert.equal(checked.sha256, project.sha256);
  assert.equal(checked.manifest.license, "MIT");
  assert.equal(checked.manifest.licenseSource, "repository-sample");
  const notice = readFileSync(path.join(repoRoot, "LICENSE"), "utf8").replaceAll("\r\n", "\n");
  assert.equal(readFileSync(path.join(project.directory, "LICENSE"), "utf8"), notice);
  assert.equal(checked.version, defaultPreviewVersion);
  const plan = createReleasePlan({ archive: project.archive });
  assert.equal(plan.status, "reviewable");
  assert.equal(plan.expectedTag, `workbuddy-v${defaultPreviewVersion}`);
  assert.equal(plan.remoteWrites, false);
  assert.equal(plan.artifact.hostVerified, false);
  assert.equal(plan.artifact.licenseSource, "repository-sample");
  const out = path.join(temp, "review");
  writeReviewMaterials(plan, out);
  assert.equal(JSON.parse(readFileSync(path.join(out, "release-plan.json"))).artifact.sha256, project.sha256);
  assert.match(readFileSync(path.join(out, "submission-materials.md"), "utf8"), /Publisher review template/);
  assert.match(readFileSync(path.join(out, "submission-materials.md"), "utf8"), /Archive license: MIT \(repository-sample\)/);
  assert.throws(() => writeReviewMaterials(plan, out), /EEXIST/);
});

test("custom Team exports retain explicitly declared license bytes or block release as unknown", async () => {
  const custom = path.join(temp, "custom-source");
  cpSync(source, custom, { recursive: true });
  const notice = Buffer.from("Owner-supplied test license notice.\r\n");
  const noticePath = path.join(custom, "LICENSE");
  writeFileSync(noticePath, notice);

  for (const declared of [false, true]) {
    const label = declared ? "declared" : "unknown";
    const projectCandidate = await packProject({
      source: { teamDir: custom }, out: path.join(temp, `custom-project-${label}`), version: defaultPreviewVersion,
      ...(declared ? { license: "Apache-2.0", licenseFile: noticePath } : {}),
    });
    const expertCandidate = await pack({
      "team-dir": custom, metadata, out: path.join(temp, `custom-expert-${label}`), mode: "preview",
      ...(declared ? { license: "Apache-2.0", "license-file": noticePath } : {}),
    });
    const projectPlan = createReleasePlan({ archive: projectCandidate.archive });
    const expertPlan = createReleasePlan({ archive: expertCandidate.archive, channel: "expert-team" });
    for (const [candidate, plan] of [[projectCandidate, projectPlan], [expertCandidate, expertPlan]]) {
      assert.equal(plan.artifact?.license, declared ? "Apache-2.0" : null);
      assert.equal(plan.artifact?.licenseSource, label);
      assert.equal(codes(plan).includes("license-unconfirmed"), !declared);
      const packagedNotice = path.join(candidate.directory, "LICENSE");
      if (declared) assert.deepEqual(readFileSync(packagedNotice), notice);
      else assert.equal(existsSync(packagedNotice), false);
    }
    assert.equal(projectPlan.status, declared ? "reviewable" : "blocked");
    assert.equal(expertPlan.status, "blocked");
  }
});

test("user-supplied Expert Team avatars do not inherit the repository sample license", async () => {
  const candidate = await pack({
    sample: "general-team", metadata, mode: "preview", out: path.join(temp, "sample-custom-avatars"),
    avatars: path.join(expert.directory, "avatars"),
  });
  const verified = verifyArchive(candidate.archive, "expert");
  assert.equal(verified.manifest.license, undefined);
  assert.equal(verified.projection.licenseSource, "unknown");
  assert.equal(verified.projection.placeholderAvatars, false);
  assert.equal(existsSync(path.join(candidate.directory, "LICENSE")), false);
  assert.ok(codes(createReleasePlan({ archive: candidate.archive, channel: "expert-team" })).includes("license-unconfirmed"));
});

test("external Expert Team listing content does not inherit the repository sample license", async () => {
  const externalMetadata = path.join(temp, "custom-metadata.json");
  const listing = JSON.parse(readFileSync(metadata, "utf8"));
  listing.displayName.en = "User-supplied listing copy";
  writeFileSync(externalMetadata, JSON.stringify(listing));
  const candidate = await pack({
    sample: "general-team", metadata: externalMetadata, mode: "preview", out: path.join(temp, "sample-custom-listing"),
  });
  const verified = verifyArchive(candidate.archive, "expert");
  assert.equal(verified.manifest.displayName.en, listing.displayName.en);
  assert.equal(verified.manifest.license, undefined);
  assert.equal(verified.projection.licenseSource, "unknown");
  assert.ok(codes(createReleasePlan({ archive: candidate.archive, channel: "expert-team" })).includes("license-unconfirmed"));
});

test("an incomplete license declaration fails before creating output", async () => {
  const out = path.join(temp, "incomplete-license");
  const options = { out, version: defaultPreviewVersion, license: "Apache-2.0" };
  await assert.rejects(packProject({ ...options, source: { teamDir: source } }), /Supply both --license ID and --license-file FILE/);
  await assert.rejects(packProject({ ...options, source: { sample: "general-team" } }), /built-in sample uses the repository MIT notice/);
  assert.equal(existsSync(out), false);
});

test("plan rejects OpenCode tags, mismatched archive versions and invalid SemVer", () => {
  assert.ok(codes(createReleasePlan({ archive: project.archive, tag: `v${defaultPreviewVersion}` })).includes("invalid-release-tag"));
  assert.ok(codes(createReleasePlan({ archive: project.archive, version: "0.1.1-preview.1" })).includes("artifact-version-mismatch"));
  assert.ok(codes(createReleasePlan({ archive: project.archive, version: "0.1.0-preview.01" })).includes("version-invalid"));
});

test("offline inspection rejects altered sidecar and undesired archive entries", () => {
  const modified = path.join(temp, "wrong-sidecar.zip");
  writeFileSync(modified, readFileSync(project.archive));
  assert.throws(() => verifyArchive(modified, "project"), /\.sha256/);
  writeFileSync(`${modified}.sha256`, `${"0".repeat(64)}  wrong-sidecar.zip\n`);
  assert.throws(() => verifyArchive(modified, "project"), /sidecar/);
  const traversal = path.join(temp, "wrong-path.zip");
  const written = spawnSync("python", ["-c", [
    "import sys,zipfile",
    "z=zipfile.ZipFile(sys.argv[1], 'x')",
    "z.writestr('project/../outside.md', 'fixture')",
    "z.close()",
  ].join(";"), traversal], { encoding: "utf8", windowsHide: true });
  assert.equal(written.status, 0, written.stderr);
  assert.throws(() => verifyArchive(traversal, "project"), /Unsafe ZIP entry/);
});

test("a rechecksummed project cannot bypass the Agent manifest contract", () => {
  const malformed = path.join(temp, "invalid-agent.zip");
  const written = spawnSync("python", ["-c", [
    "import sys,zipfile,json,hashlib,pathlib",
    "src,dst=sys.argv[1:]",
    "z=zipfile.ZipFile(src); files={n:z.read(n) for n in z.namelist()}; z.close()",
    "role=next(n for n in files if '/.codebuddy/agents/' in n)",
    "files[role]=b'---\\nname: wrong-agent\\ndescription: Example.\\n---\\n\\nFixture.\\n'",
    "manifest=next(n for n in files if n.endswith('/checksums.json')); hashes=json.loads(files[manifest])",
    "hashes[role.split('/',1)[1]]=hashlib.sha256(files[role]).hexdigest(); files[manifest]=json.dumps(hashes).encode()",
    "out=zipfile.ZipFile(dst,'x'); [out.writestr(k,v) for k,v in files.items()]; out.close()",
    "archive=pathlib.Path(dst); sha=hashlib.sha256(archive.read_bytes()).hexdigest()",
    "archive.with_suffix('.zip.sha256').write_text(sha+'  '+archive.name+'\\n')",
  ].join(";"), project.archive, malformed], { encoding: "utf8", windowsHide: true });
  assert.equal(written.status, 0, written.stderr);
  assert.throws(() => verifyArchive(malformed, "project"), /project Agent frontmatter/);
});

test("official Expert Team plan blocks placeholders and the unresolved settings contract", () => {
  const verified = verifyArchive(expert.archive, "expert");
  assert.equal(verified.manifest.license, "MIT");
  assert.equal(verified.projection.licenseSource, "repository-sample");
  const plan = createReleasePlan({ archive: expert.archive, channel: "expert-team" });
  assert.equal(plan.artifact.sha256, expert.sha256);
  assert.equal(plan.status, "blocked");
  for (const code of ["expert-team-settings-contract-unconfirmed", "preview-package", "unresolved-capabilities", "placeholder-artwork", "placeholder-author", "missing-matching-host-evidence"]) {
    assert.ok(codes(plan).includes(code), code);
  }
  // This mock isolates the unresolved official contract. It is never written as acceptance evidence.
  const checks = Object.fromEntries(["install", "copy-customize-select", "parallel-independent-sessions", "directed-handoff",
    "independent-review", "human-observation-intervention", "out-of-team-delegation", "readonly-boundary", "failure", "cancel", "resume",
    "upgrade-rollback"].map((name) => [name, { status: "pass", evidence: "contract fixture" }]));
  const gate = assessExpertRelease({
    ...verified, manifest: { ...verified.manifest, author: { name: "Fixture", email: "no-reply@fixture.invalid" } },
    projection: { ...verified.projection, mode: "strict", diagnostics: [], placeholderAvatars: false },
  }, { kind: "human-host-acceptance", checksumsSha256: verified.checksumsSha256, checks,
    clientVersion: "fixture", platform: "fixture", region: "fixture", reviewedBy: "fixture", recordedAt: "fixture" });
  assert.equal(gate.publishable, false);
  assert.deepEqual(gate.blockers, ["expert-team-settings-contract-unconfirmed"]);
});
