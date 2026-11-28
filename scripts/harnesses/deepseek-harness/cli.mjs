#!/usr/bin/env node
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { loadTeam, projectTeam, bundlePatch } from '../../../src/adapters/deepseek-harness/index.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const write = (dir, name, value) => writeFileSync(path.join(dir, name), value, { flag: 'wx' });
function fresh(directory) {
  if (existsSync(directory)) throw new Error(`Refusing existing destination: ${directory}`);
  mkdirSync(directory, { recursive: true });
}

/** Copy a complete editable Team using existing YAML/Markdown authoring conventions. */
export function initTeam(directory, template = path.join(here, 'template-team')) {
  fresh(directory);
  cpSync(template, directory, { recursive: true, force: false, errorOnExist: true });
  for (const filename of readdirSync(directory).filter(name => name.endsWith('.agent.md'))) {
    const file = path.join(directory, filename);
    const source = readFileSync(file, 'utf8');
    const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(source);
    if (!match) throw new Error(`Missing frontmatter: ${filename}`);
    const doc = YAML.parse(match[1]);
    doc.runtime_config = { requested_tools: ['read', 'glob', 'grep'], permission: [{ permission: '*', pattern: '*', action: 'allow' }] };
    if (doc.id === 'leader') doc.collaboration.default_consults.push({ agent_ref: 'reviewer', description: 'Independent evidence and completion review' });
    doc.scope_control = [...(doc.scope_control ?? []), 'This DeepSeek preview is read-only: no writes, shell, web access or test execution; report these limitations.'];
    writeFileSync(file, `---\n${YAML.stringify(doc)}---\n${match[2]}`);
    if (doc.id === 'researcher') {
      doc.id = 'reviewer'; doc.name = 'Independent Reviewer';
      doc.responsibility_core.description = 'Independently review the evidence and proposed result; report risks and missing checks, without writing or running commands.';
      doc.collaboration = { default_consults: [], default_handoffs: [] };
      write(directory, 'reviewer.agent.md', `---\n${YAML.stringify(doc)}---\n${match[2]}`);
    }
  }
  const manifestPath = path.join(directory, 'team.manifest.yaml');
  const manifest = YAML.parse(readFileSync(manifestPath, 'utf8'));
  manifest.id = 'research-preview-team'; manifest.name = 'Read-only Research and Review';
  manifest.description = 'Read-only local research, analysis and independent review for the DeepSeek Harness preview.';
  manifest.members.reviewer = { responsibility: 'Independent review of evidence and missing checks', delegate_when: 'Before the Owner claims completion', delegate_mode: 'independent fresh-context review' };
  delete manifest.agent_runtime;
  writeFileSync(manifestPath, YAML.stringify(manifest));
  return directory;
}

export function projectBundle(teamDir, destination, communication = 'owner', runtimeDirectory = here) {
  const plan = projectTeam(loadTeam(teamDir), communication);
  const manifest = JSON.parse(readFileSync(path.join(runtimeDirectory, 'package.json'), 'utf8'));
  if (!/^[a-z][a-z0-9-]*$/.test(plan.teamId)) throw new Error('Unsupported Team id for package naming');
  manifest.name = `crewbee-dsh-${plan.teamId}`;
  fresh(destination);
  for (const name of ['adapter.mjs', 'plugin.mjs', 'mount.mjs', 'cli.mjs', 'LICENSE', 'README.md', 'THIRD-PARTY-NOTICES.md']) {
    cpSync(path.join(runtimeDirectory, name), path.join(destination, name), { force: false, errorOnExist: true });
  }
  cpSync(path.join(runtimeDirectory, 'template-team'), path.join(destination, 'template-team'), { recursive: true, force: false });
  // Copy only Team source formats, never arbitrary workspace files.
  const sourceDir = path.join(destination, 'team-source'); mkdirSync(sourceDir);
  for (const name of readdirSync(teamDir).filter(name => /^(team\.(manifest|policy)\.yaml|TEAM\.md|README\.md|[a-z0-9_-]+\.agent\.md)$/.test(name))) {
    cpSync(path.join(teamDir, name), path.join(sourceDir, name), { force: false });
  }
  write(destination, 'package.json', JSON.stringify(manifest, null, 2) + '\n');
  write(destination, 'plan.json', JSON.stringify(plan, null, 2) + '\n');
  write(destination, 'cordis.patch.yml', YAML.stringify(bundlePatch(plan, manifest.name)));
  return plan;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [command, first, second, mode] = process.argv.slice(2);
    if (command === 'init' && first && !second) console.log(initTeam(path.resolve(first)));
    else if (command === 'project' && first && second) {
      const plan = projectBundle(path.resolve(first), path.resolve(second), mode ?? 'owner');
      console.log(JSON.stringify({ team: plan.teamId, digest: plan.digest, leaderPreset: plan.roles.find(role => role.id === plan.leader).preset }, null, 2));
    } else throw new Error('Usage: crewbee-dsh init <new-team-dir> | project <team-dir> <new-bundle-dir> [owner|direct]');
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
