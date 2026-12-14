# 用户路径与设计

目标用户是维护重复研发/审查方法的工程人员。Team/Profile 文件是资产格式，普通用户的首选编辑方式应是宿主 GUI。优先复用原生编辑管理，再考虑官方 GUI 扩展和对话辅助；文件编辑仅为高级及后备入口。优先级与使用成本见 [status.md](status.md)。

## 原生 UI 能力与资产往返

核查日期：2026-11-28。固定源码基线为官方 `v2.4.2` 的 `packages/app`（桌面共享界面）与 `packages/plugin`；在线文档是当日 V2 文档，不能据此保证 2.2.0 或所有 1.x GUI 同样可用。下表全部为**官方文档/源码核查，未做真机 GUI 验收**。

| 能力/客户端 | 真实入口与可操作字段 | 保存作用域与资产关系 | 刷新/复用机制 | 证据与结论 |
| --- | --- | --- | --- | --- |
| 发现/安装，Desktop V2 | `Settings > Extensions > Plugins` 可查看已加载插件、检查更新、更新、GUI 开关和 Reload；未确认这里有插件市场/首次安装表单 | 列表来自所选 server；本机 server 的 GUI 开关仅关闭桌面部分，不删除 Team。首次安装仍是官方 plugin CLI 或 config，不能宣称全 GUI 安装 | `plugin.updated` 刷新列表；GUI Reload 不代表 server 重新读取 CrewBee Team | [插件说明](https://opencode.ai/docs/plugins/#desktop)、[2.4.2 Extensions 源码](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/src/settings/providers/extensions.tsx)、[GUI 开关实现](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/src/runtime/plugin/extension-plugins.tsx) |
| 选择，Desktop 2.4.2 | Composer 的 Agent 选择；必要时在 Settings 的 Preferences/General 页面打开 Show agent（源码键 `showCustomAgents`）；只显示非 subagent 且非 hidden 角色。模型/variant 是另外的选择 | 选择保存在当前 session/草稿的选择状态，不修改 Team Profile；界面偏好也不是 Team policy | Agent 列表按 directory 同步；session Agent/model 事件协调状态。切换模型不是保存团队模型默认值 | [选择实现](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/src/providers/models/selection.tsx)、[显示开关](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/src/settings/general/general.tsx)、[页标签](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/src/settings/pages.ts)。不以默认 Agent 配置替代用户实际选择核验 |
| 单 Agent 创建/编辑，Desktop V2 | 未找到官方完整 Agent 表单的确证；已确认的 selector 只选现有角色。职责/system/model/permissions 等有官方文件配置，但不能把 schema 字段叫作 GUI 表单字段 | 原生文件可在全局 `agents/` 或项目 `.opencode/agents/` 保存；不是 CrewBee 的 `*.agent.md`，不能直接当成同一源 | 文件可复用，未查到原生 GUI 对 CrewBee Profile 的导入/导出/回写；未知刷新行为保留待测 | [Agents 文档](https://opencode.ai/docs/agents/)、[2.4.2 设置页注册](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/src/settings/pages.ts)。这是“未证实”，不是证明任何版本绝对没有编辑器 |
| 完整 Team 管理，Desktop V2 | 未确认 Team/Leader/成员/通信关系/审核策略的原生编辑器；插件列表、Agent selector、子任务卡片均不等同于该能力 | 没有已确认的 CrewBee Team 往返格式；原生 Agent 列表不足以重建 mission/workflow/review/completion | 无可验证原生 Team 保存/导出/回写流程 | 同上 Agent 文档与设置页源码；以缺口记录，不杜撰 Team 菜单 |
| 运行观察，Desktop 2.4.2 | 点击父 timeline 的子任务卡片可进入子会话、查看状态/耗时/Agent/模型，再返回父会话；状态包括运行、成功、失败、中断 | 展示宿主 session/transcript；不是编辑 Team。CrewBee 覆盖工具是否呈现相同卡片仍需集成验收 | 依赖宿主会话数据刷新；不等同于 CrewBee task_ref 实时一致 | [子会话栏](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/src/session/composer/subagent-bar.tsx)、[官方导航测试源码](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/e2e/regression/subagent-child-navigation.spec.ts)。仅阅读测试，未运行官方 E2E |
| 消息/介入，Desktop 2.4.2 | **子会话底部是状态栏，不是可发 prompt 的 composer**。安全的当前设计是回到父会话提出纠正/取消/恢复要求，由 Owner 路由；独立停止子任务按钮和任意成员直聊未证实 | 用户消息属于运行会话，不写 Team 资产；CrewBee cancel 仍要求父会话身份 | 当前 CrewBee 运行中 resume 会拒绝；需取消或等完成再继续。不能把 SDK prompt 能力说成子会话 GUI 聊天入口 | 同上 `subagent-bar.tsx`；修正早期“直接打开子会话即可人工操作”的泛化描述 |
| 1.x Desktop、远端 Web | 本轮没有固定版本 GUI 创建/编辑与往返证据，不能继承 V2 结论 | 未确认 | 未确认 | 1.x CLI 兼容与服务端插件测试不构成 GUI 证据；单独验收前仅提供已验证的兼容路径 |
| TUI/对话/文本 | `/agents` 是 TUI 选择入口；对话可辅助生成资产草稿；编辑器可以改文件 | 都应写同一明确的 CrewBee 源，不是 GUI Team 编辑器 | 当前需重新运行 loader/初始化插件；现有 prepare/inspect 是开发者脚本 | 三者与原生 GUI 分开标注；不再假定存在 `/agents` 创建向导 |

## 优先 UI 方案：原生扩展，有限验证

官方提供实验性的 `@opencode/plugin/gui`、`./gui-experimental`、SettingsPage/Panel 和宿主 UI 组件，并可经 RPC 连接 server。它使**宿主内最小 Team 编辑页**成为合理实验，而不是新建独立 Studio。该扩展不是 OpenCode 已有 Team 编辑器；CrewBee 当前也没有 GUI 导出。本轮只修正文档，不新增依赖、bundle 或 UI。依据：[官方 GUI SDK](https://opencode.ai/docs/build/plugins/gui/)、[2.4.2 plugin exports](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/plugin/package.json)。

下一实验建议一个设置页或面板，沿用宿主字体、组件和布局：模板卡片 → Team 概览 → Leader/成员列表 → 角色职责与协作/审查设置 → 保存前差异。面板名称与字段以下均为**拟议设计，不是现有菜单**。先验证名称、职责、Leader 和一个委派关系的闭环；复杂策略不提前扩成图形流程引擎。优先复用未来发现的官方可编辑表单；若其无法保留 Team 字段，保持其为会话选择界面。

## 编辑源、冲突与保存规则（待实现合同）

1. 唯一编辑源为用户选定的项目 `.crewbee/` 或全局 CrewBee Team 源。内置/随包模板只读，通过“复制到项目/全局”获得用户副本；作用域始终显示。生成的 OpenCode Agent/system/permissions 是运行投影，不能作为第二份可直接回写的 Team。
2. 读取时返回源路径、内容 revision/hash、模板版本和精确 Team/Agent ID。编辑已知字段时保留原始文档中的未知字段、扩展段、用户文本；不可把投影或规范化对象全量 serialize 后覆盖源文件。无法无损补丁的文件暂停保存，提示差异/副本，而不是静默丢字段。
3. 保存采用预览后确认、expectedRevision 比对。文件已被编辑器、其他窗口或升级修改则拒绝旧版本覆盖，提供重新读取、三方差异或另存副本。跨文件更改应先完整校验并能恢复，不能只保存半套 Leader/成员引用。
4. 原生 GUI 中的 Agent/model 选择只影响会话，不自动持久化为 Team 默认；若将来提供“保存到 Team”，必须明确映射、作用域并预览差异。没有查到官方 CrewBee 导入/导出/双向同步机制；当前只有 **源资产 → 投影**。本轮新增 inspect 的摘要也不是可无损导入的 Team 包。
5. 同名外部 Agent/其他插件与 Team 定义冲突时拒绝/解释，不覆盖对方。高级用户直接改了原生投影配置后，不能保证下次 transform 保留：当前代码会重新赋值 managed Agent 的 system/model/permissions。拟议 UI 须标记“由 CrewBee 源管理”，检测到漂移时阻止自动覆盖并要求显式选源；这项保护尚未实现。
6. 保存成功后必须重新读取源并 bootstrap，再使用官方 agent reload 或明确重新初始化插件；仅重新渲染 GUI/点击 GUI Reload 不算已应用。当前 V2 setup 捕获了 TeamLibrary，单独 `ctx.agent.reload()` 不能保证重读文件；也不能只开新聊天就承诺热加载。旧运行应显示所用 revision，新的配置只在明确生效后用于新任务。
7. 升级只更新模板/插件，不覆写用户副本；按 base/user/new-template 做显式差异。Team version、内容 hash 与插件版本分开记录。任何官方 API 未提供的字段都保留在源资产中，不塞进私有数据库；不读写宿主私有持久化状态。

刷新依据：[官方 server transforms](https://opencode.ai/docs/build/plugins/server/#agent)；当前代码依据：`src/adapters/opencode/v2/plugin.ts` 的启动加载及 `v2/agent-definition.ts` 的赋值。以上保存/冲突功能均是设计合同，当前 prepare/inspect 不提供 GUI 保存或自动回写。

## 补充验收与优先级

资产适配与现有修复仍优先推进；Desktop 2.4.2 官方 GUI 扩展由“后续阶段”调整为**有限验证**，因为有合理机制且能显著降低定制摩擦，但 experimental API、源文件无损保存和刷新尚未过关。独立 Studio 与任意成员直聊仍属后续阶段。

验收必须在记录了实际 Desktop/Server 版本和本机/远端连接的隔离环境完成：模板复制 → 在实际可用的 GUI 编辑字段 → 预览并保存项目作用域 → inspect 精确 ID/新 hash → 新会话选择对应 Leader → 再编辑 → 注入未知字段和并行文件修改 → 保存应保留未知字段、拒绝陈旧覆盖 → 更新模板/插件后用户定制仍存在。还要核对子任务卡片、回父会话介入及取消结果。

当前模板复制/inspect 已有离线测试；**GUI 定制、保存、冲突保护、升级保留与宿主刷新整条验收尚未执行**。原生 GUI 定制步骤目前不具备可证明的现成入口，替代为对话辅助生成到新副本并由用户审阅，不能记为 GUI 验收通过。只有最小实验通过上述判据，才扩展完整 Team 编辑能力。

## 当前高级及后备路径：安装到交付

| 步骤 | 用户入口 | CrewBee 行为与边界 |
| --- | --- | --- |
| 安装 | 已有发布版 `npx crewbee@<选定版本> setup`，再 `npx crewbee@<同版本> doctor` | 现有安装器；本轮候选未发布。用户确认后才写真实宿主配置。先核对 OpenCode 1.x/2.x 版本。 |
| 发现 | 阅读 `templates/teams/*/README.md` 和 Coding Team 说明 | 原生菜单显示 Agent；Team 的 formal leader 是人类入口。没有额外市场。 |
| 复制 | `node scripts/harnesses/opencode/team-assets.mjs prepare general-team <不存在的新项目目录>` | 生成 `.crewbee/teams/general-team` 与项目注册；拒绝已存在目录，适合隔离试用。现有项目在确认后人工合并注册，脚本不覆盖。 |
| 定制保存 | 优先对话辅助草拟并审阅；高级用户可编辑 manifest/policy/`*.agent.md` | GUI 编辑器尚未实现，这是现阶段后备路径。保留稳定 ID；不同 Team 必须改 manifest ID 并检查引用；同 ID 明确意味着覆盖。 |
| 检查 | `team-assets.mjs inspect <隔离构建的 packageRoot> <项目目录> <全局配置根> [精确 Team ID]` | 只读公共 loader + bootstrap，显示候选来源、角色、允许目标、权限、prompt SHA-256。Team 未加载即失败，不静默回落到别的 Team。配置异常可能使 loader 跳过该 Team，须看 issues。 |
| 选择运行 | 在目标项目启动 `opencode`，TUI `/agents` 选 Team Leader | 插件启动时读取 Team。修改资产后重新初始化插件/宿主并核验，再新开会话；仅新建聊天不能保证刷新。已有会话所选 Agent 不随 defaultAgent 自动切换。 |
| 并行 | 明确让 Leader 将两个独立任务以后台模式分别交给允许成员 | CrewBee task / V2 subagent alias 启动不同 session；任务参数应包含目标、上下文、文件边界、证据要求。不能让两个成员无约束地改同一文件。 |
| 观察 | 工具结果的 session_id/task_ref、原生 `/sessions`、`delegate_status` | 状态是插件记录。看到 running 但长时间无事件时，查子会话；不根据一句回复推测完成。 |
| 介入 | 主会话追加指示；要求 Leader `delegate_cancel` 后必要时继续原 task_id | TUI Enter 的 steering 是宿主能力；CrewBee 当前不支持自己这层对运行中子会话安全追加，因此先取消或等完成。Desktop 子会话用于查看；返回父会话提出操作要求。 |
| 审查交付 | Leader 把变更、测试和问题交给独立 Reviewer，再汇总 | review/completion 是资产指引，尚无强制审批引擎；测试输出、文件、审查结论需真实收集，不能自证通过。 |
| 升级回滚 | 保留原 Team 副本与原插件版本；安装指定版本，重启新会话，再 inspect/doctor | 不自动迁移用户资产；保存版本和检查投影差异。卸载按已有 CLI，先确认其删除范围；本轮没有运行。 |

原生终端操作依据：[CLI/TUI 官方文档](https://opencode.ai/docs/cli/tui/)。Desktop 文档/源码证据见上表；未实测菜单、权限弹窗、跨端同步，不能复用 CLI 结果作为桌面验收。

## 原生协作优先的下一步

2026-11-29 G5 设计验证：在独立配置根以明确保留 user 冲突字段、接受 upstream 非冲突字段的流程，真实加载了 Team 1.1.0，再以原 user 副本回退至 1.0.0。源文件无损与宿主指纹回退成立；尚无通用冲突检测、自动升级或 GUI 保存实现。G3 提供无凭据 prepare + 显式就绪 run 入口，模型请求未执行。详情见 status.md 与 g3-provider-runbook.md，不能将这些高级脚本当作普通用户编辑器。

2026-11-29 执行约束：用户正在使用电脑，当前停止主动 UI 操作、盘点及截图。GUI 产品路径保留设计意义，证据来源仍为官方文档/源码；需要实际操作的环节统一记为“待安排 GUI 验证”，不得以 CLI 检查替代。最小待安排操作是在隔离 Desktop 的官方扩展页复制 Team，编辑一项角色与一项 Team rule，保存后在宿主读取新值，再制造源版本冲突验证拒绝静默覆盖。尚未开发可操作的编辑页，不杜撰现有菜单。

本轮已用 Desktop 2.4.1 附带 CLI 实证：候选包加载、项目源独特值、全部 6 个角色投影指纹、进程重启后的新角色/共享规则生效。local-host-round.mjs 仅是无凭据验证入口，不是普通用户编辑 UI，也不宣称 session 热重载、消息执行或模板升级功能。原生同样能直接加载两个 Markdown subagent；简单任务不需要额外 Team 包。完整 G1–G6 结果见 status.md。

V2 原生 subagent 已能发送父会话报告。本轮保留覆盖实现作为兼容基线，但不以其为长期理想状态。最小后续实验：保留原生 tool，仅用 Team 投影和执行前目标校验，验证权限交互、canonical ID、复用 sessionID、原生通知与 context hooks。必须保留其他插件的工具行为；没有充分证据前不默默改变现有用户的工具语义。
# 2026-11-29 自审：加载与编辑源边界

V1、V2 和离线 inspector 共用 team-loading.ts：strictBody=true，任何已报告的源损失在生成宿主角色前拒绝；坏配置在 startup repair 之前拦截。错误包含 code、文件及原因；用户修复或显式禁用来源后重启。缺省配置、正常部分覆盖、项目优先级不改变。公共加载器 legacy 行为不变；尚无稳定结构化 skipped-source 字段，当前适配保守识别现有诊断，等待公共接口改进。

未知字段留在源文件不等于宿主执行其语义。只读 inspect 不写源；normalized Team 不能作为无损编辑结果写回。原生投影继续单向生成，当前不提供 GUI 回写、自动升级或运行会话热更新。严格正文的公共 frontmatter 冲突补丁由 PR #12 提供，本分支不重复实现；其合成树仍需 CI 证明。
