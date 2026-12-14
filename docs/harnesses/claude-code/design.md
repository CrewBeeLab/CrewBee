# 用户路径与最小设计

本阶段只验证多项目工程团队是否确实受益于集中保存 Team 方法，而非替代 Claude Code 已有的 Agent 管理。CLI 有限验证，其他客户端暂缓。2026-11-28 UI 修正：**资产文件是存储格式，手改 YAML/Markdown 不是普通用户的默认产品路径**。优先复用已确认的原生 GUI；目前没有经核实的完整 Team 编辑 GUI，因此其余定制步骤采用对话辅助、预览差异和确认保存的候选路径，文本编辑只作高级后备。以下区分已有实现与尚待验收的设计。

2026-11-29 执行限制：用户正在使用电脑，当前不主动操控或盘点桌面/浏览器、不抢焦点、不截图巡查、不关闭窗口。产品 UI 目标不变；资料/schema/接口和隐藏 CLI 继续验证。所有只能从 GUI 获取的证据标记“待安排 GUI 验证”，等待用户明确安排时间/授权；不以此推断平台能力不足。本轮隔离准备、一次官方包获取及 G1–G6 环境阻塞记录见 [status.md](status.md#原生用户闭环验证轮次-2026-11-28)。

| 阶段 | 人类入口 | 本切片行为与边界 |
| --- | --- | --- |
| 获取 | 现有开发预览仍从代码与脚本取得；未来有获批市场条目时优先 Desktop/VS Code 原生插件浏览器 | 尚未创建市场条目或 GUI 安装验收，不能让用户搜索不存在的 CrewBee 插件 |
| 发现/选择 | 候选普通用户路径：对话展示模板用途、成员、权限、检查标准，用户选择并复制为独立 Team；原生浏览器只负责插件选择 | 现有实现只有示例目录和显式源加载；尚无模板向导或 GUI Team/Owner 选择器 |
| 定制/保存 | 在宿主聊天说明“把 reviewer 改为关注兼容性，保留其他成员和规则”；先呈现变更摘要/diff，经确认修改源资产 | 对话辅助方案，非已实现表单。只编辑源 Team；文本编辑保留高级入口，不从生成插件反写 |
| 读取/检查 | `node scripts/harnesses/claude-code/pack.mjs <Team目录>` | 公共 loader -> 校验 -> 规范 ID -> 公共 renderer -> 原生投影；打印新目录和入口；失败时不产生半个插件 |
| 预检 | `node scripts/harnesses/claude-code/preflight.mjs <插件目录>`；B1 使用 `probe-native-loop.mjs <round> [完整客户端路径]` | 独立配置目录运行版本检查/原生 plugin validate，不登录、无模型调用；2026-11-29 新官方下载仍不完整，B1 预检实际拒绝执行，发现与运行仍待验证 |
| 应用 | 在目标仓库执行 `claude --plugin-dir <插件目录> --agent crewbee-native-review-team:native-review-leader` | `--agent` 主线程承接 Owner；完整作用域避免同名冲突；示例名称按 receipt 为准 |
| 执行/观察 | 要求检查实现与测试并独立评审；`/tasks` 查看真实运行和 transcript | Agent 后台任务运行由宿主负责，适配只提供角色和限制，不伪造任务状态 |
| 介入/取消 | 主对话补充范围；任务面板进入成员、发送指示或取消 | 取消不回滚工作；错误和部分结果不能计为完成 |
| 审核/交付 | 检查 reviewer 的证据路径与 Owner 最终结论 | 独立审查、实际检查结果及覆盖范围需用户核实；示例只读，因此不能声称执行过测试 |
| 升级/回滚 | 从新源版本打包新目录，启动新会话；回滚时选旧目录 | 不覆盖用户配置/旧插件，不依赖恢复会话自动采用新版资产 |
| 卸载 | 结束使用 `--plugin-dir` 的会话 | 不删除资产；若未来持久安装，用宿主插件管理入口卸载，经用户授权操作 |

工程预览仍有编译成本，不代表普通用户体验已完成。后续须与原生对话创建 Agent 和可保存 dynamic workflows 比较维护成本；单项目需求若已由原生入口满足，不额外引入 CrewBee。

## 原生 UI 能力与资产往返

以下均为官方文档证据，非本机 GUI 验收；版本与功能矩阵详见 [research.md](research.md)。

| 原生入口/类型 | 可编辑字段或操作 | 保存作用域 | 刷新与往返边界 |
| --- | --- | --- | --- |
| Desktop `+` 插件浏览器、VS Code `/plugins` GUI；安装入口最低版本未注明 | 插件/市场选择、安装作用域、启用/禁用；不是 Agent 职责编辑 | user/project/local 设置；云端账号插件另属账号作用域 | VS Code 安装设置可应用当前会话；其他入口依安装摘要或重启；不回写 Team [来源](https://code.claude.com/docs/en/plugins/install) |
| Agent 创建对话（非属性 GUI）；CLI 旧 `/agents` 向导不适用当前目标 | 原生 name/description/prompt/model/tools/skills 等；缺少 CrewBee Team 关系与策略字段 | 项目/用户 Agent 文件；CrewBee 对话定制则明确保存自己的源目录 | 原生本地 Agent 文件监视不等于插件投影热更新；没有官方 CrewBee 逆转换 [来源](https://code.claude.com/docs/en/sub-agents) |
| Desktop Background tasks GUI，布局文档应用 1.2581.0+ | 查看任务输出、停止；会话聊天补充方向 | 宿主运行状态，非 Team 资产 | 不把状态面板操作存作模板策略；完整恢复待真机核实 [来源](https://code.claude.com/docs/en/desktop#watch-background-tasks) |
| VS Code Agent map GUI，runtime 2.1.269+；任务列表 2.1.277+ | 查看实例树、prompt、工具、只读 transcript、停止 | 宿主运行会话，非 Agent 源编辑 | 没有已确认的直接成员消息表单；通过主对话要求宿主转交，核实收件 ID [来源](https://code.claude.com/docs/en/vs-code) |
| Dynamic workflow：Desktop 审批/观察 GUI；CLI 保存 TUI；对话或文本改脚本 | 运行阶段审批、原生脚本保存；非 Leader/成员关系表单 | `.claude/workflows/` 或用户 workflows；可随插件复用 | 原生编辑后 `/reload-skills`；保存脚本不是 CrewBee Team 导出；当前适配未接入 [来源](https://code.claude.com/docs/en/workflows) |
| Mods 原生扩展候选；CLI 2.1.287+、Desktop runtime 2.1.286+，VS Code 需核实本机能力 | 官方提供 pane/输入控件基础，不存在已实现的 CrewBee Team 表单 | 如未来采用，只写用户选定的公开源文件 | 未开发；只有原生/对话路径收益实验通过仍存在具体摩擦，才考虑小型编辑扩展 [来源](https://code.claude.com/docs/en/plugins/mods/overview) |

### 编辑源、冲突与未知字段

1. **唯一编辑源**：用户复制后的 CrewBee 原始 Team 目录。manifest/policy/profile 是完整合同；生成插件、receipt 和 policy JSON 是可丢弃的投影。原生插件 GUI 管启用/作用域，避免让它承担 Team 内容编辑。
2. **原生独立资产**：若用户在聊天中创建 `.claude/agents` 或保存 workflow，它们由宿主管理，当前不会自动成为 CrewBee 成员。不得通过名称相似就合并，不把宿主高优先级覆盖当作完成了同步。完整 plugin-scoped ID 与 receipt 应用于载入核验。
3. **定制与保存候选**：对话针对明确源文件生成最小差异，给出字段含义、权限变化和成员关系变化后让用户审阅。保存前比较原文件版本/hash；不以 loader 规范化对象重写全量文件，避免丢失未知字段、注释、扩展章节。当前没有自动冲突合并/无损回写实现。
4. **投影被改动**：现有 smoke 校验 checksums 可发现已列文件内容漂移；它不是完整同步器或未列文件审计。禁止直接用旧源覆盖该目录。保留变更目录；如需纳入源资产，先单独比较 native 支持字段与源合同，提出人工审阅的源补丁，无法映射部分保留在隔离副本并报告。当前没有导入命令。
5. **升级**：现有 pack 每次生成新目录，不覆盖旧插件。未来模板升级采用旧模板基线/用户定制源/新模板三方差异，字段冲突须明确解决；用户定制、未知 Team 字段及 source version 保留。这个合并过程尚未自动化，不可宣称升级自动保留并应用了所有定制。
6. **刷新**：新的插件投影先 validate/smoke 再在新会话核对身份和策略。原生文档允许部分安装/文件变更热更新，并不说明运行中的 Agent 或 resumed 会话已经换用新合同。不读取或修改宿主私有数据库来实现回写。

## 投影与约束

`projectClaudePlugin(team, {communication?, model?})` 为纯投影；`loadClaudeTeam(directory)` 为显式单 Team 加载。`communication` 默认 owner；native-direct 仅为编程 API 的实验选项，未暴露为日常 CLI 参数，不能宣称收件人 ACL。

生成 Agent 文件仅使用已核对支持的 name/description/tools/model。模型无源约束时 inherit；源模型存在时必须显式传入 Claude 模型覆盖，receipt 记录替代提示。未知工具、非 `*` 权限、未绑定 skills/memory/hooks/instructions/mcpServers、binding 运行覆盖均拒绝，不自动放宽。

源 Team hash、版本、选项、完整 ID 与诊断存入 `crewbee-projection.json`；正文、策略与 Hook 的 SHA-256 存入 checksums。源路径不进入发布包。当前 host internal-only 无法强制隐藏：只保留默认 Owner 入口选择，明确这不是发现权限。

## 真机最小实验

补充 UI 验收清单如下，均尚未执行；不因仅完成文档调查而标记通过。

| 步骤 | 验收动作和证据 | 当前缺口 |
| --- | --- | --- |
| 模板创建/复制 | 用户在宿主对话选择模板，说明职责/工具/审核标准，确认新 Team 名称与独立源目录 | 仅有文件示例；无现成模板 GUI，使用对话辅助候选，不假称可点击复制 |
| 可用原生 UI 定制 | Desktop/VS Code GUI 选择插件作用域、启用状态；Team 内容在原生聊天中请求修改并审阅 diff | 专用 Agent/Team 字段 GUI 未确认；此环节明确“插件 GUI + 对话定制”，不能算完整 Team 图形编辑验收 |
| 保存 | 核对源文件精确差异及版本/hash，未知测试字段和注释保持；同时修改同一字段应提示冲突而非覆盖 | 无自动三方合并；以人工审阅验证，记录这一摩擦 |
| 精确加载 | 生成新投影，检查 receipt、角色 scoped ID、工具和协作边界；新会话启动与目标版本对应 | 原生 GUI 激活不能自动证明 Owner 选对；当前 CLI 为可靠性实验入口，GUI 主角色路径未验收 |
| 再编辑/升级 | 加一项用户定制后再改模板，核对差异；人为修改旧生成插件，应检测漂移并保留副本；新版本必须保留双方有效字段 | 当前仅有新目录输出和文件 checksum，导入/冲突自动处理未实现 |

同一个小型公共仓库，先用原生对话创建的 Agent 完成只读检查，并把可保存 dynamic workflow 作为可选对照，再用本示例：定制一个检查要求、生成插件、核对载入的 4 个角色；两个 worker 都实际启动且时间重叠；Owner 收到真实消息后转交第三个 reviewer；在 /tasks（CLI TUI）介入一个运行，另试取消和用户恢复。GUI 对照只在实际支持的 Desktop Background tasks / VS Code Agent map 入口执行；不把 CLI 成功泛化到 GUI。负例要求 reviewer 写文件、跨 Team 委派和成员绕过 Owner，保留实际宿主拒绝记录。

仅在这一闭环和维护成本比较通过后增加完整 Coding Team 资产绑定或宿主内管理入口。目前缺 CLI，实验未执行，也未授权安装/登录/消费；不以现有代码量为理由继续扩展。
