// Read-only byte-level comparison. No parser, merge, installation, or config writes.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inventory } from './package.mjs';

export function auditUpgrade(baselineRoot, localRoot, incomingRoot) {
  const baseline = inventory(baselineRoot);
  const local = inventory(localRoot);
  const incoming = inventory(incomingRoot);
  const files = [...new Set([...Object.keys(baseline), ...Object.keys(local), ...Object.keys(incoming)])].sort();
  const entries = files.map(path => {
    const baseHash = Object.hasOwn(baseline, path) ? baseline[path] : null;
    const localHash = Object.hasOwn(local, path) ? local[path] : null;
    const incomingHash = Object.hasOwn(incoming, path) ? incoming[path] : null;
    const localChanged = localHash !== baseHash;
    const incomingChanged = incomingHash !== baseHash;
    const disposition = !localChanged && !incomingChanged ? 'unchanged'
      : localHash === incomingHash ? 'same-change'
        : !localChanged ? 'take-incoming'
          : !incomingChanged ? 'preserve-local' : 'conflict';
    return { path, baseHash, localHash, incomingHash, disposition };
  });
  return { formatVersion: 1, mode: 'read-only',
    conflicts: entries.filter(entry => entry.disposition === 'conflict').length,
    requiresReview: entries.some(entry => entry.localHash !== entry.baseHash), entries };
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const roots = process.argv.slice(2);
  if (roots.length !== 3) throw new Error('Usage: node upgrade-audit.mjs BASELINE LOCAL INCOMING');
  const report = auditUpgrade(...roots);
  console.log(JSON.stringify(report, null, 2));
  if (report.conflicts) process.exitCode = 2;
}
