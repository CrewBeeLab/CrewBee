import { cpSync, lstatSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import { listFiles } from "./artifacts.mjs";

const [source, destination, ...extra] = process.argv.slice(2);
if (!source || !destination || extra.length) throw new Error("Usage: node copy-team.mjs SOURCE NEW_DESTINATION");
if (!lstatSync(source).isDirectory() || lstatSync(source).isSymbolicLink()) throw new Error("Source must be a regular Team directory");
listFiles(source); // reject symlinks before any write
const relative = path.relative(path.resolve(source), path.resolve(destination));
if (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative)) throw new Error("Destination must be outside source");
mkdirSync(destination); // never overwrite user assets
for (const name of readdirSync(source)) {
  cpSync(path.join(source, name), path.join(destination, name), { recursive: true, errorOnExist: true, force: false });
}
console.log(`Copied editable Team to ${path.resolve(destination)}`);
