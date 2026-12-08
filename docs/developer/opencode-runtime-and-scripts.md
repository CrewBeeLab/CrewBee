# OpenCode Runtime Projection & Repository Operations Scripts

This reference documents how CrewBee projects file-based and built-in Agent Team assets into the OpenCode runtime, along with all maintainer and contributor `npm` scripts.

## 1. OpenCode Plugin Entry & Initialization

Runtime projection, OpenCode configuration patches, session binding, and delegation tools are implementation supports that make CrewBee Team assets runnable inside OpenCode:

```text
package.json
  -> opencode-plugin.mjs
  -> dist/opencode-plugin.mjs
```

During plugin initialization, CrewBee:

1. Loads the configured Team Library (built-in + global + project-scoped Teams).
2. Validates Team manifests, policies, and member collaboration references.
3. Generates projected bootstrap agent entries and canonical agent IDs (e.g., `coding-leader`, `coding-executor`, `reviewer`).
4. Builds the alias index.
5. Initializes the session binding store and delegation state store.

## 2. Key OpenCode Hooks

- **`config`**: Injects CrewBee projected agents into the active OpenCode configuration.
- **`chat.message`**: Reads the selected agent and establishes a CrewBee session binding.
- **`tool` (delegation tools)**: Registers `task` (CrewBee delegated task execution), `delegate_status`, and `delegate_cancel`.
- **`tool.execute.before`**: Rewrites `subagent_type` of `task` from Team alias to the projected OpenCode config key.
- **`experimental.chat.system.transform`**: Injects minimal runtime state (`Team`, `Entry Agent`, `Active Owner`, `Mode`) into the system prompt.

## 3. Model Resolution & Availability Fallback

CrewBee's model policy is reliability-first:

- **`strict: true` user override**: Projected as-is; missing-model errors surface directly to respect explicit user intent.
- **`strict: false` user override**: Uses primary model when visible in OpenCode's provider/model registry; otherwise evaluates `fallback_models`.
- **Built-in recommendations**: Projected only when visible in the host registry; falls back cleanly to OpenCode's host default model when unavailable.
- **Delegation retry**: Non-strict model-not-found errors during delegated `task(...)` calls retry once without an explicit model override.

Example `~/.config/opencode/crewbee.json` model override:

```jsonc
{
  "teams": [
    {
      "id": "coding-team",
      "agents": {
        "reviewer": {
          "model": "anthropic/claude-opus-4-7",
          "strict": false,
          "fallback_models": ["openai/gpt-5.5"]
        }
      }
    }
  ]
}
```

## 4. Prompt Projection Rules (`*.agent.md`)

Recommended top-level sections inside `*.agent.md`: `persona_core`, `responsibility_core`, `core_principle`, `scope_control`, `ambiguity_policy`, `support_triggers`, `collaboration`, `task_triage`, `delegation_review`, `todo_discipline`, `completion_gate`, `failure_recovery`, `operations`, `output_contract`, `templates`, `guardrails`, `heuristics`, `anti_patterns`, `tool_skill_strategy`.

`prompt_projection` supports `include`, `exclude`, and `labels` with `snake_case` paths only (`projection_schema` and `camelCase` paths are rejected during validation).

## 5. Default Workspace Paths

- **Config root**: `~/.config/opencode` (falls back to `%APPDATA%/opencode` on Windows if an existing OpenCode config is present there)
- **Install root**: `~/.cache/opencode`
- **Canonical plugin entry**: `"crewbee"`

## 6. Repository `npm` Scripts Reference

```bash
npm run build                    # Clean and compile TypeScript + OpenCode plugin bundle
npm run typecheck                # Run TypeScript type checking
npm test                         # Build and run the full test suite
npm run setup                    # Productized user setup (with OpenCode check + doctor)
npm run doctor                   # Verify OpenCode config and CrewBee installation health
npm run update                   # Reinstall latest CrewBee from npm registry and run doctor
npm run uninstall                # Remove CrewBee from OpenCode config and user cache
npm run install:local:user       # Pack local tarball and install into user-level workspace
npm run install:registry:user    # Install published npm package into user-level workspace
npm run pack:local               # Pack local development tarball
npm run pack:release             # Pack versioned release tarball
npm run smoke:package            # Install and smoke-test the packed npm archive layout
npm run release:registry:dry-run # Validate registry release gates without publishing
npm run simulate:opencode        # Run local OpenCode runtime simulator
npm run simulate:compact         # Run session compaction scenario check
```
