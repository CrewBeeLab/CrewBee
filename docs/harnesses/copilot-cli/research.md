# GitHub Copilot 调研

检索日期：2026-11-28。范围分别为原生 CLI、VS Code Copilot harness、GitHub.com 云端。当前仓库并未获得这三端的完整运行认证。优先级判断见 status.md。

## 官方证据

| 来源 | 事实与对适配的影响 |
| --- | --- |
| [CLI v1.0.117 release](https://github.com/github/copilot-cli/releases/tag/v1.0.117) | 2026-11-27 发布；包含显式工具曝光、子 Agent 工具清单及后台会话恢复相关变更。npm 元数据亦返回此版本。本实验以它为基线，不推断最低兼容版本。 |
| [创建 CLI 插件](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/plugins-creating) | Agent Plugins 1.0 根 plugin.json 声明 canonical schema；可移植部分是 skills/MCP，CLI Agent 位于 com.github.copilot/agents。此适配不用旧格式顶层 agents/skills 路径字段。 |
| [CLI 插件参考](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference) | 客户端扩展 namespace 与目录；hooks 位于 com.github.copilot/hooks/hooks.json；manifest 的 extensions 是反域名映射而不是旧格式扩展路径。包元数据采用 art.crewbee。 |
| [CLI 命令参考](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference) | task、read_agent、list_agents、write_agent；plugin-dir、agent 选择；自定义 Agent 的工具、模型与仓库指令字段。兄弟通信取决于宿主启用条件；不能将 profile 名当运行实例 ID。 |
| [原生委派](https://docs.github.com/en/copilot/concepts/agent-capabilities/choosing-and-delegating-agent-work/delegating-and-parallelizing-work-with-agents) | 子 Agent 使用独立上下文；原生按任务依赖决定并行；更多子任务增加模型消耗。存在能力不代表某次 run 真正发生并行。 |
| [fleet 与观察入口](https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/speed-up-task-completion) | /fleet 或 --fleet；可以指定自定义 Agent；/tasks 查看和终止子任务。无需再建立 CrewBee 调度守护进程。 |
| [Hooks reference](https://docs.github.com/en/copilot/reference/hooks-reference) | command preToolUse 可返回 deny；异常通常拒绝，但超时 fail-open。子 Agent hook 可带 agentId/agentType，subagentStart 无法阻止创建；不能把 hook 宣称为完整强制隔离。 |
| [VS Code 自定义 Agent](https://code.visualstudio.com/docs/agent-customization/custom-agents) | Agent Customizations 编辑和选用入口；当前 Copilot 与旧 Local harness 不同。 |
| [VS Code Agent 文件参考](https://code.visualstudio.com/docs/agents/reference/custom-agent-file-reference) | .github/agents；target 不会切换实际 harness；agents allowlist 和 handoffs 属于 Local。部分 Copilot 字段在编辑器转换链路不转发，须真机验证。 |
| [VS Code 子 Agent](https://code.visualstudio.com/docs/agents/run/subagents) | 原生 Copilot 委派入口与只读工具列表示例；工具列表需实际观察，不能以一句“只读”代替权限限制。 |
| [云端 Agent 配置](https://docs.github.com/en/copilot/reference/custom-agents-configuration) | 单独的工具别名与约 30,000 字符 prompt 上限；不支持 IDE handoffs。输出 cloud 独立候选，不直接搬 CLI manifest。 |
| [云端用户入口](https://docs.github.com/en/copilot/how-tos/use-copilot-agents/cloud-agent/use-cloud-agent-on-github) | 用户在 GitHub 的 Task/Agent 选择器选仓库及 Agent，观察会话和 PR；运行可能推送变更。本轮没有执行该路径。 |

这些是文档事实，未验证的版本行为不能写成真机事实。CLI 的本地安装实验及结果见 status.md；VS Code 客户端与扩展未安装验证，因此不声明具体最低版本。云端为持续更新服务，无固定二进制版本。

## 仓库复用证据

- `docs/architecture.md` 当前不存在，架构实际文件是 `docs/internal/architecture.md`；已阅读 README、贡献、发布和 harness 协作约定。
- `src/agent-teams/filesystem.ts` / `parsers.ts` 负责文件资产加载；`canonical-agent-id.ts` 统一 ID，`validation.ts` 语义校验。直接调用现有 API，不复制 schema。
- `createProjectedTeam` 给出 formal leader 和 Agent 元数据；两个公共 normalizer 与 `renderNormalizedPromptDocument` 继续负责正文和 Team policy 投影。
- 不调用 OpenCode `prompt-builder`，因为它会注入 OpenCode task 语义。复用宿主无关层，再生成 Copilot 专属协作块。
- 本轮测试发现公共 Markdown body parser 只接受 `##` 段落，无标题正文会被忽略。当前适配额外拒绝无法保留的 body；公共修复请求见 integration-requests.md。
- 现有 Coding Team 依赖 `skill`、`delegate_status`、`delegate_cancel`、`lsp_diagnostics` 等 OpenCode 配置，不能静默重命名为原生能力。当前严格报错，最小演示 Team 是只读调查而非“全量 Coding Team 已支持”。

## 当前不确定性

CLI 插件 Agent ID 与 hook `agentType` 的实际关系、hook 路径占位符在 `exec/args` 的替换、显式工具清单运行时效果、关闭/取消/恢复后的 Team 身份、peer runtime ID 可信映射，都要真实宿主验证。云端 Task 的多成员调度不能从 CLI fleet 文档推出。

## 原生 UI 专项复核（2026-11-28）

本轮只做官方文档调查与本地版本清单，不进行 UI 自动化、配置写入或模型调用。`code --version` 实测为 **1.147.0 / 8a14f0cc1b08d531eb83255ea3764ae22aa932b5 / x64**；扩展清单过滤未返回 GitHub.copilot 项，不能据此证明 Copilot harness 或 GUI 已可用。官方 [1.148.0 发布页](https://code.visualstudio.com/updates/v1_148) 标注 2026-11-25；本地版本和滚动文档不同，后续验收需重新记录客户端/扩展/Agent Host 版本。CLI 仍沿用前轮 1.0.117 实验基线，UI 文档并未按该二进制真机复测。云端记录网页快照日期而不编造版本。

| 官方来源 | 新证据与限制 |
| --- | --- |
| [Agent Customizations overview](https://code.visualstudio.com/docs/agent-customization/overview) | 原生 GUI 有分类、来源和可用性管理；支持的配置有 inline editors/forms，具体动作依类型和 harness。不能推导每个 Agent 字段都有表单。未找到 CrewBee Team import/export 或回写合同。 |
| [VS Code custom agents](https://code.visualstudio.com/docs/agent-customization/custom-agents) | Chat: Open Customizations → Agents → New Agent；官方后续步骤仍要求编辑生成文件并保存。可优先复用管理入口和诊断，但不称完整无代码 Team 编辑器。 |
| [VS Code plugin management](https://code.visualstudio.com/docs/agent-customization/agent-plugins) | 原生 GUI 可从市场或源路径安装，User/Workspace 作用域；可查看/启停/卸载。插件安装与 CLI 安装插件的发现，不等于 Agent 内容回写 CrewBee 源。插件升级可能替换组件，不能鼓励编辑缓存。 |
| [VS Code subagent UI](https://code.visualstudio.com/docs/agents/run/subagents) | 子 Agent 指示器、Open Subagent、Chats dropdown 和并排观察是运行 UI；子 Agent 视图只读，用户后续指示从主聊天发送。任务视图不是协作策略设计器。 |
| [CLI create custom agents](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/create-custom-agents-for-cli) | 当前入口是 /agent 后按 N，Project/User 选择与生成/手动向导；字段包括名称、描述、指令、tools；需重启加载。生成预览的编辑不会写回 Agent 文件。明确是终端流程，不是 GUI，不沿用 /agents 假设。 |
| [GitHub cloud create custom agents](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/create-custom-agents) | Web Create an agent 打开仓库 Agent 模板；提交、合并默认分支后刷新选择器。它仍是单 Agent 文件编辑和发布流程；不提供已查证的 Team 完整往返。 |
| [Custom Editor API](https://code.visualstudio.com/api/extension-guides/custom-editors) | 可通过 CustomTextEditorProvider 给源文件提供可视视图，保存由标准文本 API 承担。是未来最小补充的正式扩展入口，不证明能给 Copilot 原生管理页添加私有字段，也不意味着本轮应开发独立 UI。 |

结论属于“所查文档未提供/本轮未验证”，不作平台永不支持的断言。未访问任何宿主私有数据库或逆向状态。详细字段、保存/刷新、编辑源与冲突规则及完整往返验收矩阵已写入 design.md。
