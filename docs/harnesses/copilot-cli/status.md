# GitHub Copilot 适配状态

日期：2026-11-28。目录 slug 沿用 copilot-cli；研究范围包括 CLI、VS Code、GitHub 云端，不能互相替代验收。

## 优先级判断（遵循本轮最新范围修正）

| 客户端 | 用户场景与原生基线 | CrewBee 的增量价值及判据 | 路径与成本 | 决策 |
| --- | --- | --- | --- | --- |
| CLI 1.0.117 | 重复的代码库调查/实现/独立审查；原生已经有自定义 Agent、fleet、任务观察与 Agent 消息 | 同一 Team 来源可验证、角色关系不丢失、错误资产不生成、工具边界明确；需验证原生确实发现投影且 guard 未被绕过/误伤 | 独立 Team 目录 -> 一次打包 -> plugin-dir 临时加载或 plugin install；额外 Node hook 和启动器有成本 | **有限验证**：先验证无凭据加载、投影及 guard 契约，真实运行验证后再决定优先推进 |
| VS Code Copilot harness | IDE 中选专用审查/实现 Agent，原生支持子 Agent 和自定义配置 | 与 CLI 共用 Team 定义、审查与交接内容，减少跨端配置漂移；不能仅以文件可生成证明收益 | 原生 .github/agents 和 Agent Customizations；无需新增扩展 UI；配置转换可能丢字段 | **有限验证**：只保留客户端分离的文件投影测试与用户路径，尚不宣称运行支持 |
| GitHub 云端 | 在仓库/Issue 选择 Agent 并产生可审核 PR，原生已管理沙箱、会话与交付 | 静态 Team 规则可复用，但本轮未证明多成员原生调度、定向消息和用户介入能遵循 Team | 需将文件提交到目标仓库并发起远端任务；权限、消费、PR 副作用明显 | **后续阶段**：保留已写投影候选，不再扩展运行、打包或发布；真实场景证明多角色收益且获得运行授权时重启 |

官方结合机制与版本依据见 research.md。无真实模型调用、账户或远端写入授权，不能把协议测试计为共同验收通过。

## 当前实现范围

已写：调用现有 loader / canonical ID / validator / normalizer / renderer 的目标分离投影；严格工具映射；CLI 原生插件布局、运行预览与 opt-in hook；隔离构建和本地预览打包脚本。现有 Coding Team 的 OpenCode 工具、skills、memory 等未偷偷丢弃：不兼容字段报错，需明确宿主绑定。

这里的 guard 是附加约束，不是安全沙箱：依赖 hook 启用、CLI 输入合同、入口 Agent 保持不变；官方明确 hook 超时会 fail-open。成员直连需要原生 runtime ID，目前没有可靠的 Team 身份认证。必须显式接受 advisory boundaries；没有这个确认的资产不投影。

为遵循最新有限验证范围，本轮不新增 CI/CD 工作流、不提交、不推送、不发布，也不覆盖用户 Copilot/IDE 配置。后续验证结果追加在本文。

## 已执行验证

环境：Windows，Node v24.13.1，npm 11.8.0。所有输出位于本宿主隔离目录，没有运行根 build/test/clean/pack。

| 命令/实验 | 结果 | 证据层级 |
| --- | --- | --- |
| `node node_modules/typescript/bin/tsc -p scripts/harnesses/copilot-cli/tsconfig.json` | 通过，只检查适配器及其公共依赖，不输出共享 dist | 本地类型检查 |
| `node --test tests/harnesses/copilot-cli/adapter.test.mjs` | 9 项通过：公共加载与正文、客户端分离、能力拒绝、模型映射、peer 授权、损坏/无标题资产、guard、归档回读/启动预览 | 本地契约及模拟 hook；不是模型行为测试 |
| `node scripts/harnesses/copilot-cli/package.mjs` | CLI 预览归档生成成功 | 本地打包 |
| `node --check`（本宿主全部 .mjs 脚本与测试） | 通过 | JavaScript 语法检查 |
| `npm view @github/copilot@1.0.117 version engines bin optionalDependencies --json` | npm 元数据可读取，版本存在 | 包元数据；不是宿主运行 |
| `npm install --prefix .artifacts/harnesses/copilot-cli/host --ignore-scripts --no-audit --no-fund --package-lock=false @github/copilot@1.0.117` | 下载约十分钟未完成，主动停止该安装进程，保留部分文件；不得使用半成品 exe | 宿主准备未完成；**无真实 CLI 加载通过证据** |

归档：`.artifacts/harnesses/copilot-cli/release-tjwRIU/crewbee-cli-0.1.0-preview.1.tgz`。

SHA-256：`49eb3e2dd524d0890324451b2c1fa1c036cc723d2372650581117df02ebca49e`。

Team 投影摘要：`fbf12372d48d45bedefe966c809df81d4976f3f4f2fdbea2173905b552272656`。

测试同时验证 tgz 解包后的逐文件哈希一致；包内并没有自动安装、登录或调用模型。构建产物中旧的失败尝试保留，不能把旧包当最终包。

## 未完成与下一步判据

- CLI 无凭据插件发现、实际 hook 装载与参数占位符、Agent ID/agentType、工具清单：未验证。继续实验时先完成 1.0.117 安装，在全新的 COPILOT_HOME/COPILOT_CACHE_HOME 下只做管理命令检查，不读写个人账户配置。
- 真正两个子 Agent 并行、成员消息、独立审查、用户介入、失败/取消/恢复：全部待授权真机验收。没有账户信息或模型调用；没有伪造成功。
- VS Code 已观察到原生 GUI 入口，角色发现/加载/执行仍未验证，见下方原生用户闭环轮次；云端既无任务也无远端文件写入。
- 现有 Coding Team 不兼容的 tools/skills/model 等会解释性失败。后续需要主 session 统一 capability binding，不能本地删除字段让它“能跑”。
- 只有原生加载和关键协作验收通过，并能证明同一 Team 跨任务维护比原生散列 Agent 更有价值，才升级为“优先推进”并补 CI/CD。否则保留有限验证结论。

## 原生 UI 补充交付（2026-11-28）

已聚焦修订 research.md / design.md / 本状态，未改代码、包、测试或工作流。修正了“用户默认手改 Team 文件”和“原生 Agent 编辑等于修改 CrewBee 资产”的表述。

- **VS Code：有限验证，优先作为人类管理入口继续评估。** 已核查原生 Agent Customizations、插件安装和子任务观察；创建单 Agent 仍含配置文本编辑，未查到完整 Team/Leader/协作/审核表单。普通用户优先用原生 GUI 与对话辅助，格式编辑降为高级/后备方式。
- **CLI：有限验证。** 官方单 Agent 入口是 /agent → N 的终端向导，包含对话生成；没有将其归类为 GUI。它不能编辑完整 CrewBee Team。
- **云端：后续阶段。** Web GUI 创建入口打开仓库模板，保存生效需要提交和默认分支流程；没有证据支撑完整 Team 编辑/往返，维持后置。
- 明确唯一源和单向投影；原生 UI 改 profile 时必须作为独立用户分叉，不能假装回写。原文件/未知字段保留；提出基线差异、版本冲突停止替换及升级验收要求，**这些自动同步/冲突检测能力尚未实现**。
- 正式扩展 API 可作为未来 VS Code 内最小 Team 编辑视图的候选；本轮未启动扩展或独立 Studio 开发。

实际执行：官方网页核查；`code --version` 返回 1.147.0 x64；`code --list-extensions --show-versions` 的 GitHub.copilot 过滤无返回。仅完成版本清单读取，不代表 GUI/登录/Agent Host 可用。文档中的 1.148.0 是官方已发布版本，非本机版本。

新增“模板创建/复制 → 原生 UI 定制 → 保存 → 精确加载 → 再编辑/升级保留定制”验收表，全部标为待真机操作。当前源到投影的代码测试不能替代 UI 往返验收。本次仅文档修改，不重跑前轮 9 项代码测试，不将历史结果冒充本轮新执行。

## 原生用户闭环验证轮次 2026-11-28

**结论：待验证，保持有限验证优先级。** 本轮选择已安装的 VS Code 1.147.0 x64，实际启动唯一实验窗口并通过原生 UI 读取状态；没有继续扩展适配器。环境阻塞不代表平台无价值，也不构成角色加载通过。

新增 `scripts/harnesses/copilot-cli/prepare-ui-probe.mjs`：复用现有适配器复制 Team 源、生成 VS Code 投影与只读代码调查任务，创建独立 user-data/extensions/Copilot 根。已实际运行成功。产物、启动命令、经过筛选的原生 UI 证据与对照见 [实验记录](native-ui-experiment.md)。未运行根构建、未触及共享 dist。

| 验收 | 状态 | 本轮真实证据及边界 |
| --- | --- | --- |
| G1 官方接入和真实宿主发现 | **受限** | 官方 `.github/agents` 投影已进入实验工作区，真实窗口中可见 Open Customizations；欢迎登录层挡住工作区，尚未在 Agents 列表发现具体角色，不计角色发现通过 |
| G2 原生 UI 复制、定制、保存 | **未验证** | 脚本已复制源并投影；不等于人类通过原生 UI 完成复制。未编辑字段、未保存 UI 定制；原生单 Agent 编辑与完整 Team GUI 仍严格区分 |
| G3 独特值、来源、版本与两成员/交接/审查执行 | **未验证** | 预备标记尚未输入。Chat 要求登录；Models 显示 unavailable while in Restricted mode。无模型调用、成员消息或 Reviewer 证据 |
| G4 修改角色及 Team 规则后重新加载 | **未验证** | G2/G3 未完成；未将离线重新生成记为宿主重载 |
| G5 v1 定制→v2 升级→冲突→回滚 | **未验证** | 仅保留源与投影快照，未执行宿主升级/回滚；自动冲突检测和双向回写未实现。既有“新目录输出不覆盖”测试不能替代此项 |
| G6 同一任务的原生对照与增益 | **受限** | 只做流程层面对照：原生直接维护角色 vs CrewBee 源加投影，均面临本次登录/信任前置条件。没有运行耗时、修改次数或质量对照；收益尚未实证 |

本次原生 UI 实测摘录：`Open Customizations`；`Sign in to use GitHub Copilot models, or add a model with your own API key.`；`Models, unavailable while in Restricted mode`；`Restricted Mode: Some features are disabled because this folder is not trusted.`。只保留相关文字，未保存包含无关最近项目的完整 UI 树。

隔离状态：按官方参数指定全新的 user-data/extensions；启动后这两个目录分别有 24 / 1 个条目，证明实际创建数据。安装目录没有 portable `data`，环境无 VSCODE_PORTABLE。欢迎页仍出现非实验的最近项目，原因未查明；**尚未证明全部宿主状态隔离**，不能直接使用现有账户继续实验，也不读取用户数据库调查。

CLI：本轮未重试下载、未启动半成品，G1–G6 仍未验证。云端：维持后续阶段，未发起远端任务。

本轮非破坏性检查：准备脚本实际执行成功；`node --check scripts/harnesses/copilot-cli/prepare-ui-probe.mjs` 通过；实验中的 `calculator.test.mjs` 运行通过；产物目录核对包含四个 profile 和 crewbee-contract.json。这些仅证明准备产物完整和任务夹具可运行，不是宿主 Agent 验收。本轮未重跑此前 9 项适配契约测试。

后续 GUI 实验需先由用户明确安排操作时间与授权，再核对实验实例与账号/配置隔离，由用户手动完成工作区信任和 Copilot 登录；不需要发送凭据。computer-use 的执行规则禁止自动操作认证对话框和安全权限请求，本轮未点击这些入口。完成这些前置条件不自动授权恢复桌面操作。届时只恢复本实验：进入 Customizations 核对四个角色来源，用独特值完成 G2–G4，再评估 G5 和 G6；若实际成本不优于原生直接使用，则暂缓扩大实现。无提交、推送、发布、真实配置覆盖或 CI/CD 新增。

## 不干扰桌面的执行约束（2026-11-29）

用户正在使用电脑，本日新增约束立即生效：不主动操控桌面或浏览器 UI，不抢焦点、点击、输入、切换或打开可见窗口，不通过 computer use 盘点窗口或巡查截图，也不关闭已有窗口。本次更新仅使用文本读取和文档修改，没有新的 UI 操作。

原 G1–G6 状态和价值优先级保持不变；尚需实机操作的部分统一标记为**待安排 GUI 验证**，最小操作与预期证据见 design.md。2026-11-28 的观察仅代表当时状态，不推断当前窗口、登录或信任状态。

可继续工作为官方文档、公开源码、schema、示例和已有公开截图/视频分析，以及静默 CLI/隔离契约测试；后台帮助进程如确有必要必须隐藏窗口。资料和离线测试不能替代真实 UI/模型执行验收。当前不扩建适配器或 UI，不因暂不能 computer use 而否定宿主能力；后续研究只针对角色字段生效、公开刷新机制及源/投影冲突等已有关键不确定性。

## 隔离原因与离线回归收尾（2026-11-29）

**结论：有限验证继续；配置原因已查明，模型/UI 暂缓、待安排验证。** 官方固定 commit 源码及本机 1.147.0 mainImpl.js 确认最近项目使用 APPLICATION_SHARED，原启动命令没有 shared-data-dir，默认落在 `.vscode-shared`，因此独立 user-data/extensions 仍可显示其他实例的最近项目。未读取数据库逐条溯源，不证明所有认证状态隔离。此前 portable 猜测不再作为原因。详见 [隔离核查与手动步骤](isolation-followup.md)。

当前启动器已指向已安装的 1.148.0，静态读取确认版本漂移；没有启动新版本。prepare-ui-probe.mjs 已增加 shared-data 根及三根启动参数预览，准备新实验目录 native-ui-8ynwjH 成功，未打开窗口。**不要在旧 native-ui-jVDkMf 实例登录。** 用户无需现在操作，待安排 GUI 时间后先检查三个全新根、参数/环境、Recent、设置、扩展与未登录状态，再手动只信任实验文件夹、登录现有 Copilot 账户；具体停止条件见隔离核查文档。

G1 新增源码/本机发行代码证据，真实角色发现仍**受限**；G2–G4 **未验证**；G5 新增文件级冲突、保留原文与模拟回滚的离线回归，完整宿主验收仍**未验证**；G6 仍**受限**，没有模型性能/操作成本对照。CLI 不重试安装，云端不扩展。

本轮检查：upgrade-audit.test.mjs **3/3 通过**；prepare-ui-probe.mjs 运行成功；按主 session 新增公共 C07 接口，以 strictBody:true 取代适配器局部正文预检查，删除无用 imports，Copilot adapter.test.mjs **9/9 通过**。公共层文件未修改，未重复跑公共 parser 测试。integration-requests.md 的 C07 已标解决，能力绑定及公共入口仍后置。

追加静默检查：两个新增/修改脚本的 node --check 通过，六份本宿主文档的空白/代码围栏检查通过；新实验 user-data/extensions/shared-data 均为空、根本身不是重解析点，且都包含在启动参数预览内。这不代替启动后路径采用和 UI 状态核对。

upgrade-audit.mjs 是只读三快照比较器，CLI 有冲突返回 2；没有自动合并、回写或宿主安装。静默回归产物和限制均记录于 isolation-followup.md。无 UI/窗口操作、数据库/凭据读取、真实用户配置修改、提交、推送或发布。

## PR #18 作者自审（2026-11-29）

在独立 harness/copilot-cli worktree 基于 796fc84 自审四项实际路径，结论与行号见 [self-review.md](self-review.md)。修复已加载的 Team 扩展说明/Leader 职责未进入投影、原型命名文件审计漏项、根链接穿透、输出路径写后才校验，以及 tar 失败留下正式归档名。所有修复限本宿主文件，不改公共层。

新增边界测试 5/5、定向 Team 说明保留和受影响归档回读 2/2、本宿主 noEmit 类型检查及 diff --check 通过；没有重复全套旧验证或 G1–G6。公共正文冲突由主 session 修复，policy/runtime 未知字段静默丢弃另交共享请求。源文件保留不等于未知字段已被宿主应用。

保持有限验证、草稿和现有阻塞；作者自审不是外部批准。无需用户登录，未操作桌面/模型，不合并或发布。提交和 PR 正文更新仅交付本次授权修复，自动 CI 以当前 head 的真实状态为准。

## CLI 启动前检查（2026-11-29）

以 PR #18 的 b892463 为起点。本机 PATH 没有 Copilot CLI，先前下载目录没有完整可执行文件。已查证 GitHub 文档中的用户与项目角色优先顺序、基于文件名的去重以及交互式 /agent 和 /env 入口。官方 SDK 文档列出会话级 Agent 列举接口，当前没有已验证宿主可运行该接口。参见 [CLI 命令参考](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference#custom-agent-locations)、[插件优先级](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference#loading-order-and-precedence) 和 [SDK 兼容表](https://docs.github.com/en/copilot/how-tos/copilot-sdk/troubleshooting/compatibility)。

包内新增 `node PATH_TO_PACKAGE/launch.mjs --check`，从预定项目目录运行。它核对插件清单与合同标记、Leader/成员文件名和 hook 所需文件，检查 `COPILOT_HOME/agents`（未指定则为默认位置）及工作目录到 Git 根的标准 .github/agents 和 .claude/agents。检查只枚举竞争角色的文件名。`--execute` 启动前必须通过同一检查。清单和合同中的 sourceDigest 是生成来源标记，不对角色文件内容做加密验真。宿主最终选择、其他插件同名及实际 hook、消息、模型仍待验。

执行 `node --test tests/harnesses/copilot-cli/launch-preflight.test.mjs`，4/4 通过。测试在独立工作目录与配置根生成一个当前候选，核对包内 --check 报告四个准确 ID、Leader 和 sourceDigest，阻断缺失 profile、错配清单，以及用户、Git 根和内层项目定义的遮蔽。未启动 Copilot 或 VS Code，未重跑既有套件。CLI 保持有限验证，G1 获得启动前证据，真实宿主发现仍待验证。用户目前无需操作。

## CLI preview handoff (2026-12-02)

The CLI is a buildable preview candidate. The `0.1.0-preview.2` archive includes the same [operator guide](../../../integrations/copilot-cli/preview-guide.md) as the repository. It covers checksum, one-session mount, persistent install, Leader selection, preservation of editable Team source, version switching, uninstall, and feedback. The package builder only writes a fresh candidate directory.

The adapter was combined with `origin/main` at `eb62253`, which contains the shared loader fix from PR #12. The demo passed the merged strict loader and packaged launch preflight. Native CLI discovery, runtime hooks, and multi-agent execution remain pending. VS Code GUI and authentication remain pending. Cloud execution stays deferred. See the [issue-ready follow-ups](preview-follow-ups.md) for reproduction steps and completion criteria.

The four targeted launcher tests passed on the combined tree. A separate default build produced the preview archive. Its SHA-256 matched the sidecar, all 12 extracted files matched the recorded inventory, and the extracted launcher identified the four demo roles in a disposable project with a separate Copilot home.
