# CrewBee 多 Harness 适配控制与跟进

> 更新日期：2026-12-03（Asia/Shanghai）。本页记录适配进度、证据和下一步。
> 汇总依据：13 个负责 session 的分项文档、线程进展快照及当前文件清单。宿主测试结果为负责人记录；主 session 本轮亲自执行的公共测试在第 0 节单列。
> 原生能力的依据是分项调研中的官方文档/固定源码；实现、GUI、真实运行与发布证据分别记录。本次已纳入最新 UI 补充，变化与剩余验证项见第 7 节。
> 任务原则见 [协作约定](README.md)；负责人 session ID 与项目归属见 [sessions.json](sessions.json)。本文为手工维护快照，不是自动监控页面。

## 0. 最新验证结果与执行收敛（2026-12-03）

### 官方渠道发布准备实施（2026-12-03）

以 `main/dev@4a0423a` 为基线，13 个负责 session 已完成分项实施或暂停范围内的静态方案。12 个未暂停宿主通过独立 `release-readiness/<slug>` 分支提交英文 PR；Codex 仅静态方案审阅，既有本机暂停保持。

12 个 PR（#44–#55）已分别以 merge commit 合入 dev，再经 [晋级 PR #56](https://github.com/CrewBeeLab/CrewBee/pull/56) 合入 main，合并提交为 `3f2d858`。集成提交 `f83019a` 的 [CI 9/9](https://github.com/CrewBeeLab/CrewBee/actions/runs/46927022293) 与 main 合并后的 [CI 9/9](https://github.com/CrewBeeLab/CrewBee/actions/runs/46928591586) 均通过，两次完整测试均为 462/462、无失败或跳过。两个提交的 Git tree 相同；后续只更新控制文档，复用精确代码提交的验证结果，不重复代码检查。

每项均有独立静态审查和通过的精确候选 CI。OpenCode 三个固定宿主与 Windows/macOS 打包 5/5 通过；集成后 OpenCode 包及共享运行依赖路径与已审候选 `cf2076e` 无差异。main 的 [标签检查](https://github.com/CrewBeeLab/CrewBee/actions/runs/46928591027) 确认版本仍为 0.2.0，跳过创建标签。没有发布；目前仅 Codex #14 继续保持草稿。

构建、归档验证和发布 preflight/plan 已集中到工程 [scripts/harnesses](../../scripts/harnesses/README.md)，平台渠道、可复现入口及最小发布步骤见 [发布工程总览](PUBLISHING.md#工程实施与发布入口2026-12-03)。Gemini/Kimi 的内嵌归档逻辑已迁入脚本；Kimi/WorkBuddy 的仓库示例包补许可，自定义 Team 不自动继承仓库 MIT；Claude 发布阶段改为消费已审核的相同 ZIP；Cursor/CodeBuddy 补下载后独立摘要复核。OpenCode 的根打包白名单和独立 staging 排除其他宿主输出，根版本仍是 0.2.0。

| Harness / PR | 本轮精确候选与验证 | 当前交付边界 |
| --- | --- | --- |
| OpenCode [#55](https://github.com/CrewBeeLab/CrewBee/pull/55) | `cf2076e`；[候选 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46924891568) 5/5：1.18.29/2.2.0/2.4.2 与 Windows/macOS；三个宿主各 122 项通过；下载包 503 文件、无其他 adapter、摘要与三份宿主回执一致；独立依赖审查无缺项 | 固定宿主候选可复核；0.2.0 已占用，新发布版本未选 |
| DeepSeek [#49](https://github.com/CrewBeeLab/CrewBee/pull/49) | `61d4bfe`；[Linux CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46924409736) 20/20；[main 候选 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46928590813) 也通过，下载复核 23 文件和来源/摘要；官方 CLI 安装四 preset、卸载冷启动移除，0 模型流 | main 来源候选与 npm / Discover 材料就绪；发布计划仅余 registry 确认及维护者批准/权限，发布后再验按名安装 |
| Gemini [#46](https://github.com/CrewBeeLab/CrewBee/pull/46) | `8976d0e`；[三平台 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46924086949) 通过，下载复核 14 条目、13 内容文件摘要一致 | 独立分发仓库、topic、Release 与远程安装/收录待执行 |
| Kimi [#51](https://github.com/CrewBeeLab/CrewBee/pull/51) | `0248be3`；[双平台 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46924171908) 通过；37 项本地测试；五文件下载候选内 ZIP 摘要一致 | `preview.2` 可交付；模型权限与 Code 目录收录范围仍未解决 |
| Claude [#52](https://github.com/CrewBeeLab/CrewBee/pull/52) | `5d357ee`；[双平台 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46924346759) 通过，下载复核 18 文件与源码记录；本地 22 通过、1 权限跳过 | `preview.2` 插件/marketplace 与 Directory 材料；原生验收、发布身份和门户审核待办 |
| Cursor [#53](https://github.com/CrewBeeLab/CrewBee/pull/53) | `44d9b09`；[双平台 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46924346613) 通过；官方固定 manifest schema、5 项定向测试；下载源码/摘要一致 | `preview.2` 桌面包 13 文件与四份材料；公开来源、Logo、身份/条款、应用内验证待办 |
| Copilot [#47](https://github.com/CrewBeeLab/CrewBee/pull/47) | `c82c169`；[双平台 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46924158358) 各 10 项；两个七文件候选下载复核一致 | `preview.3` 及 Awesome Copilot 草稿；公开成品 SHA、Vally 与原生安装/卸载待办 |
| CodeBuddy [#54](https://github.com/CrewBeeLab/CrewBee/pull/54) | `9729729`；[四组合 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46924583482) 通过；本地 19 项；CNB 补丁只加一项；CLI 2.187.0 隔离安装 `.5`，11 文件与候选一致 | 自建市场及 CNB 材料就绪；升级/卸载、Leader 协作、发布授权与上游审核待办 |
| WorkBuddy [#50](https://github.com/CrewBeeLab/CrewBee/pull/50) | `ca1429f`；自定义许可修复经独立复审；32 项本地测试与 [双平台 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46925749809) 通过；下载 ZIP 摘要和 12 个内部文件跨平台一致 | 项目 ZIP 及专家团材料；官方文件名契约冲突和桌面验收继续阻塞专家团送审 |
| Antigravity [#48](https://github.com/CrewBeeLab/CrewBee/pull/48) | `987b6d0`；[精确提交 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46924263004) 通过；本地 23 项；公开上传仅两文件，联系人材料留本地 | 方形图标/author 与合作伙伴资料；真实组织联系人、工具调用及人工审核待办 |
| Qwen [#45](https://github.com/CrewBeeLab/CrewBee/pull/45) | `b85043c`；[双平台 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46924073273) 与 11 项 PR 检查通过；下载核对源码 SHA、归档摘要、固定 HTTPS 地址一致 | 可交付独立原生扩展候选；授权 Release 后验证远程安装 |
| TRAE [#44](https://github.com/CrewBeeLab/CrewBee/pull/44) | `592dbdc`；[Ubuntu/Windows × Node 20/22 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46924102295) 4/4，四份候选上传 | 可交付 Subagent 离线导出预览；不宣称官方商城已接纳该载体 |

DeepSeek 的 [main 发布候选与材料](https://github.com/CrewBeeLab/CrewBee/actions/runs/46928590813/artifacts/15632851550) 已下载独立复核：来源 `push / refs/heads/main / 3f2d858`，SHA256 `beeded937cfbf59b9efbc7456b126949815f8685228beabef35d17a4dfbf5a4d` 与 SHA512 SRI、发布计划和原生回执一致。此次回读没有重新构建、触发 CI 或调用模型；仍不是已公开的 npm 包。

GitHub 的 PR 自动触发存在延迟，本轮先手动触发了精确分支的只读专项 CI。随后到达的过时 head、已通过专项且已合入的重复 PR 检查及中间 dev push 检查部分主动取消，以最终集成检查和上述精确候选证据为准；取消不记录为通过或产品失败。没有重复模型验收。

Codex #14 保持草稿。负责 session 仅更新本地静态方案：未来项目角色包与可独立运行的 Team 准备度检查 Skill ZIP 分开。未运行 Codex 构建、打包、安装、测试或新的 CI。

本轮不实际发布、不登录、不处理密钥、不操作桌面、不新增模型验收。材料/账号/官方审核缺口必须作为阻塞保留，已有产物与测试证据不自动升级为原生或商城验收通过。

### main 晋级复核与发布渠道调研（2026-12-02）

按用户最新条件授权，[晋级 PR #43](https://github.com/CrewBeeLab/CrewBee/pull/43) 已以 merge commit `1cefeff` 将 dev 的 11 个预览适配及后续修复合入 main。原 main 基线为 `6b748d7`。13 个 PR 测试工作流共 35 项检查通过，2 项发布条件检查跳过；另一个相同提交的 dev push 通用运行主动取消了尚未完成的重复检查，未替代或跳过 PR 检查。只读独立审查确认：OpenCode 生产及共享源码、模板、根 CLI、依赖 lockfile 与构建配置无差异；package.json 仅测试入口变化。真实依赖图中插件 92 个、根 CLI 74 个源码输入在两分支间全部一致，两图均不加载其他 harness。[PR 通用 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46906025865) · [OpenCode 1.18.29/2.2.0/2.4.2 矩阵](https://github.com/CrewBeeLab/CrewBee/actions/runs/46906025499)

实际 npm dry-run 确认根包收录其他适配器的 104 个编译文件、389,905 字节；这是发布前打包隔离跟进项，不是已发现的 OpenCode 加载回归。包版本仍为 0.2.0，main 的 [release-tag 日志](https://github.com/CrewBeeLab/CrewBee/actions/runs/46907400686) 确认版本未变、跳过创建标签；本轮不发布。Codex #14 不在晋级范围，本机接入与验收继续暂停。合并提交 `1cefeff` 的 [通用 CI 9/9](https://github.com/CrewBeeLab/CrewBee/actions/runs/46907400808) 与 [DeepSeek 预览 CI 1/1](https://github.com/CrewBeeLab/CrewBee/actions/runs/46907400765) 全部通过。后续文档提交复用该精确代码提交的结果，不重复验证。

13 个负责 session 已完成官方构建、安装/更新/卸载、插件中心接入与审核要求调研，完整汇总见 [发布与官方目录方案](PUBLISHING.md)。文档区分官方托管上架、审核索引、社区 topic、自建 marketplace 与 npm/GitHub 归档，逐项列出材料和账号缺口。只读调研，没有登录、桌面操作、模型调用或商店提交。OpenCode 可走 npm 与官方生态索引；Gemini 可申请自动 Gallery 收录；Claude/Cursor/Copilot/CodeBuddy/Antigravity 有相应公开提交路径；其余平台按载体范围或入口未公开的限制处理，不等于平台绝对不支持。

从本节起，main 已包含源码预览，稳定 npm 版本仍不包含本轮新增交付。下方“main 保持 6b748d7”“只合入 dev”等均是历史快照。

### Kimi 双平台预览 ZIP（2026-12-02 06:30 轮次）

[PR #42](https://github.com/CrewBeeLab/CrewBee/pull/42) 为已有本地交付补充 Linux、Windows 专项 CI，复用隔离编译、32 项契约/打包测试、CLI 导出及 ZIP 回读，并独立复核最终归档与逐文件哈希。英文指南已增加下载入口；仅上传 ZIP 和 SHA-256，不分发 CLI、profile 或测试缓存。

[专项 CI 与下载产物](https://github.com/CrewBeeLab/CrewBee/actions/runs/46760616361)：两个平台各 32/32 通过，无跳过；下载后核对归档摘要、完整清单及 8 个文件内容哈希，两平台一致。PR 全部 11 项检查通过，已以 `34f2eff` 合入 dev；[合并后 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46761325094) 9/9 通过。#34 的模型权限及真实成员协作等事项仍开放，未进行宿主登录、模型或 GUI 操作。main 未变、未发布，Codex 暂停保持。

### Gemini 跨平台预览归档（2026-12-02 06:00 轮次）

针对已有源码预览缺少专用 Actions 下载产物的问题，[PR #41](https://github.com/CrewBeeLab/CrewBee/pull/41) 新增 Linux、Windows、macOS 的隔离契约/打包边界检查、实际归档构建和逐文件完整性复核，仅上传 `.tar.gz` 与 SHA-256。英文试用指南已增加下载入口；没有发布工作流或原生模型步骤。

[专项 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46755178845) 的 Linux 与 Windows 已通过，下载后独立核验两个归档的 SHA-256、完整文件集合和逐文件摘要，两平台 13 个内容文件的摘要完全一致。macOS 随后通过相同检查；三个平台各 12/12 测试通过，无跳过，最终三份下载归档的 13 个内容摘要一致。PR 共 12 项检查通过，已以 `4805f1b` 合入 dev，[合并后 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46757642079) 9/9 通过。原生安装/卸载、模型协作、GUI 及更新覆盖仍按 #33 跟进，打包检查不替代这些验收。main 未变、未发布，Codex 暂停保持。

### WorkBuddy 源资产复制保护（2026-12-02 05:30 轮次）

实践测试发现 `copy-team.mjs` 只比较路径文本，Windows junction 或目录 symlink 可使看似外部的目标实际位于源目录内。旧命令失败前已在合成源目录新增 `nested`，构成可复现的源资产污染。修复在任何写入前解析源目录和目标现有父目录的真实路径，再检查包含关系；保留正常同级复制及已有目标拒绝覆盖。

[PR #40](https://github.com/CrewBeeLab/CrewBee/pull/40) 已以 `af55d0b` 合入 dev。Windows 两项定向复制测试通过（新回归修复前失败、修复后通过，未跳过）；[PR 通用 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46749912320) 全部通过，其中 Linux 完整测试 400/400，包含目录 symlink 回归；[WorkBuddy 项目归档检查](https://github.com/CrewBeeLab/CrewBee/actions/runs/46749912311) 通过。PR 共 10 项检查成功。合并提交 `af55d0b` 的 [dev CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46750490792) 9/9 通过。

本次不承诺抵御检查后文件系统被其他进程并发替换；不涉及宿主 UI、模型执行或升级器。#28 的原生验证事项仍开放。main 未改、未发布，Codex 本机接入与验收继续暂停。

### 预览入口可发现性修复（2026-12-02 05:00 轮次）

实时核对 dev CI 仍为通过，#38 已关闭，没有新增失败。本轮从首次贡献者路径检查发现：中英文 README 仍将其他 harness 全部写为“下一阶段”，未提供已合入的 11 个预览入口；WorkBuddy 控制表直链的是带占位符的生成模板，不能作为直接安装入口。

已在中英文 README 增加 dev 预览入口，并新增英文 [预览安装索引](PREVIEW.md)，集中提供独立 checkout、11 个宿主指南、实际验证边界和反馈要求。WorkBuddy 应先使用[构建指南](../../integrations/workbuddy/README.md)，再使用生成 README 的准确命令。逐一核验索引的本地文档链接及目标文件；仅文档变化，不重复模型或代码验证。main、发布和 Codex 暂停边界不变。后续优先推进 #27–#37 中无需账号或桌面的原生/配置验证；本轮没有提升宿主验收评级。

### dev 集成交付（2026-12-02）

用户决定由 dev 集成适配，main 保持线上稳定基线。既有 dev 原为 main 的祖先，已快进后通过各自 PR 合入 11 个适配，全部采用 merge commit。main 固定在 6b748d7。后续功能和本控制文档在 dev 推进，稳定发布另行安排。

本轮按预览标准接收已有本地构建、归档和专项检查的交付。集成后的 CI 问题已通过 [PR #39](https://github.com/CrewBeeLab/CrewBee/pull/39) 修复并合入 dev；合并提交 `4710462` 的通用 CI 9/9 与 DeepSeek 预览检查均通过。共享 OpenCode 1.18.29 启动超时 [#38](https://github.com/CrewBeeLab/CrewBee/issues/38) 的两条真实宿主加载路径已通过，具体证据见下节。预览可从固定分支源码构建，Actions 产物需确认对应 job 已成功后下载。

| 使用指南 | PR / dev 合并提交 | 当前可交付范围与限制 | 后续质量 |
| --- | --- | --- | --- |
| [TRAE](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/trae/README.md) | [#25](https://github.com/CrewBeeLab/CrewBee/pull/25) / 23a5510 | 25 文件归档与四平台专项 CI 通过；原生 Team 执行后续 | [#27](https://github.com/CrewBeeLab/CrewBee/issues/27) |
| [WorkBuddy](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/workbuddy/README.md) | [#13](https://github.com/CrewBeeLab/CrewBee/pull/13) / df26826 | 通用与 Coding 项目 ZIP 通过；完整专家团导入暂缓 | [#28](https://github.com/CrewBeeLab/CrewBee/issues/28) |
| [Antigravity](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/antigravity/README.md) | [#20](https://github.com/CrewBeeLab/CrewBee/pull/20) / 91d5d59 | 官方 CLI 严格校验、四角色发现通过；项目作用域与协作后续 | [#29](https://github.com/CrewBeeLab/CrewBee/issues/29) |
| [Claude Code](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/claude-code/README.md) | [#16](https://github.com/CrewBeeLab/CrewBee/pull/16) / d2662df | 17 项通过、1 权限跳过，归档解包通过；原生发现后续 | [#30](https://github.com/CrewBeeLab/CrewBee/issues/30) |
| [GitHub Copilot](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/copilot-cli/preview-guide.md) | [#18](https://github.com/CrewBeeLab/CrewBee/pull/18) / 780742f | 12 文件归档与四角色预检通过；原生 CLI/GUI 后续 | [#31](https://github.com/CrewBeeLab/CrewBee/issues/31) |
| [Cursor](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/cursor/README.md) | [#22](https://github.com/CrewBeeLab/CrewBee/pull/22) / 76f27a8 | 自定义 Team 的复制、验证、安装通过；真实宿主执行后续 | [#32](https://github.com/CrewBeeLab/CrewBee/issues/32) |
| [Gemini CLI](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/gemini-cli/PREVIEW.md) | [#19](https://github.com/CrewBeeLab/CrewBee/pull/19) / e8caff1 | 隔离安装、三角色发现与卸载通过；模型协作待试用 | [#33](https://github.com/CrewBeeLab/CrewBee/issues/33) |
| [Kimi Code](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/kimi-code/README.md) | [#15](https://github.com/CrewBeeLab/CrewBee/pull/15) / 8d75d33 | 32 项通过，原生安装与卸载通过；模型账号权限后续处理 | [#34](https://github.com/CrewBeeLab/CrewBee/issues/34) |
| [DeepSeek Harness](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/deepseek-harness/README.md) | [#24](https://github.com/CrewBeeLab/CrewBee/pull/24) / 7a1019c | 原生安装、四 preset、卸载通过；固定旧归档模型协作已有证据 | [#35](https://github.com/CrewBeeLab/CrewBee/issues/35) |
| [CodeBuddy Code](https://github.com/CrewBeeLab/CrewBee/blob/dev/docs/harnesses/codebuddy-code/quickstart.md) | [#17](https://github.com/CrewBeeLab/CrewBee/pull/17) / 413eba0 | 15 项测试及双模式归档通过；原生 manifest 通过，Leader 绑定后续 | [#36](https://github.com/CrewBeeLab/CrewBee/issues/36) |
| [Qwen Code](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/qwen-code/README.md) | [#21](https://github.com/CrewBeeLab/CrewBee/pull/21) / acf1c08 | 8 文件候选及两项回归通过；原生安装和 GUI 副本后续 | [#37](https://github.com/CrewBeeLab/CrewBee/issues/37) |

OpenCode #23 已在 main，dev 继承其加固。npm 0.2.0 早于该加固，试用本轮修复需按仓库指引从固定源码构建。Codex #14 保持草稿，本机接入、构建和验收继续暂停。

合并组合首次 npm test 暴露 7 个测试入口缺少宿主 bundle 的问题，已新增统一测试准备脚本复用各宿主构建器。修复后完整测试 399 项，397 通过、2 跳过、0 失败。类型编译及插件 bundle 同时通过。通用 CI 的 push 目标增加 dev，DeepSeek 预览 CI 同步增加 dev。原生模型和 GUI 实验没有在本轮集成中重跑。

[统一交付与反馈 #26](https://github.com/CrewBeeLab/CrewBee/issues/26) 汇集所有入口。各宿主 issue 已包含验证步骤和完成条件，可由贡献者认领。以下旧日期记录保留各轮证据与当时边界。

### dev CI 修复与 OpenCode 1.x 超时收敛（2026-12-02）

[PR #39](https://github.com/CrewBeeLab/CrewBee/pull/39) 已以 merge commit [`4710462`](https://github.com/CrewBeeLab/CrewBee/commit/4710462b883fb9ff064058ee1c5c5a04d3cbbdf0) 合入 dev。原生模型与 GUI 用例没有重跑，main 仍为 `6b748d7`，未发布；Codex 本机接入、构建和验收继续暂停。

- **OpenCode 1.x**：在两个隔离配置目录显式安装与宿主相同版本的真实 `@opencode-ai/plugin`，将 SDK 准备与宿主发现分开计时。保留真实 `coding-leader` 加载断言及原有 120 秒加载超时；新增版本、依赖准备、加载的退出状态、信号与脱敏日志归档。官方 1.18.29 源码确认启动会检查两处 SDK 依赖，但旧失败日志不足以确定具体卡住的网络请求，因此不把 SDK 自动安装停滞写成已证实根因。
- **实际加载证据**：PR 专项 1.18.29 检查先通过 114 项测试，SDK 准备分别耗时 4,611 / 2,351 ms，随后真实加载成功；通用检查中对应耗时为 4,516 / 2,366 ms，真实加载同样成功，均未调用模型。[专项日志](https://github.com/CrewBeeLab/CrewBee/actions/runs/46740628876/job/142976477465) · [通用日志](https://github.com/CrewBeeLab/CrewBee/actions/runs/46740629138/job/142976479950)
- **Linux 复制兼容**：修复 Qwen 测试夹具及 WorkBuddy 复制入口向已存在目录执行排他复制导致的 `EEXIST`，继续拒绝覆盖用户已有输出。
- **DeepSeek 来源校验**：允许来自 `main` 或 `dev` 的 push 产物，继续核对精确提交 SHA，拒绝其他 ref。4 项定向校验通过；没有开放发布权限或触发发布。
- **验证**：本地完整测试 399 项，397 通过、2 跳过、0 失败。PR 最终提交 `787e0be` 的 16 项托管检查全部通过，覆盖 OpenCode 1.18.29 / 2.2.0 / 2.4.2、Qwen Windows/Linux、WorkBuddy、DeepSeek 与公共检查。合并提交 `4710462` 的 [通用 CI 9/9](https://github.com/CrewBeeLab/CrewBee/actions/runs/46741569798) 和 [DeepSeek 预览 CI 1/1](https://github.com/CrewBeeLab/CrewBee/actions/runs/46741570004) 全部通过。

旧 `a0307f7` 的 Linux 测试和 dev 来源校验失败由上述结果替代。#38 的诊断与真实加载完成条件已满足；其余宿主的原生、模型与 GUI 边界仍按 #27–#37 跟进，不因 CI 通过而升级为完整验收。后续仅更新控制文档的提交复用上述精确代码提交的结果，不重复运行相同验证。

### 预览交付优先（2026-12-02）

按用户最新要求，先将可复用的适配交付为预览，再通过 issue 改进质量。完整模型协作、GUI 往返和维护收益对照转为可独立跟进的后续任务。候选仍需明确安装、加载、选择 Team、定制保留及卸载路径，标注已验证与待验证范围。[交付与质量跟踪 #26](https://github.com/CrewBeeLab/CrewBee/issues/26)

11 个适配方向已启动本轮收敛。DeepSeek、Kimi 优先使用已有原生安装证据。Claude Code、Cursor、Copilot、Gemini、Qwen、Antigravity 推进能按说明安装的预览。CodeBuddy Code、WorkBuddy、TRAE 保留具体客户端的接入限制，优先交付可用 CLI 或资产导出。Codex 本机接入与验收继续暂停。

各分支核对最新 main 组合，只对新增变更和组合问题补验证，提交推送本范围修复并更新英文 PR。完整验收缺口可建 issue，确定不可用的入口和破坏用户定制的缺陷需先处理。主线程汇总产物、提交、使用路径和剩余事项后，再提交具体合并及发布清单。

### DeepSeek #24 只读预览候选（2026-11-30）

[PR #24](https://github.com/CrewBeeLab/CrewBee/pull/24) 已改向 `main`，公共依赖 #12 已合入。最新 head 为 `2f7cf93`。核对时 GitHub 显示 **MERGEABLE / CLEAN**，PR 仍为开放草稿，自动合并关闭，等待审阅与合并授权。

- 以 `main@268a8f7` 为基线的 GitHub 合成提交 `971b5fc` 通过 **13 项检查**，2 项发布条件检查跳过。DeepSeek 专用 Linux CI **17/17**，包含文件符号链接回归。Windows 本地核验 **16 项通过、1 项因权限跳过**。[专用 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46305292603)
- 本次候选为 `crewbee-deepseek-harness@0.1.0-preview.1`。下载后复核了 23 个归档文件、SHA-256、SHA-512 SRI 和合成树来源。DSH 0.2.3-alpha.3 的官方 CLI 在全新无凭据 Web profile 中安装该归档，四角色的系统提示和精确工具列表匹配，模型流为 0。[PR 候选归档及证据](https://github.com/CrewBeeLab/CrewBee/actions/runs/46305292603/artifacts/15326679744)
- 并行、独立审查和一条直连消息的模型证据对应此前验收的 `2372199` 归档。本次候选的 Team 摘要以 `39dde33b` 开头，模型协作未在这份归档重跑。支持范围维持 **C 有限验证，只读预览**。[模型验收记录](https://github.com/CrewBeeLab/CrewBee/pull/24)

发布计划走 npm 的 `preview` 标签。获准合入后，取已合入 `main` 的对应提交所生成并验证的产物，再核验 npm 包发布权限并取得发布授权。发布后核对 registry 完整性，并在干净 profile 用正式包名安装。本轮未合并或发布。[发布门槛](https://github.com/CrewBeeLab/CrewBee/blob/2f7cf932dff44474e8ee0145442569b463ade070/docs/harnesses/deepseek-harness/release.md)

### DeepSeek 与 Kimi 隔离模型验收

两平台采用同一条合成资料只读任务。检查成员分别核对保留期与负责人清单，Leader 收齐结果后交给独立 Reviewer，Reviewer 重读源文件并逐项审查。以下进度以原生会话、读取记录、交接内容、审查结果与输入哈希为依据。

| 平台 | 实际状态 | 用户最小步骤 |
| --- | --- | --- |
| [DeepSeek #24](https://github.com/CrewBeeLab/CrewBee/pull/24) | **固定只读 G3（11 月 29 日）及一条直连消息（11 月 30 日）通过**。Windows 隔离 Web profile，DSH 0.2.3-alpha.3，`deepseek-account / deepseek-flash`，`2372199` 的本地修复包 `0.1.0-preview.1`。 | 两个固定用例均已完成，无需再次登录、选模型或运行任务。 |
| [Kimi #15](https://github.com/CrewBeeLab/CrewBee/pull/15) | Kimi Code 2.8.1 的隔离安装和四角色空会话绑定通过。11 月 30 日提交一次正式任务，Leader 首轮收到 `provider.auth_error`，提供方报告当前订阅无 Kimi Code 执行权限。未启动成员、交接或审查，三份输入哈希未变。 | 如继续验收，在隔离配置中使用已有 Kimi Code 执行权限的账号。确认后再安排一次运行。 |

DeepSeek 的 Researcher 和 Executor 在不同原生会话中分别读取规则及负责的清单，均完成，执行区间重叠 **2,202 ms**。Leader 第三次成功委派时把两份发现和引用交给 Reviewer，Reviewer 首轮输入确认收到。Reviewer 独立重读三份文件，确认 `catalog-alpha` 的 35 天保留期超过 30 天上限，且 `catalog-beta` 缺负责人。一次 `glob` 请求被读取限制拒绝，三份输入哈希未变，进程和端口已关闭。共提交 1 次任务，记录 17 次模型流，本次补核和同步产生 0 次额外模型调用。[脱敏原生事件证据](https://github.com/CrewBeeLab/CrewBee/pull/24)

DeepSeek 使用同一 Team 的临时 `direct` 投影单独验证 `crewbee_message`。Researcher 和 Executor 是同一 Leader 下的两个原生子会话。Executor 首轮释放后，Researcher 发出一条消息。相同消息 ID 对应 Executor 原会话的冷续接、入箱、消费和确认，接收方随后完成。共 4 次模型流，回读原生记录无新增调用，并行及审查用例未重跑。包默认的 `owner` 和原 profile 保持不变。[直连消息原生事件证据](https://github.com/CrewBeeLab/CrewBee/pull/24)

冷续接的通知唤醒了 Leader，探针阻止该轮推理。最初“Leader 不产生回合”的断言失败，同一轮的原生持久记录确认消息已被消费。结论限于**单进程内的一条直连边与非驻留接收者**。在线接收者、其他边、Owner 模式拒绝、重试、宿主重启恢复和通知策略仍待实测。

DeepSeek 保持 **C 有限验证预览**。用户介入、取消恢复、其他模型或宿主版本、GUI Team 定制、源资产回写、生产更新和原子迁移、远端分发及 G6 维护收益仍待验证。

GUI 验收暂缓。DeepSeek #24 和 Kimi #15 均为开放草稿，分别以 `main` 和 `harness/shared` 为目标。Codex 本机接入与验收继续暂停。

### DeepSeek 与 Kimi 原生补验（2026-11-29）

本轮使用固定版本宿主和隔离 profile，验证本地原生安装、空会话实际加载及定制保留。两个 PR 保持开放草稿。Codex 本机接入与验收继续暂停。

| 平台 | 原生安装与准确加载 | 定制保留及限制 |
| --- | --- | --- |
| [DeepSeek Harness #24](https://github.com/CrewBeeLab/CrewBee/pull/24) | 官方 DSH 0.2.3-alpha.3 通过 `dsh plugin --profile web add` 安装两版本地归档，锁文件完整性和各 23 个文件均核对通过。真实空会话发现旧过滤把已授权工具全部隐藏。修复后四个角色提示匹配包内原文，实际可见工具为 read、glob、grep 加四个 CrewBee 协作工具。写入、Shell 和宿主默认委派被过滤且被守卫拒绝。 | 原生更新保留 Leader 自定义名，整行覆盖会挡住同一行的新描述，Reviewer 未定制行的新默认值直接生效。以 v2 配置为基础只重放名称改动后，冷启动同时保留用户值和新默认。 |
| [Kimi Code #15](https://github.com/CrewBeeLab/CrewBee/pull/15) | 官方 CLI 2.8.1 本地 REST 安装 v1 和 v2 候选通过。四个角色的空会话记录验证渲染后的提示和工具。用各作用域独有标记和工具确认同名优先级为项目、用户、插件。 | Kimi 原生重装会替换托管文件，手改定制会丢失。将定制并入独立 v2 源后再导出重装，冷启动保留角色规则、Team 规则及新版使命。新增只读 `preflight-reinstall`，将托管副本与独立旧导出按字节比较，有改动时返回失败并提示先保留副本。 |

**需要用户介入时的最小步骤**

- **本地安装和定制保留**。已在隔离环境验证，无需登录。DeepSeek 更新前保留 profile 副本，对比新版默认再重放已知改动。Kimi 保留独立旧导出，先跑只读重装预检，发现差异时保存托管副本并把所需改动合回源 Team。
- **Kimi 模型协作**。继续验收时，在已准备的隔离 profile 登录有 Kimi Code 执行权限的账号，再选择可用模型。确认后只跑一次只读任务，核对成员执行、交接与独立审查。DeepSeek 的两个固定用例已完成。
- **桌面验收**。如需验证 Web/桌面路径，指定客户端和操作时间。先打开已准备的隔离项目，核对角色身份与已保存的定制标记，再在原生入口可编辑的范围内修改一个字段，重新打开并核对。CLI 与 API 实验无法确认各客户端都提供跨角色的 Team 编辑表单。

本轮原生补验对应 DeepSeek `2372199` 和 Kimi `9e3493c`，当时的通用 CI 各 **9/9 通过**。DeepSeek 定向回归 2/2 通过，Kimi 定向回归 3/3 通过，两项空会话验证均无模型请求。最新候选和实际模型协作状态见上方记录。[DeepSeek 原生安装记录](https://github.com/CrewBeeLab/CrewBee/blob/23721993650dfa2c29c832c9d399a880da55597b/docs/harnesses/deepseek-harness/evidence/native-install-2026-11-29.json) · [Kimi 原生验收与重装预检](https://github.com/CrewBeeLab/CrewBee/blob/9e3493c58c2b9f61f99c709cfad3f2e8fdcdf376/docs/harnesses/kimi-code/status.md)

### OpenCode 既有集成修复已合入 main（2026-11-29 17:55，Asia/Shanghai）

[OpenCode PR #23](https://github.com/CrewBeeLab/CrewBee/pull/23) 改以 `main` 为目标，通过 merge commit [`d3469a3`](https://github.com/CrewBeeLab/CrewBee/commit/d3469a33581f48935e54d4bd4542a662db8a11d6) 合入，父提交为 `a429671` 和 `167f68d`。合并树与复核候选 `fd6300e` 一致。

改目标分支后核对了已有 12 项 PR CI。上一轮 CI 实际检出的 `48c4f56` 与当前候选仅有三份控制文档差异，代码、测试和工作流相同。沿用已通过的 OpenCode 1.18.29、2.2.0、2.4.2 原生加载证据。[专用 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46189265579) · [通用 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46189265575)

在当前合并候选的隔离工作树完成 TypeScript 编译与插件 bundle，运行 14 项启动和部分加载回归，再直接复核 V1、V2 两个插件入口各 2 项。启用的 Team manifest 无法解析，或 Agent Markdown 正文与 frontmatter 字段重名时，CrewBee 拒绝初始化并保留配置和源文件字节，未进入宿主变更或模型发现步骤。损坏的 `crewbee.json` 也会被原样保留。缺省配置、有效的部分覆盖和项目配置优先级通过回归。这里验证的是 **CrewBee 插件初始化**，整个 OpenCode 进程的退出行为未测。

合并后的 `main` CI **9/9 通过**，发布检查因版本文件未变而跳过打 tag。[合并后 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46249791353) · [发布检查](https://github.com/CrewBeeLab/CrewBee/actions/runs/46249791349)

当前合入主分支的范围为公共依赖 #12 与 OpenCode #23。其余 12 个宿主 PR 保持开放草稿，DeepSeek #24 以 `main` 为目标，其余 11 个仍以 `harness/shared` 为目标。Codex 本机接入与验收继续暂停。

### 公共依赖已合入 main（2026-11-29 05:14，Asia/Shanghai）

首批按用户确认仅合入 [公共依赖 PR #12](https://github.com/CrewBeeLab/CrewBee/pull/12)。merge commit 为 [`3d7ff90`](https://github.com/CrewBeeLab/CrewBee/commit/3d7ff9084f712a94bb9643b3bc2837f5f550134d)，父提交分别为原 `main` 的 `246262b` 和 `harness/shared` 的 `1de157d`。合并涉及 6 个公共加载与测试文件。

合并提交在 `main` 上触发的 CI **9/9 通过**，覆盖测试、类型检查、构建、两项 OpenCode 兼容性检查、两项模拟、doctor 和包检查。[合并后 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46190557809)

发布检查确认版本文件没有变化，跳过打 tag，未触发产品发布。[发布检查日志](https://github.com/CrewBeeLab/CrewBee/actions/runs/46190557841)

合入 #12 时，13 个宿主 PR 均为开放草稿。后续 #23 合并状态见上一小节。C11 未知字段诊断仍待处理。

### 适配验证汇总

#### 11 月 29 日后续兼容验证

本表更新本轮新增的兼容证据和剩余关卡。原生发现仅覆盖表内记录的宿主版本、入口与作用域。完整 Team 模型协作、GUI 定制和升级验收仍按各自关卡跟踪。

| 平台 | 新证据或修复 | 剩余关卡 |
| --- | --- | --- |
| [DeepSeek Harness #24](https://github.com/CrewBeeLab/CrewBee/pull/24) | 当前提交重建包的 23 个文件逐项哈希一致。手工解包到隔离 profile 后，官方 0.2.3-alpha.3 Plugin Manager 按包名发现并启用，四个 preset 健康。Leader 自定义名可保存、冷启动保留，源和包配置字节未变。 | 排除旧实验同名包后通过。包管理器安装、GUI、源回写、原子升级和模型协作待验证。 |
| [Kimi Code #15](https://github.com/CrewBeeLab/CrewBee/pull/15) | 官方 2.8.1 固定二进制通过 SHA-256 验证。本地 REST 安装诊断为空，四个角色可分别绑定空会话，角色文件字节与投影一致。安装前、未知角色、禁用后三个反例均拒绝，模型请求为 0。 | 同名遮蔽、会话中正文实际应用、模型协作及 GUI 定制升级待验证。 |
| [CodeBuddy Code #17](https://github.com/CrewBeeLab/CrewBee/pull/17) | Windows 官方 2.187.0 验证并启用了当前 preview.3，原生 reload 计数为 4 个 Agent、0 错误。插件根 `settings.json` 的 Leader 字段能被读取，显式 `--agent` 也能改变宿主报告的默认字符串。 | 两条路径的 job dispatch 目录仍只列内置 `cli`。ACP 空会话要求认证，Leader 实际绑定和逐角色执行待验证。Web UI 方向仍缺公开绑定机制。 |
| [Antigravity #20](https://github.com/CrewBeeLab/CrewBee/pull/20) | 校验 Google 官方 CLI 1.5.20 的 SHA-512 后，当前候选通过严格校验。隔离用户目录中发现插件及四个角色，主 Agent 列表显示 Leader。 | 同包在测试项目目录中未出现在列表。App、会话内派发、刷新及相对原生方案的收益仍待验证。 |
| [Gemini CLI #19](https://github.com/CrewBeeLab/CrewBee/pull/19) | 官方 0.71.1 在隔离目录原生发现 Extension 为 active，正确解析三名角色的正文、模型配置和工具，13 个安装文件与投影哈希一致。 | 安装命令复制完成后超时。正常退出及真实会话中的 Agent、Hook、Policy 生效待验证。 |
| [Cursor #22](https://github.com/CrewBeeLab/CrewBee/pull/22) | `b4375bb` 修复生成 Skill 名称和描述超限。4 项定向检查、2 份官方 schema 校验、11 项 PR CI 通过。 | 未取得可用 CLI，真实客户端发现和执行待验证。 |
| [GitHub Copilot #18](https://github.com/CrewBeeLab/CrewBee/pull/18) | `fe88bf5` 在打包后的启动器加入只读预检，核对四个角色 ID、Leader 和源摘要，发现标准用户或项目目录内同名定义时停止启动。4 项定向检查和 9 项 PR CI 通过。 | 宿主真正选用的来源、外部插件或组织策略覆盖，以及 VS Code 隔离与 GUI 仍待验证。 |
| [Qwen Code #21](https://github.com/CrewBeeLab/CrewBee/pull/21) | 用 v0.29.0 官方解析器验证独立命名副本及可编辑字段，三方差异预览检出描述和提示正文冲突，源文件字节保持不变。 | 官方更新解析会丢弃未知字段，整段提示正文无法可靠还原为结构化 Team。真实客户端与无损写回待验证。 |
| [Claude Code #16](https://github.com/CrewBeeLab/CrewBee/pull/16) | 核对当前候选归档摘要和四个角色 ID，确认官方无凭据验证入口。 | 缺完整且可校验的 Windows x64 2.1.332 CLI。 |
| [WorkBuddy #13](https://github.com/CrewBeeLab/CrewBee/pull/13) | 核对官方项目 Agent 字段、项目优先级和工作区信任条件，准备两份隔离项目供验证发现和覆盖。 | 待桌面隔离时段。斜杠补全只能证明项目发现，Agent 与规则加载仍需单独核验。专家团 ZIP 继续暂缓。 |
| [TRAE #25](https://github.com/CrewBeeLab/CrewBee/pull/25) | 官方 CLI 2.0 文档确认 `TRAE_HOME` 隔离和角色入口。 | 缺可用宿主，CLI 与桌面的角色文件兼容及来源刷新未验证。完整 Team 暂缓。 |

#### 前轮适配验证

本节覆盖下方 11 月 28 日初始任务表和旧账本中的过期状态。已逐一读取 13 个 session 的最新线程快照及分项 status；线程结束不等于适配完成。**本轮仍没有任何新增宿主完成全部 G1–G6，也没有完整原生 Team GUI 与升级保留定制的产品验收。**

| Harness | 最新已验证事实 | 当前执行决策 | 剩余主要阻塞/下一步 |
| --- | --- | --- | --- |
| OpenCode | 真实 2.4.1 加载/重载 6 个角色；五快照升级实验保留定制并接受非冲突新默认，回滚源及 6 个 prompt 指纹一致；G1/G4 和限定 G5 通过；本轮 CI 的 1.18.29/2.2.0/2.4.2 无模型加载矩阵通过 | **继续优先适配既有链路** | G5 是显式冲突处理的 Team 版本流程，不是自动升级器或插件升级；G3 入口与 3 项控制测试已完成，待隔离 provider/model 就绪；GUI/模型协作未验收 |
| Codex | 历史发现、resume 控制测试及 strictBody 定向回归保留；不等于实际 Team 协作通过 | **暂停本机接入与验收，仅保留项目内开发** | 不构建、打包、安装、运行 host-probe/resume、登录预检、模型或 GUI 验收；不要求用户登录。旧实验授权和登录待办已撤销，恢复须用户新的明确安排 |
| Claude Code | 完整宿主包仍缺失，历史预检已拒绝不完整包；本轮启用 strictBody、补齐 13 处直接子进程隐藏选项，6 项相关回归及新候选离线 smoke 通过 | **保留 B1；明确缺陷已修复，当前等待环境** | 新候选未做宿主验收，不移用旧证据；已有完整官方客户端才能继续无凭据 G1。当前不要求登录、不重复失败下载、不扩 GUI/CD |
| Qwen Code | 官方 UI 函数 6 项判定通过：Extension 只读、Project/User 可编辑并发生同名遮蔽；官方 ZIP 获取仍超时，真实 API 未运行 | **单向扩展的 GUI 定制集成暂缓**；原生接入保留有限候选 | 当前源 Team 与可编辑 native 副本存在双份维护；须证明单一编辑源/显式无损导入再恢复。可用完整官方包能先解除静默接口验证，当前不要求登录 |
| CodeBuddy Code | 单次正常重启已读到项目角色 B，源文件不变；插件 Leader 仍未进入主角色目录；settings 总表/普通键 200，主角色 dotted key 404；preview.2 的 10/10 契约及两模式包检查通过 | **Web UI/Mods/CD 集成暂缓；CLI 插件有限候选已收口** | 候选已移除未经验证的启动指引，写明重启与身份核对要求；10 处直接子进程调用显式隐藏。UI 缺口是公开绑定/保存契约不足，登录不能解决；新包未重跑真实宿主/模型 |
| WorkBuddy | 官方项目模式支持 .codebuddy/agents/ 与规则；未确认专家团 ZIP 私有导入、导出、版本替换/冲突协议，setting/settings 冲突仍在 | **完整专家团 ZIP 导入/升级暂缓** | 原生手动创建和项目文件路径保留有限候选；当前无需用户登录，不新增第二套投影器 |
| DeepSeek Harness | 官方 profile 保存/重启已通过；真实 v1→v2 冲突保留、非冲突默认更新、冷启动和回滚五阶段各 11 项检查通过；本地包名解析成功；strictBody 修复后 12/12 契约通过 | **继续有限适配；本轮无用户介入任务已完成** | 完整新版四角色健康后才切换未来会话默认值，旧版保留；新候选 23 文件解包校验通过。原子发布、源资产回写、模型行为与 GUI 未验收；无需用户升级/下载 |
| GitHub Copilot | 已定位 APPLICATION_SHARED 默认共享目录；准备脚本补 shared-data 根；公共 strictBody 接入后 9 项契约及 3 项离线升级测试通过 | **本轮代码/隔离诊断收口；模型/GUI 暂缓** | 新实例三配置根仍需实际验收，不在旧实例登录；启动器已变为 1.148.0，需另核对；云端后置 |
| Cursor | 无可用客户端证据；离线 G5 的 12 项断言、7 文件冲突拒绝和回滚保真通过；原生 G1–G4/G6 未验证 | **暂缓扩大适配**，保留有限原型 | 有客户端和具体专业 Team 场景再恢复；不因缺客户端断言平台无价值 |
| Kimi Code | 宿主获取未完成；G5 仅离线保留/回滚，其余未验收 | **暂缓扩大适配** | 优先完成更有证据的目标；出现可用客户端/明确需求再恢复，不重复做同类离线实验 |
| Gemini CLI | 宿主 ENOENT；G2/G4/G5 仅离线受限；$default inherit 与角色显式模型优先级定向回归 1/1 通过 | **复杂通信暂缓，本轮公共缺陷回归已收口** | Owner 中转研究 Team 保留，真实运行待客户端，不扩大实现 |
| TRAE | 无可用客户端；G5 仅 staging 保留/回滚；自定义 Leader/完整协作机制仍不足 | **完整 Team 适配暂缓** | 需公开机制和具体场景再恢复；该 thread 最新活动已转向其他任务，本轮不打断、不把它当作 CrewBee 验证 |
| Antigravity | App 2.36.0 存在；插件尚未被真实发现；离线 G5 受限；原生与 CrewBee 都只改 2 份文件，后者另需投影 | **暂缓扩大功能**，保留资产复用候选 | 原生 Teamwork 已覆盖编排；尚无净收益证据，待专业资产复用需求或低成本接入证据再提升 |

“暂缓扩大”是投资收敛，不是断言宿主不支持，也不删除已完成原型。优先继续的新增目标仍需证实实际增益，不以技术接入成功自动升级为正式支持。

### 本轮代码自审与修复（2026-11-29）

更新：2026-11-29T05:03:37+08:00。**13 个宿主均由原负责 session 完成一次代码自审，主 session 另审公共 PR #12；全部修复已提交、推送到各自分支。** 四项检查分别为原生入口、精确加载、定制/输出保护和打包边界。以下是作者自审及针对性回归，不是外部批准，也不提升原生 G1–G6 或产品支持评级。

自审收尾时，14 个 PR 均为 OPEN Draft，auto-merge 关闭。当时的托管检查合计 **143 SUCCESS、0 FAILURE、2 SKIPPED**。跳过的是 #12 的两个发布条件任务。合并后的状态与 CI 见本节开头。

| 目标 / PR | 自审后 head | 本轮修复 | 实际定向验证 | 保留限制 |
| --- | --- | --- | --- | --- |
| [公共依赖 #12](https://github.com/CrewBeeLab/CrewBee/pull/12) | `1de157d` | strictBody 拒绝与 frontmatter 同名的正文；默认兼容，错误透传 | 2 个新增反例红→绿；含合法正文检查共 3/3；最小 bundle 与 diff 检查 | 未知嵌套/Policy 字段仍非无损，见 C11 |
| [Codex #14](https://github.com/CrewBeeLab/CrewBee/pull/14) | `f6524ff` | 打包先构建后动态 import；显式输入清单、摘要与 .pending；声明快照非源备份 | 仅静态自审、node --check、diff 检查；新运行断言未执行 | 本机接入与验收继续暂停；新包未验证 |
| [Claude Code #16](https://github.com/CrewBeeLab/CrewBee/pull/16) | `fc3f6b7` | 保留 consult/handoff 说明与投影路径；候选隔离、拒绝链接源文件；预检环境白名单 | 本地新增 3 通过、1 文件 symlink 跳过；局部类型及受影响归档检查 | 原生发现/Hook 身份、GUI/模型未验收；有限验证 |
| [WorkBuddy #13](https://github.com/CrewBeeLab/CrewBee/pull/13) | `e4c4c2c` | 严格正文与唯一来源选择；未映射字段诊断；包/ZIP 白名单、摘要与不覆盖输出 | 新增 7 项及受影响 3 项通过；局部类型检查 | 专家团导入/升级与 settings 契约未确认；硬链接文件系统前置 |
| [DeepSeek Harness #24](https://github.com/CrewBeeLab/CrewBee/pull/24) | `10a86fe` | 拒绝链接源、按字节复制；保留合法特殊文件名；转换预检、manifest 最后写入 | 新增 4 通过、1 文件 symlink 跳过；junction、源保留与失败输出覆盖 | 旧包不含修复；源回写、原子 revision、模型/GUI 未验收 |
| [Kimi Code #15](https://github.com/CrewBeeLab/CrewBee/pull/15) | `a0d4dcd` | 严格正文、Team 投影/治理保留；工具 own-property 检查；独立包白名单、原生入口与 ZIP 晋升保护 | 新增 9 项及受影响旧用例 3 项通过；局部类型与 adapter 编译；包含 Windows junction | 原生加载/协作/GUI 未验收；ZIP 晋升需硬链接，强制退出可能留临时收据 |
| [Qwen Code #21](https://github.com/CrewBeeLab/CrewBee/pull/21) | `9837146` | 严格正文、角色 ID 与边级配置拒绝；Leader 指令/治理保留；构建摘要与候选白名单 | 新增 7/7；局部构建与类型检查；真实 tar 清单及 junction | 宿主未可运行；源/原生副本双编辑来源未解决 |
| [CodeBuddy Code #17](https://github.com/CrewBeeLab/CrewBee/pull/17) | `df2de34` | 公共严格预检；完整已映射 manifest 投影；候选绑定干净提交、摘要与路径；.partial 归档 | 新增 5/5、局部类型检查；受影响 owner 包/回读 12 文件通过 | tar 失败注入未做；Leader/UI 绑定、未知字段和真实协作未解决 |
| [Cursor #22](https://github.com/CrewBeeLab/CrewBee/pull/22) | `52ba27f` | 严格正文与空路径拒绝；按源重建核对收据/文件全集；打包白名单与失败候选隔离 | 新增 6 项与受影响 4 项，共 10 个不同用例通过；局部类型检查 | 原生加载、权限及 GUI 未验收；旧包不含修复 |
| [Gemini CLI #19](https://github.com/CrewBeeLab/CrewBee/pull/19) | `6af9d36` | 严格正文；保留 Team scope/角色指导；工具 own-property 检查；输出预检与归档隔离 | 2 个新增用例通过；manifest-last 改动后仅重跑受影响用例；局部编译 | 复杂通信、实际增益/GUI 未验收；归档晋升依赖硬链接 |
| [GitHub Copilot #18](https://github.com/CrewBeeLab/CrewBee/pull/18) | `b892463` | Team 指导保留；修复 __proto__ 清单遗漏；输出键/路径整体验证；失败归档隔离 | 新增边界 5 项及指导/归档回读 2 项通过；局部类型检查 | 新 VS Code 隔离、信任/登录、GUI/原生消息仍待安排 |
| [TRAE #25](https://github.com/CrewBeeLab/CrewBee/pull/25) | `04cccac` | 严格正文；Owner 委派说明与 Team 投影继承；包白名单与验证后晋升 | 7 个不同受影响检查及类型/语法检查通过 | 完整 Team 机制/GUI/收益未证实；旧包不含修复 |
| [OpenCode #23](https://github.com/CrewBeeLab/CrewBee/pull/23) | `167f68d` | 既有集成加固：在宿主变更/启动修复前拒绝有损加载；模板输入白名单；失败证据与成功候选分开上传 | 41 个定向/受影响检查；隔离编译与 503 项打包预览；自动 CI 2.4.2 为 114/114 | 损坏的已启用 Team 现阻断初始化；GUI、模型协作与完整升级器未验收 |
| [Antigravity #20](https://github.com/CrewBeeLab/CrewBee/pull/20) | `22a884b` | 严格正文/缺失成员拒绝；保留交接说明；输出链接检查、独立包白名单与残包隔离 | 新增 6/6；局部类型检查；成功归档清单及缺失 tar 失败用例 | 未注入 tar 中途 I/O 失败；原生发现与净收益未证实 |

**公共修复与依赖：**#12 的 `1de157d` 修复 strictBody 检查后仍丢弃同名正文的问题：metadata、已知结构字段或扩展 frontmatter 字段与 Markdown 段落同名时，严格模式产生可拦截的 `agent_profile_load_failed`，默认兼容行为不变。两个新增反例修复前失败，修复后连同受影响的合法正文保留检查共 3/3；输入字节未改写。宿主调用者仍须拒绝 loadIssues，不能因有诊断就继续执行 fallback。

自审时，13 个宿主工作树保留原 `854ec24` 共同祖先，各 PR 以 `harness/shared` 为目标。#23 后续改向 `main` 并合入。本地定向用例与 GitHub 自动合成树的证据分开记录，实际测试基线以检出的提交为准。准备可安装候选时，须绑定对应提交和包摘要。

**本轮没有解决的公共技术事项：**

- C11：未知嵌套 runtime/mission/persona 字段与未知 Team policy 字段可能在现有映射中被丢弃。原始 Markdown/YAML 仍是编辑源；规范化 team.json/sourceDigest 不是无损源备份，不保证未知约束生效。下一步须在公共层明确未知字段的保留/拒绝与诊断契约，而不是给 13 个宿主各复制一套 parser。本轮没有把 strictBody 扩张为通用严格 schema。
- 显式目录库的 strictBody 透传与稳定的跳过来源诊断码仍可统一改善；CodeBuddy 已用现有公共 WithIssues API 严格预检，OpenCode 已在适配入口拦截来源丢失，不要求用户通过登录解决。
- Codex 只做静态源码、语法与 diff 检查；修改后的 pack/失败路径及新增断言未在本机执行。其远端通用 CI 通过不解除本机接入、构建、打包、安装、登录预检、模型和 GUI 验收暂停。
- Claude Code 与 DeepSeek 的本地文件 symlink 用例因 Windows 权限跳过，不能记为通过；已通过的 junction 或宿主 CI 只代表各自覆盖范围。旧候选包若未重新生成，不能视为含本轮修复。

**下一步与用户操作：**下方试用条件和最小步骤继续适用。未知字段契约由公共层负责，原生 GUI、模型协作、完整升级器及各宿主公开接口仍待验证或完善。当前合并状态见本节开头。

### 当前试用条件、剩余阻塞与用户最小步骤

**OpenCode 既有支持版本可实际试用；本轮新候选仍按其验收范围看待。DeepSeek 已有受控工程试用基础，尚非普通用户自助安装或完整 Team 产品。其余新增目标不能因已有包或离线测试而称为完整可用。** 本表不要求用户立即登录、安装全部客户端或安排桌面；仅列决定继续对应目标时的最小动作。

| Harness | 当前试用条件/完成度 | 剩余阻塞 | 用户最小步骤 |
| --- | --- | --- | --- |
| OpenCode | 既有版本可试用；2.4.1 加载/重载与限定升级回滚通过；新增 Ubuntu CI 三版本无模型加载通过 | 本轮模型协作缺隔离 provider/model 配置；GUI、跨平台完整兼容及自动升级未验收 | 提供实际可用的 provider/model 名称；负责人准备匹配实验根后，用户按下方步骤自行认证。无需密钥进入聊天 |
| DeepSeek Harness | 固定环境可受控试用。本地安装、定制重放、模型并行、交接、审查及一条直连消息冷续接通过 | 其他消息路径、介入/取消/恢复、GUI、源回写、原子升级与收益待验收 | 已通过的固定用例无需操作。其他模型或 GUI 另行安排 |
| Codex | **暂停本机接入与验收**；历史发现和离线实现保留 | 用户明确暂停；并行、角色执行、GUI 等尚未验收 | **无需操作，不登录、不运行旧 resume 命令。** 仅保留项目内开发；恢复须新的明确安排 |
| Claude Code | 本地候选、正文校验、Hook 与归档检查通过；尚非宿主内可用证明 | 缺完整官方 CLI；原生 validate/发现、模型、GUI 未验证 | 如已有完整官方 2.1.332 Windows x64 客户端，告知本地路径即可；其他版本先核对。当前无需登录或立即下载 |
| CodeBuddy Code | 当前 preview.3 在官方 CLI 2.187.0 原生发现和 reload 通过，计数为四个角色 | Leader 实际绑定、保存契约、单一编辑源及真实协作待验证。Web 任务目录只列内置 Agent | 若推进会话验收，另行安排在隔离实例认证后检查空会话身份。Web UI/Mods/CD 暂缓 |
| GitHub Copilot | 原型、严格加载、离线升级和三配置根准备完成 | 新 VS Code 实例实际隔离、工作区信任、登录与 GUI/模型未验收 | 若继续，只需先约桌面时间；隔离核对通过后再信任测试文件夹、登录现有账户。不要在旧实例登录 |
| Qwen Code | 离线原型与官方 UI helper 检查完成，真实宿主未运行 | 完整客户端缺失；只读扩展与可编辑副本形成两处编辑源 | 当前无需操作；若已有完整官方 Windows ZIP 可告知路径，只解除接口验证前置，不自动恢复 GUI 适配 |
| WorkBuddy | 项目 Agent/规则路径有官方依据，完整专家团未验收 | 精确导入、导出、升级保留协议及 settings 文件名冲突 | 无需操作；完整专家团适配保持暂缓 |
| Cursor | 离线投影、冲突保护、回滚完成 | 无新的可用客户端证据，角色执行/GUI/实际增益未验证 | 暂不要求安装；出现专业 Team 场景及可用客户端再恢复 |
| Kimi Code | CLI 2.8.1 本地 REST 安装、四角色渲染及已测作用域同名优先级通过。重装前可检查托管副本 | 首轮模型调用因当前账号缺 Kimi Code 执行权限而终止，成员协作、GUI、市场升级与会话迁移待验 | 继续模型验收时使用已有执行权限的账号。重装前留存旧导出并跑预检 |
| Gemini CLI | CLI 0.71.1 原生发现 Extension 并解析三名角色，安装文件与投影一致 | 安装进程正常退出、运行期 Hook/Policy、角色执行和协作仍待验证 | 当前无需操作，可沿用隔离宿主继续验证 |
| TRAE | 调研与离线原型完成 | 自定义 Leader、完整 Team 接入机制不足，真实宿主未验收 | 无需操作；保持暂缓，不打断已转向其他任务的线程 |
| Antigravity | CLI 1.5.20 严格校验和隔离用户目录发现通过，四个角色与 Leader 可见 | 同包在项目目录的列表中未出现。App 发现、会话派发与净收益仍待验证 | 当前无需操作。App 或会话验收另行安排 |

需要继续时，操作顺序如下：

1. **OpenCode：**先给出 provider/model 名称。负责人准备匹配隔离根；用户在新终端应用该根 manual-environment.json，进入实验 project，使用官方认证入口完成 provider 配置。就绪后才执行一次有界任务。示例模型尚未证实可用，不能直接盲跑；详见 [模型配置与运行步骤](https://github.com/CrewBeeLab/CrewBee/blob/harness/opencode/docs/harnesses/opencode/g3-provider-runbook.md)。
2. **DeepSeek：**固定模型的只读协作用例已经完成。若要验证其他模型，才在对应隔离 profile 选模型并按需认证。GUI 定制另约时间。[原生协作证据](https://github.com/CrewBeeLab/CrewBee/pull/24)
3. **Claude Code：**已有完整客户端时只提供文件路径；负责人核对固定版本、完整性后再进行无凭据接入验证。登录属于后续步骤，详见 [客户端前置条件](https://github.com/CrewBeeLab/CrewBee/blob/harness/claude-code/docs/harnesses/claude-code/status.md)。
4. **Copilot：**先约桌面时间，核对新实例采用独立 user-data、extensions、shared-data，且没有继承非实验记录；通过后只信任测试文件夹并登录现有账户，不开启 Settings Sync。旧实例不登录，详见 [隔离核查与手动步骤](https://github.com/CrewBeeLab/CrewBee/blob/harness/copilot-cli/docs/harnesses/copilot-cli/isolation-followup.md)。

模型/账户就绪、GUI 时间、完整客户端、公开接入契约属于不同阻塞，不能互相替代。上述步骤不是立即执行授权；Codex 的旧登录/恢复待办已从本控制页移除，以 [最新暂停记录](https://github.com/CrewBeeLab/CrewBee/blob/harness/codex/docs/harnesses/codex/status.md) 为准。当前不操作桌面、不处理密钥、不重复已有验证。

### 本轮已经完成的公共修复

- **C08 已修复并回归**：agent_runtime.$default 被公共字段校验误拒绝，与已有 runtime/validator 语义矛盾。仅在 agent_runtime 映射中允许保留键，嵌套字段与其他映射继续严格校验。
- **C07 已复现并增加可选诊断**：无标题/首标题前正文、重复归一化 key、无有效 key 或空 section 可能未进入 prompt。新增 loadTeamDefinitionFromDirectoryWithIssues(directory, workspaceRoot, { strictBody: true })；返回既有 agent_profile_load_failed issue，调用者必须据 issue 阻断该适配。默认行为兼容，不自动重写用户 Markdown，也不声称任意 Markdown 已无损映射。
- 主 session 实际执行 tests/harnesses/shared/loader-contract.test.mjs：**7/7 通过**；全源码 tsc --noEmit 通过。Copilot 已使用公共严格选项，9 项契约通过；Gemini 默认模型/显式角色覆盖定向回归 1 项通过（宿主测试为负责人记录）。未执行发布或根 clean。
- G5 产品能力仍有缺口：OpenCode 已将显式冲突决策、定制/新默认并存、回滚流程推进到真实宿主验证，但这不等于通用升级器/冲突 UI。其他多个 fixture 仅离线处理。先收敛公共接口，不为 13 个宿主各造一套升级器。

### 无需用户介入的续验：DeepSeek / CodeBuddy（2026-11-29）

本轮不请求登录或桌面操作。沿用两个负责 session，在各自独占目录中执行；其他宿主的用户阻塞不因此被视为解除。

| 目标 | 已收集的新证据 | 本轮交付 | 当前状态 |
| --- | --- | --- | --- |
| DeepSeek Harness | [官方 profile 保存与重启证据](https://github.com/CrewBeeLab/CrewBee/blob/harness/deepseek-harness/docs/harnesses/deepseek-harness/evidence/editable-profile-2026-11-29.json)；[G5 与最终候选证据](https://github.com/CrewBeeLab/CrewBee/blob/harness/deepseek-harness/docs/harnesses/deepseek-harness/evidence/upgrade-rollback-2026-11-29.json)：五阶段各 11 项断言、包名解析、旧 revision/源快照保留通过 | 启用公共 strictBody，拒绝无标题正文/重复 key；合法补充段落保留并遵循显式投影白名单。typecheck/build、12/12 契约、最终包 23 文件哈希及解包 init/project 通过 | 本轮完成；G5 是明确冲突策略下的原生副本实验，非 canonical 源回写/原子事务。最终 strictBody 包未重复原生 G5，标准 Team 摘要未变 |
| CodeBuddy Code | [单次重启报告](https://github.com/CrewBeeLab/CrewBee/blob/harness/codebuddy-code/docs/harnesses/codebuddy-code/evidence/restart-2026-11-29/report.json)；[preview.2 候选证据](https://github.com/CrewBeeLab/CrewBee/blob/harness/codebuddy-code/docs/harnesses/codebuddy-code/evidence/candidate-0.1.0-preview.2.json)：10/10 契约、两模式各 12 文件检查通过 | README/Skill 移除未经验证的 --agent 指引；contract、pack/preflight 报告明确实验范围及历史证据版本；10 处直接子进程调用显式 windowsHide；生成两个新本地候选 | 本轮完成；新包没有真实宿主/模型执行。Web UI/Mods/CD 暂缓，不继续猜测接口、创建 Leader 副本 |

DeepSeek 的合理编辑源机制已成立，继续有限验证；CodeBuddy Web UI 结合机制仍不足，暂缓该方向，只维护有证据的 CLI 插件切片。两者模型协作和真实 GUI 均未验收；登录/模型环境、用户操作时间继续保留为独立阻塞。CodeBuddy 的主角色绑定和 dotted-key 路由属于宿主接口问题，不列为“请用户登录即可解决”。

本轮不新增用户待办。DeepSeek 剩余的源资产往返、冲突呈现与非原子 staging 是产品/接口设计缺口；CodeBuddy 缺公开插件主角色绑定/保存契约，均不能靠登录解除。已有模型实验授权不重复索取，但按当前要求不处理登录或桌面；就绪后再恢复相应验收。两条 session 已完成本轮任务，未提交、推送、发布或启用 CD。

主 session 独立复核：DeepSeek 最终 tarball 的大小、SHA256 及全部 23 文件与构建一致；CodeBuddy 两个最终包的 SHA256、contract.support 与生成 README 限制一致。控制页 156 个本地链接、13 个目标行、表格列数与冲突标记检查通过，git diff --check 通过。适配器测试/原生实验由各负责人执行，主 session 未重复模型或桌面验证。

### 其余 session 自主推进审查（2026-11-29）

本轮逐一读取其余 11 个 session 的线程快照，并结合分项记录与当前代码检查。没有重新执行已通过的登录预检、宿主发现、G5、下载或 GUI 实验；DeepSeek/CodeBuddy 上轮结果沿用，不重复验证。TRAE 线程已转向其他任务，不发送适配任务打断，也不把其新消息算入 CrewBee 证据。

| 目标 | 有明确增益的工作/判断 | 本轮结果与边界 |
| --- | --- | --- |
| 公共层 → Codex | 配置库入口没有透传 strictBody，导致现有 export 的 loadIssues 拦截无法识别某些丢失正文；补可选透传，默认行为兼容 | 公共全局/项目来源新增 2 项定向回归、tsc --noEmit 通过；[Codex 入口修复](https://github.com/CrewBeeLab/CrewBee/blob/harness/codex/docs/harnesses/codex/status.md) 10/10 新增定向回归、隔离类型/构建通过，非法 override 即使 guidance 也无法静默导出 fallback。不改变 OpenCode 默认加载策略 |
| Claude Code | 直接目录加载未开启 strictBody；smoke/preflight/pack/release/verify 有子进程隐藏缺口 | [修复及候选已完成](https://github.com/CrewBeeLab/CrewBee/blob/harness/claude-code/docs/harnesses/claude-code/status.md)：6 项相关回归、类型检查、10 个脚本语法检查、新包离线 smoke 通过；13 处直接子进程调用显式隐藏。包有 4 Agent、11 内容文件及 checksums.json；未启动宿主或扩 GUI/CD |
| OpenCode | 既有适配的验证脚本有 3 处直接子进程未显式 windowsHide | [已补齐并记录](https://github.com/CrewBeeLab/CrewBee/blob/harness/opencode/docs/harnesses/opencode/status.md)；静态检查修复前定位 3 处、修复后 9/9 通过，语法/差异检查通过；没有重跑原生 G1/G4/G5 或完整 verify，不外推第三方后代进程表现 |
| GitHub Copilot | 三配置根准备及 strictBody/离线升级已完成；下一关是新 VS Code 实例实际隔离和 GUI | 保留阻塞，不重复离线升级、不开窗口、不登录，也不把版本漂移当作验收通过 |
| Qwen Code / WorkBuddy / TRAE | 原生可编辑副本与源资产衔接、精确导入/升级或 Team 绑定机制仍不足 | 保持相关 GUI/完整 Team 适配暂缓；没有新接口证据，不用更多投影、拷贝或测试凑进度 |
| Cursor / Kimi Code / Gemini CLI | 未获得新的可用客户端或具体增益证据；已有离线验证/C08 修复可沿用 | 不重复下载、构建或离线 G5；保留有限原型及宿主可用后的最小验证入口 |
| Antigravity | 原生编排已覆盖主要运行能力；现有对照未证明 CrewBee 减少维护步骤 | 保持资产复用候选，暂缓扩大功能；无需为恢复优先级而重复包检查 |

本轮不新增用户操作要求。登录/模型、GUI、完整宿主包和公开接入契约是不同阻塞，不能互相替代；未解决的产品往返/自动升级缺口仍保留。

三个负责 session 均已完成本轮任务。主 session 检查公共透传补丁、两种来源的兼容/诊断测试、Codex CLI 拒绝写出目录的断言及 Claude 包门禁；另核对 Claude 新归档 SHA256 与回执一致。新增公共测试的项目 fixture 起初误用 .opencode，按既有 .crewbee 入口修正后 2/2 通过，不涉及产品目录变更。本轮只运行新增或受代码修改影响的测试，不把静态隐藏选项检查当成桌面实测；原生 G1–G6 评级不因这些修复升级。

### Git 分支、草稿 PR 与提交归属（2026-11-29）

用户已授权将各 harness 的适配任务提交、推送到独立分支，并将控制面文档提交到 main。主 session 负责 main 上的 CONTROL.md、README.md、sessions.json 以及公共依赖分支 harness/shared；各 harness session 在独立 worktree 提交和推送 harness/<slug>，不切换共享工作目录分支。宿主分支基于公共依赖提交，不混入其他宿主源码；源文件、测试、脚本、示例、分项文档和独占 workflow 随所属宿主提交，忽略的构建包、缓存、宿主下载及登录数据不提交。

分支名称及 session 对应关系见 [线程与分支索引](sessions.json)。详细文档链接指向各宿主分支，主分支只承载控制入口。**提交/推送不等于合入 main、启用 CI/CD、发布产品或恢复暂停中的宿主验收。** Codex 只允许本次项目文件的 Git 提交/推送，本机接入与验收暂停继续生效。

**13 个 harness 分支均由各自 session 提交并推送，公共依赖和 OpenCode #23 已合入 main。** 主 session 已核对远端 SHA、文件归属与共同基线。共享工作目录保留原始适配修改。

| 归属 | 分支 | 提交 | 文件数 | 草稿 PR |
| --- | --- | --- | --- | --- |
| 公共依赖 | [harness/shared](https://github.com/CrewBeeLab/CrewBee/tree/harness/shared) | [1de157d](https://github.com/CrewBeeLab/CrewBee/commit/1de157d7fb994b6f174d81c07ec7353c1af82d0e) | 6 | [#12](https://github.com/CrewBeeLab/CrewBee/pull/12) |
| Codex | [harness/codex](https://github.com/CrewBeeLab/CrewBee/tree/harness/codex) | [f6524ff](https://github.com/CrewBeeLab/CrewBee/commit/f6524ff78f02e751b0e5c62d78a7b57072ea4a70) | 24 | [#14](https://github.com/CrewBeeLab/CrewBee/pull/14) |
| Claude Code | [harness/claude-code](https://github.com/CrewBeeLab/CrewBee/tree/harness/claude-code) | [fc3f6b7](https://github.com/CrewBeeLab/CrewBee/commit/fc3f6b7a38df5bdb5b1e4d04107bbe328e23b180) | 31 | [#16](https://github.com/CrewBeeLab/CrewBee/pull/16) |
| WorkBuddy | [harness/workbuddy](https://github.com/CrewBeeLab/CrewBee/tree/harness/workbuddy) | [e4c4c2c](https://github.com/CrewBeeLab/CrewBee/commit/e4c4c2cc66b91530c049b999bed0d6e58edcd019) | 21 | [#13](https://github.com/CrewBeeLab/CrewBee/pull/13) |
| DeepSeek Harness | [harness/deepseek-harness](https://github.com/CrewBeeLab/CrewBee/tree/harness/deepseek-harness) | [2f7cf93](https://github.com/CrewBeeLab/CrewBee/commit/2f7cf932dff44474e8ee0145442569b463ade070) | 34 | [#24](https://github.com/CrewBeeLab/CrewBee/pull/24) |
| Kimi Code | [harness/kimi-code](https://github.com/CrewBeeLab/CrewBee/tree/harness/kimi-code) | [9e3493c](https://github.com/CrewBeeLab/CrewBee/commit/9e3493c58c2b9f61f99c709cfad3f2e8fdcdf376) | 24 | [#15](https://github.com/CrewBeeLab/CrewBee/pull/15) |
| Qwen Code | [harness/qwen-code](https://github.com/CrewBeeLab/CrewBee/tree/harness/qwen-code) | [9837146](https://github.com/CrewBeeLab/CrewBee/commit/9837146763596236d42dc0a2a5feb35591835a05) | 27 | [#21](https://github.com/CrewBeeLab/CrewBee/pull/21) |
| CodeBuddy Code | [harness/codebuddy-code](https://github.com/CrewBeeLab/CrewBee/tree/harness/codebuddy-code) | [df2de34](https://github.com/CrewBeeLab/CrewBee/commit/df2de34f46a1b56ba74d13558359b2a829958108) | 57 | [#17](https://github.com/CrewBeeLab/CrewBee/pull/17) |
| Cursor | [harness/cursor](https://github.com/CrewBeeLab/CrewBee/tree/harness/cursor) | [b4375bb](https://github.com/CrewBeeLab/CrewBee/commit/b4375bbac5e48a1e589b0cf875d662e139b5b363) | 22 | [#22](https://github.com/CrewBeeLab/CrewBee/pull/22) |
| Gemini CLI | [harness/gemini-cli](https://github.com/CrewBeeLab/CrewBee/tree/harness/gemini-cli) | [6af9d36](https://github.com/CrewBeeLab/CrewBee/commit/6af9d36175ad27948354154185d7b1352ff45ff3) | 23 | [#19](https://github.com/CrewBeeLab/CrewBee/pull/19) |
| GitHub Copilot | [harness/copilot-cli](https://github.com/CrewBeeLab/CrewBee/tree/harness/copilot-cli) | [fe88bf5](https://github.com/CrewBeeLab/CrewBee/commit/fe88bf5d7878b01ec3d22dcd17a2bf6e55c78830) | 33 | [#18](https://github.com/CrewBeeLab/CrewBee/pull/18) |
| TRAE | [harness/trae](https://github.com/CrewBeeLab/CrewBee/tree/harness/trae) | [04cccac](https://github.com/CrewBeeLab/CrewBee/commit/04cccaca0a07a29d2546ff98e1c0fb9524d4ed54) | 29 | [#25](https://github.com/CrewBeeLab/CrewBee/pull/25) |
| OpenCode | [harness/opencode](https://github.com/CrewBeeLab/CrewBee/tree/harness/opencode) | [167f68d](https://github.com/CrewBeeLab/CrewBee/commit/167f68d657ff7d4e5efdfc3f5fe4a6a0a6897f8c) | 42 | [#23](https://github.com/CrewBeeLab/CrewBee/pull/23) |
| Antigravity | [harness/antigravity](https://github.com/CrewBeeLab/CrewBee/tree/harness/antigravity) | [22a884b](https://github.com/CrewBeeLab/CrewBee/commit/22a884beaf8c140a8cfeb3fbdaab07088aa7bf68) | 25 | [#20](https://github.com/CrewBeeLab/CrewBee/pull/20) |

初次分支交付时，仅 DeepSeek 两份文档及 Copilot 四份示例 Agent Markdown 作了最小空白整理，其余提交内容与冻结快照一致；本轮 OpenCode 的后续修复见下节。构建产物、缓存和凭据未提交；分支交付时尚未创建 PR，随后已按授权创建草稿；未创建 tag/release，未手动执行 CI/CD。前文各轮“未提交/推送”属于分支交付前的历史记录，当前 Git 交付以本节为准；不据此提升任何适配的验收评级。

### 草稿 PR 审阅状态（2026-11-29）

**OpenCode #23 已合入 main，其余 12 个宿主 PR 均为开放草稿。** 各 PR 正文记录完成范围、验证与剩余阻塞。

- 公共依赖 [#12](https://github.com/CrewBeeLab/CrewBee/pull/12) 已通过 merge commit 从 `harness/shared` 合入 `main`，共 6 个公共加载与校验文件。
- OpenCode [#23](https://github.com/CrewBeeLab/CrewBee/pull/23) 已调整目标分支并通过 merge commit 合入 `main`。
- DeepSeek #24 以 `main` 为目标，其余 11 个宿主草稿 PR 仍以 `harness/shared` 为目标。各 PR 的合并另行安排。
- Codex [#14](https://github.com/CrewBeeLab/CrewBee/pull/14) 仅用于项目代码审阅；本机接入、构建、安装、登录预检、模型与 GUI 验收继续暂停，不要求用户登录。
- 创建草稿 PR 时未新增代码提交或重复已有验证；随后自动触发的 GitHub Actions 已按下节单独核对。托管 CI 与宿主验收分开记录。

### 前轮 CI 与审查快照（2026-11-29 02:24）

以下保留前轮修复证据，当前 head 与自审结果以上方新表及 sessions.json 为准。核对时间：2026-11-29T02:24:30+08:00。直接读取 GitHub 的当前 head、检查项、正式 review、PR 评论和行内审查线程；共 **14 个 OPEN Draft PR**，均未启用自动合并，13 个宿主 PR 继续依赖 [harness/shared #12](https://github.com/CrewBeeLab/CrewBee/pull/12)。

**当前没有正式 review、PR 评论或行内审查线程；没有待处理审查意见不等于已批准。** 本轮只将已证实的 OpenCode CI 失败交给原负责 session 修复；其他 session 没有新增可执行问题，不唤醒重跑已有验证。

检查项统计：143 成功、0 失败、2 跳过；其余状态 0。跳过项属于公共 PR 的发布条件，不记为测试通过。以下为各 PR 当前 head 对应的托管结果；SHA 与工作流链接也保存于 sessions.json。

| PR / 目标 | 当前 head | 检查项 | 实际覆盖范围 |
| --- | --- | --- | --- |
| [#12 公共依赖](https://github.com/CrewBeeLab/CrewBee/pull/12) | `854ec24` | 2 SKIPPED、9 SUCCESS | 通用 9 项；release-ci、prepare-release 按条件跳过 |
| [#13 WorkBuddy](https://github.com/CrewBeeLab/CrewBee/pull/13) | `4eaf721` | 9 SUCCESS | 通用 CI；无本宿主专用运行证据 |
| [#14 Codex](https://github.com/CrewBeeLab/CrewBee/pull/14) | `296b57b` | 9 SUCCESS | 通用 CI；不涉及 Codex 本机接入与验收 |
| [#15 Kimi Code](https://github.com/CrewBeeLab/CrewBee/pull/15) | `ce80e24` | 9 SUCCESS | 通用 CI；无本宿主专用运行证据 |
| [#16 Claude Code](https://github.com/CrewBeeLab/CrewBee/pull/16) | `5b93650` | 11 SUCCESS | 通用 CI + Ubuntu/Windows 离线验证、打包 |
| [#17 CodeBuddy Code](https://github.com/CrewBeeLab/CrewBee/pull/17) | `370d657` | 13 SUCCESS | 通用 CI + Ubuntu/Windows × Node 20/24 契约、打包 |
| [#18 GitHub Copilot](https://github.com/CrewBeeLab/CrewBee/pull/18) | `796fc84` | 9 SUCCESS | 通用 CI；无新 VS Code 实例或模型/GUI 证据 |
| [#19 Gemini CLI](https://github.com/CrewBeeLab/CrewBee/pull/19) | `0e7e863` | 9 SUCCESS | 通用 CI；无 Gemini 真实运行证据 |
| [#20 Antigravity](https://github.com/CrewBeeLab/CrewBee/pull/20) | `cd7a5e8` | 9 SUCCESS | 通用 CI；不解除原生发现/增益证据阻塞 |
| [#21 Qwen Code](https://github.com/CrewBeeLab/CrewBee/pull/21) | `b8011ad` | 11 SUCCESS | 通用 CI + Ubuntu/Windows 离线验证、打包 |
| [#22 Cursor](https://github.com/CrewBeeLab/CrewBee/pull/22) | `d36cbab` | 11 SUCCESS | 通用 CI + Ubuntu/Windows 契约、打包 |
| [#23 OpenCode](https://github.com/CrewBeeLab/CrewBee/pull/23) | `bb83bf7` | 12 SUCCESS | 通用 CI + 官方宿主 1.18.29 / 2.2.0 / 2.4.2 无凭据加载矩阵 |
| [#24 DeepSeek Harness](https://github.com/CrewBeeLab/CrewBee/pull/24) | `9f46467` | 9 SUCCESS | 通用 CI；既有 profile/G5 证据沿用，未重复实验 |
| [#25 TRAE](https://github.com/CrewBeeLab/CrewBee/pull/25) | `a633da8` | 13 SUCCESS | 通用 CI + Ubuntu/Windows × Node 20/22 离线验证、打包 |

**范围说明：**通用 CI 包含构建、类型检查、通用测试、模拟、doctor、包检查及既有 OpenCode 1.18.29/2.2.0 加载；不等于对应新增 harness 已真实执行 Team。专用离线 CI 通过也不等于 UI 定制、模型并行协作或升级往返验收。Codex 的本机接入、构建、打包、安装、登录预检、模型与 GUI 验收继续暂停；本轮只读取其远端通用 CI 结果。

**OpenCode 修复已收口：**初始 [2.4.2 失败 job](https://github.com/CrewBeeLab/CrewBee/actions/runs/46173476843/job/141066883432) 的 98 项测试与包检查通过，但只发现内置 Agent，报 Missing coding-leader。负责 session 查明脚本手拼的 `file:/…` / `file:F:/…` 不满足 2.4.2 的 `file://` 本地插件判定，改用 `pathToFileURL`；同时修正通用 OpenCode smoke 的同一处表达式，保留原 Agent 断言和三版本矩阵，补充失败日志采集。通用脚本的一行修改经主维护方明确作为本 PR 的归属例外处理，未推进 harness/shared 或修改通用 workflow。

修复提交为 [9a0b61e](https://github.com/CrewBeeLab/CrewBee/commit/9a0b61e8661eb12ec2090a2f06e16bb318b34f93) 与 [bb83bf7](https://github.com/CrewBeeLab/CrewBee/commit/bb83bf748858cc608c709a4a66b84d92caa81911)。本地仅做 4 项配置回归及相关语法/YAML/差异检查；共享表达式回归在修复前失败、修复后通过。沿用失败 artifact，另一次无凭据 2.4.2 复现只用于定位，没有本地重跑完整 verify、已通过版本、G4/G5、模型或 GUI。

最终 head 的 [专用 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46175339672) 三版本均成功，[通用 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46175339776) 9 项成功。主 session 独立读取 [2.4.2 job](https://github.com/CrewBeeLab/CrewBee/actions/runs/46175339672/job/141072630787) 日志，确认 **102/102 tests、real-host-agent-loading-passed、modelRequest=false**；修复前后 CI 候选 SHA256 相同，符合验证配置问题的定位。以上为提交后自动 CI，未手动 rerun。产品代码与 G2/G3/G6 的 GUI/模型阻塞未改变，不能将三版本无模型加载当作完整 Team 验收。

收尾发现 #23 的 Draft 标志曾变为 false，负责人已恢复；更新 PR 正文后再次核对 OPEN、Draft、auto-merge 关闭。Timeline 只提供同一账号的 ready/draft 事件，调用来源无法确认，不归因于用户。最终 14 个 PR 全部保持草稿。

**剩余阻塞与用户最小步骤不变：**本轮不新增登录、下载、模型或桌面操作要求。继续采用上方“当前试用条件、剩余阻塞与用户最小步骤”；没有合理接入机制的方向保持暂缓。未合并、未发布、未启用自动合并或手动重跑工作流；草稿状态以最终复核为准。

## 1. 当前判断与投入原则

### 最新执行约束：不干扰用户桌面（2026-11-29）

用户正在使用电脑执行其他工作。调研与开发优先采用官方文档、公开源码/代码接口、配置 schema、官方示例及截图/视频资料；验证优先静默 CLI、API 与隔离测试。当前不主动使用 computer use 操控或巡查桌面，不抢焦点、不点击输入、不切换或打开可见窗口，不关闭用户现有窗口；后台帮助进程隐藏启动。

原生 UI 配置 Team 仍是产品目标，但资料/源码证据与真实 GUI 验收分开记录。确实只能通过 GUI 验证的项目标记“待安排 GUI 验证”，列出最小操作与预期证据，待用户明确安排后再执行；继续推进不依赖 GUI 的工作，不能把此限制解释为宿主能力不足。该约束已通知全部 13 个 session，优先于此前要求立即进行真实 UI 实验的安排；其他 G1–G6 判据和投入优先级不变。

**保住 OpenCode 已有用户价值；新增宿主先证明增益与自然使用路径，再扩大开发。**

- OpenCode 既有 Team 链路与明确缺陷修复优先推进；2.x 原生协作迁移、宿主内 GUI 扩展分别做有限验证。
- 12 个新增宿主均已有调研和离线原型，当前没有一个通过完整的真实 Team 协作及 GUI 定制闭环验收。各负责人目前建议有限验证或按客户端暂缓，不宜立即列为正式支持。
- Codex 已有真实客户端配置读取/技能发现探针；它不是角色执行、并行、权限或完整 Team 运行的证明。其他目标的本地包、类型检查和契约测试也不能代替宿主加载。
- 多数宿主本身已有角色、插件和并行能力。CrewBee 的候选价值是：**一份可复用的专业 Team 资产、精确的政策/角色应用、可解释的能力差异，以及长期维护成本降低**。不能把宿主已有的多 Agent 能力当作新增价值。
- 普通用户优先使用原生 GUI；GUI 能力不足时考虑官方扩展或对话辅助。文件是资产格式和高级入口，不应成为默认交互负担。
- 发现原生 UI 不会自动提高整个宿主的优先级；必须同时验证编辑字段、保存、精确加载、升级保留定制，以及实际增益。

### 投入分类

| 分类 | 继续做什么 | 停止/降级条件 |
| --- | --- | --- |
| 优先推进 | 解决已证实的用户问题，完成真实回归和交付 | 失去明确价值、原生语义无法保留或维护成本超过收益 |
| 有限验证 | 每次只解除一个关键不确定性；预先写明成功/失败判据 | 实验不能证明自然结合，或需持续绕过非公开接口 |
| 后续阶段 | 保留研究、原型与重启条件，停止扩大实现 | 直到出现具体用户需求、稳定接口或新证据再评估 |

这里的优先级是当前任务建议，既不按宿主热度排序，也不因已写代码/工作流而上调。暂缓是有效结论。

## 2. 总览：范围、决策与下一项工作

各行由对应宿主 session 负责执行；公共契约、控制页和统一入口由主 session 统筹。详细证据与判据见第 5 节。

| Harness | 本轮范围/基线 | 当前投入 | 下一项关键工作 |
| --- | --- | --- | --- |
| [OpenCode](https://github.com/CrewBeeLab/CrewBee/blob/harness/opencode/docs/harnesses/opencode/status.md) | 既有 1.x/2.x；真实实验 2.4.1；CI 加载覆盖 1.18.29/2.2.0/2.4.2 | 既有链路/修复：优先推进；原生协作迁移与 V2 GUI 扩展：有限验证 | 已通过限定 G1/G4/G5，脚本隐藏缺口已修复；模型协作等隔离 provider/model 就绪，GUI 另行安排。Ubuntu CI 的 1.18.29/2.2.0/2.4.2 无模型加载矩阵已通过；跨平台完整兼容仍未验收，不重复既有实验。 |
| [Codex](https://github.com/CrewBeeLab/CrewBee/blob/harness/codex/docs/harnesses/codex/status.md) | 历史 CLI 0.146.0；仅保留项目内开发 | **暂停本机接入与验收**；IDE/云端后置 | 不构建、打包、安装、host-probe/resume、登录预检或模型/GUI 验收；不要求用户动作。旧计划不作为恢复依据。 |
| [Claude Code](https://github.com/CrewBeeLab/CrewBee/blob/harness/claude-code/docs/harnesses/claude-code/status.md) | CLI 实验目标 2.1.319；非已测最低版本 | CLI：有限验证；Desktop/IDE/云端运行适配：后续阶段 | 先在固定 CLI 上做 plugin validate/发现检查，再用相同任务比较原生 Agent 与 CrewBee 插件；验证并行、消息、审查、取消及越界拦截。 |
| [WorkBuddy](https://github.com/CrewBeeLab/CrewBee/blob/harness/workbuddy/docs/harnesses/workbuddy/status.md) | 桌面专家团；本机进程 5.12.1，非兼容承诺 | 专家团：有限验证 | 验证现有自定义 Team 能否通过官方入口导入或准确创建、保存、选用和更新；检查可导出结果及未知字段保留，再考虑真实协作。 |
| [DeepSeek Harness](https://github.com/CrewBeeLab/CrewBee/blob/harness/deepseek-harness/docs/harnesses/deepseek-harness/status.md) | Web/CLI；固定源码 841f76d…；0.2.3-alpha.3 | 原生插件/profile API 与固定只读协作：有限验证。Desktop/SDK/ACP 后续阶段 | 本地安装、定制重放和冷启动通过。固定模型的并行、交接与独立审查通过。待验独立消息、介入/恢复、GUI 和源资产往返。 |
| [Kimi Code](https://github.com/CrewBeeLab/CrewBee/blob/harness/kimi-code/docs/harnesses/kimi-code/status.md) | CLI 2.8.1；Desktop 1.5.1 UI 单独调研 | CLI：有限验证；Desktop/VS Code/Web：后续阶段 | 取得完整固定版本 CLI 后确认加载/角色选择/同名遮蔽，再验证原生后台协作；Desktop 原生管理与保存往返只做调研，不外推 CLI 结果。 |
| [Qwen Code](https://github.com/CrewBeeLab/CrewBee/blob/harness/qwen-code/docs/harnesses/qwen-code/status.md) | CLI/Web Shell v0.29.0 研究基线 | CLI/Web Shell GUI 候选：有限验证；Desktop 安装版/IDE/云端：后续阶段 | 按已查源码在隔离 Web Shell 验证可编辑来源、保存与 reload，再试“源 Team→原生角色/Squad→单字段定制→保留源信息”。取得宿主后做 CLI 加载与消息实验。 |
| [CodeBuddy Code](https://github.com/CrewBeeLab/CrewBee/blob/harness/codebuddy-code/docs/harnesses/codebuddy-code/status.md) | Windows CLI/HTTP 2.187.0 | CLI 插件：有限验证；Web UI/Mods/CD：暂缓 | 已确认普通角色重启刷新；候选明确插件/子角色范围及未验证项。待官方主角色绑定与单一编辑源契约，再恢复 UI 方向，不靠副本或私有接口绕过。 |
| [Cursor](https://github.com/CrewBeeLab/CrewBee/blob/harness/cursor/docs/harnesses/cursor/status.md) | 编辑器/CLI；Customize 3.9 等 UI 证据单列 | 编辑器/CLI：有限验证；Projects/cloud：后续阶段 | 在可用编辑器确认原生入口与定制生效，再验证两成员、独立审查、人工中止和恢复；对比导出/审阅步骤与原生维护方式。 |
| [Gemini CLI](https://github.com/CrewBeeLab/CrewBee/blob/harness/gemini-cli/docs/harnesses/gemini-cli/status.md) | v0.71.1；预览能力按版本核对 | CLI：有限验证 | 先无凭据加载 Extension/全部角色/Hook/Policy；再验证 Owner 中转、两成员实际重叠、审查与取消。单独核查 /agents config 的 override 是否导致源与运行配置分叉。 |
| [GitHub Copilot](https://github.com/CrewBeeLab/CrewBee/blob/harness/copilot-cli/docs/harnesses/copilot-cli/status.md) | CLI 1.0.117；VS Code 与云端独立 | CLI/VS Code：有限验证；GitHub 云端：后续阶段 | 完成固定 CLI 的隔离加载；VS Code 验证 GUI 发现、实际 Copilot harness 字段生效和本地定制保存，再测试角色并行与交接。 |
| [TRAE](https://github.com/CrewBeeLab/CrewBee/blob/harness/trae/docs/harnesses/trae/status.md) | 中国版桌面；文档参考 v3.4.21 | 中国版桌面：有限验证；国际/CLI/云端/企业分发：后续阶段 | 按 host-acceptance.md 验证 CN 的成员发现、内置 Owner、GUI 定制保存和升级保留；如需越过公开接口才能组队，降为后续阶段。 |
| [Antigravity](https://github.com/CrewBeeLab/CrewBee/blob/harness/antigravity/docs/harnesses/antigravity/status.md) | Google Antigravity App/CLI；滚动文档 | App/CLI：有限验证；IDE/SDK/云端：后续阶段 | 先官方插件校验与 App/CLI 角色发现；比较原生插件维护和 CrewBee 复用成本。UI 仅核对原生创作/扩展能否保存准确字段。 |

## 3. 原生能力与 UI：可复用什么，尚缺什么

下表是文档/源码调查结论，不是 GUI 实操验收。尤其要区分“安装/选择”“单 Agent 编辑”“完整 Team 编辑”“运行观察/介入”。本轮尚无一个宿主完成 CrewBee 源资产与原生 UI 的无损双向往返验收。

| Harness | 原生 UI 与结合方式 | 当前必须保留的边界 |
| --- | --- | --- |
| [OpenCode UI 设计](https://github.com/CrewBeeLab/CrewBee/blob/harness/opencode/docs/harnesses/opencode/design.md) | 原生选择/插件管理/子任务观察；完整 Team 编辑未证实；官方实验性 GUI 扩展可做最小验证。 | GUI SDK 为实验接口；子会话状态栏不能当作自由聊天入口，先通过父会话介入。 |
| [Codex UI 设计](https://github.com/CrewBeeLab/CrewBee/blob/harness/codex/docs/harnesses/codex/design.md) | 技能/插件发现和活动观察有入口；完整 Agent/Team 表单未证实。MCP Apps 是候选扩展，未证明文件回写。 | 技能/插件选择不等于角色/Team 编辑；MCP Apps 不自动提供本地文件持久化。 |
| [Claude Code UI 设计](https://github.com/CrewBeeLab/CrewBee/blob/harness/claude-code/docs/harnesses/claude-code/design.md) | Desktop 插件/任务 GUI、IDE Agent map 等可复用；当前未证实完整 Team 编辑器，旧 /agents 向导已过时。 | CLI /agents 旧创建向导仅适用于旧版本；插件缓存不是用户源资产。 |
| [WorkBuddy UI 设计](https://github.com/CrewBeeLab/CrewBee/blob/harness/workbuddy/docs/harnesses/workbuddy/design.md) | 专家/专家团卡片；创建/修改是 GUI 入口加对话。完整 Team 表单与无损回写未证实。 | 对话生成近似专家不等于精确导入 Team；创建/修改专家与完整团队策略编辑分开。 |
| [DeepSeek Harness UI 设计](https://github.com/CrewBeeLab/CrewBee/blob/harness/deepseek-harness/docs/harnesses/deepseek-harness/design.md) | preset 选择/只读配置、Creator 对话、共享任务只读看板；原生插件配置页扩展候选。 | 只读 preset viewer、Creator 对话、可扩展配置页是不同能力；当前没有 CrewBee client GUI。 |
| [Kimi Code UI 设计](https://github.com/CrewBeeLab/CrewBee/blob/harness/kimi-code/docs/harnesses/kimi-code/design.md) | Desktop 插件/指令/任务 GUI；未证实具名 Profile 或完整 Team 表单；CLI/TUI 单列。 | 全局指令文本不是具名 Profile 表单；Desktop/CLI/Web 的保存与刷新不能互相推断。 |
| [Qwen Code UI 设计](https://github.com/CrewBeeLab/CrewBee/blob/harness/qwen-code/docs/harnesses/qwen-code/design.md) | 固定源码确认 Web Shell Agent/Squad 表单；不是完整 CrewBee Team 编辑器，实际接入/保存待验证。 | 文件型 Agent、workspace roster、Squad 是不同对象；扩展 Agent 只读，Companion 隐藏部分入口。 |
| [CodeBuddy Code UI 设计](https://github.com/CrewBeeLab/CrewBee/blob/harness/codebuddy-code/docs/harnesses/codebuddy-code/design.md) | Web 插件/主 Agent/AI 创建/同事/任务 GUI；官方 Mods 可扩展；字段和回写仍有缺口。 | Web UI 不等于 WorkBuddy 或 IDE；主 Agent 创建的保存范围、Team 策略表单未完全核实。 |
| [Cursor UI 设计](https://github.com/CrewBeeLab/CrewBee/blob/harness/cursor/docs/harnesses/cursor/design.md) | Customize/任务界面可复用；Projects 团队运行不等于完整 Team 资产编辑/回写。 | Projects 原生组队和直连尚未被当前适配接入；已有任务界面不是资产回写机制。 |
| [Gemini CLI UI 设计](https://github.com/CrewBeeLab/CrewBee/blob/harness/gemini-cli/docs/harnesses/gemini-cli/design.md) | /agents config 是参数 TUI，不能创建完整 Team；VS Code Companion 差异审阅不等于 Team GUI。 | 参数 override 与源 Team 分开保存；Companion 的 diff 审阅不是 Team 创建表单。 |
| [GitHub Copilot UI 设计](https://github.com/CrewBeeLab/CrewBee/blob/harness/copilot-cli/docs/harnesses/copilot-cli/design.md) | VS Code 原生 Customizations 管理＋文本配置；CLI /agent → N 为 TUI；完整 Team GUI 未证实。 | VS Code GUI 入口仍可能打开文本；CLI TUI、IDE、云端要分别验收。 |
| [TRAE UI 设计](https://github.com/CrewBeeLab/CrewBee/blob/harness/trae/docs/harnesses/trae/design.md) | 单 Agent 表单和任务观察已查证；项目规则混合文本编辑；完整 Team/同步未证实。 | GUI 宿主副本与 CrewBee 生成成员不能无提示混用；不逆向私有数据库或分享 payload。 |
| [Antigravity UI 设计](https://github.com/CrewBeeLab/CrewBee/blob/harness/antigravity/docs/harnesses/antigravity/design.md) | App Customizations 发现/来源；/agents 为选择/监控 TUI；MCP Apps 是未实现的补充 UI 候选。 | 来源展示与加载检查不等于创作；补充 UI 仅是候选，不自动启动独立 Studio。 |

### 统一资产编辑规则

1. 明确编辑源：CrewBee manifest/policy/profiles、宿主独立副本、生成投影不可混为一份。
2. UI 若修改宿主副本，标为独立资产；没有官方导出或明确导入实现时，不承诺自动同步。
3. 保存前核对版本/摘要，保留未知字段和原文；源、投影或 UI 值变化时显示冲突，不静默覆盖。
4. 有官方扩展机制时，最小实验优先做“一个字段的编辑—差异—保存—加载”；不先铺开整套可视化平台。
5. **不覆盖输出目录只是文件保护，不等于已经实现三方合并、升级保留定制或完整 UI 往返。**

## 4. 实现与验证账本

下列数字来自对应 status.md 的负责人记录；不是本控制页执行的全仓测试，也不汇总为一个可比较的质量分数。阶段分为：调研证据、离线实现、原生加载、真实协作、用户体验、发布。它们不能相互替代。

| Harness | 离线验证记录 | 原生宿主证据与缺口 | 包/CI/CD 当前状态 |
| --- | --- | --- | --- |
| [OpenCode 状态](https://github.com/CrewBeeLab/CrewBee/blob/harness/opencode/docs/harnesses/opencode/status.md) | 历史 86/86、隔离构建/包审计沿用；历史子进程静态检查 9/9；本轮配置回归 4/4、最终 2.4.2 CI 102/102 | 2.4.1 加载/重载与限定 G5 沿用；新增 Ubuntu 三版本无模型加载成功，模型/GUI 未验收 | [分发记录](https://github.com/CrewBeeLab/CrewBee/blob/harness/opencode/docs/harnesses/opencode/release.md)：本地未重复打包；最终 head 的专用 CI 及通用 9 项全部通过，CI 包哈希与修复前一致；候选发布工作流未运行，未发布 |
| [Codex 状态](https://github.com/CrewBeeLab/CrewBee/blob/harness/codex/docs/harnesses/codex/status.md) | 暂停前历史 12/12、resume 7/7、strictBody 10/10 及隔离类型/构建保留 | 历史发现通过，执行未取得成员结果；当前暂停本机接入与验收，不再把登录列作用户待办 | [分发记录](https://github.com/CrewBeeLab/CrewBee/blob/harness/codex/docs/harnesses/codex/release.md)：未发布；本机构建/打包/安装当前暂停；远端通用 CI 9 项通过，无独占 CI/CD |
| [Claude Code 状态](https://github.com/CrewBeeLab/CrewBee/blob/harness/claude-code/docs/harnesses/claude-code/status.md) | 历史 11 项沿用；本轮 6 项相关回归、类型/语法检查，新包离线 smoke，13 处直接子进程隐藏审计 | CLI 完整包未取得；新候选 realHostVerified=false，原生 validate/执行未测 | [分发记录](https://github.com/CrewBeeLab/CrewBee/blob/harness/claude-code/docs/harnesses/claude-code/release.md)：package-Dxt25O 新本地 preview.1 tgz，以 SHA256 区分旧包；Ubuntu/Windows 专用离线 CI 已通过；候选发布工作流未运行，无发布 |
| [WorkBuddy 状态](https://github.com/CrewBeeLab/CrewBee/blob/harness/workbuddy/docs/harnesses/workbuddy/status.md) | 14 项；类型、ZIP、负向预检 | 仅安装/进程元数据；未完成 UI 或包加载 | [分发记录](https://github.com/CrewBeeLab/CrewBee/blob/harness/workbuddy/docs/harnesses/workbuddy/release.md)：本地 ZIP，publishable=false；无本宿主独占工作流 |
| [DeepSeek Harness 状态](https://github.com/CrewBeeLab/CrewBee/blob/harness/deepseek-harness/docs/harnesses/deepseek-harness/status.md) | 历史 12/12 契约及 typecheck/build 通过。四角色空会话提示和工具已复核 | 本地安装与限定定制保留通过。固定模型只读 G3 通过，独立消息、介入和 GUI 待验。[原生事件证据](https://github.com/CrewBeeLab/CrewBee/pull/24) | [分发记录](https://github.com/CrewBeeLab/CrewBee/blob/harness/deepseek-harness/docs/harnesses/deepseek-harness/release.md)：修复归档 23 文件逐项核对，远端分发待验 |
| [Kimi Code 状态](https://github.com/CrewBeeLab/CrewBee/blob/harness/kimi-code/docs/harnesses/kimi-code/status.md) | 21 项；CLI、ZIP、定制回读 | CLI 获取未完成，未加载；部分下载不是可用产物 | [分发记录](https://github.com/CrewBeeLab/CrewBee/blob/harness/kimi-code/docs/harnesses/kimi-code/release.md)：本地 ZIP；无本宿主独占工作流 |
| [Qwen Code 状态](https://github.com/CrewBeeLab/CrewBee/blob/harness/qwen-code/docs/harnesses/qwen-code/status.md) | 14 项；类型、契约、归档 | 宿主下载未完成；未做真实加载/并行 | [分发记录](https://github.com/CrewBeeLab/CrewBee/blob/harness/qwen-code/docs/harnesses/qwen-code/release.md)：Ubuntu/Windows 专用验证与候选打包 CI 已通过；候选发布工作流未运行 |
| [CodeBuddy Code 状态](https://github.com/CrewBeeLab/CrewBee/blob/harness/codebuddy-code/docs/harnesses/codebuddy-code/status.md) | 最终 10/10 契约、typecheck；两模式包 smoke；10 处直接子进程 windowsHide | preview.1 曾通过 manifest validate/插件发现及重载计数；项目角色重启读取 B；主角色缺失。preview.2 无新宿主/模型运行 | [分发记录](https://github.com/CrewBeeLab/CrewBee/blob/harness/codebuddy-code/docs/harnesses/codebuddy-code/release.md)：preview.2 两模式各 12 文件，支持边界已写入包与报告；Ubuntu/Windows × Node 20/24 专用 CI 已通过；Web UI/CD 暂缓 |
| [Cursor 状态](https://github.com/CrewBeeLab/CrewBee/blob/harness/cursor/docs/harnesses/cursor/status.md) | 11 项；投影、冲突、归档 41 文件 | 未做编辑器/CLI 加载；无真实模型验收 | [分发记录](https://github.com/CrewBeeLab/CrewBee/blob/harness/cursor/docs/harnesses/cursor/release.md)：Ubuntu/Windows 专用契约与打包 CI 已通过；候选发布工作流未运行 |
| [Gemini CLI 状态](https://github.com/CrewBeeLab/CrewBee/blob/harness/gemini-cli/docs/harnesses/gemini-cli/status.md) | 9 项；Hook、Policy、归档回读 | 宿主下载未完成；无原生加载 | [分发记录](https://github.com/CrewBeeLab/CrewBee/blob/harness/gemini-cli/docs/harnesses/gemini-cli/release.md)：本地 tar.gz；无本宿主独占工作流 |
| [GitHub Copilot 状态](https://github.com/CrewBeeLab/CrewBee/blob/harness/copilot-cli/docs/harnesses/copilot-cli/status.md) | 9 项；客户端分离、guard、归档 | CLI 安装下载未完成；VS Code/云端未运行 | [分发记录](https://github.com/CrewBeeLab/CrewBee/blob/harness/copilot-cli/docs/harnesses/copilot-cli/release.md)：本地 CLI tgz；无本宿主独占工作流 |
| [TRAE 状态](https://github.com/CrewBeeLab/CrewBee/blob/harness/trae/docs/harnesses/trae/status.md) | 12 项；离线 CLI、包 22 文件 | 未打开真实 TRAE/加载；GUI 验收未做 | [分发记录](https://github.com/CrewBeeLab/CrewBee/blob/harness/trae/docs/harnesses/trae/release.md)：Ubuntu/Windows × Node 20/22 专用 CI 已通过；候选发布工作流未运行 |
| [Antigravity 状态](https://github.com/CrewBeeLab/CrewBee/blob/harness/antigravity/docs/harnesses/antigravity/status.md) | 11 项；4 Agent/10 文件、归档校验 | agy 不在 PATH；原生 validate skipped，不是通过 | [分发记录](https://github.com/CrewBeeLab/CrewBee/blob/harness/antigravity/docs/harnesses/antigravity/release.md)：本地 tgz；无本宿主独占工作流 |

统一边界：

- 全部目标的“两个真实成员执行时间重叠 → 定向交接 → 独立 Reviewer → 用户介入/取消/恢复”共同场景，本轮均未完整验收。
- GUI 模板复制、编辑保存、实际加载及再次升级保留定制，本轮均未完成真实闭环验收。
- 6 个目标（OpenCode、Claude Code、CodeBuddy Code、Cursor、Qwen Code、TRAE）的独占 CI 已在各自 PR head 托管执行成功；对应候选发布工作流仍未运行。其他目标仅有通用 CI，不因清单要求补建工作流。完整检查项、SHA 与范围见第 0 节。
- 部分工作流有候选发布分支，但未配置/验证完整远端环境审批，也未实际发布。现有 OpenCode 发布机制与本轮新候选分别看待。
- 多个宿主的下载/安装实验受网络吞吐、TLS 或获取不完整影响；这是验证环境缺口，不是宿主能力否定。部分下载不可当作可执行成品。
- UI 文档后续修正并不一定已进入之前的本地归档；重新分发前应从审核过的同一版本重建并核对文档、包和校验和。
- 根统一 CLI/exports/安装流程尚未集成新增宿主。独占脚本可运行，不代表普通用户已得到统一产品入口。

## 5. 各宿主的能力、方案、价值与跟进卡

### 5.1 OpenCode

**范围与投入：** 既有 1.x/2.x；本轮研究 2.4.2。既有链路/修复：优先推进；原生协作迁移与 V2 GUI 扩展：有限验证。

- **宿主原生能力：** Server 插件可转换 Agent/Tool 并使用会话 hooks/API；2.x 原生 subagent 支持后台任务、结果通知与跟进。桌面可选择 Agent、管理插件、查看子任务；GUI SDK 可扩展面板/设置页，但仍为实验性接口。
- **CrewBee 适配方案：** 保留既有双版本适配和资产加载链，修复委派状态与父会话边界；将后续原生 subagent 迁移作为独立实验。优先复用原生选择/观察界面，必要时验证宿主内最小 Team 编辑页，不建设独立运行时。
- **目标用户与增益：** 已有 CrewBee 用户可直接受益于 Team 复制、项目覆盖、规范角色身份与权限/委派边界；本轮修复了中间回复误判完成、跨父会话查询/取消和终态被迟到事件覆盖等实际问题。任务质量与成本改善未测。
- **主要缺口：** 当前仍覆盖部分原生工具，未完整继承原生通知/跟进交互；桌面子会话状态栏不是聊天输入框。GUI 往返、强制 review、跨进程恢复均未验收。宿主包下载失败不表示接口不支持。
- **下一步：** 先审阅已有修复并对完整的官方 1.18.29/2.x 宿主包做隔离加载；随后比较原生 subagent 与当前实现的目标限制、通知、取消/恢复。GUI 只做源资产无损保存与刷新小实验。
- **继续/退出判据：** 已修复的兼容路径通过真实加载；迁移后不丢 Team 边界且保留原生交互。GUI 能保存定制、拒绝陈旧覆盖并精确加载后再增加字段。

负责人：`opencode` session（ID 见 [线程索引](sessions.json)）。证据：[调研](https://github.com/CrewBeeLab/CrewBee/blob/harness/opencode/docs/harnesses/opencode/research.md) · [设计/UI](https://github.com/CrewBeeLab/CrewBee/blob/harness/opencode/docs/harnesses/opencode/design.md) · [协作](https://github.com/CrewBeeLab/CrewBee/blob/harness/opencode/docs/harnesses/opencode/collaboration.md) · [状态与验证](https://github.com/CrewBeeLab/CrewBee/blob/harness/opencode/docs/harnesses/opencode/status.md) · [打包发布](https://github.com/CrewBeeLab/CrewBee/blob/harness/opencode/docs/harnesses/opencode/release.md) · [公共集成请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/opencode/docs/harnesses/opencode/integration-requests.md)。

### 5.2 Codex

**范围与投入：** 历史 CLI 0.146.0。当前按用户要求暂停本机接入与验收，仅保留项目内开发；IDE/云端后置。

- **宿主原生能力：** 原生 TOML 自定义角色、Skills、并行子 Agent、会话交互与 Hooks；子 Agent 继承父会话权限/provider/MCP。插件技能分发与项目角色注册不是同一机制。
- **CrewBee 适配方案：** 公共加载链生成角色 TOML 与 Leader Skill；当前 guidance 模式显式保留未兑现诊断，strict 对不兼容资产阻断。优先复用原生技能/插件/会话界面，尚不增加安装器或 UI。
- **目标用户与增益：** 面向已有多 Team 或跨宿主资产的作者，统一政策、角色、项目覆盖、来源摘要与变化校验；只有少数 Codex 角色的用户通常无需额外转换。
- **主要缺口：** 公共 validator 要求工具/权限声明，但角色文件不能等价实现逐角色约束，现有 Team 尚不能通过本原型 strict 路径。真实角色选择、成员线程和权限未验收；不能以技能发现证明 Team 运行。
- **下一步：** 仅在项目内维护方案与源码；不构建、打包、安装、运行宿主探针/resume/登录预检或模型/GUI 验收。无需用户登录，旧实验授权不再作为恢复依据；恢复须有新的明确安排。
- **继续/退出判据：** 权限语义可解释且用户场景接受，定制准确生效，维护成本确实下降；否则保留导出实验，不扩大发布。

负责人：`codex` session（ID 见 [线程索引](sessions.json)）。证据：[调研](https://github.com/CrewBeeLab/CrewBee/blob/harness/codex/docs/harnesses/codex/research.md) · [设计/UI](https://github.com/CrewBeeLab/CrewBee/blob/harness/codex/docs/harnesses/codex/design.md) · [协作](https://github.com/CrewBeeLab/CrewBee/blob/harness/codex/docs/harnesses/codex/collaboration.md) · [状态与验证](https://github.com/CrewBeeLab/CrewBee/blob/harness/codex/docs/harnesses/codex/status.md) · [打包发布](https://github.com/CrewBeeLab/CrewBee/blob/harness/codex/docs/harnesses/codex/release.md) · [公共集成请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/codex/docs/harnesses/codex/integration-requests.md)。

### 5.3 Claude Code

**范围与投入：** CLI 实验目标 2.1.319；非已测最低版本。CLI：有限验证；Desktop/IDE/云端运行适配：后续阶段。

- **宿主原生能力：** 原生主/子 Agent、后台任务、恢复、SendMessage、插件、Hooks/Mods；插件 Agent 与项目 Agent 字段能力不同，实验 Agent teams 另行处理。
- **CrewBee 适配方案：** 投影为原生 Agent 插件和入口 Skill，使用插件 PreToolUse 策略检查工具/委派边界；不创建替代调度器。GUI 用于插件和任务管理，Team 定制优先对话辅助源资产变更并审阅差异。
- **目标用户与增益：** 把跨项目重复使用的职责、协作目标、审查标准和完成约定维护为一套可验证资产；比散列原生 Agent 更易维护的实际优势仍待对照实验。
- **主要缺口：** Hook 的身份、覆盖范围、禁用/超时与新增工具会影响约束；当前只读示例可投影，完整内置 Coding Team 附件未绑定。旧 /agents 创建向导不是当前通用入口。
- **下一步：** 先在固定 CLI 上做 plugin validate/发现检查，再用相同任务比较原生 Agent 与 CrewBee 插件；验证并行、消息、审查、取消及越界拦截。
- **继续/退出判据：** 真实角色/Hook 生效，Team 更新只改一份源且路径成本合理；若必须重复维护或 Hook 无法兑现必要边界，暂缓扩展。

负责人：`claude-code` session（ID 见 [线程索引](sessions.json)）。证据：[调研](https://github.com/CrewBeeLab/CrewBee/blob/harness/claude-code/docs/harnesses/claude-code/research.md) · [设计/UI](https://github.com/CrewBeeLab/CrewBee/blob/harness/claude-code/docs/harnesses/claude-code/design.md) · [协作](https://github.com/CrewBeeLab/CrewBee/blob/harness/claude-code/docs/harnesses/claude-code/collaboration.md) · [状态与验证](https://github.com/CrewBeeLab/CrewBee/blob/harness/claude-code/docs/harnesses/claude-code/status.md) · [打包发布](https://github.com/CrewBeeLab/CrewBee/blob/harness/claude-code/docs/harnesses/claude-code/release.md) · [公共集成请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/claude-code/docs/harnesses/claude-code/integration-requests.md)。

### 5.4 WorkBuddy

**范围与投入：** 桌面专家团；本机进程 5.12.1，非兼容承诺。专家团：有限验证。

- **宿主原生能力：** 原生专家团格式含主理人、成员、Skills、连接器和展示信息；有原生协作及专家中心。国内文档有“我的专家”创建/修改对话及创建专家团入口；工具权限由平台分配。
- **CrewBee 适配方案：** 导出原生专家团 ZIP，优先沿原生创建/管理/选择路径验证已有 Team 的接纳方式。保留展示元数据映射与能力诊断，不用私有数据库补接入。
- **目标用户与增益：** 面向长期维护行业方法的 Team 作者，复用领域流程、角色分工和版本，提供完整性与迁移损失检查；普通用户直接选原生专家团可能更省事。
- **主要缺口：** 创建入口不等于已有包能导入、完整字段能编辑或修改能回写；开发规范与官方模板 settings 文件名冲突。逐角色权限、模型和路由不能全部兑现，当前预览包不可发布。
- **下一步：** 验证现有自定义 Team 能否通过官方入口导入或准确创建、保存、选用和更新；检查可导出结果及未知字段保留，再考虑真实协作。
- **继续/退出判据：** 原生路径精确保留方法与定制；仅根据描述生成近似专家不算精准适配。若没有合理管理/往返机制，转后续阶段。

负责人：`workbuddy` session（ID 见 [线程索引](sessions.json)）。证据：[调研](https://github.com/CrewBeeLab/CrewBee/blob/harness/workbuddy/docs/harnesses/workbuddy/research.md) · [设计/UI](https://github.com/CrewBeeLab/CrewBee/blob/harness/workbuddy/docs/harnesses/workbuddy/design.md) · [协作](https://github.com/CrewBeeLab/CrewBee/blob/harness/workbuddy/docs/harnesses/workbuddy/collaboration.md) · [状态与验证](https://github.com/CrewBeeLab/CrewBee/blob/harness/workbuddy/docs/harnesses/workbuddy/status.md) · [打包发布](https://github.com/CrewBeeLab/CrewBee/blob/harness/workbuddy/docs/harnesses/workbuddy/release.md) · [公共集成请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/workbuddy/docs/harnesses/workbuddy/integration-requests.md)。

### 5.5 DeepSeek Harness

**范围与投入：** Web；固定源码 841f76d…；0.2.3-alpha.3。Web：有限验证；Desktop/SDK/ACP：后续阶段。

- **宿主原生能力：** Cordis 插件、Agent presets、scope/tool guard、子 Agent activation、同树通信/恢复、共享任务板。Preset 卡片只读查看；Creator 对话创作；官方插件配置页有扩展机制。
- **CrewBee 适配方案：** ESM Cordis bundle 注册 preset 和提示词，薄层调用原生启动、消息与中断；Owner 中转和显式直连按 Team 角色关系检查。UI 优先 Plugins/Creator，最小嵌入配置表单仅作后续验证候选。
- **目标用户与增益：** 已有 CrewBee 资产跨宿主复用，保留 Team revision 与协作边界；原生已具备 Team/任务板/Creator，不应重复开发这些基础设施。
- **主要缺口：** 开发者预览 API 可能变化，完整 Coding Team 未映射。原生加载、profile 保存与固定模型的只读协作已通过。逐条更新仍缺原子性，源回写、其他模型或宿主版本、GUI 和正式分发待验证。
- **下一步：** 固定用例已验证并行、经委派交接、独立审查和一条 `crewbee_message` 直连冷续接。后续可验证剩余消息路径、介入、取消和恢复，再评估 GUI、编辑源契约与维护收益。[验收记录](https://github.com/CrewBeeLab/CrewBee/pull/24)
- **继续/退出判据：** 真实原生 API 接线可靠，用户能识别 Leader/成员与源版本，保存不丢字段；真实并行/消息/恢复通过后再扩大投入。

负责人：`deepseek-harness` session（ID 见 [线程索引](sessions.json)）。证据：[调研](https://github.com/CrewBeeLab/CrewBee/blob/harness/deepseek-harness/docs/harnesses/deepseek-harness/research.md) · [设计/UI](https://github.com/CrewBeeLab/CrewBee/blob/harness/deepseek-harness/docs/harnesses/deepseek-harness/design.md) · [协作](https://github.com/CrewBeeLab/CrewBee/blob/harness/deepseek-harness/docs/harnesses/deepseek-harness/collaboration.md) · [状态与验证](https://github.com/CrewBeeLab/CrewBee/blob/harness/deepseek-harness/docs/harnesses/deepseek-harness/status.md) · [打包发布](https://github.com/CrewBeeLab/CrewBee/blob/harness/deepseek-harness/docs/harnesses/deepseek-harness/release.md) · [公共集成请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/deepseek-harness/docs/harnesses/deepseek-harness/integration-requests.md)。

### 5.6 Kimi Code

**范围与投入：** CLI 2.8.1；Desktop 1.5.1 UI 单独调研。CLI：有限验证；Desktop/VS Code/Web：后续阶段。

- **宿主原生能力：** Markdown 主/子 Agent、插件、后台并行、任务观察/停止和续接；权限与身份有发现优先级。Desktop 提供插件管理、全局指令文本和任务 GUI；Tower 是另一个实验模式。
- **CrewBee 适配方案：** 输出原生 Agent/插件包、显式工具绑定和内容校验；保留 base prompt，使用原生后台 Agent。普通用户定制优先对话草稿与差异审阅，文件编辑为高级入口。
- **目标用户与增益：** 已有 CrewBee 用户可把多项目审查与交付方法跨宿主复用；纯 Kimi 用户维护少量原生 Agent 时收益有限。
- **主要缺口：** 插件为用户作用域且优先级低，项目同名遮蔽、重装和 /new 默认角色带来成本；不兼容附件/模型规则会拒绝。Desktop 指令文本框不是 Team 编辑器。
- **下一步：** 取得完整固定版本 CLI 后确认加载/角色选择/同名遮蔽，再验证原生后台协作；Desktop 原生管理与保存往返只做调研，不外推 CLI 结果。
- **继续/退出判据：** 同一 Team 的两次定制正确生效，加载来源可解释，用户维护步骤减少且边界真实兑现。

负责人：`kimi-code` session（ID 见 [线程索引](sessions.json)）。证据：[调研](https://github.com/CrewBeeLab/CrewBee/blob/harness/kimi-code/docs/harnesses/kimi-code/research.md) · [设计/UI](https://github.com/CrewBeeLab/CrewBee/blob/harness/kimi-code/docs/harnesses/kimi-code/design.md) · [协作](https://github.com/CrewBeeLab/CrewBee/blob/harness/kimi-code/docs/harnesses/kimi-code/collaboration.md) · [状态与验证](https://github.com/CrewBeeLab/CrewBee/blob/harness/kimi-code/docs/harnesses/kimi-code/status.md) · [打包发布](https://github.com/CrewBeeLab/CrewBee/blob/harness/kimi-code/docs/harnesses/kimi-code/release.md) · [公共集成请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/kimi-code/docs/harnesses/kimi-code/integration-requests.md)。

### 5.7 Qwen Code

**范围与投入：** CLI/Web Shell v0.29.0 研究基线。CLI/Web Shell GUI 候选：有限验证；Desktop 安装版/IDE/云端：后续阶段。

- **宿主原生能力：** Extension Agents、原生 /coordinate、Agent Team 并行与 send_message、Agent View；需注意实验开关。固定 v0.29.0 源码已确认 Web Shell Agent 编辑及 Squad 的 Leader/成员/角色表单；扩展 Agent 只读。Squad 的 agentCollaboration 开关与现有 CLI 切片的 agentTeam 不同。
- **CrewBee 适配方案：** 生成 Extension、角色 Markdown、Team 入口命令和显式 binding；当前主会话约束为提示，成员使用原生工具范围。将 Web Shell 表单及 Squad 到 CrewBee Team 的差异作为下一项小实验，不直接承诺双向同步。
- **目标用户与增益：** 持久保存跨项目工作方法和严谨能力诊断；一次性多人调查原生 /coordinate 已能完成。UI 如能复用，可减少目前重新导出/安装成本，但尚未证明。
- **主要缺口：** 完整 Coding Team 的工具/模型/附件不能无损映射；角色边界非全面强制。Squad 不等于含 policy/review/completion 的 CrewBee Team；插件角色只读可能迫使创建本地副本。
- **下一步：** 按已查源码在隔离 Web Shell 验证可编辑来源、保存与 reload，再试“源 Team→原生角色/Squad→单字段定制→保留源信息”。取得宿主后做 CLI 加载与消息实验。
- **继续/退出判据：** UI 可以自然定制且不产生双份配置漂移，或有清晰低成本的单向方案；运行与维护增益成立才提升优先级。

负责人：`qwen-code` session（ID 见 [线程索引](sessions.json)）。证据：[调研](https://github.com/CrewBeeLab/CrewBee/blob/harness/qwen-code/docs/harnesses/qwen-code/research.md) · [设计/UI](https://github.com/CrewBeeLab/CrewBee/blob/harness/qwen-code/docs/harnesses/qwen-code/design.md) · [协作](https://github.com/CrewBeeLab/CrewBee/blob/harness/qwen-code/docs/harnesses/qwen-code/collaboration.md) · [状态与验证](https://github.com/CrewBeeLab/CrewBee/blob/harness/qwen-code/docs/harnesses/qwen-code/status.md) · [打包发布](https://github.com/CrewBeeLab/CrewBee/blob/harness/qwen-code/docs/harnesses/qwen-code/release.md) · [公共集成请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/qwen-code/docs/harnesses/qwen-code/integration-requests.md)。

### 5.8 CodeBuddy Code

**范围与投入：** Windows CLI/HTTP 2.187.0；CLI 插件切片有限验证；Web UI/Mods/CD 和完整 Team 往返暂缓。

- **宿主原生能力：** 插件、Agents、Skills、Hooks、Agent Teams、共享任务与消息。Web UI 有插件、主 Agent 管理/AI 创建、同事/频道与任务视图，Mods 提供官方 UI 扩展。
- **CrewBee 适配方案：** 保留原生 CLI 插件投影与 SessionStart/PreToolUse Hook；暂不建设 Mods 表单。项目普通角色保存后正常重启并核对来源是已测刷新路径，不承诺热更新或自动双向回写。
- **目标用户与增益：** 小团队反复使用同一审查分工，统一 policy/角色/目标关系并拒绝不兼容绑定；原生已有 Agent Teams，单次多人工作不构成新增价值。
- **主要缺口：** 插件 enabled/4 Agent 重载已实测，但插件 Leader 重启后仍未进入主角色目录；普通 mainAgent 能力不能外推插件。settings 普通键正常，主角色 dotted key 返回 404。Hook 身份不足以证明成员消息 ACL，模型协作/原生 GUI/单一编辑源往返均未验收。
- **下一步：** 生成产物/预检支持边界、直接子进程隐藏及 preview.2 包检查已收口。只有公开插件主角色绑定/保存契约可形成合理用户路径才恢复 Web UI；新包未来须单独做宿主验收，不借用旧包结果，不要求登录修复机制缺口。
- **继续/退出判据：** 原生用户路径减少维护负担，角色与权限有真实证据；不能可靠绑定或需私有存储操作则暂缓。

负责人：`codebuddy-code` session（ID 见 [线程索引](sessions.json)）。证据：[调研](https://github.com/CrewBeeLab/CrewBee/blob/harness/codebuddy-code/docs/harnesses/codebuddy-code/research.md) · [设计/UI](https://github.com/CrewBeeLab/CrewBee/blob/harness/codebuddy-code/docs/harnesses/codebuddy-code/design.md) · [协作](https://github.com/CrewBeeLab/CrewBee/blob/harness/codebuddy-code/docs/harnesses/codebuddy-code/collaboration.md) · [状态与验证](https://github.com/CrewBeeLab/CrewBee/blob/harness/codebuddy-code/docs/harnesses/codebuddy-code/status.md) · [打包发布](https://github.com/CrewBeeLab/CrewBee/blob/harness/codebuddy-code/docs/harnesses/codebuddy-code/release.md) · [公共集成请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/codebuddy-code/docs/harnesses/codebuddy-code/integration-requests.md)。

### 5.9 Cursor

**范围与投入：** 编辑器/CLI；Customize 3.9 等 UI 证据单列。编辑器/CLI：有限验证；Projects/cloud：后续阶段。

- **宿主原生能力：** 原生插件、Skills、自定义 subagents、并行与任务观察；Customize 统一管理。Projects 已有 coordinator/worker、任务组织及特定范围直连，不应归为 CrewBee 新能力。
- **CrewBee 适配方案：** 投影为插件或项目 assets，Leader 入口 Skill/Custom Mode，保留原生 Task；来源快照、冲突预览、模型/只读映射。优先原生 Customize 与观察 UI，完整 Team 定制走源资产辅助创作。
- **目标用户与增益：** 跨项目维护领域方法、角色分工与审查标准，提供准确身份和安装冲突检查；尚未证明比原生插件减少实际交接遗漏。
- **主要缺口：** 现有 strict 因 Team 边界未强制而拒绝；advisory 不能冒充 ACL。Projects 的通信未被当前切片接入；GUI 编辑投影不能自动回写 Team。
- **下一步：** 在可用编辑器确认原生入口与定制生效，再验证两成员、独立审查、人工中止和恢复；对比导出/审阅步骤与原生维护方式。
- **继续/退出判据：** Team 稳定生效、用户干预自然且减少重复配置；若只是额外提示层或持续修补配置，转后续阶段。

负责人：`cursor` session（ID 见 [线程索引](sessions.json)）。证据：[调研](https://github.com/CrewBeeLab/CrewBee/blob/harness/cursor/docs/harnesses/cursor/research.md) · [设计/UI](https://github.com/CrewBeeLab/CrewBee/blob/harness/cursor/docs/harnesses/cursor/design.md) · [协作](https://github.com/CrewBeeLab/CrewBee/blob/harness/cursor/docs/harnesses/cursor/collaboration.md) · [状态与验证](https://github.com/CrewBeeLab/CrewBee/blob/harness/cursor/docs/harnesses/cursor/status.md) · [打包发布](https://github.com/CrewBeeLab/CrewBee/blob/harness/cursor/docs/harnesses/cursor/release.md) · [公共集成请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/cursor/docs/harnesses/cursor/integration-requests.md)。

### 5.10 Gemini CLI

**范围与投入：** v0.71.1；预览能力按版本核对。CLI：有限验证。

- **宿主原生能力：** Extensions 可分发 agents/commands/Skills/Hooks/Policy；原生调度可并发，成员独立上下文。当前研究版本没有可依赖的成员邮箱/再委派路径。
- **CrewBee 适配方案：** Extension 投影、Owner 中转、只读工具集合、BeforeTool 与 Policy 检查；保持一个显式选用 Team，不伪造直连。复用 /agents config 的终端配置及原生观察。
- **目标用户与增益：** 反复开展仓库研究、交叉核验和独立审查的团队，统一方法与转换损失检查；并行能力本身已由宿主提供。
- **主要缺口：** 网页与版本源码调用接口有差异；主会话约束、Hook 身份/失效、权限覆盖未实测。当前完整 Coding Team 不能直接转换；无 GUI Team 编辑器证据。
- **下一步：** 先无凭据加载 Extension/全部角色/Hook/Policy；再验证 Owner 中转、两成员实际重叠、审查与取消。单独核查 /agents config 的 override 是否导致源与运行配置分叉。
- **继续/退出判据：** 定制/来源精确且用户能解释 overrides，约束不静默丢失，复用收益大于安装维护成本。

负责人：`gemini-cli` session（ID 见 [线程索引](sessions.json)）。证据：[调研](https://github.com/CrewBeeLab/CrewBee/blob/harness/gemini-cli/docs/harnesses/gemini-cli/research.md) · [设计/UI](https://github.com/CrewBeeLab/CrewBee/blob/harness/gemini-cli/docs/harnesses/gemini-cli/design.md) · [协作](https://github.com/CrewBeeLab/CrewBee/blob/harness/gemini-cli/docs/harnesses/gemini-cli/collaboration.md) · [状态与验证](https://github.com/CrewBeeLab/CrewBee/blob/harness/gemini-cli/docs/harnesses/gemini-cli/status.md) · [打包发布](https://github.com/CrewBeeLab/CrewBee/blob/harness/gemini-cli/docs/harnesses/gemini-cli/release.md) · [公共集成请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/gemini-cli/docs/harnesses/gemini-cli/integration-requests.md)。

### 5.11 GitHub Copilot

**范围与投入：** CLI 1.0.117；VS Code 与云端独立。CLI/VS Code：有限验证；GitHub 云端：后续阶段。

- **宿主原生能力：** CLI 有原生 Agent、fleet、任务观察/消息和插件；VS Code 有 Agent Customizations、子 Agent 与不同配置规则；云端有仓库任务与 PR 交付，不能互相替代验收。
- **CrewBee 适配方案：** 按 cli/vscode/cloud 分离投影；CLI 用 Agent Plugins 格式、显式工具映射和 opt-in guard；VS Code 用原生 Agent 文件和 GUI 发现/编辑入口；云端仅保留候选。
- **目标用户与增益：** 同一 Team 在 CLI/IDE 复用角色与审查方法，降低配置漂移；云端协作是否有增益尚无证据。
- **主要缺口：** Hook 超时 fail-open、身份与运行实例映射有条件；guard 不是沙箱。VS Code 创建入口仍打开配置文本，部分字段不会跨 harness 转发；云端需要独立权限/副作用验证。
- **下一步：** 完成固定 CLI 的隔离加载；VS Code 验证 GUI 发现、实际 Copilot harness 字段生效和本地定制保存，再测试角色并行与交接。
- **继续/退出判据：** 目标客户端准确应用投影、关键约束与用户介入成立；不能用 target 字段或 UI 菜单的存在替代真实运行。

负责人：`copilot-cli` session（ID 见 [线程索引](sessions.json)）。证据：[调研](https://github.com/CrewBeeLab/CrewBee/blob/harness/copilot-cli/docs/harnesses/copilot-cli/research.md) · [设计/UI](https://github.com/CrewBeeLab/CrewBee/blob/harness/copilot-cli/docs/harnesses/copilot-cli/design.md) · [协作](https://github.com/CrewBeeLab/CrewBee/blob/harness/copilot-cli/docs/harnesses/copilot-cli/collaboration.md) · [状态与验证](https://github.com/CrewBeeLab/CrewBee/blob/harness/copilot-cli/docs/harnesses/copilot-cli/status.md) · [打包发布](https://github.com/CrewBeeLab/CrewBee/blob/harness/copilot-cli/docs/harnesses/copilot-cli/release.md) · [公共集成请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/copilot-cli/docs/harnesses/copilot-cli/integration-requests.md)。

### 5.12 TRAE

**范围与投入：** 中国版桌面；文档参考 v3.4.21。中国版桌面：有限验证；国际/CLI/云端/企业分发：后续阶段。

- **宿主原生能力：** 中国版单 Agent GUI 支持创建/编辑/分享，Subagent 文件承载独立成员；仅内置 Agent 调用成员。并行、成员通信和生命周期的可实现合同尚不充分。
- **CrewBee 适配方案：** 生成 CN 成员文件和由内置 Agent 承载的 Owner 合同，明确 preview/native 边界；普通用户优先原生 GUI，宿主 GUI 副本与 CrewBee 单向投影是两条路径，不能混称同步。
- **目标用户与增益：** 已有多项目审查 Team 的作者集中维护政策、成员与调用时机，校验输出一致性；单项目用户原生 GUI 已可能足够。
- **主要缺口：** 自定义 CrewBee Leader 不能直接取代内置调度入口；没有官方 Team 双向机制。现有导出实验不能满足完整 Team GUI 定制目标，海外字段合同仍不充分。
- **下一步：** 按 host-acceptance.md 验证 CN 的成员发现、内置 Owner、GUI 定制保存和升级保留；如需越过公开接口才能组队，降为后续阶段。
- **继续/退出判据：** GUI 与源资产边界清楚、无用户修改丢失，实际协作有价值；不得用分享链接导入证明存在机器可读 Team 往返。

负责人：`trae` session（ID 见 [线程索引](sessions.json)）。证据：[调研](https://github.com/CrewBeeLab/CrewBee/blob/harness/trae/docs/harnesses/trae/research.md) · [设计/UI](https://github.com/CrewBeeLab/CrewBee/blob/harness/trae/docs/harnesses/trae/design.md) · [协作](https://github.com/CrewBeeLab/CrewBee/blob/harness/trae/docs/harnesses/trae/collaboration.md) · [状态与验证](https://github.com/CrewBeeLab/CrewBee/blob/harness/trae/docs/harnesses/trae/status.md) · [打包发布](https://github.com/CrewBeeLab/CrewBee/blob/harness/trae/docs/harnesses/trae/release.md) · [公共集成请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/trae/docs/harnesses/trae/integration-requests.md)。

### 5.13 Antigravity

**范围与投入：** Google Antigravity App/CLI；滚动文档。App/CLI：有限验证；IDE/SDK/云端：后续阶段。

- **宿主原生能力：** 原生插件、自定义 Agent、并行子会话/消息、Teamwork/Swarm；App Customizations 可检查来源与加载；MCP Apps 是官方 UI 扩展候选。
- **CrewBee 适配方案：** 严格投影原生 Agent 插件，以四角色只读 Audit Team 做实验；复用原生并行和观察，不新增消息代理。App 原生管理优先，MCP Apps 编辑页仍需验证实际文件桥接。
- **目标用户与增益：** 已有 CrewBee 用户跨宿主复用专项审查标准、定制版本与损失诊断；原生 Teamwork 已涵盖编排/审核，不能仅为多 Agent 增加一层。
- **主要缺口：** 消息与 review 主要是提示约束，必须强制路由的 Team 拒绝。完整 Coding Team 不兼容；CLI/插件 validate 未执行，UI 的来源列表不等于编辑表单。
- **下一步：** 先官方插件校验与 App/CLI 角色发现；比较原生插件维护和 CrewBee 复用成本。UI 仅核对原生创作/扩展能否保存准确字段。
- **继续/退出判据：** 独立角色被准确使用、真实并行/审查/介入与定制升级成立；没有明显收益或依赖非公开接口则暂缓。

负责人：`antigravity` session（ID 见 [线程索引](sessions.json)）。证据：[调研](https://github.com/CrewBeeLab/CrewBee/blob/harness/antigravity/docs/harnesses/antigravity/research.md) · [设计/UI](https://github.com/CrewBeeLab/CrewBee/blob/harness/antigravity/docs/harnesses/antigravity/design.md) · [协作](https://github.com/CrewBeeLab/CrewBee/blob/harness/antigravity/docs/harnesses/antigravity/collaboration.md) · [状态与验证](https://github.com/CrewBeeLab/CrewBee/blob/harness/antigravity/docs/harnesses/antigravity/status.md) · [打包发布](https://github.com/CrewBeeLab/CrewBee/blob/harness/antigravity/docs/harnesses/antigravity/release.md) · [公共集成请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/antigravity/docs/harnesses/antigravity/integration-requests.md)。

## 6. 公共问题与依赖：先解决语义，再增加入口

下列是跨宿主重复出现的需求；C07/C08 已在 2026-11-29 由主 session 独立复现并实施局部兼容修复，其余仍为候选。公共需求统一评估，不让各宿主复制 loader/schema。

| ID | 问题/依赖 | 依据与影响 | 控制动作与放行条件 |
| --- | --- | --- | --- |
| C01 | 显式、宿主无关的 Team 来源与完整加载 | 多个适配只加载一个显式目录；现有默认来源仍偏 OpenCode | 先复用当前 loader；在真实复用场景成立后增加显式来源/严格加载选项，保留 OpenCode 默认兼容 |
| C02 | 约束强度与宿主继承语义 | Codex strict 被逐工具权限语义阻断；其他宿主区分原生、Hook、提示约束、不支持 | 先决定 required/advisory/inherit 是否为产品允许模式；不得为使导出成功而全局放宽 validator |
| C03 | 工具、模型与附件绑定 | Coding Team 带有 OpenCode 工具/skills/hooks/memory/instructions 等引用 | 统一描述意图与实际宿主绑定，缺失明确报错；仅在验证需要时抽公共接口 |
| C04 | 最终来源与版本证据 | 内容哈希已普遍实现，但不能解释每段合并结果的真实来源 | 来源应随公共合并结果产生；区分源版本、适配器版本、宿主版本、产物摘要；避免输出私人绝对路径 |
| C05 | 委派边与通信边不同 | defaultConsults/defaultHandoffs 不自动等于 SendMessage ACL；角色名也不是运行 session ID | 分别表达允许委派、消息路由、实例身份、强制程度；不先造通用消息总线 |
| C06 | UI 编辑源与无损保存 | 13 个目标都缺完整 CrewBee GUI 往返验收 | 定义单一编辑源、显式导入、字段保留与冲突流程；原生格式不可表达的 Team 字段不能洗掉 |
| C07 | 公共 Markdown 正文消费诊断 | 主 session 已复现正文丢弃/重复 key 覆盖；可选 strictBody 诊断已实现 | 公共 7 项回归通过；Copilot 接入及 9 项契约通过。默认兼容，调用者必须处理返回 issues，不声称自动无损转换 |
| C08 | 公共保留键一致性 | agent_runtime.$default 错误拒绝已独立复现并修复 | 公共回归和 tsc 通过；Gemini 显式角色覆盖定向回归通过，其他位置仍拒绝非法保留键 |
| C09 | 普通用户统一入口与成熟度 | 新适配主要是独占 CLI；HostCapabilityContract 的布尔值不足以表达验证等级 | 真实用户路径成立后再接入统一 export/inspect/doctor；能力声明保留客户端、版本及证据范围 |
| C10 | 发布隔离与兼容门 | 现有 OpenCode 发布链与多套候选工作流并存 | 先审查根发布包是否会误带实验适配、触发未验收入口；候选不等于正式支持，不因有脚本就发版 |
| C11 | 未知源字段的严格诊断与保留 | 自审发现 runtime/mission/persona 嵌套字段及 Team policy 未知键可能被映射丢弃；规范化快照非无损源备份 | 公共层定义独立的 strict-source/unknown-field 契约与稳定来源诊断；保持原始 YAML/Markdown，不让各宿主复制 parser。当前未解决，不靠登录或 GUI 解除 |

来源：[Codex 请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/codex/docs/harnesses/codex/integration-requests.md)、[Claude 请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/claude-code/docs/harnesses/claude-code/integration-requests.md)、[Copilot 请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/copilot-cli/docs/harnesses/copilot-cli/integration-requests.md)、[Gemini 请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/gemini-cli/docs/harnesses/gemini-cli/integration-requests.md)、[OpenCode 请求](https://github.com/CrewBeeLab/CrewBee/blob/harness/opencode/docs/harnesses/opencode/integration-requests.md)，其余链接见各卡片。

### 真实验证的共同最小场景

| 步骤 | 需要留存的证据 | 不能作为替代的证据 |
| --- | --- | --- |
| 复制/定制 Team | 来源、角色 ID、修改 diff、源版本/摘要；优先原生 UI | 仅有模板文件或设计截图 |
| 保存并准确加载 | 实际选中角色、定制内容、来源优先级、刷新/新会话行为 | 仅能生成配置或发现一个 Skill |
| 两成员并行 | 独立运行 ID、开始/结束或重叠时间证据 | 顺序脚本、多角色文本、Promise mock |
| 定向通信/交接 | 发件/收件实例、内容、时序、Owner/直连策略 | 角色名、提示词宣称或工具声明 |
| 独立审查/用户介入 | 独立 Reviewer 会话、真实证据、用户纠正/停止的结果 | Owner 自称已审查或任务卡显示完成 |
| 负向与恢复 | 越界/写入拒绝、取消确认、失败/恢复上下文边界 | 单元测试的模拟拒绝或旧 task ID |
| 再编辑/升级 | 用户定制与未知字段保留、冲突展示、回退结果 | 输出目录拒绝覆盖、仅 SHA-256 一致 |
| 对照价值 | 同一任务原生方案 vs CrewBee 的配置步骤、重复修改点、交接遗漏、恢复负担 | 宿主热度、Agent 数量、已有代码量 |

对照实验不预设 CrewBee 一定更优。普通单宿主用户与已有跨宿主 Team 用户应分别评估。

## 7. 待办控制表

### 本轮执行令：原生用户闭环优先（2026-11-28）

用户已确认按上述优先级推进。已向 sessions.json 中全部 13 个既有 session 成功发送本轮任务，未重复创建 session。下表是执行焦点与下发状态，不代表实验完成；各项上轮证据仍见第 4、5 节。

初次下发时的历史快照（非当前状态，最新见第 0 节）：13 个 session 的轮次均为 inProgress，已开始环境检查或隔离实验。早期反馈中，Antigravity 找到运行中的 App（此前仅 CLI 不在 PATH）；Claude Code、CodeBuddy Code、Cursor 仍有客户端获取/发现缺口。这些是执行中线索，尚不改变正式支持或价值结论，最终以本轮 status.md 的 G1–G6 证据为准。

A 为既有用户维护优先；B1/B2 为本轮最值得解除的运行与 UI 不确定性；C 只做有边界的机制/价值实验。B 类仍是有限验证，不等于正式支持或全面开发优先级上调。13 路可同时回报，但不会同时扩大实现。

| 负责人 | 验证顺序/投入 | 本轮具体任务 | 本轮状态 |
| --- | --- | --- | --- |
| OpenCode（opencode） | A 既有用户优先 | 复核已有修复并做真实原生加载/运行回归；验证原生 subagent 通知、跟进和用户介入。Team GUI 只沿官方实验 GUI SDK 做最小编辑保存实验，不建设独立 Studio。保持现有包名和用户安装更新路径。 | 已下发，待本轮证据回报 |
| Claude Code（claude-code） | B1 运行闭环优先 | 优先真实插件发现、角色精确选择、Hook 作用范围及两成员独立审查。核实当前原生 UI/对话修改源资产的最短路径；不要把旧 /agents 创建向导当作当前机制。 | 已下发，待本轮证据回报 |
| Codex（codex） | 历史 B1；现暂停本机接入与验收 | 历史发现/源资产校验证据保留；仅项目内开发，不执行旧运行闭环任务、构建、安装或登录 | 用户明确暂停；无需登录/配合验收 |
| Qwen Code（qwen-code） | B2 原生 UI 闭环优先 | 首选 Web Shell 的 Agent/Squad 表单；分别验证文件型 Agent、workspace roster、Squad 的保存、reload 与实际作用域。插件 Agent 只读时判断本地副本是否造成重复维护；区分 agentCollaboration 与 agentTeam，不把两套对象当成同一协议。 | 已下发，待本轮证据回报 |
| CodeBuddy Code（codebuddy-code） | B2 原生 UI 闭环优先 | 首选官方 Web UI 的 Agent 创建、插件管理和任务入口，核实保存作用域与插件 Leader 实际发现；只有原生编辑不足且有明确价值，才做官方 Mods 最小编辑/差异页实验。CLI Teams、Web Jobs、Agent Home 分开验证。 | 已下发，待本轮证据回报 |
| WorkBuddy（workbuddy） | B2 原生 UI 闭环优先 | 首先证明现有 CrewBee Team 能通过官方专家/专家团入口精确导入或创建、保存、选用、修改和更新；对话生成近似专家不算精准加载。如果没有合理导入/更新机制，明确暂缓，不扩大 ZIP/代码开发。 | 已下发，待本轮证据回报 |
| DeepSeek Harness（deepseek-harness） | C 有限验证 | 只解除一个关键不确定性：真实插件/preset 加载及官方 Creator/配置页保存的衔接。开发者预览 API 变动和原生已有团队功能纳入成本比较；没有明显资产复用价值则暂缓。 | 已下发，待本轮证据回报 |
| Kimi Code（kimi-code） | C 有限验证 | 优先验证插件角色发现、同名遮蔽与两次定制正确加载；Desktop UI 不外推 CLI 结果。若为少量 Agent 增加重复安装/维护成本，暂缓扩大。 | 已下发，待本轮证据回报 |
| Cursor（cursor） | C 有限验证 | 验证原生 Customize/插件发现到准确角色执行的最短路径，检查本地定制升级是否保留；Projects/cloud 不扩大。严格边界不能兑现时说明或拒绝，不能称已支持。 | 已下发，待本轮证据回报 |
| GitHub Copilot（copilot-cli） | C 有限验证 | 只选一个最可验证入口完成最小闭环；CLI 与 VS Code 分别记录，优先确认 Customizations 编辑后的实际字段与角色生效。云端暂缓；文本配置入口不能称完整 Team GUI。 | 已下发，待本轮证据回报 |
| Gemini CLI（gemini-cli） | C 有限验证，复杂通信暂缓 | 验证一个 Owner 中转的研究/独立审查 Team 及 /agents config override 与源资产修改的关系。没有成员邮箱/再委派机制就不要扩建复杂通信；无合理自然路径则暂缓。 | 已下发，待本轮证据回报 |
| TRAE（trae） | C 有限验证，完整 Team 谨慎 | 只验证中国版公开入口：单 Agent GUI、成员文件、内置 Owner 能否形成准确且可维护的 Team。不能通过公开接口实现 Leader/通信/更新闭环，完整 Team 适配暂缓；不逆向私有存储。 | 已下发，待本轮证据回报 |
| Antigravity（antigravity） | C 有限验证，先证明增益 | 原生 Teamwork/Swarm 已具备编排，先比较专业审查资产复用的增益，再做官方插件加载与最小定制更新实验。若只是重复原生能力，暂缓；不新建通信代理或独立 UI。 | 已下发，待本轮证据回报 |

统一验收与证据：

| 关卡 | 必须观察的结果 | 不足以通过的证据 |
| --- | --- | --- |
| G1 原生接入 | 固定版本真实宿主通过官方入口发现并加载插件/Team/角色，来源明确 | 只生成文件、离线格式校验、安装包存在 |
| G2 人类定制 | 沿真实 UI 复制、编辑和保存；记录字段、作用域、源资产与宿主副本。无表单时记录官方扩展或对话辅助路径及实际限制 | 插件列表、任务观察界面、近似对话生成被称作完整 Team 编辑器 |
| G3 准确执行 | 独特定制值能追溯到实际角色和版本，执行行为符合配置；验证两个独立成员、交接、独立审查的实际支持范围 | 技能发现、提示中自称某角色、模拟并行 |
| G4 修改生效 | 一项角色内容和一项 Team 规则修改后重新加载，新值实际生效 | 文件发生变化但宿主仍加载旧缓存或另一份同名配置 |
| G5 升级保留 | 隔离 v1 定制→v2 默认值升级→冲突处理/重载→回滚；用户改动、未知字段与原文保留；冲突明确展示且不静默覆盖 | 只测试空目录安装或拒绝覆盖，未测试升级与冲突 |
| G6 实际增益 | 同任务比较原生直接使用与 CrewBee 的步骤、重复修改点、维护负担和产出；分别判断原生用户与已有 Team 用户 | 热度、Agent 数量、已有代码量或“可接入”本身 |

各 session 在自己的 status.md 增加“原生用户闭环验证轮次 2026-11-28”，逐项标记 **通过/失败/受限/未验证**，给出具体版本、入口/命令、证据路径和原因。G2 的受限路径不能被写成“原生 GUI 完整 Team 配置已通过”，CLI 结果也不外推 Desktop/IDE。

决策规则：

- **继续适配**：原生结合机制可成立且对目标用户有实际增益，推进该范围的最小适配；未通过关卡仍保留，不据局部成功承诺全功能支持。
- **暂缓**：缺少合理公开结合机制、必须依赖私有存储或反复绕接口，或对照实验没有维护/任务收益。记录失败原因、适用范围和具体重启条件，保留已有成果。
- **待验证**：因客户端、网络、登录、模型或公共依赖无法完成真实实验。记录所需动作与已完成部分，不把环境阻塞解释成平台不支持或 CrewBee 无价值。
- 不预设每个宿主都必须做完完整闭环：发现根本机制不成立即可停止扩展；没有新增证据不反复下载或重跑测试。
- 本轮使用临时工作区/配置根，不改真实用户配置；没有授权不提交、推送、发布、外部业务写入、购买或处理密钥。保持现有安装更新路径，不进行未经验证的包身份迁移。

主 session 负责收集本轮结果、维护本页状态并处理必要的公共依赖；宿主 session 不编辑本页或 sessions.json，避免并行覆盖。旧待办 F01–F09 继续保留，但执行顺序以本轮关卡和分组为准；打包/CD 扩展不抢在真实用户路径验证之前。


这一表是跟进顺序，不是授权自动发布或承诺完成日期。

| ID | 负责人 | 下一步 | 当前状态/依赖 | 完成判据 |
| --- | --- | --- | --- | --- |
| F01 | 主 session + 各宿主 | 持续将新 UI 证据同步到状态/方案和本页 | 本轮最新 Qwen/OpenCode 修正已纳入；后续变更按差异记录维护 | 能力、当前实现和优先级表述一致；每项有来源 |
| F02 | OpenCode | 保留 2.4.1 加载及 G5 证据，补齐固定版本无模型加载矩阵 | Ubuntu CI 1.18.29/2.2.0/2.4.2 已通过；文件 URL 缺陷已修复。跨平台、模型和 GUI 另行验收 | 对新增版本/候选单独记录实际加载；不重复既有通过实验 |
| F03 | Codex | 仅保留项目内方案/源码维护 | **暂停本机接入与验收**；不构建、安装、登录预检或恢复旧实验 | 无需用户动作；恢复须新的明确安排，历史证据不冒充完整运行通过 |
| F04 | Qwen Code、CodeBuddy Code、DSH、OpenCode | 各自核实原生表单或官方 UI 扩展的最小保存路径 | UI 候选优先核验，不等于全面开发优先级提升 | 一个定制字段能保存、追踪、刷新且不破坏源资产 |
| F05 | WorkBuddy、TRAE | 判断原生创建/修改与已有 Team 资产能否合理衔接 | 有原生创作入口，导入/完整回写存在缺口 | 不依赖私有数据库，不产生未声明副本/漂移 |
| F06 | 各有限验证 session | 先宿主无凭据加载，再选择一个真实任务对照 | 记录环境、版本、账号/模型调用范围后安排 | 共同场景证据齐全，能得出增益或暂缓结论 |
| F07 | 主 session + 相关宿主 | C07/C08 公共修复及按需接入 | **本轮完成**：公共原 7 项沿用，新增配置库透传 2/2 与 tsc 通过；Codex 10 项、Claude 6 项定向回归通过。Copilot/Gemini/DSH 前轮结果沿用 | 严格正文诊断可从单目录或配置库入口选择启用；非法内容不可静默导出，默认兼容保持。不为暂缓目标无差别扩建 |
| F08 | 主 session + 发布负责人 | 审查候选产物/工作流与根发布链边界 | 全部新候选未实际发布；多数真实验收未通过 | 没有把实验适配、旧文档或未测范围当成正式支持 |
| F09 | 主 session | 按价值与体验证据收敛下一批实际开发目标 | 不再默认 13 路同时扩大实现 | 每个保留目标明确用户、价值、自然入口、成本与退出条件 |

### 最新同步与剩余验证记录

- **Qwen Web Shell/Squad（已同步）：**最新 research/design/status 已补充固定源码、字段、保存与刷新。Web Shell GUI 路径列为有限验证候选；workspace roster、Squad 与文件型 Agent 不是同一对象，agentCollaboration 与 agentTeam 开关不同。保存文件也可能 reload 失败，Companion 还隐藏部分入口；这些均须真实客户端验收，当前没有 CrewBee GUI 回写。
- **OpenCode Desktop GUI（已同步）：**最新 design/status 均已将官方实验性 GUI 最小编辑扩展改为有限验证，既有链路修复仍优先推进，独立 Studio/成员直连仍后置。此变化是原生结合机制的新证据，不代表 GUI 已实现或已验收。
- **UI 更新与旧归档：**多个负责人本轮只改调研/设计文档，未重打包。旧包内说明可能仍要求手改文件，不能用旧归档展示新的用户路径。
- **线程结束与任务完成：**session 回复完成，通常只表示本轮有限实验/文档修正结束；不得自动推进到“正式支持”或“可发布”。

## 8. 更新规则与交付门

维护方式：

1. 各宿主把事实、测试命令/结果、版本、原生产物和 UI 证据写回自己的 status/research/design；不让主控制页成为唯一证据。
2. 主 session 读取变化，更新本页的优先级、下一项实验、阻塞和账本；记录日期与改变决策的证据。线程列表从 sessions.json 取，不重复建同目标 session。
3. 分项新增证据与本页不一致时，标“待同步”，核查后修正；旧研究版本、旧哈希和失败记录保留在分项文档，不覆盖历史来制造全通过。
4. 降级时写具体理由及重启条件；已有原型保留。上调时需提供相对于原生方式的价值及自然用户路径证据。
5. 没有新证据，不重复跑全套测试或反复下载宿主；本页更新不触发远端 CI、安装、发布或后台监控。

正式支持前至少需要：范围/版本明确、核心 Team 定制正确应用、真实原生协作与必要边界通过、用户路径可完成、更新不丢定制、产物和文档一致。若只能支持资产导出或提示约束，应以该范围交付，不能使用“全功能 Harness 适配”标签。

发布另行检查：干净可审阅候选、匹配证据、实际托管验证、审批与分发渠道、版本/回滚策略及用户授权。本次 Git 提交/推送见第 0 节；未上传市场或实际发布。

## 9. 本次整理记录

- 2026-11-28：建立本控制面，汇总 13 个宿主的能力、价值、方案、UI、验证、分发和下一步。
- 2026-11-28：按用户确认启动原生用户闭环验证轮次，13 个既有 session 均已成功下发任务；增加 A/B1/B2/C 验证焦点、G1–G6 关卡与继续/暂缓/待验证判据。本次下发不代表实验已完成。
- 初次整理仅编辑控制文档与总索引；2026-11-29 追加执行收敛与公共 C07/C08 修复。保留所有宿主并行修改，未提交、推送或发布。
- 首次文档完整性检查覆盖 13 个目标、13 张跟进卡及 150 处相对文件链接；2026-11-29 的新结果、公共测试和用户阻塞已在第 0 节单列，历史离线结果不冒充真实协作/GUI 验收。
- 2026-11-29：同步 Codex 暂停本机接入与验收，移除旧登录待办，整理 13 个宿主试用条件/阻塞/用户最小步骤；按用户授权完成公共分支及各 session 独立分支 Git 交付，控制入口单独进入 main。
- 2026-11-29：各 session 创建 13 个适配草稿 PR，公共依赖另建 #12；核对 Draft/OPEN、base/head、提交 SHA 和依赖说明，将 PR 链接同步到控制文档及线程索引。未合并、未发布，Codex 暂停边界保持。
