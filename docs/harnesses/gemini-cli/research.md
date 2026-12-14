# Gemini CLI 调研

检索日期：2026-11-28。目标客户端：本地 Gemini CLI；不是 Gemini App、Code Assist 或其他 IDE 产品。**有限验证**的产品判断见 [status.md](status.md)。

## 版本与证据级别

- npm 官方元数据：`latest=0.71.1`，`preview=0.72.0-preview.0`，Node.js 要求 `>=20`。以 [0.71.1 元数据](https://registry.npmjs.org/@google%2Fgemini-cli/0.71.1) 和 [官方 v0.71.1 源码](https://github.com/google-gemini/gemini-cli/tree/v0.71.1) 为本切片基线，**不声明最低兼容版本或整个版本区间**。
- 官方网页是滚动文档，Extensions 页仍标子 Agent 为 preview，Subagents 页当前声明默认启用；源码 `settingsSchema.ts` 的 `experimental.enableAgents` 默认 `true`。预览功能不因默认启用而等于稳定接口。
- 本机 `Get-Command gemini` 未找到已安装可执行文件。无凭据宿主实验另见 status；契约测试不能等同于真实宿主运行。
- `main` 查询时 SHA 为 `60f8082b14ffa7f10b608270232f3f57b5abbec8`，只作观察，不作为实现基线。GitHub tag API 的后续查询触发匿名限流；未据此猜测 tag commit SHA。

## 官方能力与边界

| 能力 | 官方事实 / 证据 | 对 CrewBee 的结论 |
| --- | --- | --- |
| Extension | `gemini-extension.json`，`agents/*.md`、`commands/**/*.toml`、`GEMINI.md`、`hooks/hooks.json`、`policies/*.toml`；见 [Extension reference](https://geminicli.com/docs/extensions/reference/) | 原生分发机制自然；无需新 daemon/MCP runtime |
| 子 Agent | 独立模型上下文、独立工具注册；本地 executor 排除 `Kind.Agent`，防再委派；见 [Subagents](https://geminicli.com/docs/core/subagents/) 和 [local-executor.ts](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/core/src/agents/local-executor.ts) | Main session=Owner；成员不得直接互调；没有证据支持成员邮箱 |
| 调用接口差异 | 网页描述每名 Agent 对应一个工具；`v0.71.1` 使用 [agent-tool.ts](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/core/src/agents/agent-tool.ts) 中的 `invoke_agent`，参数 `agent_name`、`prompt` | 固定源码基线，Hook 按此协议验证，旧版本不保证 |
| 并行 | [scheduler.ts](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/core/src/scheduler/scheduler.ts) 将相邻可并行调用批量执行 `Promise.all`；[tool-utils.ts](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/core/src/utils/tool-utils.ts) 除编辑/topic 或等待前序外允许并行 | 源码支持多个 invoke_agent 同批并发；是否实际发出同批请求、时间重叠仍需模型实测 |
| Tools | [agentLoader.ts](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/core/src/agents/agentLoader.ts) 校验 frontmatter；`tools` 省略则继承 | 必须写显式列表；只读 Team 不给 shell、write、edit、MCP |
| Hooks | [Hooks reference](https://geminicli.com/docs/hooks/reference/) 的 BeforeTool 输入含工具名/参数，输出 deny 可阻止调用；未承诺 caller identity | 静态边界可约束目标/工具，不能假冒每成员消息系统；本切片要求成员工具不超 Owner，避免无法识别调用者时过度授权 |
| Policy | [Policy engine](https://geminicli.com/docs/reference/policy-engine/) 与 [固定版本文档](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/docs/reference/policy-engine.md)：`[[rule]]`、`decision`、`subagent`；Extension 无权自动授予 allow，用户/admin 更高优先级 | 只生成 deny/ask_user；allow 表示保留宿主判断，绝不自动批准 |
| 交互 | [agentsCommand.ts](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/cli/src/ui/commands/agentsCommand.ts) 有 list/enable/disable/config/reload；原生 Extension 安装/更新/卸载、`/memory show`、自定义命令 | 可沿用宿主入口，不造第二个控制台 |

另一个文档漂移例子：Subagents 网页出现 `[[rules]]` / `action`，固定版本 Policy 使用 `[[rule]]` / `decision`；MCP frontmatter 也有 camelCase 与 snake_case 差异。本切片不配置 MCP，采用固定版本 Policy 格式，不混用示例。

`v0.71.1` [registry.ts](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/core/src/agents/registry.ts) 顺序加载 built-in、project、user、extension，后注册同名项覆盖；settings 中的 Agent overrides 还会应用。不能套用“项目配置总是胜出”的泛化规则。此切片不修改已有配置，也未做同名冲突真机测试。

[hookRunner.ts](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/core/src/hooks/hookRunner.ts) 对退出码 1 按 non-blocking error 处理。因此边界脚本捕获无效输入/配置，正常退出并返回结构化 deny；进程未启动、Hook 超时或用户禁用仍不能当作可靠隔离，真机故障传播待验证。

## CrewBee 现有复用点

- `src/agent-teams/filesystem.ts: loadTeamDefinitionFromDirectoryWithIssues`：显式 Team 目录，不扫描用户 OpenCode 配置，不调用会修复/写入配置的 ensure。
- `canonical-agent-id.ts: normalizeTeamAgentIds` 与 `validation.ts: validateTeamDefinition`：复用 ID 与语义校验。
- `runtime/team-library-projection.ts: createProjectedTeam`：正式 Leader、成员及 canonical ID。
- `normalize/build-{agent,team}-prompt-document.ts`、`render/prompt-document-renderer.ts`：保留既有 prompt projection，不复刻 loader/schema，不调用含 OpenCode 专用工具指令的 prompt builder。
- OpenCode delegation store/session client 不复用：它们依赖该宿主 SDK。Gemini 使用原生 scheduler/local executor，本适配器不另建运行时。
- `docs/architecture.md` 不存在；阅读的是仓库实际架构文件 `docs/internal/architecture.md`。README、贡献与发布约定已经核对；私有定位资料只用于理解，未复制到仓库。

## 仍未证明的价值

源码和契约证明“可以准确投影与拒绝不兼容配置”，不证明“用户更容易完成任务”。审查和完成门槛仍是提示约束；跨会话持续协作、可恢复成员会话、真实取消与完成证据尚无验收。下一阶段应对比同一用户在纯原生手工 Agents 与 CrewBee Team 中定制两次、复用两次的操作成本，再决定是否扩大投入。

## 原生 UI 专项复核（2026-11-28）

本轮只更新设计与文档；以下均为官方源码/文档证据，未运行 GUI/TUI。版本仍固定 CLI `0.71.1`；同 tag 的 VS Code Companion manifest 为 `0.71.1`、`preview: true`、VS Code 要求 `^1.99.0`，不等于已核实 Marketplace 当前版本。

### 实际界面与新增来源

- **浏览器 GUI**：[官方 Extension Gallery](https://geminicli.com/extensions/) 提供搜索、详情与安装命令复制；它发现的是扩展，不是可编辑 Team。CLI `v0.71.1` 的 [extensionsCommand.ts](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/cli/src/ui/commands/extensionsCommand.ts) 支持 `/extensions explore` 打开网页、`install/link/update/config/enable/disable/reload` 等终端入口。它与旧 Extension reference 的“不支持交互安装/必须重启”文字不完全一致；此处以固定版本源码为准，不继续把所有安装管理限制在外部 shell。
- **单 Agent TUI 表单**：[agentsCommand.ts](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/cli/src/ui/commands/agentsCommand.ts) 默认 `/agents` 是列表，子命令只有 list/reload/enable/disable/config；没有 create/edit 向导。[AgentConfigDialog.tsx](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/cli/src/ui/components/AgentConfigDialog.tsx) 是 Ink 终端表单，可改 Enabled、Model、Temperature、Top P、Top K、Max Output Tokens、Max Time、Max Turns。没有职责、system prompt、工具、Skills、Team 成员/Leader/审核流程字段。
- **保存和刷新**：表单默认 User，可选作用域；逐字段写 `agents.overrides.<name>.*`，不是改 `agents/*.md`。用户/工作区 settings 是公开配置格式；[settings.ts](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/cli/src/config/settings.ts) 合并次序为 schema defaults → system defaults → user → trusted workspace → system。表单 [DialogManager.tsx](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/cli/src/ui/components/DialogManager.tsx) 的 onSave 调用 registry.reload。该行为仅源码核实，未真机验证热更新。
- **IDE GUI**：[Companion manifest](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/vscode-ide-companion/package.json) 和 [IDE Integration](https://geminicli.com/docs/ide-integration/) 确认 Marketplace 安装、Command Palette 的 Run/Accept Diff/Close Diff Editor；Run 启动集成终端。Diff 能审阅、修改、接受/拒绝文件更改，保存到实际工作区文件；这是 GUI 审阅与文本编辑，不是专用 Agent/Team 表单。已查 manifest 未提供 Team 管理 view 或供 Gemini Extension 注册自定义 GUI 面板的接口。
- **其他 IDE**：官方 IDE 文档列出 ACP Registry 在 JetBrains/Zed 的发现安装路径，但安装对象是 Gemini CLI。这里未锁定其 IDE 版本、未核实子 Agent 表单/Team 编辑或参数保存，不能从“可安装 ACP Agent”外推到“可编辑 CrewBee Team”；列为后续阶段，不扩大本轮范围。
- **运行介入**：[键盘参考](https://geminicli.com/docs/reference/keyboard-shortcuts/) 将 `Ctrl+C` 定义为取消当前请求/退出，`Esc` 为关闭对话框或取消当前焦点。本轮修正此前将 Esc 泛称为停止请求的说明；成员取消传播仍待真机验收。CLI 活动输出和 IDE diff 不是完整并行 Team 控制台；未查到成员定向消息 GUI 或完整 Team 流程编辑 API。

### 导入导出与价值结论

已核实的公开写入对象是 Agent override settings、原生 Agent 文件和 Extension 内容；在以上命令/表单/manifest 中未找到 CrewBee Team 的官方导入、导出或回写接口。故只设计**单向 Team 投影 + 独立宿主运行偏好层**；不能把 override 自动保存说成回写 Team，不能通过反向解析渲染后的提示词恢复未知字段。详情见 design.md 的资产往返约定。

CLI/Companion 保持 **有限验证**：原生 TUI 可降低参数编辑成本，GUI diff 可降低对话辅助定制的审阅成本，但完整 Team 仍没有已验证的结构化编辑界面。优先采用这两种现成能力；缺少 GUI 不直接否决适配，也不足以支持新建独立 Studio。
