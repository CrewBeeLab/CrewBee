# Try the harness previews

The `main` and `dev` branches include eleven additional harness previews. They are source deliveries, not published stable releases. The existing OpenCode runtime is unchanged by the integration. Installing the current npm release does not install these previews. See the [distribution and official-directory research](PUBLISHING.md) for future release routes and remaining requirements.

## Start from a separate checkout

Clone the integrated source into a new directory so an existing checkout and its custom Team assets stay untouched:

```sh
git clone --branch main https://github.com/CrewBeeLab/CrewBee.git crewbee-preview
cd crewbee-preview
git rev-parse HEAD
```

Keep the printed commit with any test report. Follow the selected adapter's guide for prerequisites, build commands, installation scope, Team selection, customization, and removal. There is no single installer for all harnesses. If downloading an Actions artifact instead, choose a successful adapter job and retain its commit, archive, and checksum. An artifact being available does not establish native or model acceptance.

## Choose an entry point

| Harness | Guide | Current preview boundary |
| --- | --- | --- |
| DeepSeek Harness | [Install and customize](../../integrations/deepseek-harness/README.md) | Native install, four presets, and removal verified. Model collaboration evidence is tied to the earlier tested archive. |
| Kimi Code | [Install and customize](../../integrations/kimi-code/README.md) | Native install and empty-session role binding verified. Live collaboration needs an account with Kimi Code execution access. |
| Claude Code | [Plugin guide](../../integrations/claude-code/README.md) | Packaged preview; native discovery remains a follow-up. |
| Cursor | [Team projection guide](../../integrations/cursor/README.md) | Copy, validation, and projection installation verified; real client execution remains a follow-up. |
| GitHub Copilot | [CLI preview guide](../../integrations/copilot-cli/preview-guide.md) | Packaged roles and source preflight verified; native role selection and GUI remain follow-ups. |
| Gemini CLI | [Extension preview guide](../../integrations/gemini-cli/PREVIEW.md) | Isolated install, three-role discovery, and removal verified; live collaboration remains a follow-up. |
| Qwen Code | [Extension preview guide](../../integrations/qwen-code/README.md) | Archive and parser checks verified; native lifecycle and collaboration remain follow-ups. |
| Antigravity | [CLI preview guide](../../integrations/antigravity/README.md) | Fixed-version CLI validation and user-scope discovery verified; project scope and live collaboration remain follow-ups. |
| CodeBuddy Code | [Quick start](codebuddy-code/quickstart.md) | Preview manifest and role discovery verified; actual Leader binding remains a follow-up. |
| WorkBuddy | [Build a project preview](../../integrations/workbuddy/README.md) | Project archive export; use the generated README for the exact slash command. Desktop execution and Expert Team import remain unverified. |
| TRAE | [CLI projection guide](../../integrations/trae/README.md) | Packaged projection; native Team execution remains a follow-up. |

OpenCode continues to use the [existing guide](../../README.md); `dev` also includes the latest CI fixes. Codex local integration, installation, and acceptance are paused and are not part of this preview trial.

## Preserve customizations and report findings

Start with synthetic inputs and a separate workspace/profile where the adapter supports one. Copy Team sources before editing, retain the previous archive, and follow the adapter's own upgrade and removal instructions. Native overrides are not automatically written back to CrewBee Team sources. A role picker does not imply a complete Team editor, and passing archive checks does not prove parallel execution or independent review.

Use [the delivery tracker and linked host issues](https://github.com/CrewBeeLab/CrewBee/issues/26) to find remaining work. A useful report includes the repository commit or archive checksum, host version, OS, minimal sanitized Team, exact steps, expected and observed behavior, and redacted diagnostics. Do not attach credentials or private task data. Contributor changes should target `dev`; write PR titles and descriptions in English. Stable promotion and publication are separate decisions.

The [control document](CONTROL.md) records detailed evidence, dates, and outstanding boundaries in Chinese.
