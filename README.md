# CrewBee — Agent Team Definition & Task Execution System

English | [简体中文](README.zh-CN.md)

[![npm version](https://img.shields.io/npm/v/crewbee?color=f59e0b&label=npm%20crewbee)](https://www.npmjs.com/package/crewbee)
[![OpenCode 1.x & 2.x](https://img.shields.io/badge/OpenCode-1.18.29%2B%20%7C%202.2.0%2B-10b981)](docs/developer/opencode-v2-port.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Website](https://img.shields.io/badge/website-crewbee.art-f59e0b)](https://www.crewbee.art)
[![Discussions](https://img.shields.io/badge/discussions-Show%20your%20Team-8b5cf6)](https://github.com/CrewBeeLab/CrewBee/discussions)

[![CrewBee — Turn scattered agents into real teams.](./assets/web-home-en.png?v=2)](https://www.crewbee.art)

**CrewBee** is an open-source **Agent Team definition and task execution system**, starting with **OpenCode**. You define a Team once — its Leader, members, collaboration rules, review gates, and completion criteria — and CrewBee runs your tasks with it. Specialist agents work in **separate contexts, in parallel**, each pushing the task forward and constraining it from a different angle, while the Leader keeps the whole picture. The trade is deliberate: **spend more tokens, get higher project quality**.

- **Define Teams, not prompts.** A Team is a versioned 4-file asset: mission, Leader, member responsibilities, `delegate_when` rules, policy, review flow, and completion criteria. Reuse proven Teams across projects and override a single role without forking.
- **Define how agents collaborate.** Who leads, who explores, who researches, who implements, who reviews independently, and when each one is called is written into the Team instead of improvised per session.
- **Run tasks with many contexts and many perspectives.** Exploration, external research, implementation, and review run in isolated contexts (foreground, or in the background in parallel), so the work is checked from several dimensions instead of by one self-grading thread.

CrewBee runs inside the host you already use: today it ships as an **OpenCode plugin** (`crewbee` on npm) for OpenCode 1.x and 2.x.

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

## Why CrewBee? Trade Tokens for Quality

A single agent in a single context is cheap, but it explores, implements, and judges its own work from one viewpoint — so it closes early and misses what it never looked at. Adding more rules to one long prompt does not change that. CrewBee spends extra tokens on purpose: separate contexts for exploration, research, implementation, and review, each adding a constraint from a different dimension, with one Leader integrating the evidence and owning the result.

| Approach | Primary Unit | How It Scales Across Projects | Where CrewBee Differs |
| --- | --- | --- | --- |
| **Prompt Packs** | Static `.md` prompt snippets | Manual copy-paste; rules and completion standards quickly drift | Defines **mission, Leader, members, collaboration rules, tools/skills strategy, policy, review flow, and completion criteria** as one maintainable Team |
| **Flat Subagent Lists** | Unordered role configs | User must manually decide who to call and when | Defines a formal **Leader** (`coding-leader`) with explicit `delegate_when` boundaries and an independent review gate |
| **Heavy Runtimes & Execution Enhancers** (e.g., `oh-my-openagent`) | Deeper host hooks, extra tools, autonomous loops | Optimizes raw execution power and automation inside a specific runtime | Works at a different layer: defines Teams and how their agents collaborate, then runs tasks through the host's own agent runtime |
| **CrewBee** | **Agent Team: definition + execution** | Versioned, partially overridable (`reviewer.agent.md` only), reused across projects | Multi-context, multi-perspective execution with independent review; ships a **Built-in Coding Team** today and an open model for domain Teams (`Code Review`, `Bug Triage`, `ReleaseOps`, `Docs`) |

---

## How CrewBee Runs a Task

1. **The Leader takes the task** and judges size and risk. Small changes stay on a single-agent fast path.
2. **Complex work is split by the Team's rules.** The Leader delegates to support roles according to `delegate_when`; each runs in its own context, in the foreground or in the background in parallel (`task`, `delegate_status`, `delegate_cancel`).
3. **An independent reviewer checks the result** against the Team's completion criteria in a fresh context.
4. **The Leader integrates the evidence** from every context and closes the task.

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

1. **One continuous context owner**: `coding-leader` holds user intent, repository constraints, research evidence, and final sign-off — preventing multi-agent telephone-game drift.
2. **Parallel isolated contexts**: `codebase-explorer` and `web-researcher` gather evidence in their own contexts, in parallel when useful, so the Leader's context stays clean and each question gets a dedicated view.
3. **The highest-leverage independent role is `Reviewer`, not `Planner`**: Planning, coding, and testing form a tight loop; an independent check against completion criteria before declaring done catches real omissions.
4. **Spend tokens where they buy quality**: CrewBee never forces multi-agent ceremony on a 5-line fix. Support agents activate only when complexity or risk warrants them.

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
- **Engineering Case Study on `pystone.net`**: [How to Evaluate an Agent Harness: Debugging a Real OpenCode Context-Compaction Failure with Codex and OpenCode + CrewBee](https://www.pystone.net/en/notes/agent-harness-context-overflow-case-study/) ([中文版](https://www.pystone.net/notes/agent-harness-context-overflow-case-study/)).

## License

Code is licensed under the [MIT License](LICENSE). CrewBee and CrewBeeLab names, logos, and brand assets are governed by [TRADEMARKS.md](TRADEMARKS.md).
