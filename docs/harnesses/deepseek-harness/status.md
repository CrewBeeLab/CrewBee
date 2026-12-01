# DeepSeek Harness 适配状态

## 2026-11-30 预览候选范围

PR #24 面向 DSH Web `0.2.3-alpha.3` 的只读有限预览。适用对象是希望复用 CrewBee Team 资产的用户。公共依赖 #12 已合入 `main`。当前分发单元是独立的 `crewbee-deepseek-harness@0.1.0-preview.1`，走 npm 的 `preview` channel。预览 CI 产出通过归档校验和官方 CLI 原生检查的可审阅候选。发布前要求在合入后的具体提交上重新取得这套证据。[发布门槛](release.md)

固定 Windows 归档上的 G3 已完成两个独立成员的真并行、Leader 转交和独立 Reviewer 实证，另完成一个声明边的 `crewbee_message` 发送、原会话冷续接、入箱消费及确认。之后的候选检查使用无凭据的官方本地安装，验证四个角色、提示和工具集合。当前预览继续把完整 Team GUI、源回写、通用定制升级、广泛宿主或模型支持和真实使用者维护收益留作独立关卡。[协作验收](collaboration.md)

## 历史实验

日期：2026-11-28。决策：**有限验证**，不是正式支持。此结论遵循本轮后续优先级修正，高于最初要求全面实现、打包和 CI/CD 的交付清单。

**2026-11-29 原生安装验收**。官方 `dsh plugin --profile web add` 在隔离 profile 中成功安装本地归档并启用 bundle。发现并修复了空会话继承空工具允许列表的问题。四个真实空会话绑定准确，装配后的 CrewBee 提示逐角色匹配包内原文，工具范围与角色定义相符，模型请求为 0。v2 本地安装保留自定义覆盖。宿主同一行的非冲突默认值需要按已知定制显式重放后才生效，已验证冷启动。仍保持 C 有限验证。[原生安装证据](evidence/native-install-2026-11-29.json)

**PR #24 自审更新（2026-11-29）：修复导出文件名遗漏、复制链接可能改写原文件、失败输出及模板白名单问题。仅运行新受影响回归，4 passed / 1 skipped（Windows 无文件 symlink 创建权限）；未重跑原生/全量验证或重打包。下述 tarball 为自审前历史候选，不包含本次修复。评级保持 C 有限验证，自审不是外部批准。**

**最新状态（2026-11-29）：真实 DSH `0.2.3-alpha.3` 已在隔离目录启动，复用现有 Node `v24.22.3`；修复两处原生兼容缺陷后四个 preset 激活成功。追加实验已通过官方可编辑 profile 的插入、单字段保存、角色/Team 规则修改、registry 重读、进程重启及重复 ID 冲突保护。无需用户下载 DSH 或升级 Node；GUI、模型执行、源资产往返仍待验证。保持 C 有限验证。此前未安装/未加载陈述仅代表前轮历史。**

**本轮追加完成：G5 官方 profile API 的 v1 定制 → v2 合并/显式切换 → 冷启动 → 回滚 → 冷启动通过；本地 package-name 解析加载通过。当前修复源码已重建并打包，23 文件逐项解包哈希及 init/project 核对通过。最新候选见本文末，不再推荐前轮损坏 tarball。**

## 用户价值与优先级门槛

1. **场景与原生基线**：已维护 CrewBee Team 的团队希望将同一份角色分工、协作边界、review 和验收约定用于 DSH Web 的本地资料研究/代码阅读。DSH 已有自定义 preset、Creator、独立子会话、并发、同树通信、共享任务及原生 Team 能力；“能多 Agent 工作”本身不是 CrewBee 新价值。
2. **待验证增益**：沿用现有 Markdown/YAML 资产和公共 loader/normalizer/renderer，精确投影为带版本摘要的 preset；在原生工具 guard 和委派入口执行 Team 角色白名单、禁止跨 Team/revision 消息、拒绝无法映射的权限。价值判据是资产修改确实改变角色/权限行为，而不只是多一段提示词。
3. **路径与成本**：原生 Plugins 安装 bundle → 新会话选 preset → 原生子会话观察/人类介入基本自然。源资产需外部编辑并重新生成 bundle；每角色 preset 会占用原生选择器，当前无仅显示 Leader 的过滤实现。对已有 CrewBee 用户可能值得；对只用 DSH 的新用户，原生 Creator/preset/Team 已能覆盖很多需求，暂不足以承诺更低管理成本。
4. **证据与限制**：官方 `master` 固定提交 `841f76d3c51966375ebed9b25512ebce4ac02079`，CLI 包版本 `0.2.3-alpha.3`，developer preview。隔离 CLI/Web 的真实 overlay 插件/preset 加载现已验证；package-name 安装、GUI 与模型对话尚未验证。预设不是安全沙箱，宿主可信插件代码仍具有宿主权限。当前实现只接受 read/glob/grep 和整体 allow/deny；默认 Coding Team 的模型、审批、hooks/扩展尚不能直接映射。
5. **下一步/退出条件**：无凭据真实插件加载已完成。提升为“优先推进”仍须验证原生用户编辑/保存，再经用户授权模型调用，验证两个实际并行成员、交接、独立 review、介入和恢复；另需证明实际 Team 用户的维护成本低于直接原生定制。Desktop 与 SDK/ACP 仍在后续阶段。

## 当前范围

优先级修正到达前已写出 projection、原生协作薄层、Cordis 插件桥、复制/生成 CLI 和隔离构建脚本。保留这些内容，不为满足旧清单继续扩展功能或新建发布工作流。其后仅完成契约检查、现有产物自检和文档交付。

没有提交、推送、实际发布、安装到真实用户 profile、覆盖用户配置、使用用户密钥或调用模型。本次原生实验仅在独占临时 profile 中运行。

## 已完成的有限实验

| 命令 / 检查 | 实际结果 | 证据含义 |
| --- | --- | --- |
| `node node_modules/typescript/bin/tsc -p scripts/harnesses/deepseek-harness/tsconfig.json` | exit 0 | 本宿主 TS 与使用到的公共源码；结构化 native port，不是对已安装 DSH SDK 的类型验证 |
| `node scripts/harnesses/deepseek-harness/build.mjs` | exit 0，4 个角色 preset | esbuild 独占输出；不同构建和解包后同源投影摘要一致 |
| `node --test tests/harnesses/deepseek-harness/contract.test.mjs` | 11/11 passed | 资产修改、拒绝不支持策略、独立并行 admission、Owner/直连边界、跨树/版本拒绝、readonly guard、provider/启动失败、interrupt、dispose 竞态、插件桥 mock |
| 在候选 package 目录运行 `npm pack --ignore-scripts --json --pack-destination <run>` | exit 0；23 文件；173885 bytes | 只创建本地 tarball；不执行共享根 prepack 或 clean |
| 新目录解包后包内 `cli.mjs init` → `project ... owner` | exit 0 | CLI 携带 loader/YAML 运行；输出新 bundle、4 个 preset 与相同摘要；第三方 notice 随衍生包保留 |

前轮候选包：`.artifacts/harnesses/deepseek-harness/build-2d17bb6d-34ce-4e4e-ab96-5294dedb04b2/crewbee-deepseek-harness-0.1.0-preview.1.tgz`。该 run 中 `pack-result.json` 含 npm 文件清单、integrity 与 shasum。**该旧包含本次真实加载发现的两处配置/schema 缺陷，保留作历史证据，不是当前可用候选。** `latest.json` 已指向修复后的新 build；本轮未重新 pack 或发布。

投影摘要：`b2178e6b11bc05e3647f9e784cb2f7f2a2adcb64b9511f4e13aab91195b351be`。

## 文件归属

- `src/adapters/deepseek-harness/`：projection、受限 native port/controller、独占出口。
- `integrations/deepseek-harness/`：Cordis bridge/mount、package manifest、使用与边界说明。
- `scripts/harnesses/deepseek-harness/`：隔离 typecheck/build、init/project CLI；没有安装/发布行为。
- `tests/harnesses/deepseek-harness/`：11 项独占契约测试。
- `docs/harnesses/deepseek-harness/`：research、design、collaboration、release、status 与暂缓 integration-requests。

未改公共核心、根 package/lockfile/tsconfig、bin、通用工作流；未清理共享 dist，保留并行 session 改动。

## 前轮未验证与停止点（当前结果见下一轮）

- 历史环境缺口已解除：原先只检查了 PATH 的 Node v24.13.1 与缺少全局 dsh；本轮已复用现有 v24.22.3 并运行隔离 DSH。当前真实 Cordis import、schema 注册及 preset mounting 已通过，graceful effect disposal 和模型执行仍未验证。

以上环境判断在本次实验后已更新：默认 PATH 的 Node 仍为 v24.13.1，但现有 Codex bundled Node v24.22.3 可用；隔离 DSH CLI/Web 已实际启动。Node 升级/重新下载不再是当前阻塞。
- 两成员并行、消息冷恢复、独立 Reviewer、人类介入均只有协议替身/源码证据；**共同真实宿主验收场景未通过**。
- 原生 Team task board、真实等待 UI、强制 review gate、write/shell/path permissions、ask 审批、模型/skills/MCP/extensions 映射未实现；显式配置拒绝加载。
- 所有成员 preset 可被人类选择，未实现 Leader-only picker；源模板仍有通用角色文字，工具守卫保证受限调用，但用户体验需后续实测。
- 未新增 `.github/workflows/harness-deepseek-harness-*.yml`；按用户更新后的优先级规则停止扩大开发。
- 当前无必需公共集成请求；未来最小 API/语义讨论列在 [integration-requests.md](integration-requests.md)，尚不建议合并公共支持入口。

有限实验回答了“现有资产语义能否复用并在薄层执行边界”：本地可行。它没有回答“在真实 DSH 中比原生 Creator/Team 更易维护”：仍需用户研究和真机实验。因此保留 **有限验证**，到此停止。

## 2026-11-28 原生 UI 优先要求修正

本次为聚焦文档修正，仅更新 research/design/status，没有修改实现、重打包或新增 Studio/CI/CD。

结论仍为 **有限验证**：官方 GUI 适合插件发现安装、preset 选择与运行中子会话观察/输入/Stop，但 preset viewer 与 Shared tasks 都是只读；Creator 是对话辅助，不能算完整 Team GUI 编辑器。更精确的 Team 开关入口为客户端文档的 `Agent teamwork → Enable agent teamwork`，并记录同提交 service 文档的旧措辞差异。

已核实官方 Plugins 配置页扩展和 settings/configEditor 保存机制；设计优先考虑原生 bundle 配置页。当前包没有 client GUI，也没有 UI 到 CrewBee source 的回写。文件手改降为高级后备路径；没有 GUI 的整套 Team 定制流程仍是产品缺口，未包装成已支持。

design.md 新增四类 UI 能力表、来源/字段/作用域/刷新核对、唯一编辑源与单向导入边界、未知字段保留、revision 冲突、生成投影分叉和升级回滚方案。拟议 profile 管理副本与原文件不自动双向同步；nested preset 不可直接接入 active-profile forms 的限制已明确。方案未实现，不读写私有数据库。

“模板创建/复制 → 原生 UI 定制 → 保存 → 精确加载 → 再编辑/升级保留定制”已逐环节列出验收证据要求，**GUI 闭环均未执行**。本次验证为官方固定版本资料/源码核对与文档本地链接检查；未重跑前轮代码测试，前述 11 项通过仍仅代表上一轮契约实验。

## 原生用户闭环验证轮次 2026-11-28

轮次开始日期为 2026-11-28，收尾与最新用户桌面约束日期为 **2026-11-29**。结论：**待验证；保持 C 有限验证优先级**。已解除“真实插件/preset 能否加载”的主要不确定性；不能把本次无模型加载成功扩展成完整 Team 用户闭环通过。

### 环境、命令与证据

- 官方 npm 确认 `@deepseek-ai/dsh@0.2.3-alpha.3`，源码对照仍为 `841f76d3c51966375ebed9b25512ebce4ac02079`。默认 Node 为 v24.13.1，但**机器已有** Codex bundled Node v24.22.3，实际 CLI/Web 均用后者运行；没有全局升级。
- 独占试验根为 `.artifacts/harnesses/deepseek-harness/native-trial-20261128-e2c43241-b758-45f0-99a6-5ca116b11230/`。先尝试一次额外 Node 下载，发现现有可用 runtime 后停止，没有换源/重试。DSH 用独立空 npm 配置、缓存和 `--ignore-scripts --fetch-retries=0` 安装一次，约 10.1 分钟边界主动停止；包管理器整次安装未完成，不声称全部可选依赖齐备。已落盘的实际 CLI/Web 足以成功运行本轮探针，**该安装状态不构成当前要求用户重新下载的阻塞**。
- 子进程只传白名单环境，`DSH_HOME`、工作区、OS data/cache 均在试验根；`DSH_TELEMETRY_DISABLED=1`。隐藏启动，带 `--no-open`；没有 computer use、浏览器自动化、可见窗口、登录或模型请求。
- 真实执行：`node scripts/harnesses/deepseek-harness/native-probe.mjs <trial> version` → CLI 输出 0.2.3-alpha.3；`... dump` → 官方 `--profile web --patch ... --dump-config` exit 0、4 个 CrewBee declaration；`... web schema-fix` / `... web save-boundary` → 真正启动 Web，原生 `ctx.agentPresets.list()` 返回 4 个 preset 且最终 `broken=0`。未认证 loopback HTTP 请求返回 401，不访问带认证参数的 UI。
- 官方 `ctx.configEditor.edit()` 尝试把 Leader 名改为独特 marker `CB_DSH_SAVE_BOUNDARY_20261128`，因为该 declaration 来自 argv overlay，明确拒绝更低层 profile 保存。前后 profile SHA256 相同，实际 registry 名称保留旧值。**这是保存冲突拒绝验证，不是成功保存或完整回写验证。**
- 可共享的脱敏证据：[native-round-2026-11-28.json](evidence/native-round-2026-11-28.json)。原始环境、安装、调用及 snapshot 日志保留在独占 artifacts；Web 原始启动日志可能包含临时本机访问 URL，不复制到仓库或报告。最终原生 snapshot：`dsh-home/crewbee-native-preset-inspection-1795882495982.json`；保存边界 snapshot 为同目录 `crewbee-native-save-boundary-*.json`。

### 真实发现与最小修复

1. 首次 native audit：原生 `dsh-tool-fs-search` 缺少必填 `sampleOverCapGlobResults`。projection 补 `false`。
2. 工具真实 schema 校验要求 object 明确声明 `additionalProperties`。四个工具输出对象（含 list item）补 `false`。
3. 探针自身错误独立记录：未观察到 `ready` callback，改为不阻塞 Loader 的延迟读取；嵌套 preset 使用相对模块名导致 `never started`，改为明确 file URL。**正式 package-name 安装解析尚未验证，不能把探针 URL 修复当作 npm 安装路径已验收。**

修复后独占 typecheck exit 0，build 成功，11/11 契约测试再次通过（补充上述必填字段断言），三个 native probe 脚本 `node --check` 通过。实际通过加载的源码构建位于 `.artifacts/harnesses/deepseek-harness/build-1fb47257-b24c-40de-be81-4f2755d9e9f8/package`。未改公共层或其他宿主文件。

### G1–G6

| Gate | 状态 | 实际证据 / 剩余边界 |
| --- | --- | --- |
| G1 官方接入、真实宿主发现 | **通过（CLI overlay、profile API、本地包名解析）** | 官方 launcher、真实 Web、真实 registry；四角色无 broken。profile node_modules 的正式包名加载通过；Plugins GUI/npm 远端安装未验收 |
| G2 原生 UI 复制、定制、保存 | **受限（API 保存已通过）** | 全新 profile 的官方 insert/edit 保存及重读通过；GUI/Creator 未操作，不能算人类 UI 闭环 |
| G3 唯一定制值、两个独立成员、交接与 review | **未验证** | registry 能对应固定 Team digest 与角色，但没有调用模型、创建成员 activation 或 Reviewer 审核；没有把静态 preset 当独立运行成员 |
| G4 修改角色和 Team 规则后重载 | **受限（API 保存/重载通过）** | 研究员 prompt 独特值、communication owner→direct 在四份一致的原生副本中保存，registry 文档与冷启动读取一致；模型执行行为、GUI 编辑和源资产回写未验证 |
| G5 v1→v2、冲突、回滚和保真 | **通过（限定 API 实验）；完整用户路径受限** | v1 定制、v2 非冲突默认/保留用户冲突、完整 revision 后切换、冷启动、回滚均通过；原始源快照字节、旧 revision 文档、测试未知字段/原文字符串保留。无 GUI 冲突决策、模型行为、通用三方合并或活跃会话迁移验收 |
| G6 原生同任务对照 | **受限** | 有操作结构对照，无同一真实模型任务的耗时/token/维护结果测量；不能宣称实际收益已经成立 |

### 原生对照与成本

原生直接路径为 Plugins/Creator 定制 preset → 原生选用/Team/子会话；CrewBee 当前多出“选源 Team → 校验/生成 → 安装投影 → 维护 source/profile 副本”环节。资产复用候选收益是公共 Team 语义与角色边界统一；本次确实把同一份四角色资产挂到了真实宿主，且 native audit 找出了两处离线测试漏检的约束。但 developer preview 的必填配置、严格 schema、嵌套模块解析以及 profile 覆盖机制都会增加维护成本。对已有 CrewBee 资产的用户仍值得有限验证；对新 DSH 用户，当前未证明比原生 Creator 更省操作或更易维护。

### 生命周期、当前阻塞与下一步

已验证 eager preset mount 和官方 registry audit；已关闭本轮隐藏宿主，复核试验相关 Node 进程为 0，31873 端口不再监听。**进程停止不等于 Cordis graceful dispose 已验收**；真实 HMR/unload、活跃子任务取消与冷恢复仍未验证，之前只能引用契约测试。

不需要用户升级 Node、重新安装全局 DSH或重新下载，已有隔离环境可继续。当前待办仅为：

1. 用户明确安排 GUI 操作时间后，在此隔离 profile 用 Plugins/preset/Creator 实际复制定制并保存，记录源副本与 revision；不操控用户现有窗口。最小证据是独特角色值、Team 规则值、保存结果与新会话匹配。
2. Creator 或真实两成员/review 的模型实验授权已由主 session 确认，无需重复索取。实际缺口是**隔离宿主内模型登录/路由尚未就绪**；本轮不读取现有用户密钥，也未向隔离宿主注入模型凭据。不能说用户原账号未登录。
3. 官方 profile 层成功保存已由下述追加实验验证；仍需 v1/v2/conflict/rollback 完整验收。`--patch` 高优先级注入会拒绝 profile 覆盖，不适合作为普通用户持续编辑源。

一次有边界实验到此结束；保持待验证，不继续 GUI、模型、发布或横向功能开发。

### 2026-11-29 追加：官方可编辑 profile 成功保存与重载

目的仅为解除“合理编辑源能否成立”的不确定性。沿用已安装的 DSH/Node，创建全新隔离 `DSH_HOME`；没有 argv overlay、下载、凭据、浏览器或模型调用。通过官方 launcher 初始化空 profile，只在该新 profile 加入诊断插件；四个 Team preset 均由真实 `ctx.configEditor.insert()` 插入，不靠手写 Team 声明绕过保存接口。

命令：`node scripts/harnesses/deepseek-harness/native-editable-trial.mjs <existing-trial>`，exit 0。执行两次新目录实验：首次发现单字段证据使用的 `resolve()` 只返回身份，不包含名称；改为 `list()` 并加入即时名称断言后再次通过。前次目录保留，最终证据目录为 `editable-profile-b1b7d6ab-917d-4b9a-915c-3e98885ae8ec/`。

1. `configEditor.insert()` 连续插入相同四角色 Team，native registry 四项无 broken。
2. `configEditor.edit()` 仅修改 Leader name 为 `CB_PROFILE_NAME_20261129`，立即用 `agentPresets.list()` 确认名称与健康状态。
3. 对四份原生 plan 副本作一致的实验分叉：研究员 prompt 加入 `CB_ROLE_RESEARCH_20261129`，Team `communication` 从 `owner` 改为 `direct`，同步更新提示词说明。为避免旧 digest 冒充新内容，生成明确实验 fork digest `b31d2f1609387224d8bb34a5087d1cee0bb338eb6dcddd5b8684b1e8060a6ad7` 及四个新 preset ID；保留原始 source digest 在证据中。此 digest 算法仅用于探针，不是 CrewBee canonical source projection，也未回写源资产。
4. 保存后通过官方 `readDocument()` 读取实际 registry 声明并校验 marker、规则及 fork digest；完全停止并重新启动同一 profile 后再次读取，四项无 broken、全部七项检查通过，profile 哈希与重启前一致。这是配置加载证据，未执行成员或消息工具。
5. 重复插入已存在 root row ID 被官方 API 拒绝：`Configuration entry ... already exists`；拒绝前后 SHA256 都是 `e9a3cbb0cfad67bfa607a2ce0dbe983fc1d413c29de634dde5083d50f343e51c`。嵌套 `probeUnknown` 字段值与 profile 外层注释保留；不能泛化为任意 YAML 原文或未来 Team 字段无损。

脱敏证据：[editable-profile-2026-11-29.json](evidence/editable-profile-2026-11-29.json)。原始 `home/probe-edit-result.json`、`home/probe-restart-result.json`、`summary.json`、各阶段进程信息留在上述独占目录；原始 Web log 不公开。两个新脚本语法检查通过；本轮未改适配产品代码，不重复跑前轮 11 项契约测试。最终相关 Node 进程 0、端口监听 0。

**结论：profile 原生副本可以成为官方支持的编辑源，关键机制已成立；维持 C 有限验证。** 四角色逐条 edit 不构成 Team 原子事务；人类运行中编辑可能出现短暂混合版本，未来需要先生成完整新 revision 再显式选用。现有源资产与原生副本仍是单向分叉，没有 GUI 表单、往返合并、v2 升级/回滚或模型行为验收；不要扩大为完整 G2/G4/G5 通过。无新增公共接口请求。

### 2026-11-29 G5：完整 revision 升级、显式选择、回滚与新候选

本段更新前述“升级/回滚未执行”的历史状态。真实宿主仍为 `0.2.3-alpha.3`，复用现有 Node v24.22.3 与已落盘依赖，不联网安装、不读取用户配置/凭据、不打开窗口或调用模型。

执行 `node scripts/harnesses/deepseek-harness/native-upgrade-trial.mjs <existing-trial>`：在全新 home 依次运行 `v1 → upgrade → restart-v2 → rollback → restart-v1`，每阶段真实 Web/profile API 运行后关闭进程。首次验证通过后，将断言加强为解析 registry YAML 后逐对象比对四角色完整 plan 与原文字符串，另开全新目录再通过。最终证据根为旧 trial 下的 `upgrade-profile-1def3e3b-323a-464e-921d-12fda508cb48/`；前次目录保留。

- v1 在原始 Team 投影上增加研究员用户职责 `CB_G5_USER_RESEARCH`、未知扩展及带换行/缩进/字面注释的原文字符串。原始 Team source 完整复制并逐文件 SHA256 留档。
- 上游 v2 在同一研究员 prompt 产生显式冲突，另更新 Reviewer description（非冲突）。探针对指定字段作三方比较：非冲突接受上游；冲突按事先明确的实验策略 `keep-user-explicit-fixture-policy` 保留用户值，并记录三份哈希。不是用户在 GUI 作出的决策，也不是通用合并器。
- 用新 ID 插入完整 v2 四角色，保留 v1；每插入一项即检查 default 仍为 v1。四项健康且全量 plan 一致后，调用官方 `configEditor.edit()` 更新 registry `selectedDefault` 为 v2 Leader。回滚仅将同一官方选择恢复到 v1 Leader。每阶段四角色 plan 对象、digest、定制值、未知字段、原文字符串、外层注释均核对通过；v1 registry 文档始终未变。
- 版本摘要为**探针分叉摘要**：v1 `ddf0c5a2e69764d8e3e96d441fb16823440c40c4bc77147ee62dc7a76be9ccd3`，v2 `7f0bd819a1a240675142383181c5f57667e28dd1cfdb49dde28488e686b38456`。它们不冒充公共 loader 的 canonical source digest；原始摘要仍为 `b2178e6b11bc05e3647f9e784cb2f7f2a2adcb64b9511f4e13aab91195b351be`。
- 五阶段各 11 项检查通过；v2/回滚各自重启前后 profile 哈希相同；源快照所有文件哈希未变。旧 profile 快照保留。回滚恢复的是未来会话默认 revision，不是覆盖 live YAML 回到同一字节，也未迁移已运行会话。
- 在新 profile `node_modules/crewbee-deepseek-harness` 放入当前构建，preset 内保留正式 bare package-name（不替换 file URL），真实加载成功。该证据确认本地包名解析；不代表官方插件管理器安装或远端 npm 分发通过。

混合版本边界：没有逐角色覆盖旧 v1；两代分别完整一致，默认仅在 v2 全部健康后切换。但官方 picker 可能在插入阶段显示部分新 revision，手动选用仍有风险；本实验没有并发用户/活跃 Agent，未提供原子 Team 发布或隐藏 staging 的产品保证。设计继续采用“保留旧版 → 完整新 revision → 明确切换”，不宣称消除所有竞态。

当前候选：`.artifacts/harnesses/deepseek-harness/build-dba41773-66d7-41f4-9eb7-73944f413dae/pack-23ad86d4-37aa-4111-aa7b-71dcd35bcf09/crewbee-deepseek-harness-0.1.0-preview.1.tgz`。`npm pack --ignore-scripts --json --pack-destination <fresh-dir>` exit 0，23 文件、174824 bytes，SHA256 `9a3d0739ae315d30fde5a889ac27851f645b4112aca79487ae606f84080404df`。解包后 23 文件逐项哈希与构建相同，CLI init/project 四角色与原摘要一致，两项原生 schema 修复均存在。旧包保留，仅作历史。

验证：本宿主 typecheck/build 通过、11/11 契约测试通过、三个新增脚本语法检查通过、真实五阶段实验通过、`verify-pack.mjs` 通过；未运行共享 clean/build。无新增产品适配缺陷或公共接口请求。最终 trial Node 进程 0、31873 监听 0；没有提交、推送、发布、CD。

[脱敏 G5 与候选证据](evidence/upgrade-rollback-2026-11-29.json)；原始 `summary.json`、逐阶段 registry 结果、profile 快照和冲突决策留在独占 artifacts。结论为**继续 C 有限验证，当前有界任务完成**。未解决的产品路径仍为 GUI 定制/冲突呈现、源资产往返及真实模型成员协作；这不是 Node 或宿主安装阻塞。

### 最终候选补丁：公共 strictBody 校验

主 session 复核后，`projection.loadTeam()` 已启用公共 `loadTeamDefinitionFromDirectoryWithIssues(directory, directory, { strictBody: true })`，沿用现有 error issue 拒绝，不复制 parser。新增回归验证：无标题正文、归一化后重复 key 均在 load/project 阶段拒绝；合法 `Evidence Notes` 在载入资产中保留，显式加入模板的 `prompt_projection.include` 后也出现在角色投影。模板本身有投影白名单，未加入 include 的补充字段保留于资产但不呈现到 prompt，这是已有显式策略，不擅自绕过。

最终 typecheck/build 通过，**12/12 契约测试通过**。初次回归将“资产保留”误等同于“模板白名单外仍投影”，断言失败后按公共 projection 语义修正 fixture；未修改公共 renderer。最终构建 `build-dba41773-66d7-41f4-9eb7-73944f413dae` 的原始四角色摘要与 G5 基线完全一致，故按主 session 要求不重复真实 G5。以上当前候选路径/字节/hash 已更新为 strictBody 修复后的包，旧本轮候选及证据仍保留。最终包 23 文件逐项哈希、解包 init/project 再次通过。

## PR #24 代码自审（2026-11-29）

审阅起点 `9f46467171e8984074f73e78ddc7dae6a7d89b63`，base `harness/shared`。仅修改本宿主文件；未改公共层、控制页、README 或其他宿主。没有启动宿主/GUI/模型、下载、发布或重跑旧套件。

| 范围 | 结论与代码依据 |
| --- | --- |
| 原生接入 | `integrations/deepseek-harness/package.json:7` 的 ESM exports / `:12` bundle patch 与 `plugin.mjs:1` 原生 defineTool 对齐；`mount.mjs:16` 提示与 `:19` restrict/guard 分开。`native.ts:31` 要求绑定 preset，`:58` 检查 provider 能力。沿用固定版本加载证据；本轮无新原生执行结论，GUI/模型和无缝刷新仍未验证 |
| 准确加载 | `projection.ts:34` strictBody errors 被入口拒绝，`:55` 拒绝缺 Leader，`:69` 等显式拒绝已映射的不支持运行策略，`:99` 绑定摘要身份。修复 CLI 原 basename 白名单与 loader `.agent.md` 规则不一致的问题；`cli.mjs:25` 现在完整保留大小写/Unicode basename 与原始文件字节。公共 parser 中被预先丢弃的字段仍需公共诊断，不能宣称全覆盖 |
| 定制保留 | `cli.mjs:20` 拒绝链接/非普通文件，`:25` 拒绝链接目录，先读入独立字节再派生，避免复制链接后重写外部 target；`:10` 独占创建目标，既有目标/悬空链接不合并。G5 仍为探针，不是产品升级器；不承诺对敌对并发替换文件系统的沙箱隔离 |
| 打包边界 | `cli.mjs:28` / `build.mjs:19` 仅复制公共 Team 源格式，忽略 `.env` 等无关文件；`:80` 先校验所有 runtime 输入，`:90` 最后写 package manifest，`build.mjs:27` 同样在全部生成后才写 manifest/latest。中途 I/O 失败可能留下无完整清单的目录，不自动清理。历史 tarball 不包含此轮修复，未重新声明新候选 |

已修问题：P1，模板内文件 symlink 被 `cpSync` 保留后重写会追随目标；P2，合法非小写 basename 被生成包遗漏，重投影丢角色；P2，原模板递归复制会携带无关文件，且 package manifest 早于投影成功出现。修复采用输入预检、字节复制、统一资产名单与最后写清单，没有新增升级系统。

新增 `self-review.test.mjs` 仅隔离编译 CLI/adapter 并执行受影响案例：junction 源拒绝、特殊 basename/未知顶层字段原字节及重投影保留、`.env` 不进入源/模板副本、既有/悬空链接目标拒绝、坏模板与缺 runtime 不产生目标。最终 **4 passed、1 skipped、0 failed**；文件 symlink 测试第一次因系统 `EPERM` 无法构造，改为明确 skip，不提升权限。`build.mjs` 语法与 `git diff --check` 通过。未重跑原 12 项契约、全量 typecheck/build/pack、G1–G6、GUI/模型；不将跳过项记为通过。

共享请求：严格正文与 frontmatter/保留键冲突会先经 strict 检查再被公共 parser 过滤；主 session 已确认在 #12 处理，本入口已有 error issue 拦截，不 cherry-pick 公共修改。未知或拼错的 `runtime_config` 嵌套字段也会在公共映射中丢失，已提出严格诊断请求，等待公共语义决定。评级不提高；源资产往返、原子 revision 发布、真实成员协作和用户成本比较继续待验证。

## 本地归档原生安装与定制保留

真实宿主为 DSH `0.2.3-alpha.3`、Node `24.22.3` 和 pnpm `11.25.0`。复用已查验的官方宿主副本，安装目录未预置同名 CrewBee 包。以官方 `dsh plugin --profile web add <本地归档> --offline --ignore-scripts --config.auto-install-peers=false` 分别安装 v1 和 v2，均退出 0，工具依赖由固定版本宿主提供。实际加载来源为 pnpm 管理的 profile 文件，已核对正式包名解析、版本、锁定的 tarball integrity 和各自安装后的 23 个文件哈希。v2 是只改变包版本和 Leader、Reviewer 两个显示描述的受控归档，源资产、角色 ID、投影摘要和运行代码均相同。

此前归档中的 `tools.restrict({ allow: [] })` 在 preset scope 注册，Agent scope 继承它时七个预期工具全部不可见。修复将允许范围落在宿主原生 registry 的查找和列举上，保留独立 guard 作为执行层检查。修复后用宿主真实 Agent 服务创建四个空会话并绑定各自 preset。实际装配的 `crewbee:team-contract` 文本逐角色匹配包内 prompt SHA256，各角色工具名单精确包含 `read/glob/grep` 和四个 CrewBee 协作工具。文件写入、shell、默认委派等额外工具在查找中不存在，guard 亦拒绝。四个会话均为零 turn，模型流拦截计数为 0。装配使用合成 model 标签，无模型消费或模型协作验收。

通过官方 `configEditor.edit` 为 Leader 保存名称覆盖，再安装 v2。更新没有修改 profile patch 的字节。冷启动保留用户名称并加载 Reviewer 新默认描述，但 Leader 同一行的新默认描述被 v1 的整行覆盖压住。以 `configEditor.edit(entry, (current, inherited) => ({ ...inherited, name: current.name }))` 显式把本实验唯一已知的定制字段重放到 v2 默认行，再冷启动后名称与新版描述都保留。七个源文件字节未变，归档与其安装文件均按各版本哈希校验。这个重放依赖已知用户差异，不提供通用合并或回写。历史候选保存过完整 preset 行时，应以当前包的继承配置重放确认过的字段，避免保留旧工具根。

本轮新增验收只覆盖归档安装来源、空会话准确加载和稳定 ID 下的受控更新。GUI、远端分发、本地有网默认 peer 安装、修改 Team 内容导致新 ID 后的定制迁移、真实模型交接仍待验证。定向 typecheck、构建、两项受影响契约与 23 文件归档检查通过。没有重跑历史 G1–G6 套件。
