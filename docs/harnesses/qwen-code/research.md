# Qwen Code：调研与投入判断

调研日期：2026-11-28。固定研究版本：Qwen Code CLI `v0.29.0`；npm 包 `@qwen-code/qwen-code@0.29.0`，要求 Node.js >=22。本机未发现 `qwen` 命令。本文不把 Desktop、IDE、Daemon 或云端视为已适配。

## 优先级：有限验证

具体用户是维护多项目检查方法、需要保存专用 Team 的 CLI 用户。典型任务是两个不同方向的仓库调查，结果交给独立 Reviewer，再由 Owner 向人类交付。

原生基线已经很强：用户启用 Agent Team 后可直接用 `/coordinate`，自定义 agents、skills、原生任务列表、消息及 Agent View 足以完成临时协作。仅加一套 Agent prompt 没有足够的独立产品价值。

CrewBee 本切片增加的**已离线验证价值**：用既有 Team manifest/policy/profile 定义共同维护任务范围、成员职责、流程和证据要求；复制后定制并保存，经同一 loader/validator/render 重新生成宿主文件；canonical id、内容指纹和包校验和让结果可比对；不支持的权限或 runtime 字段明确失败。它解决的是重复维护与配置漂移，尚未证明能显著改善真实使用体验。

接入大体自然：原生 extension 安装、slash command 选 Team、Agent View 观察。但当前从源码运行导出脚本、手工启用实验功能、检查 agent 覆盖顺序、绑定只读成员、宿主模型继承等仍有成本。内置 Coding Team 存在未映射工具/skills/hooks/model presets，不能无损直接导出。本轮只证明小型检查 Team 的资产转换，不应提升为完整 Coding Team 支持。

**最小实验及判据**：已验证定制资产重新加载、精确原生字段、拒绝权限降级和可安装形状归档。下一阶段应先验证下述 GUI 定制保存边界，再进行经授权的原生加载及两成员并行、定向交接、独立 review、介入取消。若入口依赖长期手工纠偏或无法可靠选中指定 Agent，则保持有限验证/后续阶段；成功且实际多项目用户能降低维护成本后再提升优先级。Web Shell GUI 新增为有限验证候选（仅调研/设计）；Desktop 安装版、IDE、云端运行适配仍为后续阶段。

## 原生 UI 补充调查（2026-11-28）

本节修正初版“复制后手改文件”的默认路径。文件是资产格式；普通用户应先使用可用的官方图形界面。证据为 **v0.29.0 固定 tag 源码和官方文档**，没有启动或操作真实 GUI，也未访问宿主数据库。完整字段/保存/往返设计见 design.md。

1. **Web Shell 有真正的原生 GUI。** `qwen serve --open` 打开浏览器端；Plugins 页有 Extensions、MCP、Skills、Agents 标签。Agent 创建/编辑是有字段和工具选择的表单，不只是文本文件编辑器。Project/User 自定义 Agent 可修改；Builtin/Extension Agent 不可原地编辑。UI 的不同能力必须分别评价。[Web Shell 官方入口](https://qwenlm.github.io/qwen-code-docs/en/blog/quickstart/web-shell-and-desktop/)、[PluginManagerPage](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/web-shell/client/components/plugins/PluginManagerPage.tsx)、[AgentsManagerPage](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/web-shell/client/components/agents/AgentsManagerPage.tsx)、[修改资格检查](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/web-shell/client/components/agents/agents-manager-logic.ts)。
2. **原生 Squad 有 Leader 和成员表单，但不是完整 CrewBee Team 编辑器。** Agents 工作区页的 Squads 子页支持名字、描述、指令、Leader、成员及成员角色；未找到结构化的协作边、workflow stages、审核/质量门槛或 CrewBee 版本字段。它操作 workspace roster 身份，不是直接修改扩展 `agents/*.md`。需可信工作区及 `experimental.agentCollaboration`，不同于本轮 CLI `experimental.agentTeam`。源码有 API 和实现，不等于已证明适合作为稳定第三方导入协议。[SquadForm](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/web-shell/client/components/workspace-agents/squads-section.tsx)、[工作区页面](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/web-shell/client/components/workspace-agents/ThreadsPage.tsx)、[Squad 路由](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/cli/src/serve/routes/session-agent-squads.ts)。
3. **运行 GUI 与编辑 GUI 分开。** Session live runs 组件包含状态、审批、Stop/Stop all 和部分可重试失败状态；`@` 可将 roster Agent/Squad 放入聊天入口。这里的用户聊天入口不等于任意 teammate 收件箱编辑，也不证明 CLI Team 运行会自动出现在这套 Session Agent UI 中。[live runs](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/web-shell/client/components/workspace-agents/session-agent-live-runs.tsx)、[工作区页面](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/web-shell/client/components/workspace-agents/ThreadsPage.tsx)。
4. **VS Code 不可照搬浏览器菜单。** 固定 tag 的 Companion package version 为 0.29.0，要求 VS Code >=1.96.0。官方 GUI 入口为 Qwen Code 侧栏。源码虽使用 WebShellWithProviders，却设置 sidebar=false，且隐藏 agents/extensions/settings/tasks 等 slash commands。因此未确认能从该客户端进入同一编辑表单；暂不承诺完整 Team 管理。[官方 VS Code 指南](https://github.com/QwenLM/qwen-code/blob/v0.29.0/docs/users/integration-vscode.md)、[客户端集成及隐藏入口](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/vscode-ide-companion/src/webview/EmbeddedApp.tsx)。
5. **Desktop 不是无 GUI。** 官方说明 Desktop 与 Web Shell 共用界面；可参考同一表单设计。但未安装核对 desktop-v0.29.0 二进制的实际菜单、内置 daemon 版本与 capability gates，暂保留为共享源码证据，不能写成该安装版已通过验收。
6. **CLI `/agents` 属于 TUI。** 本次重新检查 v0.29.0 的 Ink AgentCreationWizard / AgentEditStep，确认创建向导、工具编辑与“Open in editor”仍在源码。后者是外部文本编辑器，既不是 GUI Team 编辑器，也不作为普通用户的首选。[创建向导](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/cli/src/ui/components/subagents/create/AgentCreationWizard.tsx)、[编辑步骤](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/cli/src/ui/components/subagents/manage/AgentEditStep.tsx)。

**资产往返结论：目前只有 CrewBee → extension 单向投影。** 官方 GUI 有原生单 Agent CRUD 和 Squad CRUD，但本次未找到 CrewBee Team 导入/导出、保留未知 Team 字段、生成 projection 回写源资产的协议。原生 session export、共享 Agent 或插件安装不等于 Team 资产导出。没有依据保证把完整 Team 放进 native prompt 后，原生表单再次保存仍可无损还原。[原生 Agent 保存实现](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/cli/src/serve/workspace-agents.ts)、[原生字段表单](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/web-shell/client/components/agents/AgentCreatePage.tsx)、[Squad 请求字段](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/web-shell/client/components/workspace-agents/threads-api.ts)。

价值判断仍为有限验证：原生 GUI 减少单 Agent/Squad 管理摩擦，同时进一步提高纯原生基线。CrewBee 下一步必须证明“保留完整 Team 方法和版本，又能顺畅用原生 UI 定制”的增益，不能仅展示已有表单或扩展可安装。未新增 Studio、同步程序或私有存储适配。

## 官方证据与兼容边界

| 证据 | 结论与限制 |
| --- | --- |
| [CLI v0.29.0 release](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.0)、[npm 元数据](https://registry.npmjs.org/@qwen-code/qwen-code/0.29.0) | 固定 CLI 版本。GitHub releases/latest 当时返回 SDK tag，不能据此误判 CLI 版本。 |
| [Agent Plugins v1](https://qwenlm.github.io/qwen-code-docs/en/users/extension/agent-plugins/) | 原生 `plugin.json` 可载入 skills/MCP，但忽略 agents、commands、hooks；它不是本切片的发布格式，也不是市场接入。 |
| [Extensions](https://qwenlm.github.io/qwen-code-docs/en/users/extension/introduction/) | legacy `qwen-extension.json` 的默认 agents/commands 目录适合该切片。标准安装来源包括本地目录、归档、Git 和 npm。 |
| [SubAgents](https://qwenlm.github.io/qwen-code-docs/en/users/features/sub-agents/) | 独立上下文、原生 Agent 定义、后台继续和 Agent 管理入口。不能把 fork 上下文继承套到 named teammate。 |
| [Multi-Agent Coordination](https://qwenlm.github.io/qwen-code-docs/en/users/features/multi-agent-coordination/) | `experimental.agentTeam` / `QWEN_CODE_ENABLE_AGENT_TEAM=1` 启用实验协作；`/coordinate` 已包含只读并行与可选 writer worktree。并非独立 PTY/跨厂商远程运行。 |
| [frontmatter schema](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/core/src/subagents/agent-frontmatter-schema.ts) | 支持部分 Claude 字段不代表语义等价；例如 `dontAsk` 桥接为 `default`、`auto` 桥接为 `auto-edit`。本适配不输出这些权限桥接字段。 |
| [subagent manager](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/core/src/subagents/subagent-manager.ts) | 空工具列表继承全部工具；显式非空 allowlist 可限制工具。项目/用户等高优先级 Agent 可遮蔽扩展 Agent。 |
| [Agent tool](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/core/src/tools/agent/agent.ts)、[TeamCreate](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/core/src/tools/team-create.ts) | 原生 `agent` 使用 `name`、`subagent_type`、`read_only`，named teammate 无需另造 session runtime。 |
| [SendMessage](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/core/src/tools/send-message.ts)、[tool names](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/core/src/tools/tool-names.ts) | 字段是 `to`/`task_id`/`message`/`summary`，不是照搬 Claude 的 recipient/content。成员可定向通信；Team 指定的消息边在此切片只是提示约束。 |

源码来自固定 tag；动态网站截至检索日。上述是文档/源码事实，不是本机模型运行证据。后续 GitHub API 命中未认证速率限制，未处理任何密钥。官方 npm 大包下载未完成，curl 备用下载发生 TLS 失败；没有把不完整文件当作可执行宿主。

## 公共代码复用

复用 `loadTeamDefinitionFromDirectoryWithIssues`、`normalizeTeamAgentIds`、`validateTeamDefinition`、`createTeamLibraryProjection`、`buildAgentPromptDocument`、`buildTeamPromptDocument`、`renderNormalizedPromptDocument`。不复制 loader/schema，不调用可能创建/修复 OpenCode 用户配置的默认加载流程。架构文件实际位于 `docs/internal/architecture.md`，初始指定的 `docs/architecture.md` 不存在。
