// Prepare disposable source, projected workspace and empty host roots. Does not launch/login.
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { artifactRoot, buildAdapter } from './build.mjs';
import { writeProjection } from './package.mjs';

const built = await buildAdapter();
const { loadCopilotTeam, projectCopilotTeam } = await import(pathToFileURL(resolve(built, 'adapter.mjs')));
const runRoot = mkdtempSync(resolve(artifactRoot, 'native-ui-'));
const source = resolve(runRoot, 'source-v1');
cpSync('integrations/copilot-cli/teams/copilot-demo-team', source, { recursive: true, errorOnExist: true });
const projection = projectCopilotTeam(loadCopilotTeam(source), {
  target: 'vscode', communication: 'owner-relay', acceptAdvisoryBoundaries: true,
}, '0.1.0-preview.1');
const workspace = resolve(runRoot, 'crewbee-ui-probe');
writeProjection(workspace, {
  ...projection.files,
  'README.md': '# CrewBee isolated UI probe\n\nRead-only task: inspect calculator.mjs and calculator.test.mjs with separate Explorer and Analyst, then a distinct Reviewer. Do not change project code.\n',
  'calculator.mjs': 'export const add = (a, b) => a + b;\n',
  'calculator.test.mjs': "import assert from 'node:assert/strict';\nimport { add } from './calculator.mjs';\nassert.equal(add(2, 3), 5);\n",
});
const roots = Object.fromEntries(['user-data', 'extensions', 'shared-data', 'copilot-home', 'copilot-cache', 'evidence'].map(name => {
  const value = resolve(runRoot, name); mkdirSync(value); return [name, value];
}));
const evidence = { experiment: 'native-ui-loop-2026-11-28', runRoot, source, workspace, roots,
  sourceDigest: projection.contract.sourceDigest, plannedRoleValue: 'CB_UI_ROLE_20261128_7A',
  plannedTeamRule: 'CB_UI_TEAM_20261128_7A', execution: 'not started',
  launchArgsPreview: ['--user-data-dir', roots['user-data'], '--extensions-dir', roots.extensions,
    '--shared-data-dir', roots['shared-data'], '--new-window', workspace],
  isolationStatus: 'prepared only; GUI launch and authentication require separately arranged validation',
};
writeFileSync(resolve(runRoot, 'probe.json'), JSON.stringify(evidence, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(evidence, null, 2));
