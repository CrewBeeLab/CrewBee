# TRAE 状态与优先级

日期：2026-11-28。阶段：**有限验证（中国版桌面） / 后续阶段（国际版、CLI、云端、企业分发）**。不列为完整支持宿主。

## 价值判断（按用户补充要求）

1. **用户与场景**：维护多项目只读检查 / 独立审查方法的 Team 作者。宿主基线已能管理自定义 Agent、加载 Subagent 文件并由内置 Agent 调用；简单项目直接使用宿主即可。
2. **新增价值**：同一 CrewBee 源 Team 的共享 policy、成员身份、调用时机和审核方法集中维护；生成可重复文件、语义快照、SHA-256 来源标识；不兼容权限 / 模型 / 委派约束显式拒绝。以上已通过本地契约测试。能否减少真实用户维护成本、提高交付质量，**尚未验证**。
3. **路径与成本**：标准 Team 文件适合高级作者，不应默认要求普通用户手改。普通用户优先原生单 Agent GUI，但与 CrewBee 完整 Team 的保存/回写尚未打通；导出、人工放置成员文件、附加 Leader 合同增加步骤。宿主只允许内置 Agent 调度，不能直接把自定义 CrewBee Leader 当作原生编排入口。现有切片没有理由取代单项目原生用法。
4. **结合证据**：中国版官方 Subagent 文件协议可承载成员定义；独立上下文有官方说明。并行调度、成员直连、会话控制接口未取得可实现合同。国际版记录有文件式 Subagent，但本次正文抓取不足以确认独立字段合同。详见 research.md。
5. **结论**：停止扩大适配。保留范围修正前已写出的导出器、示例、测试、打包和 workflow 草稿；不注册根 CLI，不激活发布，不新增运行时。下一步仅做 host-acceptance.md 中的真实宿主价值实验；失败则后续阶段。账户 / 配置写入 / 模型消费需要另行明确授权。

## 已完成

- 复用现有 filesystem loader、validator、runtime projection、normalizer、renderer；无公共核心改动。
- 纯函数 createTraeExport + 显式目录 loadTraeTeam + 离线 CLI。
- preview 不进入自动加载目录；native 只接受能表达的 CN 文件合同，Owner 提示边界需显式确认。
- 只读检查示例：Owner + structure + tests + reviewer；不是删减后冒充完整 Coding Team。
- 可追踪来源与文件哈希；拒绝覆盖已有输出和直接写真实 TRAE 配置路径。
- 两份未触发的 workflow 草稿；独占构建与离线打包脚本。

## 实际验证

本机 Windows，Node.js v24.13.1；未发现 PATH 上 trae 命令，未据此推断桌面未安装。没有打开 TRAE、登录、调用模型或修改其配置。

- node node_modules/typescript/bin/tsc -p integrations/trae/tsconfig.json：通过。
- node --test tests/harnesses/trae/adapter.test.mjs：12/12 通过。首次发现测试 YAML 提取器错误切分缩进中的分隔线，修正为行首 frontmatter 边界后通过。
- 测试覆盖：真实公共 loader、自定义 / 内置 Team、原生候选字段、哈希、稳定命名、危险 YAML 值、权限拒绝、跨区域拒绝、缺失成员、坏文件、覆盖保护、CLI 离线运行。
- 上述全部是本地资产 / 协议契约验证，**没有真实宿主并行成功记录**。
- 打包与最终检查结果见下方验证补记。

## 未完成与边界

未验证宿主加载、真实双成员并发、消息交接、独立审查、取消恢复、权限执行和用户成本收益。CI 未在 GitHub 运行；Node 20/22 和 Linux 为待验证矩阵。没有市场格式 / 发布 API 支持声明，没有提交、推送、实际发布或密钥处理。

公共集成请求见 integration-requests.md；当前无合入公共入口的必要前提。

## 验证补记

- node scripts/harnesses/trae/pack.mjs：通过，22 个分发文件逐项校验、解包 CLI 成功生成 3 个原生成员候选；runtimeVerified=false。
- 两份 workflow 的 YAML 解析通过；contents 为 read，人工入口存在。未触发 GitHub Actions。
- 检查本宿主文件未出现私有资料路径或已知凭据文本；这只是范围内文本检查，不是独立安全审计。
- 最后复核补上未使用的模型配置、legacy executionPolicy 和非法 permission action 拒绝，防止 native 导出静默失真。
- 构建、测试、打包产物均保留在 integrations/trae/.artifacts/ 下的新目录；已忽略，不清理共享 dist。

## 原生 UI 要求修正（2026-11-28）

- 已核查四层能力：发现/选择、单 Agent GUI、完整 Team 编辑、运行观察/介入。design.md 记录中国版桌面/企业/海外的版本参考、官方入口、字段、作用域、刷新未知项和往返边界。
- 普通用户首选原生 GUI；现有 CLI/文件投影降为高级作者实验。GUI 副本由宿主作为编辑源；CrewBee 源资产只单向导出，两者不能无提示分叉或自动覆盖。未发现官方双向机制，未开发或声称存在同步。
- 原生 GUI 能编辑单 Agent，不等于完整 Team 编辑器。项目规则为表单加文本的混合路径，任务面板不等于成员通信控制台。独立 Studio / 表单扩展不启动。
- 中国版仍为有限验证；国际版/其他入口仍为后续阶段。下一步成功标准增加 GUI 定制保存、精确应用及升级保留定制，见 host-acceptance.md。
- 本轮只修改文档并核查官方来源；未打开宿主 GUI、未写用户配置、未调用模型。此前 12 项测试和离线包记录属于上一轮代码验证，不构成本轮 GUI 验收。
- 本轮未重新打包，既有候选包包含的是 UI 修正前文档；以工作树中的最新文档为准。

## 原生用户闭环验证轮次 2026-11-28

**结论：待验证（环境阻塞）；完整 Team 适配继续暂缓。** 本轮已实际检查客户端入口，并执行一次有边界的离线辅助实验，没有以离线成功替代原生验收，也未因环境缺失判断平台无价值。

客户端：请求中国版 Windows 桌面；实际版本 **未取得**。原生应用清单共 40 项，未匹配 TRAE；PATH 的 trae/trae-cn、开始菜单、HKCU/HKLM 卸载登记、LocalAppData/Programs 一级目录和运行进程均无匹配。证据是 [environment-probe.json](evidence/2026-11-28-native-loop/environment-probe.json)。这些检查不排除其他位置存在便携安装；未扫描私有存储，没有下载/安装重试。

| Gate | 状态 | 本轮事实与限制 |
| --- | --- | --- |
| G1 官方接入与真实宿主发现 | **受限** | 前轮已核实公开 Agent GUI / Subagent 协议；本轮真实环境发现无客户端/可选窗口，无法取得客户端版本和登录状态 |
| G2 原生 UI 复制定制 | **未验证** | 无客户端窗口，未创建 GUI 角色或修改真实配置；离线源目录复制不算 GUI 定制 |
| G3 保存与独特值实际加载、双成员交接/独立审查 | **未验证** | 离线生成 structure/tests/reviewer 三成员候选，不能证明真实独立上下文、消息、执行或审查；没有模型调用 |
| G4 角色及 Team 规则修改后重载 | **未验证** | 已确认新标记进入导出候选，但没有宿主重新读取和运行记录 |
| G5 隔离升级、冲突、回滚、保留定制 | **受限** | 隔离 staging 中 v1 定制、v2 默认候选、已有目录拒绝覆盖、v1 再导出字节一致全部通过；没有安装侧合并、宿主重载或宿主回滚，不能记完整 G5 通过 |
| G6 原生同任务对照及维护收益 | **未验证** | 原生任务无法运行，实际步骤/耗时/重复修改点没有可比较数据；不报告效率百分比或断言有价值 |

### 实际实验及证据

执行命令：`node scripts/harnesses/trae/roundtrip-experiment.mjs`，Windows / Node v24.13.1，退出 0。脚本使用现有公共 loader / 适配器与独占 build 输出，不修改公共源和原始示例。完整命令、退出码、sourceDigest、各源文件 SHA-256 见 [offline-roundtrip.json](evidence/2026-11-28-native-loop/offline-roundtrip.json)；原始源/候选文件保留在 `integrations/trae/.artifacts/roundtrip-u27wQB/`。

- v1 源定制角色标记 `CB-TRAE-ROLE-V1-CUSTOM`、Team 规则 `CB-TRAE-RULE-V1-CUSTOM`，加入未知 manifest 字段及原文注释；成功导出三个成员，规则进入 Owner 和全部成员。
- v2 源版本 2.0.0，角色/规则标记改为 V2-DEFAULT。输出到已有 v1 目录返回退出码 1：`Output directory already exists; choose a new directory. Nothing overwritten.`；前后逐文件 SHA-256 相同。
- 单独导出 v2 后，sourceDigest 与 v1 不同、成员身份保持一致、新值出现在候选。没有自动合并；保留 v1 定制和 v2 默认两套源/产物供审阅。
- 重新选择 v1 源导出到全新目录，候选逐文件字节一致。此项只是重新生成旧版本，**不称宿主回滚**。
- 源文件与原始示例哈希未变；本次未知字段保留在 JSON snapshot，但原文注释未包含，因此 snapshot 仍不是无损源归档。保留完整源文件是保留原文的依据，不能泛化所有未知字段都被映射。
- 修正了实验报告中“单个未知字段存在即代表快照无损”的布尔判定后，在新隔离目录重跑；最终证据以上述目录为准。脚本 `node --check` 通过；本轮未重新跑完整适配测试或打包。

### 原生对照与下一步

对照任务固定为同一示例仓库的结构检查、测试检查及独立复核。原生路线应通过官方 GUI 分别管理成员；CrewBee 路线增加源 Team/导出/应用步骤，可能减少共享政策重复维护，但本轮没有原生运行数据，净收益未知。

继续实验需要可发现的中国版客户端（若已便携安装，提供可执行文件位置）及用户自行完成必要登录；不需要提供密码或密钥。先核实公开的隔离配置/工作区入口，不能把对真实用户全局配置写入视作本轮授权。若隔离 GUI 定制无法成立，记录受限并停止；有隔离入口后只恢复 G2–G6 的既定只读任务，不扩大开发。完整 Leader/通信/更新闭环仍需公开机制证据，不能逆向补齐。

本轮没有真实配置写入、删除覆盖、提交推送、发布、外部业务写入、购买或密钥处理。所有新增文件均在 TRAE 独占目录。

## 当前执行限制：不干扰桌面（2026-11-29）

用户正在使用电脑。停止主动操控桌面/浏览器 UI：不抢焦点、不点击输入、不打开/切换可见窗口、不通过 computer use 盘点窗口或截图，也不关闭用户现有窗口。此前 2026-11-28 的应用盘点仅保留为历史证据，不代表当前安装状态，不自动重跑。

后续优先官方文档、公开源码/API、schema、官方示例及已有截图/视频；可继续文本检索、静默 CLI 和隔离测试。后台帮助进程如确需启动，必须隐藏窗口。文档/源码确认与真实 UI 验收分列，不能因为当前不操作 GUI 而判断平台不支持或无价值。

G1–G6 的原记录与价值优先级不变：中国版 C 有限验证；完整 Team 适配暂缓。G1 的真实客户端 UI 部分、G2–G4、G5 的宿主升级/回滚部分、G6 原生对照均标记为 **待安排 GUI 验证**。只有用户明确安排操作时间并授权后才恢复可见操作；发现客户端或此前授权隔离实验不自动解除本限制。

待安排的最小操作与预期证据见 design.md 对应表。当前可静默推进的独立事项是公开隔离配置入口及 GUI/文件资产关联机制核验；缺少公开合同仍记录未知，不读取私有存储补齐。本次只更新 TRAE 文档，未调用 computer use、未重跑测试/打包、未修改公共控制页。


## PR #25 代码自审（2026-11-29）

自审对象为 a633da87599160aa98a0c206200c2c68dd6714c1，相对公共基线 854ec247。结论仍是中国版 C / 有限验证、完整 Team 暂缓；本次自审不是外部批准，也不证明原生 UI 或运行验收通过。

| 范围 | 代码路径与结论 |
| --- | --- |
| 原生接入 | index.ts 的 hostName / createTraeExport 只输出文档允许的项目级 name、description、tools；cli.ts 只写新 staging。2026-11-29 回读[官方 Subagent 文档](https://docs.trae.cn/ide_subagents)，目录、同名优先级、内置 Agent 调度与空 tools 合同一致。刷新时机与 GUI/文件关联仍未验证，不新增宿主支持声明 |
| 准确加载 | loadTraeTeam 启用公共 strictBody，并继续将所有 error loadIssues 阻断；修复 Owner 路由遗漏 binding.description / delegateMode，以及 Team manifest.promptProjection fallback 未传给 normalizer 的问题。显式 Team 目录没有全局/嵌入 fallback；snapshot/digest 仍只代表已映射语义 |
| 定制保留 | cli.ts 拒绝已有输出、链接/目录联接祖先和真实宿主配置路径，使用新目录及 wx 文件创建；没有安装、三方合并、宿主回滚或 GUI 回写。未知字段原文必须保留在原始源，公共 loader 的严格诊断缺口仍需公共层解决；并发恶意置换文件系统不属于已验证防护 |
| 打包边界 | pack.mjs 改为 package-files.mjs 显式文件白名单，拒绝源链接、目录替代文件和覆盖目标；仅在归档检查及离线 CLI smoke 成功后把 .pending 改为最终 .tar.gz。未通过验证的文件不匹配现有 artifact 上传 glob。release workflow 仍只是人工候选 artifact，不是发布或验收门禁 |

修复具有明确触发输入：无 ## 段落的角色正文此前被静默遗漏；对象式委派说明/成员 delegate_mode 或 manifest 投影定制未进入对应入口；在文档/示例目录加入未跟踪文件会被递归打包；解包或 smoke 失败后此前残留最终名称归档。现改为严格拒绝、保留对应语义、白名单复制和验证后晋升。包许可证使用与构建相同的 Node 依赖解析，支持已有祖先依赖；不安装依赖。后台 tar/CLI 子进程隐藏窗口。

实际增量验证（Windows / Node v24.13.1）：

- 受影响筛选 `node --test --test-name-pattern='strict TRAE|Owner routing|package whitelist|failed package|native candidate uses|offline CLI stages' tests/harnesses/trae/adapter.test.mjs`：6/6 通过，测试入口生成独占临时 bundle。
- 继续补上 delegateMode 和 Team 投影 fallback 后，Owner routing 回归通过；Team projection 首次用固定标题的 label 作为断言未通过，改为 include 字段和唯一内容标记验证后通过。合计 7 个不同的受影响/新增用例最终通过，未重跑完整套件。
- 现有 TypeScript 的 TRAE 独占 noEmit 检查通过；pack.mjs / package-files.mjs 的 node --check 通过。打包回归逐项复制真实白名单输入、排除额外私有占位文件、拒绝目录联接/路径穿越/目标覆盖，并注入失败验证无最终归档；这不是重新生成完整分发包。
- 未重复完整 build/pack、12 项历史全套测试、往返实验或 G1–G6；未操作 GUI、登录、模型或真实配置。旧包不是本次修复后的新候选包。CI 状态由 PR/自审回执记录，不把历史通过外推到新 head。

公共请求见 integration-requests.md。主线程已在 #12 推送 strictBody 正文/frontmatter 冲突诊断修复 1de157d7；本分支不合并/拣选公共修复，本轮本地检查仍基于 854ec247，合成树验收另记。未知 runtime/policy 字段诊断继续列为限制。没有因自审提高产品评级；继续禁止合并、自动合并或发布。
