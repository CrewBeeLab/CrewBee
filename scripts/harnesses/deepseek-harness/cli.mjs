#!/usr/bin/env node
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { loadTeam, projectTeam, bundlePatch } from '../../../src/adapters/deepseek-harness/index.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const write = (dir, name, value) => writeFileSync(path.join(dir, name), value, { flag: 'wx' });
function fresh(directory) {
  try {
    lstatSync(directory);
    throw new Error(`Refusing existing destination: ${directory}`);
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  mkdirSync(path.dirname(directory), { recursive: true });
  // Reserve the leaf exclusively; never merge with a concurrently created destination.
  mkdirSync(directory);
}

function regularFile(file) {
  if (!lstatSync(file).isFile()) throw new Error(`Expected regular file (no links): ${file}`);
  return readFileSync(file);
}

function teamFiles(directory) {
  if (!lstatSync(directory).isDirectory()) throw new Error(`Expected real Team directory (no links): ${directory}`);
  // Match the public loader's case-sensitive .agent.md suffix, without restricting its basename.
  return new Map(readdirSync(directory).filter(name => name.endsWith('.agent.md') ||
    ['team.manifest.yaml', 'team.policy.yaml', 'TEAM.md', 'README.md'].includes(name))
    .map(name => [name, regularFile(path.join(directory, name))]));
}

function writeTeam(directory, files) {
  if (!files.has('team.manifest.yaml')) throw new Error('Missing Team manifest');
  fresh(directory);
  for (const [name, value] of files) if (name !== 'team.manifest.yaml') write(directory, name, value);
  // A failed copy must not expose a complete-looking Team manifest.
  write(directory, 'team.manifest.yaml', files.get('team.manifest.yaml'));
}

export function copyTeamSource(source, destination) { writeTeam(destination, teamFiles(source)); }

/** Copy a complete editable Team using existing YAML/Markdown authoring conventions. */
export function initTeam(directory, template = path.join(here, 'template-team')) {
  const files = teamFiles(template);
  for (const filename of [...files.keys()].filter(name => name.endsWith('.agent.md'))) {
    const source = files.get(filename).toString('utf8');
    const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(source);
    if (!match) throw new Error(`Missing frontmatter: ${filename}`);
    const doc = YAML.parse(match[1]);
    doc.runtime_config = { requested_tools: ['read', 'glob', 'grep'], permission: [{ permission: '*', pattern: '*', action: 'allow' }] };
    if (doc.id === 'leader') doc.collaboration.default_consults.push({ agent_ref: 'reviewer', description: 'Independent evidence and completion review' });
    doc.scope_control = [...(doc.scope_control ?? []), 'This DeepSeek preview is read-only: no writes, shell, web access or test execution; report these limitations.'];
    // The shared template has structured examples plus a separate Markdown examples section.
    // Give the latter its own key so strict loading retains both sources.
    const body = doc.examples ? match[2].replace(/^## Examples[ \t]*(?=\r?$)/gm, '## Supplemental Examples') : match[2];
    files.set(filename, `---\n${YAML.stringify(doc)}---\n${body}`);
    if (doc.id === 'researcher') {
      doc.id = 'reviewer'; doc.name = 'Independent Reviewer';
      doc.responsibility_core.description = 'Independently review the evidence and proposed result; report risks and missing checks, without writing or running commands.';
      doc.collaboration = { default_consults: [], default_handoffs: [] };
      if (files.has('reviewer.agent.md')) throw new Error('Template already contains reviewer.agent.md');
      files.set('reviewer.agent.md', `---\n${YAML.stringify(doc)}---\n${body}`);
    }
  }
  if (!files.has('team.manifest.yaml')) throw new Error('Missing Team manifest');
  const manifest = YAML.parse(files.get('team.manifest.yaml').toString('utf8'));
  manifest.id = 'research-preview-team'; manifest.name = 'Read-only Research and Review';
  manifest.description = 'Read-only local research, analysis and independent review for the DeepSeek Harness preview.';
  manifest.members.reviewer = { responsibility: 'Independent review of evidence and missing checks', delegate_when: 'Before the Owner claims completion', delegate_mode: 'independent fresh-context review' };
  delete manifest.agent_runtime;
  files.set('team.manifest.yaml', YAML.stringify(manifest));
  writeTeam(directory, files);
  return directory;
}

export function projectBundle(teamDir, destination, communication = 'owner', runtimeDirectory = here) {
  const sourceFiles = teamFiles(teamDir);
  const plan = projectTeam(loadTeam(teamDir), communication);
  const manifest = JSON.parse(regularFile(path.join(runtimeDirectory, 'package.json')).toString('utf8'));
  if (!/^[a-z][a-z0-9-]*$/.test(plan.teamId)) throw new Error('Unsupported Team id for package naming');
  manifest.name = `crewbee-dsh-${plan.teamId}`;
  // A custom bundle's source and support links belong to its owner.
  delete manifest.repository;
  delete manifest.homepage;
  delete manifest.bugs;
  const runtimeFiles = new Map(['adapter.mjs', 'plugin.mjs', 'mount.mjs', 'cli.mjs', 'LICENSE', 'README.md', 'THIRD-PARTY-NOTICES.md']
    .map(name => [name, regularFile(path.join(runtimeDirectory, name))]));
  const templateFiles = teamFiles(path.join(runtimeDirectory, 'template-team'));
  if (!sourceFiles.has('team.manifest.yaml') || !templateFiles.has('team.manifest.yaml')) throw new Error('Missing Team manifest');
  fresh(destination);
  for (const [name, value] of runtimeFiles) write(destination, name, value);
  writeTeam(path.join(destination, 'template-team'), templateFiles);
  writeTeam(path.join(destination, 'team-source'), sourceFiles);
  write(destination, 'plan.json', JSON.stringify(plan, null, 2) + '\n');
  write(destination, 'cordis.patch.yml', YAML.stringify(bundlePatch(plan, manifest.name)));
  write(destination, 'package.json', JSON.stringify(manifest, null, 2) + '\n');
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
