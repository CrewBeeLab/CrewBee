import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { inspectCandidate, versionPattern } from "./release-candidate.mjs";
import { rejectLinkedAncestors } from "./package-output.mjs";

const repository = "CrewBeeLab/CrewBee";
const homepage = "https://github.com/" + repository;
const issue = homepage + "/issues/37";
const host = "qwen-code";
const pendingRelease = {
  code: "release_authorization_required",
  detail: "A repository maintainer must approve the tag and preview Release and select its verified asset.",
};

function errorResult(code, detail) {
  return { status: "blocked", host, blockers: [{ code, detail }] };
}

function claimOutput(output) {
  rejectLinkedAncestors(output);
  mkdirSync(dirname(output), { recursive: true });
  mkdirSync(output);
}

const json = data => JSON.stringify(data, null, 2) + "\n";

export function prepareRelease({ candidate, out, version }) {
  const candidateDirectory = resolve(candidate);
  const output = resolve(out);
  const distance = relative(candidateDirectory, output);
  if (!distance || (!isAbsolute(distance) && distance !== ".." && !distance.startsWith(".." + sep))) {
    throw Object.assign(new Error("Release output must be outside the candidate directory"), { code: "invalid_output" });
  }

  let inspected;
  let revision;
  try {
    rejectLinkedAncestors(candidateDirectory);
    if (version !== undefined && !versionPattern.test(version)) {
      throw Object.assign(new Error("Version must use SemVer without build metadata"), { code: "invalid_version" });
    }
    inspected = inspectCandidate(candidateDirectory, version);
    revision = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8", windowsHide: true }).trim();
    if (!/^[a-f0-9]{40}$/.test(revision)) {
      throw Object.assign(new Error("Expected a Git checkout revision"), { code: "revision_missing" });
    }
  } catch (error) {
    const blocked = errorResult(error.code ?? "candidate_validation_failed", error.message);
    claimOutput(output);
    writeFileSync(resolve(output, "release-plan.json"), json(blocked), { flag: "wx" });
    return blocked;
  }

  const tag = "harness-qwen-code-v" + inspected.manifest.version;
  const asset = "crewbee-qwen-code-" + inspected.manifest.version + ".tar.gz";
  const archiveUrl = homepage + "/releases/download/" + tag + "/" + asset;
  const install = "qwen extensions install " + archiveUrl + " --scope project";
  const plan = {
    schemaVersion: 1,
    host,
    status: "ready-for-review",
    mode: "local-only",
    generatedAtRevision: revision,
    candidate: {
      teamId: inspected.contract.teamId,
      teamSourceSha256: inspected.contract.sourceHash,
      extension: inspected.manifest.name,
      version: inspected.manifest.version,
      hostTarget: inspected.contract.hostVersion,
      asset,
      sha256: inspected.checksum,
      files: inspected.files,
    },
    githubRelease: {
      status: "blocked",
      blockers: [pendingRelease],
      repository,
      tag,
      prerelease: true,
      makeLatest: false,
      archiveUrl,
      archiveUrlStatus: "planned",
      install,
    },
    discover: {
      status: "blocked",
      draft: "marketplace.json",
      blockers: [
        { code: "release_asset_not_verified", detail: "Verify the published archive URL before hosting this opt-in draft." },
        { code: "marketplace_hosting_authorization_required", detail: "The publisher must authorize hosting the index and choose its URL." },
      ],
    },
    officialCatalog: {
      status: "blocked",
      blockers: [
        { code: "no_public_submission_mechanism_found", detail: "Qwen Code exposes user-added sources. A public third-party catalog submission route has not been verified." },
      ],
    },
    nativeVerification: {
      status: "pending",
      blockers: [
        { code: "isolated_install_unverified", detail: "Confirm installation, member origin and uninstall with a verified Qwen Code 0.29.0 client." },
      ],
      trackingIssue: issue,
    },
  };
  const marketplace = {
    name: "crewbee-qwen-code",
    owner: { name: "CrewBeeLab" },
    plugins: [{
      name: inspected.manifest.name,
      description: inspected.manifest.description,
      version: inspected.manifest.version,
      source: { source: "url", url: archiveUrl },
    }],
  };
  const notes = [
    "# " + inspected.manifest.name + " " + inspected.manifest.version + " preview",
    "",
    "Target: Qwen Code " + inspected.contract.hostVersion + " CLI. This is a limited CrewBee preview.",
    "",
    "Archive: " + asset,
    "",
    "SHA-256: " + inspected.checksum,
    "",
    "Install from a scratch workspace after downloading and verifying the archive:",
    "",
    "~~~sh",
    install,
    "~~~",
    "",
    "Enable experimental Agent Team, restart Qwen, and verify the intended extension members with /agents manage.",
    "Select /crewbee:" + inspected.contract.teamId + " in the slash command picker.",
    "",
    "Keep edits in your own CrewBee Team source. Retain the previous archive for rollback.",
    "To remove the extension, run qwen extensions uninstall " + inspected.manifest.name + " and restart.",
    "",
    "The preflight verifies the archive, its manifest, and file checksums.",
    "Installation in Qwen, live Agent Team collaboration, and GUI writeback remain to be verified.",
    "",
    "[Preview follow-ups](" + issue + ")",
    "",
  ].join("\n").replaceAll("~~~", String.fromCharCode(96).repeat(3));

  claimOutput(output);
  for (const [file, contents] of [
    [asset, inspected.bytes],
    [asset + ".sha256", inspected.checksum + "  " + asset + "\n"],
    ["release-notes.md", notes],
    ["marketplace.json", json(marketplace)],
    ["release-plan.json", json(plan)],
  ]) {
    writeFileSync(resolve(output, file), contents, { flag: "wx" });
  }
  return plan;
}

function main(args) {
  const options = {};
  const allowed = new Set(["candidate", "out", "version"]);
  for (let index = 0; index < args.length; index += 2) {
    const key = args[index].startsWith("--") && args[index].slice(2);
    if (!allowed.has(key) || Object.hasOwn(options, key) || !args[index + 1] || args[index + 1].startsWith("--")) {
      throw Object.assign(new Error("Usage: release-preflight.mjs --candidate DIR --out NEW_DIR [--version VERSION]"),
        { code: "invalid_arguments" });
    }
    options[key] = args[index + 1];
  }
  if (!options.candidate || !options.out) {
    throw Object.assign(new Error("Required arguments: --candidate DIR --out NEW_DIR"), { code: "invalid_arguments" });
  }
  return prepareRelease(options);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  let result;
  try {
    result = main(process.argv.slice(2));
  } catch (error) {
    result = errorResult(error.code ?? "preflight_failed", error.message);
  }
  process.stdout.write(json(result));
  if (result.status === "blocked") process.exitCode = 2;
}
