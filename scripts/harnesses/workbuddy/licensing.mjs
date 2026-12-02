import { lstatSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repository = fileURLToPath(new URL("../../../", import.meta.url));
const licenseId = /^[A-Za-z0-9][A-Za-z0-9.+-]{0,127}$/;
const repositoryNotice = () => readFileSync(path.join(repository, "LICENSE"), "utf8").replaceAll("\r\n", "\n");
const validDeclaration = (value) => typeof value === "string" && licenseId.test(value) &&
  !["unknown", "none", "noassertion"].includes(value.toLowerCase());
const maxNoticeBytes = 128 * 1024;

export function selectSource({ teamDir, embedded, sample }) {
  if ([teamDir, embedded, sample].filter(Boolean).length !== 1 ||
      (embedded && embedded !== "coding-team") || (sample && sample !== "general-team")) {
    throw new Error("Select exactly one source: --team-dir DIR, --sample general-team or --embedded coding-team");
  }
  if (sample) return { input: { teamDir: path.join(repository, "templates", "teams", "general-team") }, repositorySample: true };
  if (embedded) return { input: { embedded }, repositorySample: true };
  return { input: { teamDir: path.resolve(teamDir) }, repositorySample: false };
}

export function resolveLicensing({ repositorySample, customAvatars, license, licenseFile }) {
  if (repositorySample && !customAvatars) {
    if (license !== undefined || licenseFile !== undefined) throw new Error("The built-in sample uses the repository MIT notice");
    return { id: "MIT", source: "repository-sample", notice: repositoryNotice() };
  }
  if (license !== undefined || licenseFile !== undefined) {
    if (!validDeclaration(license) || !licenseFile) throw new Error("Supply both --license ID and --license-file FILE");
    const info = lstatSync(licenseFile);
    if (!info.isFile() || info.isSymbolicLink() || info.size > maxNoticeBytes) throw new Error("License notice must be a regular file no larger than 128 KiB");
    const notice = readFileSync(licenseFile);
    const declaration = { id: license, source: "declared", notice };
    validateLicensing(declaration, notice);
    return declaration;
  }
  return { id: null, source: "unknown" };
}

export function validateLicensing({ id, source }, notice) {
  if (source === "unknown" && id == null && notice === undefined) return;
  if (!validDeclaration(id) || !notice || notice.length > maxNoticeBytes || !notice.toString("utf8").trim()) {
    throw new Error("Invalid package license declaration or notice");
  }
  if (source === "declared") return;
  if (source === "repository-sample" && id === "MIT" && notice.toString("utf8") === repositoryNotice()) return;
  throw new Error("Invalid package license source or repository MIT notice");
}
