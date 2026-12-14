# 人类操作与设计边界

当前是源码级有限验证原型。已实现投影面向 CLI v0.29.0；未提供 `crewbee setup --harness qwen-code`。2026-11-28 补查原生 GUI 后，以下设计优先使用 Web Shell 官方界面，**不再把手改 YAML/Markdown 作为普通用户默认流程**。GUI 往返尚未实现，不能把它描述为本原型已有能力。所有宿主操作均待真机验收，本轮没有修改用户配置。

## 当前验证方式：不干扰桌面（2026-11-29）

原生 UI 优先是产品交互目标，不代表当前允许自动操作用户电脑。当前只进行官方资料、公开源码/接口/schema 检查和静默隔离 CLI 验证；不使用 computer use 操控、盘点或截图巡查，不打开/切换可见窗口、不抢焦点，也不关闭现有窗口。若需运行本地帮助服务必须隐藏窗口且不自动打开浏览器；下文 `qwen serve --open` 等官方入口只作说明，当前不执行。

所有真实界面步骤均为 **待安排 GUI 验证**。用户明确安排操作时间/授权后，才在独立配置根和测试工作区做下列最小操作；不因此启动 Studio 或扩展开发范围。

| 门槛 | 最小界面操作（待安排） | 预期证据及不可替代项 |
| --- | --- | --- |
| G2 | 在 Plugins → Agents 检查 extension 来源及只读状态，用 Create 建不同名 native 草稿；分别进入 roster 和 Squad 表单核对对象 | 实际入口、字段、作用域、源/副本身份；若没有复制按钮如实记录。官方截图或源码只能作入口线索 |
| G3 / G4 | 保存 ROLE-V1/RULE-V1，重开表单回读；改为 V2 再保存，开启新只读任务 | 实际保存/reload 错误、来源和版本、V2 生效证据；两成员执行、交接和独立审核另用真实宿主记录验证，表单截图不证明执行 |
| G5 | 在隔离样本中审阅 v1 定制与 v2 默认值冲突，选择保留用户值，再切回保留的 v1 样本 | 用户改动、未知字段、原文与版本的前后差异；未有官方冲突入口则记录缺口，不临时覆盖真实配置完成演示 |
| G6 | 用相同只读问题分别走原生路径和 CrewBee 路径 | 实际操作数、重复修改点、结果和维护负担；路径不等价时限定对照范围，不用估算宣称收益 |

G1 宿主版本/发现、原生加载，以及 G3/G4/G5 中可由官方接口完成的回读与重载可在不占用桌面的条件下独立验证；接口不稳定或需凭据时保留阻塞。每项只记录实际验证层级，不能用离线 fixture 或 API 写成功替代人类 UI 闭环。历史 G1–G6 结果仍见 status.md，当前没有新增通过项。

## 原生 UI 能力与资产往返

版本基线：Qwen 仓库 v0.29.0 的 Web Shell / CLI / Companion 0.29.0；Desktop 参考共享界面和 desktop-v0.29.0 发布线索，安装版未核验。下面均是官方文档/源码查证，**全部未做真实 GUI 操作**。源码链接集中在 research.md 的“原生 UI 补充调查”；关键保存机制另列在表后。

| 客户端与类别 | 真实入口及字段 | 保存作用域、刷新与复用 | 适配判断 |
| --- | --- | --- | --- |
| Web Shell GUI：发现/安装 | Plugins → Extensions；来源输入或归档选择、安装/启停/更新/卸载；Plugins → Agents 查看 Agent 来源 | 原生扩展安装由 daemon 管理，通常为宿主用户级 extensions；UI 区分 update 完成与 needs restart，不能保证所有改动热更新；归档可分发 | 优先复用，不另造安装器 UI；本包加载待验收 |
| Web Shell GUI：单 Agent | Plugins → Agents → 创建，或选中可修改 Agent → 编辑；name、description、systemPrompt、tools、disallowedTools、model、approvalMode、maxTurns、color、MCP 配置选择、hooks JSON | native project `.qwen/agents/` 或 user `~/.qwen/agents/`；创建可选 workspace/global，编辑锁定名字和作用域。作用域受连接的后端路由能力限制，workspace-qualified API 不接受 global。保存后回读并发 agent_changed，页面刷新 | 有真实 GUI，但扩展 Agent 只读；MCP/hooks 是较高级字段，hooks JSON 不是可视化流程设计器。未见该表单包含完整 Team 或 Skills 策略编辑 |
| Web Shell GUI：协作 roster | Agents 工作区页；创建/编辑 workspace Agent：name、description、instructions、agentType、model、并发上限及可用执行宿主 | 工作区 session-agent roster，和上行文件型 Subagent 是两类对象；保存经官方工作区路由后重新请求列表 | 不把 roster id 当成 canonical profile id；当前投影未接此路径 |
| Web Shell GUI：Squad | Agents → Squads → New squad / 编辑；name、description、instructions、Leader 下拉、成员勾选与 role | 工作区 Squad，由官方 routes/store 保存；保存后 refresh，页面另有 2 秒轮询，服务端发 changed/squads；缺失/退休成员会被原生整理，失效 Leader 阻止激活 | 有部分 Team 编辑能力；依赖 experimental.agentCollaboration。没有结构化审批/审核流程、质量门槛、消息边或 CrewBee 版本管理；不能称完整 Team 编辑器 |
| Web Shell GUI：运行 | 会话中 Agent live runs：状态、展开详情、审批、停止、全部停止、适用失败状态重试；工作区 Agent/Squad 的 mention 动作进入聊天输入 | native run/session 状态；运行刷新与定义保存不同。新定义是否影响已运行任务需另验收，默认仅新启动任务重新加载 | 用户观察和介入优先复用；消息工具送达、恢复和 CLI Team 是否映射这里未验证 |
| Desktop GUI | 官方说明与 Web Shell 共用界面，应用图标打开 | 具体安装版内置 daemon、表单能力及保存配置根未实机确认 | 可候选复用上述 UI，不能凭共享源码宣布安装版验收 |
| VS Code Companion 0.29.0 GUI | VS Code >=1.96.0，Qwen 图标侧栏、聊天、修改查看、多会话 | 嵌入 Web Shell，但 sidebar=false，隐藏 agents/extensions/settings/tasks 等命令入口；各编辑页是否可达未确认 | 仅确认 IDE 会话 GUI；不把聊天面板/编辑文件等同 Agent/Team 表单，运行适配后续阶段 |
| CLI v0.29.0 TUI / 文本编辑 | `/agents create`、`/agents manage`；固定 tag 中仍存在 Ink 向导、工具选择和 Open in editor | user/project native Agent 文件；manager 保存刷新缓存；扩展 Agent 不允许更新 | 只作无 GUI 时的后备。外部文本编辑是高级入口，模型生成是对话辅助，二者均不称 GUI |

原生 Agent 的[表单字段](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/web-shell/client/components/agents/AgentCreatePage.tsx)、[作用域与只读判断](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/web-shell/client/components/agents/agents-manager-logic.ts)、[保存/回读/事件](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/cli/src/serve/workspace-agents.ts)、[agentsVersion 自动刷新](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/web-shell/client/daemon/workspace/hooks/useDaemonAgents.ts)均已查证。源码明确可能“文件已保存但 reload 失败”，所以 UI 成功提示或文件写入都不能单独证明当前运行已应用。Squad 的[请求字段](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/web-shell/client/components/workspace-agents/threads-api.ts)、[保存路由](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/cli/src/serve/routes/session-agent-squads.ts)、[刷新逻辑](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/web-shell/client/components/workspace-agents/agents-route.tsx)也已查证；只调查源码，不读取/修改其私有 store。

## 编辑源和同步边界

当前唯一 CrewBee 编辑源仍是源 Team（manifest/policy/profile）和 binding；生成 extension 是只读投影。原生 GUI 保存的是 native Agent/Squad，并不会回写 CrewBee。扩展 Agent 没有可直接编辑的官方 GUI 按钮；没有查到“一键从扩展复制为可编辑 Team”或 CrewBee 专用导入导出。不能教用户同名覆盖后声称仍由同一 Team 精确管理。

2026-11-29 静默续验已执行官方 UI helper 的可修改性判定，并复核 native manager 的解析优先级；Extension 不可写、Project/User 可写，项目同名副本优先于 extension。**现有单向投影的 GUI 副本集成暂缓**：它会形成源 Team 与 native 副本两处编辑源，本原型没有回写/合并机制。真实宿主因完整包获取超时仍待验证；暂缓判断依据是当前编辑合同缺口，不是环境故障。下一次仅按 [原生 API 前置](native-api-preflight.md) 在隐藏进程/独立配置根检查保存和重载，GUI 仍待用户安排。

普通用户的目标路径优先顺序是：官方 GUI 的可编辑 Agent/Squad → 官方允许的界面扩展（本次未找到 CrewBee 可挂接的稳定表单扩展协议）→ 原生向导/对话辅助并审阅 → 高级文件编辑。**这是一项待完成的体验目标，不是已经交付的功能。** 在往返机制证明前，可直接用 Qwen GUI 管理 native 工作方式；不额外强迫用户采用 CrewBee 导出链。

下一次最小实验可在隔离工作区从样板建立一个独立、不同名的 native Agent 草稿，通过官方 GUI 定制和保存；没有已确认的复制按钮时用 Create 表单，不杜撰复制功能。此草稿以 native GUI 为编辑源，明确标记为尚未导入 CrewBee，不能被下一次投影覆盖。只经官方文件格式或已确认的公开接口读取用户选择的导出内容；目前没有实现导入器，不调用 GUI 内部路由冒充稳定第三方 API。

若未来增加显式导入，必须先展示字段级差异与损失：description/tools 等有明确映射；原生 systemPrompt 是整段投影，不能无损拆回 persona、responsibility、Team policy；不可逆内容先保存为独立候选/附件而非替换结构化源。未支持的 Team workflow、审查门槛、消息边、版本和扩展字段留在 CrewBee 原件；不得经 native serializer 过一遍再宣称完整保留。原生 Squad 的 Leader/成员选择也不能自动覆盖源 Team 的审核策略。

并发编辑/升级规则（设计，尚无同步代码）：记录基线的源 hash、投影 hash、native 身份/作用域和版本；重新读取后进行三方差异比较。源和 native 两边都改动时停止回写，让用户选合并结果或保留分支。未查得通用 ETag/版本条件写保证，不以“读后立即写”假装原子冲突保护。现有打包脚本只保证新输出目录与拒绝覆盖，**不检查真实宿主是否被 GUI 改过**；后续更新前必须另验收。当前完全不自动覆盖 native 文件，保留用户改动和旧包。

## 最小 UI 往返验收（尚未执行）

| 步骤 | 要验证的实际结果 | 当前状态 |
| --- | --- | --- |
| 从模板创建/复制 | 用 GUI Create 建立不同名 native 草稿；完整 Team 模板导入需另有协议 | 原生字段可创建的源码证据；CrewBee 模板导入未实现 |
| 原生 UI 定制 | 修改职责、工具；Squad 可改 Leader/成员/role；缺失 Team 策略不丢弃 | 未实机操作；扩展 Agent 原地编辑不适用 |
| 保存 | 明确 workspace/global、保存错误和 reload 错误；重开界面一致 | 有源码路径，未验收 |
| 精确加载 | 新任务选中正确来源/id，读回权限/指令一致，排除同名覆盖 | 未验收；不能仅查看生成文件 |
| 再编辑与升级 | native 修改被保留，Team 未映射字段仍在源；有冲突时不覆盖 | 导入/差异桥接未实现，当前不能宣称闭环完成 |

成功判据是减少用户维护负担且保留完整 Team 语义，不是表单存在。如果需要双份手工维护或频繁猜测 prompt 逆转换，保持后续阶段；不因此建设独立 Studio。

## 当前原型的高级/后备路径

以下表格仅描述现有脚本切片，不是普通用户默认交互设计。

| 阶段 | 人类入口与行为 | 当前完成度 |
| --- | --- | --- |
| 发现 | 阅读 `integrations/qwen-code/teams/inspection-team/README.md` | 有一个检查 Team 样板；没有 Team 商店 |
| 复制定制 | 把完整 Team 目录复制到自己的资产库；改 manifest/policy/*.agent.md；单独维护 binding | 通用 loader 回读定制结果已测试 |
| 存储管理 | 资产库由用户自行版本管理；改 Team id 时同步 canonical readOnlyMembers；保留旧版本 | 不代替用户提交；没有新增数据库 |
| 生成 | 运行 build 和 package，给全新输出目录 | 不覆盖源资产、已有输出或真实宿主配置 |
| 安装 | 检查包内清单后 `qwen extensions install <extension目录>`；本地开发可 `qwen extensions link <目录>` | 官方路径，真机加载待验收 |
| 启用 | 当前会话环境启用 `QWEN_CODE_ENABLE_AGENT_TEAM=1` 或用户自行编辑 experimental.agentTeam 后重启 | 脚本不写 settings，不启用 yolo |
| 选择运行 | `/crewbee:inspection-team <问题>`；主会话扮演 formal Leader，成员使用确切 canonical id | 命令文件已生成；实际菜单/模型调度待验收 |
| 检查冲突 | 优先 Web Shell Plugins → Agents 检查来源；CLI `/agents manage` 为 TUI 后备 | 不能仅凭文件生成证明实际选中正确 Agent |
| 观察介入 | 原生 Agent View、工具调用/审批和主会话补充要求；Owner 通过 send_message 转交 | 未实现额外观察 UI，真机交互待验收 |
| 审核 | 两位调查员报告后，再启动独立 Reviewer，对照源文件审核 | 调用契约已测试；真实模型审核未执行 |
| 升级回滚 | 新版本源资产重新生成到新目录，审阅哈希和文件差异，手动卸载/安装选定版本；保留旧归档 | 不自动覆盖手工修改，不声称原子热更新 |

生成内容与源资产分离：extension 仅含原生 manifest、成员 Markdown、显式选用的 Team 命令、投影契约及校验和。没有全局 `QWEN.md` 注入，因此选用一支 Team 不需要把全部 Team 指令常驻每次请求。Source hash 覆盖规范化 Team 和 binding，记录内容身份而不携带本机私有路径。

Team 的 mission、scope、workflow、member guidance、policy 和 agent prompt 均进入运行投影。Leader 在主会话获得 Team 行为约定；slash command 不能强制修改主会话工具权限，故 binding 明确要求 `leaderPolicy: prompt-only`。成员以非空工具 allowlist 和 read_only 调用收紧访问。未映射的工具、参数级/ask 权限、runtime hooks/skills/MCP/memory/instructions、模型预设均拒绝导出，不能误报现有 Coding Team 无损兼容。

本原型不自动选择未声明的 generic agent，不在 Agent Team 缺失时静默退化，不将命令提示看作协作运行时保证。用户若只需一次性调查，优先使用原生 `/coordinate`；只有需要持续维护 Team 资产时才值得承受导出步骤。
