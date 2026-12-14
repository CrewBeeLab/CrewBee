# Antigravity 状态与交接

更新日期：2026-12-02。**结论：可构建的 Antigravity CLI 预览候选。** 支持边界是 native 插件归档、严格校验和隔离用户目录发现。App/工作区入口、实际并行和复用收益继续以 issue 跟进。IDE、SDK、云端继续暂缓。

## 2026-12-02 交付验证

- 已合入本轮开始时最新的 `origin/main`（`eb62253313dd7bfb05952afb20d85813f531954f`），包含原 #12。组合后使用共享 strictBody 的示例无需额外修正。
- Windows x64 / Node 24.13.1 专属类型检查通过，17 项 Antigravity 测试通过。示例归档包含 10 个白名单文件及 SHA-256 摘要。CLI 1.5.20 对该新归档严格校验退出 0，唯一发现为默认图标提示。
- 在全新的隔离用户目录，`agy plugin list --json` 列出已启用的 `crewbee-audit-team@0.1.0`、四个角色及正确来源路径。主 Agent 列表显示 `audit-leader`。早轮项目 `.agents/plugins/` 副本未出现在两个 CLI shell 列表。这里仅声明实测用户目录路径。
- [交付指南](../../../integrations/antigravity/README.md) 说明构建或解包、官方 CLI 安装 / 选 Team、定制源保护、手动升级与卸载，并链接反馈入口。新增专属 PR CI 运行类型检查及归档回归。 [本轮原生证据](evidence/native-preview-2026-12-02.json)
- 本轮通过隔离目录放置插件文件来验证发现。原生安装和卸载命令、App UI、模型会话、权限与并行行为仍待验证。 [英文 issue 草案](follow-up-issues.md)

下文保留各历史轮次的原始边界和状态。

## PR #20 代码自审（2026-11-29）

基于 `cd7a5e86ac61e6edb55c8c00bd8357ab56483769` 的实际增量，自审不构成外部批准。评级仍为**有限验证 / 待验证**，无 GUI、登录、安装、模型或原生 CLI 验收；不合并、不发布，依赖公共 PR #12 / `harness/shared`。

| 审查项 | 结果与修复 |
| --- | --- |
| 原生接入 | 重新按官方 [plugin schema](https://antigravity.google/schemas/v1/plugin.json)、[Build plugins](https://antigravity.google/docs/build-plugins/) 与 [Discovery](https://antigravity.google/docs/customization-discovery/) 核对原生文件布局、声明字段、选择和来源检查入口。未发现本切片需修改的原生字段；文档核对不证明实际发现、热更新或权限执行。模型继承和项目 customization 继承仍明确披露 |
| 准确加载 | 修复未启用 `strictBody` 导致段外正文被忽略；4 个示例原有正文补为 `## Reporting requirements`，不改其内容。缺失声明成员的 warning 现在阻断导出。保留原有 consult/handoff 描述，再附加原生目标与路由；不再用目标列表覆盖交接内容 |
| 定制保留 | 源资产不写回；输出继续使用唯一目录和独占写入。新增对输出路径祖先 junction/symlink 的拒绝，闭环实验也复用同一目录入口。原文和升级冲突实验仍不是产品升级器；并发恶意替换文件不在当前目录检查的保证范围 |
| 打包边界 | 内部校验增加独立文件白名单、Team/版本/Leader 一致性和 bundle 根链接拒绝；即使额外文件自行加入 checksums 也不能通过。tar 只接收明确文件列表，先写 `.partial`，成功计算摘要后才改为 `.tgz`；失败遗留目录/partial 仅供诊断，不能作为可交付包 |

本轮最小验证：`node --test tests/harnesses/antigravity/self-review.test.mjs` **6 passed**；宿主专属 TypeScript `--noEmit` 检查通过；闭环脚本仅语法检查；`git diff --check` 通过。新增回归包含 1 次成功候选打包及 tar 不可用失败路径，归档实际列表与白名单一致，额外 rehashed 文件被拒绝，输出 junction 目标未被改写。没有重跑既有 11 项测试、完整闭环 G1–G6、根构建或宿主验证。旧结果与旧包摘要仍仅属于下方历史轮次。

**公共依赖缺口：**当前分支固定基线中的公共 parser 即使启用 strictBody，仍会过滤与 frontmatter/保留字段重名的正文段；主线程已接手 opt-in 冲突诊断，本分支通过 `loaded.issues` 统一阻断，未复制/合并公共补丁。另发现 runtime_config 的未知嵌套字段可在公共映射时被丢弃，适配器无法在映射后拒绝；已单独交主线程处理。公共问题未解决前不能声称任意定制字段均精确加载或任意 Team 均可安全导出；实际宿主与价值验证缺口保持不变。

## 当前执行限制：不干扰桌面（2026-11-29）

用户正在使用电脑。立即停止主动桌面/浏览器 UI 操作，也不通过 computer use 盘点窗口或巡查截图；不抢焦点、不点击输入、不切换或打开可见窗口，不关闭现有窗口。后台帮助进程如确需启动，必须隐藏窗口。

UI 配置 Team 仍是产品目标，但当前证据采集优先官方文档、公开源码/API、schema、官方示例及已有公开截图/视频。允许继续不干扰桌面的文本研究、静默 CLI 和隔离测试；不读取私有状态或凭据来绕过 UI。无新增变更或验证问题时不重复运行既有实验。

保留 2026-11-28 的 G1–G6 评级：G1/G5/G6 受限，G2/G3/G4 未验证。涉及 App 实机的剩余部分统一标记为**待安排 GUI 验证**，具体步骤和预期证据见 [design.md](design.md)。“不使用 computer use”是当前执行约束，不是平台不支持的证据；不会据此否定价值或暂停所有非 UI 工作。

恢复 GUI 操作必须等待用户明确安排操作时间并授权；此前只读实验授权不覆盖当前禁止主动操作 UI 的时段。本轮仅更新本宿主 status/design 并校验本地链接，未进行窗口盘点、截图或输入，也未重跑模型或代码测试。

## 原生用户闭环验证轮次 2026-11-28

**本轮结论：待验证，停止扩展功能。** 本机确有 Antigravity App 2.36.0；前轮“PATH 无 CLI”不能解读为“无真实宿主”。本轮已实际发现原生窗口并读取控件，但尚未让宿主发现实验插件，也未运行模型。环境阻塞不说明平台没有能力或 CrewBee 没有价值；离线维护对照也尚未证明足够增益。

### 环境和真实入口

- 安装目录内 Antigravity.exe 的 PE 元数据：ProductName=Antigravity、ProductVersion=2.36.0.0、FileVersion=2.36.0。安装目录 `version` 文件的 44.9.1 是另一版本标记，未用作 App 产品版本。
- `Get-Command agy,antigravity` 均无结果；原生校验入口再次返回 `agy is not on PATH`。未调用私有 language_server 或逆向 App API。
- computer-use `sky.list_apps` 找到已运行 App，`get_window_state` 读到原生 Customizations、Create New Project、Settings、Overview/Subagents 控件。未使用用户旧会话内容作实验材料，也未保存旧项目/聊天内容到仓库。
- 两次菜单输入分别返回 `call get_window_state before using this window` 和 `coordinate input geometry is unavailable`；随后指定窗口截图显示其他应用，与 Antigravity 的 accessibility 状态不一致。**确定事实是工具状态/截图不一致；其他 session 竞争桌面只是可能原因。** 停止输入，避免误操作；未创建项目、切换配置或发送模型请求。

### G1–G6

| 项目 | 状态 | 本轮实际证据与缺口 |
| --- | --- | --- |
| G1 官方接入和真实宿主发现 | **受限** | App 2.36.0 和真实入口已观察；插件目录按官方项目 `.agents/plugins/` 方式准备。CLI 不可用、GUI 输入状态异常，**实验插件尚未被真实宿主发现**，不能判通过 |
| G2 原生 UI 复制/定制 | **未验证** | 未能安全进入独占项目；已准备完整源副本与原生对照，未把脚本复制文件算 UI 定制 |
| G3 独特值加载及两个成员/交接/独立审查 | **未验证** | v1 标记实际进入 4 个原生角色文件；只读任务具备 scout/analyst 两个独立检查及 Reviewer。零模型调用、没有实际会话 ID/消息/执行重叠，产物不能代替加载与行为证据 |
| G4 角色内容及 Team 规则重载 | **未验证** | 改动两项源内容后重新投影，v2 标记进入新文件；未让宿主重载或核对执行行为 |
| G5 定制→默认升级→冲突→重载→回滚 | **受限** | 独立目录生成 base/v1/edited/upstream/resolved/rollback；识别两处真实内容冲突，显式选择保留用户值后生成新版本；原文注释/未知字段保留，回滚投影逐文件 SHA-256 与 v1 一致。**冲突处理是实验脚本中的显式选择，非已实现的升级器；无原生重载，未完成整体验收** |
| G6 同任务原生对照 | **受限** | 实际创建原生共享 Rules+4 Agent 对照和相同输入任务。双方修改一个角色和一条共享规则均涉及 2 个编辑文件，CrewBee 另需投影步骤。未实测操作耗时、模型效果或使用者维护负担，不能宣布收益成立 |

### 实验产物与命令

新增有边界的实验脚本，不是产品安装/更新功能：

```powershell
node --check scripts/harnesses/antigravity/closure-experiment.mjs
node scripts/harnesses/antigravity/closure-experiment.mjs
```

两者退出 0。最终证据副本：[evidence/closure-2026-11-28.json](evidence/closure-2026-11-28.json)。原始资产与投影在 `integrations/antigravity/.artifacts/closure-2026-11-28-WBkBsZ/`，包括：

- `sources/`：不可变源快照，未覆盖原示例资产。
- `crewbee-workspaces/{v1,edited,resolved,rollback}/`：每个都是隔离项目根，含 `.agents/plugins/crewbee-audit-team/`、相同 TASK.md 与只读 inputs。
- `native-workspaces/{v1,edited}/`：原生对照，无 CrewBee loader；共享 `rules/AGENTS.md`，避免人为制造“原生必须四次改规则”的错误基线。
- `report.json`：源/投影逐文件摘要、独特标记、冲突项、回滚一致性和 G1–G6；GUI 观察注明为本轮人工工具观察，脚本重跑不会重新验证 GUI。

标记为 `CB-AGY-ROLE-V1-20261128` / `CB-AGY-RULE-V1-20261128`，再编辑使用对应 V2。示例输入故意包含 retryCount=8（约定 0–3）、schemaVersion=1（约定 2），供两个独立成员检查；这些是验收预期，不是模型已经给出的结果。测试未知字段 `x_experiment_unknown` 及其原文注释在源副本保留；当前公共 loader 也将该特定字段保留于规范化 manifest，这不代表任意原文均可无损往返。

### 原生对照结论和下一步

当前未证明 Antigravity 单宿主需要 CrewBee 来减少编辑次数：原生共享规则同样避免重复维护。CrewBee 已验证的是统一源定义的转换、拒绝不支持约束和可追溯快照；跨宿主复用收益仍是假设。因此不新建 UI/通信代理、不扩大发布工程。

待安排 GUI 验证：用户明确安排操作时间并授权后，在已有 App 中将 `crewbee-workspaces/v1` 与 `native-workspaces/v1` 作为独立测试项目打开，先核对原生发现和来源，再执行相同只读任务。2026-11-29 的不干扰桌面约束优先于本轮早先的 UI 操作计划。后续仅在宿主确实要求登录时由用户完成登录；本轮没有证明登录缺失，也不索取或读取凭据。可继续研究或使用已安装官方 CLI 的静默隔离入口，不自行购买/开通服务，也不因当前无法操作 GUI 而改判平台不支持。

本轮不改公共层，不覆盖真实配置，不安装全局插件、不删除、不提交推送。下列旧轮次记录保留作为历史，涉及“未操作 GUI”的表述仅指其对应轮次。

## 优先级判断

1. 用户/任务：已有 CrewBee Team 的跨宿主复用者，需统一维护领域审查标准。纯 Antigravity 用户已有原生插件、Agent 和 Teamwork，不缺多 Agent 入口。
2. 新增可验证价值：公共 Team loader/normalizer/render 的真实复用、定制内容投影、完整性摘要和无法兑现的约束拒绝；这些有本地测试，尚不能证明用户收益或模型遵循。
3. 路径成本：原生安装、选择、子会话观察与介入都能利用现有入口；额外导出、版本切换和冲突检查仍有成本，完整内置 Coding Team 暂不能直接运行。
4. 机制与限制：官方文件插件/原生子会话接口成立；本机 PATH 无宿主 CLI，未验证登录、加载、并发、权限和升级。消息路由/审核要求仍是提示约束。
5. 下一步：仅进行 research.md 定义的最小真机及维护成本对照实验；通过后再决定 CI/CD 和公共 CLI 集成。若没有明显复用收益或需非公开接口，则降为后续阶段。

完整官方来源、版本与判断：[research.md](research.md)。

## 原生 UI 优先修订（2026-11-28）

- 本轮只修改 research.md、design.md、status.md；保持有限验证，不扩展源码、UI、打包或 CI/CD。
- 已查证 App Marketplace/Installed、项目 Customizations 来源检查、聊天 Agent selector 和子会话观察/消息/停止路径。此前“从插件 Agents 页面选入口”表述已修正：组件展示与聊天选择器分别说明。
- 重新核对当前 CLI `/agents` 文档：TUI 选择/监控，不是创建表单向导。单 Agent 持久化 authoring 已查证文件格式；结构化 GUI 表单和完整 Team 编辑器未核实，未虚构入口。
- App v2.34.0+ 的 MCP Apps 是官方 UI 扩展候选，可做局部编辑器；这不是现成 Team UI，且不适用于 CLI/IDE 的 iframe 渲染。本轮不实现。
- 普通用户路径改为原生管理 UI 优先、缺失编辑界面时对话辅助语义定制并审阅；手工文件编辑仅为高级后备。当前原型没有普通用户的完整定制保存闭环。
- 明确原始 Team 是唯一编辑源，现有机制单向导出。未知字段原文、用户定制与宿主分叉保留；没有自动回写、导入、安装副本冲突检查或多文件原子保存，不宣称双向同步。
- 新验收要求：模板复制 → 可用 UI/对话辅助定制（准确标注差距）→ 保存 → 新会话精确应用 → 再编辑/升级保留定制。全部仍待真机；此前 11 项测试不能证明这些 UI 行为。

验证范围：复核当前官方 discovery、plugins、marketplace、subagents、/agents、/agy-customizations、side-panel、MCP Apps、Settings 和 changelog；检查文档相对链接及旧表述一致性。纯文档修订未重跑代码测试，未操作宿主 GUI/账户，未修改用户资产或配置。

## 已完成范围

- `src/adapters/antigravity/index.ts`：严格完整源目录加载、公共规范化/校验/渲染、原生插件和 Agent 投影；明确工具和权限映射，拒绝不支持字段。
- `integrations/antigravity/example-teams/audit-team/`：可复制编辑的 4 角色只读资产，Leader、scout、analyst、Reviewer。
- `scripts/harnesses/antigravity/`：隔离构建、本地打包、产物完整性校验、可选/必需原生校验入口。
- `tests/harnesses/antigravity/adapter.test.mjs`：11 项离线测试。
- 本目录 research/design/collaboration/release/integration-requests：价值判断、原生操作路径、协作边界、发布暂停理由与后续集成候选。

没有增加新运行时、Skills 包、MCP Server、会话消息代理、安装器或市场上传功能。没有修改公共核心、根 package/lockfile/tsconfig、bin 或现有工作流。

## 实际验证

环境：Windows，Node v24.13.1；检验输出只写入本宿主 `.artifacts/`，没有清理共享 dist。

| 命令/检查 | 实际结果 |
| --- | --- |
| `node node_modules/typescript/bin/tsc -p integrations/antigravity/tsconfig.json` | 退出 0 |
| `node --test tests/harnesses/antigravity/adapter.test.mjs` | 11 passed、0 failed、0 skipped |
| `node scripts/harnesses/antigravity/package.mjs integrations/antigravity/example-teams/audit-team` | 原生目录、tgz、归档摘要生成成功 |
| `node scripts/harnesses/antigravity/verify-package.mjs <最终插件目录>` | 10 个文件、4 个 Agent；摘要/库存校验通过 |
| `node scripts/harnesses/antigravity/host-check.mjs <最终插件目录>` | skipped：agy is not on PATH；nativeValidated=false |
| 打包解压往返、重复构建不覆盖、修改文件/增加文件检测 | 测试通过 |

首轮测试有 1 项失败：测试错误地把目录排序第一项当作 Leader；已按 canonical ID 定位角色并重跑全部 11 项通过。这不是宿主运行故障。

最终保留产物（相对仓库根）：

```text
integrations/antigravity/.artifacts/package-HYtQCr/crewbee-audit-team/
integrations/antigravity/.artifacts/package-HYtQCr/crewbee-audit-team.tgz
SHA-256: 34be477af5b514114589497594bde3174f96f1d5e2bc14ebcd67181729bef86a
```

这些路径为本地忽略的实验输出；他人需运行脚本重新生成。旧包与故障测试样本仍保留，未删除。

## 尚未验证 / 不可宣称

- `agy plugin validate --strict` 未执行；本地 verify-package 是内部完整性检查，不是官方 schema 验证。
- 未安装到真实宿主；未执行模型、真实并行、定向通信、Reviewer 限权、人工取消/恢复或升级回滚。
- 未验证 App/IDE 的主角色选择、插件名称空间、配置继承、自动更新和账号/区域差异。
- 没有官方市场上架材料，未配置任何远端审批或 CI，未提交、推送、发布、处理密钥。
- 不将原型的提示约束当作角色 ACL；需要强制路由的 Team 明确拒绝。

公共集成请求目前不阻塞有限验证，也不要求立即落地；真机及价值实验通过后才考虑公共导出子命令、strict 完整加载入口和能力损失报告。详细候选见 [integration-requests.md](integration-requests.md)。
