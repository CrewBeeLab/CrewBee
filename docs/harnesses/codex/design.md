# Codex 用户路径与原型设计

2026-12-15 起，[新版](../../../integrations/codex/plugin/README.md)提供项目持久启用与仅角色安装两种路径。前者在新会话通过项目指令自动请求适用的团队协作，后者仍由用户显式选择运行 Skill。项目文件和安装缓存的生命周期分开。

2026-12-14 继续有限验证。当前新增[按项目启用和委派流程](astra-2026-12-14.md)，用户可在目标项目预览角色文件、批准新增、另开会话选择运行 Skill。插件只负责分发和引导，主会话调用原生工具。已有[隔离 CLI 结果](evidence/cli-2026-12-14.json)，未验收模型、桌面和双向编辑。以下保留先前设计。

**2026-11-29 最新边界：**本机接入、构建、打包、安装、登录预检、模型与 GUI 均暂停；下文 resume 路径只是历史设计，不要求用户登录或执行。静态自审确认当前规范化快照不保留全部未知嵌套字段/注释，新增显式警告，公共 parser 的保留/诊断请求待评估；快照不得作编辑源或升级备份。

2026-11-29 范围收窄：只面向**已有专业 Team 资产与跨项目复用**继续有限验证。单一小任务优先原生 AGENTS.md/角色，本轮没有证实 CrewBee 净收益，不扩 GUI/CD。登录与运行沿 [固定测试根 resume](resume.md)：同一 CODEX_HOME、先 login status、未就绪不启动登录/模型、ready 后最多一次有界请求；不再以重建临时根代替恢复环境。resume 指复用测试环境，不代表已恢复旧子 Agent 会话。

## 当前验证方式：不干扰桌面（2026-11-29）

UI 配置 Team 仍是产品目标；当前用户正在使用电脑，优先通过官方文档、公开源码/API、配置 schema、示例和官方截图/视频分析。资料能确认入口或字段，不等于真实 GUI 保存和执行验收。

当前不使用 computer use 盘点窗口、截图巡查、点击/输入、切换或打开可见窗口，不关闭用户现有窗口。CLI/API 实验保持隔离，子进程使用 `windowsHide: true`；未来 PowerShell 后台帮助进程使用 `-WindowStyle Hidden`。不自动启动可能打开浏览器的登录流程。

**待安排 GUI 验证**（需用户明确安排时间/授权后才操作）：

| 最小操作 | 预期证据 | 当前替代与限制 |
| --- | --- | --- |
| 在指定桌面版本中查看 Skills，选择隔离 fixture 的 Team 入口 | 客户端版本、显示名称、关联源路径与实际选中项 | 已有 CLI 精确路径发现；不证明 GUI 展示/选择 |
| 如果该版本确有官方角色编辑表单，改一项角色值并保存；不存在则记录并走对话辅助 | 实际字段、保存作用域、前后源/投影差异；不能只截表单 | 目前文件/schema 与对话辅助有证据，尚无原生 Team 表单证据 |
| 在获准的只读实验中打开两个成员活动，向指定成员发送调整并停止其中一项 | 线程 id、定向消息接收、状态变化、无误操作其他会话 | 登录/真实执行尚阻塞；文档和进程事件不能替代 GUI 操作 |

先继续静默路径的研究与验证；上述待安排状态不表示 Codex 不支持，也不改变 G1–G6 的既有证据评级。不得为补齐表格而扩大开发或构建独立 GUI。

## 原生 UI 能力与资产往返

2026-11-28 补查。版本证据仅有本机 **Windows CLI 0.146.0**；下表桌面/IDE/Web 按当日官方滚动文档记录，未取得对应安装版本、未做 GUI 操作验收。当前文档不代表这些功能全部存在于 0.146.0。本次没有读取私有数据库或逆向客户端状态。

| 客户端/类型 | 分类与真实入口 | 字段、作用域与保存 | 刷新、导出/回写及验证状态 |
| --- | --- | --- | --- |
| 桌面 GUI | ① Plugins 页搜索/详情/安装；Skills 侧栏浏览；输入框选择插件/技能 | 管理安装/使用入口；不是 Leader、成员、流程或审核策略表单。插件可按目录来源分发，不能据此推断每项设置的落盘文件 | 插件安装后新 chat；技能文件变更官方称自动发现，未出现则重启。只有本轮前序 CLI 技能发现证据，无 GUI 安装验收。[Plugins](https://learn.chatgpt.com/docs/plugins)、[Build skills](https://learn.chatgpt.com/docs/build-skills) |
| 桌面/本地角色 | ② 未找到可核实的单 Agent 创建/编辑 GUI | 官方介绍的是 `.codex/agents` 项目文件或 `~/.codex/agents` 用户文件；字段为 name、description、developer_instructions，可附模型/推理设置。它们是**文件字段，不是已确认的表单字段** | 未查到角色 GUI 导入/导出、双向回写或热刷新契约。原型要求新会话验收角色实际生效，不把刷新假设当事实。[Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents) |
| 桌面 GUI | ③ 未找到完整 Team 编辑器的官方证据 | Team 名称/版本、Leader、成员边、工作流、review gate 没有已确认的原生编辑/保存入口；模型/权限选择器仅调整运行设置 | 不宣称平台绝不存在此能力；目前缺少足够证据，不能列为可用 UI 或双向同步路径 |
| 桌面 GUI + 对话 | ④ 主 chat 中打开 subagent thread；向主 chat 要求调整/停止 | 作用于运行中的任务和线程，不修改 Team 定义；消息内容不是可持久复用的 Team 配置 | 指定线程介入与恢复未真机验收。GUI 观察和对话控制分别记录。[Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents) |
| IDE GUI + 文本编辑 | ①独立技能可选择；②齿轮 → Codex Settings；Open config.toml 是文本编辑；③未确认 Team 编辑器 | 通用 model/reasoning/permissions 等运行配置与编辑器 `chatgpt.*` 设置分层，不能当作角色/Team 表单 | 当前 Plugins 专题明确 IDE 不支持插件，不能用旧发布说明外推；独立技能与插件需区分。配置/角色刷新未实测。[IDE settings](https://learn.chatgpt.com/docs/ide/settings)、[Plugins](https://learn.chatgpt.com/docs/plugins) |
| IDE GUI + 对话 | ④有条件显示的 background-agent 面板，在输入框上方展开状态、停止全部、打开线程 | 运行态；不保存成员关系或 review 策略 | 具体 IDE/扩展版本、可见性和行为均待验收。[Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents) |
| CLI TUI | ① `/plugins`、`/skills`；④ `/subagents`；当前文档 `/agents` 是 command center | 选择/管理插件或运行线程；不是创建自定义角色的表单向导 | 不沿用“/agents 创建 Agent”假设；0.146.0 本轮仅验证 help、config/skills RPC，不宣称这些最新 TUI 入口均实测。[Developer commands](https://learn.chatgpt.com/docs/developer-commands?surface=cli) |
| Web GUI | ①插件目录；④Subagents Active/Done 观察 | 云端运行与账户插件；不是本地 `.crewbee` 文件编辑器 | 不提供已确认的本地 Team 回写；Web 子 Agent 列表不能等价为桌面逐项 steer/stop。Cloud 工程环境另外验收，[Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents) |

**原生迁移并不等于 CrewBee 往返。**官方 [Settings → Import](https://learn.chatgpt.com/docs/import) 支持选取 Claude Code/Claude Cowork/Cursor 的部分资产；CLI `/import` 支持其中部分来源，桌面还有自动更新。没有查到 CrewBee Team 格式是支持来源，也没有反向导出完整 Team 的契约。因此不用“自动更新”推断双向同步，不把原始 Team 伪装成其他宿主资产绕过支持范围。

**官方 UI 扩展候选。**[MCP Apps UI](https://developers.openai.com/plugins/build/chatgpt-ui) 和 [Plugin Extensions](https://developers.openai.com/plugins/build/extensions) 提供嵌入界面、侧栏/会话面板、文件编辑器等入口。若下一阶段确有 Team 编辑需求，优先验证这些官方扩展能否在指定 Codex 客户端读写获授权的项目文件；不能把 ChatGPT 文档当作所有 Codex 客户端兼容保证。未开发或验收 CrewBee 插件 UI；不启动独立 Studio。

## 编辑源与一致性规则（后续实现约束）

1. **唯一编辑源**为用户选定的 CrewBee Team 源目录与注册配置。GUI 若未来可用，也应保存这些源资产；角色 TOML、Leader 技能及规范化 `team.json` 都是生成投影，不作为第二份权威源。
2. **目前单向**：源资产 → loader/validator → 新目录投影。没有官方 CrewBee 导入/导出或反向 writer，不能从角色 prompt 无损重建未知字段、成员关系和 policy。原生 UI 中修改父模型/权限只影响宿主运行配置，不自动回写 Team。
3. **保护用户改动**：receipt 校验能发现生成文件漂移，但不能归并内容。发现变更就停下替换，保留双方文件并展示差异；由用户决定将意图重新应用到源资产，或保留为独立宿主配置。本原型只导出新目录，不声称已有双向合并器。
4. **保护未知字段**：未来编辑器应保留原始 YAML/Markdown 文档及未知键，仅修改已支持字段，不能用当前规范化快照覆写原文件；规范化器可能不保留注释/未知信息。当前没有源文件写回功能。
5. **冲突与版本**：未来保存需比较打开时与保存时的源文件摘要，并检查目标 receipt；版本/摘要变化或同名角色冲突则拒绝静默覆盖，展示差异后选择分支/新 id。不能按“最后保存者”替换别人的修改。尚未实现该保存事务。
6. **刷新边界**：技能自动发现不是角色、权限与运行中子 Agent 热更新承诺。每次投影记录源摘要，在新会话核对实际加载身份/版本；旧运行保持旧版本记录，必要时由用户明确重开。

## 推荐人类路径与现有高级入口

目标顺序是原生 GUI 编辑管理 → 官方 UI 扩展 → 对话辅助创建/审阅 → 文件编辑后备。当前只有发现/运行观察有已核实 GUI 路径；**还没有普通用户可直接使用的 Team 图形编辑流程**。在有限验证期间，优先设计为用户在对话中表达模板、职责、成员与审核需求，由助手修改指定源资产并展示变更供审阅；这属于对话辅助，不标成 GUI，尚未打包成专用创建技能。

下表现有 CLI/文件步骤保留为开发者验证和高级后备入口，不再作为普通用户必须手改 YAML/Markdown 的默认产品路径。

| 阶段 | 真实入口与 CrewBee 行为 | 状态 |
| --- | --- | --- |
| 获取 | 仓库 checkout + 已有 Node 24 依赖；运行隔离 build | 已测；未发布独立包 |
| 发现 Team | CLI `list --global-root ... --project ...`；显式选择 Team id | 已实现 |
| 定制保存 | 沿原有 Team manifest/policy/agent 文件格式，在项目 `.crewbee` 注册源；文件可被用户自己的版本管理保存 | 公共 loader 复用；项目 policy 覆盖实测 |
| 精确加载 | `inspect` 显示选中 id/version、canonical ids、摘要与差异诊断；项目 source 覆盖内置 base | 实测；公共 loader 尚未提供逐文件 provenance |
| 生成 | `export --out NEW_DIRECTORY`，strict 默认失败关闭；显式 guidance 只生成非强制预览 | 实测；不修改当前目录或用户配置 |
| 安装 | 人类先检查报告，再将原生角色置于目标项目 `.codex/agents`，Leader 技能置于 `.agents/skills`；需信任项目 | 待授权的人工操作；原型没有自动覆盖/合并安装器 |
| 选择入口 | 新会话通过 `$crewbee-coding-team` 调用 Team Leader 技能；主会话持有 Owner，成员按 canonical name 调度 | 技能实际发现已测；执行未测 |
| 观察/介入 | CLI `/subagents`；桌面打开子 Agent 线程；向主会话说明应调整/停止的任务 | 官方路径，未做本轮实际操作验收 |
| 审核交付 | 原生独立 Reviewer 接收实际 diff 和证据；Owner 汇总约束、审查结果、检查与未完成事项 | 生成合同中已有指导；没有强制完成状态机 |
| 升级/回滚 | 新目录重生成，核对摘要与 diff；人工保留旧版本，确认后替换自己管理的文件；回滚恢复旧版本并开新会话 | 原型不替用户更新/删除配置；旧运行会话不自动迁移 |

## UI 路径验收（尚未通过）

| 步骤 | 待验收操作与通过判据 | 本轮证据 |
| --- | --- | --- |
| 模板创建/复制 | 从选定模板生成用户自己的源目录/id，原模板不变 | 原型未提供面向用户的创建 GUI/对话流程 |
| 原生 UI 定制 | 若没有已确认 Team 表单，明确不适用；替代为对话修改源资产并展示差异。若采用官方扩展，必须先证实客户端支持与文件授权 | 文档调查，不是 GUI 实测 |
| 保存 | 修改职责/成员/审核策略并保留未知字段；版本冲突时拒绝静默覆盖 | 仅此前 fixture 手工保存 policy 测试通过；不能外推整套 UI 保存 |
| 精确加载 | 新会话核对 Team/Agent ids、源摘要与特定修改实际影响角色 | loader → 生成文件与真实 skill discovery 已测；实际角色运行未测 |
| 再编辑/升级 | 同时加入源定制、生成物手改、未知字段和并发修改；新版本保留源定制，冲突可见，旧版本可恢复 | receipt 漂移/新目录保护已测；UI 回写、合并、升级全链路未测 |

这条验收链不能由现有 12 项测试替代；在它通过前保持有限验证，不提高适配成熟度。

具体原生使用入口依据：[Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents)。用户不需要学习新的常驻服务，但当前人工安装/差异处理成本明显，尚不能认定已自然融入日常流程。

## 生成物

```text
NEW_DIRECTORY/
  .codex/agents/<canonical-id>.toml
  .agents/skills/crewbee-<team-id>/
    SKILL.md
    references/leader.md
    references/team.json
    references/projection.json
  crewbee-codex-receipt.json
```

源资产与运行投影分离。`team.json` 是规范化快照，不是可直接替代原 YAML/Markdown 的 authoring 格式；源资产仍由原 CrewBee loader 读取。摘要基于规范化对象的确定 JSON 序列化，**不是原文件字节哈希或签名**。角色 name 保持 canonical id，不依赖文件 basename 猜测身份。

Team Leader 技能是一条当前主会话入口，不能伪装成宿主的主 Agent 原生选择器；现有上层指令仍有效。多 Team 同时安装时需人工检查角色/技能重名，目前导出器只为单个选定 Team 生成独立目录。

## 强制与指导

`strict` 阻止工具域、权限、模型/依赖、绑定覆盖无法映射的 Team。`guidance` 只允许审阅文件，报告不会消失；涉及这些限制的真实操作仍需解决能力缺口。没有承诺“导出成功即可安全运行全部 Coding Team”。当前已有 Team 全部包含未映射工具/权限，因此 strict 尚无可支持 Team 路径。

父会话权限必须由人类在 Codex 内设置；原型不写 sandbox、approval、provider、MCP 或模型配置，不用扩大父会话权限换取功能。全父会话 read-only 可作为未来纯研究任务的候选，但不能证明逐角色只读与可写成员并存。

## 不扩展项

本轮不新增 GUI、安装器、Launcher、事件数据库或持续运行控制器。先以实际用户任务检验 Team 管理是否比原生手工文件有优势，再决定投入。
