# CodeBuddy Code 状态与优先级

日期：2026-11-28。结论：**有限验证**，不是正式支持。对象为 CodeBuddy Code CLI；不推广到 CodeBuddy IDE、WorkBuddy 消费端专家团或 Enterprise 全部入口。

最新进展（2026-11-29 B2）：官方原生包已获取并校验，真实宿主 manifest validate、插件发现与 4 Agent 重载计数通过。原有“宿主不可用”阻塞解除；插件 Leader 的 Web 主角色发现、保存/重载闭环仍受限。详见末节；早期记录保留为历史。

收敛诊断更新（同日）：一次同隔离状态重启已加载角色 B；插件 Leader 仍不在派发目录，settings 普通键可读而所测 dotted key 仍 404。**暂缓该 Web UI 集成及 Mods/UI/CD 扩展**，保留 CLI 插件切片为有限验证；分类与重启条件见末节。

当前分发准备候选为 `0.1.0-preview.5` Owner CLI 插件，用户路径见 [Quickstart](quickstart.md)，分发候选见 [marketplace readiness](marketplace.md)。Windows 2.187.0 曾验证指定 `.3` Owner 包的原生加载和角色计数，并对 `.4` 做了清单校验。主角色绑定、成员执行、模型行为、市场安装生命周期及 Web UI 仍待验证。

## 优先级判断（按用户最新修正）

1. **用户与原生基线**：希望跨项目复用代码审阅分工的小团队。原生 `/agents`、插件、Skills、Agent Teams 已能保存角色、后台并行、共享任务与发送成员消息；无需 CrewBee 也可完成一次多人代码审阅。
2. **新增可验证价值**：把 mission、共享 policy、成员职责、委派目标、审阅和完成约定保存为一个 Team 源资产；同一现有 loader/normalizer/renderer 精确生成插件；输出 Team 版本和内容摘要；对无法兑现的权限、技能、模型配置拒绝生成。当前已验证“资产到受约束插件包”的一致性，尚未证明实际任务质量或配置维护成本优于原生插件。
3. **用户路径与成本**：优先使用 CodeBuddy Code 自带 Web UI 的原生管理/选择/运行界面；文件编辑降为高级后备。当前原型仍需脚本打包，GUI 修改尚不能回写 CrewBee 源资产，也不能完整映射已有 Coding Team；增量成本仍需验证。TUI `/agents` 不等于完整 Team GUI。
4. **结合证据与不确定性**：官方插件与 Agent Teams 文档确认机制；2026-11-29 已取得真实插件发现/重载计数，但尚无权限执行和多 Agent 时间重叠证据。Hook 文档没有可靠的调用者角色标识，逐成员消息权限图无法宣称强制执行。详见 research.md。
5. **决策与判据**：停止扩大功能。先做无凭据的宿主命令/插件识别最小实验；用户后续已授权在隔离环境进行只读真实任务验证：同一自定义 Team 两次正确加载、两个真实并行成员、定向交接、独立 Reviewer、用户介入及越界/取消检查。若角色绑定或权限无法可靠兑现，退回后续阶段；若能自然完成且较原生配置减少重复维护，再升级为优先推进。当前接入缺口见末节。

## 范围修正前已形成的结果

- `src/adapters/codebuddy-code/`：纯插件投影、原生工具映射、SessionStart/PreToolUse Hook、拒绝无法映射的约束。
- `integrations/codebuddy-code/teams/buddy-review-team/`：可复制的四角色只读审阅源资产。
- `scripts/harnesses/codebuddy-code/`：隔离构建、打包、解包校验、预检与候选准备脚本。
- `tests/harnesses/codebuddy-code/adapter.test.mjs`：9 项契约/进程测试。
- 两个独占 GitHub Actions 文件：CI 矩阵和手动候选/可选 draft 流程；未托管执行、未设置 environment 审批、未发布。

这些内容保留供审阅，不因已有投入继续扩展，也不代表完整适配已验收。

## 已执行验证

- `node node_modules/typescript/bin/tsc -p integrations/codebuddy-code/tsconfig.json`：通过。
- `node --test tests/harnesses/codebuddy-code/adapter.test.mjs`：9/9 通过。
- `node scripts/harnesses/codebuddy-code/preflight.mjs`：通过，owner/direct-preview 各产出一个 12 文件插件包；tar 解包、所有文件 SHA-256、frontmatter、Hook 子进程拒绝越界目标检查通过。
- 本地证据保存在 `integrations/codebuddy-code/.artifacts/preflight-i17dWr/results.json`，输出目录独占、忽略版本控制；不清理共享 dist。
- `npm view @tencent-ai/codebuddy-code version dist.integrity --json`：查询时为 2.187.0；本机 PATH 中没有 codebuddy。
- 两个工作流使用现有 yaml 解析器校验结构通过；`node --check scripts/harnesses/codebuddy-code/release-candidate.mjs` 通过。候选准备和远端发布逻辑没有端到端执行。

## 最小宿主实验结果

判据：在隔离目录获取固定 CLI 包，不执行安装脚本，不登录或调用模型，使用宿主 `plugin validate` 检查生成插件。该实验只回答原生 schema 是否接受，不回答真实执行质量。

结果：**未完成，不能计为真机通过**。`npm pack @tencent-ai/codebuddy-code@2.187.0 --ignore-scripts --pack-destination <本宿主独占目录>` 长时间没有返回，已中断；官方 tarball HEAD 返回 200，但随后带超时参数的下载未收到有效内容，同样中断。隔离实验目录保留，未安装 CLI、未读写宿主配置。此网络现象不证明平台不支持插件。

本轮在“有限验证”判断和上述证据边界处结束，不继续扩展适配。重启条件：可用的固定版本 CLI 或成功获取的官方包；先完成无凭据原生校验，再在用户授权的会话中按 collaboration.md 取得真实协作证据。没有因未完成宿主实验而更改为完整支持。

以上是本地代码和协议验证；没有启动真实模型、没有真实成员间通信证据。没有提交、推送、用户配置覆盖、密钥处理或远端设置变更。其他 session 的改动保留。

## 待验证

原生主 Agent 加载和命名空间、主会话/成员工具限制、Hook 的真实覆盖范围、内部角色可见性、两个后台任务实际重叠、独立审阅、成员消息身份、停止/恢复、Windows Git Bash、Linux/Node 20 CI、市场缓存升级回滚。根公共接口请求见 integration-requests.md。

## 原生 UI 要求修正

2026-11-28 前一轮仅修改 research.md、design.md、status.md。查证 CodeBuddy Code 自带 Web GUI、当前 TUI 文档和官方 Mods/Jobs 接口；没有启动服务、登录、实际点选 UI 或新增实现。

- 已分开记录插件/角色发现选择、单 Agent 创建编辑、完整 Team 管理、运行中观察介入；区分 GUI、TUI、AI 对话辅助、文本编辑。
- 普通用户优先原生 GUI；缺少 Team 图形编辑证据时评估官方 Mods 小扩展或对话草稿，文件编辑仅后备。不新增独立 Studio。
- GUI 的角色保存字段/作用域、生成插件 Leader 可见性与刷新规则仍有关键未知；官方角色/工具模式描述还存在差异，不能声称 2.187.0 真机支持全部页面能力。
- 当前明确单向投影。无官方 Team 往返机制证据，无 GUI 回写实现；源/投影分离、未知字段保留、冲突预览和定制升级保护的目标及未实现部分已写清。
- 新验收路径“模板复制→GUI 定制→保存→精确加载→再编辑/升级保留定制”尚未通过；原有 9 项契约测试不能作为该路径通过的证据。

结论保持**有限验证**；完整 Team GUI 与双向同步为**后续阶段**。下一步仅在固定版本宿主可用时核对官方 UI 和公开保存格式，评估是否值得一个最小嵌入式编辑实验。本轮不重开构建、打包、下载或运行时开发。

## 原生用户闭环验证轮次 2026-11-28

结论：**待验证（环境阻塞）**，适配优先级仍为**有限验证**。本轮实际执行了宿主可用性、已有包完整性和隔离目录实验；没有启动真实 CodeBuddy 服务或模型，不据此判断平台无价值或不支持相关能力。

### 客户端、入口与证据

- 参考客户端为 `@tencent-ai/codebuddy-code@2.187.0`，本轮通过 `npm view @tencent-ai/codebuddy-code@2.187.0 version dist.integrity --json` 重新核对版本与官方包摘要。实际运行版本为 **null（未启动）**；实验环境为 Windows、Node v24.13.1。
- 官方 [Web UI](https://www.codebuddy.cn/docs/cli/web-ui) 入口为 `codebuddy --serve --port 7890`，文档描述主 Agent 管理、插件与任务界面。此命令本轮没有执行，GUI 字段、保存范围和插件 Leader 发现均未真机确认。
- `where.exe codebuddy` 返回 1；`Get-Command codebuddy,cbc,bun` 未发现命令。常见 npm shim、本地 bin 和应用目录检查也未发现可用客户端。这是已检查位置的结果，不证明整台机器绝无其他安装。
- 上轮保留的 `host.tgz` 实际含 **3,607,589 字节的部分内容**；本轮 SHA-512 与官方摘要不符，`tar -tzf` 返回 1：`Truncated input file (needed 6482944 bytes, only 0 available)`。这补充了上轮“未收到有效内容”的描述：收到的是不完整包，不能执行。没有再次下载或安装。
- 只读进程/端口检查发现 WorkBuddy-app；7890 的监听进程为 CordCCore，未确认是 CodeBuddy Web UI，因此没有连接或操作该服务。WorkBuddy 消费端不能替代本宿主。
- 新增一次性前置检查脚本 `scripts/harnesses/codebuddy-code/native-ui-probe.mjs`；运行命令为 `node scripts/harnesses/codebuddy-code/native-ui-probe.mjs`。它只检查 PATH、校验已有包并新建独占空配置/工作区，不启动宿主，不读取凭据。结果见 [持久化实验报告](evidence/native-ui-2026-11-28.json) 与 [tar 错误原文](evidence/native-ui-2026-11-28-tar.stderr.txt)。原始输出仍保留在 `integrations/codebuddy-code/.artifacts/native-ui-Wiv85a/`。

### G1–G6 验收

| 项目 | 状态 | 实际结果与缺口 |
| --- | --- | --- |
| G1 官方接入、真实宿主发现 | **受限** | 官方插件/Web UI 接入有文档依据；CLI 不可用且已有包损坏，未执行 plugin validate、加载插件或在选择器发现 Leader。 |
| G2 原生 UI 复制、定制、保存 | **未验证** | 未打开原生 UI；仅建立空的隔离配置与工作区，未创建宿主角色副本。入口字段、编辑源、保存作用域待实测。 |
| G3 独特值与实际加载/协作 | **未验证** | 模型调用为 0；没有定制值加载、来源/版本追踪、两个独立成员、交接或独立审查证据。 |
| G4 角色与 Team 规则再编辑 | **未验证** | 未执行原生修改、重载或新会话行为比较；不能以生成文本内容代替加载生效。 |
| G5 定制、升级、冲突、回滚 | **未验证** | 未执行宿主 v1→v2→回滚链路。现有拒绝覆盖输出测试不证明 UI 定制、未知字段与源原文可在升级中保留。 |
| G6 原生对照与实际增益 | **未验证** | 未运行同一任务的原生对照，尚无实测操作数、重复修改点或维护成本差异；不能宣称 CrewBee 已降低负担。 |

CLI Teams、Web Jobs、Agent Home **分别未验证**；不把 CLI 投影、任务界面文档和 WorkBuddy 进程相互替代。

原生对照方案保持同一只读代码审阅任务：原生 Web UI 创建/选择角色并派发两个调查任务，交由独立角色复核；再与 CrewBee 同样任务比较创建、重复修改、保存、重新加载和版本维护的实际操作。原生能否满足完整通信及审核路径本身也须验证，不能预设结果。CrewBee 的 Team 复用收益目前仍是待检验假设。

### 本地检查与下一步

本轮重新执行类型检查 `node node_modules/typescript/bin/tsc -p integrations/codebuddy-code/tsconfig.json` 通过；`node --test tests/harnesses/codebuddy-code/adapter.test.mjs` **9/9 通过**。这些只验证本地适配契约，不计入 G1–G6 的真实宿主通过项。没有根 clean、共享 dist 清理、用户配置写入、提交、推送或发布。

本次有边界实验到此结束。继续条件是提供可用的官方固定版本 CLI、完整且摘要匹配的包，或明确可操作的 CodeBuddy Code Web UI 实例；先核实隔离配置入口，再按 G1 顺序执行。若实际宿主要求登录，由用户完成登录，不收集密钥、不自行开通或购买服务。当前尚未到登录步骤，不能把“无账户”记为已证实阻塞。原生编辑不足且价值成立后才考虑 Mods 最小差异页，不因本次环境问题扩大实现。

## 不干扰桌面的执行约束（2026-11-29）

用户正在使用电脑。当前不主动操控桌面或浏览器 UI，不盘点窗口、不截图巡查、不点击输入、不抢焦点、不打开、切换或关闭可见窗口。后续如需后台帮助进程，必须隐藏窗口。此约束不否定原生 UI 产品方向，也不改变 2026-11-28 的 G1–G6 结果与“有限验证”优先级。

继续采用官方文档、公开源码/API、配置 schema、官方示例及其截图/视频分析入口、字段和保存机制；静默 CLI、隔离契约测试可以继续。资料结论标记为文档/源码确认，接口调用结果仅证明实际调用的接口，均不升级为真实 GUI 验收。本次只更新 status/design，没有新增宿主运行或测试结果。

G1 的 GUI 发现、G2 的交互保存、G3 的界面观察、G4 的 UI 重载、G5 的 UI 冲突/回滚反馈和 G6 的人类操作对照统一标记为**待安排 GUI 验证**。最小操作与预期证据见 [design.md 的验证安排](design.md#不干扰桌面的验证安排2026-11-29)。必须等用户明确安排操作时间/授权后才执行；即使之后 CLI 或服务可用，也不自动启动 GUI 操作。环境阻塞与操作时间限制分别记录，不把任一项解释为平台不支持。

## B2 静默原生接入与保存作用域（2026-11-29）

结论：**待验证；继续限定接入验证，暂缓 Mods/UI/CD 扩展**。完整宿主包已可用；单向插件可被宿主识别，但当前不能证明用户在原生 UI 定制后可准确保存/重载、避免双份维护。没有请求模型执行、登录、computer use 或打开可见窗口。

### 获取与运行

npm 缓存查询只有元数据条目，完整包的内容摘要对应缓存文件未发现。官方安装文档指向的 PowerShell 脚本提供腾讯云 COS release 源；只读取该脚本，没有执行其安装、PATH 修改或清理步骤。通过**一次不同路线的下载**获取 2.187.0 Windows 原生 ZIP：100,575,165 字节，1.59 秒完成，45 秒上限；SHA-256 与官方 checksums.txt 一致（`288daf949f75df1021bebdf6be715677d4f95e504c1678dd5cf06eb9c46606db`）。没有重试旧 npm 损坏包。[获取证据](evidence/b2-2026-11-29/acquisition.json)

包保留于 `integrations/codebuddy-code/.artifacts/b2-gDSsF2/`，解包后 `codebuddy.exe --version` 实际返回 **2.187.0**。隔离 pack 生成 `build-5UBJoP/crewbee-buddy-review-team`。新增可复用入口：

```text
node scripts/harnesses/codebuddy-code/host-preflight.mjs --exe <已校验的 codebuddy.exe> --plugin <插件目录>
node scripts/harnesses/codebuddy-code/host-api-probe.mjs --exe <已校验的 codebuddy.exe> --plugin <插件目录>
node scripts/harnesses/codebuddy-code/host-api-probe.mjs --exe <已校验的 codebuddy.exe> --plugin <插件目录> --scope-probe
```

脚本创建独占 config/home/appdata/temp/workspace，只继承必要系统环境，禁用更新，不继承账户/模型环境变量。API 实验以隐藏进程运行、仅绑定 loopback、使用临时无认证服务，无 `--open`；结束时仅停止本次子进程并确认关闭。`--scope-probe` 只修改自己创建的实验副本/配置，不修改传入插件、源资产或真实用户配置。修改后的副本仅是实验数据，不能作为校验清单有效的发布包。

### 真实结果

1. `plugin validate <plugin>` 返回 0、`valid: true`。输出明确是 manifest 校验，不能据此声称所有 Agent frontmatter、Hooks 和运行语义均通过。[校验输出](evidence/b2-2026-11-29/validate.txt)
2. CLI 顶层 help 同时列出两个 `agents` 命令，其中一个声称支持 JSON 角色清单；实际 `agents --help` 命中任务视图，`agents --json --plugin-dir <plugin>` 返回 1：unknown option。没有打开交互视图。预检保留非零返回，不伪报全部通过。[CLI 报告](evidence/b2-2026-11-29/cli-report.json)、[帮助](evidence/b2-2026-11-29/cli-help.txt)、[错误](evidence/b2-2026-11-29/agents-json-error.txt)
3. 真实 REST API 发现 `crewbee-buddy-review-team`，版本 `0.1.0-preview.1`、来源 `inline`、状态 `enabled`；派发目录只列出 `cli`，没有插件 Leader。[插件发现](evidence/b2-2026-11-29/api-baseline-plugins.json)、[派发目录](evidence/b2-2026-11-29/api-baseline-dispatch.json)
4. 在实验副本给 Leader 加 `mainAgent: true`；同时在隔离用户/项目 agents 目录分别写同名只读角色 `cb-scope-probe`，唯一描述为 USER-A/PROJECT-A。派发目录选择 **PROJECT-A、source=project**，仍没有插件 Leader。说明该普通项目角色确实被读取；不证明插件角色支持同一字段，也不证明提示词已执行。[作用域读取](evidence/b2-2026-11-29/api-scope-dispatch-before.json)
5. 仅把实验项目角色改为 PROJECT-B 后调用公开 `POST /api/v1/plugins/reload`，返回 `agents: 4`、`errors: 0`，证明宿主插件运行时重载了 4 个 Agent；随后派发目录仍为 PROJECT-A。插件重载不能在此样本中替代项目角色目录刷新，重启后行为本轮未验证。[重载](evidence/b2-2026-11-29/api-reload.json)、[重载后目录](evidence/b2-2026-11-29/api-scope-dispatch-after.json)
6. 实际 OpenAPI 声明 settings PUT 的 `scope=user/project/project-local`、默认 project-local。按该规范写隔离用户层 `codebuddy.mainAgent.default` 返回 **404 No mapping found**，未发现预期 config/settings.json。尚不能断言是所有设置路由、特定 dotted key 或具体运行模式问题；没有绕到内部 RPC、私有数据库或其他猜测路由。[OpenAPI 节选](evidence/b2-2026-11-29/openapi-excerpt.json)、[设置错误](evidence/b2-2026-11-29/api-settings-error.txt)、[实验报告](evidence/b2-2026-11-29/api-scope-report.json)

上述持久化证据将绝对工作区根替换为 `<workspace>`；原始日志留在宿主独占 `.artifacts/host-*`。没有把接口目录值、重载计数等同于模型执行、GUI 验收或 Team 资产回写。

### G1–G6 新证据与后续

| 门槛 | 本轮状态 | 变化 |
| --- | --- | --- |
| G1 | **受限（部分通过）** | manifest、真实插件发现、4 Agent 重载计数通过；CLI JSON 角色发现失败，Web 派发目录未发现插件 Leader。 |
| G2 | **未验证，待安排 GUI 验证** | 普通项目角色源优先级有真实接口证据；没有原生 UI 创建/保存证据。 |
| G3 | **未验证** | 能追踪插件版本及普通角色来源，但无模型任务、两个成员、交接及独立审查。 |
| G4 | **受限** | 项目描述 A→B 后插件重载仍显示 A；未验证角色行为、Team 规则更新及重启结果。 |
| G5 | **未验证** | 没有 v1→v2 冲突/回滚或未知字段保留闭环；实验副本不构成升级支持。 |
| G6 | **未验证** | 插件投影与宿主角色的维护分叉风险仍存在，无人类操作对照，不能宣称省步骤。 |

CLI Teams、Web Jobs、Agent Home 的真实协作均未运行。产品判断不变：Team 源资产可复用是候选增益，但“准确保存/重载且不双份维护”尚不成立为已验证能力；不生成额外宿主角色副本冒充问题解决。

本轮完成隔离 pack、原生 CLI/API 实验及脚本语法检查。原有 9 项测试的通过记录仍属于上一验证轮次，本轮没有重复运行公共测试或更改 C07/C08 parser。没有新公共集成请求。

确切用户动作：**当前不需要再提供安装包或全局安装，也不需要交出任何凭据。** 若继续人类闭环，请明确安排一次 GUI 操作时间；届时在隔离实例核对主角色管理的实际入口和保存产物。只有真实模型步骤要求登录时，由用户自行完成该隔离实例登录。插件 Leader 未被目录暴露、settings 路由 404 属于需要进一步版本/机制核验的问题，登录不是已证实的解决办法。此次有界工作到此结束，不自动扩大开发或发布。

## B2 单次重启收敛诊断（2026-11-29）

本轮只启动 **1 次** 2.187.0 服务，复用上轮 `host-api-IuAD1r` 的配置、工作区和插件实验副本，不另装版本、不改角色文件、不写 settings、不调用模型或 UI。新增 `restart-diagnostic.mjs`，命令：

```text
node scripts/harnesses/codebuddy-code/restart-diagnostic.mjs --exe <已校验的 codebuddy.exe> --probe-root integrations/codebuddy-code/.artifacts/host-api-IuAD1r
```

这是验证已停止服务的正常重新启动，不是崩溃恢复或运行中任务恢复测试。服务隐藏运行、仅绑定 loopback；检查后仅停止本次子进程，已确认退出。角色文件启动前后 SHA-256 相同。证据：[报告](evidence/restart-2026-11-29/report.json)、[重启后角色目录](evidence/restart-2026-11-29/dispatch.json)。

| 问题 | 收敛结果与分类 | 最小后续路径 |
| --- | --- | --- |
| 项目角色 A→B | **可修复适配问题：刷新策略。** 上轮 plugin reload 后仍为 A；此次同文件/同工作区新进程明确读到 `CB-SCOPE-PROJECT-B (project)`。已区分“缺少此次热刷新”与“无法加载文件”。不推断新会话无需重启，也不宣称提示词行为通过。 | 在未来路径中明确“保存后重启宿主并核对来源/唯一值”；无需复制第二套角色。当前不实现额外缓存或热更新框架。 |
| 插件 Leader 可见性 | **证据不足；2.187.0 本路径受限。** 重启后插件仍 enabled，但 Leader 仍不在主角色目录；普通项目 mainAgent 有效，插件 mainAgent 标记未解决。官方插件规范以子代理为对象，不能把普通角色选择能力推广到插件。没有足够依据归因于 CrewBee 某个可修复字段或宿主永久不支持。 | 先取得官方支持的“插件角色→主角色目录”明确契约或对应实现证据。缺少它时不创建用户目录 Leader 副本绕过，不继续 UI 集成。 |
| settings 路由不匹配 | **宿主版本限制：公开接口兼容性；底层根因证据不足。** 同一重启服务中 settings 列表和 `model` 单键均 200；`codebuddy.mainAgent.default` 单键 GET 仍 404，上轮同键 PUT 也 404。已排除“整个 settings API 不可用”这一过度结论；没有后端源码证明具体路由匹配原因。 | 要求明确公开接口的嵌套键表示法/修正契约后再接入。不上探私有路由，不猜编码或替代数据库写法，不通过覆盖整个对象绕过。 |

settings 对照证据：[普通键](evidence/restart-2026-11-29/settings-model.txt)、[主角色键](evidence/restart-2026-11-29/settings-role.txt)。官方 [HTTP API](https://www.codebuddy.cn/docs/cli/http-api) 与实际 OpenAPI 都描述通用 key 路由，但未查到解释本差异的额外约定；404 是路由未映射提示，不是登录错误。

可读代码核查：解包目录的脚本主要为 vendor sandbox/delete shims，没有独立的角色注册或 settings 路由实现。仅通过本次服务正常返回的 HTML 中真实资源链接读取官方前端入口 JS，未执行其代码；可确认它读取公开 settings 总表和使用角色目录，但不能由前端推出后端插件纳入条件。没有从二进制逆向私有状态，也没有请求 internal 接口。[检查范围和摘要](evidence/restart-2026-11-29/readable-code-review.json)

**最终路径判断：暂缓该 Web UI 集成。** 重启可解决已测普通角色目录更新，但未解决插件 Leader 选择和原生 UI 修改回到 CrewBee 单一编辑源的问题，合理完整用户路径仍不成立。G1 仍部分通过/受限；G4 增加“项目描述重启读取 B”证据，完整角色行为与 Team 规则验收仍受限；G2/G3/G5/G6 不变。保留 CLI 插件的有限验证成果，Mods/UI/CD 不扩展。

本轮语法检查、证据一致性和链接检查通过；没有重复构建或公共测试。当前无需用户操作、再次提供安装包或登录。重启本 UI 方向的条件是官方公开主角色绑定/保存契约足以形成单一编辑源；之后才安排用户已要求的 GUI 时间与模型验收，不把 GUI 操作或登录当作接口缺口的修复。

## 候选支持范围落地（2026-11-29）

已完成本轮授权的本地收口，版本升为 **0.1.0-preview.2**。生成 README、`crewbee-contract.json` 的 `support`、pack 报告、smoke 和预检输出均明确：实验性 CLI plugin/子角色资产范围；本适配器不支持 GUI 闭环；普通项目角色修改在已测路径需正常重启；模型行为、主角色 Team 执行及定制升级回滚未验收。单向源资产生成新目录，不复制或覆盖用户角色作为修复。

删除了生成 Skill/README 中把 `--agent` 写成可靠修复步骤的误导性说明；Skill 现在要求宿主确认精确主角色绑定，否则停止。历史观察明确限定到 `.1` 的 `buddy-review-team` owner 示例及其归档摘要，不能作为 `.2`、其他 Team 或 direct-preview 真机验收。

`pack.mjs`、`preflight.mjs`、`smoke.mjs`、`release-candidate.mjs` 和 Hook 测试补齐 `windowsHide`。AST 检查覆盖本宿主 9 个脚本及 1 个测试文件的 **10 处直接子进程调用**，全部显式为 true；这是调用参数检查，不声称对第三方二进制所有后代进程作了窗口实测。本轮没有启动宿主、后台服务或可见窗口。

验证命令 `node scripts/harnesses/codebuddy-code/preflight.mjs` 通过：隔离 TypeScript 检查、**10/10 契约/回归测试**、owner/direct-preview 各 12 文件归档 smoke（含摘要、包内 README/支持边界和 Hook 子进程检查）。新增测试防止新候选继承历史真机通过声明；现有输出拒绝覆盖测试继续通过。`release-candidate.mjs` 仅语法检查通过，未执行候选发布准备/CD；独占工作流只修正过时 tag 示例文字，没有激活。

最终预检记录为 `integrations/codebuddy-code/.artifacts/preflight-u7QGZ0/results.json`；pack 报告的 validation 是打包时快照，smoke 结果由预检单独记录。当前两个归档均 `realHostExecuted=false`、`modelExecuted=false`。[候选与校验索引](evidence/candidate-0.1.0-preview.2.json)

| 模式 | 独占产物目录 | SHA-256 |
| --- | --- | --- |
| owner | `integrations/codebuddy-code/.artifacts/build-Cmwj3u/` | `62988a163eddcd52819d195595f00a26999d47227bcaefb85c3434676d9116d9` |
| direct-preview | `integrations/codebuddy-code/.artifacts/build-YbZriS/` | `43f26c0c933d1d5156555792370f9a466ca1fe13092a11504c03c4b6058ed309` |

两者文件名均为 `crewbee-buddy-review-team-0.1.0-preview.2.tar.gz`，各自目录同时保留 pack-report 与解包目录。所有旧产物保留，未清理共享输出、未修改公共 parser、未提交推送或发布。无新增公共依赖请求。

仅余阻塞：插件 Leader 的公开主角色绑定、嵌套 settings 键契约、原生 UI 与 CrewBee 单一编辑源的往返机制，以及真实模型并行/交接/审查、GUI 与升级回滚验收。当前无需用户动作；这些不是再次安装或登录能解决的已知问题。CLI 保持有限验证，Web UI/Mods/CD 继续暂缓。

## 草稿 PR #17 代码自审（2026-11-29）

本轮审阅起点为 `370d657ed933c65f9cac8badff7116c565c30511`，属于作者自审，不是外部批准。评级仍为 **CLI 有限验证、Web UI 暂缓**；未启动 UI、模型或原生宿主，未运行 CD、发布或合并。

- 原生接入：保留官方插件 manifest、Agents、手动 Skill 与 Hooks 的现有切片；生成包要求精确主角色绑定，否则停止。Hook 缺少已验证调用者身份，不能强制每成员边或独立审查；`.1` 的原生加载证据没有扩大到新候选。
- 准确加载：目录库入口原先未启用公共 `strictBody`；现在先用公开目录 WithIssues 接口严格预检并拒绝错误，再沿用库的规范化/验证。生成 Agent 正文此前遗漏规范化 manifest 的 governance 与扩展字段，现在写入完整规范化 manifest，保持 Team/角色标识和模型/工具限制的既有失败拦截。
- 定制保留：实际 pack 路径始终使用独占新目录；已有目标及逐文件写入碰撞会失败，输出路径检查和归档符号链接检查保留。源资产不被修改。这不是产品升级器，也不构成 G5 通过。**规范化快照不是源文件备份，未知嵌套 runtime/mission、Team policy 约束未保证保留或生效**；仍须保留原文，公共 strict-source/unknown-field 契约另行处理。
- 打包边界：归档改用枚举文件清单，tar 成功后才将 `.partial` 提升为最终包。候选准备此前只相信报告：现要求通过预检的干净源码提交与当前 HEAD 相同，实际归档、报告与 smoke 摘要一致，解析真实路径阻止越出宿主工件根；使用一次读取并验证的字节写入候选，不再复制后来可能变化的文件。已有 tag 检查不等于发布获准。

新增/受影响验证：`node --test --test-name-pattern=self-review tests/harnesses/codebuddy-code/adapter.test.mjs tests/harnesses/codebuddy-code/candidate-integrity.test.mjs` **5/5 通过**，覆盖严格入口、manifest 规则保留、篡改归档/读取快照、旧提交或脏来源、模式替换与真实路径越界；隔离 `tsc -p integrations/codebuddy-code/tsconfig.json` 通过。仅新增测试运行，未重跑历史完整套件。

因 tar 逻辑实际变更，另运行一次 owner pack 与对应 smoke：12 文件通过，版本 `.3`，SHA-256 `037b77448989f86dcc821604eaa651fc3953762b3f55d5fc5fbc9eee18242970`。本地证据为 `integrations/codebuddy-code/.artifacts/build-HRchhf/pack-report.json`，忽略目录不作为公共下载链接。没有重跑 direct-preview、完整 preflight、候选发布准备、G1–G6 或宿主验收；本次包不能凭历史 `.2` 预检进入 CD。候选准备的失败边界是离线测试，非实际发布端到端验证。

公共依赖：#12 / `harness/shared` 已报告在 `1de157d7fb994b6f174d81c07ec7353c1af82d0e` 修复 strictBody 的 frontmatter 同名正文冲突；本分支未合入或复制公共代码、未重复公共用例。当前入口会拒绝其返回的 error。未知字段契约仍是技术事项，无需用户登录或桌面操作。插件 Leader/Web 绑定、公开 settings 嵌套键契约、真实模型协作与 UI 闭环仍未解决；本轮不扩大实现。

## CLI preview handoff (2026-12-02)

The draft uses `main` as its base after the shared loader changes landed in #12. The preview produces a local Owner archive for each selected Team. The extracted README and [quickstart](quickstart.md) describe session-only loading, source ownership, choosing and switching Teams, rollback, unloading, and where to report a problem. The direct-preview archive has a separate filename for messaging experiments.

For the previous exact `.3` Owner archive (SHA-256 `037b77448989f86dcc821604eaa651fc3953762b3f55d5fc5fbc9eee18242970`), Windows 2.187.0 returned manifest validation success and inline enabled, and counted four agents with zero reload errors. A process-level `--agent` surfaced as a default string while the dispatch catalog exposed only `cli`. The documented plugin `settings.json` default was read but also left the dispatch default at `cli`. ACP empty session creation required authentication for both variants. The observations leave actual primary-role and per-member identity unverified. See [issue drafts](issue-ready.md) for completion criteria and [the PR checks](https://github.com/CrewBeeLab/CrewBee/pull/17/checks) for candidate build and smoke results.
