# 公共集成请求（暂缓）

当前有限验证不要求主 session 修改公共代码或把 WorkBuddy 加入正式支持清单。以下是决定继续后才需要评估的最小接口。

1. **显式源加载与严格诊断**：现有 `loadTeamDefinitionFromDirectoryWithIssues` 足以支持本实验。将来公共 CLI 暴露 `loadSelectedTeam({source, teamId, requireComplete:true})` 时，保留部分加载 issue 与实际来源；对输出发行包的路径不得静默跳过坏角色。受影响处：公共 CLI、`src/agent-teams/library.ts`；当前不需要改现有 OpenCode 宽容加载语义。
2. **能力证据级别**：现有 `src/core/index.ts` 的 HostCapabilityContract 布尔值不能区分 documented/verified/unsupported/unknown、prompt-only/native-enforced。建议新增可选 `capabilityEvidence`，不改变既有布尔值语义。具体契约待多宿主统一评审；本地 diagnostics 不能被简单折算为 `supportsTeamCollaboration:true`。
3. **宿主投影 metadata**：Team 源内尚无已确认的 WorkBuddy 展示、连接器和路由专用位置。本实验使用独立、严格校验的 JSON；若公共配置未来增加 `harnesses.workbuddy`，保持它与 Team 原始模型/权限请求分离，禁止静默丢弃安全语义。
4. **公开接口导出**：`src/adapters/index.ts`、package exports、bin 入口只有在用户路径和验收通过后接入 `projectWorkBuddyTeam`；当前可直接从独占 bundle 调用，无需修改根 package.json 或 lockfile。

没有要求额外通用运行时、MCP 控制服务器、数据库修改或隐藏宿主配置注入。

## PR 自审补充（2026-11-29）

- 共享基线 `854ec24` 的 `mapAgentProfile` 在启用 strictBody 后仍过滤与 frontmatter/reserved key 冲突的正文。主线程已在 #12 推送 `1de157d7fb994b6f174d81c07ec7353c1af82d0e` 修复；本分支只启用现有 strictBody 并拒绝所有 load issues，不复制 parser、不合入或重测公共修复。
- `src/agent-teams/parsers.ts` 显式重建 persona_core、mission 等结构时会省略未知嵌套字段；请公共严格加载路径统一诊断或保留，而不是每宿主另写一套 parser。当前 sourceHash 只覆盖映射后的语义，不能证明原文/未知字段完整。本地未映射 manifest 顶层字段已单独诊断并保留到 preview 证据；不因此宣称未知嵌套字段已解决。
