# 用户路径与实现边界

CLI、VS Code 为有限验证；云端为后续阶段。2026-11-28 补充原生 UI 优先设计：普通用户应优先使用宿主管理界面、可用的编辑控件和对话辅助，文件格式是存储合同。下文明确区分已有能力、候选路径和开发者后备命令；没有宣称完整 Team UI 已交付。

## Team 资产

编辑源是自有 Team 目录的 manifest、policy、Agent profiles 和 README。普通用户的候选路径是在 VS Code 原生聊天中说明“基于示例创建我的 Team、修改职责/审查要求”，由 Agent 提出源资产改动，用户用原生 diff 审阅后保存。该对话辅助路径尚未真机验收，也不是新建了 Team 表单。熟悉格式的用户仍可直接复制 `integrations/copilot-cli/teams/copilot-demo-team/` 并编辑文件，作为高级/后备入口。成员引用由公共 normalizer 统一为 canonical ID；正文需符合 `##` 段落合同。

`cli.json` / `vscode.json` / `cloud.json` 是不同客户端绑定。`acceptAdvisoryBoundaries: true` 明确承认审批、完成标准及部分通信关系不能强制。缺失此项会拒绝生成。未知工具、skills/memory/MCP/instructions/hooks、pattern/ask 权限和未映射模型都会报错。模型仅显式映射，不探测账户、不设用户默认值。

## 原生 UI 能力与资产往返

客户端记录：CLI 以 1.0.117 为原实验基线；VS Code 本机只读版本检查为 1.147.0 x64（commit `8a14f0cc1b08d531eb83255ea3764ae22aa932b5`），官方 1.148.0 已于 11-25 发布。以下界面依据 11-28 官方文档快照，不保证本机 1.147.0 具备全部当前文档功能；GitHub 云端没有可固定的客户端版本。**本轮没有打开 GUI、修改宿主配置或做保存/加载真机验收。**

| 客户端/界面类型 | ①发现、安装、选择 | ②单 Agent 创建、编辑与字段 | ③完整 Team/Leader/协作/审核管理 | ④运行观察、消息与介入 | 保存、刷新及往返 |
| --- | --- | --- | --- | --- | --- |
| VS Code Copilot harness；原生 GUI 管理 + inline/文件文本编辑 | Chat: Open Customizations；Plugins 的 Browse/Install 或 Install Plugin from Source；选定 Session Target 后用 Agent dropdown | Agents → New Agent → Workspace/User；有来源、语法/诊断支持。单 Agent 的 name、description、tools、model、正文及其他受支持字段；并未核实这些都有无代码表单 | 所查官方文档未提供 CrewBee Team 图、formal leader、成员关系和审核策略的完整表单。Local 的 agents/handoffs 也不能充作 Copilot Team 编辑器 | 父聊天的子任务指示器/Open Subagent；Agents window 可并排查看；子 Agent 查看区只读，后续要求送主聊天，不声称可直接向子窗口发消息 | Workspace 为 .github/agents，User 为宿主用户 Agent 目录；保存后核对来源并在新 Copilot 会话验证。未证明存量会话热刷新。可复用文件/插件，不存在已验证的 CrewBee 回写 |
| Copilot CLI；终端 TUI/向导、可选对话生成，无 CLI 原生 GUI 证据 | /plugin 管理；/agent 选择；不能称图形化 Team 管理器 | **/agent → N**；选择 Project/User，再选对话生成或手动向导；名称、说明、行为指令、工具选择。不是旧 /agents 命令 | 向导生成单个 native profile，不创建 CrewBee manifest/policy 或 Team 关系 | /tasks 查看/终止，主会话输入介入；list_agents/write_agent 是模型工具，不是人类图形消息面板 | Project .github/agents；User ~/.copilot/agents；官方要求重启加载新 Agent。本地插件修改后重新安装；生成预览中所作修改不会回写最终 Agent 文件 |
| GitHub.com 云端；Web GUI 入口 + 仓库文件编辑 | Agents/Task 选仓库、分支、Agent；不是 CLI 插件面板 | Create an agent 打开 .github/agents/my-agent.agent.md 模板；配置名称、说明、tools、prompt 等，核心仍是文件编辑 | 未找到完整 CrewBee Team 编辑器或 Team 导入入口；单 Agent dropdown/PR 工作流不等于多成员编排设计器 | 原生 session/PR 查看及主任务后续反馈；未查证具有 CLI 同等的成员消息 GUI | 官方流程要求提交并合入默认分支，必要时刷新页面后选择；组织/企业共享另有作用域。本轮不提交、不启动云任务 |

官方依据：[VS Code 管理编辑器](https://code.visualstudio.com/docs/agent-customization/overview)、[插件管理](https://code.visualstudio.com/docs/agent-customization/agent-plugins)、[单 Agent 创建](https://code.visualstudio.com/docs/agent-customization/custom-agents)、[子 Agent 观察](https://code.visualstudio.com/docs/agents/run/subagents)、[CLI 向导](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/create-custom-agents-for-cli)、[云端创建与刷新](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/create-custom-agents)。字段可编辑、被编辑器接受与运行时生效是三件事，具体转换限制见 research.md。

### 编辑源和单向边界

1. **CrewBee 管理模式**：自有 Team 源是唯一编辑源；原生 UI 负责发现、安装、选择和运行观察。让对话助手修改源文件并审阅差异，而非让 native Agent 编辑器改生成正文。当前只有“源 → 投影”，没有“native profile → 完整 Team”导入器。公共格式中的 Leader、工作流、策略、未知扩展字段不能从扁平 prompt 反向可靠恢复。
2. **原生 UI 定制模式**：若用户需要直接用 Agent Customizations 修改某个角色，先创建独立用户/工作区 native profile，使用新文件 ID，并保留来源版本和原始投影副本；这是用户维护的分叉，不再宣称与 CrewBee 自动同步。不要改插件安装缓存或创建同 ID 高优先级覆盖。此分叉/来源登记是操作约定，当前未实现一键复制功能。
3. **回收定制**：所查官方文档只有文件/插件共享以及原生格式迁移，没有可将 CrewBee Team 无损导入导出或 UI 改动回写 Team 的官方机制。用户可用原生 diff 比较“上次投影、当前 native 文件、新版候选”，再通过对话辅助把选中的语义修改应用于 Team 源，经公共校验后重新生成；不直接解析 prompt 重建源。这是显式审阅流程，尚无自动三方合并或同步状态 UI。
4. **保护和冲突**：现有打包器只写全新目录，拒绝合并覆盖既有输出；原始源保留。sourceDigest 仅标记输入快照，不能自动发现后来 UI 改动。升级前如果 native 文件偏离基线或源版本变化，必须停止自动替换，展示差异并由用户决定；这项自动冲突检测尚未实现。不得把旧投影回灌覆盖新源，遇到未知字段保留原文件并提示，不能通过重新序列化已知字段悄悄删除内容。
5. **升级/回滚**：保留旧源、旧投影、用户 native 分叉和新版候选，分别校验；原生插件更新可能替换受管理组件，因此定制必须留在自有源或独立 native profile。回滚选择旧快照而非清理用户分叉。当前脚本不负责宿主安装或升级，不能宣称原生插件更新已保证定制保留。

### 最小 UI 补充的选择顺序

先复用现有 Agent Customizations 的管理/验证控件，再评估官方扩展机制。VS Code [CustomTextEditorProvider](https://code.visualstudio.com/api/extension-guides/custom-editors) 允许用 webview 提供文件的可视编辑视图、通过 TextDocument 编辑和保存；它是通用扩展 API，不是已确认可向 Agent Customizations 注入 Team 页签的接口。

若真实用户实验显示 Team 源编辑是主要阻力，候选最小补充为 VS Code 内的 Team 源编辑视图：模板摘要、Leader/成员选择、角色职责与审查要求、能力兑现提示，底层直接编辑唯一源并利用原生 diff/保存。须保留未知字段和检查文档版本冲突，再决定实现；本轮不创建扩展，不另建 Studio。暂时缺少合理表单时可用宿主对话辅助，但不能将其宣传成完整无代码体验。

### 补充验收路径（全部待实际操作）

| 步骤 | 用户动作与判据 | 当前缺口 |
| --- | --- | --- |
| 模板创建/复制 | 在原生聊天提出基于模板建立独立 Team，审阅新增资产；原 Team 不变 | 没有原生“复制 CrewBee Team”按钮，属于候选辅助流程 |
| UI 定制 | 单 Agent 原生 UI 可改字段；完整 Team 通过源编辑辅助。修改一个职责、一条 Reviewer 要求和一个工具限制 | native profile 编辑后不自动成为 CrewBee 源；必须选定管理模式 |
| 保存 | 确认真实文件/作用域、sourceDigest 对应源；保留未知字段 | 需真机核对文件与界面，不以点击 Save 视为已加载 |
| 精确加载 | 新会话选预期来源的 Leader；查看具体子 Agent 的职责和实际工具，排除同名遮蔽 | CLI 重启/重装、VS Code 会话刷新、云端默认分支刷新分别验收 |
| 再编辑与升级 | 再改 Reviewer，同时准备新版模板；原生 diff 能显示双方变化，定制不丢失，冲突不得自动覆盖 | 自动版本冲突检测/三方合并未实现；本地新目录输出不能替代此验收 |

通过上述链路且能减少手动维护成本，才提升 UI 集成优先级。当前继续“有限验证”；不能因宿主有 Agent 管理页就宣布 CrewBee Team UI 可用。

## CLI 开发者验证与高级后备入口

1. 开发者从仓库执行 package.mjs，传 Team 源、绑定、预览版本。输出到全新隔离目录；不会写 ~/.copilot 或覆盖既有目录。
2. 首先检查 `crewbee-contract.json`：Team ID/version、sourceDigest、formal leader、工具和委派目标、限制。包内 README 给出预览命令。
3. 用包内 `launch.mjs "任务" "证据目录"` 看原生启动参数；加 `--execute` 才启动 CLI。启动器使用 `--plugin-dir`、`--agent`、`--fleet -i`，保留交互审批，不设置 allow-all。Windows 可用 `CREWBEE_COPILOT_EXECUTABLE` 指向原生 exe。
4. 在目标工作目录运行包内 `launch.mjs --check`。它校验清单、合同、角色文件名和 hook 所需文件，按标准本地位置检查用户与项目的同名 Markdown 文件。`--execute` 在启动前运行同一检查，有冲突则停止。随后在 Copilot 确认 /agent 来源、hook 加载及工具集。启动器无法证明宿主最终选中哪个插件，也未覆盖已安装插件之间的同名或运行时新增来源。
5. Leader 将两个独立调查交给 Explorer/Analyst；用原生 read_agent/list_agents 跟踪。用户在 /tasks 观察，必要时终止子任务；在主会话补充约束。保留初始 Leader，不在受 guard 约束的运行中切换入口。
6. 第三个 Reviewer 收到两份结果，检查证据；Owner 交付事实、未验证项和审查结论。并行、消息和审查由原生任务证据证明。
7. 想长期使用时可由用户运行 `copilot plugin install PATH`，在 /plugin 管理。普通安装不自动启用 CrewBee guard；guard 依赖启动器绑定环境。升级本地插件需重新安装新快照；回滚重新安装旧快照。卸载用原生 plugin uninstall。

上述 CLI 管理入口依据 [官方安装指南](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/plugins-finding-installing)，启动及交互依据 research.md 的官方参考。适配器不自动安装或卸载用户配置。

## VS Code Copilot harness

### 当前验证方式与待安排 GUI 验证（2026-11-29）

本轮静默核查已确认最近列表来自未隔离的 application shared storage；后续试验必须增加 shared-data-dir，使用全新三个根，旧实例不得登录。配置历史隔离与账户/凭据隔离分别验收，后者不能由路径参数推定。具体条件、版本漂移及用户信任/登录步骤见 [隔离核查](isolation-followup.md)。当前 prepare-ui-probe.mjs 只准备文件并打印启动参数，不启动 UI。

新增的 upgrade-audit.mjs 为 G5 提供只读文件级差异与冲突报告，可保留未知字段原文；不执行合并/替换，不提供原生 UI 回写。此前“自动冲突检测尚未实现”指宿主集成、源/投影语义合并与无人值守升级仍缺失，不能把此离线工具当成上述能力已完成。

原生 UI 定制仍是产品目标；当前用户正在使用电脑，研究优先采用官方文档、公开源码/API、配置 schema、示例与已有公开截图/视频。不得主动打开或切换可见窗口、点击输入、抢焦点、盘点窗口或巡查截图，也不关闭已有窗口。静默 CLI/隔离测试可继续，必要后台进程使用隐藏窗口。下列操作仅在用户明确安排时间及授权后进行；登录可用或工作区已信任本身不构成恢复 UI 操作授权。

| 项目 | 待安排的最小 GUI 操作 | 必须保留的实际证据 |
| --- | --- | --- |
| G1/G2 发现与定制 | 核对实验隔离；用户完成登录/信任后，Open Customizations → Agents，核对四个角色，再在独立 native 分叉中改一项角色字段并保存 | 客户端版本、角色来源、实际编辑控件/字段、保存位置和文件差异；分叉不冒充 CrewBee 源回写 |
| G3 精确加载与执行 | 新会话选择来源明确的 Leader，输入只读调查任务；两个独立成员交接给 Reviewer | 独特角色值、来源/version/digest、实际子任务与消息、独立审查结果；不能只看生成文件 |
| G4 修改后重载 | 通过可用原生编辑或对话辅助改角色内容和 Team 源规则，审阅投影差异；按官方机制刷新/新建会话 | 新旧值、源/副本关联、刷新动作、实际执行采用新值 |
| G5 升级与回滚 | 在隔离源和投影中比较 v1 定制与 v2 默认值，显式处理冲突并重载，再选旧快照回滚 | 用户改动、未知字段、原文保留；冲突呈现和重载/回滚后的真实行为。自动冲突处理尚未实现，不能预判通过 |
| G6 原生对照 | 同一任务分别直接用 native profiles 和 CrewBee 投影执行，记录实际操作 | 两条路径的步骤、重复修改点、维护负担和结果质量；当前仅有流程推演 |

这些项目均为“待安排 GUI 验证”，不会为了补齐表格主动操作用户电脑。资料研究与源码确认应独立标注来源和版本，不能升级为以上实机验收结论。

生成 `.github/agents/*.agent.md` 候选，先审阅，再由用户放入目标仓库，属于当前开发者后备方式。普通用户优先使用上文原生插件管理与 Agent Customizations；此处 native profile 是投影或明确分叉，不是 CrewBee 源。用 Session Target 选择 Copilot，然后在 Agent dropdown 选择 Leader；核对来源。不要以 Local Agent handoffs 按钮作为 Copilot 工作流。成员可从 picker 隐藏，仍可接受委派。观察子任务及 diff，用户保留审批和最终验收。

此导出没有 runtime guard，没有把 CLI hooks/strict-tools-list 假定为 IDE 转换后生效；IDE 的 Team 关系是提示约束。2026-11-28 已将投影放入一次性实验工作区并打开真实 VS Code 1.147.0；看到了 Open Customizations 入口，但登录欢迎层和 Restricted Mode 阻断后续角色验证。未复制到用户项目，未通过 GUI 编辑/加载验收。具体证据见 [实验记录](native-ui-experiment.md)，入口依据 [VS Code 官方自定义 Agent 指南](https://code.visualstudio.com/docs/agent-customization/custom-agents)。

## GitHub 云端

仅保留独立 tools aliases 与字段投影候选。将来用户审阅并提交到目标仓库后，在 GitHub Task/Issue 选择器选 Agent，跟踪 session 和 PR，提出修改并人工审核。这里没有 CLI 插件安装步骤，也不假定 /fleet、成员 mailbox 或实时介入协议存在。需要远端写入和消费授权，当前不执行。重启前必须证明 Team 相比单个 cloud Agent 有持续收益。
