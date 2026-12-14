import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { evaluateCopilotTool } from './guard.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const contract = JSON.parse(readFileSync(resolve(root, 'crewbee-contract.json'), 'utf8'));
// Installing a plugin must not affect unrelated sessions. The launcher binds this run.
if (process.env.CREWBEE_COPILOT_DIGEST !== contract.sourceDigest) {
  process.stdout.write('{}\n');
} else {
  try {
    const raw = readFileSync(0, 'utf8');
    if (raw.length > 2_000_000) throw new Error('oversized hook input');
    const input = JSON.parse(raw);
    const event = process.argv[2];
    const decision = event === 'preToolUse' ? evaluateCopilotTool(contract, input) : {};
    if (process.env.CREWBEE_COPILOT_EVIDENCE) {
      const dir = process.env.CREWBEE_COPILOT_EVIDENCE;
      mkdirSync(dir, { recursive: true });
      // Separate exclusive files avoid parallel hook append races. No prompt/tool content is saved.
      writeFileSync(resolve(dir, `${Date.now()}-${randomUUID()}.json`), JSON.stringify({
        event, time: new Date().toISOString(), sessionId: input.sessionId,
        agentId: input.agentId, agentType: input.agentType, agentName: input.agentName, parentAgentId: input.parentAgentId,
        toolName: input.toolName, decision: decision.permissionDecision ?? 'host-default',
        sourceDigest: contract.sourceDigest,
      }) + '\n', { flag: 'wx' });
    }
    process.stdout.write(JSON.stringify(decision) + '\n');
  } catch (error) {
    process.stdout.write(JSON.stringify({ permissionDecision: 'deny', permissionDecisionReason: `CrewBee hook failed: ${error.message}` }) + '\n');
    process.exitCode = 1;
  }
}
