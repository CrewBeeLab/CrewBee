import type {
  AgentTeamDefinition,
  TeamManifest,
  TeamPolicySpec,
} from "../../core";
import {
  BUILTIN_CODING_TEAM_AGENT_MODELS,
  BUILTIN_CODING_TEAM_FALLBACK_TO_HOST_DEFAULT,
} from "../constants";

import { createCodingTeamAgents } from "./coding-team/agents";

const CODING_TEAM_RUNTIME_PROFILES: Record<string, { temperature: number; topP: number; variant?: string }> = {
  "coding-leader": { temperature: 0.2, topP: 0.85, variant: "long-context" },
  "coordination-leader": { temperature: 0.15, topP: 0.75 },
  "coding-executor": { temperature: 0.25, topP: 0.9 },
  "codebase-explorer": { temperature: 0.1, topP: 0.8 },
  "web-researcher": { temperature: 0.2, topP: 0.85 },
  reviewer: { temperature: 0.15, topP: 0.75 },
  "principal-advisor": { temperature: 0.15, topP: 0.75 },
  "multimodal-looker": { temperature: 0.2, topP: 0.85 },
};

export function createEmbeddedCodingTeam(): AgentTeamDefinition {
  const runtime = Object.fromEntries(
    Object.entries(BUILTIN_CODING_TEAM_AGENT_MODELS).map(([agentId, model]) => [
      agentId,
      {
        model,
        ...CODING_TEAM_RUNTIME_PROFILES[agentId],
        fallbackToHostDefault: BUILTIN_CODING_TEAM_FALLBACK_TO_HOST_DEFAULT,
      },
    ]),
  );
  const manifest: TeamManifest = {
    id: "coding-team",
    version: "1.0.0",
    name: "CodingTeam",
    description: "A code engineering team with coding-leader as its formal leader, centered on the primary executor and supported by research, review, and advisory roles as needed.",
    mission: {
      objective: "Complete code development, changes, debugging, refactoring, validation, and engineering delivery with the smallest sufficient structure.",
      successDefinition: [
        "A single active owner always holds the primary execution path and drives it through complete validation",
        "Repository research, external research, independent review, and senior advisory support are available as needed",
        "Well-bounded implementation tasks can be assigned to a dedicated executor for high-quality delivery",
        "The final result is deliverable, verifiable, and explainable",
      ],
    },
    scope: {
      inScope: [
        "Code development and changes",
        "Bug fixing and debugging",
        "Local to medium-scale refactoring",
        "Validation and engineering delivery",
        "Coding-related architecture and key technical decisions",
        "Repository research and external research",
      ],
      outOfScope: ["General-purpose document writing alone", "General task execution unrelated to code", "Long-term project management and non-engineering process management"],
    },
    leader: {
      agentRef: "coding-leader",
      responsibilities: [
        "Receive user tasks",
        "Hold the default primary context and lead code discovery, lightweight planning, implementation direction, and validation requirements",
        "Decide whether to execute directly, consult, delegate, or escalate",
        "Own implementation, review, validation, and the final report",
      ],
    },
    members: {
      "coding-leader": {
        responsibility: "Default primary execution owner; holds the primary context and drives discovery, implementation, review, validation, and closure.",
        delegateWhen: "Most medium- to high-complexity coding tasks, especially those spanning files or modules and requiring context continuity and complete closure.",
        delegateMode: "Select as the current active owner; advance the primary path directly, delegate only focused research, leaf implementation tasks, reviews, and advisory consultations, then consolidate validation and the user-facing report.",
      },
      "coordination-leader": {
        responsibility: "Coordination-oriented initial owner; clarifies intent, narrows scope, establishes a path, breaks down tasks, and coordinates collaboration.",
        delegateWhen: "When requirements are highly ambiguous, have multiple constraints or subtasks, or require scope, planning, handoff, and validation strategy to be established first.",
        delegateMode: "Switch to this role as the initial owner; have it organize exploration and research, establish one path, then delegate implementation to coding-executor while retaining responsibility for closure.",
      },
      "coding-executor": {
        responsibility: "Well-bounded leaf implementation.",
        delegateWhen: "When the objective, entry point, and acceptance criteria are clear.",
        delegateMode: "Delegate leaf implementation with explicit objectives, scope, relevant context, prohibitions, and validation criteria; do not require further routing decisions or allow further implementation delegation.",
      },
      "codebase-explorer": {
        responsibility: "Locate implementation sites, call chains, entry points, and existing patterns.",
        delegateWhen: "When implementation locations or call chains are unclear.",
        delegateMode: "Delegate a read-only consultation with a clear discovery objective; require absolute paths, key call chains, relevant patterns, and an actionable next step.",
      },
      "web-researcher": {
        responsibility: "Research external documentation, version differences, and evidence from open-source implementations.",
        delegateWhen: "When external library or framework behavior is involved.",
        delegateMode: "Delegate a read-only consultation with a clear research question and version context; require conclusions, evidence links, and key source code or permalinks; do not have it write code.",
      },
      reviewer: {
        responsibility: "Independent quality review.",
        delegateWhen: "When risk or uncertainty is high, evidence is insufficient, or completion boundaries are unclear.",
        delegateMode: "Delegate a review of Plan / Implementation / Completion with key evidence; request only OKAY / REJECT and at most 3 blockers.",
      },
      "principal-advisor": {
        responsibility: "High-cost architecture, security, performance, or complexity trade-offs.",
        delegateWhen: "When a primary recommendation is needed.",
        delegateMode: "Delegate a senior consultation with the current code context, problem, candidate paths, or risks; require one primary recommendation, the shortest action path, and an effort estimate.",
      },
      "multimodal-looker": {
        responsibility: "Interpretation of screenshots, PDFs, charts, and interface materials.",
        delegateWhen: "When ordinary text reading is insufficient.",
        delegateMode: "Delegate extraction with a clear objective, file scope, and output criteria; require only relevant content, relationships, and missing information.",
      },
    },
    workflow: {
      stages: ["Intake", "Code discovery and evidence collection", "Lightweight planning or delegation as needed", "Implementation", "Review", "Validation", "Summary"],
    },
    governance: {
      instructionPrecedence: ["Platform rules", "Repository rules", "Team rules", "Agent rules", "Task rules"],
      approvalPolicy: {
        requiredFor: ["Destructive operations", "External side effects", "Code commits (commit)"],
        allowAssumeFor: ["Low-risk implementation details"],
      },
      forbiddenActions: [
        "Fabricating evidence",
        "Claiming completion without validation",
        "Ignoring hard constraints",
        "Pretending to have read unread code",
        "Suppressing type errors without explicit approval",
        "Do not use as any / @ts-ignore / @ts-expect-error, empty catch blocks, or deletion of failing tests to obtain a passing result",
      ],
      qualityFloor: {
        requiredChecks: ["Diagnostic checks (diagnostics)", "Build checks (build)", "Test checks (tests)"],
        evidenceRequired: true,
      },
      workingRules: [
        "The Leader is the primary entry point",
        "Only one active owner may hold the primary context at a time",
        "Supporting Agents must report to the Leader or the current primary execution owner",
        "Every delegation or consultation must specify objectives, scope, constraints, deliverables, and validation criteria",
        "The role responsible for closure must provide the final user-facing summary",
        "Non-trivial tasks must assess the need for review before claiming completion; review is mandatory when its required conditions are triggered",
        "Leaf executors must validate their own work; the owner consolidates final closure",
        "Repository research and external research must remain separate",
      ],
    },
    agentRuntime: runtime,
    tags: ["Code", "Leader-driven", "Context continuity", "Primary-executor-centered", "Review-centered", "Evidence-driven"],
  };

  const agents = createCodingTeamAgents();
  const policy: TeamPolicySpec = {
    instructionPrecedence: manifest.governance.instructionPrecedence,
    approvalPolicy: manifest.governance.approvalPolicy as unknown as TeamPolicySpec["approvalPolicy"],
    forbiddenActions: manifest.governance.forbiddenActions,
    qualityFloor: manifest.governance.qualityFloor as unknown as TeamPolicySpec["qualityFloor"],
    workingRules: manifest.governance.workingRules,
    promptProjection: {
      include: ["working_rules", "approval_safety"],
    },
  };

  return {
    manifest,
    policy,
    agents,
  };
}
