import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { stringify } from "yaml";
import { z } from "zod";
import type { AgentTeamDefinition } from "../../core";
import { loadTeamDefinitionFromDirectoryWithIssues } from "../../agent-teams/filesystem";
import { normalizeTeamAgentIds } from "../../agent-teams/canonical-agent-id";
import { validateTeamDefinition } from "../../agent-teams/validation";
import { createProjectedTeam } from "../../runtime/team-library-projection";
import { buildAgentPromptDocumentWithOverrides } from "../../normalize/build-agent-prompt-document";
import { buildTeamPromptDocument } from "../../normalize/build-team-prompt-document";
import { renderNormalizedPromptDocument } from "../../render/prompt-document-renderer";

export const KIMI_BASELINE = "2.8.1";
export const ADAPTER_VERSION = "0.1.0-preview.2";
const sampleMetadata = {
  license: "MIT",
  author: { name: "CrewBee" },
  homepage: "https://github.com/CrewBeeLab/CrewBee",
  interface: {
    displayName: "CrewBee Audit Team",
    shortDescription: "A four-role audit Team for Kimi Code CLI.",
    longDescription: "A CrewBee Team preview with a Leader, Explorer, Executor, and independent Reviewer.",
    developerName: "CrewBee",
    websiteURL: "https://www.crewbee.art",
  },
} as const;
const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const bindingSchema = z.object({
  schema_version: z.literal(1),
  permission_mode: z.literal("inherit-host"),
  model_mode: z.literal("inherit-host"),
  communication: z.literal("owner-relay"),
  require_enforced_team_boundary: z.boolean().default(false),
  read_only_agents: z.array(id).default([]),
}).strict();
export type KimiBinding = z.input<typeof bindingSchema>;
export interface Diagnostic { code: string; message: string }
export interface KimiBundle {
  files: Record<string, string>;
  leader: string;
  pluginId: string;
  diagnostics: Diagnostic[];
}

const TOOL_MAP: Record<string, string[]> = {
  read: ["Read"], glob: ["Glob"], grep: ["Grep"], write: ["Write"], edit: ["Edit"],
  bash: ["Bash"], webfetch: ["FetchURL"], websearch: ["WebSearch"],
  todowrite: ["TodoList"], task: ["Agent", "TaskList", "TaskOutput", "TaskStop", "WaitFor"],
};
const READ_ONLY = new Set(["Read", "Glob", "Grep", "ReadMediaFile"]);
const hash = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
function fail(code: string, message: string): never { throw new Error(`${code}: ${message}`); }
function toolNames(tool: string): string[] {
  return Object.hasOwn(TOOL_MAP, tool) ? TOOL_MAP[tool] : fail("unsupported_tool", `No reviewed Kimi mapping for '${tool}'.`);
}
function safePrompt(text: string): string {
  // Kimi interprets ${...} at prompt rebuild. Source assets are literal data, not host templates.
  if (/\$\{[^}]+\}/.test(text)) fail("host_template_in_source", "Remove Kimi template expressions from source assets; only adapter-owned templates may expand.");
  return text;
}

/** Explicit Team directory only: never reads or repairs OpenCode/Kimi user configuration. */
export function loadKimiTeam(teamDir: string): AgentTeamDefinition {
  const loaded = loadTeamDefinitionFromDirectoryWithIssues(teamDir, teamDir, { strictBody: true });
  if (loaded.issues.length) fail("team_load_issues", loaded.issues.map((i) => i.message).join("; "));
  if (!loaded.team.policy) fail("missing_policy", "A standalone Team needs team.policy.yaml.");
  return { ...loaded.team, policy: loaded.team.policy };
}

export function projectKimiTeam(source: AgentTeamDefinition, input: KimiBinding): KimiBundle {
  return projectTeam(source, input);
}

/** Package the repository-owned example. Custom Team exports make no license declaration. */
export function projectKimiReleaseSample(source: AgentTeamDefinition, input: KimiBinding, license: string): KimiBundle {
  if (source.manifest.id !== "audit-team" || !license.startsWith("MIT License\n")) {
    fail("invalid_sample_license", "The release sample requires the repository MIT license.");
  }
  return projectTeam(source, input, license);
}

function projectTeam(source: AgentTeamDefinition, input: KimiBinding, license?: string): KimiBundle {
  const binding = bindingSchema.parse(input);
  id.parse(source.manifest.id);
  if (binding.require_enforced_team_boundary) {
    fail("unverified_team_boundary", "Named explicit allowlists exist in source, but directory shadowing and native runtime enforcement have not passed host acceptance.");
  }
  const sourceIds = source.agents.map((a) => a.metadata.id);
  if (new Set(sourceIds).size !== sourceIds.length) fail("duplicate_agent", "Source Agent ids must be unique.");
  const normalized = normalizeTeamAgentIds({ team: source, usedCanonicalIds: new Set() });
  if (!normalized.team) fail("canonical_id", normalized.issues.map((i) => i.message).join("; "));
  const team = normalized.team;
  const issues = validateTeamDefinition(team).filter((i) => i.code !== "team_documentation_missing");
  if (issues.length) fail("invalid_team", issues.map((i) => i.message).join("; "));
  const projected = createProjectedTeam(team);
  const leader = team.manifest.leader.agentRef;
  const known = new Set(projected.agents.map((a) => a.canonicalAgentId));
  for (const agentId of binding.read_only_agents) {
    if (!known.has(agentId)) fail("unknown_read_only_agent", agentId);
    if (agentId === leader) fail("read_only_leader", "This slice requires a coordinating Leader with background task controls.");
  }
  if (Object.values(team.manifest.agentRuntime ?? {}).some((m) => m.strict) ||
      Object.values(team.modelConfigOverride?.agents ?? {}).some((m) => m.strict)) {
    fail("strict_model", "Kimi Agent frontmatter cannot enforce CrewBee per-agent model selection.");
  }
  const diagnostics: Diagnostic[] = [
    { code: "permission_inheritance", message: "Explicit inherit-host binding: allow/ask are not approval rules; Kimi parent permissions govern operations. Deny-all rules become tool exclusions." },
    { code: "delegation_boundary_unverified", message: "Explicit subagents are included. Higher-precedence Agent files can shadow plugin roles. Live dispatch and resume enforcement remain unverified." },
    { code: "owner_relay", message: "Members return self-contained results. Peer collaboration requests are routed by Owner; no peer mailbox or live message tool is claimed." },
    { code: "exposure_not_enforced", message: "Kimi can select any discovered Agent as main; internal-only is a usage convention." },
  ];
  if (team.manifest.agentRuntime || team.modelConfigOverride) diagnostics.push({ code: "host_model", message: "Explicit inherit-host binding replaces non-strict Team model preferences. Configure Kimi's model/pool separately." });
  const manifestFields = new Set(["id", "version", "name", "description", "mission", "scope", "leader", "members", "workflow", "governance", "agentRuntime", "tags", "promptProjection"]);
  const extensions = Object.keys(team.manifest).filter((key) => !manifestFields.has(key));
  if (extensions.length) diagnostics.push({ code: "unprojected_manifest_extensions", message: `Manifest extensions remain in source only, with no native behavior: ${extensions.join(", ")}.` });
  const teamContract = safePrompt(renderNormalizedPromptDocument(buildTeamPromptDocument(
    team.manifest, team.policy,
  )));
  const files: Record<string, string> = {};
  const agents = projected.agents.map((agent) => {
    const name = id.parse(agent.canonicalAgentId);
    if (["agent", "coder", "explore", "plan"].includes(name)) fail("reserved_agent_name", `${name} would collide with a Kimi built-in profile.`);
    const profile = agent.sourceAgent;
    const runtime = profile.runtimeConfig;
    for (const field of ["skills", "instructions", "mcpServers", "hooks", "memory"] as const) {
      if (runtime[field]?.length) fail("unresolved_runtime_attachment", `${name}: runtimeConfig.${field} needs an explicit host resolver; it cannot be silently dropped.`);
    }
    const targets = [...new Set([...profile.collaboration.defaultConsults, ...profile.collaboration.defaultHandoffs].map((b) => {
      if (typeof b !== "string" && (b.runtimeConfig || b.outputContract)) fail("binding_override", `${name}: per-delegation overrides are not representable in native Agent Markdown.`);
      return typeof b === "string" ? b : b.agentRef;
    }))];
    const tools = new Set(runtime.requestedTools.flatMap(toolNames));
    const denied = new Set<string>();
    for (const permission of runtime.permission) {
      if (permission.pattern !== "*") fail("permission_pattern", `${name}: scoped '${permission.permission}' rules cannot be represented in Agent frontmatter.`);
      const mapped = permission.permission === "*" ? [...tools] : toolNames(permission.permission);
      if (permission.action === "deny") mapped.forEach((t) => denied.add(t));
    }
    if (name === leader && (!tools.has("Agent") || denied.has("Agent") || denied.has("TaskStop") || denied.has("TaskList") || denied.has("TaskOutput"))) {
      fail("leader_delegation", "Leader must request task and allow its background task controls.");
    }
    if (name !== leader) {
      // Owner relay is explicit binding policy, not an inferred global architecture.
      for (const t of ["Agent", "AgentSwarm", "TaskStop", "TaskList", "TaskOutput", "WaitFor"]) {
        tools.delete(t); denied.add(t);
      }
    }
    if (binding.read_only_agents.includes(name)) {
      for (const t of tools) if (!READ_ONLY.has(t)) fail("read_only_violation", `${name} requests ${t}; change source tools before marking it read-only.`);
      ["Write", "Edit", "Bash", "Agent", "AgentSwarm", "Skill"].forEach((t) => denied.add(t));
    }
    const description = profile.responsibilityCore.description.trim();
    if (!description) fail("description_missing", name);
    const header = {
      name, description, whenToUse: profile.responsibilityCore.useWhen.join(" "), override: false,
      tools: [...tools].filter((t) => !denied.has(t)), disallowedTools: [...denied],
      subagents: name === leader ? targets.filter((t) => t !== leader) : [],
    };
    if (name === leader && !header.subagents.length) fail("leader_targets", "Leader must declare at least one delegation target.");
    const agentContract = safePrompt(renderNormalizedPromptDocument(buildAgentPromptDocumentWithOverrides(profile, {
      collaborationValue: { requested_targets: targets, transport: "owner-relay", delegation_targets: header.subagents },
    })));
    const context = name === leader ? "${base_prompt}" : "Workspace: ${cwd}\n${agents_md}\n${windows_notes}";
    const mission = safePrompt(stringify({ mission: team.manifest.mission, scope: team.manifest.scope, leader: team.manifest.leader, governance: team.manifest.governance, workflow: team.manifest.workflow, members: team.manifest.members }));
    files[`agents/${name}.md`] = `---\n${stringify(header)}---\n\n${context}\n\n# CrewBee ${team.manifest.id}\n\n## Mission and work structure\n\n${mission}\n\n## Team Contract\n\n${teamContract}\n\n## Agent Contract\n\n${agentContract}\n\n## Native collaboration\n\n${name === leader ? leaderInstructions(header.subagents) : memberInstructions(leader)}\n`;
    return { id: name, sourceId: profile.metadata.sourceId, role: agent.roleKind, tools: header.tools, subagents: header.subagents };
  });
  const pluginId = `crewbee-${team.manifest.id}`;
  files["kimi.plugin.json"] = json({
    name: pluginId, version: ADAPTER_VERSION, description: `CrewBee ${team.manifest.name}; native Agent preview`,
    agents: "./agents/", commands: "./commands/", ...(license === undefined ? {} : sampleMetadata),
  });
  if (license !== undefined) files.LICENSE = license;
  files["commands/start.md"] = `---\ndescription: Explain how to start this CrewBee Team\n---\nThis command does not change the current session's bound agent. Tell the user to start a NEW terminal session with kimi --agent ${leader}. Once selected, the task is: $ARGUMENTS\n`;
  files["README.md"] = [
    `# ${team.manifest.name} — Kimi Code preview`,
    "",
    `This plugin targets Kimi Code CLI ${KIMI_BASELINE}. Native installation and role binding were verified with the CrewBee example on Windows. Model-driven collaboration is pending.`,
    "",
    "1. If you received a ZIP, extract it into a new directory. Use the directory containing `kimi.plugin.json`.",
    "2. In Kimi Code, run `/plugins install <absolute-extracted-directory>`.",
    `3. From the intended workspace, start a new terminal session with \`kimi --agent ${leader}\`. This binds the Team Leader.`,
    `4. To uninstall, run \`/plugins remove ${pluginId}\`, confirm removal, and open a new session. Kimi leaves the managed files and original source on disk.`,
    "",
    "Project, extra and user Agents with the same name take priority over plugin Agents. Use a workspace without these collisions to select this Team. `/new` starts with the default Agent. To resume an already bound session, use `kimi --session <id>`.",
    "",
    "Edit the original CrewBee Team, then export into a new directory. Before reinstalling, keep an independent prior export and use CrewBee's `preflight-reinstall` command to compare it with Kimi's installed copy. Kimi replaces that copy on reinstall. If the preflight reports drift, preserve the copy and reconcile edits into the source Team first.",
    "",
    "The projection records canonical role IDs and capability diagnostics in `crewbee.projection.json`. The Leader coordinates and relays handoffs. Kimi settings govern approvals. Read-only profiles constrain tools and can still read files outside the workspace.",
    "",
    "See the [user guide](https://github.com/CrewBeeLab/CrewBee/blob/main/integrations/kimi-code/README.md) and [report an issue](https://github.com/CrewBeeLab/CrewBee/issues/new). Include the host version, role IDs and a redacted error or description.",
    "",
  ].join("\n");
  // Sanitized semantic provenance: no private/local paths and no copied source documents.
  files["crewbee.projection.json"] = json({
    schemaVersion: 1, adapterVersion: ADAPTER_VERSION, hostBaseline: KIMI_BASELINE,
    verification: "local-contract-only", teamId: team.manifest.id, teamVersion: team.manifest.version,
    sourceDefinitionSha256: hash(JSON.stringify({ ...source, documentation: undefined })),
    binding, leader, agents, diagnostics,
    fileSha256: Object.fromEntries(Object.entries(files).map(([p, content]) => [p, hash(content)])),
  });
  return { files, leader, pluginId, diagnostics };
}

function leaderInstructions(targets: string[]): string {
  return `Use only these Team targets: ${targets.join(", ")}. For independent work call Agent with subagent_type, prompt, description and run_in_background=true at least twice before waiting. Never assume the child sees your history. Each prompt must give task_id, objective, input evidence, permitted paths, acceptance checks and expected handoff. Record returned agent_id separately from task_id. Use TaskList/TaskOutput to observe and WaitFor to wait. TaskStop cancels work; stopped/failed/timed-out output is incomplete, never approval. Resume ONLY your own idle child with Agent(resume=agent_id, prompt=...), without subagent_type or model; do not resume a running agent. Relay a member's request to the intended Team member using its returned evidence. After executor results, dispatch an independent read-only Reviewer with the actual diff and check evidence. Only close after reviewer findings are resolved and checks are recorded. Preserve partial evidence on failure. Human intervention through the main conversation takes precedence. Never claim a Team boundary is a sandbox or claim parallel success without native task evidence.`;
}
function memberInstructions(leader: string): string {
  return `You are a leaf member called by ${leader}. Your caller sees only your final message. Return a complete, self-contained handoff: task_id, status (completed/blocked/failed), findings, changed paths, commands and actual outcomes, limitations, and requests addressed to a Team member. Route questions and peer handoffs through Owner. Do not spawn agents or speak as the final user-facing Owner. Do not claim verification you did not run.`;
}

/** Create-only export. Existing directories/files, including symlinks, are never overwritten. */
export function writeKimiBundle(bundle: KimiBundle, outputDir: string): void {
  for (const p of Object.keys(bundle.files)) {
    if (!p || p.includes("\\") || path.posix.isAbsolute(p) || p.split("/").some((part) => !part || part === "." || part === ".." || part.includes(":"))) fail("unsafe_output_path", p);
  }
  mkdirSync(outputDir); // deliberately no recursive/force; EEXIST is a conflict
  for (const [relative, content] of Object.entries(bundle.files)) {
    const file = path.join(outputDir, relative);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content, { encoding: "utf8", flag: "wx" });
  }
}

export function verifyKimiBundle(directory: string): void {
  inspectKimiBundle(directory);
}

function inspectKimiBundle(directory: string): { teamId: string; fileSha256: Record<string, string> } {
  if (lstatSync(directory).isSymbolicLink()) fail("symlink_in_bundle", directory);
  const provenance = "crewbee.projection.json";
  const provenancePath = path.join(directory, provenance);
  const provenanceStat = lstatSync(provenancePath);
  if (provenanceStat.isSymbolicLink()) fail("symlink_in_bundle", provenance);
  if (!provenanceStat.isFile()) fail("not_a_bundle_file", provenance);
  const provenanceBytes = readFileSync(provenancePath);
  const manifest = z.object({
    schemaVersion: z.literal(1), teamId: id, adapterVersion: z.string().min(1), leader: id,
    agents: z.array(z.object({ id })).min(1),
    fileSha256: z.record(z.string(), z.string().regex(/^[a-f0-9]{64}$/)),
  }).parse(JSON.parse(provenanceBytes.toString("utf8")));
  const agentIds = manifest.agents.map((agent) => agent.id);
  if (new Set(agentIds).size !== agentIds.length || !agentIds.includes(manifest.leader)) fail("invalid_bundle_identity", "Agent ids must be unique and include the Leader.");
  const allowed = new Set(["kimi.plugin.json", "README.md", "commands/start.md", ...agentIds.map((name) => `agents/${name}.md`)]);
  const licensed = Object.hasOwn(manifest.fileSha256, "LICENSE");
  if (licensed) allowed.add("LICENSE");
  if (Object.keys(manifest.fileSha256).length !== allowed.size || Object.keys(manifest.fileSha256).some((name) => !allowed.has(name))) fail("invalid_bundle_inventory", "Only declared Agent profiles and adapter-owned entry files may be packaged.");
  const expected = new Set([provenance, ...Object.keys(manifest.fileSha256)]);
  function walk(root: string, prefix = ""): void {
    for (const entry of readdirSync(root)) {
      const relative = prefix + entry;
      const file = path.join(root, entry);
      const stat = lstatSync(file);
      if (stat.isSymbolicLink()) fail("symlink_in_bundle", relative);
      if (stat.isDirectory()) walk(file, relative + "/");
      else {
        if (!expected.delete(relative)) fail("unexpected_file", relative);
        if (!stat.isFile()) fail("not_a_bundle_file", relative);
        if (relative !== provenance && hash(readFileSync(file)) !== manifest.fileSha256[relative]) fail("modified_generated_file", relative);
      }
    }
  }
  walk(directory);
  if (expected.size) fail("missing_bundle_file", [...expected].join(", "));
  const native = z.object({
    name: z.literal(`crewbee-${manifest.teamId}`), version: z.literal(manifest.adapterVersion),
    description: z.string().min(1), agents: z.literal("./agents/"), commands: z.literal("./commands/"),
  });
  const schema = licensed ? native.extend({
    license: z.literal("MIT"),
    author: z.object({ name: z.string().min(1) }).strict(),
    homepage: z.url(),
    interface: z.object({
      displayName: z.string().min(1), shortDescription: z.string().min(1), longDescription: z.string().min(1),
      developerName: z.string().min(1), websiteURL: z.url(),
    }).strict(),
  }) : native;
  schema.strict().parse(JSON.parse(readFileSync(path.join(directory, "kimi.plugin.json"), "utf8")));
  return { teamId: manifest.teamId, fileSha256: { ...manifest.fileSha256, [provenance]: hash(provenanceBytes) } };
}

/** Read-only comparison with a separately kept, known-good prior export. */
export function preflightKimiReinstall(installedDir: string, priorDir: string, candidateDir: string): {
  pluginId: string;
  candidateChangedFiles: string[];
} {
  const installedPath = realpathSync(installedDir);
  if ([priorDir, candidateDir].some((dir) => realpathSync(dir) === installedPath)) {
    fail("reinstall_directory_alias", "Use an independently kept prior export and candidate; neither may point at the installed copy.");
  }
  const prior = inspectKimiBundle(priorDir);
  const candidate = inspectKimiBundle(candidateDir);
  if (prior.teamId !== candidate.teamId) fail("reinstall_team_mismatch", "The candidate must have the same Team id as the prior export.");

  let installed: ReturnType<typeof inspectKimiBundle>;
  try {
    installed = inspectKimiBundle(installedDir);
  } catch (error) {
    fail("installed_bundle_drift", `Preserve the installed copy before reinstalling. ${error instanceof Error ? error.message : String(error)}`);
  }
  if (installed.teamId !== prior.teamId) fail("reinstall_team_mismatch", "The installed copy must have the same Team id as the prior export.");

  const differentFiles = (other: typeof prior) => [...new Set([...Object.keys(prior.fileSha256), ...Object.keys(other.fileSha256)])]
    .filter((file) => prior.fileSha256[file] !== other.fileSha256[file]).sort();
  const drift = differentFiles(installed);
  if (drift.length) fail("installed_bundle_drift", `Preserve the installed copy before reinstalling. Changed since prior export: ${drift.join(", ")}.`);
  return { pluginId: `crewbee-${prior.teamId}`, candidateChangedFiles: differentFiles(candidate) };
}
