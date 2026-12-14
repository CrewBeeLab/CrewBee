import { appendFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { root } from "./build.mjs";
import { checkDistribution } from "./distribution.mjs";

const instructions = "Usage: node release.mjs [--candidate <directory>] [--tag <host-tag>] [--require-ready]";

export function releasePlan(candidate, tag = candidate.tag) {
  if (tag !== candidate.tag) throw new Error("Expected independent Claude Code tag " + candidate.tag);
  return {
    schemaVersion: 1,
    status: "blocked",
    localChecks: "passed",
    remoteWrites: false,
    nativeVerified: false,
    version: candidate.version,
    tag,
    sourceRevision: candidate.revision,
    pluginPath: "marketplace/plugins/crewbee-native-review-team",
    submission: "submission.json",
    zip: candidate.zip,
    sha256: candidate.sha256,
    channels: {
      githubPreview: ["native-validation", "release-authorization"],
      selfHostedMarketplace: ["native-validation", "marketplace-lifecycle", "distribution-destination", "release-authorization"],
      anthropicDirectory: ["native-validation", "distribution-destination", "publisher-and-account", "data-and-compliance-review", "portal-review", "release-authorization"],
    },
    blocked: [
      { code: "native-validation", action: "Record strict native validation, session discovery, scoped selection and Hook evidence for the exact candidate." },
      { code: "marketplace-lifecycle", action: "Verify add, install, update and uninstall with a temporary configuration and the assembled local marketplace." },
      { code: "distribution-destination", action: "Approve the GitHub repository or branch, committed plugin path and tracked ref. Directory source must be public before going live." },
      { code: "publisher-and-account", action: "Supply an approved publisher name and contact email. Authorize a qualifying Claude.ai account and connect a GitHub account with source write access." },
      { code: "data-and-compliance-review", action: "Confirm the submission data-handling answers and policy acknowledgements as the publishing owner." },
      { code: "portal-review", action: "An authorized publisher must run portal Validate and obtain Anthropic review of the candidate and its Node Hook." },
      { code: "release-authorization", action: "Get explicit permission for each external action, including tag creation or push, Release, marketplace indexing and portal submission." },
    ],
  };
}

function options(args) {
  const result = {};
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (flag === "--require-ready" && !result.requireReady) result.requireReady = true;
    else if ((flag === "--candidate" || flag === "--tag") && !result[flag] && args[i + 1] && !args[i + 1].startsWith("--")) {
      result[flag] = args[++i];
    } else throw new Error(instructions);
  }
  return result;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const flags = options(process.argv.slice(2));
  // Use the normal verified build by default. Rechecking an existing candidate runs no model or guard.
  const candidate = flags["--candidate"]
    ? checkDistribution(path.resolve(flags["--candidate"]))
    : (await import("./verify.mjs")).result.distribution;
  const plan = releasePlan(candidate, flags["--tag"]);
  if (process.env.GITHUB_OUTPUT && !flags["--candidate"]) {
    const planFile = candidate.directory + ".plan.json";
    writeFileSync(planFile, JSON.stringify(plan, null, 2) + "\n", { flag: "wx" });
    appendFileSync(process.env.GITHUB_OUTPUT, "release_plan=" + path.relative(root, planFile).split(path.sep).join("/") + "\n");
  }
  console.log(JSON.stringify(plan, null, 2));
  if (flags.requireReady && plan.status === "blocked") process.exitCode = 2;
}
