# CrewBee — Agent Team Definition & Task Execution System

English | [简体中文](README.zh-CN.md)

[![npm version](https://img.shields.io/npm/v/crewbee?color=f59e0b&label=npm%20crewbee)](https://www.npmjs.com/package/crewbee)
[![OpenCode 1.x & 2.x](https://img.shields.io/badge/OpenCode-1.18.29%2B%20%7C%202.2.0%2B-10b981)](docs/developer/opencode-v2-port.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Website](https://img.shields.io/badge/website-crewbee.art-f59e0b)](https://www.crewbee.art)
[![Discussions](https://img.shields.io/badge/discussions-Show%20your%20Team-8b5cf6)](https://github.com/CrewBeeLab/CrewBee/discussions)
[![GitHub Stars](https://img.shields.io/github/stars/CrewBeeLab/CrewBee?style=social)](https://github.com/CrewBeeLab/CrewBee/stargazers)

[![CrewBee — Turn scattered agents into real teams.](./assets/web-home-en.png?v=2)](https://www.crewbee.art)

**CrewBee** is an open-source **Agent Team definition and task execution system**, starting with **OpenCode**. It turns scattered prompts, custom subagents, collaboration rules, project policies, review checklists, and completion criteria into **versioned, maintainable, reusable Agent Team assets**, and executes complex tasks across **parallel isolated contexts** with independent multi-angle review.

- **Define Teams, not prompt packs.** A Team is a versioned 4-file asset covering mission, Leader, member responsibilities, `delegate_when` rules, policy, review flow, and completion criteria—reusable across projects and partially overridable without forking.
- **Define how agents collaborate.** Who leads, who explores, who researches, who implements, who reviews independently, and when each role activates is encoded in the Team instead of improvised per session.
- **Execute with parallel isolated contexts and multi-angle constraints.** Exploration, external research, implementation, and independent review run in isolated contexts (foreground or background in parallel), keeping the Leader's context clean while constraining work from multiple dimensions.

CrewBee runs inside the host you already use: today it ships as an **OpenCode plugin** (`crewbee` on npm) for OpenCode 1.x and 2.x.

> **Exploring multi-agent coding workflows?** Give [CrewBee a ⭐ Star](https://github.com/CrewBeeLab/CrewBee) to bookmark it and follow new Team templates and host adapters.

---

## 30-Second Quick Start (OpenCode plugin)

CrewBee is installed as an OpenCode plugin. One command registers the `crewbee` plugin in your user-level OpenCode configuration (`plugin` on 1.x, `plugins` on 2.x) and runs doctor checks; target project repositories are not modified:

```bash
# Installs OpenCode if missing, registers the "crewbee" plugin, and runs doctor checks
npx crewbee@latest setup --with-opencode

# Or if OpenCode (1.18.29+ or 2.2.0+) is already installed:
npx crewbee@latest setup
```

Open any repository, select **`coding-leader`**, and run a real engineering task:

```bash
cd /path/to/your-project
opencode
```

```text
Use CrewBee Coding Team to fix this bug: explore the code and check upstream docs in parallel, then verify the fix with an independent reviewer.
```

Check installation health anytime with `npx crewbee@latest doctor`. Full guide: **[Installation Guide](docs/guide/installation.md)**.

![CrewBee running inside OpenCode desktop with Coding Team selected and review-backed completion visible](./assets/opencode-desktop.png?v=2)

---

## Why CrewBee? (Where It Sits in the AI Coding Stack)

Code generation is no longer the bottleneck in AI-assisted software engineering. Real delivery breaks down when **requirements scoping, codebase localization, implementation, independent review, and verification evidence** drift across copied prompts and ad-hoc conventions—or when a single Coder agent writes code and declares itself "done."

| Approach | Primary Unit | How It Scales Across Projects | Where CrewBee Differs |
| --- | --- | --- | --- |
| **Prompt Packs** | Static `.md` prompt snippets | Manual copy-paste; rules and completion standards quickly drift | Defines **mission, Leader, members, collaboration rules, tools/skills strategy, policy, review flow, and completion criteria** as one maintainable Team asset |
| **Flat Subagent Lists** | Unordered role configs | User must manually decide who to call and when | Defines a formal **Leader** (`coding-leader`) with explicit `delegate_when` boundaries and mandatory independent review closure |
| **Heavy Runtimes & Execution Enhancers** (e.g., `oh-my-openagent`) | Deeper host hooks, extra tools, autonomous loops | Optimizes raw execution power and automation inside a specific runtime | Operates at a different layer: defines Teams and intra-team collaboration rules, then executes tasks through the host's own runtime—simple tasks stay lightweight while complex work gets parallel contexts and structured review |
| **CrewBee** | **Agent Team: Definition + Execution** | Versioned, partially overridable (`reviewer.agent.md` only), portable across projects | Multi-context, multi-perspective execution with independent review; ships a battle-tested **Built-in Coding Team** today + an open model for domain-specific Teams (`Code Review`, `Bug Triage`, `ReleaseOps`, `Docs`) |

---

## Defining a Team (Reusable Agent Team Assets)

In CrewBee, the first-class engineering object is a flat, human-readable Team directory that defines both the members and how they collaborate — no deeply nested boilerplate required:

```text
teams/<team-name>/
├── team.manifest.yaml   # Team ID, mission, formal Leader, member responsibilities & delegate_when rules
├── team.policy.yaml     # Instruction precedence, working rules, approval boundaries & quality floor
├── <role>.agent.md      # Structured agent profile (responsibility, scope, guardrails, completion_gate)
└── TEAM.md              # Optional human-facing overview (manifests & profiles remain the source of truth)
```

Register built-in and custom Teams globally (`~/.config/opencode/crewbee.json`) or per project:

```json
{
  "teams": [
    { "id": "coding-team", "enabled": true, "priority": 0 },
    { "path": "@teams/release-ops-team", "enabled": true, "priority": 1 }
  ]
}
```

### Zero-Fork Partial Override (Customize Only One Role)

Want stricter security review in your Built-in Coding Team without forking all eight agents? Override **only the artifact you want to change**—upstream updates keep flowing into every other role and policy:

```text
~/.config/opencode/teams/coding-team/
├── team.manifest.yaml   # Team manifest covering members
└── reviewer.agent.md    # Your custom reviewer; the other 7 agents & policy inherit from CrewBee
```

Start building your own Team: **[Custom Agent Team Guide](docs/guide/custom-agent-team.en.md)** · **[Project-Level Team Config](docs/guide/project-team-config.en.md)**.

---

## Flagship Sample: The Built-in Coding Team

Complex coding tasks should not rely on a single Coder agent self-certifying completion. CrewBee ships an **owner-centered, multi-context, review-backed `coding-team`** out of the box:

```text
coding-leader (Main Context & Decision Owner)
  ├── codebase-explorer   (Isolated context: call chains, entry points, historical evidence)
  ├── web-researcher      (Isolated context: official docs, upstream issues, version diffs)
  ├── coding-executor     (Focused implementation, fixes, and local refactoring)
  ├── reviewer            (Independent risk, regression, and completion-criteria audit)
  ├── principal-advisor   (On-demand architecture, performance, and trade-off judgment)
  ├── multimodal-looker   (Screenshots, UI visuals, diagrams, and PDFs)
  └── task-orchestrator   (Multi-wave plans and unified QA coordination)
```

### Four Engineering Principles Behind `coding-team`

1. **One continuous context owner**: `coding-leader` holds user intent, repository constraints, research evidence, and final sign-off—preventing multi-agent telephone-game drift.
2. **Simple tasks stay lightweight**: CrewBee never forces multi-agent ceremony on a 5-line fix. Support agents activate only when complexity or risk warrants them.
3. **The highest-leverage independent role is `Reviewer`, not `Planner`**: Planning, coding, and testing form a tight loop; independent verification before declaring completion catches real omissions.
4. **Parallel isolated contexts**: `codebase-explorer` and `web-researcher` gather evidence in their own contexts, in parallel when useful, so the Leader's context stays clean and each question gets a dedicated perspective—deliberately trading extra tokens for higher project quality on complex work.

---

## Host Compatibility & Multi-Harness Source Previews

CrewBee's core product focus today is **OpenCode**. In addition, the `main` branch integrates **11 source-level harness adapter previews** for teams exploring cross-host Team projection:

| Tier | Supported Host(s) | Distribution & Verification Boundary |
| --- | --- | --- |
| **Official Stable** | **OpenCode** (`1.18.29+` 1.x & `2.2.0+` 2.x) | Published on [`npm` (`crewbee`)](https://www.npmjs.com/package/crewbee); full user-level `setup`, `doctor`, runtime delegation, and release gates verified. See [OpenCode V2 Notes](docs/developer/opencode-v2-port.md). |
| **Source Previews on `main`** *(not in stable npm package)* | **Claude Code** · **Cursor** · **Gemini CLI** · **GitHub Copilot CLI** · **Google Antigravity** · **Kimi Code** · **DeepSeek Harness** · **Qwen Code** · **Trae** · **CodeBuddy Code** · **WorkBuddy** | Source-checkout previews with host-specific install guides and varying native/GUI/model verification depth. Start from the **[Multi-Harness Preview Index](docs/harnesses/PREVIEW.md)**. |

---

## Documentation & Roadmap

### Guides & Technical References

- **User Guides**: [Guide Index](docs/guide/README.md) · [Installation](docs/guide/installation.md) · [Custom Agent Teams](docs/guide/custom-agent-team.en.md) · [Project-Level Team Configuration](docs/guide/project-team-config.en.md)
- **Developer & Runtime Internals**: [Developer Index](docs/developer/README.md) · [OpenCode Runtime Hooks, Model Fallback & CLI Scripts](docs/developer/opencode-runtime-and-scripts.md) · [Release & CI/CD](docs/developer/release.md)
- **Governance & Brand**: [Contributing](CONTRIBUTING.md) · [Governance](GOVERNANCE.md) · [Trademarks](TRADEMARKS.md)

### Next-Stage Roadmap (Explicitly Not Claimed as Mature Today)

- **Project Context**: Continuously maintained cross-session project memory (positioning, architecture decisions, active risks, handoff state) so agents stop onboarding from zero in long-running repositories.
- **Specialized Team Template Ecosystem**: Community-contributed Team assets (`CodeReview`, `BugTriage`, `ReleaseOps`, `Documentation`, `ResearchOps`).
- **Graduating Multi-Harness Adapters**: Promoting source previews into release-gated distributions as host extension surfaces stabilize.

---

## CrewBeeLab Ecosystem & Engineering Essays

- **[CrewBee Website (`crewbee.art`)](https://www.crewbee.art)** — Product overview and visual guide.
- **[CrewBeeLab/Waggle](https://github.com/CrewBeeLab/Waggle)** — Software-first governed AI Agent Harness & Control Plane (`RunPermissionBoundary`, `Tool Proxy`, product confirmations, and audit evidence).
- **[PerrinYong/jops-for-jenkins](https://github.com/PerrinYong/jops-for-jenkins)** — Agent-first Skill, Plugin, and zero-dependency Go CLI (`jops`) for Jenkins CI/CD engineering ([featured guest post on `jenkins.io/blog`](https://www.jenkins.io/blog/2026/12/23/why-ai-agents-still-need-jenkins/)).
- **[PilotDeckAgentLabs/PilotDeck](https://github.com/PilotDeckAgentLabs/PilotDeck)** — Lightweight self-hosted `ProjectOps × AgentOps` console (`Flask + Vue 3 + SQLite`) for cross-project agent supervision and token cost tracking.
- **[PerrinYong/awesome-cli-for-agents](https://github.com/PerrinYong/awesome-cli-for-agents)** - Curated directory of 87 agent-friendly CLI tools, headless micro-engines, and shell output compressors ([searchable web directory](https://perrinyong.github.io/awesome-cli-for-agents/)).
- **Engineering Case Study on `perrinyong.com`**: [How to Evaluate an Agent Harness: Debugging a Real OpenCode Context-Compaction Failure with Codex and OpenCode + CrewBee](https://perrinyong.com/en/notes/agent-harness-context-overflow-case-study/) ([中文版](https://perrinyong.com/notes/agent-harness-context-overflow-case-study/)).

## Support & Feedback

If CrewBee helps structure your AI coding workflow, please consider giving the repository a ⭐ **[Star on GitHub](https://github.com/CrewBeeLab/CrewBee)** and sharing your Team setup in [GitHub Discussions](https://github.com/CrewBeeLab/CrewBee/discussions).

## License

Code is licensed under the [MIT License](LICENSE). CrewBee and CrewBeeLab names, logos, and brand assets are governed by [TRADEMARKS.md](TRADEMARKS.md).
