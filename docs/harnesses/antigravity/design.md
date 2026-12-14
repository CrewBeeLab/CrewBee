# 有限验证：用户路径与资产边界

状态：2026-11-28，按“原生 UI 优先”要求修订。App / CLI 仍为有限验证，真实操作待验证。**资产文件是存储格式，手改文件不是普通用户的默认定制体验。** 已有原型只是开发者导出入口；尚未交付普通用户的 Team 编辑闭环，不增加独立 Studio。

## 原生 UI 能力与资产往返

文档基线：App 2.36.0（2026-11-27）、CLI 1.5.16（2026-11-24）、独立 IDE 2.8.0（2026-11-19），来自 [Changelog](https://antigravity.google/docs/changelog/)。以下能力表以官方文档为依据。Windows CLI 1.5.20 已通过严格校验和隔离用户目录的插件与 Agent 发现；App 2.36.0 仅观察过部分控件。原生定制与执行闭环均待验证。详见 [状态](status.md)。

| 客户端 / 能力 | 真实入口与可操作字段 | 保存作用域、刷新、导出 / 回写 | 判定与来源 |
| --- | --- | --- | --- |
| App GUI：发现、安装、选择 | 左栏 Customizations → Marketplace，卡片 Add/+；Installed → 插件 ⋮ 可启停/卸载，详情显示组件；主 Agent 由聊天 agent selector 选择 | 本地目录支持项目 `.agents/plugins/` 和个人 `~/.gemini/config/plugins/`；GUI 市场安装可同步到 CLI。打开 Customizations 时刷新列表；市场安装的底层持久化格式不作为本适配接口 | 管理/选择可复用；插件详情 Agents 标签是组件展示，不据此假定编辑表单或启动按钮。[Plugins](https://antigravity.google/docs/plugins/)、[Marketplace](https://antigravity.google/docs/marketplace/) |
| App GUI：加载与来源检查 | Settings → Projects → 项目（必要时 Show All）→ Customizations，显示 Skills/Rules/Plugins/Custom Agents；左栏 Installed 可查看来源 | 项目/全局来源标签与清单，打开页面刷新；不是修改 Team 的保存接口 | 可核对加载结果，不是完整 Team 编辑器。[Discovery](https://antigravity.google/docs/customization-discovery/) |
| App GUI：单 Agent 创建/编辑 | 尚未在已查官方页面核实结构化创建/编辑表单。原生格式支持 name、description、Markdown 职责、model、tools、skills、mainAgent/subagent、执行策略与继承开关 | 原生 Agent 文件可放项目 `.agents/agents/`、个人 `~/.gemini/config/agents/` 或插件 `agents/`；未查得 GUI 表单的保存/导出契约。列表刷新不证明活动 Agent 指令热更新 | 不把文件字段写成 UI 字段；define_subagent 是会话工具，也不是人类持久化 GUI。[Subagents](https://antigravity.google/docs/subagents/)、[Build plugins](https://antigravity.google/docs/build-plugins/) |
| App GUI：完整 Team 管理 | 未核实可编辑 Team 名称、Leader、成员关系、通信路由、工作流及审核策略的原生表单。`/teamwork` 是对话式范围澄清与执行，不是可复用 CrewBee Team 图形编辑器 | 未查得 CrewBee Team 或等价完整 Team 的官方导入导出/回写契约 | 这是当前用户体验缺口，不用任务面板或角色选择器代替。[Teamwork](https://antigravity.google/docs/teamwork/) |
| App GUI：运行观察/消息/介入 | Overview 中的子 Agent 与后台任务；子会话可在 side panel 打开，输入补充消息，Stop Subagent 取消；可用 Split 并排观察会话 | 操作影响宿主运行会话，不保存成 Team 定义；Killed 不可唤醒，新任务需新会话交接 | 可复用的运行管理 UI；工作记录导出与资产回写是不同问题。[Side panel](https://antigravity.google/docs/side-panel/)、[Subagents](https://antigravity.google/docs/subagents/) |
| CLI TUI：发现、选择、运行 | `/plugin` 管理插件，`/agents` 的 Available Agents 选择；Subagents 查看状态、Enter 详情、K 终止、A/D 审批 | 重开 `/agents` 会发现新增原生文件；活动会话切换 Agent 会 fork，空会话则新建；不是 Team 版本编辑 | 当前“Create New Agents”只显示文件位置，不是创建向导。不能继承旧版向导假设。[当前 /agents 文档](https://antigravity.google/docs/cli/commands/agents/) |
| App / CLI / IDE：对话辅助，非表单 GUI | `/agy-customizations` 加载官方格式指南后接受自然语言定制请求；人类审阅生成改动 | 原生配置生成必须区分源 Team 与宿主投影；命令本身不认识 CrewBee schema，也不提供同步保证 | 当没有可用表单时的辅助路径，尚未做 CrewBee 专用向导。[命令说明](https://antigravity.google/docs/commands/agy-customizations/) |
| 独立 IDE GUI / 文本编辑 | Agent side panel 的 Customizations 下拉可检查插件组件；编辑 `.md` 是代码/文本编辑，不是 Agent 表单。完整 Team authoring 未核实 | 本地项目/个人插件目录；IDE 特定 Agent 更新与会话重载待验收，不能推广 App/CLI 刷新行为 | 继续后续阶段；不承诺 IDE 的 GUI 定制闭环。[Plugins 的 IDE 小节](https://antigravity.google/docs/plugins/) |
| App 官方 UI 扩展，非现成功能 | MCP Apps，App v2.34.0+ 支持 inline、aux_pane、global、file 界面；可通过宿主扩展做本地文件编辑 | file viewer 使用不透明 resourceUri；读取走 resources/read；仅 hostContext 声明 write 后才能保存本地文件。HTML 关闭重开刷新，stdio 服务修改需在插件 MCP 菜单 Restart | 是最小嵌入编辑器的候选，不是已实现 Team UI；CLI/IDE 不渲染该 iframe。[MCP Apps](https://antigravity.google/docs/mcp-apps/) |

App 还受界面布局影响：个人账号 v2.30.0+ 的 Settings → General → Interface Layout 中，Software Engineering 显示完整组件和运行细节；Knowledge Work 的 Installed 仅显示插件，已有 Agent/规则仍可在后台生效。验收需记录布局和账号类型，不能把列表隐藏误判为没加载。[Settings](https://antigravity.google/docs/settings/)

## 默认人类路径与当前实现差距

优先级顺序：已证实的原生管理/编辑 GUI → 官方嵌入式编辑扩展 → 对话辅助定制与审阅 → 高级文件入口。当前前两者只有管理 UI 和扩展机制有证据，完整 Team 表单尚不存在于本原型；因此不能宣布“UI 定制已支持”。

| 阶段 | 人类操作与宿主入口 | CrewBee 原型行为 |
| --- | --- | --- |
| 准备 | 用户自行安装并授权 Antigravity；本原型不办理账号或鉴权 | Node 20+ 开发工具链，本地已有依赖 |
| 发现 | 已发布插件可从原生 Marketplace 浏览；当前示例未上架，由操作者展示模板职责/限制供用户选择 | 提供完整 Team manifest、policy、4 个角色；尚无模板浏览 GUI |
| 定制保存 | 用户用自然语言说明职责、成员、审核要求；操作者/对话助手复制模板到新资产目录、展示语义改动供审阅。未来经价值验证才接官方嵌入表单；手改文件为高级后备 | 当前只有公共 loader 验证完整目录；对话辅助是建议操作流程，不是已经实现的向导或同步器 |
| 构建 | 在仓库执行 package.mjs，指定完整源目录及路由策略 | 每次创建全新目录，不覆盖 Team、用户配置或上次产物 |
| 安装预检 | 阅读生成 README、projection.json、工具列表，运行 agy plugin validate | verify-package.mjs 仅验证本地产物；不会代替原生校验 |
| 启用 | 用户确认后 agy plugin install；App Customizations > Installed | 一个 Team 对应一个插件，版本来自 Team manifest |
| 选择 | App 聊天 agent selector 选择；CLI agy agents 查看，agy --agent audit-leader 启动 | mainAgent 来自 exposure，成员标为 subagent；详情 Agents 页用于核对组件 |
| 运行 | 发出有边界的审查任务，原生 Agent 启动所需成员 | 投影明确上下文、角色、结果和审查约定 |
| 观察介入 | CLI /agents 查看；App 打开子会话，输入补充要求或停止 | 使用宿主会话 ID，CrewBee 不伪造会话列表 |
| 审核交付 | 查看成员结果及单独 Reviewer 的证据 | 审核与完成要求是约定，不是新增硬闸门 |
| 升级回滚 | 停止旧任务，禁用旧版本，检查新包后重新安装；需要时恢复保留的旧目录 | 原包和 SHA-256 保留；不自动迁移运行中会话 |

原生入口依据：[Plugins](https://antigravity.google/docs/plugins/)、[Build plugins](https://antigravity.google/docs/build-plugins/)、[Subagents](https://antigravity.google/docs/subagents/)。CLI 通过隔离文件放置验证了用户目录发现。安装和卸载命令、App 工作区路径及升级步骤仍待原生验收。

## 唯一编辑源与一致性协议

当前是**单向投影**：原始 Team 资产目录 → 新生成目录 → 经审阅安装到宿主。源 YAML/Agent Markdown 可以由 UI 或助手代为维护，用户不必直接编辑语法。`crewbee/team.json` 是规范化快照，不是可无损导回原始文件的编辑源；`projection.json` 的源摘要也不能替代每个原始文件的版本信息。

已查官方资料支持文件加载、插件分发和 MCP App 本地文件读写，但未证实“原生 Agent GUI → 完整 CrewBee Team”的导出或回写接口。插件同步到 CLI 只表示宿主插件同步，不表示源 Team 同步。不读取私有数据库、缓存或逆向内部状态。当前没有自动导入器。

一致性要求与实现程度：

1. **原始资产保留。** 未识别的 Team 字段、注释、顺序必须留在源文件；不能以规范化 JSON 重建并覆盖原文件。现有导出不写源，因此保留原件，但不承诺未知字段全部进入投影。后续 UI 必须基于原文做有限字段修改，并提示不支持字段；无法保真则拒绝保存。
2. **单一写入目标。** UI/对话助手只改显式选中的源副本；生成的 agents 文件和宿主安装副本不设为第二编辑源。用户若在宿主工具中另改角色，视为分叉，先保留副本并展示差异，不能重新导出时覆盖。没有可信原生回写时，由用户选择将差异应用到源或继续使用原生分叉，不假装自动双向同步。
3. **冲突与版本。** 拟议 UI 保存前核对读取时的源文件 hashes；不一致则停止，展示基线/用户修改/新版本差异。相同 Team ID 与相同版本但内容不同也不能静默接受升级。该乐观并发协议尚未实现；当前脚本每次输出新目录，且不修改或检测已安装副本，升级前由操作者显式比对。
4. **生成物校验。** 已有 checksums 检测选定生成目录的文件变更，不能自动识别未知位置的宿主修改。差异合并到源并审阅后重新生成；保存旧包与原始源版本以便回滚，避免把“保留旧包”等同于“保留所有 UI 定制”。
5. **加载核对。** App 打开 Customizations 刷新列表，CLI 重开 `/agents` 发现角色；Rules/Skills 的每轮重读规则不能推广为 Agent 指令热更新保证。修改角色后新建测试会话核对具体职责/工具和源摘要，再允许后续任务使用；既有会话切换在 CLI 会 fork。原型不监视源目录。

## 最小 UI 候选与重新编辑验收

### 当前操作限制与待安排 GUI 验证

2026-11-29 用户要求不干扰桌面：当前不使用 computer use 盘点、截图或操作窗口，不主动控制浏览器、抢焦点或打开/切换可见窗口，也不关闭用户窗口。以下原生 UI 路径仅作为待安排的验收设计，必须等用户明确安排时间并授权后执行。官方文档、公开源码/schema、官方示例和已有公开截图/视频可继续核查；静默 CLI/隔离测试继续可用，后台帮助进程必须隐藏窗口。

| 门槛 | 待安排的最小 GUI 操作 | 预期证据（当前未取得） |
| --- | --- | --- |
| G1 | 在隔离实验项目打开 Customizations 来源清单，并查看聊天角色选择器 | 实际客户端版本、项目作用域、实验插件来源、4 个角色及 Leader 入口；截图仅作辅助，不能代替加载证据 |
| G2 | 从模板副本用已核实原生编辑入口定制；若无表单，明确使用对话辅助，审阅再保存 | 真实入口类型、所改字段、源副本与安装投影位置、保存前后差异；无表单不得记作 GUI 表单通过 |
| G3 | 新会话运行预制只读任务，观察两个独立成员、结果交接和独立 Reviewer，进行一次限定补充消息 | 独特 V1 值实际生效、真实会话 ID、执行时间重叠、消息接收和独立审核结果，不用生成文件冒充执行 |
| G4 | 审阅角色和 Team 规则两项 V2 修改，按官方入口重新加载并新建会话 | V2 值替代 V1 的实际加载/行为证据；记录旧会话是否继续使用旧定义 |
| G5 | 在实验项目预览升级冲突，明确保留用户修改后加载，再选择保留的旧版本回滚 | 用户选择、未知字段/原文及定制保留、冲突无静默覆盖、升级及回滚后的真实生效值；现有快照实验不能替代此步骤 |
| G6 | 在原生对照项目执行同一任务和两项定制更新 | 两条路径的实际步骤、重复修改点、操作耗时与结果质量；不预设 CrewBee 优于原生共享 Rules |

只安排足以填补证据缺口的操作，不扩建独立 UI 或通信代理。若当前不存在经证实的原生保存/升级入口，先完成可用部分并将相应项保留为受限；不得通过私有数据库或逆向内部状态补齐。

### 条件性 UI 候选

暂不开发；只有原生 authoring 进一步核查和用户价值实验支持时才考虑 App MCP Apps 的单个侧栏表单。候选字段限定 Team 名称、Leader 选择、成员职责、协作目标和审查/完成要求，写入显式用户资产目录；先做未保存预览与冲突提示。这是 CrewBee 在官方扩展中的界面，不称为 Antigravity 自带 Team 编辑器。MCP 文件写入接口本身不提供已核实的原子多文件事务/CAS；选用单文件 viewer 不能保证完整 Team 多文件一致性，需先解决保存契约，不能贸然实现覆盖式保存。

补充验收（均未执行）：

1. 从模板创建副本：普通用户选择模板及保存范围；当前需对话/操作者辅助，无模板 GUI，不标为已通过。
2. 在可用原生管理 UI 选择/检查插件；完整 Team 定制表单未核实，明确改用对话式语义修改、展示差异审阅。未来表单必须另做真机验收，文本编辑不计作表单完成。
3. 保存并导出：原始未知字段及既有定制保留；两处同时修改时拒绝覆盖，记录版本与差异。当前只实现导出新目录，UI 保存和冲突防护待实现。
4. 精确加载：重开原生清单、新建会话，核对已改职责、Leader、工具和审核要求；至少两成员真实并行，独立 Reviewer 核对。
5. 再编辑与升级：修改同一职责，再引入模板新版本；确认自定义内容未丢失。若安装副本被改动，停止替换并保留分叉。回滚核对源和生成物都对应所选旧版本。

本轮仅修正文档和判据。UI 入口自然、保存可保真且维护成本确实下降后，才考虑把有限验证升级为优先推进。

## 开发者高级入口

当前命令：

```powershell
node scripts/harnesses/antigravity/package.mjs integrations/antigravity/example-teams/audit-team owner-mediated
node scripts/harnesses/antigravity/verify-package.mjs <生成的插件目录>
node scripts/harnesses/antigravity/host-check.mjs <生成的插件目录> --required
```

受支持的源工具映射：read/glob/grep → 原生读取与搜索；edit/write → 原生文件编辑；bash → 命令及后台任务；websearch/webfetch → 原生搜索和 URL 读取；task → 子 Agent 启动/管理。每项必须有唯一 `pattern: '*'` 的 allow/deny 规则；拒绝 ask、模式匹配及重复规则，避免错误地压平权限。示例只有只读与 Leader 委派。

未绑定的 skills、memory、hooks、instructions、MCP、provider/model 覆盖及单次委派覆写均拒绝导出。此限制是原型范围，不是宣称宿主缺少对应能力。全局/项目配置优先级、资产管理 CLI 与更新安装器不在本轮切片内。

## 2026-11-29 加载与输出约束修正

导出启用公共 strictBody，段外正文与重复标题通过 loader issues 阻断；示例正文使用命名 `##` 段。公共校验 warning（包括声明成员缺失）也阻断本切片，不静默生成不完整 Team。consult/handoff 的描述与两类关系保留在角色提示中，路由目标只作补充，不升级成 ACL。

输出仅写入本宿主独占的新目录，拒绝 output 祖先链接；归档内部白名单独立于 checksums 声明，tar 按文件列表生成并在成功后才形成最终扩展名。源文件仍不写回，也不支持完整同步/自动升级。公共映射仍存在未知嵌套字段诊断缺口，且本地固定基线的正文/frontmatter 冲突诊断等待 #12；这些限制阻止将当前切片称为任意 Team 的无损适配。现有 GUI、来源优先级和刷新路径仍需真机验收。
