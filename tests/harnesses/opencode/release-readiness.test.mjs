import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { parse } from "yaml";
import { assertPackageInventory, validatePackageManifest } from "../../../scripts/harnesses/opencode/package-layout.mjs";
import { readJson, root, sha256 } from "../../../scripts/harnesses/opencode/pack.mjs";
import { assertRegistryArtifact, classifyHosts, makePlan, readCandidate, releaseVersion } from "../../../scripts/harnesses/opencode/release-plan.mjs";

const files = [
  "package.json", "README.md", "LICENSE", "opencode-plugin.mjs", "bin/crewbee.js", "dist/opencode-plugin.mjs",
  "dist/src/cli/index.js", "dist/src/adapters/index.js", "dist/src/adapters/opencode/plugin.d.ts",
  "dist/src/adapters/opencode/team-inspection.js", "templates/crewbee.json", "templates/teams/general-team/team.manifest.yaml",
];
const commit = "a".repeat(40);
const digest = "b".repeat(64);
const integrity = "sha512-AAAA";

test("root npm allowlist, scoped archive and public entrypoints enforce the OpenCode boundary", () => {
  const manifest = readJson(path.join(root, "package.json"));
  assert.doesNotThrow(() => validatePackageManifest(manifest));
  assert.doesNotThrow(() => assertPackageInventory(files, files));
  assert.throws(() => validatePackageManifest({ ...manifest, files: ["dist"] }), /allowlist/);
  assert.throws(() => validatePackageManifest({ ...manifest, exports: { ".": manifest.main } }));
  assert.throws(() => validatePackageManifest({ ...manifest, dependencies: {} }));
  assert.throws(() => assertPackageInventory(files.filter((name) => name !== "bin/crewbee.js")), /Missing package file/);
  for (const unexpected of ["dist/src/adapters/gemini-cli/index.js", "dist/src/adapters/kimi-code/index.js",
    "dist/src/adapters/future-adapter/index.js", "templates/../secret", "node_modules/x/package.json", "tests/opencode/helper.js"]) {
    assert.throws(() => assertPackageInventory([...files, unexpected]), /Unexpected package file|Unsafe package path/);
  }
  assert.throws(() => assertPackageInventory([...files, "templates/unexpected.md"], files), /isolated staging file list/);
  assert.throws(() => assertPackageInventory([...files, files[0]]), /Duplicate/);
});

test("npm release version must agree with its own root tag and reserved dist-tag behavior", () => {
  assert.deepEqual(releaseVersion("0.2.1-next.1", "v0.2.1-next.1"),
    { version: "0.2.1-next.1", tag: "v0.2.1-next.1", distTag: "next", stable: false });
  assert.equal(releaseVersion("0.2.1", "v0.2.1").stable, true);
  assert.throws(() => releaseVersion("0.2.1", "kimi-code-v0.2.1"), /npm tag/);
  assert.throws(() => releaseVersion("0.2.1", "v0.2.0"), /npm tag/);
  assert.throws(() => releaseVersion("0.02.1", "v0.02.1"), /version/);
  assert.throws(() => releaseVersion("0.2.1-1", "v0.2.1-1"), /named dist-tag/);
  assert.throws(() => releaseVersion("0.2.1-latest.1", "v0.2.1-latest.1"), /stable latest/);
});

test("only native receipts for the same archive and without models satisfy the release host gate", () => {
  const observed = { candidateSha256: digest, result: "real-host-agent-loading-passed", modelRequest: false, integrity };
  const hosts = classifyHosts([
    { ...observed, version: "1.18.29" },
    { ...observed, version: "2.2.0", candidateSha256: "c".repeat(64) },
    { ...observed, version: "2.4.2", modelRequest: true },
  ], digest);
  assert.deepEqual(hosts.map((host) => host.status), [
    "verified-on-candidate", "not-verified-on-candidate", "not-verified-on-candidate",
  ]);
});

test("public plan reports missing release prerequisites without copying private source fields", () => {
  const candidate = { sourceCommit: commit, sourceClean: false, packageVersion: "0.2.0", packageFileCount: 503, sha256: digest, integrity,
    tarball: "C:/Users/Private/candidate.tgz", runRoot: "/home/private", hosts: classifyHosts([], digest) };
  const plan = makePlan({ version: "0.2.1-next.1", tag: "v0.2.1-next.1", packageVersion: "0.2.0", candidate,
    registryState: "published", sourceCommit: "c".repeat(40) });
  const blockers = plan.channels.npm.blockers.map((issue) => issue.code);
  for (const code of ["source_dirty", "source_mismatch", "version_mismatch", "host_evidence_missing", "version_already_published",
    "publication_authorization_required"]) assert.ok(blockers.includes(code));
  assert.equal(plan.channels.marketplace.blockers[0].code, "no_public_submission_mechanism_verified");
  assert.equal(plan.remoteWrites, false);
  assert.doesNotMatch(JSON.stringify(plan), /C:\/Users|\/home\/private/);
  const missing = makePlan({ version: "0.2.0", tag: "v0.2.0", packageVersion: "0.2.0", registryState: "not-checked", sourceCommit: commit });
  assert.equal(missing.artifact, null);
  assert.ok(missing.channels.npm.blockers.some((issue) => issue.code === "candidate_missing"));
  const ready = makePlan({ version: "0.2.0", tag: "v0.2.0", packageVersion: "0.2.0", sourceCommit: commit, registryState: "available",
    candidate: { ...candidate, sourceClean: true, hosts: [1, 2, 3].map(() => ({ status: "verified-on-candidate" })) } });
  assert.deepEqual(ready.channels.npm.blockers.map((issue) => issue.code), ["publication_authorization_required"]);
});

test("local and registry tampering is rejected before publication or promotion", () => {
  const directory = mkdtempSync(path.join(os.tmpdir(), "crewbee-release-test-"));
  const tarball = path.join(directory, "candidate.tgz");
  writeFileSync(tarball, "tampered");
  const summary = path.join(directory, "summary.json");
  writeFileSync(summary, JSON.stringify({ schemaVersion: 1, sourceCommit: commit, sha256: digest, tarball, published: false,
    packageVerification: "archive-entries-and-bytes-cli-dual-entrypoints-passed" }));
  assert.throws(() => readCandidate(summary), /Candidate digest differs/);
  const valid = { integrity, sha256: sha256("original archive") };
  assert.doesNotThrow(() => assertRegistryArtifact(valid, { integrity }, Buffer.from("original archive")));
  assert.throws(() => assertRegistryArtifact(valid, { integrity }, Buffer.from("tampered")), /Registry tarball differs/);
  assert.throws(() => assertRegistryArtifact(valid, { integrity: "sha512-BBBB" }, Buffer.from("original archive")), /integrity differs/);
});

test("tag-only publish gates use the tested artifact before npm and recheck before promotion", () => {
  const workflow = parse(readFileSync(path.join(root, ".github/workflows/publish.yml"), "utf8"));
  assert.deepEqual(workflow.on, { push: { tags: ["v*"] } });
  const commands = workflow.jobs.publish.steps.flatMap((step) => step.run ?? []);
  const index = (needle) => {
    const position = commands.findIndex((command) => command.includes(needle));
    assert.notEqual(position, -1, `Missing workflow command ${needle}`);
    return position;
  };
  assert.ok(index("action-tag") < index("release-hosts.mjs"));
  assert.ok(index("release-hosts.mjs") < index("action-candidate"));
  assert.ok(index("action-candidate") < index('npm publish "$TARBALL"'));
  assert.ok(index('npm publish "$TARBALL"') < index("action-registry"));
  assert.ok(index("action-registry") < index("npm dist-tag add"));
});
