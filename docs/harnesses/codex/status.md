# Codex：有限验证

## 2026-12-15 · 项目自动启用预览

0.1.0-preview.3 支持一次授权启用项目，也保留只安装角色的模式。内置 Coding Team 和可信自定义导出共用差异预览。用户批准的摘要绑定目标、角色状态、项目指令及本地快照。已有指令只追加标记区段，冲突停止。它不会替用户信任仓库、修改全局配置或自动迁移已编辑的角色。

Windows / Codex CLI 0.177.4 / Node 24 验证了启用前、启用后和另一项目的 `debug prompt-input`。只有启用后的项目包含 Team 规则和对应摘要。离线 38 项测试和类型检查通过。证据详见[脱敏记录](evidence/project-activation-2026-12-15.json)。模型看到项目指令和实际选角、并行、交接、审查是不同的验收项。真实协作和干净桌面流程仍待验收。[发布计划](release.md)

## 2026-12-14 · 项目角色与本地插件

本轮授权已恢复离线构建、打包、测试和临时配置下的无模型 CLI 验证，覆盖下文旧暂停说明中对应的部分。未恢复日常配置接入、登录、模型、GUI、上传或发布。工作树在草稿 [#14](https://github.com/CrewBeeLab/CrewBee/pull/14) 的 `f6524ff` 之上，以下新增内容未提交。范围仍限专业 Team 跨项目复用。

- G1 通过本地市场发现、安装、引导识别、技能列举与移除。Windows CLI 0.177.4 实际返回 `crewbee-codex:crewbee-setup` 和 `crewbee-codex:crewbee-coding-team`。安装本身没有创建项目角色。
- G2 受限。测试直接调用安装缓存中的 setup，先预览、后在空白可信项目创建八个 TOML，重入不覆盖，冲突阻断。尚无用户通过对话定制或真实 GUI 验收。
- G3 受限。干净组与八个同名反例的原生诊断证明扫描，未验证选角、并行、消息、独立审查或交付。G4 仅有既往离线源修改与本轮文件冲突证据，变更生效仍待模型验证。
- G5 受限。卸载后八个文件哈希不变，未实现或实测完整产品升级和回滚。G6 小任务成本结论不变，本轮未做新模型对照。
- Node 24.13.1 隔离构建与类型检查通过，34/34 离线测试通过。三份归档均经过解包与内容校验。resume 测试使用假程序，未运行真实登录或模型。详见[源码与产品证据](astra-2026-12-14.md)、[CLI 摘要](evidence/cli-2026-12-14.json)、[分发候选](release.md)。

## 草稿 PR 自审：2026-11-29

基于 `296b57bcdbefa4761c41685bb52af32a46681e82` 的实际代码与 `854ec24` 公共基线静态自审；这是作者自审，不是外部批准或运行验收。暂停边界继续生效。

- **原生接入**：当日复核官方 [Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents) 与 [Plugin packaging](https://developers.openai.com/plugins/build/plugins)：原生 TOML 必需字段、项目目录、portable plugin.json/skills 布局与原型一致。插件只分发技能，不安装角色；父权限继承及指令式 Team 图仍不能成为逐成员强制能力。刷新/选择与 GUI 仅有文档依据，无新宿主证据。
- **准确加载**：显式 roots/Team id、canonical id 验证、strictBody 透传和 CLI export 的 loadIssues 阻断仍在。发现公共 mapper 对部分已知对象内的未知键（例如 `mission.x_review_policy`、`runtime_config.x_required_capability`）没有保留或诊断；顶层扩展与正文 extraSections 的保留不能证明所有嵌套字段无损。已发公共请求，未改 parser；投影新增 `normalized-source-not-lossless` 警告。当前不能承诺未知嵌套字段进入执行文本或快照。
- **定制保留**：新目录导出、既有目录拒绝、wx 写入、路径与符号链接检查未发现需要本轮改动的确定性覆盖路径。原始源文件不写回；fixture 升级/回滚继续仅算受限证据，不是产品升级器。
- **打包边界**：修复 build 与生成 bundle 的静态导入解析顺序；改为 build 完成后动态 import。显式选择并校验唯一 coding-team。文档改为固定白名单并拒绝链接输入；技能从投影清单写出，不递归纳入额外文件。补候选包专用说明，避免仓库相对链接/命令被误当便携安装步骤。归档以 `.pending` 生成，逐字节摘要、精确文件集与既有 smoke 全部通过后才改为 `.tgz`，失败不会留下正式候选文件名。

本轮仅执行 `node --check scripts/harnesses/codex/pack.mjs`、`node --check tests/harnesses/codex/adapter.test.mjs` 和 Git 差异/暂存检查。新增警告断言已写但**未运行**；没有编译 TypeScript，没有 build/pack/install/host-probe/resume/login/model/GUI，也没有复跑历史测试或 G1–G6。这些修复尚待用户另行安排验证，历史通过结果不升级为新候选验收。

## 当前执行边界：2026-11-29 用户暂停环境接入

用户明确要求：后续修改仅限项目内，不操作或影响现有本机 Codex 运行环境；目前不需要 Codex 的构建、安装和验收。因此暂停 build、pack、host-probe、resume、登录预检、模型与 GUI 验收，**不再要求用户登录或继续实验**。下文既有运行证据保留为历史记录；旧的继续实验授权及用户动作已被本条覆盖，不能据此恢复执行。

本轮只读核查脚本与既有证据：此前确实调用过本机 Codex 可执行文件，但实验配置根和生成角色/技能位于项目 `integrations/codex/.artifacts/` 内，子进程环境单独指定隔离 home；未发现本适配向日常 Codex 配置、技能或插件目录安装/改写的记录。唯一模型尝试仅收到 thread/turn started，未得到模型答复。不据此宣称完成运行验收，也不重置用户环境或删除现有会话。没有已识别、需回退的日常运行环境改动。后续如发现明确归因于本适配的环境改动，仅回退该改动。

本轮未执行构建、测试、宿主或登录命令；只更新项目内执行边界说明。G1–G6 保留历史评级，当前结论为**暂停本机接入与验收，仅保留项目内开发范围**。

日期：2026-11-28。按用户本轮补充的价值优先级要求收束；不是已支持宿主，不建议发布或直接替换现有配置。

## 严格正文加载定向修复：2026-11-29

公共负责人已提供 `LoadDefaultTeamLibraryOptions.strictBody` 并向 global/project configured filesystem sources 传递。Codex 的真实公共入口 `loadCodexLibrary` 现在显式设置 `strictBody: true`；没有复制 loader 或修改公共文件。

此前 CLI 虽会拒绝带 `loadIssues` 的 export，但宽松正文加载可能根本不产生诊断。现在无 `##` 标题的正文、重复的规范化正文节键均由公共 parser 报告。公共库可能为其他消费者保留内置 fallback，Codex CLI export 仍检查诊断并在写出目录前失败，**guidance 模式也不能绕过正文错误**。这里的 strictBody 是资产完整性校验，与宿主权限 strict/guidance 模式不同。

执行结果：

- `node node_modules/typescript/bin/tsc -p integrations/codex/tsconfig.json`：通过。
- `node scripts/harnesses/codex/build.mjs`：通过，只更新 Codex 隔离开发 bundle。
- `node --test tests/harnesses/codex/strict-body.test.mjs`：**10/10 通过，0 跳过**。

两种来源各覆盖：无标题正文、重复规范化节键的诊断及真实 CrewBee CLI export 拒绝/fallback 不静默输出；合法补充正文的默认保留、显式 include、显式不包含。后者仍在 Team 源快照中保留，且原始 profile 文件未改写。fixture 位于 `integrations/codex/.artifacts/strict-body-tests/`。

本轮没有运行 resume、登录预检、Codex 宿主、GUI、模型或下载，没有重新打包分发产物，也未改公共 parser。G1–G6 的原生运行评级保持；新增证据只加强源资产加载/导出可信度。专业 Team／跨项目复用仍为有限验证，G3 仍待隔离环境就绪。

## 固定隔离根 resume：2026-11-29

**结论：可自主执行的 resume 工作已完成；G3 待用户登录，普通小任务适配暂缓。** 使用范围收窄为已有专业 Team 资产、跨项目/宿主复用需求；当前小算术任务没有净收益证据，不扩 GUI 或 CD。

`loop-experiment.mjs --resume-root PATH` 现在复用原测试根和 `CODEX_HOME`；默认仅预检，官方 `login status` 就绪且提供 `--run` 才执行一次有界模型任务。未登录/检查错误/超时有分别的状态；返回准确的本地登录命令，不启动登录，不读取 auth/token 或复制凭据。参数校验、receipt 漂移检查、测试根内路径限制和独立 evidence 子目录保护原配置与历史记录。`--prepare` 只显式创建 fixture，不再直接发模型请求。

本轮真实静默预检命令：

```text
node scripts/harnesses/codex/loop-experiment.mjs --resume-root integrations/codex/.artifacts/loops/b1-pe98Qg
```

同一根返回 `not-logged-in`（native login status exit 1），`execution.attempted=false`；没有新建 home、启动登录、执行模型或操作桌面。证据：[resume-preflight-2026-11-29.json](evidence/resume-preflight-2026-11-29.json)，原始记录在该根 `resume-attempts/preflight-9fkaRz/report.json`。此次本地时间为 2026-11-29 00:14。

G1 保持发现层通过；G2/G4/G5 保持原受限，新增的是同根续用/配置保留与错误阻断证据，不把这些升格为真实角色执行；G3 仍未验证，但今后未登录会在模型前停止；G6 同一小任务无需 CrewBee，继续采用原生 AGENTS.md 为公平基线，专业 Team 复用收益待实证。

新增 `resume.test.mjs` **7/7 通过**：参数/范围、未登录禁止模型、默认仅预检、就绪后单次运行、登录超时、模型超时不重试、拒绝外部 CODEX_HOME 与漂移。用本地 fake CLI 验证进程控制，不是原生多 Agent 证明；修订的 loop 通过语法检查。没有修改公共 parser 或其他 session 文件。

**确切用户动作：**在方便打开登录浏览器时，按 [resume.md](resume.md) 的命令登录到现有 `b1-pe98Qg/codex-home`，然后预检，ready 后加 `--run` 继续。已授权的模型实验无需再次请求许可；当前只缺隔离环境就绪，不要求重建根或传递任何凭据。

## 执行约束更新：2026-11-29

用户正在使用电脑，当前及后续优先官方资料、公开源码/API、schema、示例和静默隔离 CLI。不主动操控或盘点桌面/浏览器，不截图巡查、不抢焦点、不点击输入、不打开/切换可见窗口，也不关闭用户窗口。登录流程可能打开浏览器，亦不自行启动。

GUI 专属事项标记为**待安排 GUI 验证**，最小操作及预期证据已列入 [design.md](design.md)；等待用户明确安排时间/授权。UI 产品目标保持，资料证据与真实 UI 验收分开；不因当前禁用 computer use 暂停所有独立工作或推断平台不支持。

本轮检查现有 Codex 脚本的进程选项：host-probe 与 loop-experiment 的子进程已设置 `windowsHide: true`；补齐未执行 pack 脚本中 CLI smoke、测试 CLI helper 的隐藏窗口选项。没有启动 GUI、登录、模型或新宿主实验；打包流程仍未验收。G1–G6、有限验证优先级与隔离未登录/执行超时结论保持不变。

## 优先级判断

| 维度 | 判断与证据 |
| --- | --- |
| 具体用户与任务 | 已维护多套领域 Team、需跨项目复用或从 OpenCode 迁移的开发者；复杂修复、实现、独立审查。只有一套简短工作规则的 Codex 用户，原生 AGENTS.md、技能、自定义角色已足够，额外适配收益低。 |
| 原生基线 | 本地 Codex 已提供自定义角色、技能、并行子 Agent 和人工观察/干预入口；CrewBee 不新增模型能力或会话基础设施。 |
| 新增可验证价值 | 同一个 Team 源资产的项目覆盖、规范化标识、政策/角色组合、来源内容摘要、生成物完整性检查；测试实际保存定制 policy，再走公共 loader 读回并确认进入角色文件。能管理 Team 的变化，超出单纯加载一段提示词，但尚未证明真实任务交付优于原生手工配置。 |
| 用户路径与成本 | `.codex/agents` + `.agents/skills` 可沿原生入口使用。当前需要导出、人工审核/安装，尚无无损更新器；权限和模型迁移需人工解决。对只用 Codex 的普通用户成本偏高，对已有 Team 资产用户有潜在价值。 |
| 关键机制与限制 | [官方子 Agent 文档](https://learn.chatgpt.com/docs/agent-configuration/subagents)确认原生角色机制，但角色不能覆盖父会话权限；CrewBee 的逐工具 deny/ask 不能靠这些文件兑现。插件并不自动注册这套项目角色。 |
| 结论 | **CLI：有限验证；桌面本地：有限验证；IDE、Web/Cloud：后续阶段。** 保留原型与证据，停止扩展打包/CI/CD。不因已写代码而提高优先级。 |

## UI 优先要求的聚焦修正（2026-11-28）

已补查并更新 [research.md](research.md) 与 [design.md](design.md)：分别列出发现安装、单 Agent 编辑、完整 Team 管理、运行观察/消息介入的入口、字段、作用域、刷新及验证状态。官方 GUI 有插件目录、Skills 浏览和运行观察；当前没有找到可核实的完整 Team 编辑器。`/agents` 按当前文档属于 CLI command center，不按创建向导设计。

将普通用户路径修正为**原生 UI 优先；缺失处考虑官方 UI 扩展或对话辅助；文件编辑仅为高级/后备入口**。现有导出 CLI 不等于已经交付该产品路径。明确 CrewBee 源资产为唯一编辑源、当前转换单向、原生迁移不支持已知的 CrewBee 往返；补充未知字段保留、生成物手改、同名及版本冲突保护设计。尚未实施 GUI、反向 writer 或同步器。

本轮只改三份文档，未修改实现、未访问真实 GUI 或私有数据库、未运行模型或新宿主测试；此前 12/12 与技能发现证据仍仅覆盖原来范围。补充“模板创建/复制 → 可用 UI/对话定制 → 保存 → 实际加载 → 再编辑/升级保留定制”验收矩阵，整条链路**未通过**。已核对本地 Markdown 链接与关键条目；本次无需重跑代码测试。

优先级不变：CLI/桌面有限验证，IDE/Web/Cloud 后续阶段。重启时另需核验目标 GUI 具体版本及编辑/保存成本；如果只能增加一套独立 UI 和脆弱同步才能兑现价值，则继续暂缓，不自动启动 Studio。

## 已完成的最小实验

1. 调用原有 `loadDefaultTeamLibrary`、validator、runtime projection、normalizer、renderer；没有复制 schema/loader 或改公共层。
2. 将内置 Coding Team 及项目覆盖导出为 8 个原生 TOML 角色和 1 个 Leader 技能，包含政策、工作流、协作关系、原始运行需求、内容摘要。
3. `strict` 默认阻止未映射需求；显式 `guidance` 保留诊断且不声称执行强制约束。现有公共 validator 要求每个 Agent 非空 tools/permission，因此本版没有能通过 strict 的既有 Team；这是明确的适配缺口，不是成功路径。
4. 生成目录必须全新；检查路径穿越、符号链接、用户文件保护、被改/新增的生成文件。哈希仅证明完整性，不证明来源真实性。
5. 本机 `codex-cli 0.146.0` 在独立配置根上成功读取配置、发现 `crewbee-coding-team` 技能。没有调用模型，没有读取/复制登录凭据。

## 已执行检查

| 命令 | 结果 | 证据层次 |
| --- | --- | --- |
| `codex --version` / `codex --help` / `codex plugin --help` | CLI 0.146.0；确认本机 CLI 提供 plugin add/remove；未执行安装 | 本机 CLI 元数据 |
| `codex app-server generate-json-schema --out integrations/codex/.artifacts/schema` | 成功生成本机协议 schema | 实际客户端协议；不代表方法全部经过执行 |
| `node node_modules/typescript/bin/tsc -p integrations/codex/tsconfig.json` | 通过 | Codex 依赖图类型检查，不是全仓检查 |
| `node scripts/harnesses/codex/build.mjs` | 通过，隔离 bundle | 未运行根 build/clean |
| `node --test tests/harnesses/codex/adapter.test.mjs` | **12/12 通过，0 跳过** | 本地功能/契约测试；不模拟 native agent 运行 |
| `node scripts/harnesses/codex/host-probe.mjs` | exit 0；config/read 成功，skills/list 找到入口 | **真实宿主配置/技能发现**；0 model calls |

最终 host probe：`integrations/codex/.artifacts/probes/host-7hZycm/report.json`，2026-11-28 23:16（Asia/Shanghai）。已提炼无私有路径、无凭据的摘要到 [evidence/host-probe.json](evidence/host-probe.json)。构建、测试、schema、probe 输出均在 Codex 自有 `.artifacts`，保留供本地复查。

初轮 bundle 因 yaml 的 CommonJS builtin require 报错，已添加 esbuild createRequire banner，后续构建/测试通过。一次探索性 native-only 测试发现公共 validator 不允许空工具/权限，已保留为明确缺口的回归断言，没有放宽公共验证。

## 未完成、未验证

- 原生自定义角色是否在目标 CLI/桌面会话中被正确选中并生成独立成员线程。
- 两个真实成员并行、定向消息、独立 Reviewer、人类介入、失败/取消/恢复；本次配置探针不证明这些事项。
- 权限边界、只读审查、逐成员工具域、委派边界的硬执行；不能用提示词测试替代。
- IDE、Web、Cloud、macOS/Linux 真机行为；最低兼容版本尚未建立。
- 打包脚本在优先级调整前已经写出，**保留但未运行/验收**；没有可交付 tgz，没有创建 CI/CD 工作流，没有安装真实用户配置。
- 没有提交、推送、发布、市场上传、远端修改或密钥处理。

## 下一步与停止条件

当前停止扩大实现。下一轮只有在以下问题得到明确答案后才继续：

1. 目标用户确有多 Team 复用需求，愿意在同一个实际任务上比较原生手工配置与 CrewBee 的修改/切换成本。
2. 明确选择“宿主继承权限 + Team 行为指导”产品模式，或找到经过真实验证、可强制逐角色约束的原生机制；不能静默降低现有 Team 契约。
3. 主 session 评估 [integration-requests.md](integration-requests.md) 的最小公共语义需求；本轮不要求立刻修改公共接口。
4. 本文后续“原生用户闭环验证轮次”已获一次有界模型实验授权；其余重启前置条件仍适用。先解决该轮记录的隔离登录/执行阻塞，再完成两个真实成员 + reviewer + 消息 + 取消/恢复，记录原生线程 id 和证据，决定是否优先推进；不重复索取已经给出的实验授权。

若仅生成文件即可满足用户而不需要跨项目 Team 管理，保持原生 Codex 使用方式，适配维持后续研究即可。

## 原生用户闭环验证轮次 2026-11-28

**结论：待验证（隔离登录与执行阻塞），不是“已通过”，也不据此否定 Codex 能力或价值。** 本轮在 B1 范围内实际发起一次原生执行；没有继续建设 GUI、运行时或发布流程。

### 环境、入口与真实结果

- Windows `codex-cli 0.146.0`；独立 `CODEX_HOME`，凭据存储模式 `file`，父会话 `read-only` / `never`。只使用操作系统环境变量白名单，没有读取、复制或传入用户密钥，也未修改真实用户配置。
- 本 chat 作为对话辅助入口：复制公开 General Team 模板至实验新目录，修改 researcher 的 `responsibility_core.objective` 与 `team.policy.yaml` 的 `working_rules`。源目录和宿主目录分开；不是人类已操作的 GUI，也没有声称用户亲自确认了示例值。
- 任务：对本地给定的 `3, 5, 8, 13`，要求 researcher/analyst 原生并行，定向追加求和，再交给独立 editor 审查。预期 count=4、max=13、sum=29，并要求回报实际角色/Team 标记及原生线程证据。
- 原生 CLI 实际返回 `thread.started`（主线程 `01a222e0-0210-78c3-9c2e-ed1194ffba78`）和 `turn.started`，30 秒无后续结果，被实验边界终止：`ETIMEDOUT` / `SIGTERM`。没有收到成员线程、定向消息、审查或模型结果。
- 随后同一隔离根的 `codex login status` 返回 exit 1、`Not logged in`。未登录是确定事实；exec 没有输出认证错误，**超时的直接原因未证实**，不能说已定位为网络或认证故障。没有重复模型尝试、安装或下载。

### G1–G6 验收

| Gate | 判定 | 本轮证据与边界 |
| --- | --- | --- |
| G1 官方接入/真实发现 | **通过（发现层）** | 官方原生目录；v1、再次编辑 v1b、冲突处理后 v2 三个独立项目均由实际 app-server config/read、skills/list 发现 `crewbee-general-team`，返回技能路径精确匹配该版本目录。并不证明自定义角色执行。 |
| G2 复制/定制/保存 | **受限** | 当前对话中的助手完成源资产辅助编辑：两项字段、两组独特标记、独立源/宿主副本均落盘。没有可用 Team GUI 的本轮证据，未验收人类交互易用性/确认步骤。 |
| G3 真实角色执行/并行/交接/独立审查 | **未验证（环境阻塞）** | 已发出真实任务，但只有主线程与 turn 开始事件；无模型结果，不能以生成的角色文件代替实际执行。隔离根未登录，超时直接原因仍未知。 |
| G4 编辑角色和 Team 规则后生效 | **受限** | `CB_ROLE_20261128_V1`→`V1B` 与 `CB_TEAM_20261128_V1`→`V1B` 均进入新投影，源摘要变化；新宿主进程发现正确技能路径。角色读取/执行这些新值未验证。 |
| G5 升级/冲突/回滚 | **受限** | v1 定制与 v2 上游修改同一 objective，显式记录冲突并选择保留用户值；新 v2 目录接受 1.1.0 manifest，原始 policy/角色文本、未知 `x_probe_unknown` 与注释原样保留，模板哈希未变；新回滚目录的所有投影文件与 v1 字节相同。是本 fixture 的显式人工式选择，不是通用合并器；没有真实运行回滚证明。 |
| G6 原生同任务对照 | **受限** | 准备同任务的原生 `AGENTS.md` + 三个任务角色，不需要 CrewBee 源格式或生成步骤；因宿主阻塞没有重复请求。两种方式公共规则均只需改一处，角色内容也各改一处；未测人工耗时、token、交付质量。不能宣称该小任务已有净收益。 |

### 命令与证据

运行 `node scripts/harnesses/codex/loop-experiment.mjs`，脚本成功产出报告（exit 0 表示收集实验结果，不是 G3 通过）。内部模型命令为：

```text
codex --ask-for-approval never exec --json --ephemeral --skip-git-repo-check --sandbox read-only -C <v1-custom/host-project> -
```

输入保存在 `task-prompt.txt`。实验根：`integrations/codex/.artifacts/loops/b1-pe98Qg/`。可审阅证据为 `exec.stdout.jsonl`、`exec.stderr.txt`、`login-status.json`、`conflicts.json`、各源/宿主版本目录、`rollback-host-project`、`native-minimal-control`。原始报告第一次用重复规则的投影副本作为 native control，**不是公平基线**；已保留原记录并在新的[证据摘要](evidence/loop-2026-11-28.json)纠正为原生共享 AGENTS.md，不沿用“原生要改六处”的错误比较。

脚本随后加入 login status 采集与上述原生基线修正，已做语法检查；没有为重跑脚本再次调用模型。独立 login status 结果单独留档。当前公共代码有其他 session 的并行改动，本轮只读取并重新构建自有 bundle；隔离 typecheck、build 和原有 **12/12 测试再次通过**。未改公共层、未提交/推送/发布。

### 实际收益判断与下一步

此小任务原生基线只需公共 AGENTS.md、三个 TOML 与任务提示；CrewBee 需要模板源、两项定制、导出/诊断、原生加载及任务提示，当前还增加转换/检查成本。可见收益是可复用的 Team 组合、源版本与投影追踪；其是否抵消成本需要真实跨任务/项目对照，不在本轮假定成立。

**待用户动作：**若要继续真实闭环，使用 Codex 官方登录在指定隔离测试根完成登录（或指定一个已登录、允许测试且隔离的官方宿主入口）。助手不复制 auth 文件、不读取 token、不自行开通服务。登录后只重试一次有界任务，先确认实际角色 marker，再检验两成员、交接、独立审查及 G4/G5；若仍超时，留存错误并定位环境，不循环重试。

全父会话只读适合这次纯计算实验，但不证明“可写 Executor + 单独只读 Reviewer”的强隔离；严格 Team 的工具/权限差异保持原诊断，不能因将来只读实验成功而标记全功能兼容。
