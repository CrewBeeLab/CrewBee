# Kimi Code 调研与证据

检索日期：2026-11-28。当前官方 CLI changelog 与 npm 包均为 **2.8.1**；Node 要求 `>=22.19.0`。源码固定到 `MoonshotAI/kimi-code` 的 `a731006e0204ffb2aafd5eb5b4f24996fbaaa3d8`，其中 `apps/kimi-code/package.json` 同为 2.8.1。这是调研基线，不是已验证的兼容区间。

优先级：**有限验证**，详细用户价值与升级判据在 [status.md](status.md)。桌面、VS Code、Web 暂不从 CLI 的文档或测试外推。

## 官方事实

- 自定义 Agent 是带 frontmatter 的 Markdown；正文是系统提示。原生 `tools`/`disallowedTools` 和 `subagents` 会参与执行检查，未知字段（如其他宿主的 `model`）会被忽略。主入口应保留 `${base_prompt}` 以继承环境与仓库上下文；委派角色需要自行写清最终结果交接格式。[Agents 文档](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/agents)
- 发现优先级为 Explicit > Project > Extra > User > Plugin > Built-in。项目目录 `.kimi-code/agents/`、`.agents/agents/`；用户目录 `$KIMI_CODE_HOME/agents/`（默认 `~/.kimi-code/agents/`）及 `~/.agents/agents/`。同名覆盖会影响实际身份；本适配不覆盖内置 Agent，不写全局 SYSTEM.md。[Agents 文档](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/agents)
- 主入口 `--agent <name>` 或单个 `--agent-file <path>`；不能和 `--session`/`--continue` 同用。主身份在新会话绑定，恢复沿用；`/new` 使用默认 Agent，不自动沿用刚选的 Team。[Agents 文档](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/agents)
- `Agent` 支持后台任务与已存在实例续接。后台返回任务标识并自动交回结果；运行失败、停止或超时可返回标记为 incomplete 的部分输出。`TaskList`/`TaskOutput`/`TaskStop`/`WaitFor` 提供观察、取消、等待；`AgentSwarm` 要显式启用 swarm。本切片只使用普通后台 `Agent`。[Built-in Tools](https://www.kimi.com/code/docs/en/kimi-code-cli/reference/tools.html)
- 终端 `/tasks` 可以查看 Agent 活动，`Ctrl-S` 可在运行中注入输入；新版本还提供 Follow-up behavior 的 Steer 选项。[Getting started](https://www.kimi.com/code/docs/en/kimi-code-cli/guides/getting-started)、[2.7.0 changelog](https://www.kimi.com/code/docs/en/kimi-code-cli/changelog.html)
- 插件 manifest 是根 `kimi.plugin.json` 或 `.kimi-plugin/plugin.json`，可声明 `agents`、`commands`、Skills 等。`/plugins install <path-or-url>` 支持本地目录、ZIP URL、GitHub URL；本地安装被复制到 managed 目录，修改原目录后必须重装。安装只有用户作用域；移除记录不等于删除 managed 内容。[Plugins](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/plugins)
- Tower 已提供仓库并行、分支、审查和合并，但属实验功能；worker/reviewer 是 Never Ask，而且可能 snapshot/commit 未提交内容。本轮不启用，不用它绕过 CrewBee 授权边界。[Tower](https://www.kimi.com/code/docs/en/kimi-code-cli/guides/tower.html)

## 源码补充与不确定性

| 问题 | 当前源码证据 | 适配处理 |
| --- | --- | --- |
| 文档概括“main effective list 包含 discovered custom agents” | `rootDelegationExtras` 对非默认具名 profile 且显式 `subagents` 返回 undefined | 为具名 Leader 写显式名单；本轮仍不承诺强 Team 隔离 |
| 子 Agent 续接是否等于成员直连 | `resolveResumeTarget` 校验 parentAgentId，拒绝不是当前 caller 所有或正在运行的实例 | 仅 Owner 续接其 idle child；peer 请求通过 Owner |
| 后台能力是否只需 Agent 工具 | `canRunInBackground` 同时要求 TaskList、TaskOutput、TaskStop | `task` 映射为完整后台控制组，不只映射 Agent |
| 文件格式与名称 | `parseAgentFileText` 校验 kebab-case、非空 description/body、string-list 字段 | 规范 id、显式工具数组，拒绝模板变量混入源内容 |
| 递归发现范围 | discovery 忽略隐藏目录/node_modules，有深度上限 | 产物保持一层 `agents/`；不依赖复杂目录技巧 |

固定源码链接：

- [profile-shared.ts](https://github.com/MoonshotAI/kimi-code/blob/a731006e0204ffb2aafd5eb5b4f24996fbaaa3d8/packages/agent-core-v2/src/app/agentProfileCatalog/profile-shared.ts)
- [agentTool.ts](https://github.com/MoonshotAI/kimi-code/blob/a731006e0204ffb2aafd5eb5b4f24996fbaaa3d8/packages/agent-core-v2/src/agent/tools/agent/agentTool.ts)
- [agentFile.ts](https://github.com/MoonshotAI/kimi-code/blob/a731006e0204ffb2aafd5eb5b4f24996fbaaa3d8/packages/agent-core-v2/src/project/projectAgentProfileLoader/internal/agentFile.ts)
- [agentFileDiscovery.ts](https://github.com/MoonshotAI/kimi-code/blob/a731006e0204ffb2aafd5eb5b4f24996fbaaa3d8/packages/agent-core-v2/src/project/projectAgentProfileLoader/internal/agentFileDiscovery.ts)

源码中存在条件分支，不代表本轮已验证发行版行为。旧 Python kimi-cli/YAML Agent 方案不适用于当前基线。尚未找到普通 Agent 的可靠 sibling mailbox 接口；不能把 resume 或最终结果回传叫作实时成员直连。

## 公共代码复用与缺口

- 用 `loadTeamDefinitionFromDirectoryWithIssues` 读取人类资产，任何解析 issue 均阻止本切片导出，避免缺成员的包看起来成功。
- 用 `normalizeTeamAgentIds`、`validateTeamDefinition`、`createProjectedTeam` 处理身份、关系和顺序；不复制公共 schema/loader。
- 用 `buildTeamPromptDocument`、`buildAgentPromptDocumentWithOverrides`、`renderNormalizedPromptDocument` 保留既有正文与 prompt_projection 语义；另显式加入使命、范围、成员指导与工作阶段。
- `loadDefaultTeamLibrary` 当前和 OpenCode 配置发现耦合，本切片采用显式目录选择，不读取或修补用户 OpenCode 配置。
- 公共工具名是宿主相关字符串，模型配置亦不能直接投到 Kimi frontmatter。现在仅接受经过审阅的小工具映射；路径权限、附件和 per-delegation overrides 阻止导出。非严格模型偏好只在显式 `inherit-host` 绑定下忽略并诊断。
- 强工具限制与提示协作要求分开：只读角色不提供 shell/write/edit/Agent/Skill；审批继承、review 完成门禁、文件分工仍不是额外沙箱或机械工作流。

本轮没有创建源码之外的新运行时，也没有拷贝私有产品材料到仓库。

## 原生 UI 补充核查（2026-11-28）

本节是官方文档/源码调查，未打开真实客户端验收。版本分别记录：Desktop 当前 changelog 为 **1.5.1（2026-11-26）**；CLI/Web 基线 **2.8.1**；VS Code 固定源码快照的扩展 version **0.10.0**、要求 VS Code `^1.100.0`，不能据此断言 Marketplace 当前版本或文档全部适用于该发行包。[Desktop changelog](https://www.kimi.com/code/docs/en/kimi-code-desktop/changelog.html)、[VS Code package.json](https://github.com/MoonshotAI/kimi-code/blob/a731006e0204ffb2aafd5eb5b4f24996fbaaa3d8/apps/vscode/package.json)

| 客户端 | 发现/安装/选择 | 单 Agent 创建编辑 | 完整 Team 管理 | 运行观察/消息/介入 |
| --- | --- | --- | --- | --- |
| Desktop 1.5.1 GUI | Settings → Plugins 有市场、安装、启停、更新、移除与 custom sources；未查到具名自定义主 Agent 的 GUI 选择入口 | Settings → Agent & Sessions → Custom instructions 编辑连接服务器的全局 AGENTS.md；这是自由文本指令区，不是 profile 的职责/工具/模型表单 | 未找到 Leader、成员、协作边、审核策略的一体编辑保存入口 | Composer 上方 work bar 查看后台任务/Agent 并停止；右侧 Agent / Subagent 查看状态和输出；审批卡供人类决定 |
| CLI 2.8.1 TUI | `/plugins` 是终端面板；主身份仍用启动 flags | 当前 Agents 文档描述 Markdown 文件；未证实 `/agents` 创建向导 | 未找到 Team 编辑器；Tower 是运行协作功能 | `/tasks`、主会话输入、steer、native task controls；不是 GUI |
| `kimi web`（CLI 2.8.1）浏览器 GUI | 文档确认设置页/模型选择/会话选择，未确认具名 profile 选择器和插件安装表单的具体入口 | 未查到 profile 编辑表单；不能把 Desktop 的设置路径直接套用 | 未查到 Team 字段与保存接口 | task panel 实时进度、点击审批、对话与 diff；具体定向消息/子任务取消入口仍待真机核查 |
| VS Code 扩展（0.10.0 源码基线）GUI | 活动栏 Kimi 面板；gear → MCP Servers 是 MCP 管理，不是 Agent/插件市场；模型 dropdown 也不是角色选择 | General Config 暴露 autosave、editorContext 等设置，不是 Agent Profile editor；VS Code 普通文本编辑不算该能力 | 未查到 Team 编辑/导入导出表单 | 文档确认消息队列、⚡ steer、审批、File Changes/diff 和历史会话；未确认独立多 Agent 看板的具体入口 |

以上“未查到”只表示本轮公开证据不足，不是对产品所有版本宣称不存在。每项字段、作用域、刷新及资产往返详见 design.md。

官方 GUI 依据（按功能分开，避免把同引擎当作同入口）：

- [Desktop Settings and Extensions](https://www.kimi.com/code/docs/en/kimi-code-desktop/settings-and-extensions.html)：插件管理、全局指令自由文本、Skill 对话创建；Local/SSH 使用各自服务器文件。
- [Desktop Task Execution and Review](https://www.kimi.com/code/docs/en/kimi-code-desktop/task-execution-and-review.html)：work bar、停止、approval、文件 Preview/Source/Metadata；Metadata 展示不证明可结构化编辑。
- [Desktop Interface Tour](https://www.kimi.com/code/docs/en/kimi-code-desktop/interface-and-sessions.html)：Agent / Subagent 是状态输出视图，Changes 和 File Tree 用于审阅与定位。
- [Desktop Project and Session Management](https://www.kimi.com/code/docs/en/kimi-code-desktop/project-and-session-management.html)：More → Reload session、跨 CLI 会话列表；运行中不能 reload，同会话多客户端不能假设实时一致。
- [Web](https://www.kimi.com/code/docs/en/kimi-code-cli/guides/web.html)：`kimi web`/`/web`、本地共享配置与任务面板；`/export` 是会话/诊断 ZIP，不是 Team 导出。
- [VS Code Core Operations](https://www.kimi.com/code/docs/en/kimi-code-for-vscode/core-operations.html)、[Configuration](https://www.kimi.com/code/docs/en/kimi-code-for-vscode/configuration.html)、[Customization](https://www.kimi.com/code/docs/en/kimi-code-for-vscode/customization.html)：分别支持输入控制、编辑器配置与 MCP 表单，不能组合推断出 Team 编辑器。

已查的公开插件 manifest 支持能力与显示信息；未找到可注册 Team 表单/编辑器、把 native Agent 修改回写为 CrewBee Team 的官方 UI 扩展或双向导入导出协议。插件安装、Skill 对话生成、全局 AGENTS.md 编辑与会话导出均不是这种协议。当前应采用明确的单向生成，不调用私有数据库或逆向状态接口。此缺口增加维护摩擦，维持“有限验证”，不因新增 UI 诉求启动 Studio。
