# 公共集成请求

当前**不请求立即接入根 CLI / 根发布流程**。中国版有限验证，其他客户端后续阶段。直接复用公共 loader、validation、projection、normalizer、renderer，无新依赖及公共修改。

若真实价值验收通过，再评估以下最小变更（未实施）：

1. src/adapters/index.ts / 公共能力模型区分资产导出与 runtime adapter。候选签名：exportTeam(team: AgentTeamDefinition, options): { files; diagnostics; manifest }；不能把 runtime boolean 全设为 true。
2. src/cli 显式宿主、区域、源目录和新 staging 路由；注册 createTraeExport，默认 preview；不复用会修改 OpenCode 配置的 setup。
3. 通用只读 Team source API 应返回所有 loadIssues；当前调用 loadTeamDefinitionFromDirectoryWithIssues 并拒绝解析错误，不复制 schema。
4. 强制路由、审查门禁或成员直连需要真实宿主接口，不能靠公共类型掩盖能力缺失。

既有 OpenCode 安装与运行不变，不增加后台调度器。这些是条件性建议，不是本轮交付阻塞。


## 2026-11-29 自审的具体公共问题

- src/agent-teams/parsers.ts mapRuntimeConfig / mapTeamPolicy：未知 runtime 字段（如未支持的 model/sandbox）及未知 Team policy 顶层规则可能在映射时静默丢失。请求 opt-in 严格诊断（拒绝或返回明确 loadIssues），并区分原始未知数据与可执行语义；不能用语义 snapshot 承诺无损。TRAE 不复制 schema，不修改公共层，此项阻止宣称任意 Team 精确迁移。
- mapAgentProfile 在 strictBody 下仍可能过滤与已知/自定义 frontmatter 同名的正文段落。主线程已在 #12 推送 1de157d7（报告 3 项相关回归通过），本分支只启用 strictBody 并拒绝 error issues，未 cherry-pick/rebase/merge；等待合成树证据。
- 邻接 OpenCode createOpenCodeAgentPrompt 调用把 policy.promptProjection 传给 manifest fallback，可能同样忽略 manifest.promptProjection；本次只修 TRAE 对应调用，交由公共/所属负责人评估，不改 OpenCode。
