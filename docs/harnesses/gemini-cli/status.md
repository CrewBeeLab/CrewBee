# Gemini CLI 适配状态

## 2026-12-02 预览交付

结论：`0.1.0-preview.1` 可构建、可试用。当前候选与已合入公共修复的 `origin/main`（`eb62253`）组合编译通过，现有 Team 无 strictBody 冲突；C08 和两项自审定向回归通过。按 [英文快速上手](../../../integrations/gemini-cli/PREVIEW.md) 从 checkout 构建、安装、选 Team、保护定制、卸载。构建依赖通过 Node 标准解析查找 TypeScript，独立 worktree 可复用工作区现有依赖。

新归档在 Windows、Node.js `v24.13.1`、官方 Gemini CLI `0.71.1` 的全新隔离配置中完成安装、原生发现和卸载。安装退出 0（约 22 秒），发现退出 0，Extension 为 active，三个原生角色与工具列表匹配；卸载退出 0（约 12 秒），重新列出为空，解包源仍在。重验使用 Registry SHA-512 匹配的官方包，校验归档、解包和安装文件；上次 18 秒超时是历史观察。最终归档更新了包内英文说明，运行文件与宿主验证所用归档逐字节一致。

真实模型协作、交互注册和刷新、Hook/Policy 执行、宿主内升级回滚、GUI 定制和未知字段严格诊断留给 [英文 issue 草案](preview-issues.md)。成员直连、再委派、会话恢复和持久审核门禁仍暂缓。此前轮次的证据和评级保留在下文。

日期：2026-11-28。结论：**有限验证**，尚未正式支持 Gemini CLI。

## 优先级判断（用户更新要求后）

1. 场景：需要重复执行仓库研究、交叉核验、独立审查的小型开发团队。原生基线已经能创建自定义子 Agent、在主会话委派、通过 Extension 分发、限制成员工具，并发执行独立工具调用；仅导出角色提示词没有充分增益。
2. CrewBee 候选增益：一份可编辑、版本化的 Team 源资产，同时表达任务范围、正式 Leader、成员协作边、工具权限、审查与交付要求；复用现有 loader/normalizer/render 后生成可追踪投影，对无法忠实映射的配置报错，而不是静默丢失。需通过定制再加载、越界委派拒绝、只读工具隔离验证，不能用“有 Extension API”代替产品价值证据。
3. 用户路径：原生 Extension 安装、`/agents`、`/memory show` 与自定义命令可以自然承载选择和观察；但当前仓库需单独构建、每次重新生成、一次启用一个 Team，且成员通信限 Owner 中转。完整 Coding Team 的现有工具、模型、指令引用不能直接等价迁移，增加的维护成本尚未得到实际用户验证。
4. 结合证据：已查官方网页、官方 `v0.71.1` 源码、npm 官方包元数据。支持 Extension agents/Hook/Policy、独立上下文、原生并行调度。预览标记、网页与版本源码差异、无成员直连、用户覆盖权限、未验证真实模型协作，是主要限制。详见 research.md。
5. 下一步只验证：公共加载链路 -> 原生格式 -> 边界契约 -> 无凭据宿主加载。通过判据是定制准确、非法配置显式失败、真实宿主发现全部成员/Hook/Policy；这仍不足以宣布完整协作支持。升级为“优先推进”还需用户授权的真实会话证明两个成员时间重叠、定向结果交接、独立 Reviewer、用户取消介入，并确认 Team 复用收益大于安装维护成本。

## 已有工作与范围调整

收到优先级修正前已新增适配器、Hook、示例 Team、隔离构建/投影/打包脚本；全部保留。此后不再扩展自动发布和 CI/CD，仅补齐最小验证与说明。未提交、推送、安装到用户配置或发布；没有调用模型、处理密钥或远端设置。

## 实际检查与结果

执行环境：Windows / PowerShell / Node.js `v24.13.1`。检查仅使用宿主专属输出目录；未运行根 clean/build/test/pack。

| 实际命令 | 结果 / 证据级别 |
| --- | --- |
| `node node_modules/typescript/bin/tsc -p scripts/harnesses/gemini-cli/tsconfig.json --noEmit` | 通过；隔离适配器及其公共依赖的类型检查 |
| `node scripts/harnesses/gemini-cli/verify.mjs` | 最终 9/9 通过；自动完成独占目录编译、Team 定制再加载、非法配置拒绝、只读工具列表/Policy、越界 Hook 子进程、输出拒绝覆盖、tar 解包逐文件哈希校验 |
| `node scripts/harnesses/gemini-cli/cli.mjs check --team-dir integrations/gemini-cli/teams/research-team --communication owner-relay` | 通过；Owner=`research-leader`，成员=`research-analyst` / `research-explorer` / `research-reviewer` |
| `node scripts/harnesses/gemini-cli/cli.mjs pack --team-dir integrations/gemini-cli/teams/research-team --communication owner-relay --out integrations/gemini-cli/.artifacts/finite-validation-20261128` | 成功生成本地目录、tar.gz 与 SHA-256 文件；未上传 |
| `Get-Command gemini` | 本机 PATH 未发现 CLI |
| 下载官方 `@google/gemini-cli@0.71.1` 供隔离加载 | 首次 curl 在 60 秒超时，得到部分内容；续传及较慢的并行下载随后主动停止。未校验完整包、未执行该包、未进行宿主安装/加载。部分文件保留于忽略的 `.artifacts/upstream/`，不可当作完整安装包 |

本地归档：`integrations/gemini-cli/.artifacts/finite-validation-20261128.tar.gz`，SHA-256：`2232ad08e70a00208dd50c6cbd88b212d1ae670d51bf02a2143c446610d267dc`。

**证据分级**：前五类本地实现检查证明公共加载/规范化/渲染链路与边界协议，不是原生宿主多会话测试。官方源码证明宿主具有并行调度机制，不证明本 Team 的模型实际触发并行。

## 未验证与后续条件

- 未运行真实 Gemini CLI 加载 Extension/agents/hooks/policies；未调用模型、未登录或使用凭据。
- 未完成两个实际成员重叠执行、结果交接、Reviewer 独立审核、用户取消/恢复。没有把模拟/单元测试当作宿主验收。
- 未验证 Hook 关闭/超时后的实际行为、用户设置覆盖、同名定义冲突和所有平台兼容性；`0.71.1` 是研究基线，不是生产支持承诺。
- 当前切片只支持显式源目录与单 Team，完整 Coding Team 的非 Gemini runtime 字段会拒绝；未接公共 CLI 安装入口或正式发行。
- 完整客户端可用后，先做临时 `GEMINI_CLI_HOME` 的无凭据加载实验；只有该实验与获得授权的真实协作验收通过，且用户复用成本评估为正，才扩展 CI/CD。下载限制不会被解释为平台不支持。

代码：`src/adapters/gemini-cli/index.ts`。集成与样例：`integrations/gemini-cli/`。脚本：`scripts/harnesses/gemini-cli/`。测试：`tests/harnesses/gemini-cli/adapter.test.mjs`。公共接口候选见 [integration-requests.md](integration-requests.md)；当前阶段无必须合入的公共修改。

## 原生 UI 补充结论（2026-11-28）

仍为 **有限验证**，本轮只做文档/设计修正。官方 CLI `0.71.1` 确有 `/agents config <name>` 的单成员运行参数 **TUI 表单**，默认 User、逐字段自动保存 `agents.overrides`，保存后 registry reload；它不是 Agent 创建向导，也不能编辑 Team 结构/职责/工具/审核流程。`/agents` 默认显示列表。固定版本源码还确认交互 `/extensions install` 与 reload，修正了旧网页限制带来的过度保守表述。

Companion 同 tag 为 `0.71.1 preview`，VS Code 要求 `^1.99.0`；已查官方 GUI 入口是扩展安装、启动终端和 diff 审阅。未找到完整 Team GUI 或可供 Gemini Extension 注册 Team 管理面板的官方机制。ACP IDE 只查到发现安装 Gemini CLI 的资料，版本、字段与资产往返未验，列后续阶段。

设计已改为：官方可用 TUI 参数编辑优先；整体 Team 定制采用普通作者会话辅助 + Companion GUI diff 审阅的候选路径，文件手工编辑降为高级/后备入口。作者会话必须与只读 Team 运行会话分开。源资产→投影保持单向，原生 UI 偏好独立保留；无官方 Team 回写/导出接口证据，当前也没有自动导入、漂移检测或三方合并实现。未知字段、同名/改名、双处参数冲突及升级保护流程写入 [design.md](design.md)。

新增验收清单覆盖模板复制 → GUI diff/TUI 定制 → 分层保存 → 精确加载 → 再编辑/升级保留定制，各步区分已核查源码、已有本地测试与尚未真机验收。更正取消说明为默认 Ctrl+C 取消请求、Esc 关闭对话框/焦点，未据此声称成员取消测试已完成。

本轮验证：读取官方固定版本命令、表单、保存回调、settings、Companion manifest 与最新官方页面；对修改文档执行本地链接及格式检查。没有启动 GUI/TUI、调用模型、读写用户 settings、安装扩展或新增实现/CI/CD；此前 9 项测试是上一轮结果，本轮文档修改不重新计算为真机或代码验证。先前 `.artifacts/finite-validation-20261128.tar.gz` 保留为历史实验包，其内 README 尚未包含本次 UI/快捷键修正，当前说明以仓库文件为准，不能作为新文档版本发布。

## 原生用户闭环验证轮次 2026-11-28

**结论：待验证（环境阻塞）；优先级保持 C 有限验证，复杂通信暂缓。** 本轮实际执行一次隔离客户端探测及有界本地资产实验；没有以离线结果代替宿主加载/执行，也没有因环境缺失判断平台无价值。

### 客户端、入口与证据

- 环境：Windows，Node.js `v24.13.1`；研究基线 Gemini CLI `0.71.1`，**实际客户端版本无法取得**。`where.exe gemini` 未发现命令；npm 全局目录和既有 npx 缓存的 Gemini package 检查均未发现安装。只查包路径/元数据，没有读取用户配置或凭据。
- 实际执行 `node scripts/harnesses/gemini-cli/native-loop-experiment.mjs`。脚本新建临时工作区与 `GEMINI_CLI_HOME`，只传进程启动必要环境、排除模型/认证变量；`gemini --version` 返回 **ENOENT**。未尝试安装、不重试之前下载、不执行不完整包、不进行登录。
- 可审阅记录：[evidence/native-loop-20261128.json](evidence/native-loop-20261128.json)。完整产物目录：`integrations/gemini-cli/.artifacts/native-loop-20261128-Kkglj5/`；含 `host-probe.json`、`evidence.json`、`conflict-decisions.json`，以及 v1-custom、v1-edited、v2-default、v2-resolved、rollback-v1 的源资产、原生格式投影和三份隔离 home fixture。
- 初次离线 fixture 的未引用冒号被 YAML 解释为对象，校验拒绝；修正为字符串后在新目录重跑成功，失败目录保留，细节在证据 JSON。该失败是实验构造问题，不是宿主失败或公共 parser 缺陷。
- 本轮重新执行 `node scripts/harnesses/gemini-cli/verify.mjs`：隔离 TypeScript 编译及 **9/9 契约测试通过**；新实验脚本 `node --check` 通过。没有运行共享根 clean/build/test/pack。

### G1–G6 判定

| 门槛 | 状态 | 实际证据与缺口 |
| --- | --- | --- |
| G1 官方接入与真实宿主发现 | **未验证** | 官方机制已研究，但隔离原生命令 ENOENT；无 Extension/Agent 真实发现结果 |
| G2 原生 UI/官方扩展或对话定制并保存 | **受限** | 只在本地副本写入角色 `CB-GEMINI-ROLE-V1-20261128`、Team 规则 `CB-GEMINI-RULE-V1-20261128`，保存源与投影。没有实际打开 `/agents config`、Companion 或作者对话；测试 settings 是脚本创建 fixture，不是 UI 保存证据 |
| G3 独特值、来源/版本与实际成员行为 | **未验证** | 离线投影含独特值、canonical IDs、Team version/digest；定义含 explorer、analyst、独立 reviewer 和 Owner。没有两个成员真实运行、时间重叠、交接或审查，不以文件数量宣称通过 |
| G4 修改角色及 Team 规则后真实重载生效 | **受限** | v1-edited 的两项值改为 ROLE-EDIT2 / RULE-EDIT2，经公共加载链路后在新投影核对成功；没有原生 reload 或执行行为证据 |
| G5 v1 定制→v2 升级→冲突处理→回滚 | **受限** | 新目录模拟 v2 默认值与 v1 两项定制冲突，显式脚本决定保留用户原文，版本升级到 1.1.0；未知 `experiment_metadata`、中文值、双空格及原注释保留。回滚源逐文件 SHA-256 与 v1 相同。原生 settings fixture 三份字节相同。未执行宿主升级/重载/回滚，无通用自动合并或冲突 UI |
| G6 同任务原生直接使用对照 | **未验证** | 两个真实运行臂均未启动，无耗时、点击次数、重复修改量或质量实测。下表是待验操作路径比较，不能据此声称实际增益成立 |

### `/agents config` 与源资产关系的实验结果

本地 fixtures 将 reviewer 的 `runConfig.maxTurns` 设为 **7**，生成 Agent frontmatter 仍为 **30**。Team 源未被该副本改写；覆盖副本在三个新 home 中哈希相同。这证明本适配的投影与该测试配置副本相互独立，**不证明宿主实际有效值为 7**。有效参数、保存作用域、重新打开 TUI 后的值、升级后偏好是否继续生效，都需要真实 CLI。测试未读取真实 `settings.json`，没有把任何用户设置复制到记录中。

### 原生对照与维护成本（待实测，不计为通过）

统一任务：Owner 让 explorer 和 analyst 分别研究两个独立只读材料，再把两份结果交给 reviewer，最后汇总；用相同角色内容、工具权限、模型/限额和任务输入控制变量。

| 项目 | 原生直接使用 | 当前 CrewBee 路径 | 待核实收益/成本 |
| --- | --- | --- | --- |
| 角色与规则定制 | 原生 Agent 文件/上下文，经普通对话辅助和 diff 审阅 | CrewBee 源资产，经普通对话辅助和 diff 审阅 | 双方都可借助原生界面；不能把聊天创建或 GUI diff 计为 CrewBee 独有收益 |
| 运行参数 | `/agents config` 保存 override | 同一原生表单；与源资产分层 | CrewBee 没有额外参数 UI 优势，反而需解释源/运行偏好的差别 |
| 应用变更 | 保存原生文件后重载/启动 | 保存源→check/project→检查包→安装/重载 | CrewBee 额外的投影步骤可见；未知工具/不兼容字段拒绝、Team 合同集中维护是候选收益 |
| 规则更新/升级 | 管理原生上下文/角色与用户 overrides | 另有源版本、digest、生成清单和源/默认冲突处理 | 原生也可共享上下文，不虚报其必然多处重复编辑；需要同任务实测再判断维护负担 |
| 并行与审核 | 宿主 invoke_agent / scheduler；Owner 串接审查 | 同样使用宿主能力，附 Team 提示契约与边界 Hook | 不把宿主能力或提示文档当作新增执行保证 |

### 下一步与待用户动作

先由用户提供可执行的完整 Gemini CLI 安装或明确本机已有安装路径；本轮不继续下载。随后才能验证隔离根内的安装/发现和 `/agents config`；需要真实模型时由用户在隔离会话完成宿主支持的登录并确认可用额度/调用授权，Agent 不接触密钥或代开服务。未到该阶段前，不将“需要登录”断言为已经观察到的错误。

客户端可用后只继续上述同一 Team 的 G1–G6：原生 UI 实际保存、两个成员/交接/独立审查、实际重载和偏好保留。成功前维持待验证，不扩建成员邮箱、再委派、复杂通信、独立 Studio 或 CI/CD，不提交/推送/发布。本轮其余 checkout 并行改动均保留。

## 不干扰桌面执行约束（2026-11-29）

已应用用户新约束：当前不主动操控桌面/浏览器，不抢焦点、点击输入、切换或打开可见窗口；不做 computer use 窗口盘点/截图巡查，不关闭用户现有窗口。后台帮助进程若需要启动必须隐藏窗口；静默命令也不得间接唤起登录浏览器或 IDE。

继续允许官方资料/公开源码/API/schema 检索与不干扰桌面的隔离 CLI 验证。UI 定制仍是产品目标，已有官方表单/Companion 证据仍仅为文档与源码确认。G2/G4 的 GUI diff、原生 TUI 实际保存，以及 G5 的可见升级/回滚检查统一标为 **待安排 GUI 验证**；最小操作和预期证据见 [design.md 的当前执行限制](design.md#当前执行限制2026-11-29)。等待用户明确安排操作时间与授权后才执行这些操作。

优先级保持 **C 有限验证**，总体结论保持 **待验证**；上轮 G1–G6 状态不变。2026-11-28 的 ENOENT 是最近一次实际客户端探测结果，本次没有重新探测或宣称环境仍未变化。客户端可用后，能静默完成的宿主发现、加载、只读模型运行可按既有授权边界继续；不会因暂不 computer use 而暂停全部工作或否定平台能力。

本次仅修改本宿主 status/design，并通过静默命令检查本地链接和 Markdown 结构；未进行桌面操作、启动后台帮助进程、下载、模型调用、安装或发布，也没有重跑已有代码测试。

## C08 公共修复定向回归（2026-11-29）

**公共 `$default` 加载缺陷已解决，Gemini 对应回归通过。** 本轮核对主 session 修改后的公共 parser，使用既有本地构建工具和依赖隔离编译，仅执行新增的一项测试：

```text
node --test --test-name-pattern="^C08 filesystem" tests/harnesses/gemini-cli/adapter.test.mjs
```

通过既有 `build()` 设置独占编译目录，并以 `CREWBEE_GEMINI_BUILD` 指向该目录。结果 **1/1 通过**；未重跑完整测试集。日志：`integrations/gemini-cli/.artifacts/build-Ktc1fb/c08-gemini-regression.txt`。

同一测试使用两个全新文件 fixture：仅含 `agent_runtime.$default.model: inherit` 时，公共 loader 成功解析且三名成员模型均投影为 inherit；增加 `reviewer.model: gemini-test-explicit` 后，规范化的 research-reviewer 采用显式值，其余成员仍 inherit。`gemini-test-explicit` 只是离线优先级探针，不是真实可用模型声明。原模板和已有 fixture 均未覆盖。

已同步关闭 [integration-requests.md](integration-requests.md) 的 C08 请求。真实宿主发现、UI、override 有效值及多成员执行仍未验收；G1–G6 状态不变，继续保持 C 有限验证 / 待验证。本轮没有改公共层、下载、GUI 操作、模型调用或扩大通信；完成该定向回归后收口。

## PR #19 代码自审（2026-11-29）

本次是作者自审，不是外部批准；仍为 **C 有限验证 / 原生待验证**。审阅基线为 `0e7e863`，共享基线为 `854ec24`。仅审阅本宿主增量，未改公共层。

- **原生接入**：核对官方 `v0.71.1` Agent frontmatter schema 与 Extension reference；manifest/context、agents、commands、hooks、policies 目录一致。发现、选择、刷新及 UI override 仍只有文档/源码证据；审核和并发要求仍是提示约定，未提升为强制运行能力。
- **准确加载修复**：显式启用公共 `strictBody`，所有加载 issues 均阻断输出；未分节正文、前言和重复正文标题不再静默丢失。补入先前遗漏的 Team scope、Leader 职责和成员委派说明；未知工具名命中 JavaScript 原型属性（如 `constructor`）现在明确拒绝。canonical IDs、模型优先级与不兼容 runtime 拒绝路径沿用既有代码和历史回归。
- **定制保留修复**：在写出前检查包路径白名单和输出路径祖先的符号链接/junction；已有目录仍拒绝。原生入口 manifest 最后写出，前序写出失败不产生可发现入口。未增加更新器或回写；未知 Team 字段仍保留于源资产，不表示均参与运行，fixture 回滚不等于产品升级器。
- **打包修复**：归档前核对清单、逐文件哈希、实际文件集合并拒绝链接；仅将清单内的明确文件交给 tar。tar 写唯一 `.crewbee-pack-incomplete-*` 暂存目录，成功后使用不覆盖已有目标的硬链接发布完整归档。失败暂存仅用于诊断，不作候选包；不支持硬链接的文件系统会报错，不降级为覆盖写入。校验和先发布，归档最后发布；中断可能只留下校验和，重试必须选择新目标。

**本轮新增验证**：已有依赖上的一次隔离 TypeScript 编译通过；`node --test --test-name-pattern='^self-review' tests/harnesses/gemini-cli/adapter.test.mjs` 的新增 2/2 通过；随后为 manifest 最后写出补充失败用例，仅重跑受影响 packaging 一项，1/1 通过。包括真实 tar 的白名单列表和 SHA 校验、注入 tar 失败不生成最终包、文件定制/额外文件拒绝、Windows junction 拒绝、正文与 Team 独特标记核对。CLI `node --check` 及 diff 空白检查通过。未重跑完整 verify/build/pack、历史 9 项/C08、G1–G6、宿主/模型/GUI；测试归档不是发行候选。

**公共剩余问题**：原共享基线的严格正文仍过滤与 frontmatter/reserved keys 同名的段落；主线程已通知将于 #12 修复，本分支不复制、不合入且未在更新后的合成树重测。另发现未知 policy/runtime 字段可能被公共 mapper 丢弃，已提交具体集成请求供公共层判断；不能宣称所有未知字段均精确加载。公开接口、完整客户端和真实协作验收缺口保持不变。
