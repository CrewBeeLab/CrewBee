# 人类路径与设计

阶段：有限验证。2026-11-28 按“原生 UI 优先”修正：优先复用 Customize 管理/选择与 Agents Window 观察；对尚未证实有结构化 GUI 的字段，用原生对话辅助修改明确的源资产并展示差异。YAML/Markdown 是存储格式，手工编辑只作高级/后备入口。本轮仅修正文档，没有新建 Team 管理 UI 或后台运行时。

| 步骤 | 真实用户入口 | CrewBee 行为与限制 |
| --- | --- | --- |
| 安装/发现 | IDE Customize Import from Disk 或 local plugin 目录；CLI `agent --plugin-dir` | 选择包内 `plugin` 子目录；市场尚未发布，不提供虚假的一键市场安装链接 |
| 复制定制 | 先用已核实的原生管理 GUI；缺少 Team 字段时使用 Agent 对话辅助，文件编辑为高级入口 | 请 Agent 复制现有 general-team 模板到新目录并只修改指定源资产，展示变更供审阅；当前 copy-team 是底层命令，不是假装已有 GUI 复制按钮 |
| 保存管理 | 用户选择的项目/资产仓库 | Team 版本、源资产由用户管理；Cursor 配置单独 JSON；不引入数据库 |
| 精确读取 | `preview --team-dir --options --out` | 显式单 Team；共享 loader、canonical ID、校验；源身份哈希；错误中断 |
| 审阅/选用 | `crewbee-diagnostics.json`、`plan-install`、IDE Customize | 只新增项目文件；同内容幂等，任何不同内容先报冲突；advisory 明确确认 |
| 执行 | `/crewbee-<team-id>` skill；选择 Custom Mode 持续应用 | 父对话承载 formal Leader，成员用 Cursor native Task；profile 文件不是父身份切换 API |
| 观察与介入 | 原生任务卡片/对话、CLI resume、用户 stop | 用户直接对 Owner 加约束；记录真实 host IDs；本工具不读取历史对话或创建隐藏会话 |
| 审核交付 | 按 Team review 触发条件调用独立 reviewer | 结果由 Owner 汇总；必须引用实际检查与独立审查；不会自动判定“完成” |
| 升级回滚 | 新候选目录 + 安装差异 + 旧包/收据 | 不自动覆盖/删除；人工批准后替换差异并保留用户变更；旧版可重新核对恢复 |

## 资产与运行投影分离

源目录延续 Team manifest/policy/agent profiles。Cursor options 仅描述本宿主选择：client、layout、constraintMode、communication、models、readonlyAgents、backgroundAgents。未知键拒绝；覆盖项必须使用 canonical ID。当前不实现全局/项目 precedence 合并，防止猜测资产来源；公共层未来入口见 integration requests。

投影含原生 `agents/*.md` 和 `skills/crewbee-<id>/SKILL.md`，插件布局有 `.cursor-plugin/plugin.json`，项目布局有 `.cursor/` 前缀；另存 `crewbee-source.json`、diagnostics 与逐文件 SHA-256 receipt。路径身份字段不进入便携快照；源合同本身可能包含用户信息，发布前需人工审阅。hash 证明内容一致，不提供签名/作者认证。

strict 默认拒绝尚未兑现的 Team 强制要求；advisory 仅用于审阅和低风险实验。具体 runtime permissions 保留在每个 Agent 的合同里，native readonly 由明确的 edit+write deny 或显式选择映射；bash deny 不等同于 readonly（只读 shell 仍可能可用），因此继续报告差异。父 Owner readonly 不会被子 Agent frontmatter 约束，需要 Ask mode 或已验证宿主政策。

模型显式使用 Cursor id；无映射时 inherit。源 provider、temperature、variant、fallback 等均报告为未应用，没有假装实现跨宿主模型同名解析。

当前最大额外成本是权限诊断与重复投影。只有最小真机实验表明 Team 重用和交接质量有实际收益，才考虑进一步做 host hooks 与管理体验。

## 原生 UI 能力与资产往返

以下均为 **官方文档调查，未真机验收**。版本锚点：Customize 见 [3.9，2026-06-22](https://cursor.com/changelog/page/5)；Agents Window 见 [Cursor 3，2026-04-02](https://cursor.com/docs/agent/agents-window)。其余为 2026-11-28 滚动文档；没有安装客户端 build，不能把当前字段回溯承诺给 2.5。CLI 具体 build 未知，不标为 GUI。

此处 Custom Mode 仅指当前 [Skills 文档](https://cursor.com/docs/skills) 中从 `/` 菜单选 skill、以 Custom Mode 持续应用的方式；不沿用旧版 Custom Modes 设置页或其创建向导。普通单次 skill 附加与持续模式必须在目标 build 分别验证。

| 客户端/类别 | 官方入口、可操作字段 | 保存作用域与刷新 | 导入导出/资产往返与验证状态 |
| --- | --- | --- | --- |
| Desktop Customize：①发现/安装/选择，GUI | 侧栏 Customize；浏览/安装插件，按 user/workspace/team 筛选，控制组件激活；Rules 模式、MCP 开关。[Customize](https://cursor.com/docs/customize-cursor)、[Plugins](https://cursor.com/docs/plugins) | 安装选择 project/user，团队分发另受管理员控制；local plugin 在允许导入时 Reload Window/重启发现。未查证所有设置的即时刷新语义 | Import from Disk/插件仓库是原生导入机制，不是 CrewBee Team schema 导入；未发现完整 Team 导出/回写接口。真实 GUI 未测 |
| Desktop：②单 Agent 创建编辑 | Customize 官方说明可添加/管理 subagents，但未列明独立结构化表单及逐字段保存语义；[Subagents](https://cursor.com/docs/subagents) 明确的创建方法是让 Agent 生成文件或手工创建；`/create-subagent` 属对话技能，不是 GUI 表单 | 原生文件字段是 name、description、model、readonly、is_background 和正文；项目 `.cursor/agents/`，用户 `~/.cursor/agents/`。这些是文件能力，**未证明 GUI 全部可编辑**；保存后的热加载/既有会话更新未查证，验收用新会话复核 | 可以保留/复制公开文件；没有查到这些字段向 CrewBee profile 的官方反向映射。不要虚构 `/agents` 向导、工具/Skills 的单 Agent GUI 分配表单 |
| Desktop：③完整 Team 管理 | Customize 是组件管理；未查到编辑 CrewBee Leader、成员引用、通信图、review 触发条件及完成策略的一体表单 | 无已核实完整 Team GUI 保存格式/刷新协议 | 未证明 Team import/export。官方 plugins/hooks 是扩展机制，但未查到可向 Customize 注入 CrewBee Team 编辑表单的稳定接口；不因有 MCP/插件就推断有 UI 扩展能力 |
| Agents Window / Cloud Projects：③相邻的原生组织 GUI | Projects → New Project；icon/name、Workspace/repository、Model；创建后与 coordinator 对话，可添加/移除已有 chats。[Projects](https://cursor.com/docs/agent/projects) | cloud Project 和共享 Context；Enterprise Projects 文档门槛 3.21.9，共享 Project 3.26.13；并非本地 Team manifest。同步由宿主管理，未查明资产级刷新协议 | 这是运行项目/coordinator 组织机制，未证明可替换 formal Leader、编辑可复用角色定义/审核策略或导出 CrewBee Team；不能拿邀请人类成员当作 Agent Profile 编辑 |
| Desktop/Agents Window：④并行观察与介入，GUI | Command Palette → Open Agents Window；打开任务/worker 会话查看；原生 diff 审阅；运行时向 Owner 发 follow-up。[Agents Window](https://cursor.com/docs/agent/agents-window)、[Agent](https://cursor.com/docs/agent/overview) | 会话/任务状态由宿主管理；模型选择属于当前父会话，不能默认当作持久 profile 修改。不同界面的 queue/steer 快捷键不同，优先明确的 Send now；运行中能力待实测 | 可观察/介入不等于资产编辑；stop/resume 和变更留存须逐客户端测。parent-driven cloud subagent 与 Project worker 的直接聊天边界不同 |
| CLI：①②③④，TUI/命令/对话 | `agent --plugin-dir`、slash skill/Custom Mode、对话辅助生成、`agent ls`/resume；无本轮核实的原生 GUI | 项目文件加载；用户 standalone agents 不在 CLI 加载范围，local plugin 另有范围；新进程/新会话复核，未证明实时重载 | CLI 可调用当前预览/校验命令，不能描述为图形 Team 编辑器。[CLI](https://cursor.com/docs/cli/using) |
| Web/cloud：①④ GUI；②③部分/未知 | `cursor.com/agents` 观察/跟进，账户/团队插件；Projects 有上述组织 GUI。普通云子 Agent 的直接 follow-up 受父控制，Project 角色要单独判断 | hosted cloud 不读取本机 local plugin/home agents；需云可见仓库配置或账户插件 | 未验证 Web 图形编辑完整 Agent Profile/Team 或回写源库；不自动上传本机资产。[Cloud](https://cursor.com/docs/cloud-agent) |

## 编辑源、冲突与单向限制

1. **唯一编辑源**：用户复制的 Team manifest/policy/profiles 原文，加显式 Cursor options。普通用户通过原生 Agent 对话提出变更、审阅 diff；若目标 build 确实有对应原生 GUI，优先使用，但先验明它编辑的是哪份公开文件。生成目录、`crewbee-source.json`、plugin cache 均不是权威编辑源。
2. **已实现单向关系**：源资产 → 公共 loader/校验 → Cursor 投影。没有 UI → CrewBee 自动导入/同步，也没有在 GUI 修改时自动拦截/提示。官方 skill 发布、个人 skill 云同步并不是完整 Team 回写协议。
3. **GUI 修改原生投影时**：保留修改文件和上一次投影基线，标为待处理的本地定制；重新生成到新目录后运行 plan-install，冲突会拒绝写入。verify 检测预览目录漂移，plan-install 比较安装文件；两者都不是后台双向同步或三方合并器。
4. **人工回收变更的设计路径**：审阅旧基线、UI 修改版、新源投影三个版本；只把能够明确映射的修改经用户确认写回源字段或 Cursor options。渲染后的自然语言正文不可自动反推原结构；无法对应的新增字段/段落保留原文件及人工说明，不能靠整份反序列化覆盖源。当前没有实现 import/三方 merge 命令。
5. **未知字段与版本**：源原文完整保留，做局部修改，不以宿主有限字段重建整个 Team。公共 loader 对不认识的 manifest 字段不承诺投影或往返保留；不得把 JSON snapshot 当作可无损还原的原文。Team version、源 hash、adapter version 和 options 一起审阅；同名已安装文件不同即冲突，不把宿主覆盖优先级当成版本合并。
6. **不访问私有状态**：只读写明确的公开配置/源文件或未来正式 API，不读写 Cursor 私有数据库、插件缓存内部记录或逆向 UI 状态。未查明 GUI 保存位置时先保留，不猜测回写。

## UI 定制验收（待安排 GUI 验证）

2026-11-29 执行约束：UI 配置 Team 仍是产品目标，但用户当前使用电脑，停止 computer use 的窗口盘点、截图、点击/输入及可见窗口操作；不关闭现有窗口。下列流程仅是待安排的验收设计，**用户明确安排操作时间与授权前不执行**。当前继续通过官方资料、公开接口/schema 和静默隔离实验推进；后台帮助进程必须隐藏窗口，不以 CLI 命令绕过 GUI 操作限制。

模板创建/复制 → 在**已证实可用的原生 GUI**定制 → 保存 → 新会话精确加载 → 再编辑/升级保留定制：记录客户端 build、控件、修改前后公开文件差异和实际加载的模型/职责。完整 Team GUI 环节当前标记“不适用/未证实”；替代为原生对话辅助改源 + diff 审阅，不能把这一步报作 GUI 通过。

具体最小实验：从 general-team 新副本开始改一个成员职责和 Cursor model 选择；确认 UI/对话究竟改了哪份源。加入一个非宿主字段和本地定制，重新投影并升级，检查未知字段原文仍在、冲突被拒绝且定制没有丢失。若只能改投影而无法可靠回收，明确单向且暂停扩大 UX。编辑器/CLI 继续有限验证；Projects/cloud 后续阶段，不启动独立 Studio。

| 待安排的 GUI 部分 | 最小操作（仅在隔离 workspace） | 预期证据 |
| --- | --- | --- |
| G1 原生发现 | 用户安排时确认客户端 build，在 Customize 检查候选插件/角色及其作用域 | 实际组件名称、来源、版本、作用域；必要的单次界面记录，不巡查其他窗口 |
| G2 定制与保存 | 在实际可用原生控件修改一个角色字段；没有控件则明确改用官方对话辅助，审阅保存差异 | 实际入口、字段、编辑源与宿主副本、保存前后公开文件差异；对话辅助不计为 GUI 表单 |
| G3–G4 应用与介入 | 新会话选 Team，核对唯一值；两个成员及独立审查；改角色/规则后按已确认机制重载 | 真实 agent IDs、来源/模型、时间重叠、交接及审查记录、新值执行证据；不能只截到提示词就算通过 |
| G5 升级与回滚的 GUI 部分 | 检查已准备的版本和冲突，观察重载后行为；任何覆盖/删除须另获明确确认 | 定制与未知源字段仍在、冲突没有静默覆盖、恢复版本实际生效；既有新根恢复不冒充原目录回滚 |
| G6 原生对照 | 对同一只读任务分别使用原生配置和 CrewBee，记录实际操作 | 两条路径的操作步骤、重复修改点、维护负担与结果质量，不预设 CrewBee 胜出 |

若只能取得官方截图/视频，记录对应版本和资料支持的控件事实，保持以上项目“待安排 GUI 验证”。后续如有可静默运行的官方 CLI，可单独补真实宿主执行证据，但仍不能代替 Customize 的人类使用路径验收。

## 自审后的读取与保护边界（2026-11-29）

显式空 Team 路径拒绝，不回退内置 Team；文件加载开启公共 strictBody，任何 loadIssues 都中止。安装/verify 从便携源重新生成当前版本投影并核对完整 metadata、哈希、实际文件集合和字节；额外 agents/MCP 等文件也拒绝，防止“已校验包”夹带未经检查的原生入口。该校验不提供可信来源认证，也不自动迁移其他适配版本；需要原包 CLI 或从保留源资产重新预览。

保留原始源文本与未知字段，不等于公共 parser 已保留所有规范化字段：未知 policy/嵌套字段的映射问题已提交公共请求。不得将规范化 JSON 当作无损编辑源。正文同名过滤修复由公共 #12 提供，本分支只启用并消费 strictBody 错误。详见 [自审记录](self-review-2026-11-29.md)。
