"use strict";
// Pure protocol decision; no shell, credentials, project writes or model calls.
function evaluate(input, boundary) {
  if (!input || input.hook_event_name !== "BeforeTool" || typeof input.tool_name !== "string") {
    return { decision: "deny", reason: "CrewBee: malformed BeforeTool event." };
  }
  if (input.tool_name === "invoke_agent") {
    const target = input.tool_input?.agent_name;
    if (typeof target !== "string" || !boundary.targets.includes(target)) {
      return { decision: "deny", reason: "CrewBee: delegation target is outside the Owner's declared Team edges." };
    }
    if (typeof input.tool_input?.prompt !== "string" || !input.tool_input.prompt.trim()) {
      return { decision: "deny", reason: "CrewBee: delegation requires a complete handoff prompt." };
    }
    return {};
  }
  // complete_task is injected by the native local subagent executor.
  if (input.tool_name === "complete_task" || boundary.tools.includes(input.tool_name)) return {};
  return { decision: "deny", reason: "CrewBee: tool is not in this Team's explicit tool set." };
}
module.exports = { evaluate };
if (require.main === module) {
  let buffer = "";
  let overflow = false;
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", chunk => {
    if (buffer.length + chunk.length > 1024 * 1024) overflow = true;
    else buffer += chunk;
  });
  process.stdin.on("end", () => {
    let result;
    try {
      if (overflow) throw new Error("Hook input exceeds limit");
      const config = require("../crewbee-boundary.json");
      if (!Array.isArray(config.tools) || !Array.isArray(config.targets)) throw new Error("Invalid boundary");
      result = evaluate(JSON.parse(buffer), config);
    } catch {
      result = { decision: "deny", reason: "CrewBee: boundary or hook input is invalid; repair/restart before continuing." };
    }
    process.stdout.write(JSON.stringify(result));
  });
}
