import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { root, output } from "./build.mjs";
import { buildMarketplaceCandidate, planMarketplaceRelease } from "./marketplace.mjs";

const { loadCursorTeam, projectCursorTeam } = await import(pathToFileURL(path.join(output, "adapter.mjs")));
const options = JSON.parse(readFileSync(path.join(root, "integrations/cursor/coding-preview.json"), "utf8"));
const projection = projectCursorTeam(loadCursorTeam(), options);
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const sourceCommit = git("rev-parse", "HEAD");
const sourceState = git("status", "--porcelain=v1") ? "dirty" : "clean";
const candidate = buildMarketplaceCandidate(path.join(root, ".artifacts/harnesses/cursor/marketplace"), projection, { sourceCommit, sourceState });
console.log(JSON.stringify({ candidate: path.relative(root, candidate).replaceAll("\\", "/"), ...planMarketplaceRelease(candidate) }, null, 2));
