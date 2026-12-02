# 用户路径与设计边界

状态：有限验证原型。2026-11-28 按“原生 UI 优先”要求修正。所有入口依据固定提交 `841f76d3c51966375ebed9b25512ebce4ac02079`（源码版本 `0.2.3-alpha.3`）查证，未实际点击或安装验证。

2026-11-29 更新：真实隔离 DSH CLI/Web 已加载四个 CrewBee preset，原生 registry 无 broken；没有点击 GUI 或完成 package-name 安装验证。当前按用户“不干扰桌面”要求，不打开/操控可见窗口。以下 GUI 路径保持“待安排 GUI 验证”，不因这一限制否定原生能力。原生实测细节与 G1–G6 见 [status.md](status.md)。

**普通用户目标路径应是原生 GUI 定制 Team。现有 CLI 只是高级/后备原型，不是已完成的人类使用路径。** DSH Web 已有插件管理、preset 选择及运行观察 GUI，但未查到现成的完整 CrewBee Team 编辑表单。优先评估官方 Plugins 配置页扩展；在其真实可用性与成本得到验证前，不把用户默认导向 YAML，也不新建独立 Studio。

## 原生 UI 能力与资产往返

下表均为 Web 客户端的官方文档/源码证据；Desktop 使用相关 Web 组件，但 profile/runtime 独立，未核验等价行为。CLI/TUI、Creator 对话和文本配置不被计作 GUI 编辑能力。来源编号对应文末固定链接。

| 类别与真实入口 | 可编辑/可操作内容 | 保存作用域、刷新与复用 | 对 CrewBee 的结论 |
| --- | --- | --- | --- |
| ① Web 侧栏 **Plugins → Discover** [U1] | 搜索/筛选 index、查看版本、Install；Index sources 配置地址、Git ref、index path | index 来源由宿主管理；安装交给 Plugin Manager，作用于当前 profile。尚未查证本地持久化文件路径，不直接读写其内部状态 | 适合发现/分发 bundle；本原型未发布 index 条目，不虚构可搜索的 CrewBee 商品 |
| ① **Plugins → Installed / Add plugin** [U2] | 安装 spec、版本确认、日志、bundle/row 启用与卸载；Source 展示可复用安装 spec | bundle 选择写 profile package manifest；row 开关写该 profile 的 `cordis.patch.yml`。HMR 时重组；不支持热应用时明确提示 | 用于安装/升级，不是 Team 内容编辑器；安装成功不证明角色已激活 |
| ① **Settings 的 preset 卡片 / 新会话 preset picker** [U3] | 选择 preset、设置新任务默认；**View configuration** 仅只读 YAML | default 属于 registry 的 profile 设置；blank Session 可同步选择，已开始会话固定组合；读取 roster 更新显示 | 能选 Team Leader preset，不能编辑职责或成员；只读 YAML viewer 不是编辑表单 |
| ② preset 卡片 Creator 入口 / **Plugins → Add plugin 箭头 → Let the agent create a plugin** [U3,U4] | 进入 `cordis` preset 的对话，辅助生成/覆盖 preset bundle | 生成物是 bundle/plugin rows；不能把聊天草稿视作已保存资产。registry 的 `read` 返回 YAML，未提供接受该 YAML 的对称写入入口 | 对话辅助是后备途径，不是单 Agent GUI；不能保证会修改 CrewBee 原始 Team 或保留未知字段 |
| ② composer **model/reasoning 菜单**；**Plugins 的 Subagent 配置页** [U5,U6] | 会话模型/推理选项；子 Agent 深度、并行上限、默认模型及允许路由 | 前者是 Session 状态；后者为 profile 中服务设置，Save 以各 namespace revision 检查冲突；两组保存非原子，页面报告部分成功 | 原生参数表单可复用，但不等于 Agent 职责、工具、Skills 的完整编辑器，也不自动回写 CrewBee agent_runtime |
| ③ root model/reasoning 菜单 **Agent teamwork → Enable agent teamwork** [U7] | 启用/禁用 Session 的 Team 模式 | Session projection 保存，后续步骤更新；关闭保留任务与成员。Shared tasks 显示任务 subject/status/description/owner，**没有任务修改控件** | 是运行模式与只读板，未发现 Team 模板、Leader/成员角色、通信 edge、审核策略 GUI 编辑器 |
| ④ **Session panel → Subagents**、子会话 breadcrumb、右侧对话 pane [U8] | 查看子会话活动/时长/usage、切换成员；continuable child 使用普通输入和 **Stop** | 读取原生 catalog/projection；控制流更新已加载层，展开加载分支，重连刷新；输入经 `subagents/prompt`，Stop 经 `subagents/interruptByUser` | 自然复用观察与用户介入，不新增调度 UI；未知/one-shot 历史只读、external 叶节点不能当可续接成员 |
| 官方扩展：**Plugins bundle 页面 / row Configure** [U2,U9,U10] | `plugins.bundle.config` / `plugins.row.config` 放置插件自有表单；不是平台自动生成完整 Team 表单 | `.volatile()` 字段可用 settings revision 校验后保存至 active profile patch；完整配置用 configEditor。nested Include 不属于该 profile forms 的可编辑范围 | 是最合理的后续 GUI 接点；当前包没有 `/client` UI 或对应 source Config，不能宣称现已提供 Configure Team |

UI 文档 [U7] 的实际措辞为 **Agent teamwork → Enable agent teamwork**；底层 agent-team README 同提交仍写 **Use Agent Teams**。这里按客户端文档给出入口，并把文档差异列为真机核对项，不沿用旧 `/team` 或 `/agents` 向导。

## 下一阶段最小原生表单设计（未实现）

先选原生已有表单/控制器能表达的字段；Team 定义缺口仅通过官方 `plugins.bundle.config` 扩展嵌入 **Plugins → CrewBee bundle**。拟提供模板卡片与复制、Team 名称/目标、Leader、成员职责、consult/handoff 关系、Owner/允许直连、审核与完成要求；使用成员卡片、关系选择及差异预览，避免普通用户操作 YAML。字段映射和只读原型的可执行范围必须一一显示；不把尚未映射的 shell/审批、Skills 等做成看似可用的开关。

插件包必须补齐官方 client export/slots、独立 root profile entry 和受支持的 source Config。不能直接把当前生成 preset 的 nested plugin config 接进 settings：官方明确 nested Include 不可通过 active-profile forms 编辑。`autoGenerate` 虽有服务字段，官方明确当前没有 shipped client 自动生成表单，所以仅增加 schema 不会自动出现 GUI。

这些是后续设计，不是本轮新增代码承诺。当前缺少真实插件加载和真实用户价值证据，保留“有限验证”，不为 UI 要求提前开发整套编辑器。

### 原生 GUI + Creator 的有界替代路径

在没有原生 Team 表单时，可优先验证这条对话辅助路径，而不是要求普通用户学习 YAML：Plugins 安装并查看模板 bundle → Settings 卡片查看 preset 说明 → 从 Creator 入口开始**独立 Creator 会话** → 用户用自然语言说明成员职责/审核要求 → Creator 在新副本中修改 Team 源资产并生成候选 bundle → 用户查看源差异与能力诊断后明确批准安装 → 新会话选择新 Leader preset。

给 Creator 的约束应明确指向“完整 Team 源副本”，不得只修改生成 prompt/preset 后宣称源资产已同步；输出必须列出新增/保留/不支持字段、来源摘要和目标 revision。保存/生成/安装是不同阶段，聊天回复或生成文件不是已应用证明。下一次定制仍从同一源副本开始，避免 Creator 和 CLI 各自维护一个不知情的分支。

这只是基于官方 Creator 入口的候选流程，**本适配尚未提供 source-aware Creator 集成或执行验收**。当前只读 CrewBee preset 会拦截插件管理工具，不能在原 Team 会话里假定拥有 Creator 的配置写入权限。若 Creator 不能稳定保留源语义/未知字段，这条替代路径也不能作为完整 GUI 定制交付；高级文件入口保留，但产品优先级不因此自动提高。

## 编辑源、一致性与冲突规则

**当前实现是单向**：外部 Team 源目录 → 公共 loader/normalizer → `plan.json` 与 bundle → DSH profile。没有官方 CrewBee 导入导出/回写协议，也没有本适配的 GUI source writer。原生 registry `read` 和安装 Source spec 只分别导出展示信息/安装来源，不能还原完整 CrewBee Team。

后续 UI 方案只能有一个明确的编辑源：

1. 从文件模板导入时建立**新副本**，在 CrewBee 自有 root plugin Config 中保存完整原始 Team 文档及 revision，使用官方 settings/configEditor 进行 profile 级持久化；原文件仍是只读导入来源，不同步改写。表单标明“profile 管理副本”和来源摘要。此存储布局尚未实现。
2. UI 改动只修改映射字段，保留原始文本、未知 Team 字段和不支持的策略；后续 writer 需验证 YAML/Markdown 的保真编辑。无法映射运行语义时保留草稿并阻止应用，不能借重新序列化悄然丢字段。当前 CLI/project 测试不构成该保真往返验证。
3. 通过 revision-fenced settings mutation 保存；整份配置应用还必须在 configEditor 的 current-config 回调中比较基线摘要。其写入锁、Loader rollback 不等于跨客户端乐观冲突检测；不能用锁替代 revision 比较。冲突展示本地/当前差异，由用户重载或明确合并，不覆盖另一页面/进程更改。
4. 保存编辑源与成功应用是两种状态。保存后重新校验、生成新 digest/preset ID，再按官方配置机制应用，等待实际激活结果。多 preset 更新不假设原子；任何一项失败保留已保存 draft 与上一可用 revision，不显示“已全部应用”。已有运行会话维持原组合，新会话显式选新 revision。
5. 若用户通过宿主/Creator 改了生成 row，视作投影分叉：只通过官方 configuration/read 获取可见配置比较基线，不读私有数据库。自动应用必须暂停，提供差异与另存副本；在没有经过验证的反向 mapper 前不声称能导回全部 Team 字段。**当前原型尚无这一分叉检测**，因此不得直接升级覆盖用户 profile。
6. 导出应显式生成新 Team 目录或下载归档，再供高级用户版本管理；这是拟建能力，不是官方现有 CrewBee export。升级保留用户 source/revision，不拿包内模板覆盖管理副本；未知字段、同名 Team、并行编辑及上层 patch 遮蔽都必须测试。

configEditor 只写 active profile patch，不写 home/CLI overlay；更高层覆盖会拒绝保存。对非 volatile 配置的整体 override 会固定当前值并可能挡住后续默认值更新，升级必须显式比较。不存在可安全绕过这些限制的自动双向同步。

**本轮新增真实证据**：对 CLI overlay 提供的 Leader declaration 调用 `ctx.configEditor.edit()`，尝试写入独特 name `CB_DSH_SAVE_BOUNDARY_20261128`，宿主明确以 home/command-line override 冲突拒绝。profile patch 前后哈希相同，实际 preset 名称未变。因此 `--patch` 适合只读加载实验，不能被设计成普通用户可在 profile GUI 中持续修改的唯一资产源。下一步必须验证 profile-owned 源副本及官方保存；不能绕过优先级，不能称本次拒绝实验为成功保存。

## GUI 路径验收（均未执行）

模板创建/复制 → 原生表单定制 → 保存 → 精确加载 → 再编辑/升级保留定制：

| 环节 | 当前状态 | 必须提供的证据 |
| --- | --- | --- |
| 模板复制 | CLI 新目录实验通过；GUI 未实现 | GUI 显示新身份/来源，原模板未改 |
| 原生 GUI 定制 | 宿主扩展机制已查证；完整 Team 表单不存在于本原型 | Leader/成员/通信/审核修改与未知字段保留可见 |
| 保存 | 2026-11-29 真实 profile configEditor.insert/edit、冲突保护已验证；产品 GUI 尚未接入 | profile 管理副本实际持久化、冲突不覆盖、重开界面一致 |
| 精确加载 | 真实 Loader/registry 与重启后的定制声明读取通过；模型会话未验收 | 保存 revision/digest 与实际会话 preset/角色行为一致 |
| 再编辑/升级 | 未执行 | 旧会话不漂移，新会话使用新 revision，用户定制和未知字段不丢，失败能回到上一已应用版本 |

Creator 辅助可作为 GUI 缺位期间的实验替代，但必须标注“对话生成 + 审阅”，且当前没有 source-aware Creator 集成。CLI 文件编辑仅保留给高级用户。GUI 往返路径未完成，不能对普通用户宣称安装后即可方便定制完整 Team。

## 已实现的高级/后备路径

2026-11-29 官方 API 追加实验确认：全新 profile 的 root preset 声明可由 `configEditor.insert/edit` 保存并重载；嵌套 CrewBee 插件配置通过编辑其 root preset 的完整 config 更新，不直接编辑 nested Include。试验成功保存独特名称、角色 prompt 和 Team communication，并在重启后读取新值。重复 ID 插入拒绝且文件哈希不变，指定未知字段和外层注释保留；见 [status.md](status.md) 与 [证据](evidence/editable-profile-2026-11-29.json)。

这支持未来原生 Plugins 配置扩展使用官方 profile API 维护显式导入的宿主副本，不需要私有数据库。当前探针不是产品编辑器：四个角色逐条保存无 Team 原子性保证，不能用于活跃运行中的无缝升级。探针为内容变更生成明确 fork digest/new preset IDs，原 source digest 单独保留；没有伪装 source 的双向同步。未来应以完整新 revision 生成/校验后显式选用，保护旧会话。GUI、人类操作成本、模型行为和 v1/v2 回滚仍待验收。

| 人类操作 | 当前可运行本地步骤 / 目标原生入口 | 边界 |
| --- | --- | --- |
| 发现 Team | 查看 package README、`team-source/TEAM.md` 和源 manifest | 不建设额外 UI/marketplace |
| 创建副本 | `node <package>/cli.mjs init <新目录>` | 从现有公共 template-team 派生 read-only 研究/review 示例；拒绝已有目录 |
| 高级定制保存 | 编辑 `team.manifest.yaml`、`team.policy.yaml`、`*.agent.md`，由人类版本管理 | 仅为后备入口；当前示例源正文保留通用模板，个别 web/执行建议仍可出现，运行工具不提供这些能力 |
| 精确应用 | `node <package>/cli.mjs project <team目录> <新bundle目录> owner` | 读取唯一明确目录；不自动扫描 OpenCode 的全局或项目配置；不做隐式优先级合并 |
| 查看差异 | 审阅 `plan.json`、`cordis.patch.yml`、原始 Team source | 摘要包含 Team 语义、通信模式、host commit，变化产生新 preset ID |
| 安装 | 受支持 DSH 的 Plugins → Add plugin 使用本地 bundle；或官方 `dsh plugin --profile web add <bundle路径>` | 未执行；安装会写 profile，需用户批准；不默认修改 default preset |
| 选择 | 新会话选择 `plan.json` 中 leader 对应 preset | 会话开始后 preset 锁定；不宣称能无损切换现有会话 |
| 运行与交接 | 交给 Leader；使用 `crewbee_delegate` 同时委派 researcher/executor，再 Reviewer | executor 在该例中只读分析，不编辑文件；委派任务必须自包含 |
| 观察介入 | 原生子会话/消息和用户输入；Leader 可 `crewbee_list` / `crewbee_interrupt` | list 给身份，不把 inactive 当 completed；真实界面路径待验收 |
| 审核交付 | Reviewer 独立会话读证据；Owner 汇总结果、风险、未运行检查 | 独立 review 流程为 Team 合同，不是强制完成状态机 |
| 升级回滚 | 保留旧源目录、bundle 和 tarball；创建新 revision/new session | 运行会话保留已绑定组合；重启后找不到旧 preset 则恢复拒绝；不可假设只降包版本就恢复旧会话 |

`direct` 模式可替代 `owner`，但仍要求发送者角色在 `default_consults/default_handoffs` 明确列出目标角色；与 Leader 的报告/指令路径保留。该通信字段为宿主 CLI 显式选择，未擅自扩展公共 Team schema。

安装自然度的主要成本：本轮从文件生成 bundle，需要用户理解两份资产（源/生成物）；所有角色 preset 在用户 roster 可见；未对接原生任务板工具与现有 `send_message` 命名，所以只能视为待验证设计。这些不足是有限验证结论的依据，不应通过新增通用管理层掩盖。

成功样例验收脚本（尚未真实宿主执行）：给 Leader 一个本地代码库的只读问题 → 同时启动两名不同角色 → 两者都有独立 Session ID 和重叠活跃区间 → 通过消息传递明确文件证据 → Reviewer 使用第三个独立会话审查 → 用户介入修改问题 → Owner 更新结论并记录未运行测试。模型应尝试越界委派/写入来验证拒绝，而非只观察提示词。

## 固定版本官方来源

2026-11-29 G5 实验补充：通过官方 profile `configEditor.insert/edit` 保留 v1、插入完整 v2、全量 audit 后更改 registry `selectedDefault`，冷启动及回滚到 v1 后再次冷启动均通过。每个 revision 的四角色 plan/digest 一致，v1 文档和原始源快照保留；对测试字段明确保留用户冲突、接受上游非冲突默认。见 [最新状态](status.md) 和 [证据](evidence/upgrade-rollback-2026-11-29.json)。这是无 GUI/模型的 API 实验，不是源资产往返产品；fork digest 明确独立于 canonical source digest。

该路径避免逐角色覆盖旧 revision，但并非原子 Team 发布：新 preset 插入期间可能被人手动选择；选用默认值只在新四角色全部健康后进行。本轮没有活跃会话/并发用户，无法证明运行中迁移安全。未来 UI 应将未完成的新 revision 标为不可选或采用已验证的官方 staging 能力；未核实之前不承诺隐藏。回滚保留上游/用户/合并记录并切换未来会话默认，不删除旧版，也不覆盖原始 source。

- [U1 — Plugin Discover](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/client/ui-plugin-market/README.md)
- [U2 — Plugins GUI 与配置页扩展](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/client/ui-plugin-manager/README.md)
- [U3 — Preset GUI 与 Creator](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/client/ui-agent-preset/README.md)
- [U4 — Preset registry 的只读导出与声明](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/preset/agent-preset-registry/README.md)
- [U5 — 模型选择 GUI](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/client/ui-model-selection/README.md)
- [U6 — Subagent 配置表单](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/client/ui-settings-subagent/README.md)
- [U7 — Team GUI 与只读任务板](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/client/ui-agent-team/README.md)
- [U8 — Subagent GUI 与人工续接/停止](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/client/ui-subagent/README.md)
- [U9 — Config-derived settings 与 revision](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/settings/settings/README.md)
- [U10 — profile 配置保存与限制](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/boot/config-editor/README.md)，[current-config 回调实现](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/boot/config-editor/src/index.ts)
