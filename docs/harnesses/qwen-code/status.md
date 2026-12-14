# Qwen Code 状态

## 2026-12-02 CLI preview delivery

The Qwen Code 0.29.0 Inspection Team preview builds against `origin/main` at `eb62253313dd7bfb05952afb20d85813f531954f`, including merged shared loader PR #12. Scoped TypeScript checking, isolated bundling, the strict-body sample and archive regressions, and a fresh eight-file archive passed locally. The archive ships the MIT license and checksums. See the [preview guide](../../../integrations/qwen-code/README.md) for install, Team selection, source edits, rollback, and removal.

Live install, dispatch and cleanup remain unverified in this environment because a complete verified Qwen client was unavailable. Native GUI copy import and writeback stay deferred. The [English follow-up issue drafts](issue-ready.md) give reproduction steps and completion criteria. November 29 entries below describe the earlier validation rounds.

更新日期：2026-11-29。**投入等级：有限验证。真实宿主闭环待验证（获取受阻）；现有单向扩展的 GUI 定制集成暂缓。** 后者是编辑源无法往返的设计判断，不是因下载失败否定平台能力。CLI 与 Web Shell GUI 路径尚未通过真实加载运行；Desktop 安装版 / IDE / 云端运行适配后续阶段。不是已支持宿主，不是完整多 Agent 适配验收通过。

## 草稿 PR #21 代码自审（2026-11-29）

自审基线为 `b8011ad`，仍是有限验证候选，自审不是外部批准。未运行真实 Qwen、模型或 GUI；不提高 G1–G6 评级。

- **原生接入**：复核固定 v0.29.0 [FileCommandLoader](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/cli/src/services/FileCommandLoader.ts)，legacy extension 默认 `commands/` 支持 `.md`，Agent 字段继续沿用已核对的官方 schema。修复 Leader 被通用成员禁止委派文本误导的问题；成员限制仍保留。高优先级本地 Agent 可遮蔽扩展，尚无真实来源核验闭环。
- **准确加载**：打包开启公共 `strictBody` 并拒绝任何 load issues；四个样板将原先会丢弃的无标题正文放入 `## Evidence guidance`。拒绝重复源 Agent ID 和未映射的协作边 runtime 配置；Team manifest 的 governance、Leader 职责及额外字段进入提示投影。额外字段是方法文本，不自动成为宿主强制控制。
- **定制保留**：现有目标仍拒绝覆盖；额外拒绝输出路径中的符号链接/junction，生成文件名限制在封闭白名单。新回归确认失败不写目标、既有归档字节不变。没有新建升级器，也没有回写 native GUI 定制。
- **打包边界**：构建记录输入、构建脚本和输出哈希，打包前拒绝陈旧构建；tar 使用显式文件列表。失败只留下 `.pending-extension` 和 `.partial` 诊断，成功后才提供正式归档名及 `extension/`。新模块纳入后续 verify，未手动触发 CI。

本轮执行一次宿主目录内的必要隔离编译，以及新增 7 项回归，**7/7 通过**（含实际 tar 清单/哈希及 Windows junction 拒绝）。未重跑历史 14 项、全套 verify、历史候选打包或 G1–G6。本宿主 noEmit 类型检查通过；提交 SHA 见本轮 PR 自审摘要/机器回执。

公共依赖仍待主线程处理：当前基线 parser 会在映射前丢弃未知 runtime/policy 字段，严格正文与 frontmatter 同名段落也会被过滤。已发出具体集成请求；主线程通知后者已修复于共享分支，未在本分支复制/合并或重跑公共用例。未知 runtime/policy 的拒绝/保留语义未解决前，不宣称任意 Team 无损导出或正式支持。

## B2 静默续验轮次 2026-11-29

本轮按最新授权先查完整缓存，再仅尝试一次不同获取路线。没有 computer use、窗口操作、全局安装或用户配置修改；没有服务或模型启动。此前“当前未下载”的限制更新段描述的是上一次仅文档修改，本节记录本次新的有界实验。

证据目录：`.artifacts/harnesses/qwen-code/b2-20261129-6112256d/`。

| 检查 | 新证据与结果 |
| --- | --- |
| `npm cache ls '@qwen-code/qwen-code'`、PATH 和本宿主 artifacts | 无匹配完整 npm 缓存、无 qwen 命令；仅保留此前截断 tgz。没有扫描用户窗口、认证文件或全盘私有数据 |
| GitHub 官方 v0.29.0 release API | 找到 Windows standalone ZIP：75,902,457 字节，官方 digest 为 `sha256:11eeebb10e21f0a93a1d289081b64b9c5df067cf4edb2828242fe1c8c05423a8`。`acquisition.json` 记录来源、大小、校验值及缓存发现 |
| 不同路线的唯一包获取：GitHub release asset + HttpClient，50 秒超时 | 超时取消，未获得可执行包；`acquisition-result.json`。本轮不再改镜像或重试；GitHub 元数据/源码可读不等于大包可下载 |
| 官方 v0.29.0 `agents-manager-logic.ts` 隔离编译执行 | 6 个判定通过：Extension/Builtin 不可编辑，Project/User 可编辑，Project 同名项遮蔽 User，Extension 没有可写 scope。`official-ui-source-probe.json` 含源 URL/SHA256，`official-ui-logic.mjs` 是执行产物；**仅官方纯函数执行，不是 daemon/API/GUI 测试** |
| daemon 启动、存储与 API 源码核对 | `QWEN_HOME` 指定用户配置根，`QWEN_RUNTIME_DIR` 可分离运行状态；loopback 默认可无 token，仍有 trust/feature/strict mutation 检查。文件 Agent LIST 强制重扫，保存后回读及发事件；Squad 有独立 CRUD 和 changed/squads。详见 native-api-preflight.md；本轮没有向真实服务发送请求 |

### G1–G6 新结果

| 门槛 | 本轮状态 | 新增证据与不能声称的结果 |
| --- | --- | --- |
| G1 | **受限：环境阻塞** | 增加可核验 standalone 包路径和精确启动条件；完整包仍不可用，真实加载未验证 |
| G2 | **受限；GUI 待安排** | 官方可编辑性函数已执行，证实当前 Extension→可编辑副本需改变对象/作用域；没有真实表单操作 |
| G3 | **未验证** | 已厘清真实 LIST/GET/POST 保存/回读入口；无服务响应、成员执行、交接或审核证据 |
| G4 | **未验证** | 源码确认文件 Agent 强制重扫及 Squad 事件/轮询；没有 ROLE/RULE-V2 实际生效记录 |
| G5 | **未验证** | 原生更新回写 native 配置，当前 CrewBee 没有回写桥接；未执行升级/冲突/回滚，不保证未知字段保留 |
| G6 | **受限：仅维护链分析** | 源码确认 extension 不可原地编辑、project/user 可覆盖低优先级定义；至少存在源 Team 与 native 副本两处维护风险。未测实际人类步骤或耗时，不量化收益 |

### 结论及确切用户动作

**真实宿主接入：待验证。现有单向扩展的 GUI 定制集成：暂缓。** 扩展投影和 native 本地副本是不同编辑源，当前没有官方 CrewBee 回写机制；同名副本会遮蔽扩展，不同名副本又需重绑成员。不能靠“再复制一份”解决 UI 定制，更不能把 native Squad 的 CRUD 接到 CLI agentTeam 契约后视为完成。本轮不新增同步器/公共接口，也不修改主 session 正在处理的 parser。

重新启动 GUI 集成的条件：有可用真实宿主，并能以显式导入/字段保留或单一 native 编辑源方案证明 G4/G5 无重复维护、无静默丢失，且 G6 相对纯原生有实际收益。当前证据不足以否定此方向，故保留切片和来源证据。

用户现在只需在方便时提供**完整官方 Windows ZIP 的本地路径**（无需全局安装、无需打开窗口），或提供版本可识别的隔离包。下载入口和 SHA256 见 native-api-preflight.md。取得后可先无界面核验包、配置隔离和无认证 CRUD；**当前不要求登录**，因为 daemon 无 token 与模型账户登录是不同层。若后续实际响应要求模型登录，再由用户在安排的时间完成，不搬运现有凭据。GUI 操作时间需另行明确安排。

## 当前执行限制（2026-11-29）

用户正在使用电脑。本轮及后续不主动操控桌面/浏览器，不打开或切换可见窗口，不点击输入、不抢焦点、不通过 computer use 盘点窗口或巡查截图，也不关闭用户现有窗口。后续获知可用宿主不等于获准打开 GUI；必须等用户明确安排 GUI 操作时间/授权。

仍可继续官方文档、公开源码/API/schema/示例研究和静默 CLI、隔离配置验证。必要后台帮助进程须隐藏窗口，禁止自动打开浏览器（包括 `qwen serve --open`）。不得把原生内部 UI 路由当作已承诺的第三方接口；不访问私有数据库、不处理密钥。宿主获取不继续循环下载；有新的可用包或接口证据时再推进非 GUI 检查。

保留下面 2026-11-28 轮次的 G1–G6 历史结果，不将它们改写成新的通过项。当前 G2 表单操作、G4 页面再编辑、G5 界面升级/冲突处置、G6 实际人类操作对照标记为 **待安排 GUI 验证**；G1 与 G3 的安装/发现/加载/执行部分可独立以静默宿主接口验证，但还没有新增运行证据。配置写入、schema 合法或 API 回读只能证明对应层，不能替代 UI 可达性与实际执行效果。

待安排的最小 GUI 操作及预期证据已列在 design.md。当前仅更新本状态与设计限制并检查文档结构；未启动服务、窗口或下载，不重跑无关构建。原生 UI 仍是产品目标；操作时间限制不代表平台不支持，也不改变有限验证的价值判断。

## 原生用户闭环验证轮次 2026-11-28

### 本次实验和证据

目标客户端为 Qwen Code **0.29.0 的 Web Shell**；计划优先用 Plugins → Agents 表单，再分别检查工作区 roster 与 Squads。选择只读仓库检查任务：Explorer 调查入口、Analyst 独立检查约束、Reviewer 审查两份证据；不把三类保存对象或 agentCollaboration / agentTeam 合并为一种协议。

这次实际执行的是**一次有界的宿主发现与获取实验**，并在启动前遇到环境阻塞；未进入 GUI。写入前检查了共享工作树，保留现存公共核心、OpenCode 和其他宿主并行修改。证据目录：

`.artifacts/harnesses/qwen-code/b2-20261128-G2YNBx/`

| 实际操作 | 结果与证据 |
| --- | --- |
| `Get-Command qwen`；Node 版本；Qwen 进程和 LocalAppData/Programs 目录发现 | PATH 未发现 qwen；Node v24.13.1；未发现对应运行进程或目录。`environment.json`。这是指定入口发现结果，不是全盘证明软件绝不存在 |
| HKCU/HKLM 常规卸载登记只读查询 | Qwen 名称匹配为 0；`qwen-installed-apps.json`。没有启动或修改用户软件 |
| `tar -tzf .artifacts/harnesses/qwen-code/host/qwen-code-0.29.0.tgz` | 旧文件 10,403,723 字节，返回非零，错误为 Truncated input file；`previous-package-check.txt`、`previous-package-error.txt`、`previous-package-list.txt`。仅列内容，未解包或执行残包 |
| Node fetch 官方 npm 0.29.0 tarball，`AbortSignal.timeout(45000)` | 本轮只有 **1 次**获取，45 秒超时；`probe.json`、`download-result.json`。未产生通过完整性验证的新包，停止网络重试 |

获取目标为公开 npm 包，预设校验已查官方元数据的 SHA512；仅完整下载并匹配后才能落盘作为可执行候选。本轮没有读取认证文件/环境凭据、登录、开通服务或调用模型。没有启动服务，也没有占用端口、修改真实 HOME 或遗留后台进程。

### G1–G6 结果

| 门槛 | 状态 | 本轮事实与缺口 |
| --- | --- | --- |
| G1 官方接入和真实宿主发现 | **受限：环境阻塞** | 官方包入口已知；本机常规发现无可用宿主，旧包损坏，新获取超时。未安装或加载 CrewBee extension，不能标通过 |
| G2 原生 UI 复制与定制 | **未验证** | 未能打开真实 Web Shell；文件型 Agent、roster、Squad 的入口/字段只有上轮源码证据。Extension Agent 只读，本地副本是否引入重复维护需实际记录 |
| G3 保存及精确加载执行 | **未验证** | 无真实保存、来源/版本回读、独特定制值执行、两个独立成员重叠运行、定向交接或独立审核；此前离线测试不计入本门槛 |
| G4 角色及 Team 规则再编辑 | **未验证** | 没有用 UI 修改角色与 Team 指令，未观察 reload/新任务生效。Squad instructions 也不能被当作结构化审核策略的等价替代 |
| G5 v1→v2、冲突、重载与回滚 | **未验证** | 没有在宿主配置中执行升级/冲突/回滚。已有脚本拒绝覆盖输出目录，不证明 native UI 定制、未知字段或原文能跨升级保留 |
| G6 原生直接使用对照 | **未验证** | 无真实操作步骤/耗时/重复修改次数，不给量化收益；仅保留下面的待测对照假设 |

原生对照计划使用完全相同的只读问题与证据要求：原生直接路径用可编辑 Agent 和 Squad；CrewBee 路径用样板资产的投影。分别记录初次创建、单角色修改、Team 规则修改、升级各需多少操作，以及是否在源资产和 native 副本重复改动。**源码层可见的风险**是扩展 Agent 不可原地编辑，另建本地同名副本可能遮蔽投影且不能自动回写；这只是待测维护成本，不能冒充实际对照结果。两套原生运行机制不等价时，必须先声明比较范围，不能把 Squad 运行成功算作现有 CLI agentTeam 切片通过。

### 结论和下一步

**结论：待验证；保持有限验证投入，不扩大代码、公共接口或发布。** 阻塞来自本轮宿主环境，不能据此声称 Qwen 不支持 GUI、接入机制不成立或 CrewBee 没有价值。

下一步需要可用且版本可识别的 Qwen CLI/Web Shell 安装包或现成隔离服务入口；取得后先静默验证独立配置根和测试工作区。G2 的原生表单创建/保存/回读另待用户安排 GUI 操作时间，不因宿主可用自动打开窗口。若真实页面要求登录，由用户完成；当前因未打开宿主，认证状态及是否必须登录仍未知，不假定账号不可用。停止于登录/购买/凭据处理边界，不自行开通服务。

GUI 可用后，用独特标记区分角色值 `CB-QWEN-B2-ROLE-V1/V2` 和 Team 指令 `CB-QWEN-B2-RULE-V1/V2`，同时保留源版本、native 来源、作用域和回读结果；再按 design.md 检查升级冲突与未知字段。未打通之前不开发自动双向同步，不访问私有数据库。G2 若已显示需要重复维护，先记录成本再决定是否值得继续 G3–G6。

本轮只追加本状态和隔离证据；未重跑此前测试以充当用户闭环，没有修改实现、公共层或工作流，没有提交、推送或发布。

## 为什么值得有限验证

原生 `/coordinate` 已能协调临时调查、消息和原生观察界面。CrewBee 可增加的实用价值是跨项目保存、定制、校验、版本化 Team 工作方法，以及拒绝不兼容权限而非静默转换。离线已证明复制定制后重新加载、canonical id 与内容指纹、严格原生输出。真实维护成本是否低于原生自定义 agents/skills 尚无证据，因此不继续扩大功能、适配更多客户端或发布。

自然入口与额外成本：extension 安装、slash command、Agent View 可复用；源码导出脚本、实验 Agent Team 开关、同名覆盖检查和未映射 Coding Team runtime 仍需人工处理。UI 补查后，优先级判断还须考虑下节的原生定制/保存往返；通过且有明确持续使用价值才升优先级。

## 原生 UI 补充修正（2026-11-28，本次仅文档）

- 已查固定 v0.29.0 官方源码：Web Shell Plugins → Agents 有真正的创建/编辑表单，Squads 有 Leader、成员和角色编辑；不应继续把“手工编辑资产文件”作为默认设计。
- 单 Agent 文件定义、workspace roster、Squad 和 CLI Agent Team 是不同对象；Squad 依赖 experimental.agentCollaboration，不是已有切片的 experimental.agentTeam。未查得完整 CrewBee workflow/review/quality 策略 GUI 或官方 CrewBee 资产导入/回写协议。
- 原生扩展 Agent 只读，当前 CrewBee → extension 是单向。用户在 GUI 建立的 native 草稿另有编辑源，不能无提示覆盖或假装同步。design.md 已明确未知字段保留、不同名草稿、未来显式差异导入、版本冲突和升级保护要求；同步代码未实现。
- VS Code Companion 0.29.0 虽嵌入 Web Shell，但隐藏 agents/extensions/settings/tasks 等入口且关闭侧栏，不能直接套用浏览器端编辑路径。Desktop 共用界面有官方依据，安装版仍未核验。CLI 向导已重新检查固定版本，只归类为 TUI/外部编辑后备。
- 新增验收路径：模板草稿 → 可用 GUI 定制 → 保存 → 精确加载 → 再编辑/升级保留定制。当前仅有源码证据，完整往返未实现、更未真机验收。GUI 存在既降低交互摩擦，也提高纯原生基线，仍不构成扩大开发的理由。

本次改动仅 research.md、design.md、status.md；读取官方源代码缓存到宿主隔离 artifacts，无模型调用、GUI 操作、私有数据库读写、运行时实现或工作流改动。对文档链接/结构做静态检查，不重跑与纯文档改动无关的构建；下表 14 项测试属于此前实现验证，不能算作 UI 验收。当前无需新增公共集成请求，也未启动 Studio。

## 已有可审阅结果

- `src/adapters/qwen-code/`：纯投影、严格能力检查、调用参数准备；复用现有公共处理链。
- `integrations/qwen-code/`：一个可定制的只读 Inspection Team（Leader + Explorer + Analyst + Reviewer）及 binding。
- `scripts/harnesses/qwen-code/`：隔离类型检查、构建、测试、拒绝覆盖的归档打包。
- `tests/harnesses/qwen-code/`：14 项离线测试。
- 两个宿主独占 CI / release-preflight workflow：优先级修正前已编写，保留待审，不发布。
- research/design/collaboration/release 文档及暂缓公共集成请求。

## 实际执行与结果

| 检查 | 结果 |
| --- | --- |
| `node node_modules/typescript/bin/tsc -p scripts/harnesses/qwen-code/tsconfig.json` | 通过，未输出共享 dist |
| `node scripts/harnesses/qwen-code/build.mjs` | 通过，输出仅 `.artifacts/harnesses/qwen-code/build/` |
| `node scripts/harnesses/qwen-code/verify.mjs` | 类型/构建/14 项契约和包测试通过。首轮 2 项测试的预期错误匹配不符，修正 fixture/匹配后通过 |
| package 测试内运行 `package.mjs` | 归档清单和文件哈希通过；重复目标目录明确拒绝；定制资产回读通过 |
| 手工候选打包 `--out .artifacts/harnesses/qwen-code/review-candidate` | 成功；含 extension、tar.gz 和 archive.sha256，供本地审阅 |
| 两份 workflow 使用既有 yaml.parse 读取 | YAML 解析通过；不代表 GitHub Actions 已执行或行为验收 |
| 官方 v0.29.0 源码 / npm 元数据读取 | 成功；Node >=22；本机 Node v24.13.1 |
| `Get-Command qwen` | 未发现已安装 CLI |
| 获取官方 npm 宿主包 | PowerShell 下载进度缓慢且未完成，主动终止；curl 备用尝试 TLS 握手失败；保留不完整下载供诊断，未运行 |
| 官方 GitHub API 继续查询 | 后续命中未认证速率限制；未读取或处理凭据 |

初次手工打包发现样板缺少 README，被公共 validator 拒绝；补齐人类入口说明后包测试通过。这些拒绝是验证过程的真实结果，不是宿主缺陷。

## 未验证 / 未实施

未安装到真实用户 HOME；未完成原生 Qwen 加载；未调用模型、创建真实队友、验证并行时间重叠、消息送达、审批、取消或恢复。调用准备测试不是会话模拟成功，更不是原生运行证明。主会话权限和通信边只是提示约束，未安装强制 hook。现有 Coding Team 的模型、skills/hooks 和工具尚不能无损映射。

没有提交、推送、发版、修改远端设置或处理密钥。公共根文件、共享 dist 和其他宿主改动保持不动。按新的投入规则保留已写成果，停止扩大实现；当前不要求主 session 集成公共层。
