# TRAE 调研

检索日期：2026-11-28。仅以官方材料为事实来源。证据分为官方文档、本地契约测试、待真机验证；不互相替代。

## 客户端与官方证据

| 官方来源 | 本次事实与边界 |
| --- | --- |
| [中国版 Subagent](https://docs.trae.cn/ide_subagents) | Markdown frontmatter 协议可用；独立上下文、调用结果回到内置 Agent；只有内置 Agent 能调用。路径、字段与优先级见该协议，本切片按其生成项目级候选。 |
| [中国版自定义智能体](https://docs.trae.cn/ide_agent) | 人类通过输入框 @ 创建 / 选择，管理配置并分享链接；这不是已验证的第三方批量写入 API。 |
| [中国版内置 Agent](https://docs.trae.cn/ide_built-in-agent) | 内置入口能根据任务调用自定义成员；不能据此证明 CrewBee 可控制并发、消息邮箱和生命周期。 |
| [中国版更新日志](https://docs.trae.cn/ide_changelog) | 2026-06-17 v3.3.67 宣布目录式 Subagents；本次页面顶部列 2026-11-17 v3.4.21。发布记录与当前字段文档并不构成已测试版本范围。 |
| [海外更新日志](https://www.trae.ai/changelog) | 2026-06-29 v3.5.67–71 提及文件式 subagent Beta 开关。独立版本线，不能套用 CN 模型与全局路径。 |
| [海外 Subagents](https://docs.trae.ai/ide/subagents) / [自定义 Agent](https://docs.trae.ai/ide/agent) | 取得页面标题，正文无可读行；本次未核实字段兼容性。 |
| [Support](https://www.trae.ai/support) / [指定教程](https://www.trae.ai/blog/trae_tutorial_0115) | 起点均无可读正文，未作为功能证据。 |
| [TRAE CLI](https://www.trae.ai/cli) | 官方页面有 Agent 定制介绍；营销描述不足以实现会话协议，未把独立开源 trae-agent 当作桌面 API。 |

CN 项目目录 .trae/agents、用户目录 .trae-cn/agents；同名时项目优先。候选只生成项目级成员。字段仅使用 name、description、tools；显式工具白名单避免缺省全开。实际工具 enforcement 尚未运行验证。

## 能力结论

| 能力 | 证据 / 处理 |
| --- | --- |
| Team 身份、共享约定、审查方法 | CrewBee 源资产与快照保留；测试证明读取和投影一致 |
| 成员原生定义 | 中国版文档合同；未真机加载 |
| 原生独立上下文 | 官方描述；未观察具体 session 标识 |
| 两成员真实并行 | 未取得可依赖并发保证；requireCapabilities 请求时拒绝 |
| 成员直连、跨会话 mailbox | 未取得适配接口；不伪造工具 |
| Owner 中转 | 内置 Agent 的返回链；Team 边界是提示约束 |
| 权限与审批 | 简单工具 allow/deny 投影；ask、路径权限拒绝 native |
| 模型、MCP、Skills、Hooks | 宿主存在相关能力，不意味着 CrewBee runtimeConfig 可直接移植；本切片拒绝未映射字段 |
| 升级回滚 | 新 staging + manifest/checksums + 人工审阅；无自动覆盖 |
| 完整运行控制 | 不支持本适配器调用 |

## 当前代码复用

读取了根 README、贡献 / 发布指南、相邻 OpenCode prompt-builder、projection、测试、构建配置与私有产品资料。私有资料只用于理解，不复制其策略或路径。

请求中的 docs/architecture.md 不存在，实际架构资料位于 docs/internal/architecture.md（只读）。未发现适用的仓库 AGENTS.md 文件；遵守本 session 提供的指令和 docs/harnesses/README.md。

- src/agent-teams/filesystem.ts：显式目录加载，保留并拒绝坏 Agent 的错误，不走会修改 OpenCode 配置的 ensure。
- src/agent-teams/validation.ts：公共语义校验；TRAE 补充拒绝未知协作目标与重复 ID。
- src/runtime/team-library-projection.ts：沿用 canonical ID、Leader 识别及稳定顺序。
- src/normalize 与 src/render：沿用 Team / Agent prompt 渲染；只改本适配器的 transport 说明。
- src/adapters/index.ts 的运行合同尚无法诚实表示该资产候选；暂不注册运行适配器。

优先级、可验证增益和成本判断见 status.md。未发现合理依据在当前阶段扩展通用运行时。

## 原生 GUI 补充调查（2026-11-28）

新增核查 [Agent 窗口快速开始](https://docs.trae.cn/ide_get-started-with-the-agent-window?lang=zh)、[规则](https://docs.trae.cn/ide_rules)、[对话](https://docs.trae.cn/ide_chat)、[企业智能体](https://docs.trae.cn/enterprise_enterprise-exclusive-agent)，并回读自定义 Agent、Subagent、桌面快速开始及海外 Agent 页面。字段、入口、作用域、刷新和验证状态集中记录在 design.md 的“原生 UI 能力与资产往返”表。

事实：单 Agent GUI、规则界面、任务观察与对话介入已有官方描述；项目规则正文仍涉及文件编辑。官方分享链接导入仅证明宿主之间复用单 Agent，未证明可导出为 CrewBee Team 或回写其源资产。原生 Agent 面板管理的对象与文件式 Subagent 的一一映射没有取得证据。

调查边界：本次在上述官方资料及站内搜索中未找到完整 Team GUI、成员通信/审核策略表单、公开结构化双向同步或现有表单扩展合同。这是“未找到证据”，不是断言平台永远没有这些功能。Agent 窗口版本参考 v3.4.0 的发布记录，当前中国版文档参考 v3.4.21；没有实际客户端版本或热刷新测量。海外正文依然不可读，维持后续阶段。

设计判断：优先复用 GUI，保留 GUI 副本由宿主管理；CrewBee 文件切片仅作高级单向导出。缺少源资产往返使完整 Team 的普通用户路径仍不自然，维持有限验证，不因 UI 需求重开开发。
