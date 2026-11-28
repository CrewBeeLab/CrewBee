import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { resolve, dirname, relative, sep } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { artifactRoot, buildAdapter } from './build.mjs';

export function writeProjection(root, files) {
  // Reserve a new directory; never merge over a user's existing projection/configuration.
  mkdirSync(root);
  for (const [name, body] of Object.entries(files)) {
    if (name.includes('\\') || name.split('/').some(part => part === '..' || part === '') || name.startsWith('/')) throw new Error(`Unsafe output: ${name}`);
    const dest = resolve(root, name);
    if (!dest.startsWith(root + sep)) throw new Error('Output escapes package root.');
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, body, { flag: 'wx' });
  }
}
export function inventory(root) {
  const result = {};
  function visit(dir) {
    for (const name of readdirSync(dir).sort()) {
      const file = resolve(dir, name);
      const stat = lstatSync(file);
      if (stat.isSymbolicLink()) throw new Error('Symlinks are not allowed in release packages.');
      if (stat.isDirectory()) visit(file);
      else result[relative(root, file).split(sep).join('/')] = createHash('sha256').update(readFileSync(file)).digest('hex');
    }
  }
  visit(root);
  return result;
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
  files['README.md'] = `# CrewBee ${team.manifest.name} / ${binding.target}\n\nGenerated from validated Team assets. Version ${version}.\nSource digest: ${projection.contract.sourceDigest}\n\nRead crewbee-contract.json limitations before use. This is a preview integration, not full-host certification.\n\n${binding.target === 'cli' ? 'Preview: node launch.mjs "TASK" EVIDENCE_DIR\nRun explicitly: node launch.mjs --execute "TASK" EVIDENCE_DIR\nPersistent install: copilot plugin install PATH\nReinstall local plugins after changes; plugin cache is not the source asset.\n' : 'Review .github/agents/*.agent.md before copying into a repository. This package performs no installation.\n'}\n`;
  writeProjection(root, files);
  writeFileSync(resolve(releaseDir, 'contents.sha256.json'), JSON.stringify(inventory(root), null, 2) + '\n', { flag: 'wx' });
  const archive = resolve(releaseDir, `crewbee-${binding.target}-${version}.tgz`);
  const tar = spawnSync('tar', ['-czf', archive, '-C', root, '.'], { encoding: 'utf8' });
  if (tar.error || tar.status !== 0) throw new Error(tar.error?.message || tar.stderr);
  const sha256 = createHash('sha256').update(readFileSync(archive)).digest('hex');
  writeFileSync(archive + '.sha256', `${sha256}  ${archive.split(sep).at(-1)}\n`, { flag: 'wx' });
  return { root, releaseDir, archive, sha256, sourceDigest: projection.contract.sourceDigest };
}
if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const [teamDir = 'integrations/copilot-cli/teams/copilot-demo-team', bindingFile = 'integrations/copilot-cli/cli.json', version = '0.1.0-preview.1'] = process.argv.slice(2);
  console.log(JSON.stringify(await packageTeam({ teamDir, binding: JSON.parse(readFileSync(bindingFile, 'utf8')), version }), null, 2));
}
