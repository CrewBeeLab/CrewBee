# DeepSeek Harness 调研与价值判断

调研日期：2026-11-28；原生实验更新于 2026-11-29。最初为只读官方调研，后来已在隔离 CLI/Web 中真实加载插件/preset（无登录、GUI 操作或模型对话）。优先级结论为 **有限验证 / 待验证**，详见 [status.md](status.md) 最新轮次。

## 版本与来源

官方仓库默认分支为 `master`（`main` 文档地址返回 404）。通过 GitHub commit API 固定到 `841f76d3c51966375ebed9b25512ebce4ac02079`。该提交根包及 CLI manifest 标识 `0.2.3-alpha.3`；后续实验已通过官方 registry 元数据及真实 CLI `--version` 独立核实同一发布版本。官方 README 仍称 developer preview，明确存在破坏性变更。

本轮固定源码来源：

- [README / developer preview](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/README.md)
- [架构与 profile/bundle 层叠](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/docs/architecture.md)
- [子 Agent API 与生命周期](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/docs/subsystems/subagent.md)
- [System Prompt](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/docs/subsystems/system-prompt.md)
- [Agent preset registry](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/preset/agent-preset-registry/README.md)
- [工具 registry / restrict / guard](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/core/tools/README.md)
- [原生 Team task board](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/team/agent-team/README.md)
- [preset 人类界面](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/client/ui-agent-preset/README.md)
- [Plugin Manager](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/boot/plugin-manager/README.md)
- [CLI manifest](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/apps/cli/package.json)

研究下载副本仅位于被忽略的宿主 `.artifacts` 子目录；交付文档引用官方固定提交，不依赖下载目录进入 Git。

## 原生基线与增益

DSH 用户无需 CrewBee 就能创建 preset、使用 Creator 制作 bundle、启动 fresh/fork 子 Agent、直接发消息、冷恢复以及使用持久化共享任务板。2026-11-28 GUI 补查：Web root Session 的 model/reasoning 菜单在客户端文档中为 **Agent teamwork → Enable agent teamwork**，底层 service README 同提交仍写 **Use Agent Teams**；实际文案需真机核对。任务板的 compare-and-set 领取/完成操作由 Agent 工具提供，**GUI 只读**，并不是完整 Team 编辑器。多个成员仍共享 checkout，原生 Team 不等于自动 worktree 隔离。

因此，仅证明插件加载、提示词投影、多 Agent 或任务板可用，不能证明 CrewBee 有增益。值得验证的场景限于：已有 CrewBee 资产、希望跨宿主复用专项领域方法的用户。新增价值候选是复用人类维护的 Team YAML/Markdown、协作白名单运行检查、不可静默丢失的权限映射和可追踪的 Team revision。当前测试已证明本地资产修改改变投影与许可行为；维护成本优势、真实宿主执行正确性尚未证明。

## 能力判断

| 能力 | 官方源码事实 | 本轮原型 / 未确定项 |
| --- | --- | --- |
| 用户 preset | declarative plugin rows；Web 选择器和只读配置查看；Creator authoring | 为每个角色生成 preset；所有角色会显示，缺少只显示 Leader 的原生映射验证 |
| Prompt | scoped section、排序、注册释放、literal interpolation 开关 | 注册独立 Team section，`interpolate:false`；保留原生系统部分 |
| 并行与身份 | `spawn` 支持独立 preset，fresh child；durable Session 与 activation 分离 | 薄层调用 `startActivation`，不等待子结果再启动下一个；仅模拟验证 |
| 通信 | `sendMessage` 同树跨分支；running steer，inactive cold resume | Owner 模式或显式角色 edge 直连；查原生 preset 与树成员，不信任模型自报身份 |
| 取消/恢复 | `interrupt` 要求 exact ancestor；activation `dispose`；历史 preset 缺失时恢复拒绝 | 传递信号、祖先权限；插件关闭释放未结束的已启动 activation；冷恢复依赖原生服务 |
| 权限 | `restrict` 隐藏继承工具；`guard` 单调拒绝；preset 非 sandbox | 只接受 read/glob/grep、全工具 allow/deny；guard 拦截写入、shell 和原生任意委派入口 |
| 完成/review | 原生 result/任务状态与对话记录 | 独立 Reviewer 是角色与交接约定；没有强制 review 完成门禁，不能宣称交付已经审核 |
| 模型、skills、MCP | 宿主具有相关插件与服务 | 本轮没有可靠字段转换，遇到显式配置报错，不继承后宣称已应用 |

**支持范围不可外推**：Web 是实验目标；Desktop 有独立 bundled runtime/profile 和版本耦合，未验证；SDK/ACP/headless 有启动和工具组合差异，暂缓。

## 公共复用与环境证据

- 读取了根 README、贡献及发布文档、Team 文件加载器、canonical ID、校验器、normalizer/renderer、runtime projection 与 OpenCode 相邻实现。
- 本地 `docs/architecture.md` 不存在，已确认而未补造。未发现本工作目录及其祖先额外 AGENTS.md；遵循用户提供的 AGENTS 约束和 harness 协作约定。
- `loadTeamDefinitionFromDirectoryWithIssues` + `normalizeTeamAgentIds` + `validateTeamDefinition` 保留统一资产语义；直接选择一个 Team 目录避免误读 OpenCode 用户配置。
- `buildTeamPromptDocument` / `buildAgentPromptDocumentWithOverrides` / `renderNormalizedPromptDocument` 复用既有渲染。没有复制公共 loader 或 schema，也未改公共文件。
- 宿主要求 Node `^24.22.3 || >=26.13.1`；默认 PATH 的 Node 为 v24.13.1。后续发现并实际复用现有 Codex bundled Node **v24.22.3**，隔离官方 DSH **0.2.3-alpha.3** 已成功启动。无需用户升级 Node；完整包管理安装被实验时限停止，不能外推所有可选组件已齐全。
- 个人产品资料只用于理解定位，未复制到代码、产物或文档。

## 有限验证判据与结论

已通过：同一源资产经公共逻辑产生可重现的 revision；独立修改产生新 revision；不可映射的配置拒绝；并行控制路径不串行等待结果；调用边界与生命周期的契约测试。

未通过验收的项目：真实 Cordis scope/tool schema/Loader 兼容性、真实 preset 激活、真实两个成员并行、用户 UI 介入、断线与进程重启恢复、模型调用成本、端到端独立 review。将源码结构契约声明为这些验收成功会夸大证据。

本轮停止扩展。下一阶段应先解决真实无凭据加载和“同等原生体验下是否减少资产维护成本”，而不是补齐发布清单。

上述为初始研究结论。2026-11-29 的真实无模型实验已验证官方 CLI overlay 发现及四个 preset mount，并修复搜索插件必填配置与输出 schema 两处适配缺陷；`configEditor` 高优先级冲突拒绝也已实际观察。仍未验证 GUI 定制、成功 source 回写、模型成员并行/review、用户升级保真或原生同任务收益。证据见 [原生实验摘要](evidence/native-round-2026-11-28.json)。

## 2026-11-28：原生 GUI 专项补查

新增核对了固定提交的 ui-plugin-manager、ui-plugin-market、ui-agent-preset、ui-model-selection、ui-settings-subagent、ui-agent-team、ui-subagent、settings、config-editor 文档，并检查 config-editor 的 current-config 回调源码。具体入口、字段、保存作用域、刷新机制和固定链接集中于 [design.md 的原生 UI 能力与资产往返表](design.md)。

- 事实：插件发现/安装、preset 选择、运行会话观察与人工输入/Stop 有 GUI。preset 的 View configuration 为只读；Creator 为对话生成；Shared tasks 仅查看。未查到完整 Team/Leader/角色/通信/review 策略编辑器。
- 事实：官方 `plugins.bundle.config` / `plugins.row.config` 可承载自有表单；settings 支持 volatile 字段与 revision 检查，configEditor 支持 profile 配置保存/重组。仅声明 schema 不会得到现成 GUI；官方尚无 shipped 自动表单客户端。nested Include 不能通过 active-profile forms 编辑。
- 推断：最自然的后续补充是 Plugins 页面内的小型 Team 表单，而不是独立 Studio。但需要新的 root source Config、client 组件和 source/projection 一致性机制，当前原型没有这些能力，不能将其视为低成本已完成接入。
- 单向限制：现有 CrewBee source → bundle，没有官方 CrewBee 反向导入/回写协议；只读 YAML/安装 spec 不能还原完整资产。未来 UI 管理副本与文件导入源必须分清，未知字段/冲突/升级保留需专门验收。
- 判断：Web 维持有限验证；Desktop/SDK/ACP 继续后续阶段。CLI 资产编辑只作为高级后备，普通用户 GUI 定制闭环仍未交付。本轮仅改文档，未做 GUI 真机测试或扩大开发。
