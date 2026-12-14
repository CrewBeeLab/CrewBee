# Cursor 研究记录

检索日期：2026-11-28。优先级判断见 [status.md](status.md)：编辑器/CLI 有限验证，云端后续阶段。

## 官方证据与版本边界

| 来源 | 已核实事实 | 本次用途/边界 |
| --- | --- | --- |
| [Cursor 2.5 changelog](https://prod.cursor.com/changelog/2-5)，发布日期 2026-02-17 | 插件、异步 subagents、子 Agent 继续委派；停止父 Agent 停止子 Agent；`/add-plugin` | 仅是历史能力下界，不宣称全部当前 API 均兼容 2.5 |
| [Subagents](https://cursor.com/docs/subagents) | 项目 `.cursor/agents/` 适用于编辑器、CLI、Cloud；独立上下文；并行/后台；`readonly`、`model`、`is_background`；结果返回父 Agent、ID 恢复 | 实现原生 projection；当前滚动文档没有为每个字段标定最低版本；需记录实际验收 build |
| [Plugins](https://cursor.com/docs/plugins) | Customize 安装管理；local plugins 在 IDE/CLI/self-hosted workers 加载；hosted cloud 只加载账户/团队插件；本地与市场同名可能同时加载；Enterprise 可禁用本地导入 | 不用本机 plugin 安装推断托管云端可用；要求避免重复加载 |
| [Plugin reference](https://cursor.com/docs/reference/plugins) 与 [官方 schema](https://github.com/cursor/plugins/blob/main/schemas/plugin.schema.json) | `.cursor-plugin/plugin.json`；agents/skills 等目录；市场人工审查与仓库提交 | 采用 Cursor-specific 格式；通用 Agent Plugins 仅 skills/MCP 的格式不足以承载本切片 agents |
| [CLI parameters](https://cursor.com/docs/cli/reference/parameters)、[CLI 使用](https://cursor.com/docs/cli/using) | `--plugin-dir`、`--workspace`、`--resume`；Ask/Plan；项目 rules；print 模式与交互审批不同 | 只提供已文档化启动命令，不加入 force/yolo/trust/自动 MCP 批准 |
| [Skills](https://cursor.com/docs/skills) | `/` 选 skill；Custom Mode 可持续保持 skill | 父会话作为 Owner；不用子 Agent 文件冒充父 Agent 角色切换 |
| [Hooks](https://cursor.com/docs/hooks) | `preToolUse` 可过滤 Task/工具；`subagentStart` 可 deny；cloud 支持多种 hooks | hook 是后续硬边界实验方向，当前没有实现/真机证明 agent 身份绑定；不能宣称平台无权限能力 |
| [Cloud Agents](https://cursor.com/docs/cloud-agent) 与 [API endpoints](https://cursor.com/docs/cloud-agent/api/endpoints) | 独立 VM/分支；控制台/API；API follow-up/steer 到父 Agent；父驱动子 Agent 的外部 follow-up 会被拒绝 | 不以 parent API 推断成员任意互发消息；本次不调用云 API、不读取密钥 |

本次本地 PATH 无 `cursor`、`agent`、`cursor-agent`；未得到具体客户端 build，没有官方源码运行或登录测试。官方 schema 仅人工检查使用的字段，不声称完整 JSON Schema 校验器通过。滚动文档引用不是固定 commit 的兼容性承诺。

## 能力矩阵

| 能力 | 编辑器 | CLI | hosted cloud | 本切片 |
| --- | --- | --- | --- | --- |
| 项目 agents | 官方支持 | 官方支持 | 官方支持，从云端可见仓库加载 | 生成并本地解析，未 host load |
| 用户 `~/.cursor/agents/` | 支持 | 文档明确不读取 | 不读取本机目录 | 不作为统一安装方案 |
| local Cursor plugin | 官方有导入/本地目录 | 官方 `--plugin-dir`/local imports | 本机目录不适用 | 打包可用，加载待验收 |
| 并行、后台、结果回父、恢复 | 官方说明 | 项目 subagent 官方适用 | 官方说明 | 合同提示，不重建调度 |
| readonly | 文档字段 | 文档字段 | 文档字段 | 输出正确；实际拒绝写入待验收 |
| 成员任意直连 | 当前本地适配未接入 | 未验证 | parent-driven 子 Agent 不允许外部 steer；Projects 有特定 coordinator/被提及 Agent 消息机制，见下文修正 | 当前切片 `direct-required` 明确失败，不代表全平台无消息能力 |
| 精确工具/目标白名单 | hook 有候选机制 | 需核对运行覆盖 | hook 有支持列表 | 尚未实现；strict 拒绝 |
| 模型映射 | Cursor model id，可因账户回退 | 按 CLI/账户核验 | 按云账户核验 | 显式映射或 inherit，源 provider/fallback 不静默套用 |

## 公共层复用与已知差异

已阅读 README、贡献与发布文档。请求中的 `docs/architecture.md` 不存在，实际架构源位于 `docs/internal/architecture.md`。产品资料只读用于理解定位，没有把私人内容/路径复制进产物。

- `src/agent-teams/filesystem.ts`：`loadTeamDefinitionFromDirectoryWithIssues`。本适配拒绝加载错误/被跳过 agent，避免以不完整 Team 静默生成。
- `canonical-agent-id.ts`、`validation.ts`：复用 ID 重写与完整 Team 校验。
- `src/runtime/team-library-projection.ts`：复用角色/曝光/排序信息；只做一次显式 Team 选择，不修改公共默认 agent。
- `buildAgentPromptDocument`、`buildTeamPromptDocument`、`renderNormalizedPromptDocument`：复用结构化 prompt projection。另带上 manifest 的 mission/scope/workflow/members 与原始 runtime 声明，避免仅留下角色短提示。
- 未使用 OpenCode prompt builder：它内含 OpenCode 的 task 工具与强制边界语义，不能移植后继续宣称相同保证。
- 未调用默认全局 loader：它有 OpenCode 配置根；本切片仅明确输入一个 Team 目录或内置 CodingTeam，不隐式扫描其他宿主，也没有复制公共 parser/schema。

事实：本地资产生命周期测试通过。推断：Team 版本/合同统一可降低复杂任务的重复配置与交接成本。待验证：原生运行是否准确遵循 Team、是否比用户直接维护原生 skills/agents 更有用。由此只做有限验证。

## 原生 UI 补充调查（2026-11-28）

完整入口/字段/作用域/刷新/资产往返矩阵见 [design.md](design.md)。本次是文档调查，没有操作 GUI，没有新建/安装插件或调用模型。

- [Customize 官方概览](https://cursor.com/docs/customize-cursor) 与 [3.9 changelog](https://cursor.com/changelog/page/5) 确认组件统一管理 GUI；不把“管理 subagents”延伸为已确认的所有字段表单。官方 subagent 创建说明仍主要给对话生成文件路径。未确认完整 Team 编辑器及 CrewBee schema 导入导出，不能宣称存在或永久不存在。
- [Agents Window](https://cursor.com/docs/agent/agents-window) 提供并行工作界面；[Projects](https://cursor.com/docs/agent/projects) 更进一步提供 coordinator、worker、Project/Context 组织与 GUI 创建。它是必须比较的原生基线，CrewBee 不能把项目组织/运行看板本身当作新增价值。尚无本轮证据证明可复用 CrewBee Team 的所有编辑字段/往返同步，新增管理 UI 不在本轮范围。
- **修正早期通信结论的作用域**：[Cloud release notes，2026-10-05 周](https://cursor.com/docs/release-notes/cloud-agents) 明确 Project coordinator 可联系被 @ 提及且可访问的 Agent，对方可直接回复；Projects 文档还描述共享 Project 的 coordinator 之间通信。它与 parent-driven subagent 的外部 follow-up 限制同时成立。当前适配仍只实现合同式 owner-relay、拒绝 direct-required，是未接入，不是 Cursor 全端缺少直连。
- UI 字段、热加载和导入导出只有文档明确者才列为事实；未证实的部分标明未知。没有证据支持向 Customize 注入自定义 Team 表单的稳定 API，plugin/MCP 可用不构成该接口存在的证明。

价值结论仍为有限验证/后续阶段：原生 GUI 已承担很多管理工作，CrewBee 增益应聚焦可移植 Team 定义和协作方法；完整 Team 定制的 GUI 缺口和单向投影成本仍需要验证。不要默认让普通用户手改 YAML/Markdown，也不要把对话生成文件叫作图形编辑器。
