# 公共集成请求（暂缓，待真机价值实验通过）

本切片独立可验证，不要求主 session 现在修改公共核心。当前优先级为有限验证，以下是最小后续入口，不是立即实施清单。

1. **显式宿主中立资产来源入口**：当前 `loadDefaultTeamLibrary({ globalConfigRoot, projectWorktree })` 支持指定根，但默认根仍偏 OpenCode；Cursor 当前直接显式加载一个 Team。若统一 CLI 管理 Team，需要明确传入来源及 precedence 并回传 resolved provenance。建议复用现有 loader，适用 `src/agent-teams/library.ts`、`filesystem.ts`，拟议 `loadTeamLibrary({sources: [{scope, configRoot}], projectWorktree}) -> {library, resolvedSources, issues}`；不修改现有默认行为，不另造 schema。
2. **CLI 分发/导出边界**：价值实验通过后由主 session 决定是否将 `projectCursorTeam(team, options)`、`loadCursorTeam(teamDir)` 接入根 bin/package exports；当前独立单文件 CLI 已可工作，不需要现在扩 root exports 或为预览承诺正式支持。
3. **能力诊断公共表达（可选）**：现有输出有 `code, message, agentId`，后续可统一到 `native / advisory / unsupported / unverified` 与 caller 必需条件；不把未实现 hook enforcement 记成宿主永久不支持。潜在位置 `src/adapters/index.ts`，应在多宿主真实需求明确后再设计。

无新依赖请求。无需复制通用 parser/normalizer。root npm/lockfile/tsconfig、公共 src/core/loader/normalize/render/runtime、bin 和已有 workflow 本 session 均未修改。
