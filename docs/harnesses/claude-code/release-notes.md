# Claude Code 0.1.0-preview.2

This CLI preview turns reusable CrewBee Team assets into a Claude Code plugin. The release candidate includes a native ZIP, a SHA-256 sidecar, and a four-role read-only Native Review Team with a scoped delegation Hook.

Verify the ZIP against its sidecar before opening a new session with `claude --plugin-dir <zip> --agent crewbee-native-review-team:native-review-leader`. The Hook requires Node.js 18 or later. See the [setup guide](https://github.com/CrewBeeLab/CrewBee/tree/main/integrations/claude-code) for selecting, customizing, and removing a Team. The preview scope is the Claude Code CLI and ordinary subagents. Remaining native and cross-surface validation is tracked in [#30](https://github.com/CrewBeeLab/CrewBee/issues/30).
