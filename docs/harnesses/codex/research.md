# Codex 调研与价值边界

检索日期：2026-11-28；本机 Windows CLI：`codex-cli 0.146.0`；桌面应用版本未独立读取，不以 CLI 版本代替。结论：**有限验证**，详见 [status.md](status.md)。

## 官方证据

| 来源 | 本轮使用的事实 | 对适配的含义 |
| --- | --- | --- |
| [Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents) | 本地客户端支持自定义 TOML Agent、并行子 Agent；文件使用 name/description/developer_instructions；父会话权限由子 Agent 继承 | 使用原生角色与父会话；不能在角色文件中承诺独立 read-only sandbox |
| [Hooks](https://learn.chatgpt.com/docs/hooks) | 项目/用户 hooks，含工具和生命周期事件；非托管 hook 需信任审查 | 可能支持后续机械检查，但本轮未证明 hook 能可靠关联角色、完整覆盖工具及恢复路径；不据此宣称可强制 Team 图 |
| [Package your plugin](https://developers.openai.com/plugins/build/plugins) | 根 plugin.json 的 portable 格式，技能与 MCP 打包，旧 .codex-plugin 格式兼容；本地市场与公开目录区分 | 适合分发入口与资产；不是 OpenCode in-process config hook；未发现能自动安装项目自定义角色的保证 |
| [Configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference) | 作为手册交叉索引；本轮 schema/具体字段以对应主题文档与实际客户端响应为准 | 不把历史 agents.<role>.config_file 假定为新设计的唯一入口 |

按 openai-docs 技能获取当前官方 manual，并阅读上述对应章节、实际页面；旧 `docs/internal/codex-adapter-research.md` 仅作线索。历史建议中用角色 `sandbox_mode` 建立权限隔离的设想与当前 Subagents 文档不符，本轮不沿用。

**文档与客户端差异：**插件文档仍建议用桌面安装测试本地插件；本机 `codex plugin --help` 已列出 add/remove。此次只确认 help，未运行插件安装；不把命令出现等同于所有平台安装可用。

## 原生基线、增益与成本

只用 Codex：团队可以手写 AGENTS.md、技能、角色 TOML，主 Agent 原生调度并展示子 Agent 活动。CrewBee 的增益必须是**可维护的 Team 资产组合与切换**：统一源定义、项目覆盖、角色规范标识、政策投影、变化摘要与产物校验。已经验证定制 policy 经公共 loader 进入生成角色，并改变 source digest；尚未验证节省人类维护时间或提高真实交付质量。

对只需一两个角色的用户，没有足够理由增加转换步骤。对已有跨项目/跨宿主 Team 资产的用户，转换成本可能合理；权限/工具/模型差异目前仍需要人工审查，因此不作普遍推荐。

## 按客户端判断

| 客户端 | 机制/本轮证据 | 优先级 |
| --- | --- | --- |
| Windows CLI 0.146.0 | 原生目录和技能发现已做无模型真机探针；自定义角色实际 spawn 未测 | 有限验证 |
| 桌面本地 | 官方角色/技能入口可用；本次应用暴露的 collaboration/thread 工具仅证明本环境，不是公开统一 SDK | 有限验证，依赖实际 UI/角色验收 |
| IDE | 官方描述支持子 Agent，但面板、版本、模型能力需逐客户端检查 | 后续阶段 |
| ChatGPT Work Web / Codex Cloud | 不能假定能访问本地目录、执行 CLI 安装或使用桌面 thread API | 后续阶段；需具体环境和分发机制证据 |

## 仓库复用与缺口

- `src/agent-teams/library.ts`：公共加载、合并与 canonical id。适配传显式 global/project roots，避免隐式读取 OpenCode 配置目录。
- `src/agent-teams/validation.ts`：验证模型不绕过。当前每个 Agent 必须有非空 tools/permission，未表达“继承宿主能力”的原生语义。
- `src/runtime/team-library-projection.ts`：统一排序、formal Leader 与 Agent identity。
- `src/normalize/*`、`src/render/prompt-document-renderer.ts`：复用合同渲染。不调用带 OpenCode task 工具语义的 prompt builder。
- `docs/architecture.md` 实际不存在；已读 README、贡献/发布文档、上述源码及旧内部调研。产品资料只读理解，不复制私有内容或路径。

## 已排除的方案

不建立后台通用 runtime；不把 MCP server 当作会话控制器；不使用当前应用的 create_thread/send_message_to_thread 作为可分发公共 API；不通过伪造多个角色文本证明并行；不默认把全部 OpenCode 工具许可映射为 Codex 宽权限。

## 后续最小判据

见 [status.md](status.md) 重启条件：先解决权限产品语义，再测试一个真实复杂任务。若需要重建完整控制器才能保留基础 Team 契约，额外成本可能不合理，应继续暂缓。

## 原生 UI 补查（2026-11-28）

按用户补充要求，将原生 GUI、TUI、对话生成、文本编辑分开。完整入口/字段/保存作用域/刷新/往返矩阵见 [design.md](design.md)。桌面与 IDE 的具体安装版本未核验，因此仅记当日官方文档能力，不借用 CLI 0.146.0 作为 GUI 版本。

- [Plugins](https://learn.chatgpt.com/docs/plugins) 与 [Build skills](https://learn.chatgpt.com/docs/build-skills)：发现与选择有原生 UI，但没有由此建立完整 Team 编辑能力。当前插件专题明确 IDE 不支持插件，与旧 changelog 的宽泛描述存在差异；本轮以当前专题为设计边界，IDE 待真机核对。
- [Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents)、[IDE settings](https://learn.chatgpt.com/docs/ide/settings)、[Desktop settings](https://learn.chatgpt.com/docs/app/settings)：在所查文档范围内，自定义角色仍走文件，通用设置和运行观察不能等同单 Agent/Team 表单。未找到完整 Team GUI 或 CrewBee 往返机制的证据，不作“绝不存在”的断言。
- [Developer commands](https://learn.chatgpt.com/docs/developer-commands?surface=cli)：当前 `/agents` 是浏览/切换运行 chat 的 command center，不是沿用旧假设的 Agent 创建向导；最新文档和本机版本需要区分。
- [Import](https://learn.chatgpt.com/docs/import)：确有 GUI 导入与自动更新，但支持来源列为其他指定产品；无证据支持 CrewBee Team 导入或无损反向导出，不把迁移宣传为双向资产同步。
- [MCP Apps UI](https://developers.openai.com/plugins/build/chatgpt-ui)、[Plugin Extensions](https://developers.openai.com/plugins/build/extensions)：有官方 UI 扩展候选；仍需证明目标 Codex 客户端和获授权本地文件保存链路。它不是现成 Team 编辑器，单凭接口存在不足以重开开发。

**判断保持有限验证。**原生发现/观察可减少摩擦，完整 Team 定制与回写仍缺证据。已有 Team 用户可能受益，但普通用户的可用编辑闭环尚未建立；后续先选择一次小规模 UI/保存验证，不启动 Studio。文件是资产格式和后备入口，不是默认人类操作方式。
