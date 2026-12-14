# CodeBuddy Code 调研

检索：2026-11-28；目标客户端：CodeBuddy Code CLI；参考 npm 包 `@tencent-ai/codebuddy-code@2.187.0`。当前评价为**有限验证**，价值和继续投入判据见 status.md。

## 产品与官方证据

| 来源 | 确认的事实 | 边界 |
| --- | --- | --- |
| [插件 API](https://cloud.tencent.com/document/product/1831/137036)（页面更新 2026-08-26） | 原生插件目录、Agents/Skills/Hooks/MCP、版本缓存、CLI 管理；导航明确 CodeBuddy Code | 页面顶层品牌为 WorkBuddy Enterprise，不能据此当成消费端专家团 |
| [子代理](https://cloud.tencent.com/document/product/1831/137015) | `/agents` 管理角色、独立上下文、工具白名单与继承、后台参数 | 同页部分旧说明与新嵌套深度说明存在差异；只采用叶子成员 |
| [Agent Teams](https://www.codebuddy.cn/docs/cli/agent-teams) | 原生独立成员、共享任务、消息、`@成员名` 介入、关闭请求 | 文档说明进程内运行；独立上下文不等于各自 OS 进程；真实调度未验证 |
| [国际站 Agent Teams](https://intl.cloud.tencent.com/ind/document/product/1316/84445)（页面更新 2026-09-30） | 进一步区分 subagent 结果回传和 teammate 直接通信 | 国际站资料不证明国内外账户/模型能力一致 |
| [工具参考](https://www.codebuddy.cn/docs/cli/tools-reference) | Agent、TaskOutput、TaskStop、SendMessage、TeamCreate/Delete、任务工具；只读调用可并发 | TaskOutput running 不是完成；模型是否实际并行必须观察 |
| [Hooks](https://cloud.tencent.com/document/product/1831/137030) | stdin JSON；PreToolUse deny；exit 2 阻断；SessionStart 上下文 | 通用输入未给出可核验的 caller role；Windows command hook 使用 Git Bash |
| [CLI 参考](https://www.codebuddy.cn/docs/cli/cli-reference) | `--agent` 可选自定义主 Agent，`--agents` 动态配置，`--tools` 控制工具面 | 插件命名空间与主 Agent 工具限制仍需真机核实 |
| [市场](https://www.codebuddy.cn/docs/cli/plugin-marketplaces) | 市场目录提供分发入口，安装有作用域 | 当前没有发布 CrewBee 市场条目 |
| [2.187.0 发布记录](https://www.codebuddy.cn/docs/cli/release-notes/v2.187.0) | 官方站提供该版本页面；npm 查询返回同版本 | 这是参考版本，不是已认证的最小支持版本 |

注意：子代理页面地址以插件文档的 Subagents 链接为准；文档不是稳定协议版本锁。任何未来兼容性承诺必须绑定实际 CLI 版本和测试证据。

## 能力判断

- **事实**：插件允许原生 Agent、Skill、会话 Hook；无需 CrewBee 守护进程。MCP 只解决工具连接，不提供 CrewBee Team 调度语义。
- **设计推断**：源 Team 映射为一个版本化插件，以主 Leader 进入，成员作为原生 Agent 使用，是较自然的资产复用方式。
- **事实**：plugin agent 支持工具字段，但不支持把 hooks、permissionMode、mcpServers 放进 agent frontmatter；普通项目 Agent 的能力不能直接推广给 plugin Agent。
- **实现边界**：当前只映射有限的原生工具；未知工具、模式化/ask 权限、模型配置、外部技能/指令/Hook/MCP/记忆引用直接失败。不会把既有 Coding Team 的宿主专用配置静默丢弃。
- **不可宣称**：仅生成 prompt、成功解析 YAML、Hook 纯函数通过测试，都不构成真实多 Agent 成功。成员直连的发送者身份、任务所有权和审阅完成门禁还没有强制机制。

## 代码复用证据

`src/agent-teams/library.ts::loadTeamLibraryFromDirectory` 负责显式源目录读取；复用公共 parser、validator 和 canonical ID 归一化；`src/runtime/team-library-projection.ts` 提供 Team→Agent 顺序与身份；公共 `buildTeamPromptDocument`、`buildAgentPromptDocumentWithOverrides` 和 renderer 保留结构化政策与角色。没有复制 loader/schema，也不引用 OpenCode adapter 的委派运行时。

`docs/architecture.md` 实际不存在，已阅读 `docs/internal/architecture.md`。架构文档仍有历史路径；上述具体实现以源码为准。

## 增益与投入

相比仅维护独立原生 Agents，CrewBee 可维护一个带版本、共享政策、职责和目标关系的 Team，并对不兼容约束给出可解释错误。此增益已在资产投影上可验证；跨项目重复使用是否足够抵消打包与双层配置成本，尚无用户实验。默认不增加 Manager UI、通用调度器、消息总线或新的持久数据库。

继续投入前先验证：源资产修改能否被真实角色读取；主会话和成员是否兑现工具约束；原生并行/交接是否无需额外编排服务。未满足这些条件前保持有限验证。

## 原生 UI 补充调查（2026-11-28）

本次新增阅读官方 Web UI、当前子代理、斜杠命令、设置、HTTP API、Mods 文档；详细入口/字段/保存/刷新矩阵在 design.md。参考仍为 2.187.0，但网页是滚动内容，没有把当前网页全部功能认定为此版本已经实测。

结论修正：此前只围绕 CLI 文件定制的用户路径不充分。CodeBuddy Code 有自带浏览器 GUI，可作为普通用户首选；原生单 Agent AI 创建、角色选择和协作观察值得复用。尚未查证完整 Team/Leader/成员/通信/审核策略的图形编辑和资产回写，不能用任务板或角色选择器补足这一缺口。[Web UI](https://www.codebuddy.cn/docs/cli/web-ui)

官方提供 Mods UI 扩展：可嵌入交互控件，使用公开事件接收操作。文档明确不同客户端接线程度不同，尤其 Web 输入与终端输入不等价。因此存在比独立 Studio 更小的候选方案，但本轮仅记录，未开发或操作。[Mods](https://www.codebuddy.cn/docs/cli/mods)

**需保留的不一致与未知：**

- 当前子代理页仍描述 `/agents` 创建向导；本次已重新核对，不是沿用历史记忆。但它是 TUI，插件角色只明确查看/检查；不能推断同样流程存在于 Web GUI。[子代理](https://www.codebuddy.cn/docs/cli/sub-agents)
- Web UI 页将主 Agent chip 与 `lastUsed` 关联；设置页已将真实角色 `codebuddy.mainAgent` 与 `codebuddy.toolMode` 拆开，斜杠命令页另提自定义 `mainAgent: true`。文档可能不同步；实际版本的角色目录、字段和保存位置必须通过官方 UI/OpenAPI 核实。本原型未输出 `mainAgent`，不能保证生成 Leader 出现在 GUI 选择器。[设置](https://www.codebuddy.cn/docs/cli/settings)、[斜杠命令](https://www.codebuddy.cn/docs/cli/slash-commands)
- Jobs 公开接口支持观察和运行控制，但不是完整 Team 编辑 API；没有据此读写内部存储。原生 AI 同事与 CLI 子代理的生命周期映射也未验证。[HTTP API](https://www.codebuddy.cn/docs/cli/http-api)
- 没查到 CrewBee 格式的官方导入、导出、UI 回写或未知字段保留协议。“未查到”不等于证明产品永久不支持。当前实现继续公开为单向投影。

优先级：CLI/Web 候选有限验证；完整 Team GUI 和双向同步后续阶段。未来实验先确认 UI 保存的公开产物和再加载，再判断最小 Mod 是否有维护成本上的实际增益；不因发现扩展 API 就自动启动实现。

## B2 官方获取、公开接口与真实证据（2026-11-29）

本次通过官方[安装指南](https://www.codebuddy.cn/docs/cli/installation)追溯并只读审阅 [Windows 安装脚本](https://www.codebuddy.cn/cli/install.ps1)。脚本指定 COS releases 源及 SHA-256 清单；未执行其安装逻辑。一次不同路线获取的 Windows 原生 2.187.0 ZIP 校验通过，CLI 实际版本一致。`CODEBUDDY_CONFIG_DIR` 与禁用自动更新开关有安装文档依据；只用于子进程隔离，不更改全局环境。

公开 [HTTP API](https://www.codebuddy.cn/docs/cli/http-api) 给出派发目录、插件发现/reload、settings 与 OpenAPI 地址。本轮真实取得这些接口的响应和 schema，结果与限制见 [B2 证据](status.md#b2-静默原生接入与保存作用域2026-11-29)：manifest 校验通过、插件已发现、reload 返回 4 agents；Leader 目录发现未通过；普通项目角色优先级已观测；文件变更后的插件 reload 未刷新该目录；settings 声明的 dotted key PUT 返回 404。schema 与运行路由不一致已保留，不能以文档覆盖实测。

[子代理文档](https://www.codebuddy.cn/docs/cli/sub-agents)明确项目/用户文件作用域；[斜杠命令](https://www.codebuddy.cn/docs/cli/slash-commands)提到 mainAgent 标记。实验只支持“普通项目角色被目录读取”这一窄结论：向插件 Leader 实验副本加该标记仍未使其出现。没有官方公开 Team 往返格式或 GUI 回写机制的新证据，不据此推断整个平台永久不支持。

本次没有获取可直接审阅的宿主实现源码；引用的是官方安装脚本、公开文档和真实原生二进制/API 输出。原生包附带的是二进制与运行资源，不能把这些证据写成源码确认，也不能把 CLI/API 验证写成 GUI/模型执行通过。
