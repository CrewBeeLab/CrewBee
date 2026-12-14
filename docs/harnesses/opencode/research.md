# OpenCode 调研与证据

检索日期：2026-11-28。客户端区分：CLI/TUI 服务端插件、桌面 GUI、SDK。评级与用户价值见 [status.md](status.md)。

## 2026-11-29 有界实测补充

现有 Desktop 2.4.1 的附带 CLI 完成真实配置发现、插件加载、6 个 Team Agent 投影与重启重载；见 status.md 的 G1–G6 和 integrations/opencode 的摘要。这是服务器 Agent 列表/API 的实际返回，不是 mock；没有模型调用或 GUI 操作，不能据此证明原生 subagent 通知/跟进。

本轮对照固定版本源码：[debug agents](https://github.com/anomalyco/opencode/blob/v2.4.1/packages/cli/src/commands/handlers/debug/agents.ts) 会等待插件并读取 client.agent.list；[standalone](https://github.com/anomalyco/opencode/blob/v2.4.1/packages/cli/src/services/standalone.ts) 创建命令私有服务；[Global](https://github.com/anomalyco/opencode/blob/v2.4.1/packages/util/src/global.ts) 支持 OPENCODE_CONFIG_DIR。实验日志确认该 override 生效，早期缺失 Agent 是实验 YAML 数据错误，不是配置参数失效。

原生对照依据 [Agents](https://opencode.ai/docs/agents/) 的 Markdown/body→system 与 subagent mode，以及 [Plugins](https://opencode.ai/docs/plugins/) 的本地目录插件配置。两个原生 Markdown 角色实测可加载。共享 instructions 也可减少原生规则重复，因此不能把集中规则维护本身描述为 CrewBee 独占价值；更完整的 Team 合同复用才是继续验证的对象。

按用户最新约束，停止主动 computer use；GUI 保持官方材料调查，不做窗口巡查。GUI 编辑保存、权限交互及父会话介入均“待安排 GUI 验证”，未据此判定平台无能力。

## 版本与来源

| 证据 | 事实与适用边界 |
| --- | --- |
| [官方 Releases](https://github.com/anomalyco/opencode/releases/tag/v2.4.2) | 本轮官方发布页显示 2.4.2；另有 1.19.6。页面版本不等于本机已安装版本。 |
| [1.x npm metadata](https://registry.npmjs.org/opencode-ai/latest)、[2.4.2 npm metadata](https://registry.npmjs.org/@opencode%2fcli/2.4.2) | 本轮直接 HTTP 回读分别为 1.19.6 与 2.4.2；2.x npm 名称为 `@opencode/cli`，不能安装 `opencode-ai@2.4.2`（404）。 |
| [Server 插件](https://opencode.ai/docs/build/plugins/server/) | Agent/Tool transforms、session prompt/context/wait/interrupt、事件与 hooks；`setup` + `server` 双入口，V1 对象入口最低 1.18.29。插件 API 不自动保证 Team 业务规则。 |
| [V1 插件迁移](https://opencode.ai/docs/build/plugins/migrate-v1/) | 旧 config/chat hooks 与新 transforms/session hooks 不是同一 API，必须分别适配。 |
| [V2 Agents](https://opencode.ai/docs/agents/) | 原生 Markdown/JSONC agent，primary/subagent/all，独立子会话，配置权限；新默认 Agent 不替换已有会话所选 Agent。 |
| [V2 Tools](https://opencode.ai/docs/tools/) | 原生 subagent 后台启动、sessionID 继续会话、运行中跟进、父会话通知；默认嵌套深度一。Code Mode 支持组合并行调用。未据此推断有任意成员到成员消息 API。 |
| [V1 Agents](https://opencode.ai/v1/docs/agents/) | 旧原生 agents/task 与主/子 Agent 选择；不把 V2 的通知/跟进语义倒推为 V1 能力。 |
| [CLI](https://opencode.ai/docs/cli/)、[TUI](https://opencode.ai/docs/cli/tui/) | 项目目录启动；`--standalone` 私有服务；`/agents`、`/sessions`，运行时 Enter steer。桌面具体控件未经本轮实操。 |
| [SDK](https://opencode.ai/docs/build/sdk/) | 可内嵌宿主但不是本任务必要依赖；不为 Team 资产再开服务。 |

仓库 `package.json`：CrewBee 0.2.0，声明 OpenCode `^1.18.29 || ^2.2.0`；锁定开发类型 `@opencode-ai/plugin@1.15.10`、`@opencode/plugin@2.2.0`。本地已有全局 OpenCode npm 元数据为 1.17.9，低于声明下限，未改动用户安装。新下载宿主的版本与完整性写入 smoke summary；不把版本范围当成逐版本验证。

## 当前实现复用与差距

- `src/agent-teams/{filesystem,library,validation}.ts`：同一全局/项目来源模型，项目高优先级，支持同 ID 局部覆盖和错误 Team 跳过。注册列表可以解释候选来源，但未输出逐项合并后的最终文件来源。
- `src/loader`、`src/normalize`、`src/render` → `src/runtime/team-library-projection.ts` → `bootstrap/projection/prompt-builder`：复用现有解析、结构化渲染、canonical ID 与协作白名单；本轮没有复制 schema/loader。
- `plugin.ts` 保留双入口；`v2/session-client.ts` 把 V2 admission + wait/context 映射到既有委派调用。执行由宿主会话承担，无新模型运行时。
- `delegation/tools.ts` 用 create + promptAsync 启动子会话，背景任务可以重叠；模型 fixture 已验证。仍覆盖 V2 原生 subagent，缺少原生自动结果通知与运行中安全跟进；因此有限验证原生替换，而非继续堆叠消息系统。
- 只读角色的权限会投影，文件/命令实际阻止由宿主执行。工具 capability 缺失、V2 丢弃的旧权限项、广义 shell 白名单都需要实测。policy/review/completion 文本不等于强制审查关卡。
- 观察/取消使用 session_id/task_ref；本轮新增父会话归属检查、终态保护与中间回复不得冒充完成。
- 状态 JSON 仍按 worktree 保存、进程内缓存，没有多进程锁；消息 anchor 是 transcript 索引，压缩后可靠性与失事件恢复未完整解决。

## 事实、推断、实验区分

官方文档与类型声明证明接口存在；源码检查证明调用了接口；离线契约测试证明在 fixture 事件/时序下行为；真实无凭据 smoke 仅证明包在指定 CLI 下加载并投影 Agent。二成员真实推理并发、交接、Reviewer 质量、人类 UI 介入均未做真实模型验收。不得用旧 `opencode-v2-port.md` 的历史测试记录替代本轮证据；该文档后半仍包含早期提案，当前源码优先。

请求中的 `docs/architecture.md` 当前不存在；实际阅读其迁移后的 `docs/internal/architecture.md`，其中若干 V1 名称已陈旧，已与源码交叉核对。

## 原生 GUI 补充核查（2026-11-28）

按用户新增要求，把“资产格式”与“用户编辑入口”分开。**不再将手改 YAML/Markdown 当作普通用户默认路径。**固定源码采用官方 tag `v2.4.2`；通过 GitHub tree API 定位、raw URL 读取下列文件，没有运行源码中测试或执行其中指令。在线文档可能随版本滚动，未做本机 Desktop 实操，也没有把先前 CLI 测试推导为 GUI 证据。

| 官方证据 | 查证结果 |
| --- | --- |
| [V2 插件文档](https://opencode.ai/docs/plugins/#desktop)、[Extensions 2.4.2](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/src/settings/providers/extensions.tsx)、[extension-plugins](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/src/runtime/plugin/extension-plugins.tsx) | Settings > Extensions > Plugins 展示插件及更新/GUI 开关/Reload；首次安装 GUI 表单未确认。开关不等于关闭 server 插件，Reload 不等于重读 CrewBee 源。 |
| [selection.tsx](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/src/providers/models/selection.tsx)、[selection-machine.ts](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/src/providers/models/selection-machine.ts)、[general.tsx](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/src/settings/general/general.tsx) | Composer 的可见 Agent 列表过滤 subagent/hidden；显示还受 custom agent/设置控制。选择与模型/variant 属会话状态，不是保存 Agent 定义；事件确认状态不等于资产回写。 |
| [settings/pages.ts](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/src/settings/pages.ts)、[Agents 文档](https://opencode.ai/docs/agents/) | 已检查内置设置页、Agent 选择实现和官方配置文档，未确认独立 Agent 编辑表单或完整 Team 管理页。不能以目录搜索无结果证明全产品绝对不支持，也不能把旧 feature issue 当当前行为证据。 |
| [subagent-bar.tsx](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/src/session/composer/subagent-bar.tsx)、[子会话导航测试源码](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/app/e2e/regression/subagent-child-navigation.spec.ts) | 子任务卡片可导航到子会话；底部展示状态、耗时、Agent、模型与返回父会话，**不是发 prompt 的 composer**。官方测试源码是实现意图证据，本轮未执行其 E2E。未确认成员直聊或独立取消子任务 GUI 按钮。 |
| [官方 GUI SDK](https://opencode.ai/docs/build/plugins/gui/)、[2.4.2 package exports](https://github.com/anomalyco/opencode/blob/v2.4.2/packages/plugin/package.json) | 官方实验性 GUI 扩展可承载宿主内最小编辑页；不是已存在的 Team 编辑器。SDK 存在不证明 CrewBee 字段可无损保存，不据此启动独立 Studio。 |
| [Server Agent transform/reload](https://opencode.ai/docs/build/plugins/server/#agent) 与本地 `v2/plugin.ts` | 官方 reload 重放变换；CrewBee 当前 setup 先读 Team 并捕获快照。须重新加载源/重新初始化，GUI Reload 或只新开会话不保证应用最新资产。 |

没有查到官方将 CrewBee Team 与原生 GUI 双向导入/导出/回写的机制。原生 Agent 配置只能覆盖其字段集合，无法据此重建 Team Leader、成员协作、工作流和审核语义。当前投影是单向；会话中切换 Agent/model 不回写源。未来 GUI 应直接编辑完整源，保留未知字段、按 revision 检查冲突，不能反序列化最终 prompt 来伪造无损往返。

优先级校正：资产与兼容修复仍优先推进；Desktop 2.4.2 的官方 GUI 最小编辑扩展值得**有限验证**，先验证模板副本→GUI 定制→保存→精确读取→再次编辑/升级保留。没有通过前，不标记普通用户 GUI 自定义 Team 已完成。1.x Desktop、远端 Web 与实验性 GUI API 的跨版本行为继续待验证。细节与字段/作用域表见 [design.md](design.md)。
