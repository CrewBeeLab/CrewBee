import { readFileSync } from "node:fs";
import path from "node:path";
import { evaluateHook } from "./guard";
try {
  const root = process.env.CLAUDE_PLUGIN_ROOT;
  if (!root) throw new Error("CLAUDE_PLUGIN_ROOT missing");
  const policy = JSON.parse(readFileSync(path.join(root, "crewbee-policy.json"), "utf8"));
  if (policy.schemaVersion !== 1 || !policy.roles) throw new Error("Invalid CrewBee policy");
  const input = JSON.parse(readFileSync(0, "utf8"));
  process.stdout.write(JSON.stringify(evaluateHook(policy, input)));
} catch {
  process.stderr.write("CrewBee policy/input unavailable; tool blocked. Check the plugin installation.\n");
  process.exitCode = 2;
}
