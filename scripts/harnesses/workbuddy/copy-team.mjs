import { cpSync, lstatSync, mkdirSync, readdirSync, realpathSync } from "node:fs";
import path from "node:path";
import { listFiles } from "./artifacts.mjs";

const [source, destination, ...extra] = process.argv.slice(2);
if (!source || !destination || extra.length) throw new Error("Usage: node copy-team.mjs SOURCE NEW_DESTINATION");
if (!lstatSync(source).isDirectory() || lstatSync(source).isSymbolicLink()) throw new Error("Source must be a regular Team directory");
listFiles(source); // reject symlinks before any write
// Resolve the existing parent before creating anything: an alias/junction can
// make an apparently separate destination point back into user-owned source.
const absoluteDestination = path.resolve(destination);
const resolvedDestination = path.join(realpathSync(path.dirname(absoluteDestination)), path.basename(absoluteDestination));
const relative = path.relative(realpathSync(source), resolvedDestination);
if (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative)) throw new Error("Destination must be outside source");
mkdirSync(destination); // never overwrite user assets
for (const name of readdirSync(source)) {
  cpSync(path.join(source, name), path.join(destination, name), { recursive: true, errorOnExist: true, force: false });
}
console.log(`Copied editable Team to ${path.resolve(destination)}`);
