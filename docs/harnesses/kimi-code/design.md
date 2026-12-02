# Kimi Code 用户路径与实现边界

本设计是有限验证切片，正式产品入口尚未加入根 `crewbee` CLI。调研事实与链接见 [research.md](research.md)。

## 本地评审者的高级验证入口

以下是现有实验工具，不是普通用户应先学习的配置方式。面向用户优先采用下文“原生 UI 能力与资产往返”中的已证实界面；尚无 Team 表单时采用对话辅助和差异审阅，文件编辑只作为高级及后备入口。

在仓库根运行：

```sh
node scripts/harnesses/kimi-code/verify.mjs
```

它在 `.artifacts/harnesses/kimi-code/build-<unique>/` 构建独立 `cli.mjs`/`adapter.mjs`，跑测试，再生成四角色插件目录和 ZIP。不安装插件，也不启动模型。需要 Node >=22.19.0、现有仓库依赖和 Python 3。此脚本不执行根 npm build/test/pack。

使用输出中的实际 build 目录替换下列 `<build>`：

```sh
node <build>/cli.mjs list --team-root integrations/kimi-code
node <build>/cli.mjs export --team-dir integrations/kimi-code/example-team --bindings integrations/kimi-code/bindings.json --out <new-existing-parent>/reviewed-plugin
node <build>/cli.mjs verify --directory <new-existing-parent>/reviewed-plugin
```

输出目录必须不存在，父目录必须存在。碰到已有目录即报错，不覆盖、不自动清理。

加载入口启用公共 `strictBody`：正文不能因无二级标题、重复标题等问题静默丢失，任何 load issue 都阻止导出。Team `prompt_projection` 传给公共 renderer（policy 自身配置优先），Leader 职责和 manifest 治理信息进入协作上下文，仍不是机械审批门禁。未知 manifest 扩展只留在源资产并给出诊断，不自动塞入 native 配置；公共 mapper 对部分未知嵌套字段的诊断仍待补齐，不能宣称任意源字段都有 native 效果。源文件原文不由导出器重写。

## 人类完整路径

| 环节 | 人类操作/宿主入口 | CrewBee 行为及限制 |
| --- | --- | --- |
| 安装宿主 | 采用 Kimi 官方安装渠道，`kimi --version` 核对基线 | 本适配不安装或升级用户宿主 |
| 发现 Team | 用户在宿主对话中描述工作场景，让助手读取指定模板目录并展示角色、约束与差异；开发者可用 `list --team-root` | 对话辅助方案，未实现原生 Team gallery；不伪装成结构化 GUI |
| 复制定制 | 让助手把选定模板复制到新的用户资产目录，按自然语言调整；在原生 Changes/diff 界面审阅。高级用户可直接编辑源文件 | 这是一条待真机验收的对话辅助路径；助手只能修改指定源资产，保留未知字段，不修改生成文件 |
| 保存选择 | 保存源文件及独立 bindings.json，显式选 `--team-dir` | 无多来源自动合并；来源语义哈希、Team version、规范身份写入 provenance |
| 预览应用 | 导出新目录，审查 Agent Markdown、诊断和 hashes | unknown 工具、路径权限、严格模型、未知附件等 fail closed；不可宣称全文任意资产无损转换 |
| 安装 Team | Desktop 优先 Settings → Plugins；本地目录输入控件未查明时，使用已文档化 TUI `/plugins install <reviewed-directory>` | GUI 市场/custom source 已有依据，但本地目录控件不能猜测；CLI 和 Desktop 具体共享安装效果待验证 |
| 选择运行 | 新进程 `kimi --agent audit-leader` | 单个 `--agent-file` 不会自动发现同目录的兄弟文件，所以不推荐它作为整 Team 安装替代 |
| 观察介入 | Desktop work bar / Agent-Subagent / 审批卡；Web task panel / 审批；CLI `/tasks` 和 steer | GUI 使用路径优先，但从具名 CLI 会话转到 GUI 后身份及权限是否保持仍待验收 |
| 审查交付 | Owner 将结果交给独立 audit-reviewer，再核验检查结果 | Reviewer 只读工具可机械限制；“先审查再完成”仍是协作约定，不伪称运行时门禁 |
| 续接 | `kimi --session <session-id>`，不加 `--agent` | 不在旧会话换 Team；`/new` 回默认 Agent |
| 更新 | 保留独立旧导出→在源资产合入定制→新目录导出→运行只读重装预检→用户重装→新会话 | 官方本地重装会替换 managed copy。预检发现改动时先保留托管副本，并把可迁移改动合入源资产。旧会话快照不自动迁移 |
| 回滚/卸载 | 用户禁用/移除插件，按需重新安装上一个已审查目录 | 保留原始资产与包；移除原生安装记录不保证删除 managed 文件，不提供强制清理 |

插件是用户级且优先级低于项目/extra/user Agent，运行前应检查是否有同名 Agent。生成器不读取所有用户目录，也不宣称排除了所有遮蔽。`commands/start.md` 只解释新会话入口，绝不把 slash command 注入提示当成切换主 Agent。

## 设计取舍

默认示例采用 Owner 中转，因为普通 native Agent 的返回结果和 parent-owned resume 正好支持它。bindings 的 `communication` 必须显式为 `owner-relay`；要求 peer mailbox 的 Team 会被拒绝，不能静默改架构。保留可扩展边界，但不为假设中的任意拓扑引入服务、数据库或驻留进程。

只读是工具级限制，不限制能读取的文件范围。文件写入分工、跨角色审查、禁止发布等自然语言规则不是 OS 安全边界。`allow`/`ask` 不能写成 native frontmatter 权限规则，用户必须显式选择继承宿主审批；`deny` 对整工具映射为排除。按路径/命令 pattern 不可等价表示，直接拒绝。

## 原生 UI 能力与资产往返

核查日期 2026-11-28；全部为文档/源码证据，**未真机操作**。客户端版本及分项官方链接见 [research.md 的 UI 核查](research.md#原生-ui-补充核查2026-11-28)。选择器、自由文本区、对话生成与结构化 Team editor 分别标注。

| 客户端/界面类型与入口 | 实际可操作字段或对象 | 保存作用域 / 刷新 | 导出回写与本适配选择 |
| --- | --- | --- | --- |
| Desktop 1.5.1 GUI：Settings → Plugins | 插件安装来源、启停、更新、移除；不是成员职责编辑 | 用户插件作用域；local source 安装是 managed copy，源内容变更需重装；具体 GUI 生效提示待验 | 用于分发管理；没有查到把安装后 Agent 编辑写回 CrewBee 的协议，不自动重装覆盖用户定制 |
| Desktop GUI：Settings → Agent & Sessions → Custom instructions | 全局 AGENTS.md 的自由文本 | 当前连接服务器全局；本地/SSH 分开；空闲会话 More → Reload session 或 `/reload` | 官方只承诺写这个文件；不把 Team policy 放全局，不把该区叫作单 Agent/Team 表单 |
| Desktop GUI：Composer model/permission controls | 会话模型、权限模式；不是每个 profile 的持久模型/工具字段 | 会话及宿主设置；主模型切换提示另开/压缩继续/直接继续，具体 Team 绑定未验 | 保持宿主配置独立；不能逆推出 CrewBee 每 Agent model policy |
| Desktop GUI：Changes、File Preview；聊天助手创建 | diff 审阅；Markdown Source/Metadata 是查看；助手可以生成普通源文件 | 本轮设计只让助手写用户指定 Team 源目录；保存后重新导出，新会话应用 | 对话辅助不是 GUI Team 表单；示例命令只是候选路径。通用 Skill 创建已有文档，自动 CrewBee Team 创建仍待试验 |
| Desktop GUI：work bar、右侧 Agent / Subagent、approval cards | 任务状态、输出、运行时长、Agent 模型/推理信息、停止/审批 | 宿主当前会话任务状态，不写 Team 资产；不保证跨客户端实时更新 | 观察/干预独立于资产编辑；未证实 peer 实时消息表单 |
| CLI 2.8.1 TUI：`/plugins`；`--agent` | 插件管理；新会话主 profile 选择 | 用户 managed 插件；主身份会话绑定；重装后用新会话 | 当前验证入口；没有证据支持旧 `/agents` 编辑向导，不当作 GUI |
| Web（CLI 2.8.1）GUI：settings、model picker、task panel、diff | 会话/模型/审批/任务/变更；未查明单 Agent/Team 表单 | 同一服务器配置和会话；`/web` 可从 CLI 交接，具体主身份保持待验 | `/export` 导出会话和日志，不导出可编辑 Team；没有回写机制证据 |
| VS Code（0.10.0 源码基线）GUI：gear → General Config / MCP Servers、消息队列、File Changes | 编辑器设置；MCP command/args/env 或 URL；队列 steer 与差异审阅 | General Config 走 VS Code Settings 的所选范围；MCP 实际保存路径/刷新时机未在所查页明确，不能假定等同 Desktop | MCP 表单不用于 Team；未查到官方 Agent/Team 导入导出。VS Code 文本编辑仅作后备；不得靠 `kimi.environmentVariables` 猜造主 Agent 选择 |

完整 Team 的 Leader、成员增删、协作目标、消息策略、独立审核门槛：上述客户端均**未找到足够官方证据证明有结构化 GUI**，因此相应 GUI 保存字段/路径标为“未确认”，不能用任务看板或 Tower 开关代替。已查插件机制没有可证实的 Team editor 注册入口；本轮不新增 UI 扩展或独立 Studio。

## 编辑源、单向投影与冲突规则

**唯一 Team 编辑源**是用户自行选择并持有的 CrewBee manifest、policy、Agent Profiles 及显式宿主 bindings；普通用户可以通过助手编辑，存储格式不要求其手工编写。原生全局指令、模型/权限 UI 属于宿主设置，和 Team 源并列，不能暗中互相覆盖。

目前的编辑路径是 `源资产 → 生成插件目录 → 宿主 managed copy`。没有实现反向 parser、自动导入或三方合并，也未查到官方 CrewBee 双向协议。官方会话 ZIP 导出不参与同步。`preflight-reinstall` 可以显式核对 managed copy，GUI 设置和同名角色的冲突仍需单独检查。

对于已安装的 Team，保留单独的上一次导出，然后用三个明确目录做只读比较。`--installed-dir` 填 Kimi 公布的托管目录（如 `$KIMI_CODE_HOME/plugins/managed/crewbee-audit-team`）。`--prior-dir` 填实际用于上次安装的独立导出，`--candidate-dir` 填重新导出的候选。三个投影需属于同一 Team。

```sh
node <build>/cli.mjs preflight-reinstall --installed-dir <kimi-managed-directory> --prior-dir <previous-reviewed-export> --candidate-dir <new-reviewed-export>
```

退出 `0` 表示托管副本与旧导出逐文件匹配，输出列出新候选的变更文件。退出 `1` 时保留当前托管副本、旧导出和源码，审核差异、把定制合回源码之后再处理安装。预检不调用 Kimi、不替用户重装；检查后至原生重装之间若目录变化，需要重新跑检查。已实测的重装以相同插件 ID、不同 Team source version 完成，Kimi 清单中的 adapter version 始终为 `0.1.0-preview.1`。

定制保护规则（用户流程约束，尚非自动同步功能）：

1. 初次复制到新源目录，明确 source Team id/version 和已有生成基线。助手先读完整源文件，只对约定字段作局部修改；未知 Team 字段、正文、注释留在原文件，不能把有限投影反序列化后覆盖源。现有 exporter 不写源文件，但对话助手的保真仍须 diff 验收。
2. 全局 Custom instructions 只保存跨项目通用偏好；若用户在那里修改 Team 专属规则，先展示其全局影响和与源的差异，由用户选择迁回源或保持宿主偏好。无自动映射，不直接重写 AGENTS.md。
3. 若用户在生成目录或公开可见的 native Agent 文件中改过内容，保留该版本，暂停替换；比较原始生成基线、当前源和用户改动，明确哪些字段可人工迁回。未知/不可表达字段保留为独立原件并标为未迁移。这个显式导入预览流程是后续设计，本轮没有导入命令；不访问私有数据库。
4. 升级模板采用新目录/新版本候选，先比较“原模板→新模板”和用户源差异，冲突交人处理。当前 `sourceDefinitionSha256` 不是原始文件完整快照，也不是乐观锁；不把它当自动合并依据。保存源原件与此前插件目录用于回滚，禁止用重导出覆盖定制。
5. 同名 profile 可能被 project/user scope 遮蔽：明确检查来源，必要时复制 Team 并换唯一 id，再让 canonical normalizer 重写关系；不以 `override: true` 抢占内置角色。GUI 重命名项目/会话不等于重命名 Team。
6. 导出全新目录并校验；重装是显式配置变更，须先审查定制差异。native GUI 自定义源的具体输入/刷新行为未验时，保留已文档化 TUI 后备路径。应用后开新会话；reload 不是换主 Agent 或自动回写源。

## UI 优先的补充验收路径（尚未执行）

**2026-11-29 执行约束：以下 GUI 步骤均为“待安排 GUI 验证”。** UI 仍是产品使用目标，但当前优先官方文档、公开源码/API、配置 schema、官方示例、截图与视频来确认设计；资料确认不升级为真实 UI 验收。当前不通过 computer use 盘点窗口、截图巡查、点击、输入或抢焦点，不打开/切换可见窗口，也不关闭用户现有窗口。只能通过 GUI 回答的问题须等用户明确安排操作时间/授权。

允许继续不干扰桌面的源码检索、官方接口研究和隔离 CLI 测试；后台帮助进程必须隐藏窗口，不能自动启动浏览器或弹出登录页。宿主、登录缺口与 GUI 时间安排分开记录，不因暂不操作 UI 推断平台不支持。

1. **模板创建/复制**：在宿主对话中选模板，由助手复制到新资产目录，展示 Team/Leader/成员摘要；核对原件保持不变。
2. **可用 UI 定制**：优先使用官方已存在的管理/设置 UI；完整 Team 表单标为不适用，替代为自然语言修改源资产 + Changes/diff 审阅。不得为了通过验收把全局指令文本区称为 Team editor。
3. **保存**：确认保存的是指定源文件；第二次读取核对字段与未知内容。宿主 UI 设置单独记录，不虚构导入。
4. **精确加载**：export 到新目录、检查身份/权限/诊断、原生安装；先在 CLI 具名启动，再通过官方 `/web` 或 Desktop 共享会话路径观察，验证切换客户端后身份仍正确。GUI 入口缺口不以私有参数绕过。
5. **再编辑与升级**：加入一项用户定制和未知 Team 字段，再生成新候选；注入模板变动及同字段冲突，验证源不丢失、冲突被呈现、旧生成目录不被覆盖。原生 copy 有变更则保留并停止替换，不能仅依赖源 hashes 宣称安全。

通过标准包含真实界面操作、保存内容与实际加载一致、升级保留定制，且交互成本低于维护两套文件。现有 21 个测试只证明本地投影部分，不能替代这些 UI 验收。CLI 继续有限验证；Desktop/Web/VS Code 的完整适配继续后续阶段。

### 待安排 GUI 验证的最小操作与证据

仅在用户指定时间和客户端后，对隔离项目执行下列必要步骤；不顺带巡查用户其他窗口。

| Gate / 目的 | 最小人工/获授权 GUI 操作 | 预期证据 |
| --- | --- | --- |
| G1–G2 安装与定制入口 | 确认客户端版本，进入官方 Plugins 入口；若不支持本地目录选择，记录该限制并使用官方后备入口；通过宿主对话修改一项角色要求，在原生 diff 审阅保存 | 真实菜单/控件与可用字段、源文件/宿主副本位置、定制标记；不能把文本预览称为 Team 表单 |
| G3 观察与介入 | 在隔离只读任务中查看两个成员和独立 Reviewer，向 Owner 发一次定向补充并观察状态 | 实际 native id、状态/结果、Owner 交接与 Reviewer 输出；可见看板本身不证明真实并行 |
| G4–G5 重载与定制保留 | 审阅第二次角色/规则改动，按真实刷新入口加载；核对 v2 冲突保留与回滚结果 | 新旧唯一值、实际生效来源/版本、冲突选择、原文/未知字段及定制保留；不得覆盖真实用户配置 |
| G6 交互成本 | 用原生直接方式执行同一最小任务，记录实际操作 | 点击/命令步骤、重复编辑点、维护负担；只统计实际发生的操作 |

若某项可由公开接口或静默 CLI 获得等价执行证据，优先完成该部分，GUI 仅补界面入口与人类操作证据。尚未确认的 Desktop/CLI 会话兼容性分别验收，不相互外推。
