# Kimi Code 适配状态

## 2026-12-03 发布准备

样例候选升级到 `0.1.0-preview.2`。新增 MIT 正文、官方字段可读的展示元数据，以及从最终 ZIP 复核清单和逐文件摘要的预检。CLI 仍能检查未附许可的旧版导出。Windows/Ubuntu CI 共用独立构建脚本，归档、SHA-256、验证回执和审核材料进入候选目录。

本地检查与远端阻塞分别记录。维护者审核、正式资产 URL 安装、Desktop 和模型协作仍待验证。Kimi Work 的个人插件送审公开可查，其结果能否进入 Kimi Code Official 或 Curated 尚待 Kimi 确认。见 [发布预检和渠道说明](release.md)。

## 2026-12-02 可构建预览交付

当前交付为 **Kimi Code CLI preview candidate**。安装、选择 Team、定制保护与卸载步骤见 [English user guide](../../../integrations/kimi-code/README.md)。#12 已合入 `main`，当前分支包括共享的 `strictBody` 修正。Kimi 专属的 `verify.mjs` 通过 32 项测试并生成带 SHA-256 回执的八文件 ZIP。

最终 ZIP 解压后，在隔离的 Windows Kimi Code CLI 2.8.1 上通过官方本地 REST 安装与卸载。托管目录的八个文件与解压文件完全一致，卸载后安装记录消失，托管文件和原始文件均保留。

11 月 30 日曾按授权提交一次只读共同任务。官方宿主接受提示，但首个 Leader 回合以 `provider.auth_error` 结束，服务端报告当前账号订阅无权使用 Kimi Code。原生记录显示没有成员、工具调用、交接或 Reviewer 运行。这些限制不阻塞预览交付，后续验证见 [issue-ready English follow-ups](follow-up-issues.md)。

日期：2026-11-28。结论：**CLI 有限验证；桌面、VS Code、Web 为后续阶段**。这是依据本轮用户补充优先级规则做出的范围调整，不以已写代码作为继续扩张的理由。

## 2026-11-29 原生安装、角色绑定与定制保留

在 Windows 隔离根运行官方 Kimi Code CLI **2.8.1**。使用本地 REST 安装插件、创建空会话，读取宿主写入的 `agents/main/wire.jsonl` 中 `profile.bind`。五个本地进程均正常退出 `0`；占位模型端点收到 **0** 请求。

| 目标 | 实测结果 |
| --- | --- |
| 原生安装 | `POST /api/v1/plugins` 接受同一 Team 的本地 v1、v2 默认候选和 v2 保留候选，均返回业务码 `0`。插件详情无诊断，托管副本的 Team source version 从 `1.0.0` 更新到 `2.0.0`，原生插件版本字段始终为 `0.1.0-preview.1` |
| 准确加载 | 四个插件角色被实际绑定，宿主记录渲染后的系统提示和工具；Leader 的绑定记录包含三个 Team 委派目标。三份 `audit-reviewer` 用不同正文和工具作对照，实际结果为项目（`Grep`）优先于用户（`Glob`），用户优先于插件（`Read`、`Glob`、`Grep`）。记录未提供源 Markdown 路径，通过各文件独有的标记、工具列表和 SHA-256 对照识别来源 |
| 定制保留 | 托管目录的额外手改在冷启动时生效，随后官方重装默认 v2 直接覆盖。把角色和 Team 定制保留在一份独立源资产并导出后，冷启动仍绑定两项定制、角色原文和新增的 v2 使命内容。源文件和独立备份前后哈希一致，未知扩展字段保留在源 manifest。原生托管副本不负责合并 |

重装预检现可将托管副本与独立留存的旧导出按字节对比。发现托管侧改动或重写 provenance 时返回失败，不触发原生安装。具体命令见 [用户路径](design.md#编辑源单向投影与冲突规则)。真实托管副本与独立旧导出匹配时可列出候选变更；使用实测托管修改文件重建的副本会被拦截。

G1 本地 REST 安装、发现和绑定通过。准确加载已验证到会话构建后的系统提示、工具和委派目标；未提交用户提示，无法判断模型如何遵循正文、后台并行和审核协议。G5 在独立源保留、原生重装和冷启动部分通过，GUI 定制、完整升级/冲突合并体验和 G6 尚未验收。评级维持 **C 有限验证**。官方接口与日志形状见 [插件说明](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/plugins)、[会话存储](https://www.kimi.com/code/docs/en/kimi-code-cli/guides/sessions)。

## PR #15 代码自审（2026-11-29）

审阅起点 `ce80e24`，本地公共基线 `854ec24`；仅审阅并修复 Kimi 增量，没有合并、cherry-pick 或修改公共层。以下是开发者自审，不是外部批准或原生验收。评级保持 **C 有限验证**。

| 范围 | 结论与代码位置 |
| --- | --- |
| 原生接入 | `src/adapters/kimi-code/index.ts` 的 header/plugin/start 生成路径保持 Markdown Agent、用户级插件和具名新会话入口。`start` 不会切换主身份；后台协作是提示约定，严格 Team 边界仍拒绝。未新增发现、遮蔽、刷新实测 |
| 准确加载 | `loadKimiTeam` 启用公共 `strictBody` 并拒绝全部 load issues；修复非标题正文/重复标题可能静默丢失。`projectKimiTeam` 传入 manifest 的 `promptProjection`，补齐 Leader 职责和治理信息；未知 manifest 扩展保留源文件并明确诊断不生效。工具映射用 own-property 检查，拒绝 `constructor` 等原型属性名称 |
| 定制保留 | `writeKimiBundle` 保持新目录 + `wx`，拒绝既有目标与路径穿越，不写源资产。验证/打包增加根与内层链接检查，Python 同时拒绝 Windows junction；碰到已有 ZIP 或 `.sha256` 保留原字节。没有新增升级器、同步或托管副本漂移检测 |
| 打包边界 | `verifyKimiBundle` / `package.py` 不再允许 hash manifest 任意扩展归档集合：只允许声明的角色和固定入口文件，校验 Leader、唯一 ID 与 native manifest。ZIP 在独占临时目录完成回读后，以 create-only 硬链接写出，最终 ZIP 最后出现；故障清理只针对本次创建的临时内容/回执 |

本次实际检查：

- 宿主独占 `tsconfig.json` 的 `tsc --noEmit` 通过；esbuild 只编译本次回归所需的 adapter，不构建完整 CLI/发行候选。Node `v24.13.1`，既有依赖，无安装或下载。
- 新增 `self-review.test.mjs`：最终 **9 项通过**，分 8 项回归和 1 项 junction 检查运行。包含正文丢失、字段投影、原型属性、白名单扩展、错误原生声明、ZIP/回执碰撞、写入/发布故障注入及链接目录。
- 初始新增 8 项在旧实现上均失败；修复后的第一轮有 1 项测试误用了公共 renderer 的固定顶层标题标签，改用受支持的子字段标签后通过。这是测试断言修正，不改公共 renderer；最终新增 junction 用例未在旧实现重跑。
- 仅重跑 3 项受影响既有测试：定制重载、既有目录/手改检测、ZIP 字节一致/拒绝覆盖。junction 防护补齐后只再跑其中 1 项打包检查，通过。
- 本轮日志保存在忽略目录 `.artifacts/pr-self-review-20261129-a2f84e1b/`，不属于公开 PR 产物。公共 frontmatter/body 冲突修复由 #12 负责；本地回归没有把尚未合成的公共修复当作已验收。

未重跑完整 `verify.mjs`、根构建/测试/打包、G1–G6、模型、安装、环境探测或 GUI。历史 21 项和离线 7 项仍是历史证据，不等于当前完整套件结果。PR 自动 CI 不等于原生验收。

剩余限制：公共 parser 对已知结构内的未知字段尚无完整诊断（例如 `runtime_config.network_policy`、未知 policy 字段），原文件未改但不能宣称该策略生效；已提交独立公共请求，未在宿主复制 parser。`check-user-loop.mjs` 是依赖历史下载残片的实验脚本，非全新环境的一键原生验收入口，本轮未重跑。未解决原生宿主、同名遮蔽、GUI/双向回写及实际收益缺口，不扩大发布范围。

## 价值与自然入口判断

1. **用户/任务**：已维护 CrewBee Coding/领域 Team、需要在 OpenCode 与 Kimi 间复用工作方法的开发者；尤其关注专项实现、独立审查和交付证据。仅使用 Kimi 的基线已经有 Markdown Agent、插件分发、后台并行、隔离上下文、结果回传、任务观察与取消；实验性 Tower 还提供分支与审查。因此再建调度器没有明确增益。
2. **新增价值**：一份 CrewBee Team 源资产，经现有公共 loader/normalizer/renderer 生成各角色一致的共享规则、规范身份和本地可核验产物；工具/权限/模型不兼容时明确失败或要求显式宿主绑定。已验证源资产修改可以影响生成结果，坏成员不会静默丢失，只读成员不能通过映射获得 shell/写入/委派权限。跨宿主真实交付质量提升尚未验证。
3. **使用成本**：优先原生 GUI 管理/审阅，在无 Team 表单时由对话助手定制源资产→导出→原生安装→具名新会话；手工文件编辑只作高级后备。多一个生成与重装环节、未证实 GUI 主角色选择/完整 Team 编辑和回写，仍有摩擦。插件仅用户级、低发现优先级；项目同名定义可遮蔽，`/new` 不保留 Team 选择。对只使用 Kimi、只需少数 Agent 的用户，增益不足以支持优先推进。
4. **结合机制**：官方当前 Markdown/插件/后台任务接口合理，不需要通用运行时。主 Agent allowlist 的文档概括与源码条件分支有差异；模型策略、按路径权限、技能/指令附件、内部角色隐藏不能直接等价映射。详见 research.md。原生加载与运行门禁未通过前不标正式支持。
5. **下一步判据**：只做无凭据的原生加载/参数实验；后续在获得真实宿主与模型运行授权时完成两成员并行、Owner 定向续接、只读审查、取消恢复、用户介入及负向委派。全部通过且用户确认资产复用减少维护成本，才升为“优先推进”；若需私有接口或另一套调度器才能实现，则降为“后续阶段”。

## 已保留的本地切片

### 原生 UI 优先修正（2026-11-28）

已更新 research.md 与 design.md，按 Desktop 1.5.1、CLI/Web 2.8.1、VS Code 0.10.0 源码基线分别核对四类入口。Desktop 插件 GUI、全局指令自由文本和任务面板有官方依据，但**未证实完整 Team 编辑器或官方双向回写**。VS Code 模型/MCP/编辑器设置不混同 Agent 定制表单；不再把手改 YAML/Markdown 作为普通用户默认路径，也不假设 `/agents` 向导。

设计明确源资产唯一性、单向投影、native managed copy 修改的检测缺口、未知字段保留与升级冲突的人工审阅；补充“模板复制→可用 UI/对话辅助定制→保存→精确加载→再编辑升级保留定制”验收。完整 Team GUI 定制标为未确认并给出替代路径，没有自动回写/导入实现。优先级不变：CLI 有限验证，其他客户端后续阶段；没有启动 Studio 或扩大开发。

本次仅修改三份文档，完成官方来源与文档文本检查；没有真实 GUI 操作，没有重跑既有代码测试，下面的 21 项通过记录属于前一轮本地实现验证。

- `src/adapters/kimi-code/`：公共 Team 加载与规范化复用、原生 Markdown/插件投影、诊断、create-only 导出、内容哈希核验、独立 CLI。
- `integrations/kimi-code/`：四角色可定制样例及显式宿主绑定。
- `scripts/harnesses/kimi-code/`：隔离类型检查/构建、契约验证、确定性 ZIP 打包；不接触根 dist、不执行根 build/test/pack。
- `tests/harnesses/kimi-code/`：本地契约和打包负向测试。不是多 Agent 真机实测。

在优先级修正前已运行 `node scripts/harnesses/kimi-code/verify.mjs`：独占类型检查与 19 项测试通过。修正后只补了源资产修改回读、内置身份冲突两个有限验证，并移除对用户 Team 自动声明 MIT 的不当元数据；同一验证命令再次通过，最终 **21 项测试全部通过**，CLI list/export/verify、ZIP 读取与哈希通过。最终产物在 `.artifacts/harnesses/kimi-code/build-1hrYMq/`，属于被忽略的本地证据。

最终示例 ZIP 的 SHA-256：`62f038ccae323f83624414ab7b0d712aa905eb293c52381f345f6f6200ebf9a5`。生成的许可元数据留空，由资产拥有者决定许可；没有对用户源资产擅自重新授权。

另对归属内 21 个文本文件检查尾随空白、冲突标记和私有路径：0 issues。根 package/lockfile/tsconfig/bin 未产生本 session 的改动。

## 无凭据宿主最小实验

- `Get-Command kimi`：PATH 没有 Kimi CLI。
- `npm view @moonshot-ai/kimi-code@2.8.1 version dist.unpackedSize dist.tarball --json`：成功，版本 2.8.1，解包大小 57,322,139 bytes。
- `npm pack @moonshot-ai/kimi-code@2.8.1 --ignore-scripts --pack-destination <isolated-probe> --json`：持续等待无成品，主动中断，未运行包脚本。
- 直接从同一 npm 官方 tarball 地址用 `curl --max-time 55` 下载：退出 28，55 秒超时，收到 5,148,298 / 16,853,890 bytes。部分下载保留在 `.artifacts/harnesses/kimi-code/native-probe/`，**没有解压、安装或执行**，不是可用产物。

结论：宿主取得实验受网络下载限制，不能据此判断加载成功或能力不支持。未读取真实用户配置、未登录、未调用模型，也未完成原生 parser/主 Agent 选择验证。停止扩大实验；后续使用已有 Kimi 2.8.1 的隔离环境，按 collaboration.md 的判据验收。

暂不创建 Kimi CI/CD 工作流，不安装到用户配置，不登录、不调用模型、不提交、不推送、不发布。已存在的代码和 ZIP 保留供审阅。其他 session 的修改不在本 session 写入范围内。

## 未完成与限制

- `kimi` 未在当前 PATH 中发现；初始宿主状态未知，没有读取用户凭据。
- 真实宿主加载、两成员实际并行、权限继承、越界委派、同名遮蔽、取消恢复、TUI 操作均未通过本轮验收。
- 当前没有自动套用完整内置 Coding Team：不可映射附件/权限会显式报错，需要公共接口集成后再决定范围。
- 没有完整宿主运行控制器；生成的协作约定依赖原生执行与模型遵守，未宣称完成共同验收。
- `docs/architecture.md` 当前仓库不存在；以 README、公共源码、贡献/发布文档作为实现依据。

## 原生用户闭环验证轮次 2026-11-28

本轮结论：**待验证（环境阻塞），C 有限验证优先级不变；暂不扩大适配**。本轮做了有输出证据的环境探测与源资产保留实验，不把离线生成当作真实宿主加载或判为平台无价值。

### 实际环境与执行

- 写入前检查最新共享工作树，保留其他 session 的公共文件/宿主修改。本轮只新增本宿主 `probe-host.ps1`、`check-user-loop.mjs` 并更新本状态文档；输出全部在宿主独占 artifacts。
- 执行 `node scripts/harnesses/kimi-code/check-user-loop.mjs`；隔离类型检查和构建通过。脚本只在新目录创建文件，无覆盖、删除、依赖安装、网络下载或用户配置写入。
- CLI：当前 PATH 未找到 `kimi`，所以没有实际 CLI 版本可报告；研究基线仍为 2.8.1。当前进程、常用安装目录候选、VS Code 扩展目录未发现可确认的 Kimi Code。探测是有限范围，不宣称磁盘绝对没有其他安装。
- Windows 卸载记录发现 **Kimi 3.2.1**，可执行文件版本资源为 ProductName/FileDescription `Kimi`、ProductVersion `3.2.1.0`。这不能证明它是 Kimi Code Desktop 1.5.1；没有启动它、读取其配置或逆向应用内容，也不把该名称匹配当 G1 通过。
- 对已有 5,148,298-byte CLI 下载做只读 gzip 完整性检查，得到 `EOFError: Compressed file ended before the end-of-stream marker was reached`。未解压/执行，**本轮下载尝试为 0**，没有循环重试。
- 新建隔离 config/project 空目录，但由于无已确认可运行宿主，没有把它们描述为真实安装或有效 `KIMI_CODE_HOME` 会话。未调用模型、未处理密钥、未做 GUI 操作；Desktop 不继承离线/CLI 结论。

### 证据目录

最终证据：`.artifacts/harnesses/kimi-code/build-kV7L8G/`（本地忽略目录，不发布）。

| 文件/目录 | 实际内容与证据类别 |
| --- | --- |
| `environment.json` | PATH、进程、卸载记录、扩展与常见安装入口的只读元数据探测；无凭据读取、无下载 |
| `app-candidate.json` | 已安装 Kimi 可执行文件版本资源；只说明身份未确认，没有启动 |
| `prior-download-check.json` | 旧下载大小、gzip 失败退出与 EOF 原因；原文件保留 |
| `receipt.json` | 当前源码构建后的离线断言、所有阶段目录；显式 `nativeHostExecuted/guiOperated/modelCalled: false` |
| `v1-custom-source/`、`v1-custom-plugin/` | 首次角色与 Team 规则唯一标记；公共 loader 重读与投影，不是 native 发现 |
| `second-custom-source/`、`second-custom-plugin/` | 第二次同时改 Reviewer 内容与 Team 规则；检查新值出现在生成结果 |
| `v2-default-*`、`v2-kept-custom-*`、`conflict-decision.json` | v2 默认值与保留用户值的候选并列；**脚本设定的冲突及 keep-user 决策**，不是自动冲突检测/人类 UI 操作 |
| `rollback-v1-*` | 新建回滚候选，生成文件与 v1 逐字节一致；没有回滚真实 native 安装 |

唯一值：首次角色 `CB-KIMI-ROLE-V1-20261128`、Team 规则 `CB-KIMI-RULE-V1-20261128`；二次角色 `CB-KIMI-ROLE-V2-USER-EDIT`、规则 `CB-KIMI-RULE-V2-USER-EDIT`。未知 manifest 字段 `local_extension.owner_note` 和 Agent 原文段落均保存在源快照中。原始样例与 v1 源快照 hash 在实验前后不变。两成员 explorer/executor 和独立 reviewer 的生成文件被分别检查，**没有实际 Agent 运行**。

### G1–G6 判定

| Gate | 本轮判定 | 证据、限制与下一步 |
| --- | --- | --- |
| G1 官方接入和真实宿主发现 | **未验证：环境阻塞** | 官方机制已有文档；没有已确认可执行 CLI，旧下载损坏。插件角色发现、同名 project/user/plugin 遮蔽未实际运行；不能由文件存在推定发现成功 |
| G2 原生 UI/辅助定制与保存 | **未验证：环境阻塞** | 没有 Kimi Code GUI 会话；本轮只创建实验源快照，非人类操作。完整 Team 表单仍无证据；后续用宿主对话辅助 + 原生 diff 审阅并记录真实字段/保存路径 |
| G3 首次实际加载、两成员交接与独立审查 | **未验证：环境阻塞** | 离线 marker/三角色投影检查通过，但没有宿主加载来源、模型执行、并行/交接/审核证据，不能判 G3 通过 |
| G4 二次修改与实际重载 | **未验证：环境阻塞** | 两项新值经公共 loader 及 renderer 进入新插件目录；真实 native managed copy 重装/刷新与执行行为未验证 |
| G5 升级、冲突、重载、回滚保留定制 | **受限：仅离线部分验证** | v1/v2/保留定制/rollback 均 create-only，未知字段与源原文保留，v1 未变；冲突决策是脚本模拟，没有真实用户确认和宿主升级，整项不能判通过 |
| G6 同一任务的原生对照 | **未验证：未执行原生任务** | 下表仅比较实际本地产物操作与已知设计步骤，无运行耗时、真实点击数或质量收益数据 |

### 原生对照与维护负担

对照任务固定为：两成员分别只读检查同一小项目的代码与测试，Owner 传递结果给独立 Reviewer，角色回答需带上述唯一标记。该任务本轮没有在任何 native 客户端执行。

| 比较项 | 原生直接使用（文档预期，未实测） | CrewBee 本轮实际离线结果 / 额外成本 |
| --- | --- | --- |
| 定制来源 | 直接维护 native profiles；共享规则可自行设计放在指令文件或各角色 | Team 源 + bindings + 生成插件，存在额外表示层 |
| Team 规则变化 | 具体重复修改点取决于用户原有组织方式，不能预设一定要改四处 | 改一份 policy，规则确实出现在多个生成 profile；这是离线可验证增益 |
| 修改生效 | 原生目录发现或原生插件重装，真实刷新步骤未测 | 在原生步骤前额外有一次导出/诊断/hash 核验；managed copy 改动仍不能自动回写 |
| 升级定制保留 | 无统一自动合并保证，需要检查差异 | 本轮保留多个候选和源原文，仍需显式人工决策；没有自动省去合并成本 |
| 少量 Agent 场景 | 原生文件可能更直接 | 尚无证据证明增加生成与重装环节值得；不扩大 CI/CD 或独立 UI |

### 下一步与待用户动作

用户需要提供或指定**已可运行的 Kimi Code CLI 2.8.1（或同意改用的明确版本）**；若模型未登录，由用户在目标宿主完成登录。本轮没有自行开通、购买或接触密钥。当前只读验证任务已有推进授权，不重复申请同一实验许可；登录/安装或使用真实配置仍是独立待处理动作。

环境具备后只补一次受限 native 轮次：隔离根安装 v1 → 核对四个 profile 与来源 → 加入同名项目角色 marker 验证遮蔽 → 两成员只读运行与 Owner/Reviewer 交接 → 修改角色和 Team 规则 → 重装/新会话核对 → 保留定制的 v2 与回滚 → 原生直接使用同题对照。按下述 2026-11-29 约束，优先静默 CLI，GUI 部分等待安排。缺少宿主时不再重试下载；没有通过证据前不将 G1–G6 改为通过，也不因环境阻塞宣称机制不成立。

## 不干扰桌面的执行约束更新 2026-11-29

- 用户正在使用电脑，当前不主动操控桌面/浏览器 UI，不抢焦点、点击、输入、打开或切换可见窗口；不通过 computer use 盘点窗口或截图巡查，不关闭现有窗口。
- 官方文档、公开源码/API、schema、示例、官方截图/视频及静默隔离测试仍可继续；后台帮助进程必须隐藏窗口，不自动打开浏览器或登录窗口。没有因此暂停全部研究，也不据此判断宿主能力不成立。
- UI 优先的产品目标保持不变。G2 的实际 UI 定制、G3 的看板/介入及 G4–G6 的 GUI 操作部分统一标为 **待安排 GUI 验证**；等用户明确安排时间/授权后才执行。最小步骤及预期证据已写入 design.md 对应表格。
- G1–G6 的既有通过情况不变：G1/G2/G3/G4/G6 未验证，G5 仅离线部分受限；本次无新增 native/模型/UI 验收证据。CLI 宿主不可用与 GUI 尚未安排是不同限制，Desktop 不能继承 CLI 结果。
- 本次只更新本宿主 status/design，不改公共控制页，不扩大实现或重复下载；进行了文档格式检查，没有重跑代码测试或启动宿主。
