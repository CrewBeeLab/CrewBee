# OpenCode 适配状态

日期：2026-11-28。本轮范围已按用户新增的价值优先规则收敛。

## 2026-11-29 PR #23 CI 定向修复

已读取 [失败 job 与 artifact](https://github.com/CrewBeeLab/CrewBee/actions/runs/46173476843/job/141066883432)：2.4.2 的隔离构建/测试为 **98/98 通过、499 包文件**，但宿主只返回 7 个内置 Agent，断言 Missing coding-leader；stderr 为空。该次 1.18.29/2.2.0 matrix 和通用 CI 已通过，不在本地重复执行。PR 当时无 review/comments，保持 Draft、auto-merge 关闭。

根因：host-smoke 用 `file:${candidate}` 构造 npm 风格引用，产生 `file:/…` 或 `file:F:/…`。官方 [2.4.2 ConfigPluginSource](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/core/src/config/plugin/source.ts#L143) 只把以 file:// 开头的配置转换为本地目录，该引用未进入本地插件加载路径。使用本机已有 2.4.2 CLI、旧隔离候选进行一次无模型复现，结果同样只有内置 Agent、没有 CrewBee 加载日志；没有下载或重新构建。该本地候选 SHA 与 CI 候选不同，复现只用于确认相同引用错误，不替代 CI 包验收。

修复：抽出无副作用的 host-config.mjs，V2 使用 pathToFileURL(candidate).href；V1 保持原 bundle 文件 URL。未改适配器/公共层、目标 Agent 断言或 2.4.2 矩阵。额外启用隔离宿主的 OPENCODE_PRINT_LOGS，并在两个独占工作流保留 failure.json；候选工作流失败时也上传 stdout/stderr，避免只留下 Missing Agent 而无诊断。

本地仅执行 3 项配置回归（V2 目录 URL/特殊字符往返、V1 入口保留、无效 major 拒绝）、脚本语法、工作流解析和 diff 检查。没有重复完整 verify、已通过版本或原 G1/G4/G5。修复后 Linux 2.4.2 的结果以本 PR 后续自动 CI 为准；不手动 rerun、也不预先宣布通过。G2/G3/G6 的 GUI/模型阻塞未改变。共享 smoke 发现同类表达式，已单列集成请求，未越界修改。

后续证据：首个修复提交 9a0b61e 的 [harness CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46175121742) 三版本全部成功，2.4.2 日志明确 real-host-agent-loading-passed、modelRequest=false、101/101 tests；[通用 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46175121753) 也成功。失败和成功 job 的候选 SHA 同为 d2319a1e46e1a07112c915f0e8cb2b4eb582ae3ef91a2804eea14d486e0a9257，进一步排除更换插件包掩盖错误。

主维护方随后明确批准仅额外修 scripts/smoke-opencode-host.mjs 的同一 V2 表达式。新增定向测试解析共享脚本的真实 config initializer，在 VM 中仅求该表达式（无 fs/process 能力），不导入执行脚本；修复前该项失败，修复后配置回归 **4/4 通过**。共享脚本只改一行，不改变公共基线或通用 workflow。此补充不重复构建/宿主实验；最终 head 的自动 CI 结果将更新于 PR 正文与交付回执，不能将上一提交的绿灯等同于最终 head。集成请求 §7 已记录此次归属例外。

## 2026-11-29 静默子进程脚本修正

本轮仅修独占脚本，不改变 G1–G6 原生验收结论。检查 scripts/harnesses/opencode、tests/harnesses/opencode、tests/opencode 的直接 child_process 调用，发现 3 处未显式隐藏窗口：verify.mjs 的 runNode，以及 host-smoke.mjs 的 tar/host spawnSync；均已补 windowsHide: true。其余 6 处已有该选项。

新增 process-options.test.mjs，使用既有 TypeScript parser 只读解析源文件，检查直接子进程 options 的最终 windowsHide 写入为 true（后续 spread/覆盖会拒绝）；不导入或执行被检查脚本。修复前 9 项中 3 项失败，准确定位上述缺口；修复后 **9/9 通过**。两个修改脚本及新增测试的 node --check、git diff --check 均通过。此证据证明当前直接调用的参数设置，不是桌面视觉验收，也不保证第三方程序的后代进程行为。

未运行完整 verify、宿主/G1/G4/G5、GUI、模型或下载；未改公共层、真实用户配置或既有产物，未提交、推送、发布。

## 原生用户闭环验证轮次 2026-11-28

### 2026-11-29 G5 补充及 G3 就绪入口

**结论：继续资产适配；G5 的显式处理流程已通过真实宿主验证，自动升级产品能力与模型协作仍待验证。** 使用同一已验证候选和现有 2.4.1 binary，没有重新构建公共层、改 parser 或重跑无关测试。

- `upgrade-round.mjs` 在独占目录保留 base/user/upstream/resolved/rollback 五套源及各自 config/runtime；逐套启动真实 `debug agents --standalone`，核对全部 6 个角色与 inspector 的指纹。
- user 修改 researcher 职责及 Team rule，加入未知 manifest 字段、中文/标点和原文注释；upstream 1.1.0 对同两项提出不同默认值，并独立更新 analyst 默认职责。`resolution-plan.json` 明列两个冲突选择 user、接受上游版本和 analyst 默认值。resolved 保留用户两项定制，加载新默认；未知字段/原文保持字节一致（manifest 仅显式 version 变化）。全部五份源在宿主加载前后摘要一致。
- rollback 使用升级前 user 的新副本重新启动宿主，所有源文件摘要和 6 个宿主 prompt 摘要与 user 完全相等；没有删除或覆盖原快照。实验验证 **Team 1.0.0→1.1.0→1.0.0**，不是 npm 插件版本升级。冲突决策预先明确写入实验，**不是通用三方合并器，也不是本轮人类 GUI 操作验收**。
- 证据：`.artifacts/upgrade-round-TU1UlO/{summary.json,resolution-plan.json,*stdout.log}`；可审阅摘要 [upgrade-round-2026-11-29.json](../../../integrations/opencode/upgrade-round-2026-11-29.json)。复验 `node scripts/harnesses/opencode/upgrade-round.mjs <已有2.x可执行文件>`。
- G3 新入口 `g3-entry.mjs prepare <binary> <provider/model>` 已在 `.artifacts/g3-ready-pFurRS/` 实跑无凭据准备、CLI help、角色发现及只读权限投影检查；未调用模型。真实 run 需要 `--provider-ready --allow-model-request` 两项显式声明，缺任一项在读取实验路径/启动宿主之前拒绝，3/3 定向测试通过；3 个新脚本语法检查通过。没有重新声称旧 86 项回归本轮再次执行。

**最新 G1–G6：G1 通过（2.4.1 CLI）；G2 受限（无 UI/对话编辑验收）；G3 受限（加载/准备通过，模型执行、通知、交接/独立审查未验收）；G4 通过（新进程重载）；G5 通过（显式冲突处理和回滚流程，自动升级器未实现）；G6 受限（配置/维护步骤对照，尚无真实执行收益比较）。**

实际收益新增证据：用户定制可与上游非冲突新默认共存，版本回退可以恢复相同宿主投影；维护代价仍包含人工审阅两个冲突和保留快照。普通用户没有因此获得自动升级或漂亮编辑 UI，不夸大节省操作量。

确切用户动作：选择可用且支持工具调用的 provider/model，重新 prepare；由用户本人在生成的隔离 runtime 通过官方 auth login/connect 配置账号/自定义端点并确认额度与网络；之后显式运行 G3 入口。脚本不读取/复制/导出凭据、不自动登录、不继承 provider 环境变量。步骤、命令、证据判据见 [G3 provider runbook](g3-provider-runbook.md)。无需现在操作桌面；GUI 继续“待安排 GUI 验证”。以下为此前轮次的详细历史记录。

执行跨至 **2026-11-29 00:02（Asia/Shanghai）**。结论：**既有资产链路继续；原生协作与完整用户闭环待验证**。本轮完成一个真实宿主发现/定制加载/进程重启重载实验，不是完整运行验收，也不因环境限制否定平台价值。

环境：已安装 Desktop 2.4.1 附带 CLI，实际 `--version` 为 `opencode v2.4.1`。使用现有二进制，无下载/安装；二进制 SHA-256 `0b97effff1d429e75c14673015cd7d07984b4f112d9d5667fe3cc0efd743381f`。全部命令以隐藏窗口子进程运行，`debug agents --standalone` 创建私有服务；HOME/config/data/cache/state/appdata 与 provider 环境隔离。不读取/复制用户凭据，不向模型发请求。

复验：`node scripts/harnesses/opencode/local-host-round.mjs <已有的2.x可执行文件>`。日志根为 `integrations/opencode/.artifacts/native-round-k9WGIO/`；可共享摘要见 [native-round-2026-11-28.json](../../../integrations/opencode/native-round-2026-11-28.json)。

| 验收 | 状态 | 实际结果与边界 |
| --- | --- | --- |
| G1 官方接入、真实发现 | **通过（CLI 2.4.1）** | 将候选 tgz 解包到新目录，通过官方 plugins[].package 本地目录入口加载；真实宿主返回 general-team 的 6 个 canonical Agent，Leader 为 primary，其余为 subagent。crewbee-config.stdout.log、crewbee-r1.stdout.log/stderr 记录配置来源、加载及结果。Desktop 插件列表展示未验收。 |
| G2 人类复制、定制、保存 | **受限** | 脚本复制 general-team，写入两项独特角色说明和一项 Team rule，源为项目 .crewbee/teams/general-team，宿主记录为生成投影。文件修改由实验脚本完成；未发生用户 GUI/对话辅助操作，不能记作原生编辑闭环通过。官方 GUI SDK 仍是候选入口。 |
| G3 精确加载与两成员协作审查 | **受限** | researcher/analyst 的独特 R1 值实际出现在宿主 system；全部 6 个宿主 system SHA-256 与只读 inspector 一致。source-inspection-r1.json 记录 Team ID/version=1.0.0、候选来源；单一项目源和指纹建立对应关系，宿主自身没有新增来源/版本 UI。**两个成员实际执行、交接与独立审查未验证**；把 analyst 的说明改为独立检查不等于实际完成审查。 |
| G4 修改角色和 Team 规则后重载 | **通过（进程重启范围）** | researcher 的 R1→R2；共享 policy 的 R1→R2；新 standalone 进程返回 R2，6 个成员都含新规则，旧值消失，另一角色 R1 保留。证据 crewbee-r2.stdout.log。不证明运行会话热更新或 GUI Reload 生效。 |
| G5 升级、冲突、回滚保真 | **后续补充已通过显式流程；自动产品能力未验证** | 早期只验证加载不改原文；2026-11-29 五快照真实实验已覆盖冲突决策、新默认/定制并存与回滚指纹，见本节顶部。不得把固定冲突决策脚本称为自动升级器。 |
| G6 同任务原生对照和收益 | **受限** | 两边均放置 A=7/B=11 的只读事实检查任务。原生 .opencode/agents/{researcher,analyst}.md 经真实宿主发现；CrewBee 用模板副本和共享 policy 加载。只比较配置/加载，不比较模型执行质量、耗时或成本。见下文。 |

原生对照：原生路径只需两份 Markdown 角色文件，随后让已有主 Agent 调用；无需 CrewBee 包、manifest 或 loader。CrewBee 路径多出插件配置、模板复制与源资产检查，但一次 policy 修改确实映射到 6 个角色，并保留角色关系和版本化 Team 资产。原生也可用项目公共 instructions 集中共享规则，因此“只改一次”并非 CrewBee 独有优势。收益主要在反复复用完整 Team 合同；对本次简单求和任务，原生直接使用更轻，尚无执行收益证据。两边均未运行模型任务，操作步骤只指此次脚本配置动作，不是人类用时统计。

回归：重新执行 verify.mjs，86 tests / 86 pass / 0 fail；编译、bundle、CLI smoke、499 项包清单通过。候选 verify-gxWlan/crewbee-0.2.0.tgz SHA-256 `d5713315bda6a313995a4ad0bb0b59998fbe880df4c0003f090fd8573a59c149`；包数相比上一轮随共享 checkout 当前资产变化，本 session 未改公共资产。早期实验的 Team marker 含未引用冒号而被 YAML 校验拒绝，已纠正数据，失败日志保留。OPENCODE_CONFIG_DIR 和插件接入并未失效，不能沿用早期猜测。

UI/模型限制：此前只做过一次已安装窗口盘点，未点击、输入、切换窗口或截取用户会话。按 2026-11-29 最新约束，停止全部主动 computer use。**待安排 GUI 验证**：用户明确安排时间后，在隔离 Desktop 环境通过官方实验 GUI SDK 的最小 SettingsPage 完成复制、改角色/规则、预览保存与宿主重读，记录入口、字段、作用域和冲突提示；当前没有实现该编辑页。模型协作需用户提供已配置且可使用的隔离 provider 环境（不要求在聊天发送密钥），再验证原生通知、定向 follow-up、父会话介入、取消及独立审查。本轮没有测试该环境的网络可达性或账户有效性。

下一步止于上述验收缺口；不自动扩展 Studio、替换原生 subagent、发布或覆盖用户配置。G5 的无损保存/冲突接口和来源元数据需求仍见 integration-requests.md。以下保留此前轮次记录；新的真实加载证据以本节为准。

## 价值判断与优先级

**既有 1.x/2.x Team 资产链路与缺陷修复：优先推进；2.x 原生协作替换及 Desktop 官方 GUI 最小编辑扩展：有限验证；独立 Studio、成员直连和额外调度运行时：后续阶段。**

1. 用户与任务：重复开展研发、缺陷修复、独立代码审查的人，需要复用角色职责、授权边界、审查清单与交付标准。原生基线已能保存 Markdown agents、选择主 Agent、独立子会话工作；2.x 还原生提供后台子 Agent 与向父会话送回结果。CrewBee 不应把这些宿主已有能力当成自己的新增价值。
2. 可验证新增价值：一组 Team manifest/policy/profiles 可复制、版本化、在项目层覆盖，并由同一 loader/normalizer/render 生成带 canonical ID、允许委派关系、权限和共享规则的 Agent 集合。本轮测试实际复制模板、修改名称和角色、重新加载，核对生效名称、目标列表和 prompt 指纹；同时修复跨父会话状态/取消访问和中间输出误判完成。测试证明资产应用与边界，不证明产出质量提高或模型成本下降。
3. 路径与成本：普通用户目标是原生 GUI 定制；prepare/inspect、编辑器和 Git 是现有高级/后备路径，不能当完整产品 UI。尚无 CrewBee 可视化 Team 管理器、热更新或逐文件最终来源解释。官方实验性 GUI 扩展提供了合理入口，因此先做最小往返验证；一次性简单任务增益仍有限。
4. 机制：官方 Server 插件提供 Agent/Tool transforms、Session hooks/API，双入口 `setup`/`server` 支持 2.x/1.x。源码已使用这些接口。当前 CrewBee 覆盖 2.x 原生 `subagent`，没有完整保留原生通知、运行中跟进及所有权限交互，不能宣称“充分原生协作”。来源与版本见 [research.md](research.md)。
5. 下一步判据：本轮完成兼容性/资产切片验证；2.x 原生替换只有在不丢失 Team 允许目标与权限语义、两个真实成员重叠运行、结果通知、审查交接、取消/恢复均有实测后才升级为优先实现。GUI 则先证明模板副本、定制保存、精确加载、冲突保护与升级保留的往返链路。当前不增加通用消息总线或第二套执行引擎；成员直连另需可验证 Team 通信策略。

## 原生 UI 优先修正

2026-11-28 聚焦补充：已核查当日官方 GUI/插件/Agent 文档和 `v2.4.2` 固定源码，更新 research/design；本轮未改适配实现、构建脚本、包或公共文件。

- 已确认：原生插件管理/更新与 GUI 开关、会话 Agent/model 选择、子任务卡片/状态与父子导航。未确认单 Agent 完整编辑表单、Team/Leader/通信与审核策略原生管理、CrewBee 导入导出或回写。
- 重要纠正：2.4.2 Desktop 子会话底部是状态栏，不是消息输入框；介入设计须返回父会话。`/agents` 仅记录为 TUI 选择，不假设创建向导。
- 设计：原生 GUI → 官方 GUI 扩展 → 对话辅助审阅 → 文件高级后备。拟议宿主内编辑页仍未实现；源资产唯一可编辑、投影单向，未知字段保留/expectedRevision/升级差异与显式刷新为后续验收条件。
- 风险：现有 managed Agent 投影会重设 system/model/permissions；尚无自动漂移保护，不能承诺用户直接改原生配置后会保留。仅 GUI Reload/新建聊天不保证 CrewBee 重读 Team。
- 验证：完成官方文档/源码交叉核查、本地 Markdown 链接与差异格式检查；**没有真机 GUI 操作或新的代码测试**。前述 86 项测试是上一轮代码切片结果，不覆盖 GUI 往返。

## 本轮已实现

- `delegation/tools.ts`：状态/取消只允许原父会话；轮询不把中间 assistant 文本认定为完成；已有后台任务未结束时拒绝 resume；创建失败返回结构化错误。
- `delegation/store.ts`：终态不可被迟到 busy/error/idle 或异步失败重写；resume 使用新的 taskRef。
- `delegation/sdk-response.ts`：SDK 返回的 error 对象按失败处理，覆盖取消、创建和 prompt 路径。
- `team-inspection.ts` 与 `team-assets.mjs`：复用公共 loader/bootstrap，独占新目录复制模板，离线检查精确 Team ID、来源候选、委派目标、权限、投影指纹；不写用户全局配置。
- `verify.mjs`：独立 TypeScript 编译、双入口 bundle、既有 OpenCode 测试与新增契约测试、npm tarball 和内容审计；不执行根 clean/build/test/prepack。
- `host-smoke.mjs`：校验 npm SHA-512 后解包指定官方宿主，使用隔离配置及私有服务加载候选 tarball；不发模型请求、不继承 provider 环境变量。

## 验证记录

- 最终 `node scripts/harnesses/opencode/verify.mjs`：通过；86 tests / 86 pass / 0 fail，含 10 个新增测试；类型编译、bundle、CLI version smoke、488 项包内容检查通过。一次显式后台模型 fallback 的回归测试保证终态保护没有误伤允许的重试。
- 最终候选 `verify-FW0kje/crewbee-0.2.0.tgz`，SHA-256 `0c0aa15a3be63ac1707492d2cf8a6e8ed6f4fb4333490753e98a21c6e2483c11`。0.2.0 仅继承源码版本，不代表已发布该改动。
- `git diff --check`、三个新增 `.mjs` 的 `node --check`、两份 workflow 的 YAML 解析通过。未运行 GitHub Actions，未宣称 hosted CI/CD 已通过。
- 产物与日志在 `integrations/opencode/.artifacts/`，每次运行独占目录，`latest.json` 指向最新候选。该目录已忽略，不纳入源码。
- `node scripts/harnesses/opencode/host-smoke.mjs 2.4.2`：首次 120 秒下载超时，延长到 300 秒重试仍超时；`... 1.18.29` 也在官方包下载阶段 300 秒超时。均未启动宿主进程，不能评价插件真实加载成功/失败。
- 单独 curl 2.4.2 官方平台 tgz 有界复核：120 秒仅收到 5,463,316 / 132,638,753 字节并退出 28。metadata 与 HEAD 可读，完整 binary 下载受当前网络吞吐限制；不继续重复下载。保留局部文件作失败证据，不作为可执行或可安装产物。`integrations/opencode/.artifacts/host-attempts.json` 记录结果。
- 新版 host-smoke 额外记录失败 phase/JSON；可复用已下载完整官方 tgz 并重新校验 SHA-512。网络可用后重新对最终 candidate 执行 smoke，最低 2.2.0 尚未尝试。
- 多会话并发、Owner 向独立 Reviewer 交接、失败/取消的新增测试使用确定性宿主 fixture：**模拟/契约验证**，不是三个真实模型运行证据。

## 未完成与发布边界

- 未做真实模型多 Agent 任务、TUI/桌面人工操作、真实只读沙箱验证、真实 provider fallback、跨进程恢复/多插件并发状态写入验证。
- 当前未知 task_id 仍按既有兼容逻辑新建子会话；恢复不是对历史上下文的保证。丢失事件后状态可能继续 running；持久化状态不是宿主实时真相。
- 未提交、推送、发布、上传市场、变更远端或用户安装；原有公共发布链未改。
- 公共接口与原生迁移建议见 [integration-requests.md](integration-requests.md)：统一 CLI 入口、逐资产来源、通信策略能力诊断、发布门与原生 subagent 迁移实验。
# 2026-11-29 PR #23 代码自审补充

本节是对既有 OpenCode 集成的加固，不是首次支持 OpenCode；自审不等于外部批准。审阅起点 bb83bf7，公共基线 854ec24；PR #12 后续公共 strictBody 冲突诊断由主线程负责，本分支不合并或复制公共修改。

| 审阅范围 | 结论与代码依据 |
| --- | --- |
| 原生接入 | 保持同一 crewbee 包及 V1 server / V2 setup 双入口（src/adapters/opencode/plugin.ts）；标准 file:// 配置由 host-config.mjs 生成。既有真实加载证据适用其对应提交；本轮未启动宿主。仍覆盖原生 subagent，通知/跟进/GUI 完整往返未验收，不能称强制工作流或完整原生协作。 |
| 准确加载 | 新增 team-loading.ts，V1/V2 初始化及 inspector 均使用 strictBody，并拒绝已报告的源加载损失、配置错误、被跳过的 Team/Agent。初始化先校验再执行既有配置创建/迁移，防止损坏配置先被替换再静默加载默认 Team。正常局部覆盖、缺省初始化及项目优先级保持；加载来源仍是候选，不是逐文件 provenance。 |
| 定制保留 | team-assets.mjs 仅向新目录复制，已有目录/符号链接目标拒绝，不序列化投影回源；测试确认未知 manifest 字段及原文未改变。宿主管理投影仍单向更新，用户不应直接编辑该副本。G5 是明确冲突决策的实验，不是自动升级器；既有源资产补齐/配置迁移仍属公共层，不能宣称任意配置写回完全保真。 |
| 打包边界 | verify.mjs 改用 package-inputs.mjs 枚举 Git 跟踪的 bin/templates 等输入，复制拒绝路径穿越、源/目标链接和覆盖，排除工作区临时文件。release workflow 仅全部预检成功才上传 tgz；失败只上传单独 evidence，不再暴露名为 release-candidate 的失败候选。 |

具体缺陷与影响：P1——已启用 Team 的配置/正文失败可被降级或忽略，继续执行不同来源/不完整角色；P2——递归复制 live templates 可混入未跟踪资料；P2——always 上传让失败 tgz 仍成为候选下载。三项已分别在适配入口、打包输入、候选上传门修正。

**兼容性变化：**损坏的已启用 Team 现在阻止插件初始化，用户须修正来源或在 crewbee.json 中显式禁用该来源。不会再以警告后继续运行其他 Team 来掩盖损失。已更新三个旧测试的行为预期，同时保留公共 legacy loader 可部分加载的原断言；显式禁用坏 Team 后正常启动已覆盖。公共诊断尚有无稳定 code/严重度降级的旧格式，适配暂识别 Skipped Team 消息；结构化接口请求见 integration-requests §8。

验证（全部本地隔离、无宿主/模型/GUI）：针对加载边界的初始复现暴露四类确定失败，首个正文 fixture 误放在有效段内，已改为首标题前正文后验证严格拦截；修复后加载/源保留回归 8 项通过。打包/候选上传 3 项、Team 资产 3 项、子进程参数 10 项、既有局部覆盖/启动 16 项、V2 投影启动单项通过（共 41 个不同检查）。独占目录 TypeScript 编译与受影响插件 bundle 成功；npm pack --dry-run --ignore-scripts 枚举 503 项，边界外 0 项，未生成新 tgz。日志保留在忽略的 integrations/opencode/.artifacts/self-review/。没有重跑完整 verify、全量测试、真实宿主矩阵或 G1–G6；最终提交自动 CI 单独记录于 PR/回执，历史 102 项绿灯不冒充本轮结果。

G1–G6 与产品评级不变：G1/G4 历史 CLI 加载通过，G5 显式流程通过；G2/G3/G6 仍受限。真实模型协作、原生 GUI 定制、热重读、自动升级仍待验证。保持 Draft、依赖 #12/harness/shared，不合并、不发布。
