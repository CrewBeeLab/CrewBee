# Claude Code 调研

检索：2026-11-28。优先级：CLI **有限验证**；Desktop、VS Code、云端 **后续阶段**。完整价值判断见 [status.md](status.md)。本机 Windows/Node 24.13.1，未发现 Claude CLI，未读认证配置。以下“官方事实”来自当日滚动文档，不能当作本机实测；文档出现的版本不等于最新发布版本。

## 官方证据与决策

| 官方来源 | 当日证据 | 对适配的影响 |
| --- | --- | --- |
| [Subagents](https://code.claude.com/docs/en/sub-agents) | Agent 有自己的上下文、原生后台执行及恢复；SendMessage 不要求启用 Agent teams；自定义 Agent 可 `--agent` 作为主线程；项目/用户/插件范围有优先级差异 | 以原生 Agent 执行，不建立替代调度器；启动时使用完整插件作用域名 |
| [Plugin components](https://code.claude.com/docs/en/plugins/components) | 插件 Agent 支持 tools、disallowedTools、model 等；permissionMode、hooks、mcpServers、initialPrompt 在插件 Agent 内被忽略；插件根 CLAUDE.md 不作为项目上下文加载 | 权限不能仅写入 Agent frontmatter；守卫放插件 hooks/hooks.json；Team 内容进入 Agent body |
| [Hooks](https://code.claude.com/docs/en/hooks) | PreToolUse 可 deny/ask；当前公共输入含 agent_type，插件身份带前缀；退出 2 可阻止相应工具调用 | 仅对本插件明确身份检查，未知身份不猜；不返回 allow 覆盖用户权限 |
| [Agent teams](https://code.claude.com/docs/en/agent-teams) | 实验性、默认关闭；teammate 有独立上下文与消息；宿主管理 teams/tasks 状态；不能预写伪造 `.claude/teams/teams.json` | 当前不生成这种文件、不隐式启用 teams。需单独真机验证后才支持 |
| [Mods overview](https://code.claude.com/docs/en/plugins/mods/overview) | 内进程事件处理可改 UI/工具/请求；CLI 文档要求 2.1.287+，Desktop 2.1.286+；权限面很大 | 当前需求用设置型 Hook 即可，不新增 Mod 或 UI，也不把 Mods 与 shell Hooks 混同 |
| [Mods reference](https://code.claude.com/docs/en/plugins/mods/reference) | hooks.json 的 modules 注册模块；官方建议以本机生成类型为准，线上类型可能滞后 | 未有本机宿主类型，不设计未经核实的 Mod API 调用 |
| [CLI reference](https://code.claude.com/docs/en/cli-reference) | `--plugin-dir`、`--agent`、恢复等原生入口；当前 `claude agents` 是后台会话管理入口 | 直接用宿主 CLI 和 /tasks，不沿用旧的 `claude agents`“列出配置”假设 |

补充兼容点：当前文档允许嵌套子 Agent，默认深度有限；`Agent(type)` 工具白名单语法只约束 `--agent` 主线程，子 Agent 忽略括号中的类型列表。因此适配不能依赖该语法保证成员委派边界。当前实现以精确 subagent_type Hook 检查补足，依赖 Hook 有效执行。[官方说明](https://code.claude.com/docs/en/sub-agents#restrict-which-subagents-can-be-spawned)

命名也有重要区别：开启实验性 teams 后，在交互主会话中给 Agent 调用传 name 可能把它启动为 teammate；不同客户端还受 fork/isolation 等条件影响。本切片拒绝 name/team_name/fork，避免无声切换执行模型；普通 worker 用原生返回 ID 恢复。[官方命名行为](https://code.claude.com/docs/en/sub-agents#subagent-names)

文档显示 2.1.304 修正过恢复丢末尾工作的行为，2.1.319 为较早子 Agent transcript 提供入口。本实现将 CLI 2.1.319 定为保守实验目标，只在 preflight 接受 2.1 系列的该版本及以后；**不是已测支持矩阵**。不安装、不调用模型，也不假定用户已授权模型开销。

## 仓库证据与复用

- 请求中的 `docs/architecture.md` 不存在，实际阅读 `docs/internal/architecture.md`，同时核对 README、贡献与发布文档。
- `agent-teams/filesystem.ts` 已有 YAML/Markdown 解析；调用 `loadTeamDefinitionFromDirectoryWithIssues`，将被跳过 Agent 的诊断升级为投影失败，保证用户选中的 Team 不缺人。
- `canonical-agent-id.ts`、`validation.ts` 与 `runtime/team-library-projection.ts` 提供规范 ID、合法性和角色排序；直接复用。
- `normalize/build-{agent,team}-prompt-document.ts` 与 `render/prompt-document-renderer.ts` 已提供可复用的结构化渲染。未复制 OpenCode prompt-builder 中的 task 工具语义。
- 默认库加载仍存在 OpenCode 用户配置默认值，因此当前采用显式 Team 目录，绝不扫描用户另一个宿主的配置。未复制 loader/schema。
- 内置 Coding Team 含抽象 skills、hooks、memory、lsp_diagnostics、delegate_status 及模型供应商设置。缺乏等价绑定时拒绝编译，不能把它们简单删除后声称兼容。

## 原生 GUI 补充核查（2026-11-28）

仅官方文档调查，没有启动 GUI、安装插件或验证保存行为。Desktop 应用版本与其中的 Claude Code runtime 版本分开记录；未获官方最低版本的入口标“未注明”，不套用 CLI 2.1.319。当前文档还出现更高 runtime 版本，未因此改动此前实验版本目标。

| 客户端与版本证据 | 发现/安装/选择 | 单 Agent 创建编辑 | 完整 Team 管理 | 运行观察/介入 |
| --- | --- | --- | --- | --- |
| Desktop Code，本地/SSH；布局文档标应用 v1.2581.0+，插件入口最低版本未注明 | `+` -> Add plugins，或 Plugins -> Browse/Manage plugins；Customize/Plugins 侧栏管理。此处选择启用插件，不代表选择 CrewBee Owner | 未找到职责/模型/tools/skills 的专用 Agent 表单证据；聊天辅助生成与 Files 文本编辑是不同入口 | 未找到 Leader/成员关系/审核规则编辑器；官方明确实验性 Agent teams 不在 Desktop 提供 | Background tasks -> 点击任务查看输出/停止；侧栏管理独立会话；跨会话消息可在对话请求，不据此假定有给任意子 Agent 发消息的按钮 |
| VS Code 图形聊天扩展；扩展构建号未取得；Agent map 要求 runtime 2.1.269+，后台任务和 `/tasks` 2.1.277+ | `/plugins` 打开 Manage plugins GUI，Plugins/Marketplaces 页；搜索、Install、作用域、启停 | 未找到完整 Agent 属性表单；对话生成或 VS Code 文本编辑为后备，不称 GUI Agent 编辑器 | Agent map 是运行实例树，不能编辑可复用 Team/Leader/协作策略 | 输入框 Agent 数量 -> Agent map -> prompt、工具、只读 transcript、停止；2.1.287+ 可 Run in background。直接向成员发送消息的 GUI 控件未确认 |
| CLI；本切片实验目标 2.1.319 | `/plugin` 是 TUI；`--agent` 选择主角色，不能画作 GUI 下拉框 | `/agents` 当前只提示对话或文件创建；交互 Running/Library 向导仅文档注明的 2.1.197 及以前 | 无已核实 Team GUI | `/tasks` 为 TUI；对话与宿主消息工具介入 |
| 云端 Code；滚动服务无可核实构建号 | `claude.ai/customize/plugins` 为账号级插件 GUI，新会话加载；本机 user/local 插件不自动迁入 | 未查到云端完整 Agent 编辑表单 | 未查到 CrewBee Team 字段管理或往返能力 | 本轮未核实可与本插件匹配的任务/消息/恢复完整 GUI 路径；继续后续阶段 |

来源：[Desktop 布局/后台任务/插件/限制](https://code.claude.com/docs/en/desktop)、[VS Code 插件管理与 Agent map](https://code.claude.com/docs/en/vs-code)、[插件安装与作用域](https://code.claude.com/docs/en/plugins/install)、[Agent 创建及旧向导界限](https://code.claude.com/docs/en/sub-agents)。表内“未找到”限于所查官方页面，不推断产品绝对不存在该功能。WSL Desktop 文档单列插件不可用，不能套用本地/SSH 路径。

### 官方保存与刷新证据

- 原生 Agent 定义含 name、description、body prompt、model、tools、disallowedTools、skills 等字段；这是公开文件 schema，不是已确认的 GUI 表单。项目 `.claude/agents/` 与用户 `~/.claude/agents/` 当前文档称监视修改、后续委派使用新版；附加目录及禁用 slash commands 等有例外。插件 Agent 另受字段限制，不能直接视为项目 Agent 的无损导出。[Subagents](https://code.claude.com/docs/en/sub-agents#write-subagent-files)
- 插件 UI 持久化的是启用状态/作用域：user `~/.claude/settings.json`、project `.claude/settings.json`、local `.claude/settings.local.json`。VS Code 文档称变更可用于打开的会话；CLI 安装摘要会说明是否需 `/reload-plugins`。这不证明既有运行实例获得新 Agent 合同，也不代表把 GUI 设置同步回 CrewBee。[安装与刷新](https://code.claude.com/docs/en/plugins/install)

### 新核实的原生基线：dynamic workflows

官方已有对话生成并复用编排脚本的 dynamic workflows，Desktop 有阶段审批卡（Once/Always/Deny）和后台进度视图；CLI `/workflows` 保存对话框可写项目或用户 workflows 目录，编辑采用对话或 `.js` 文本，`/reload-skills` 刷新。`/workflow-authoring` 文档要求 runtime 2.1.248+，不能推导为所有 GUI 入口的最低版本。保存脚本及插件 `workflows/` 是官方复用格式，**没有查到 CrewBee Team 导入导出或图形关系编辑器**。[Dynamic workflows](https://code.claude.com/docs/en/workflows)

这一基线降低了“可保存多人流程”本身的差异化价值；后续对比必须包含它，而非只比较手写 Agent。当前适配没有 Workflow 工具绑定，不把现有四角色插件说成已接入该机制，也不为本轮补充另建编排层。

Mods 官方允许在 CLI/Desktop/VS Code 扩展 pane、按钮及输入框，是后续原生界面扩展候选，并非现成 Team 编辑器。当前无本机类型和真机收益证据，保持未实现，不启动独立 Studio。[Mods](https://code.claude.com/docs/en/plugins/mods/overview)

### 导入导出结论

已查入口可以安装/共享插件、复制公开 Agent 文件、保存 workflow 脚本；未找到把原生 GUI 修改无损回写 CrewBee manifest/policy/profile 的官方接口。账号插件同步也不是资产 schema 的双向转换。当前只支持源 Team -> 生成插件；不读取私有数据库、插件内部状态来补造同步。具体冲突策略与补充验收见 [design.md](design.md)。

## 未决问题

宿主是否按文档向主/后台 Agent Hook 持续传递完全一致的 scoped agent_type？用户禁用 Hooks、第三方 Mods、组织政策会怎样影响拒绝结果？人工取消后恢复行为是否符合预期？真实运行中工具扩展与完成工具是否需要额外兼容？这些均需要真机实验，当前不以函数测试代替答案。
