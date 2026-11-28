# Antigravity 调研与适配价值判断

检索日期：2026-11-28。对象确认：Google Antigravity；不是同名第三方项目。结论：**App / CLI 有限验证；IDE、SDK、云端接入留待后续阶段。** 本结论遵循总协作约定新增的价值优先级，高于最初全面开发要求。

## 用户场景与原生基线

目标用户是已经维护 CrewBee Team 的开发者：同一专项审查方法要在 OpenCode 与 Antigravity 之间复用，职责、检查项和交付要求一起更新。不是为所有 Antigravity 用户增加另一套 Team 配置。

只用原生能力，用户已经可以维护 Markdown Agent、Skills、Rules，打包版本化插件，通过 App 管理界面或 CLI 选用；原生并行子会话和消息机制能够完成多人协作。`/teamwork` 已有编排和独立审核，`/swarm` 也覆盖协同工作。因此“支持更多 Agent”“有插件”本身都不是 CrewBee 的新增价值。[原生插件](https://antigravity.google/docs/plugins/)、[Subagents](https://antigravity.google/docs/subagents/)、[Teamwork](https://antigravity.google/docs/teamwork/)

## 可验证增益与成本

| 项目 | 本轮证据 | 尚未证明 |
| --- | --- | --- |
| 复用现有 Team 定义 | 直接调用公共文件 loader、ID normalizer、validator 和 renderer；不重新定义源 schema | 用户是否愿意承担导出步骤 |
| 修改可以追溯到运行投影 | 源语义 SHA-256、逐文件 hashes；定制内容进入指定 Agent 的契约测试通过 | 宿主是否精确应用到实际会话 |
| 转换损失可解释 | 未知工具、细粒度权限、模型绑定、缺失成员明确拒绝 | 是否能覆盖真实 Coding Team 中足够多的能力 |
| 审核职责与工具分离 | 独立 Reviewer 原生定义，无编辑、shell、MCP、委派工具 | 宿主对这些字段的真实执行、越权尝试结果 |

目前不能直接导出带 OpenCode 专有工具/权限/模型绑定的完整内置 Coding Team。为了凑通路而删除这些约束会损害 Team 精确应用目标。本轮限定一个只读 Audit Team，验证资产转换与产物完整性，不把它描述成完整 Coding 适配。

已有原生用户可能从直接写插件获得更低成本；只有跨宿主复用与审查方法维护成本显著下降时，CrewBee 才值得扩大投入。当前多一次打包、插件安装与名称冲突检查，并且缺少真机证据，故不评级为“优先推进”。

## 官方能力证据

| 来源 | 已核实事实 / 客户端 | 对本适配的意义 |
| --- | --- | --- |
| [Changelog](https://antigravity.google/docs/changelog/) | App 2.36.0，2026-11-27；CLI 1.5.16，2026-11-24；渐进发布 | 文档基线，不是本机实测版本或最低兼容版本 |
| [Build plugins](https://antigravity.google/docs/build-plugins/) | plugin.json、agents 目录、工具 allowlist、主/子角色、MCP 继承控制；本地验证与安装命令 | 原生文件插件，无需增加运行时或 VS Code 扩展 |
| [Subagents](https://antigravity.google/docs/subagents/) | 独立上下文、并行启动、会话 ID 消息、原生状态/终止，CLI `/agents` | 调度、传输和 UI 由宿主承担 |
| [Hooks](https://antigravity.google/docs/hooks/) | 列出原生工具名、invoke_subagent 的 Subagents 参数、send_message 的 Recipient/Message 参数；hook 输入含 conversationId，未列出可信角色绑定；hook 执行错误会放行 | 不根据宣传编造会话 API；不虚构可强制的 Team 边界 |
| [Plugins](https://antigravity.google/docs/plugins/) | App Customizations 的 Installed 页面；CLI `/plugin` 与 `agy plugin`；项目/全局插件目录 | 可以沿原生入口安装、发现与管理 |
| [Skills](https://antigravity.google/docs/skills/) | 当前 `.agents/skills` 与旧 `.agent/skills` 兼容 | 可以后续绑定技能；本轮未处理外部技能依赖 |
| [Teamwork](https://antigravity.google/docs/teamwork/) | 付费方案上的原生多角色工作方式及独立验证 | 有明显功能重合，不能声称 CrewBee 发明协作能力 |
| [SDK](https://antigravity.google/docs/sdk/overview/) | 官方 Python SDK 支持创建独立 Agent 运行时；另有云 API 链接 | 不等于可操纵已有 App 会话；本轮不采用、不调用 |

官方不同页面的 tools 默认值和 model tier 列表存在表达差异。实现显式输出工具列表、使用 `inherit`，不依赖这些默认值。`commandExecutionPolicy: off` 的目的为关闭自动执行，不应解释成完全禁止 shell；只读角色直接不提供 shell 工具。

## 本地事实、推断与未知

- 事实：Windows、Node v24.13.1；PATH 查找未发现 `agy` / `antigravity`。后续闭环轮次已通过安装元数据及实际窗口确认 App 2.36.0 正在运行；GUI 输入状态异常，尚未验证实验插件发现。未查找登录凭据，未安装宿主，未运行模型；详见 status.md。
- 事实：本轮离线契约、类型、打包往返验证完成，见 status.md。
- 推断：原生插件能承载 Team 投影；需真机检验字段、名称空间、继承和重新加载行为。
- 未知：实际账号/区域可用性、管理员策略、App 与 IDE 上字段兼容程度，原生后台消息和只读边界是否按文档工作。
- 明确不主张：完整协作验收已通过、任意 Team 可无损运行、强制角色路由、MCP 可管理会话。

## 有限实验及升级判据

离线实验已解除“能否复用核心而不新建 schema/运行时”的不确定性。剩余最小实验须先按 design.md 验证普通用户的模板复制、可用 UI/对话辅助定制、保存与再编辑保真；再由有权限的操作者在已安装且获准运行模型的宿主上校验并安装生成包，运行两个独立只读成员和一个 Reviewer，记录实际会话 ID、时间重叠、定向消息、人工介入与取消恢复。CLI 工具验收不能替代 GUI 用户路径验收。

成功条件：四个角色准确发现、定制精确生效、两成员确有执行重叠、返回结果和审核有独立会话证据，Reviewer 无法直接写入或执行命令；用户能从原生界面找到并继续/停止任务。再用同一任务与原生手写插件比较维护步骤，证实复用价值后才增加 CI/CD 与内置 Coding Team 支持。

失败/停止条件：角色字段不生效、只读角色获得写工具、安装必须依赖未公开接口、定制频繁丢失，或用户维护成本不低于原生插件；此时下调为“后续阶段”。IDE/SDK/云端仅在有明确专属用户场景时重启。

## 仓库复用证据

适用贡献/发布文档已阅读；`docs/architecture.md` 不存在，实际架构在 `docs/internal/architecture.md`。代码入口：`src/agent-teams/filesystem.ts`、`canonical-agent-id.ts`、`validation.ts`、`src/runtime/team-library-projection.ts`、`src/normalize/build-agent-prompt-document.ts`、`build-team-prompt-document.ts`、`src/render/prompt-document-renderer.ts`。OpenCode 的 prompt-builder 有专属工具指引，不直接复用。默认库的 OpenCode 配置路径不用于此原型，避免读取或改写用户全局配置。

## 2026-11-28 补充：原生 GUI 与 authoring 核验

结论仍为有限验证。新增 UI 要求使“用户维护成本”成为正式升级判据；目前不是完整 Team 编辑产品。具体版本、四类 UI 能力、作用域、刷新及往返协议见 design.md 的表格。

- [Customization discovery](https://antigravity.google/docs/customization-discovery/) 明确 App 项目设置的加载清单与来源检查。它证明的是发现和检查，不证明可创建/编辑完整 Team。App 打开相关页面时刷新列表；页面关于逐轮更新的承诺针对 Rules/Skills，不能推广至活动 Agent。
- [当前 /agents](https://antigravity.google/docs/cli/commands/agents/) 是 TUI 选择/监控面板。创建段落给出原生文件位置和写文件示例；没有据此推导出表单创建向导。重开面板可发现新增角色，活动会话换角色会 fork。
- [Subagents](https://antigravity.google/docs/subagents/)、[Build plugins](https://antigravity.google/docs/build-plugins/) 给出持久文件字段和会话级 define_subagent 工具。本轮未找到官方单 Agent 结构化 GUI 编辑表单，也未找到完整 Team/Leader/关系/审核策略 GUI 的字段及保存合同。这是调查缺口，不是断言所有客户端绝对不存在。
- [MCP Apps](https://antigravity.google/docs/mcp-apps/) 提供官方嵌入 UI 机制，App v2.34.0+ 可用；CLI/IDE 仍是纯文本工具。可考虑日后的局部编辑表单，但需要实现和验证资产保存/冲突协议，不能称为原生现成功能。本轮不开发。
- [自定义命令](https://antigravity.google/docs/commands/agy-customizations/) 支持对话辅助原生配置；不自动支持 CrewBee 完整 Team，也不等于 GUI。没有合适表单时，用自然语言定制与可审阅差异降低文件编辑负担，暂不承诺已自动化。
- [Settings](https://antigravity.google/docs/settings/) 说明 App 的 Software Engineering / Knowledge Work 布局影响组件可见性；验收必须记录布局。独立 IDE 基线为 2.8.0，2026-11-19，见 [Changelog](https://antigravity.google/docs/changelog/)；未在 IDE 真机验证。

已查页面没有提供 CrewBee Team 的官方双向导入导出合同。当前保留原始资产，单向生成新插件目录；不从宿主 UI 或规范化快照覆盖源文件。未知字段、人工修改、同名不同版本及并发编辑必须保留并显式解决，不读取宿主私有数据库。本轮没有因 UI 诉求新增通用运行时或 Studio。
