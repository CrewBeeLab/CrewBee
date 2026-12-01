import { readFileSync } from "node:fs";
import type { PluginContract } from "./index";
import { evaluateCodeBuddyHook } from "./guard";

try {
  const contract = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as PluginContract;
  if (contract.schemaVersion !== 1 || !Array.isArray(contract.delegationTargets) || !contract.agents ||
      !["owner", "direct-preview"].includes(contract.mode)) throw new Error("Invalid contract");
  const raw = readFileSync(0, "utf8");
  if (Buffer.byteLength(raw) > 1_048_576) throw new Error("Hook input exceeds 1 MiB");
  const event: unknown = JSON.parse(raw);
  if (!event || typeof event !== "object" || Array.isArray(event)) throw new Error("Invalid hook event");
  process.stdout.write(JSON.stringify(evaluateCodeBuddyHook(contract, event)) + "\n");
} catch {
  // A non-2 failure would be non-blocking in the host.
  process.stderr.write("CrewBee hook input/contract could not be validated.\n");
  process.exitCode = 2;
}
