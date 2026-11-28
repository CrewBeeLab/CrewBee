// Bounded offline preparation experiment. Never claims native/UI/model execution.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse, stringify } from 'yaml';
import { artifactRoot, root, buildAdapter } from './build.mjs';
import { checkHost } from './host-check.mjs';

await mkdir(artifactRoot, { recursive: true });
const directory = await mkdtemp(path.join(artifactRoot, 'closure-2026-11-28-'));
const source = path.join(root, 'integrations/antigravity/example-teams/audit-team');
const original = Object.fromEntries(await Promise.all((await readdir(source)).map(async name => [name, await readFile(path.join(source, name), 'utf8')])));
const digest = files => Object.fromEntries(Object.entries(files).map(([name, text]) => [name, createHash('sha256').update(text).digest('hex')]));
async function save(name, files) {
  const destination = path.join(directory, name);
  for (const [file, body] of Object.entries(files)) {
    const target = path.join(destination, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, body, { flag: 'wx' });
  }
  return destination;
}
const roleText = 'Return evidence with paths and uncertainty.';
const ruleText = 'Leader owns closure; workers return evidence; reviewer is independent.';
const marker = { role1:'CB-AGY-ROLE-V1-20261128', rule1:'CB-AGY-RULE-V1-20261128', role2:'CB-AGY-ROLE-V2-20261128', rule2:'CB-AGY-RULE-V2-20261128' };
function customize(files, role, rule) {
  const next = {...files};
  assert.ok(next['audit-scout.agent.md'].includes(roleText));
  assert.ok(next['team.policy.yaml'].includes(ruleText));
  next['audit-scout.agent.md'] = next['audit-scout.agent.md'].replace(roleText, `${roleText} Report ${role}.`);
  next['team.policy.yaml'] = next['team.policy.yaml'].replace(ruleText, `${ruleText} Report ${rule}.`);
  return next;
}
const base = {...original, 'team.manifest.yaml': original['team.manifest.yaml'] + '\n# Preserve this user-owned comment verbatim.\nx_experiment_unknown:\n  punctuation: "保持原文: α & β"\n'};
const v1 = customize(base, marker.role1, marker.rule1);
const edited = customize(base, marker.role2, marker.rule2);
const upstream = {...original};
upstream['team.manifest.yaml'] = upstream['team.manifest.yaml'].replace('version: 0.1.0','version: 0.2.0');
upstream['audit-scout.agent.md'] = upstream['audit-scout.agent.md'].replace(roleText,'UPSTREAM-V2-ROLE-DEFAULT');
upstream['team.policy.yaml'] = upstream['team.policy.yaml'].replace(ruleText,'UPSTREAM-V2-RULE-DEFAULT');
const conflicts = ['audit-scout.agent.md','team.policy.yaml'].filter(file=>v1[file]!==original[file] && upstream[file]!==original[file] && v1[file]!==upstream[file]);
assert.equal(conflicts.length,2);
// Explicit scripted user-wins choice, NOT an implemented UI/upgrade merger.
const resolved = {...v1, 'team.manifest.yaml':v1['team.manifest.yaml'].replace('version: 0.1.0','version: 0.2.0')};
const paths = {};
for (const [name,files] of Object.entries({base,v1,edited,upstream,resolved,rollback:v1})) paths[name] = await save(`sources/${name}`,files);
const { modulePath } = await buildAdapter();
const adapter = await import(pathToFileURL(modulePath).href);
const projections = {};
for (const name of ['v1','edited','resolved','rollback']) {
  const bundle = adapter.projectAntigravityTeam(adapter.loadAntigravityTeam(paths[name]),{routing:'owner-mediated'});
  paths[`${name}Projection`] = await save(`crewbee-workspaces/${name}/.agents/plugins/${bundle.pluginName}`,bundle.files);
  projections[name] = bundle.files;
  const roleMarker = name==='edited'?marker.role2:marker.role1;
  const ruleMarker = name==='edited'?marker.rule2:marker.rule1;
  assert.ok(bundle.files['agents/audit-scout.md'].includes(roleMarker));
  for (const role of ['leader','scout','analyst','reviewer']) assert.ok(bundle.files[`agents/audit-${role}.md`].includes(ruleMarker));
}
assert.deepEqual(digest(projections.v1),digest(projections.rollback));
assert.equal(JSON.parse(projections.resolved['crewbee/team.json']).manifest.version,'0.2.0');
assert.ok(resolved['team.manifest.yaml'].endsWith(base['team.manifest.yaml'].slice(base['team.manifest.yaml'].indexOf('# Preserve'))));
// Native comparator uses shared rules, avoiding an artificial 4-copy policy baseline.
function nativeFiles(roleMarker,ruleMarker) {
  const result = {
    'plugin.json':JSON.stringify({name:'native-audit-control',version:'0.1.0',displayName:'Native audit control',description:'Read-only comparison fixture.'},null,2)+'\n',
    'rules/AGENTS.md':`# Audit rules\n\n${ruleText} Report ${ruleMarker}.\nRead only. Use evidence from inputs, no edits or commands. Leader delegates two independent inspections, then a separate reviewer verifies both.\n`,
  };
  for (const role of ['leader','scout','analyst','reviewer']) {
    const name=`agents/audit-${role}.md`;
    const fm=parse(projections.v1[name].split('---\n')[1]);
    result[name]=`---\n${stringify(fm)}---\n\n${role==='scout'?`${roleText} Report ${roleMarker}.`:fm.description}\nUse the shared Audit rules. Inspect only this comparison workspace. Report input file paths and findings to the leader; reviewer must independently inspect the source evidence.\n`;
  }
  return result;
}
const native1=nativeFiles(marker.role1,marker.rule1),native2=nativeFiles(marker.role2,marker.rule2);
paths.nativeV1=await save('native-workspaces/v1/.agents/plugins/native-audit-control',native1);
paths.nativeV2=await save('native-workspaces/edited/.agents/plugins/native-audit-control',native2);
const task = 'Read only: leader starts scout to check retry count and analyst to check schema version in parallel; each returns file evidence; a new reviewer independently checks both findings before leader closure. Do not modify files or run shell commands.';
for (const kind of ['crewbee','native']) for (const version of (kind==='crewbee'?['v1','edited','resolved','rollback']:['v1','edited'])) {
  await save(`${kind}-workspaces/${version}`,{'TASK.md':task+'\n','inputs/contract.md':'Expected schema version: 2. Allowed retry count: 0 through 3.\n','inputs/settings.json':'{"schemaVersion":1,"retryCount":8}\n'});
}
const changedFiles=(a,b)=>Object.keys(a).filter(key=>a[key]!==b[key]);
const sourceAfter=Object.fromEntries(await Promise.all((await readdir(source)).map(async name=>[name,await readFile(path.join(source,name),'utf8')])));
assert.deepEqual(digest(original),digest(sourceAfter));
const report = {
  date:'2026-11-28',kind:'offline preparation and maintenance comparison; no native model execution',
  client:{priorGuiObservation:'Antigravity App 2.36.0 (PE FileVersion read on 2026-11-28; not re-probed by this script)',cli:checkHost(paths.v1Projection)},
  priorManualUiObservationFrom20261128:{nativeWindowDiscovered:true,projectCreateControlObserved:true,customizationsControlObserved:true,
    inputErrors:['call get_window_state before using this window','coordinate input geometry is unavailable'],
    screenshotMismatch:'Target accessibility was Antigravity; screenshot displayed other applications. Stopped input without modifying app/project configuration.',
    actualPluginDiscovery:false,modelInvocations:0},
  markers:marker,sourceHashes:Object.fromEntries(Object.entries({base,v1,edited,upstream,resolved,rollback:v1}).map(([name,files])=>[name,digest(files)])),
  projectionHashes:Object.fromEntries(Object.entries(projections).map(([name,files])=>[name,digest(files)])),
  offlineChecks:{sourceUnchanged:true,uniqueRoleValuesProjected:true,uniqueTeamRulesProjected:true,unknownSourceTextPreserved:true,
    unknownManifestFieldInNormalizedProjection:Object.hasOwn(JSON.parse(projections.resolved['crewbee/team.json']).manifest,'x_experiment_unknown'),
    conflicts,conflictResolution:'Explicit experiment user-wins selection into NEW source directory; no installed updater or UI merger',rollbackBytesEqual:true},
  comparison:{crewbeeSourceEditFiles:changedFiles(v1,edited),nativeSourceEditFiles:changedFiles(native1,native2),
    crewbeeGeneratedAgentChanges:changedFiles(projections.v1,projections.edited).filter(n=>n.startsWith('agents/')),
    nativeSharedPolicy:true,crewbeeExtraStep:'Regenerate and inspect projection',nativeExtraStep:'No projection step',
    realUserStepTimingMeasured:false,taskExecutionCompared:false,
    conclusion:'Both require two authoring edits for one role and one shared rule. CrewBee adds projection/provenance, but this Antigravity-only experiment does not establish reduced maintenance effort.'},
  gates:{G1:'limited: installed GUI observed, CLI absent, plugin discovery unverified',G2:'unverified: no safe UI editing session',G3:'unverified: artifacts only',G4:'unverified: updated artifacts only',G5:'limited: isolated immutable snapshots/conflicts/rollback verified offline; native upgrade unverified',G6:'limited: actual file-edit comparison, no native run/user timing'},
  conclusion:'pending validation; stop feature expansion',paths:Object.fromEntries(Object.entries(paths).map(([key,value])=>[key,path.relative(directory,value).replaceAll('\\','/')]))
};
await writeFile(path.join(directory,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({directory,report:path.join(directory,'report.json'),gates:report.gates,comparison:report.comparison,offlineChecks:report.offlineChecks},null,2));
