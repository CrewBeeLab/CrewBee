# CrewBee Coding Team for Codex

Use native Codex roles to investigate, implement and review work in a trusted repository. The preview runs on desktop with Node 24. Named subagent tools must be available. CrewBee provides instructions, not an enforcement boundary. Child agents inherit the parent sandbox and approvals.

## Choose a project once

1. Install the plugin. For a local trial, verify the SHA-256 of the **local marketplace ZIP**, extract it and register its root using `codex plugin marketplace add "<absolute-marketplace-root>"`. Run `codex plugin add crewbee-codex@crewbee-local`. Installation alone does not change any project.
2. Open the intended trusted repository at its root. Choose the setup action or **crewbee-setup**. Try “Preview enabling the Coding Team for new chats in this repository. Show the exact project, files, and AGENTS.md addition. Do not write yet.”
3. Review the eight role names, the existing project rules and any conflicts. If you agree, approve that specific plan. The helper creates missing `.codex/agents/*.toml`, stores a local snapshot in `.codex/crewbee/` and appends one marked section to `AGENTS.md`. It does not change trust or global configuration. Check the resulting diff before sharing project files.
4. Start a **new chat** in that project. Ask “Review this change for regressions and report evidence, without editing.” The project instructions request native delegation on substantial tasks, including independent review. Inspect the actual child threads with `/subagents` or the app. Role selection, concurrency, peer messaging and review completion depend on the client, model and project policies. Simple tasks can stay local. Additional threads use more tokens.

For manual invocation only, request **roles only** in setup and choose **crewbee-coding-team** explicitly when needed. For example, ask the codebase explorer to trace a bug and the principal advisor to look for edge cases. Have the reviewer verify the evidence independently. Task names alone do not prove role selection.

## Reproducible setup without a model

Run the helper from the installed skill or from the verified plugin folder. Preview is read-only. Use separate absolute paths and replace the example arguments. Do not paste an approval digest from another project.

```text
node "<plugin>/skills/crewbee-setup/scripts/setup.mjs" --project "<repo>" --activate
node "<plugin>/skills/crewbee-setup/scripts/setup.mjs" --project "<repo>" --activate --apply --approve-plan <activation.plan>
node "<plugin>/skills/crewbee-setup/scripts/setup.mjs" --project "<repo>" --activate
```

Exit 3 proposes changes. Exit 2 reports conflicts. Exit 1 means an error or stale approval. Exit 0 after the final preview should show no pending changes. If a write fails, inspect partial files and preview again. Setup is not transactional. Stop other writers during setup. An override file, a smaller instruction budget, nested rules or managed policies can prevent activation. Check the effective instructions in a fresh chat.

For a trusted **custom CrewBee Team**, export your original YAML/Markdown using the separate CrewBee Codex adapter CLI. Add `--from-export "<absolute-export>"` to each activation command. Inspect the export before approving it. Its receipt checks consistency, not publisher identity. The project instructions use the exported Leader and roles. Do not invoke the bundled run skill on a custom Team. Keep the original source, since the exported snapshot is lossy.

## Changes and removal

A plugin update never silently replaces project files. Edited roles, changed snapshots or different instructions require manual review. Preserve your edits, compare against the original version and re-export in a separate directory. The plugin cannot enforce custom permission or communication policies.

Removing the plugin leaves project activation in place. To turn it off, review and remove only the section between `<!-- CrewBee project team -->` and `<!-- /CrewBee project team -->` in the selected repository's AGENTS.md. Start a fresh chat. Review remaining project files against the recorded hashes before deciding whether to remove them. For local marketplace uninstall use `codex plugin remove crewbee-codex@crewbee-local`, then `codex plugin marketplace remove crewbee-local` if unused.

The local ZIP includes a marketplace catalog. Only the separate skills ZIP is a directory submission candidate. Neither file implies approval or public availability.
