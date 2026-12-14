# 待主 session 评估的最小集成请求

优先级：在真实 CLI 价值实验通过前，不要求合入公共接口。当前切片无需修改公共文件即可验证。

1. **宿主无关显式来源与溯源**。候选 owning files：`src/agent-teams/library.ts`、`filesystem.ts`、`src/core/index.ts`。现有显式单目录 loader 已可用，当前复用；多源配置默认路径仍依赖 OpenCode。建议未来增加 `loadTeamLibrary({ sources: TeamSourceDescriptor[], workspaceRoot })` 或对现有 `loadDefaultTeamLibrary` 提供显式来源开关和 winning-source receipt，保留 OpenCode 旧默认值兼容。不要复制 loader。
2. **Host binding 与资产解析**。候选 owning files：`src/core/index.ts`、`src/agent-teams/parsers.ts`、运行时能力 registry。建议提供 `resolveHostBindings(team, hostId): { bindings, diagnostics }`，覆盖 host 工具、skills/memory/hooks/instructions/MCP、模型选项和通信模式。未绑定/降级必须可辨认，不能把 lsp_diagnostics 当作同义的 Claude LSP；现有内置 Coding Team 在本适配会显式失败。
3. **统一入口与能力成熟度**。候选 owning files：`src/adapters/index.ts`、`src/cli/*`、根 package.json。实验通过后再考虑 `crewbee project --host claude-code --team-dir ...` 调用本目录纯投影，公共 CLI 不自行成为调度器。能力声明应能分别表示文档可用、离线通过、宿主实测、条件/不支持，避免一个 supportsTeamCollaboration 布尔值把插件投影误报为全面协作验收。

本轮未实现上述接口、未更改根 exports、bin、依赖或 lockfile，也不申请依赖安装。
