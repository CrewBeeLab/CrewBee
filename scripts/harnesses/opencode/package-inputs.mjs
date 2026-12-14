import { spawnSync } from "node:child_process";
import { constants, copyFileSync, existsSync, lstatSync, mkdirSync } from "node:fs";
import path from "node:path";

export function listTrackedPackageInputs(root) {
  const result = spawnSync("git", ["ls-files", "--cached", "-z", "--", "bin", "templates", "opencode-plugin.mjs", "README.md", "LICENSE"], {
    cwd: root, encoding: "utf8", windowsHide: true, timeout: 30_000,
  });
  if (result.status !== 0) throw new Error(`Cannot enumerate tracked package inputs: ${result.error ?? result.stderr}`);
  return result.stdout.split("\0").filter(Boolean);
}

/** Copy only explicit repository inputs, never ambient files or linked trees. */
export function copyPackageInputs(root, stage, files) {
  for (const relative of files) {
    const parts = relative.split("/");
    if (parts.some((part) => !part || part === "." || part === ".." || /[\\:]/.test(part)) ||
        !/^(?:bin\/|templates\/|opencode-plugin\.mjs$|README\.md$|LICENSE$)/.test(relative)) {
      throw new Error(`Unexpected package input: ${relative}`);
    }
    let source = root;
    for (const [index, part] of parts.entries()) {
      source = path.join(source, part);
      const info = lstatSync(source);
      if (info.isSymbolicLink() || (index === parts.length - 1 ? !info.isFile() : !info.isDirectory())) {
        throw new Error(`Package input must be an ordinary file/directory: ${relative}`);
      }
    }
    let destination = stage;
    for (const part of ["", ...parts.slice(0, -1)]) {
      destination = path.join(destination, part);
      if (!existsSync(destination)) mkdirSync(destination);
      const info = lstatSync(destination);
      if (info.isSymbolicLink() || !info.isDirectory()) throw new Error(`Linked package destination: ${relative}`);
    }
    copyFileSync(source, path.join(stage, ...parts), constants.COPYFILE_EXCL);
  }
}
