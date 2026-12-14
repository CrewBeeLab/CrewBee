# Claude Code 状态与适配优先级

日期：2026-11-28。结论：**有限验证**，当前不宣称正式支持或原生多 Agent 验收通过。

## 优先级判断

1. **场景与原生基线**：维护多项目、反复执行“实现探索 + 测试核查 + 独立审查”的工程师。Claude Code 已原生提供自定义 Agent、项目/用户/插件保存、并行任务、SendMessage、/tasks 和权限体系；单项目少量角色直接维护 `.claude/agents` 已很自然。
2. **新增价值**：同一份 CrewBee Team 可保存使命、成员、职责、协作目标、检查标准及版本；编译时验证完整性并保持规范 ID；生成工具白名单与按角色限制委派的 Hook。离线测试证实：缺失成员/未知工具/未绑定资产拒绝投影、只读成员不能写入或继续委派、内置及跨 Team 委派被策略函数拒绝。尚未证实这些限制在实际宿主全过程生效，也未量化比直接维护原生资产减少多少成本。
3. **路径与成本（UI 要求修正）**：普通用户候选路径为宿主对话选择/复制模板、定制并审阅差异，保存源资产；有已发布插件时优先原生 GUI 安装/启停，文件编辑仅作高级后备。当前实际实现仍是开发脚本与 CLI 插件预览，尚无完整 Team GUI 或已发布市场条目，不能视为普通用户路径完成。Node、编译、生成目录与未绑定资产迁移仍有成本。
4. **机制与限制**：官方原生插件 Agent + 插件 Hook 有合理接入点；普通子 Agent、命名 Agent、实验性 Agent teams 行为须分开。插件字段限制、Hook 身份与禁用行为、宿主新增内建工具均会影响保证。依据见 [research.md](research.md)。CLI 未安装；没有读取认证资料或调用模型。Desktop/IDE/云端未验证，进入后续阶段。
5. **下一步判据**：仅做一次经授权的 CLI 真机实验：同一只读仓库任务，比较原生对话创建 Agent（并考虑可保存 dynamic workflow）与本插件，确认 2 个实际重叠执行的 worker、定向结果转交、独立 reviewer、用户介入、越界拦截和取消恢复。补充模板定制、保存、再编辑升级不丢定制的验收；GUI 阶段独立记录，不以 CLI 结果替代。只有证明 Team 维护价值和完整用户路径成立，才升为优先推进；若用户仍需重复维护两套定义或 Hook 不可靠，停止扩展，保留纯编译工具或暂缓。

优先级修正到达前已写入实现、示例、打包和两份工作流。全部保留，不因这些已有投入继续扩大范围；工作流未执行、未发布。

## 已完成与验证

- 独占目录内完成公共 loader/normalizer/renderer 复用、原生 Agent 插件投影及 PreToolUse 策略检查；无自建调度器、邮箱或会话数据库。
- `node node_modules/typescript/bin/tsc -p scripts/harnesses/claude-code/tsconfig.json`：通过。
- `node scripts/harnesses/claude-code/verify.mjs`：通过，11 个测试；包含真实子进程执行打包后的 Hook、tar 解包回读、逐文件 SHA-256、非法输入退出码 2。**全部是本地契约/产物测试，不是 Claude Code 运行测试。**
- 最初发现并修正 ESM bundle 对 YAML CommonJS `require` 的兼容问题；另修正测试中与实际示例不匹配的文本断言。上列通过结果是修正后重跑所得。
- 验证产物：`.artifacts/harnesses/claude-code/package-ftEzuJ/`，包含 4 个 Agent、12 个文件、tgz、SHA-256 和 `verification.json`。包 SHA-256 为 `4f009a376b6ff00402b4add93f926fa0192dcb1e279f7c57098345e333e331ad`。临时输出每次新建，未改共享 dist。
- `node scripts/harnesses/claude-code/preflight.mjs <上述插件目录>`：宿主缺失，退出 2；`hostAvailable=false`、`hostValidated=false`、`modelCalls=0`。
- 未修改公共核心、根包清单/lockfile、根 tsconfig、bin 或已有工作流；未提交、推送、发布、安装用户配置或处理密钥。
- 所有宿主脚本 `node --check` 和两份工作流 YAML 解析通过；不等价于 GitHub Actions 运行通过。发布脚本的远端分支未执行。

## 未验证和阻塞

没有 Claude CLI，未执行 `claude plugin validate`，更未验证载入、真实并行、身份字段、SendMessage、ask 权限、用户取消恢复。声明的 CLI 2.1.319 是保守文档实验目标，不是测得的最低兼容版本；宿主升级需重验。Linux CI/Windows CI 均尚未运行。市场/环境审批未配置。

插件中 internal-only 是 Team 提示/入口元数据，宿主仍可发现这些 Agent；源内置 Coding Team 的抽象 skills/hooks/memory/LSP 尚不能等价绑定，编译会拒绝，不会无声剥除。当前交付的可运行候选是独立只读示例，不冒充完整 Coding Team 适配。

后续公共集成请求见 [integration-requests.md](integration-requests.md)；在真机价值判据通过前均不要求主 session 立即实施。

## 原生 UI 补充结论（2026-11-28）

- **已核实的文档能力**：Desktop 有插件浏览器与 Background tasks GUI；VS Code 有 `/plugins` GUI 和 Agent map（runtime 2.1.269+，任务面板 2.1.277+）。Desktop 布局文档应用版本为 1.2581.0+，不能与 runtime 版本混用。各入口、字段、作用域、刷新与来源已列入 [research.md](research.md) 和 [design.md](design.md)。
- **不能声称的能力**：所查官方文档没有提供完整 Team/Leader/成员关系/审核策略 GUI 编辑器或 CrewBee 双向导入导出。`/agents` Running/Library 向导只适用于 2.1.197 及以前；当前是提示用户对话/文件创建。Agent map、插件开关、workflow 审批卡均不等于 Team 编辑器。
- **补充原生基线**：dynamic workflows 已提供对话生成、编排脚本保存复用及运行审批/观察；未来价值实验应把它纳入对照。当前适配未接入 Workflow，未因此扩展开发。
- **资产一致性决策**：CrewBee 原始 Team 是唯一编辑源；插件为单向生成投影。原生独立 Agent/workflow 不自动导入。已有 checksum 可发现已列文件漂移，新目录打包保留旧产物；未知字段保留、版本冲突和三方升级合并目前仍需人工审阅，未假称完成同步。
- **优先级不变**：CLI 有限验证；Desktop/VS Code/云端后续阶段。原生 GUI 安装和观察入口有合理价值，但缺少完整编辑往返证据，不能据此升为优先推进。若对话辅助路径已可用但仍存在明显定制摩擦，再评估小型官方 Mod 扩展；不启动 Studio。
- **本轮仅文档修正**：修改 research/design/status；补充“模板 -> 可用 UI/对话定制 -> 保存 -> 精确加载 -> 再编辑升级保留定制”的验收条件。仅做文档结构/本地链接检查；未运行 GUI、模型或 CI，未重跑代码测试。前述 11 项离线结果属于上一轮，不能代表本轮 GUI 验收。

## 原生用户闭环验证轮次 2026-11-28

本轮跨日至 2026-11-29 完成。结论：**待验证（环境受限）**，不是判定平台不支持或没有价值。维持有限验证投入，不扩展产品功能或发布。

### 实验环境与实际动作

- Windows x64 / Node v24.13.1。`Get-Command claude,claude.exe` 无结果；4 个常见安装位置均未发现目标。`code --list-extensions --show-versions` 未列出 Anthropic/Claude 扩展。未证明其他非标准目录绝对没有安装。
- 在收到 2026-11-29 不干扰桌面要求前，computer-use `sky.list_apps()` 的 Claude 筛选结果为空。只做了这一只读清单检查，未截图、激活窗口、点击、输入、打开/关闭可见窗口。该要求到达后不再盘点 UI。
- 公共 npm registry 返回 `@anthropic-ai/claude-code@2.1.332`；官方支持 npm 安装，见 [Advanced setup](https://code.claude.com/docs/en/setup#install-with-npm)。**这是请求的包版本，不是运行测得的客户端版本。**
- 仅一次隔离获取：`npm install --prefix <round>/host --no-save --package-lock=false --ignore-scripts --no-audit --no-fund --fetch-retries=0 @anthropic-ai/claude-code@2.1.332`。约 5 分钟有界尝试后取消，未重试；平台包解包体积元数据为 403,083,994 字节，停止时部分 exe 为 21,456,499 字节。未运行不完整可执行文件；结束检查本轮 npm 子进程数为 0。原有配置、共享依赖和 lockfile 未改。
- 无可用宿主可执行文件，所以没有运行 `claude --version`、`plugin validate`、原生插件发现或模型任务；模型调用为 0，没有处理 Claude 登录/密钥。

### G1–G6 结果

| Gate | 结果 | 已有证据与未满足部分 |
| --- | --- | --- |
| G1 官方接入与真实发现 | **受限** | 官方插件机制和公开包版本已确认；本机无现成 CLI/GUI，本次隔离下载未完成，实际插件发现与 Hook 注册未验证。不能把 pack/smoke 当发现通过 |
| G2 原生 UI/对话复制定制 | **未验证** | 准备了源 Team 副本和可识别的定制字段，但它们由本地实验脚本创建，非宿主对话或 GUI 操作。没有当前 `/agents` 向导假设；GUI 部分待安排验证 |
| G3 保存后精确加载、两成员交接与审查 | **未验证** | 同一只读任务及 explorer/verifier/reviewer/Owner 四角色已准备；原生实例、真实并行重叠、SendMessage、独立审查和 Hook 作用域均未运行 |
| G4 修改角色及 Team 规则再加载 | **受限** | `B1_MEMBER_CUSTOM_V1_9ff8` / `B1_TEAM_CUSTOM_V1_9ff8` 改为各自 `EDIT_V1` 后，独立新插件文本包含新值，已用断言核对。仅证明投影更新，不证明宿主重载/执行生效 |
| G5 升级、冲突与回滚 | **受限** | 保存 v1-custom/v1-edited/v2-default/v2-resolved/rollback 五份源与包；显式记录 role objective 的 base/user/upstream 冲突并保留 user 值；未知字段、原始注释保留，回滚的已编辑角色与 policy 字节哈希一致。冲突选择是本轮实验作者明确处理，不是产品自动合并。宿主隔离配置加载/重载/回滚未完成 |
| G6 原生对照及增益 | **未验证** | 已准备原生 `.claude/agents/b1-{owner,explorer,verifier,reviewer}.md` 对照及相同 src/tests 输入。两条路线都未在宿主执行，没有真实人类步骤/耗时/修改点计数；不能据此宣称 CrewBee 更省事 |

### 可复核产物

隔离目录：`.artifacts/harnesses/claude-code/native-loop-20261128-9ff8cf97/`（保留，不进入用户配置）。

- `environment-receipt.json`：宿主发现范围、下载结果、实际/请求版本区分、进程退出、零模型调用。
- `fixture-receipt.json`：5 份源文件逐文件 SHA-256、对应插件包路径和 SHA-256，`nativeExecutionVerified=false`。
- `conflict-resolution.json`：原始/用户/v2 默认冲突值、显式选择及保留/回滚断言；`hostReloadVerified=false`。
- `sources/*`：原文与未知字段 `x_user_extension`，包含独特值 `原文-未知字段-B1-9ff8` 和原始注释；`task.txt`、`workspace/` 为无敏感内容的只读任务；`native-baseline/` 为原生对照。
- 新增可复现准备脚本 `scripts/harnesses/claude-code/prepare-native-loop.mjs`，本轮执行成功；没有产品安装/升级能力扩张。`probe-native-loop.mjs` 是为完整下载后预备的无凭据探测脚本（OS 环境白名单、独立 home/config、隐藏子进程、仅版本/help/validate/auth 状态），本轮**未执行**。两脚本 `node --check` 通过。

### 原生对照与下一步

目前仅可提出待测假设：原生方案可直接对话维护 4 个 Agent，但同一 Team 规则可能需多点维护；CrewBee 源 policy 集中、投影可核对，却多编译与冲突审阅成本。G6 必须记录真实操作，不能把此假设算作收益证据；还应考虑宿主 dynamic workflows 原生保存能力。

本轮到此停止，不循环下载。继续条件：在合适网络/时间提供完整官方 CLI 路径，静默确认版本并在隔离配置根完成 native validate/发现；需要模型任务时由用户在该配置根登录，或明确提供已登录的隔离宿主，不搬运现有凭据。此后按同一 task 执行两 worker + reviewer，核对 marker/实际 ID/交接及 Hook 负例，再执行 G4/G5/G6。只有环境阻塞，没有据此降低平台价值评级。

**2026-11-29 使用电脑约束**：当前及后续优先官方资料、schema、代码接口和隐藏 CLI；不再主动 computer use、浏览器操作、窗口盘点或截图，不关闭用户窗口。GUI 验证单列“待安排 GUI 验证”，待用户明确安排时间/授权后，最小操作是打开已有宿主插件管理入口选择隔离测试插件/作用域，通过对话请求一项角色和规则修改，确认差异/保存，再从任务面板观察两成员与审查；预期证据为实际版本、源 diff、实际加载 ID/marker 和介入回执。当前不执行这些桌面动作。

### 2026-11-29 B1 有界环境补验

结论：**待验证（环境受限），保持 CLI 有限验证优先级**。本轮已完成可自主执行的备用获取和预检，不再下载或扩大开发。没有因下载失败否定 Claude Code 能力，也没有把预检拒绝当成插件发现通过。

- 缓存事实：`npm cache ls '@anthropic-ai/claude-code'` 只列出 2.1.332 包装包及包元数据；未找到可复用的完整平台包。
- 不同路线：从 [官方安装文档](https://code.claude.com/docs/en/setup#binary-integrity-and-code-signing) 与只读获取的 [官方 PowerShell 安装器](https://claude.ai/install.ps1) 核对 `downloads.claude.ai/claude-code-releases/<version>/<platform>/claude.exe`。未执行安装器。改用 HTTPS 原生二进制直取，绕过上轮 npm 分发；同版本 Windows x64 清单大小仍为 403,083,424 字节，并非更小客户端。
- 本轮二进制请求严格 1 次，curl `--retry 0 --connect-timeout 10 --max-time 120`，无全局安装、无脚本安装、无认证、无桌面操作。120.010 秒超时，curl 28，收到 6,225,888 字节。部分文件保留，未执行。清单 HTTPS 获取成功；**二进制 SHA-256、GPG 清单签名及 Authenticode 均未完成验证**，不能标完整性通过。
- 新增 `acquire-native-client.mjs`：独占子目录，只允许新建；已经尝试过的目录会拒绝再次获取；保存期望大小/摘要、收到字节及失败回执。修正 `probe-native-loop.mjs`：可显式传完整客户端路径，先核对清单版本、大小、SHA-256，再检查 Windows Authenticode；之后才允许无凭据版本/help/plugin validate/auth status。子进程隐藏、OS 环境白名单，更新关闭，日志每次新建目录。当前脚本没有模型任务或伪造发现命令。
- 实际预检输出 `Incomplete binary; host commands skipped`，`commands=[]`、`modelCalls=0`。真实验证的是不完整客户端拒绝分支；成功校验和宿主调用分支仍待验证。两个改动脚本 `node --check` 通过；未重复根构建、契约测试或打包。

证据相对于上述隔离目录：`official-native-2.1.332/manifest.json`、`official-native-2.1.332/acquisition-receipt.json`、`probe-bKihKG/native-probe-receipt.json`。上轮 npm 部分下载及所有源快照未改动。

| 验收 | 本轮后状态 | 新证据/未解决项 |
| --- | --- | --- |
| G1 | **受限** | 新官方路线及精确缺失字节可复核；预检拒绝部分文件。没有完整宿主，插件发现、角色注册、Hook 注册未运行 |
| G2 | **未验证** | 无原生对话/GUI 编辑；GUI 待安排，不能用脚本副本代替 |
| G3 | **未验证** | 无模型、两个独立成员、交接、独立 reviewer 或 Hook 作用域执行证据 |
| G4 | **受限** | 沿用已有离线 marker 投影证据；没有真实加载新值 |
| G5 | **受限** | 沿用已有原文/未知字段保留和显式冲突快照；没有宿主升级重载回滚 |
| G6 | **未验证** | 原生对照输入已准备；没有真实步骤/维护成本/收益对照 |

可重复预检（无下载、无登录，默认部分文件应被拒绝）：

```powershell
node scripts/harnesses/claude-code/probe-native-loop.mjs .artifacts/harnesses/claude-code/native-loop-20261128-9ff8cf97
# 若已有完整官方 2.1.332 Windows x64 文件，传其绝对路径；只读取，不安装或覆盖：
node scripts/harnesses/claude-code/probe-native-loop.mjs .artifacts/harnesses/claude-code/native-loop-20261128-9ff8cf97 'D:\Downloads\claude.exe'
```

本轮已运行的单次获取命令为 `node scripts/harnesses/claude-code/acquire-native-client.mjs .artifacts/harnesses/claude-code/native-loop-20261128-9ff8cf97`；**不要重跑获取或删除尝试目录**。后续需要重新获取须另行安排，预检可以安全重跑。

精准恢复条件/用户动作：

1. 若用户已有完整 **2.1.332 Windows x64** 客户端，只需告知本地路径，无需全局安装。否则待用户选定合适网络/时间，从 [官方固定二进制地址](https://downloads.claude.ai/claude-code-releases/2.1.332/win32-x64/claude.exe) 取得完整文件到新位置；本轮不再请求自动下载。预期大小 **403083424**，SHA-256 **e6652f9170a07df45f1db3e0520f1df0f7b385181ff74f70f49398a67b5fd320**，另须 Authenticode Valid/Anthropic。本机部分文件不能替代。
2. 运行上述预检确认宿主版本和原生 validate；根据真实 help 再选择发现命令，不将 validate 自动计作发现。该阶段不需要登录。
3. 只有 G1 可运行后，用户在本轮专用 `isolated-config` 与 `isolated-home` 环境执行官方 `auth login`（由用户操作，不搬运现有凭据），并明确允许只读模型实验，才能继续 G2–G6。当前不需要购买、提供密钥或登录真实用户配置。
4. GUI 验收另约时间；当前不打开窗口。CLI/对话验收可先行，不要求 GUI 作为所有后续验证的前置。

### 2026-11-29 正文严格加载与隐藏子进程修复

已完成本轮明确缺陷修复，不扩展功能或 CI/CD：

- `loadClaudeTeam` 向现有公共 `loadTeamDefinitionFromDirectoryWithIssues` 传 `{ strictBody: true }`；不复制或修改 parser。无 `##` 标题正文、首标题前文本、归一化 key 重复标题产生 loader issue，适配器拒绝整个不完整 Team，避免静默丢失内容。
- 新增三项回归，实际覆盖无标题/标题前正文、`Review Notes` 与 `review-notes` 重名，以及合法 frontmatter/body 补充字段。后者核对 `extraSections` 保留包含及未包含字段，再从实际生成包读取 Agent 文本，证明源 `prompt_projection.include`（映射后的 projection.include）仅渲染指定字段；不是删除未选中的源数据。
- 本宿主 scripts/tests 的 13 处直接 `child_process` 调用全部具备 `windowsHide: true`。本轮补齐 smoke/preflight/pack/release/verify 和 Hook 测试；原 acquisition/probe 已有设置。通过语法树审计核对调用参数；preflight/release 的宿主或发布分支仅静态核查，未执行。

验证只覆盖受影响范围：

```powershell
node node_modules/typescript/bin/tsc -p scripts/harnesses/claude-code/tsconfig.json
node --test '--test-name-pattern=filesystem loader|loader refuses partial|strict body|supplemental fields|packaged archive' tests/harnesses/claude-code/adapter.test.mjs
node scripts/harnesses/claude-code/pack.mjs integrations/claude-code/example-team
```

实际执行：限定类型检查通过，匹配的 **6 项测试通过、0 失败**；10 个 scripts/tests `.mjs` 语法检查通过；新候选实际调用 `packTeam` 与 `smokeArchive`，4 Agent、11 内容文件摘要及 tar 往返通过。上面 pack 命令是相同 API 的可复现 CLI 入口。没有运行完整 verify/release、未重跑无关行为用例或旧 B1 获取实验。

- 完整回执/命令参数/13 处审计结果/输入 SHA-256：`.artifacts/harnesses/claude-code/strict-body-fix-2XLlgy/verification.json`；同目录 `regressions.log` 与 `typecheck.log`。
- 新候选：`.artifacts/harnesses/claude-code/package-Dxt25O/crewbee-native-review-team-0.1.0-preview.1.tgz`。
- archive SHA-256：`bb22f2438787736eb34ece2a666237704223adeaeb6fa165b4c6db22789312ac`。

候选使用修复后的 loader 构建；strictBody 属于源加载/打包门禁，不是声称在插件运行时新增 parser。公共 parser 的当前工作树版本只作为依赖读取，摘要已录入回执，本 session 未修改公共文件。所有旧候选和 B1 环境证据保留，**不能视为新候选的真实宿主验收**；新回执 `realHostVerified=false`、smoke `hostValidated=false`，G1–G6 状态维持上一节。没有下载、启动真实宿主、读取认证、模型、GUI、提交、推送或发布。

### 2026-11-29 PR #16 代码自审

本节是对初始 head `5b93650` 的代码自审及有限修复，不是外部批准。产品评级仍为有限验证，G1–G6 不提升；本轮不启动宿主、不读取认证、不操作桌面、不下载或发布。

| 审查面 | 代码路径与结论 |
| --- | --- |
| 原生接入 | `index.ts` 的 `.claude-plugin/plugin.json`、`agents/`、`hooks/hooks.json` 与 [官方 manifest 默认布局](https://code.claude.com/docs/en/plugins/manifest-reference) 相符；`--plugin-dir` + scoped `--agent`，新会话加载候选。插件 Hook 是全局组件，因此 `guard.ts` 对非本插件身份不处理，不输出 allow。没有把提示规则当成 reviewer 独立性或消息 ACL 的强制保证；真实身份/刷新仍待验证。预检原来继承整个进程环境，现改为 OS 白名单、独立 home/config、关闭更新，避免将已有认证环境传给宿主 |
| 准确加载 | 单一显式 Team 路径，无来源搜索/自动 fallback；strictBody issues 使入口拒绝整个 Team。发现 collaboration override 丢掉 binding description 和 `default_consults/default_handoffs` 投影路径，现保留分组、说明及规范 scoped 引用。公共 parser 对 frontmatter/body 同名节仍有静默过滤问题，已提交共享请求；主 session 通知将在 #12 修复，未复制 parser、rebase 或 cherry-pick |
| 定制保留 | 源资产不写回；源 manifest/policy/Agent 现在仅接受普通文件，拒绝符号链接及目录，避免自动读取所选 Team 外的内容。新候选始终使用新目录，重复打包不覆盖既有候选及其手改文件；后者不会自动合并进新包。显式输入目录本身可解析到用户选择的真实目录，不承诺抵抗文件系统并发替换攻击。没有产品升级/回滚器 |
| 打包边界 | 文件来自投影加固定 guard/README/LICENSE 清单，不复制源目录或其他宿主。修复原来 tar 失败也可能留在 `package-*` 的问题：先写 `.pending-package-*`，archive 和摘要成功后才重命名为候选；失败保留待诊断目录且不匹配 CI 候选 glob。release 仍需显式 publish、干净树、既有 tag、同代码版本的人工真机证据；布尔证据校验不是独立认证 |

**本轮验证**：仅新增/受影响测试，合计 **3 通过、1 跳过、0 失败**（分两次执行）；限定 TypeScript 检查通过。通过项为 binding 说明/投影路径、模拟 tar 不可用时不生成候选且重复打包保留旧文件、模拟预检子进程环境。Windows 未授予文件 symlink 权限，因此 symlink 回归跳过；保留跨平台测试由正常 CI 执行，本地不宣称通过。预检 mock 的 `nativePluginValidation=true` 是模拟返回，绝非原生验证。测试内生成的第二份候选完成摘要/tar/Hook 离线检查，SHA-256 `763b643767a548a45ab2fe1b60f8d5a4cb5a97ace52856822fbef9a1fd9a7c52`；旧候选证据不转用于本次。

复现命令为 `node --test --test-name-pattern=self-review tests/harnesses/claude-code/adapter.test.mjs`，本轮先运行前三项、增加预检修复后仅运行第四项，未重复已通过的前三项。未重跑完整 verify、旧 11/6 项套件、G1–G6 或宿主实验。初始 PR head 的自动 CI（含 Ubuntu/Windows 离线任务）曾通过；新 head 的 CI 结果需单独读取，不沿用初始结论。共享冲突的本地只读复现确认正文 marker 丢失；收到主 session 修复通知后不再重复该公共用例。

### 2026-12-02 可构建的 CLI 预览

与 `origin/main` 的 `eb62253313dd7bfb05952afb20d85813f531954f` 合成验证。公共 strictBody 修复已随 #12 合入，示例及宿主验证集无需改写资产。新增 [英文使用指南](../../../integrations/claude-code/README.md)，归档内 README 同步说明校验、按 scoped leader 选择、新会话切换、定制保护、回滚和停用。CI 改为只取本轮选出的归档、摘要和回执三件产物，避免传入测试生成的候选，缺产物时会报错。

组合验证执行 `node scripts/harnesses/claude-code/verify.mjs`。限定类型检查通过，18 项本宿主测试中 17 通过，1 项因本机 Windows 文件 symlink 权限跳过。示例归档生成成功，4 个 Agent、11 个内容文件摘要、归档往返和离线 Hook 检查通过。合成树本地候选为 `package-YWxfJd/crewbee-native-review-team-0.1.0-preview.1.tgz`，SHA-256 `80caa8dfbcce7abda43758356cecffbf7df6c53199952812fdc6253620dcac66`。GitHub runner 重新打包的摘要以其 sidecar 为准。

当前可交付的是可构建、有使用说明的 CLI 预览。原生 CLI 加载和发现仍有客户端阻塞，运行时 Hook、并行协作、重载及 GUI 能力保持原有验证状态。后续接受条件和重现步骤见 [英文 issue 草稿](follow-up-issues.md)。

### 2026-12-03 分发候选与提审准备

基于 `origin/main` 的 `4a0423a`，沿用已合入的共享 #12 loader。候选版本升为独立的 `0.1.0-preview.2`。生成受校验的 Claude 原生 ZIP、相对路径 marketplace、送审资料与带来源记录的摘要清单。发布默认给出按渠道列出的 blocked 原因。显式 GitHub 发布门禁验证固定标签、CI 来源、候选 ZIP 摘要与已提交真机证据。发布阶段下载同次运行的已暂存候选，再复算归档摘要。[命令与官方流程](distribution.md)

Windows 本地发布准备运行执行既有宿主测试与新增分发回归，共 22 通过、1 因 Windows symlink 权限跳过、0 失败。原生安装和角色、Hook、并行协作及升级未运行。实际发布与门户操作仍待用户授权和 #30 验收。
