# Cursor 状态与适配优先级

更新：2026-12-02。**可构建交付预览：Grok Build 桌面端（原 Cursor）及旧版 `cursor-agent` 的文档入口。** 归档及离线项目流程已验证，宿主发现与实际运行待验收。新版 `grok` TUI、托管云端及 Projects 暂缓。

## 价值判断（按用户最新优先级要求）

| 客户端 | 原生基线与具体场景 | CrewBee 增益与成本 | 决策 |
| --- | --- | --- | --- |
| 编辑器 | 独立开发者/小团队重复执行跨模块改动：原生已有 skills、自定义 subagents、并行、任务卡片、review 和插件管理 | 把 mission、角色边界、共享政策、review 与完成标准一起作为 Team 版本管理；同一源资产投影出父会话入口和成员；来源哈希、canonical ID、诊断及冲突预览已本地验证。代价是一次导出/审阅、Custom Mode 选择和权限差异处理 | **有限验证**：自然入口成立，但尚未证实相较手工配置的实际协作收益 |
| CLI | 终端用户原生可加载 local plugin、项目 agents/skills，支持模式/审批/会话恢复 | 复用相同 Team 源与检查，CLI `--plugin-dir` 可临时选用而不污染全局配置。工具、模型、权限不能直接照搬 OpenCode | **有限验证**：仅需同包加载与最小协作验收；不开发另一层进程调度 |
| 托管 Cloud Agents | 原生已有 VM、分支、并发与多人介入，项目 agents 可从仓库加载 | 可能复用 Team 资产，但本机插件不上传云端；必须有仓库/账户/环境路径，且本地指令权限假设需要重新验证 | **后续阶段**：当前无账户/环境授权，也未证明新增价值大于集成成本 |

新增价值不是“多了几个 prompt”：本次已验证 Team 复制定制后被同一个公共 loader 精确读取、canonical 引用重写、合同投影、身份快照与漂移检查、安装冲突拒绝。尚未验证 Team 在 Cursor 中减少交接遗漏或改善独立审查，不把原生并行能力归为 CrewBee 新增能力。

## 已完成并保留的范围

优先级修正到达前已完成以下实验切片，保留供审阅，**不因已投入工作继续扩大范围**：

- `src/adapters/cursor/`：公共 loader/validator/normalizer/render/runtime projection 的原生 Cursor 投影；独立 CLI；安全文件写入。
- `integrations/cursor/`：隔离 TS 配置、显式 advisory 示例、包内使用说明。
- `scripts/harnesses/cursor/`：隔离 build、verify、pack；依赖复用，无根安装、根 build 或 clean。
- `tests/harnesses/cursor/adapter.test.mjs`：11 项本地契约/文件测试。
- 两个独占 workflow：CI 和手动候选包/受限发布入口；仅编写，未执行远端工作流。
- 研究、设计、协作与发布边界文档；不新增通用运行时。

## 实际执行的验证

平台：Windows PowerShell，Node `v24.13.1`、npm `11.8.0`；客户端检索：`Get-Command cursor,agent,cursor-agent -ErrorAction SilentlyContinue` 未返回命令。不能据此证明整台机器没有 GUI 安装；本轮没有运行 Cursor、读取账号或使用模型。

| 命令 | 实际结果 |
| --- | --- |
| `node node_modules/typescript/bin/tsc -p integrations/cursor/tsconfig.json` | 通过，noEmit，仅 Cursor 入口及依赖闭包 |
| `node scripts/harnesses/cursor/verify.mjs` | 通过：隔离类型检查、esbuild、11/11 tests，无 skip |
| `node scripts/harnesses/cursor/pack.mjs` | 通过：插件/项目投影、tgz 打包、解压后 41 个文件 SHA-256、解压 CLI --help |
| workflow YAML 解析与文件静态检查 | 两份 YAML 解析通过、默认 contents:read；16 个专属文件无私人资料路径或尾随空格（不等于 GitHub Actions 已执行） |

首个候选包：`.artifacts/harnesses/cursor/releases/candidate-WU1ajc/crewbee-cursor-0.1.0-preview.1.tgz`。
SHA-256：`b63dce218b227f072382bfeea8c0e1223ba7a43c11a522708a5e7860a167d591`。
包版本独立于根 npm `0.2.0`。打包成功不是发布；根包、lockfile、公共核心和已有 workflow 未修改。

本地测试覆盖：内置 8 个 agent、文件 Team 6 个 agent、复制定制/重载、规范化和确定性、只读 frontmatter、严格拒绝、未知模型映射键/目标、源资产不变、校验漂移、安装确认/幂等/冲突、路径穿越、Windows junction 拒绝、无凭据 CLI smoke。

## 关键限制与最小后续实验

当前 subagent 文件可表达 native readonly，但本切片未实现完整 Team tool allowlist、成员访问范围、审批和 completion gate 的强制执行；所有 Team 目前 strict 投影均因 Team 边界未强制而拒绝。官方另有 `preToolUse`/`subagentStart` deny hooks，后续可研究其对具体 canonical agent 身份的可靠绑定，**不能把当前实现缺口写成 Cursor 平台没有能力**。advisory 是显式降级实验入口，不适合硬隔离要求。只读前端字段正确不等于已经证明宿主强制执行。

没有真实独立会话、并发时间重叠、定向结果交接、review、取消恢复、编辑器/CLI 加载或云端验收；没有模拟模型执行冒充真实结果。Linux/Actions workflow 尚未跑过。代码未提交、推送、市场上传或实际安装到用户配置。

**下一轮最小实验**：已有有限只读/模型实验授权保持有效；当前优先静默 CLI/隔离测试。GUI/Customize 相关项须等用户明确安排时间与操作授权，再执行 design.md 的最小验收。宿主可用后，在隔离样例仓库让父 Owner 同时启动两个只读成员，记录真实 ID 与时间重叠，转交结果给独立 reviewer，并验证停止、恢复和权限拒绝；不能强制的边界明确降级或拒绝，不称支持。

通过判据：Custom Mode 能稳定保持 Team、具体任务在成员之间正确交接、用户可观察/介入，且相比相同原生角色手工配置减少重复配置与交接遗漏。若只是额外提示词、无明显收益或只能频繁修复配置，降至后续阶段。若真实边界达不到目标使用场景，停止扩大适配。不得为了填满交付清单补做云端控制/消息总线/插件市场自动化。

云端重启条件：有具体跨项目 Team 复用需求、明确账户/仓库/模型授权、可控环境与验证预算，再单独测试 hosted cloud 加载与权限，不推广本地结果。

## 原生 UI 优先修正（2026-11-28）

本轮只修正文档/设计，保留既有实现与候选包，不扩大开发。编辑器/CLI 仍为**有限验证**；Projects/cloud 仍为**后续阶段**。

- 已区分 GUI 的发现/安装/选择、单 Agent 编辑、完整 Team 编辑、运行观察介入四类能力，并在 design.md 列出官方入口、版本证据、字段、作用域、刷新与往返限制。Customize 3.9、Agents Window 3、Projects 特定版本门槛均有官方证据，但本机实际 build/GUI 未测。
- 普通用户路径改为优先已核实的原生 GUI；完整 Team 字段没有明确 GUI 证据时使用原生对话辅助改源并审阅 diff，手改文件仅作高级后备。不虚构 `/agents` 向导或完整 Team 表单。
- 原生 Projects 已有 coordinator/worker 与任务组织，不能归为 CrewBee 新增能力；也发现其特定 Agent 直连能力，修正此前可能被理解为全平台限制的表述。当前切片未接入，代码的 direct-required 拒绝保持不变。
- 明确唯一编辑源与单向投影，没有官方 CrewBee schema 回写/无损往返证据；原生 UI 修改投影时保留差异，用现有安装冲突检查阻止覆盖，人工回收明确字段。未知源字段/原文和版本必须保留，不从有限宿主字段重建 Team，不访问私有数据库。
- 补充“模板复制 → 可用原生 UI/对话替代定制 → 保存 → 精确加载 → 再编辑/升级保留定制”验收。全部 GUI 操作未执行；文档核查不等于真机通过。本轮没有重跑代码测试或重新打包，前述 11 项测试及候选包属于此前切片验证。
- 本轮 5 份文档的本地链接、尾随空格和私人路径检查通过（2 个相对链接）。仓库使用说明已修正；此前 tgz 保持原样，不含本轮说明更新。现行 skill Custom Mode 与旧版设置页已明确区分。

## 原生用户闭环验证轮次 2026-11-28

**结论：待验证（环境阻塞），保持 C 有限验证；没有证明无价值，也没有通过原生闭环。** 本轮用户已授权有限的原生/只读实验，不再以“缺少模型调用授权”作为阻塞。实际阻塞是没有找到可启动的 Cursor 客户端；登录状态未知。未安装/下载客户端，未开通服务，未读取密钥，未触碰真实 Cursor 配置；Projects/cloud 不扩大。

### 环境与真实发现尝试

Windows / PowerShell / Node `v24.13.1`。客户端版本：**无法取得**。

- `Get-Command cursor,agent,cursor-agent -ErrorAction SilentlyContinue`：无匹配。
- 常见 `%LOCALAPPDATA%/Programs/cursor`、`%ProgramFiles%/Cursor`、用户 `.local/bin/agent.exe`、`%LOCALAPPDATA%/cursor-agent`：所查目标不存在；两个大小写目录候选结果相同。
- `Get-Process -Name Cursor,cursor-agent`：无匹配；HKCU/HKLM 标准 Uninstall 的 `*Cursor*` 登记：无匹配。
- 按 computer-use 技能初始化 `@oai/sky`，`sky.list_apps()` 返回 40 个应用，Cursor 候选 0。没有可供选择的 Cursor 窗口，故未执行 Customize 点击/角色运行；没有拿别的编辑器或网页代替。
- 这是有限发现范围，不证明机器所有磁盘/便携目录绝无 Cursor。需要用户提供已有客户端的位置/启动入口，并在需要时自行登录；无需重新请求本轮已给出的只读实验授权。

### G1–G6 结果

| Gate | 状态 | 本轮实际证据与缺口 |
| --- | --- | --- |
| G1 官方接入、真实宿主发现 | **未验证** | 官方入口已有研究；本轮命令、安装位置、登记及原生窗口发现均未找到可用客户端，未出现插件发现/加载日志 |
| G2 原生 UI/对话复制定制 | **未验证** | 无 Customize 实机入口；仅本地脚本创建隔离源副本，不能计作人类原生 UI 定制 |
| G3 独特值实际加载、两成员、交接、review | **未验证** | ROLE/TEAM 唯一标记进入生成文件；没有 Cursor 会话/真实 agent ID/时间重叠/交接/审查，因此不能判通过 |
| G4 修改角色与 Team 规则后重载生效 | **未验证** | 一项职责与一项规则的 EDIT 标记在新投影中断言通过；没有原生重载/执行证据 |
| G5 定制升级、冲突、回滚 | **受限** | 12 项本地断言通过：v2 升级 7 文件冲突；安装拒绝后 v1 逐字节不变；显式保留定制的 v2 新目录及旧定制包新根恢复正确；未知源字段、注释和原文保留。未执行原生重载、原目录替换/回滚或用户 GUI 冲突处理 |
| G6 原生直接使用对照 | **未验证** | 没有实际对照会话；不能报告节省步骤/时间或改善结果。下表仅比较待测工作路径，不是运行测量 |

### 有界文件生命周期实验

新增可复现脚本 `scripts/harnesses/cursor/lifecycle-experiment.mjs`，使用现有 loader/投影/安装 API，未增加运行时功能。执行：

```sh
node scripts/harnesses/cursor/lifecycle-experiment.mjs
node scripts/harnesses/cursor/verify.mjs
```

最终结果：生命周期 **12/12 断言**、冲突文件 **7**；当前公共依赖下隔离类型检查和原 **11/11 测试**通过。首次夹具中的未引用冒号被 YAML 当作 mapping，公共 parser 拒绝加载；修正测试字符串后重新运行通过，失败目录保留，没有绕过校验或修改公共 parser。

证据：[轮次摘要](evidence-2026-11-28.json)；本地 `.artifacts/harnesses/cursor/lifecycle-20261128-qTkHKd/` 内包含 `report.json`、`cli-verify.json`、`v2-install-plan.json`、原始/修改/v2 默认/显式协调后的源和投影、v1/v2/rollback 三个隔离 workspace。首次失败目录 `lifecycle-20261128-LRyllv` 保留。

v1 标记：`CURSOR-ROLE-CUSTOM-V1-20261128` / `CURSOR-TEAM-CUSTOM-V1-20261128`；修改标记为 `CUSTOM-EDIT`；上游新默认为 `DEFAULT-V2`。未知源字段 `x_user_contract` 与原文注释通过字节校验保留。显式协调是测试夹具选择“保留用户角色/规则，只接受上游 version 2.0.0”，**不是自动合并器，也不是用户已经审批某次真实合并**。回滚使用新目录还原旧包，未覆盖任何既有文件。

`host-task.txt` 和 `task-input/alpha.json`、`beta.json` 仅为待执行原生实验准备：分别研究两个输入，由 Owner 转交独立 general-editor 只读审查。后续应将任务输入以新增文件方式放入选定隔离 workspace 再运行，当前没有启动该流程。

### 原生对照与下一步

| 待测项 | Cursor 原生直接使用 | CrewBee 当前切片 | 目前能得出的结论 |
| --- | --- | --- | --- |
| 配置来源 | 原生 agents + 可共享 rules/skills | Team 源 + Cursor options → 生成 agents/skill | CrewBee 多了投影/诊断步骤；不能声称原生必须在每个角色重复 Team 规则 |
| 角色修改 | 修改一个原生角色并按客户端刷新 | 修改一个源角色，生成新候选并审阅安装冲突 | 操作与维护负担尚未实测 |
| 统一规则更新 | 可修改共享原生 rule/skill | 修改 Team policy，投影到多个成员 | 多个输出一致性已本地验证，但不证明比原生共享 rule 更省事 |
| 升级与本地定制 | 待测原生插件更新的保存行为 | 现有安装器遇差异拒绝覆盖；人工确认后选择新版本 | 本地保护有效，完整交互和原生对照未知 |

下一步在已有可用客户端和不干扰桌面的条件下继续适用的静默原生实验；涉及 GUI 的 G1–G4、G6 及 G5 原生重载按下文安排。若登录/权限出现，由用户处理；不自行购买、下载或创建账号。保持待验证，不继续扩云端、Studio、同步框架或发布流程。

## 不干扰桌面的执行约束（2026-11-29）

用户正在使用电脑。立即停止主动 computer use，包括桌面/浏览器的窗口盘点、截图巡查、点击、输入、抢焦点、切换/打开可见窗口；不关闭用户窗口。后台帮助进程如确有必要必须隐藏窗口，不能借静默命令间接打开 GUI。11 月 28 日窗口清单属于历史证据，本轮不复查，也不推断环境未变化。

继续允许官方文档、公开源码、配置 schema、官方示例/截图/视频的文本研究，以及不干扰桌面的 CLI 和隔离测试。明确区分文档确认、源码确认、本地契约测试、真实宿主执行和真实 GUI 验收；资料中的截图/视频不能替代用户环境实测。没有新的实现变更或失败，不为刷验证次数重复构建。

G1–G6 历史结果不变：G1–G4/G6 **未验证**，G5 **受限**。必须实机 GUI 的部分统一标记 **待安排 GUI 验证**，具体最小操作和预期证据见 design.md；只有用户明确安排时间/操作授权后才执行。GUI 尚未安排不是平台不支持或缺乏价值的证据，C 有限验证结论不变。

本轮仅更新本宿主 status/design，未使用 computer use、未盘点/打开/关闭窗口、未重跑模型/代码测试或重新打包；公共控制页和其他宿主文件未修改。

## PR #22 代码自审（2026-11-29）

已在独立 `harness/cursor` 分支完成四项代码自审并修复加载失败拦截、投影身份/完整文件校验、路径祖先预检和候选归档边界，详见 [自审记录](self-review-2026-11-29.md)。本轮隔离类型检查、两入口编译和 10 项不同的新增/受影响用例通过；仅测试小型 fixture 归档，没有重跑完整候选、G1–G6 或 GUI。旧候选不含新修复。

作者自审不等于外部批准；C 有限验证、原生环境待验证及云端暂缓不变。公共 strictBody 同名正文过滤由 #12 处理，未知 policy 字段映射问题仍为公共请求；不声称全字段无损加载。先前“未提交/推送”是历史记录，本分支已经授权 Git 交付并建立 Draft PR；当前仍禁止合并、自动合并和发布。

## CLI 发现与 Skill 规范增量核查（2026-11-29）

本轮在 `52ba27f` 上复查系统 PATH、官方 Windows 安装目录和 MSIX 登记，未找到 Cursor CLI，WSL 也未返回正在运行的发行版。Cursor 当前文档确认 Windows 原生 CLI、`--plugin-dir`、项目技能、`/plugin` 与 `Alt+Enter` Custom Mode。公开 CLI 参数未列出可在未登录状态下枚举已加载项目角色和插件组件的命令，ACP 文档将认证列在创建会话之前。安装脚本仅作文本核查，官方默认流程写用户 PATH 及安装目录。真实项目和插件发现仍待有可隔离的官方 CLI 后验证。

已修复可复现的 Skill 元数据问题。57 字符 Team ID 原先生成 65 字符 Skill 名，超出公开规范。现在拒绝超过 56 字符的 Team ID。显示名使 Skill 描述超限时改用带 Team ID 和 Leader ID 的简短描述，完整显示名保留在正文。普通 Team 的入口和描述保持原样。

隔离编译、Cursor 类型检查和 4 项定向用例通过。标准及 56 字符边界的实际 `.cursor-plugin/plugin.json` 均通过 Cursor 官方仓库固定提交 `5229aad` 下的 manifest JSON Schema。此结果覆盖静态格式，不计入 G1 真机发现。原生验收和 C 有限验证评级不变。

来源：[CLI 安装](https://cursor.com/docs/cli/installation)、[CLI 参数](https://cursor.com/docs/cli/reference/parameters)、[CLI slash commands](https://cursor.com/docs/cli/reference/slash-commands)、[ACP](https://cursor.com/docs/cli/acp)、[Cursor Skills](https://cursor.com/docs/skills)、[Agent Skills 规范](https://agentskills.io/specification)、[固定版本 manifest schema](https://github.com/cursor/plugins/blob/5229aad76c37451561c5b81a9b5072ae1c549a5b/schemas/plugin.schema.json)。

## Packaged delivery preview (2026-12-02)

The Cursor branch uses the shared strict-body loader from main after #12. An archive smoke test uncovered a custom-Team verification mismatch caused by an authoring-only documentation warning. The portable projection now omits that warning and retains all runtime diagnostics. The install receipt records which paths the installer added, preserving the distinction for manual cleanup. Legacy receipts remain readable and provide no ownership claim.

The Windows build with Node v24.13.1 verified 42 archived files and ran the extracted CLI through General Team copy, preview, verify, plan and install in disposable directories. Eight targeted tests and the Cursor type check passed. There is no native host execution in this round. Use the [English quickstart](../../../integrations/cursor/README.md) and the [issue drafts](follow-up-issues.en.md) for handoff.

The vendor renamed Cursor desktop to Grok Build. The documented Desktop and legacy CLI routes still use Cursor paths. The new `grok` terminal product uses separate paths and remains deferred. [Vendor announcement](https://forum.cursor.com/t/cursor-is-now-grok-build/179623) · [Plugin discovery](https://docs.grok.com/build/agents-window/plugins)

## Desktop marketplace release readiness (2026-12-03)

The release-preparation branch builds a separate `0.1.0-preview.2` desktop plugin directory and local submission plan. The 13-file candidate includes the native manifest, Skill, eight subagents, README, MIT license and SVG icon. Distribution repository, publisher confirmation and app verification remain blocking. The GitHub preview retains its own version and tag. Its publish job now independently validates the downloaded archive against checksums, an allowlist and its clean source commit. [English release runbook](marketplace-release.en.md) · [Native validation issue](https://github.com/CrewBeeLab/CrewBee/issues/32)
