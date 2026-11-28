# 公共集成请求（暂缓）

当前有限验证不要求主 session 修改公共代码或把 WorkBuddy 加入正式支持清单。以下是决定继续后才需要评估的最小接口。

1. **显式源加载与严格诊断**：现有 `loadTeamDefinitionFromDirectoryWithIssues` 足以支持本实验。将来公共 CLI 暴露 `loadSelectedTeam({source, teamId, requireComplete:true})` 时，保留部分加载 issue 与实际来源；对输出发行包的路径不得静默跳过坏角色。受影响处：公共 CLI、`src/agent-teams/library.ts`；当前不需要改现有 OpenCode 宽容加载语义。
2. **能力证据级别**：现有 `src/core/index.ts` 的 HostCapabilityContract 布尔值不能区分 documented/verified/unsupported/unknown、prompt-only/native-enforced。建议新增可选 `capabilityEvidence`，不改变既有布尔值语义。具体契约待多宿主统一评审；本地 diagnostics 不能被简单折算为 `supportsTeamCollaboration:true`。
3. **宿主投影 metadata**：Team 源内尚无已确认的 WorkBuddy 展示、连接器和路由专用位置。本实验使用独立、严格校验的 JSON；若公共配置未来增加 `harnesses.workbuddy`，保持它与 Team 原始模型/权限请求分离，禁止静默丢弃安全语义。
4. **公开接口导出**：`src/adapters/index.ts`、package exports、bin 入口只有在用户路径和验收通过后接入 `projectWorkBuddyTeam`；当前可直接从独占 bundle 调用，无需修改根 package.json 或 lockfile。

没有要求额外通用运行时、MCP 控制服务器、数据库修改或隐藏宿主配置注入。
