# 用户路径与最小设计

状态：有限验证；当前提供研究/独立审查 Team，未把现有完整 Coding Team 宣称为兼容。

## 当前执行限制（2026-11-29）

UI 配置 Team 仍是产品目标；本节约束当前验证方式，不改变原生能力判定。用户正在使用电脑，现阶段不主动操控桌面/浏览器、不抢焦点、不点击输入、不打开或切换可见窗口，也不通过 computer use 盘点窗口、截图巡查或关闭用户窗口。文中的 GUI/TUI 操作路径不是当前执行授权。

优先使用官方文档、公开源码/API、配置 schema、示例及已有公开截图/视频；这些属于资料证据，不能替代真实 UI 验收。可继续在无可见窗口的进程中进行文本检索、静默 CLI 和独占目录隔离测试；如需启动后台帮助进程，必须隐藏窗口。任何可能唤起浏览器、登录页、IDE 或可见终端的命令也遵守此限制。

| 待验项目 | 当前状态与最小操作（仅在用户安排时间并授权后） | 预期证据 |
| --- | --- | --- |
| G2/G4 Companion GUI 源资产定制 | **待安排 GUI 验证**；使用独立测试工作区/编辑器 profile，普通作者会话只改一个 reviewer 职责标记和一条 Team 规则，在 diff 中审阅接受 | 实际客户端版本、入口与接受结果；源文件前后差异、未知字段/原模板未变；随后以静默 CLI 核对投影。截图或生成文本本身不足以证明加载执行 |
| G2/G3 `/agents config` 的可见 TUI | **待安排 GUI 验证（可见终端交互）**；在隔离配置根把 reviewer Max Turns 改为 7，明确作用域，关闭后重新打开表单 | 真实保存的对应 override 子树、再次打开的值、源资产哈希未变；再通过宿主执行证据确认有效参数，不仅看表单 |
| G5 升级/回滚后的偏好与冲突 | **待安排 GUI 验证**；沿用同一测试根，先展示 v1 用户定制与 v2 默认差异，用户确认保留，再重载和回滚 | 各版本/来源、冲突选择记录、TUI 有效值及源原文/未知字段哈希；验证不静默覆盖，不操作真实用户配置 |

G1 的版本/发现检查、G3 的非交互成员运行、G4/G5 的可脚本化加载检查可在客户端及授权具备后静默推进；若某入口只能使用可见 UI，则转入上述待安排项目，不绕过用户限制。G6 的步骤/易用性对照随实际 UI 时段补齐。当前客户端缺失与 GUI 时间未安排是不同限制；不因这两者推断平台不支持或任务没有价值。

| 用户动作 | 实际入口 | CrewBee 行为与成本 |
| --- | --- | --- |
| 发现 | 官方 Gallery / `/extensions explore`；CrewBee 当前示例位于仓库 TEAM.md | Gallery 是扩展发现 GUI，CrewBee 尚未上架 |
| 创建/复制与结构定制 | 优先在普通 Gemini 作者会话描述需求，让 Agent 对模板副本提出修改；配合 Companion diff 审阅（设计路径，未真机验收） | 明确源目录、保留未知字段；这不是原生 Team 向导。手工 YAML/Markdown 仅高级/后备入口 |
| 单成员运行参数 | `/agents config research-reviewer` 等原生 TUI 表单 | 自动保存到宿主 overrides，保留为独立偏好层，不冒称回写 Team |
| 检查 | `cli.mjs check --team-dir <path> --communication owner-relay` | 调用既有 loader/normalize/validate/render；只选择明确目录，避免隐式优先级 |
| 生成 | `cli.mjs project` 或已写出的 `pack`，输出新目录 | 输出已有即拒绝；报告 Team/adapter/host 版本、canonical IDs、内容摘要，逐文件 SHA-256 |
| 安装 | `0.71.1` 原生 `/extensions install <目录>`；外部终端命令同样可用，阅读宿主确认 | 源码已核实交互入口，未真机安装；无自建安装 GUI |
| 选用 | `gemini --extensions crewbee-research-team`，新会话 | 一会话仅一支 CrewBee Team，主会话加载 Leader；不能把几个 Extension 同时加载当作 Team 切换 |
| 核对读取 | `/extensions list`、`/agents list`、`/memory show` | 确认上下文、成员和来源；同名 Agent 存在覆盖风险，必须排查，不能从通用文档推断优先级 |
| 执行 | `/crewbee:research-team <task>` 或直接自然语言 | Owner 判断工作是否需要分工；独立问题同批 invoke_agent，依赖工作等待 |
| 观察/介入 | 原生工具输出、审批、主会话补充约束；默认 `Ctrl+C` 取消当前请求，`Esc` 关闭对话框/当前焦点 | 沿用宿主交互；取消传播待验，不声称有成员消息 GUI |
| 审查/交付 | Owner 交结果给 Reviewer，再汇总 | 保留证据、风险、检查与未验证部分；未做强制状态机 |
| 升级/回滚 | 新版本投影到新目录，核对差异后用宿主安装/更新/卸载 | 保留旧包和源资产；重启新会话，避免旧上下文混用 |

更多完整命令见 [集成说明](../../../integrations/gemini-cli/README.md)。单目录选择不代表已实现全局/项目 Team 注册表的优先级；后者待公共层统一决定。

硬边界：未知工具、模式权限、非 Gemini 模型/回退、skills/MCP/memory/hooks/instructions 引用、边级 runtime/output override 会报错。成员协作边需要明确 `owner-relay`；需要原生直连则失败。主会话模型通过宿主 `/model` 选择，适配器不暗中替换。

主会话工具由 Hook 限制，成员由原生 `tools` 限制；ask/deny 交给 Policy。Hook 关闭、错误恢复行为、用户更高优先级配置仍影响最终执行，因此不能宣称防对抗隔离。当前只读样例最能检验价值，不扩展通用运行时。

## 原生 UI 能力与资产往返

2026-11-28 复核。所有条目均为**官方文档/源码核查，未真机 UI 验收**。来源缩写：[Commands](https://geminicli.com/docs/reference/commands/)、[Extensions 源码](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/cli/src/ui/commands/extensionsCommand.ts)、[Agent 表单](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/cli/src/ui/components/AgentConfigDialog.tsx)、[保存刷新](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/cli/src/ui/components/DialogManager.tsx)、[Companion manifest](https://github.com/google-gemini/gemini-cli/blob/v0.71.1/packages/vscode-ide-companion/package.json)。

| 客户端/类别 | 真实入口与可编辑字段 | 保存位置/作用域 | 刷新、复用及单向限制 |
| --- | --- | --- | --- |
| 官方 Gallery，滚动网站；①发现 GUI | 搜索/详情/复制安装命令；CLI `/extensions explore` 打开网站 | 浏览页面不创建 Team 或本地配置 | 仅发现扩展；无 Team 定制导出。来源：[Gallery](https://geminicli.com/extensions/) |
| CLI 0.71.1；①安装/选择 TUI/命令 | `/extensions install <path>`、list、enable/disable、config；`gemini --extensions <name>` 指定加载 | 安装内容在用户 `.gemini/extensions`；启用状态与设置可有 user/workspace/session 等命令支持的作用域，不能混为 Team 编辑字段 | `/extensions reload <name>`（alias restart）重启扩展并刷新 Agent/Skills；本适配升级仍采用新会话，避免旧上下文残留。来源：Extensions 源码 |
| Companion 0.71.1 preview；①安装 GUI | VS Code Extensions 搜索 Gemini CLI Companion；Command Palette → Gemini CLI: Run；CLI `/ide enable` 连接 | VS Code 扩展管理作用域；具体 profile/远程工作区部署未验；CLI Team 内容仍由 Extension 管理 | Run 打开终端，不是 Team 选择器。VS Code manifest 要求 `^1.99.0`；其他版本未验 |
| CLI 0.71.1；②已存在单 Agent 的 TUI 参数表单 | `/agents config <name>`：Enabled、Model、Temperature、Top P、Top K、Max Output Tokens、Max Time、Max Turns | 默认 User；选择 User/Workspace 等可写作用域后逐字段自动保存 `agents.overrides.<canonical-id>` 到 `~/.gemini/settings.json` 或项目 `.gemini/settings.json`；系统设置按宿主管理 | onSave 自动 registry.reload；独立于 agents Markdown。没有创建、职责、prompt、tools、Skills 表单；不回写 CrewBee。来源：Agent 表单/保存刷新 |
| CLI 0.71.1；②创建/职责编辑，③完整 Team | 未发现原生 GUI/TUI Team 创建器；`/agents` 默认仅列表，没有 create 向导 | 建议用普通作者会话生成/修改源资产副本；Leader、成员、协作边、策略仍存 CrewBee 原始文件 | 对话生成文件不等于结构化编辑器；没有已核实的 Team 导入导出接口。主会话 Leader 也不是 `/agents config` 可编辑的子 Agent |
| Companion 0.71.1；②③修改的 GUI 审阅 | 对话提出源文件更改后，diff 界面可编辑，Accept Diff/Close Diff Editor 接受或拒绝 | 接受后保存实际源文件；不是独立数据库；普通文本编辑仍属后备能力 | 不注册 Team GUI schema、不自动运行 CrewBee 投影；需显式 check/project。来源：Companion manifest 与官方 IDE 文档 |
| CLI 0.71.1 + Companion；④运行观察/介入 | CLI 活动/工具结果与审批，普通消息改变任务约束；GUI diff 审查改动 | 原生会话状态由宿主管理，不通过私有存储同步 Team | 未证明完整并行任务 GUI、成员消息、单成员取消恢复；Ctrl+C 停止当前请求，不承诺单成员取消。仅观察界面不等于 Team 编辑器 |
| JetBrains/Zed ACP；①安装 GUI 候选 | 官方资料确认 Registry 可发现 Gemini CLI；本轮未固定 IDE 版本/菜单 | 其存储、刷新与子 Agent 参数 UI 未核实 | 列后续阶段；不把 ACP Agent 安装当作完整 Team 管理。来源：[IDE Integration](https://geminicli.com/docs/ide-integration/) |

这里“UI 优先”具体落为：已存在成员的可配置参数优先用官方 TUI；整体 Team 方法的定制优先用对话辅助，能接 Companion 时用 GUI diff 确认。没有已证实的宿主 Team GUI 扩展槽位，故不新增 Studio、不编造表单；终端表单的外观与易用性也未经过人类评估。

## 编辑源、宿主偏好与冲突约定

以下区分**已实现行为**和**待验设计**，不把流程要求误写成同步功能。

1. **Team 编辑源**：用户复制的 CrewBee manifest/policy/profile 原文件；包含结构、职责、协作边、审核策略和额外字段。生成 `GEMINI.md`、`agents/*.md`、Hook/Policy 只是投影。当前实现只读源文件并拒绝覆盖已有输出，未提供反向导入。
2. **宿主偏好源**：`/agents config` 写出的公开 `agents.overrides`，作为机器/工作区运行参数层独立保留。当前适配器不读取或更改该层。因此 `sourceDigest` 只描述 Team，不是实际运行配置的完整指纹；分享 Extension 也不会携带用户的 TUI 定制。宿主应用 override 后，实际模型/限额可与 Team 投影不同，必须向使用者说明。
3. **结构定制路径（待验）**：在没有启用只读 CrewBee Extension 的普通作者会话中，给出模板和新源目录，描述想要的 Leader/成员/协作/审核要求；让 Agent 只提出相关文件的差异。用户通过 Companion diff 审阅接受，再运行现有 check/project。不能在本示例只读 Team 中要求写源文件；也不能把普通对话辅助称为已经实现的 CrewBee 创建向导。
4. **未知字段保留**：源文件只做经审阅的局部修改，禁止用运行投影反生成并覆盖原文件；未识别 Team 字段留在源资产，未支持的运行字段仍按现有校验报错。当前解析器不构成无损 round-trip serializer，不能承诺生成包涵盖原始文件的全部扩展字段、注释和排版。
5. **运行偏好可迁移性（待实现）**：若用户要共享 UI 定制，应仅在明确授权后读取公开 settings 的对应 Agent 子树，展示字段与作用域差异；不扫描或导出整份可能含敏感配置的 settings。没有官方 Team 回写 API，当前也没有 `import-overrides` 命令。支持的模型/temperature 可经人工或对话辅助确认后局部写回源资产；Top P 等当前适配不支持的字段继续留作宿主偏好，不强行转换或丢弃。
6. **再编辑/升级（待验流程）**：保留源资产和原包，在新目录生成；人工对照已记录源版本/digest、当前源、升级模板，审阅三方差异。安装目录若曾被直接修改，先与 `crewbee-files.json` 比对并保存差异，不能覆盖后再提醒。当前已有校验清单但没有自动 drift 扫描/三方合并器；发现不一致就停止安装，回到源资产处理。
7. **冲突**：稳定 canonical ID 的原生 overrides 理应继续作用于新定义（源码推断，未实测）；改名不能自动迁移旧 override，需用户确认新旧映射。重名定义、同一参数在源资产及宿主 UI 同时修改、Workspace/User 覆盖不一致时，展示来源与有效值，由用户选择保留偏好或更新共享默认。未做冲突检测前，禁止宣称升级能无损保留全部定制。

## 补充验收路径（未执行）

| 步骤 | 操作与成功证据 | 当前状态 |
| --- | --- | --- |
| 模板创建/复制 | 普通作者会话提出新 Team 副本，核对原模板未变、未知测试字段仍在 | 之前 Node 测试验证过复制再加载；对话和 GUI 创建未验 |
| 可用原生 UI 定制 | Companion diff 接受一个职责修改；已加载成员在 `/agents config` 改 Model 或 Max Turns，明确 User/Workspace | 官方入口已核查；无完整 Team GUI，此环明确使用 GUI diff + TUI，而非伪造表单 |
| 保存 | 源职责变更在原文件；运行偏好只出现在指定 settings 子树，两个来源分别记录 | 未真机验收，不读取用户配置 |
| 精确加载 | 源文件经 check/project；安装/重载后核对成员、上下文及 TUI 生效值；确认 overlay 优先级 | 本地源→投影测试已有，宿主实际加载/有效值未验 |
| 再编辑/升级 | 同 ID 新投影、旧覆盖值仍可见；制造源和宿主同字段冲突、ID 改名、投影被改三种情况，确认先审阅再安装且不丢数据 | 尚未实现自动检测；当前人工路径也待验，不能作为已完成验收 |

继续保持有限验证。只有上述实际路径证明普通用户无需手写资产文件也能完成定制，并能理解与保留偏好层，才考虑扩展产品投入。
