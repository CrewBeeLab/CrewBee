import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assessExpertRelease } from "./preflight.mjs";
import { verifyArchive } from "./verify-archive.mjs";
import { releaseTag, validVersion } from "./version.mjs";

const template = new URL("../../../integrations/workbuddy/submission-materials.md", import.meta.url);
const channels = { "github-preview": "project", "expert-team": "expert" };

const blockerDetails = {
  "preview-package": "Build a strict Expert Team candidate from a Team that does not require unsupported bindings.",
  "unresolved-capabilities": "Resolve the projection diagnostics without silently dropping Team constraints.",
  "placeholder-artwork": "Provide original, cleared 512×512 PNG avatars for the team and all members.",
  "placeholder-author": "Supply the approved publisher identity and contact in the Expert Team metadata.",
  "missing-matching-host-evidence": "Supply a desktop acceptance report bound to this candidate's checksums.json SHA256.",
  "expert-team-settings-contract-unconfirmed": "Confirm with WorkBuddy which filename the parser accepts. The official schema says settings.json and the sample ships setting.json.",
  "incomplete-host-identity": "Record WorkBuddy client version, OS, region, reviewer and verification date.",
  "license-unconfirmed": "Rebuild with the approved license identifier and notice covering the Team, profiles and any supplied assets.",
};

export function createReleasePlan({ channel = "github-preview", archive, version, tag, sourceCommit, evidence }) {
  if (!Object.hasOwn(channels, channel) || !archive) throw new Error("Choose a supported channel and an archive");
  if (sourceCommit && !/^[a-f0-9]{40}$/.test(sourceCommit)) throw new Error("Source commit must be a full Git SHA");
  const blockers = [];
  const block = (code, action) => blockers.push({ code, action });
  let verified;
  try {
    verified = verifyArchive(archive, channels[channel]);
  } catch (error) {
    block("archive-invalid", error.message);
  }
  const chosenVersion = version ?? verified?.version;
  const expectedTag = validVersion(chosenVersion) ? releaseTag(chosenVersion) : null;
  if (!expectedTag) block("version-invalid", "Use an independent WorkBuddy SemVer.");
  if (verified && chosenVersion !== verified.version) block("artifact-version-mismatch", "Build the artifact with the requested version.");
  if (tag != null && tag !== expectedTag) block("invalid-release-tag", `Use ${expectedTag ?? "workbuddy-v<SemVer>"} because root v* tags belong to OpenCode.`);
  if (verified?.kind === "project" && verified.manifest.licenseSource === "unknown") block("license-unconfirmed", blockerDetails["license-unconfirmed"]);
  if (verified && channel === "expert-team") {
    for (const code of assessExpertRelease(verified, evidence).blockers) {
      block(code, blockerDetails[code] ?? `Record desktop evidence for ${code.replace("host-check:", "")}.`);
    }
  }
  const manualSteps = channel === "github-preview" ? [
    "Review the archive and its SHA256 sidecar against this plan.",
    "With repository release authorization, create the suggested WorkBuddy-only tag and a GitHub prerelease, then attach the ZIP and sidecar.",
    "Download both public files and compare their checksum. Keep native acceptance marked separately.",
  ] : [
    "Confirm the acceptable ZIP contract and publisher eligibility with WorkBuddy.",
    "Complete the publisher-approved materials, run the desktop acceptance checks, and rerun preflight.",
    "An authorized publisher signs in to the WorkBuddy Open Platform, creates the Expert Team entry, submits the reviewed ZIP and publishes after approval.",
  ];
  return {
    schemaVersion: 1, harness: "workbuddy", channel,
    status: blockers.length ? "blocked" : "reviewable",
    version: chosenVersion ?? null, tag: tag ?? expectedTag, expectedTag,
    sourceCommit: sourceCommit ?? null,
    artifact: verified ? {
      name: path.basename(verified.archive), sha256: verified.sha256, fileCount: verified.fileCount,
      source: verified.kind === "project" ? verified.manifest.source : verified.projection.source,
      license: verified.manifest.license ?? null,
      licenseSource: verified.kind === "project" ? verified.manifest.licenseSource : verified.projection.licenseSource,
      hostVerified: false,
    } : null,
    automation: "local-plan-only",
    remoteWrites: false,
    blockers,
    manualSteps,
    unavailableChannel: {
      channel: "desktop-general-plugin",
      status: "unverified",
      reason: "A public desktop generic plugin submission contract has not been confirmed. The CLI CNB market is a separate channel.",
    },
  };
}

export function writeReviewMaterials(plan, destination) {
  mkdirSync(destination);
  const json = JSON.stringify(plan, null, 2) + "\n";
  writeFileSync(path.join(destination, "release-plan.json"), json, { flag: "wx" });
  const known = [
    `- Channel: ${plan.channel}`,
    `- Version / tag: ${plan.version ?? "pending"} / ${plan.expectedTag ?? "pending"}`,
    `- Decision: ${plan.status}`,
    `- Artifact: ${plan.artifact?.name ?? "unverified"}`,
    `- ZIP SHA256: ${plan.artifact?.sha256 ?? "unverified"}`,
    `- Archive license: ${plan.artifact?.license ?? "unconfirmed"} (${plan.artifact?.licenseSource ?? "unverified"})`,
    `- Source commit: ${plan.sourceCommit ?? "to be recorded"}`,
    ...plan.blockers.map(({ code, action }) => `- Blocker \`${code}\`: ${action}`),
  ];
  const markdown = [
    "# WorkBuddy candidate review", "", ...known, "", "## Manual steps", "",
    ...plan.manualSteps.map((step, i) => `${i + 1}. ${step}`), "",
    readFileSync(template, "utf8").trim(), "",
  ].join("\n");
  writeFileSync(path.join(destination, "submission-materials.md"), markdown, { flag: "wx" });
}

function parseOptions(args) {
  const fields = { "--channel": "channel", "--archive": "archive", "--version": "version", "--tag": "tag",
    "--source-commit": "sourceCommit", "--host-evidence": "evidencePath", "--out": "out" };
  const result = {};
  for (let i = 0; i < args.length; i += 2) {
    const key = fields[args[i]];
    const value = args[i + 1];
    if (!key || key in result || !value?.trim() || value.startsWith("--")) throw new Error("Invalid or duplicate option");
    result[key] = value;
  }
  if (!result.archive) throw new Error("Usage: node release-plan.mjs --archive ZIP [--channel github-preview|expert-team] [--version SEMVER] [--tag TAG] [--source-commit SHA] [--host-evidence JSON] [--out NEW_DIR]");
  if (result.evidencePath) result.evidence = JSON.parse(readFileSync(result.evidencePath, "utf8"));
  return result;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const options = parseOptions(process.argv.slice(2));
    const plan = createReleasePlan(options);
    if (options.out) writeReviewMaterials(plan, options.out);
    console.log(JSON.stringify(plan, null, 2));
    if (plan.status === "blocked") process.exitCode = 2;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
