# CrewBee Claude Code preview

This generated plugin contains native Agent definitions, a scoped PreToolUse guard and a projection receipt. Node.js 18+ is required for the guard. Claude Code CLI 2.1.319+ is the documentation target, not a certified compatibility range. No credentials are bundled.

Inspect `crewbee-projection.json`, `crewbee-policy.json`, agent frontmatter and `checksums.json`. Run `claude plugin validate <plugin-directory>` first. In the target project, start `claude --plugin-dir <plugin-directory> --agent <leader-from-receipt>`. This uses a session-local plugin and does not install or overwrite settings. Keep hooks enabled, avoid permission bypass, and do not enable experimental agent teams for this slice.

Ask the Owner to start two independent background investigations, relay their real results to the reviewer, and deliver only after reviewing the evidence. Use `/tasks` to inspect transcripts, intervene and cancel. A cancelled run does not undo file changes. The sample Team is read-only and cannot run tests.

Edit and version the original CrewBee Team, then generate a fresh plugin directory. Retain the previous directory for rollback and open a new session with that path. Do not edit a generated plugin or rely on a resumed conversation to adopt a new definition. Closing a `--plugin-dir` session removes its session-local activation; source and output directories remain.

Limits: native runtime behavior has not yet been verified by this package. Hook execution and plugin-scoped identity are prerequisites. Other mods or disabled hooks can defeat guards. Message routing from the Owner, direct-message recipient policy, workflow ordering, reviewer independence and semantic completion are not a security boundary. Internal-only profiles are still discoverable through the host. Unsupported tool names, assets and patterned permissions cause compilation errors instead of silent fallback.
