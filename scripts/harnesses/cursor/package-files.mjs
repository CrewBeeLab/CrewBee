import { constants, copyFileSync, lstatSync, mkdirSync, renameSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

export const codingNativeFiles = [
  "codebase-explorer", "coordination-leader", "executor", "leader",
  "multimodal-looker", "principal-advisor", "reviewer", "web-researcher",
].map(role => "agents/coding-" + role + ".md").concat("skills/crewbee-coding-team/SKILL.md");

// Deliberate package allowlist: unrelated local notes, caches and credentials stay out.
export const TEMPLATE_FILES = [
  "team.manifest.yaml", "team.policy.yaml", "TEAM.md", "README.md",
  "general-leader.agent.md", "general-researcher.agent.md", "general-analyst.agent.md",
  "general-writer.agent.md", "general-editor.agent.md", "general-operator.agent.md",
];
export function copyPackagedTemplate(source, destination) {
  for (let current = path.resolve(source); ; current = path.dirname(current)) {
    if (lstatSync(current).isSymbolicLink()) throw new Error(`Template symlink refused: ${current}`);
    if (path.dirname(current) === current) break;
  }
  for (const name of TEMPLATE_FILES) {
    if (!lstatSync(path.join(source, name)).isFile()) throw new Error(`Template requires regular file: ${name}`);
  }
  mkdirSync(destination, { recursive: true });
  for (const name of TEMPLATE_FILES) copyFileSync(path.join(source, name), path.join(destination, name), constants.COPYFILE_EXCL);
}

// Only a fully checked archive receives the distributable .tgz name.
// Retain failed .pending data for diagnosis; never remove another candidate.
export function createCheckedArchive(run, archiveName, verify) {
  const archive = path.join(run, archiveName);
  const pending = `${archive}.pending`;
  execFileSync("tar", ["-czf", pending, "-C", run, "crewbee-cursor"], { stdio: "pipe" });
  const result = verify(pending, archive);
  renameSync(pending, archive);
  return result;
}
