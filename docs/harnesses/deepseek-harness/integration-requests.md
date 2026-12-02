# 公共集成请求（暂缓）

本轮 **不请求主 session 合并公共接口或宣布 DSH 支持**。有限验证切片已经直接复用公共 loader/validator/normalizer/renderer，不需要修改根包、核心、通用工作流或 OpenCode 安装逻辑。

若未来提升优先级，最小可讨论项：

- `src/agent-teams/index.ts` 可公开 `loadTeamDefinitionFromDirectoryWithIssues` 与 canonical normalization 的统一读取入口；建议 `loadValidatedTeam(directory, { strict: true }) -> { team, issues }`，严格模式不忽略坏 Agent。当前内部函数已足够，不应本轮为实验扩大公共 API。
- 公共 Team 中需要明确区分运行强制权限、提示约束与尚未映射的 instructions/hooks/memory；在统一语义决定前，本适配继续显式拒绝，不能直接把 OpenCode 字段塞给 DSH。
- 通信策略目前是显式 `project ... owner|direct` 参数。若公共模型未来增加该字段，应有跨宿主语义与兼容方案，不由本宿主自行修改 schema。
- 尚不申请根 exports、CLI setup 或根依赖增加。后续必要时只加独立适配出口，不能把 OpenCode 默认安装路径当 DSH profile。

原始任务要求阅读的仓库 `docs/architecture.md` 缺失，供主 session 决定补写或更正公共指引；本宿主未创建替代公共架构文档。
