import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { z } from "zod";
import { codingNativeFiles } from "./package-files.mjs";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const assets = path.join(root, "integrations/cursor/marketplace");
const id = "crewbee-coding-team";
const skillPath = "skills/" + id + "/SKILL.md";
const roles = codingNativeFiles.filter(file => file.startsWith("agents/"));
const manifestPath = ".cursor-plugin/plugin.json";
const iconPath = "assets/icon.svg";
const staticFiles = ["LICENSE", "README.md", iconPath, manifestPath];
export const pluginFiles = [...staticFiles, ...roles, skillPath].sort();
const nativeFiles = codingNativeFiles;
const json = value => JSON.stringify(value, null, 2) + "\n";
const sha256 = data => createHash("sha256").update(data).digest("hex");
const httpsUrl = value => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
};
const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(?:0|[1-9]\d*|\d*[A-Za-z-][A-Za-z0-9-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][A-Za-z0-9-]*))*)?$/;

// The exact field subset shipped by this package, based on Cursor's public manifest schema.
// This deliberately rejects components the desktop candidate does not ship.
const manifestSchema = z.object({
  name: z.literal(id),
  version: z.string().regex(semver),
  description: z.string().trim().min(1),
  author: z.object({ name: z.literal("CrewBeeLab") }).strict(),
  repository: z.string().refine(httpsUrl),
  homepage: z.string().refine(httpsUrl),
  license: z.literal("MIT"),
  logo: z.literal(iconPath),
  agents: z.literal("./agents/"),
  skills: z.literal("./skills/"),
}).strict();
export const marketplaceManifest = manifestSchema.parse(JSON.parse(readFileSync(path.join(assets, "plugin.json"), "utf8")));
export const marketplaceTag = "cursor-marketplace-v" + marketplaceManifest.version;
export const vendorSchema = "https://github.com/cursor/plugins/blob/5229aad76c37451561c5b81a9b5072ae1c549a5b/schemas/plugin.schema.json";

function scan(plugin, relative = "") {
  const directory = path.join(plugin, relative);
  const info = lstatSync(directory);
  if (!info.isDirectory() || info.isSymbolicLink()) throw new Error("Expected regular plugin directory: " + (relative || "."));
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const name = relative ? relative + "/" + entry.name : entry.name;
    if (entry.isDirectory() && pluginFiles.some(file => file.startsWith(name + "/"))) scan(plugin, name);
    else if (!entry.isFile() || !pluginFiles.includes(name)) throw new Error("Unexpected plugin entry: " + name);
  }
}

function frontmatter(body, file) {
  const header = /^---\r?\n([\s\S]+?)\r?\n---\r?\n([\s\S]+)$/.exec(body);
  if (!header || !header[2].trim()) throw new Error("Missing Markdown frontmatter or body: " + file);
  return parse(header[1]);
}

export function inspectMarketplacePlugin(plugin) {
  scan(plugin);
  const buffers = Object.fromEntries(pluginFiles.map(file => {
    const full = path.join(plugin, file);
    if (!lstatSync(full).isFile()) throw new Error("Expected regular plugin file: " + file);
    return [file, readFileSync(full)];
  }));
  const manifest = manifestSchema.parse(JSON.parse(buffers[manifestPath].toString("utf8")));
  if (manifest.version !== marketplaceManifest.version) throw new Error("Marketplace version does not match source configuration.");
  const icon = buffers[iconPath].toString("utf8");
  if (!/<svg [^>]*width="256"[^>]*height="256"[^>]*viewBox="0 0 256 256"/.test(icon) ||
    /<script|<foreignObject|(?:href|on\w+)\s*=|<!DOCTYPE/i.test(icon)) throw new Error("Expected a self-contained 256×256 SVG icon.");
  const license = buffers.LICENSE.toString("utf8");
  if (!license.startsWith("MIT License") || !license.includes("Copyright (c) 2026 CrewBee")) throw new Error("Missing CrewBee MIT license text.");
  if (!buffers["README.md"].toString("utf8").includes("/" + id)) throw new Error("README must identify the Team Skill.");
  const skill = z.object({
    name: z.literal(id),
    description: z.string().trim().min(1).max(1024),
    "disable-model-invocation": z.literal(true),
  }).strict();
  skill.parse(frontmatter(buffers[skillPath].toString("utf8"), skillPath));
  for (const file of roles) {
    z.object({
      name: z.literal(path.posix.basename(file, ".md")),
      description: z.string().trim().min(1),
      model: z.literal("inherit"),
      readonly: z.boolean(),
      is_background: z.boolean(),
    }).strict().parse(frontmatter(buffers[file].toString("utf8"), file));
  }
  const hashes = Object.fromEntries(pluginFiles.map(file => [file, sha256(buffers[file])]));
  return { manifest, hashes, pluginSha256: sha256(json(hashes)) };
}

export function buildMarketplaceCandidate(parent, projection, { sourceCommit, sourceState }) {
  if (!/^[a-f0-9]{40}$/.test(sourceCommit)) throw new Error("A full source commit is required.");
  if (!["clean", "dirty"].includes(sourceState)) throw new Error("A source worktree state is required.");
  const generated = Object.keys(projection.files).filter(file => /^(agents|skills)\//.test(file)).sort();
  if (projection.team.id !== "coding-team" || generated.join("\n") !== [...nativeFiles].sort().join("\n")) {
    throw new Error("Generated Coding Team changed. Review the marketplace allowlist.");
  }
  mkdirSync(parent, { recursive: true });
  const candidate = mkdtempSync(path.join(parent, "candidate-"));
  const plugin = path.join(candidate, "plugin");
  const materials = path.join(candidate, "submission");
  const write = (base, file, content) => {
    const output = path.join(base, file);
    mkdirSync(path.dirname(output), { recursive: true });
    writeFileSync(output, content, { flag: "wx" });
  };
  for (const file of nativeFiles) write(plugin, file, projection.files[file]);
  write(plugin, manifestPath, json(marketplaceManifest));
  const text = file => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
  write(plugin, iconPath, text(path.join(assets, "icon.svg")));
  write(plugin, "README.md", text(path.join(assets, "README.md")));
  write(plugin, "LICENSE", text(path.join(root, "LICENSE")));
  const checked = inspectMarketplacePlugin(plugin);
  write(materials, "SHA256SUMS.json", json(checked.hashes));
  write(materials, "materials.example.json", text(path.join(assets, "materials.example.json")));
  write(materials, "submission-draft.md", submissionDraft(checked));
  // Write the receipt last. Preflight refuses incomplete candidates.
  write(materials, "candidate.json", json({
    schemaVersion: 1,
    target: "grok-build-desktop",
    version: checked.manifest.version,
    tag: marketplaceTag,
    sourceCommit,
    sourceState,
    pluginSha256: checked.pluginSha256,
    fileCount: Object.keys(checked.hashes).length,
    manifestSchema: vendorSchema,
    nativeAppVerification: "not-run",
  }));
  return candidate;
}

function submissionDraft({ manifest, pluginSha256 }) {
  return [
    "# CrewBee Coding Team marketplace submission draft", "",
    "Target listing: Cursor / Grok Build desktop.",
    "Plugin: " + manifest.name + " " + manifest.version,
    "Plugin file digest: " + pluginSha256,
    "Source repository: to be provided by the authorized publisher.",
    "Logo URL: publish assets/icon.svg from the same approved commit.",
    "Publisher: CrewBeeLab. Add the representative's name and work email in the official form.",
    "", "## What it does", "", manifest.description,
    "", "## How to test", "",
    "1. Use a disposable workspace in a recorded Grok Build desktop version.",
    "2. Import the plugin folder through Customize, then open a new chat and select /crewbee-coding-team.",
    "3. Confirm the native subagents are visible, delegate a bounded read-only task and record what the host actually does.",
    "4. Remove the plugin and confirm the Team entry is gone after reload.",
    "", "Host evidence: pending. Use the release plan to check the outstanding fields.",
    "Submit to https://grok.com/marketplace/submit-a-plugin after publisher approval.", "",
  ].join("\n");
}

export function planMarketplaceRelease(candidate, { tag, materials = {} } = {}) {
  const blocked = [];
  const block = (code, message) => blocked.push({ code, message });
  let integrity;
  try {
    const checked = inspectMarketplacePlugin(path.join(candidate, "plugin"));
    const dir = path.join(candidate, "submission");
    const receipt = JSON.parse(readFileSync(path.join(dir, "candidate.json"), "utf8"));
    const hashes = JSON.parse(readFileSync(path.join(dir, "SHA256SUMS.json"), "utf8"));
    if (json(hashes) !== json(checked.hashes) || receipt.schemaVersion !== 1 ||
      receipt.target !== "grok-build-desktop" || receipt.version !== checked.manifest.version ||
      receipt.tag !== marketplaceTag || receipt.pluginSha256 !== checked.pluginSha256 ||
      receipt.fileCount !== pluginFiles.length || !/^[a-f0-9]{40}$/.test(receipt.sourceCommit)) {
      throw new Error("Candidate receipt or file checksums do not match the plugin.");
    }
    if (receipt.sourceState !== "clean") block("source_not_clean", "Rebuild the candidate from a clean review commit.");
    integrity = { pluginSha256: checked.pluginSha256, sourceCommit: receipt.sourceCommit };
  } catch (error) {
    block("candidate_integrity", error.message);
  }

  if (tag !== marketplaceTag) block("tag", "Use the exact independent tag " + marketplaceTag + ".");
  const { distribution, publisher, desktopEvidence } = materials ?? {};
  const repo = /^https:\/\/github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9_.-]+)$/.exec(distribution?.publicGithubRepository ?? "");
  const commit = distribution?.commit;
  const validCommit = typeof commit === "string" && /^[a-f0-9]{40}$/.test(commit);
  if (!repo || !(repo[2] !== "." && repo[2] !== "..") || repo[2].endsWith(".git") || !validCommit ||
      !integrity || distribution?.pluginSha256 !== integrity.pluginSha256) {
    block("public_distribution", "Supply the approved public GitHub repository, fixed commit and matching plugin digest.");
  }
  const logo = repo && validCommit && "https://raw.githubusercontent.com/" + repo[1] + "/" + repo[2] + "/" + commit + "/" + iconPath;
  if (!logo || distribution?.logoUrl !== logo) block("public_logo", "Provide the icon URL from that exact GitHub commit.");
  if (publisher?.organization !== "CrewBeeLab" || !/^[a-z0-9-]+$/.test(publisher?.handle ?? "") ||
      publisher?.authorizedRepresentative !== true || publisher?.workEmailConfirmed !== true) {
    block("publisher_identity", "An authorized CrewBeeLab representative must confirm the handle and work email.");
  }
  if (publisher?.publisherTermsAccepted !== true) block("publisher_terms", "The representative must accept the applicable Publisher Terms.");
  if (!desktopEvidence || desktopEvidence.verifiedLocally !== true || desktopEvidence.verifiedInApp !== true ||
      !httpsUrl(desktopEvidence.url) || typeof desktopEvidence.hostVersion !== "string" || !desktopEvidence.hostVersion.trim() ||
      !integrity || desktopEvidence.pluginSha256 !== integrity.pluginSha256) {
    block("desktop_app_evidence", "Record local and in-app desktop validation for this exact plugin digest, a host version and a reviewed evidence URL.");
  }
  return {
    route: "desktop-marketplace",
    status: blocked.length ? "blocked" : "ready-for-human-review",
    blocked,
    tag: marketplaceTag,
    ...(integrity && { integrity }),
    verified: { localCandidateIntegrity: Boolean(integrity) },
    claimsRequiringHumanReview: ["public repository and commit", "publisher authority and terms", "in-app evidence", "marketplace approval"],
    submissionUrl: "https://grok.com/marketplace/submit-a-plugin",
    remoteWritten: false,
  };
}
