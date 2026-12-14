import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { verifyPackage } from "./artifacts.mjs";

export function releasePreflight(directory, evidence) {
  return assessExpertRelease(verifyPackage(directory), evidence);
}

export function assessExpertRelease(report, evidence) {
  const blockers = [];
  // Remove this only after the public/official parser contract has been confirmed.
  blockers.push("expert-team-settings-contract-unconfirmed");
  if (report.projection.licenseSource === "unknown") blockers.push("license-unconfirmed");
  if (report.projection.mode !== "strict") blockers.push("preview-package");
  if (report.projection.diagnostics.some((d) => d.severity === "error")) blockers.push("unresolved-capabilities");
  if (report.projection.placeholderAvatars) blockers.push("placeholder-artwork");
  if (report.manifest.author.email.endsWith("@example.com") || report.manifest.author.name.includes("Replace")) blockers.push("placeholder-author");
  if (!evidence || evidence.kind !== "human-host-acceptance" || evidence.checksumsSha256 !== report.checksumsSha256) blockers.push("missing-matching-host-evidence");
  const checks = ["install", "copy-customize-select", "parallel-independent-sessions", "directed-handoff", "independent-review", "human-observation-intervention", "out-of-team-delegation", "readonly-boundary", "failure", "cancel", "resume", "upgrade-rollback"];
  if (evidence) {
    if (![evidence.clientVersion, evidence.platform, evidence.region, evidence.reviewedBy, evidence.recordedAt].every((s) => typeof s === "string" && s.trim())) blockers.push("incomplete-host-identity");
    for (const check of checks) {
      const result = evidence.checks?.[check];
      if (result?.status !== "pass" || typeof result.evidence !== "string" || !result.evidence.trim()) blockers.push(`host-check:${check}`);
    }
  }
  return { publishable: blockers.length === 0, blockers, fileCount: report.fileCount,
    checksumsSha256: report.checksumsSha256, note: "Offline preflight only. Human evidence is not independently verified. No publication performed." };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [directory, evidencePath, ...extra] = process.argv.slice(2);
  if (!directory || extra.length) throw new Error("Usage: node preflight.mjs PACKAGE_DIRECTORY [HOST_EVIDENCE_JSON]");
  const result = releasePreflight(directory, evidencePath ? JSON.parse(readFileSync(evidencePath, "utf8")) : undefined);
  console.log(JSON.stringify(result, null, 2));
  if (!result.publishable) process.exitCode = 2;
}
