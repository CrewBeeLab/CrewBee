// Bounded, credential-free prerequisite experiment. Never installs or downloads.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, mkdtemp, readFile, writeFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const artifacts = path.join(root, 'integrations/codebuddy-code/.artifacts');
await mkdir(artifacts, { recursive: true });
const runRoot = await mkdtemp(path.join(artifacts, 'native-ui-'));
for (const name of ['config', 'workspace']) await mkdir(path.join(runRoot, name));
const run = (command, args) => {
  const result = spawnSync(command, args, { cwd: root, encoding: 'utf8', timeout: 15_000, windowsHide: true });
  return { exitCode: result.status, errorCode: result.error?.code ?? null, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
};
const discovery = run(process.platform === 'win32' ? 'where.exe' : 'which', ['codebuddy']);
const archiveRelative = 'integrations/codebuddy-code/.artifacts/host-probe-2075f343ca0349cc9881d50a6d3335e9/host.tgz';
const archive = path.join(root, archiveRelative);
// npm view @tencent-ai/codebuddy-code@2.187.0 version dist.integrity --json,
// rechecked from the official registry during the 2026-11-28 experiment.
const expectedIntegrity = 'sha512-8XqiLfewZ+Rsz93zNuhlxsx3afhpUflfAFGhv5ZVBKhOBofmTPoF0stWyyUbMy2EudV6pY/tZsqVRnmkAIOROA==';
let packageCheck;
try {
  const bytes = await readFile(archive);
  const actualIntegrity = `sha512-${createHash('sha512').update(bytes).digest('base64')}`;
  const listing = run('tar', ['-tzf', archive]);
  await writeFile(path.join(runRoot, 'tar.stderr.txt'), listing.stderr, { flag: 'wx' });
  packageCheck = {
    path: archiveRelative, bytes: (await stat(archive)).size,
    expectedIntegrity, actualIntegrity, integrityMatches: actualIntegrity === expectedIntegrity,
    tarExitCode: listing.exitCode, tarError: listing.stderr.trim(),
  };
} catch (error) {
  packageCheck = { path: archiveRelative, errorCode: error.code ?? 'UNKNOWN' };
}
const gates = Object.fromEntries(['G1', 'G2', 'G3', 'G4', 'G5', 'G6'].map(gate => [gate, {
  status: gate === 'G1' ? '受限' : '未验证',
  reason: 'Prerequisite-only probe: see discovery/packageCheck. No UI/model test was run.',
}]));
const report = {
  round: '原生用户闭环验证轮次 2026-11-28',
  referenceClient: '@tencent-ai/codebuddy-code@2.187.0', actualClientVersion: null,
  platform: process.platform, node: process.version,
  discovery: { command: process.platform === 'win32' ? 'where.exe codebuddy' : 'which codebuddy', ...discovery },
  packageCheck,
  isolation: { runRoot: path.relative(root, runRoot).replaceAll('\\', '/'), configCreated: true, workspaceCreated: true, hostLaunched: false },
  gates, conclusion: '待验证',
  modelCalls: 0, packageDownloads: 0, credentialsRead: false,
};
await writeFile(path.join(runRoot, 'report.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(report, null, 2));
