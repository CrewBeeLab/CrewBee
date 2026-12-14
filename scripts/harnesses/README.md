# Harness build and release scripts

Each directory owns one harness's build, package verification, and release preparation. Run commands from the repository root after installing the locked dependencies. The linked release guides list the current commands, supported hosts, candidate outputs, and remaining publication requirements.

| Harness | Scripts | Release guide |
| --- | --- | --- |
| OpenCode | [opencode/](opencode/) | [Guide](../../docs/harnesses/opencode/release.md) |
| DeepSeek Harness | [deepseek-harness/](deepseek-harness/) | [Guide](../../docs/harnesses/deepseek-harness/release.md) |
| Gemini CLI | [gemini-cli/](gemini-cli/) | [Guide](../../docs/harnesses/gemini-cli/release.md) |
| Kimi Code | [kimi-code/](kimi-code/) | [Guide](../../docs/harnesses/kimi-code/release.md) |
| Claude Code | [claude-code/](claude-code/) | [Guide](../../docs/harnesses/claude-code/release.md) |
| Cursor | [cursor/](cursor/) | [Guide](../../docs/harnesses/cursor/release.md) |
| GitHub Copilot | [copilot-cli/](copilot-cli/) | [Guide](../../docs/harnesses/copilot-cli/release.md) |
| CodeBuddy Code | [codebuddy-code/](codebuddy-code/) | [Guide](../../docs/harnesses/codebuddy-code/release.md) |
| WorkBuddy | [workbuddy/](workbuddy/) | [Guide](../../docs/harnesses/workbuddy/release.md) |
| Antigravity | [antigravity/](antigravity/) | [Guide](../../docs/harnesses/antigravity/release.md) |
| Qwen Code | [qwen-code/](qwen-code/) | [Guide](../../docs/harnesses/qwen-code/release.md) |
| TRAE | [trae/](trae/) | [Guide](../../docs/harnesses/trae/release.md) |

Codex remains on its separate draft branch. Its local build, packaging, installation, and acceptance are paused; this index does not enable them.

## Maintenance contract

- Keep reusable build, archive inspection, metadata validation, and release planning here. Workflows provide runners, dependencies, permissions, and explicit script invocations rather than maintaining separate implementations.
- Build each harness into its own output directory. Verify archive paths, allowed files, license material, version, and integrity before uploading a candidate. Keep credentials, user profiles, private contacts, and local diagnostic paths out of distributable artifacts.
- A local package check establishes package integrity. It does not establish native execution, an approved publisher identity, or marketplace acceptance. Release plans must retain missing evidence and platform requirements as blockers.
- Release preparation must not publish by default. An authorized release consumes the reviewed archive bytes and rechecks their digest and source identity; it must not silently rebuild a different candidate.
- Independent harness tags must not match the root `v*` trigger used for the OpenCode npm package. Do not change the root package version or dist-tags to release another harness.

See the [publishing survey](../../docs/harnesses/PUBLISHING.md) for official channels and the [control document](../../docs/harnesses/CONTROL.md) for current PRs, CI evidence, and outstanding work.
