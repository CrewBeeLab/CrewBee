import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, readdirSync, lstatSync, openSync, closeSync, linkSync, unlinkSync, existsSync } from 'node:fs';
import { resolve, dirname, relative, sep } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { artifactRoot, buildAdapter } from './build.mjs';

export function writeProjection(root, files) {
  root = resolve(root);
  const entries = Object.entries(files);
  const names = new Set();
  // Validate the complete map before reserving or writing an output directory.
  for (const [name, body] of entries) {
    const parts = name.split('/');
    if (name.includes('\\') || parts.some(part => !part || part === '.' || part === '..'
      || /[<>:"|?*\x00-\x1f]/.test(part) || /[. ]$/.test(part)
      || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part))) throw new Error(`Unsafe output: ${name}`);
    if (typeof body !== 'string' && !Buffer.isBuffer(body)) throw new Error(`Invalid output body: ${name}`);
    const key = name.toLowerCase();
    if (names.has(key)) throw new Error(`Colliding output: ${name}`);
    names.add(key);
  }
  for (const name of names) {
    const parts = name.split('/');
    for (let i = 1; i < parts.length; i++) if (names.has(parts.slice(0, i).join('/'))) throw new Error(`Conflicting output path: ${name}`);
  }
  // Reserve a new directory; never merge over a user's existing projection/configuration.
  mkdirSync(root);
  for (const [name, body] of entries) {
    const dest = resolve(root, name);
    if (!dest.startsWith(root + sep)) throw new Error('Output escapes package root.');
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, body, { flag: 'wx' });
  }
}
export function inventory(root) {
  const result = [];
  function visit(dir) {
    const directory = lstatSync(dir);
    if (directory.isSymbolicLink() || !directory.isDirectory()) throw new Error('Inventory root must be a real directory, not a symlink.');
    for (const name of readdirSync(dir).sort()) {
      const file = resolve(dir, name);
      const stat = lstatSync(file);
      if (stat.isSymbolicLink()) throw new Error('Symlinks are not allowed in release packages.');
      if (stat.isDirectory()) visit(file);
      else if (stat.isFile()) result.push([relative(root, file).split(sep).join('/'), createHash('sha256').update(readFileSync(file)).digest('hex')]);
      else throw new Error('Only regular files are allowed in release packages.');
    }
  }
  visit(root);
  return Object.fromEntries(result);
}

export function archiveProjection(root, archive) {
  if (existsSync(archive) || existsSync(archive + '.sha256')) throw new Error('Archive destination already exists.');
  // Failed tar output stays visibly incomplete. A final archive appears only after success.
  const partial = archive + '.incomplete';
  closeSync(openSync(partial, 'wx'));
  const tar = spawnSync('tar', ['-czf', partial, '-C', root, '.'], { encoding: 'utf8', windowsHide: true });
  if (tar.error || tar.status !== 0) throw new Error(tar.error?.message || tar.stderr);
  const sha256 = createHash('sha256').update(readFileSync(partial)).digest('hex');
  writeFileSync(archive + '.sha256', `${sha256}  ${archive.split(sep).at(-1)}\n`, { flag: 'wx' });
  linkSync(partial, archive); // Atomic no-clobber promotion on the same filesystem.
  unlinkSync(partial); // Only the scratch file exclusively created above.
  return sha256;
}
export async function packageTeam({ teamDir, binding, version }) {
  const buildDir = await buildAdapter();
  const { loadCopilotTeam, projectCopilotTeam } = await import(pathToFileURL(resolve(buildDir, 'adapter.mjs')).href);
  const team = loadCopilotTeam(resolve(teamDir));
  const projection = projectCopilotTeam(team, binding, version);
  const releaseDir = mkdtempSync(resolve(artifactRoot, 'release-'));
  const root = resolve(releaseDir, binding.target);
  const files = { ...projection.files, 'LICENSE': readFileSync('LICENSE', 'utf8') };
  if (binding.target === 'cli') {
    files['runtime/guard.mjs'] = readFileSync(resolve(buildDir, 'guard.mjs'), 'utf8');
    files['runtime/hook.mjs'] = readFileSync(new URL('./hook-entry.mjs', import.meta.url), 'utf8');
    files['launch.mjs'] = readFileSync(new URL('./launch.mjs', import.meta.url), 'utf8');
    const hooks = Object.fromEntries(['preToolUse', 'postToolUse', 'subagentStart', 'subagentStop'].map(event => [event, [{
      type: 'command', exec: 'node', args: ['${PLUGIN_ROOT}/runtime/hook.mjs', event], timeoutSec: 10,
    }]]));
    files['com.github.copilot/hooks/hooks.json'] = JSON.stringify({ version: 1, hooks }, null, 2) + '\n';
  }
  files['README.md'] = `# CrewBee ${team.manifest.name} / ${binding.target}\n\nGenerated from validated Team assets. Version ${version}.\nSource digest: ${projection.contract.sourceDigest}\n\nRead crewbee-contract.json limitations before use. This is a preview integration, not full-host certification.\n\n${binding.target === 'cli' ? 'From the intended project directory, use the path to this package’s launcher.\nCheck the candidate and local role-name conflicts: node PATH_TO_PACKAGE/launch.mjs --check\nPreview arguments: node PATH_TO_PACKAGE/launch.mjs "TASK" EVIDENCE_DIR\nStart Copilot after the same preflight: node PATH_TO_PACKAGE/launch.mjs --execute "TASK" EVIDENCE_DIR\nConfirm the selected role’s plugin source in Copilot before relying on it.\nPersistent install: copilot plugin install PATH\nReinstall local plugins after changes; plugin cache is not the source asset.\n' : 'Review .github/agents/*.agent.md before copying into a repository. This package performs no installation.\n'}\n`;
  writeProjection(root, files);
  writeFileSync(resolve(releaseDir, 'contents.sha256.json'), JSON.stringify(inventory(root), null, 2) + '\n', { flag: 'wx' });
  const archive = resolve(releaseDir, `crewbee-${binding.target}-${version}.tgz`);
  const sha256 = archiveProjection(root, archive);
  return { root, releaseDir, archive, sha256, sourceDigest: projection.contract.sourceDigest };
}
if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const [teamDir = 'integrations/copilot-cli/teams/copilot-demo-team', bindingFile = 'integrations/copilot-cli/cli.json', version = '0.1.0-preview.1'] = process.argv.slice(2);
  console.log(JSON.stringify(await packageTeam({ teamDir, binding: JSON.parse(readFileSync(bindingFile, 'utf8')), version }), null, 2));
}
