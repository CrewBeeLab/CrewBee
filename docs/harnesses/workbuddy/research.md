# WorkBuddy 调研

更新：2026-11-29。范围：WorkBuddy 桌面专家团及开放平台；不包含 CodeBuddy Code CLI 的能力推断。投入结论见 [status.md](status.md)：整体有限验证，完整 ZIP 导入/升级适配暂缓。

## 公开机制复核（2026-11-29）

本轮为公开资料与模板检查，非 GUI 验收；详细实验摘要见 [证据 JSON](evidence/2026-11-29-public-mechanisms.json)。以下机制分开判断，不能相互替代。

| 官方来源 | 确认事实 | 对 CrewBee 的边界 |
| --- | --- | --- |
| [专家团规范](https://open.workbuddy.cn/docs/expert-team)及[模板 ZIP](https://codebuddy-platform-1258344699.cos.ap-beijing.myqcloud.com/open/static/files/trading-team.zip) | 提供包格式及版本字段；本轮内存读取 ZIP，CRC 正常，SHA256 与前轮相同，仍使用 `setting.json` | 版本字段不证明更新协议；规范要求 `settings.json` 的冲突未被模板更新解决。未得到客户端解析器证据，不同时输出两种名称猜测兼容 |
| [国内项目指南](https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Project) | 代码开发模式发现项目 `.codebuddy/agents/` 和规则；项目级优先于用户级，切换项目跟随配置 | 是 WorkBuddy 的明确文档，非仅从 CLI 推断。支持项目静态角色候选，但不证明专家团 ZIP、Leader/成员拓扑、通信或完整配置根隔离 |
| 项目指南直接链接的 [目录规范](https://www.workbuddy.cn/docs/cli/codebuddy-dir) | Agent Markdown 使用 frontmatter 和正文；项目文件可随版本管理 | 只用于 WorkBuddy 明确委托的目录/格式解释。CLI 示例的 tools/model、运行时 teams 目录与其他 CLI 能力，不能据此覆盖专家团工具由系统分配的限制 |
| [Open API 英文官方文档](https://open.workbuddy.cn/en/docs/openapi) | 公开目录覆盖授权、用户、本地助手、云任务、ACP、会话产物及兑换；本地助手提供消息与历史，ACP 面向云会话 | 本次查阅没有专家团资产导入/导出/版本替换协议；任务产物不是专家定义导出。不因中文页面超时声称无 API，不调用需授权的业务端点 |
| [Buddy App 英文官方文档](https://open.workbuddy.cn/en/docs/buddy-app) | 应用配置 JSON 可导入导出；市场模块选择专家/专家团，预览需匹配客户端，发布后变更需再次审核 | 对象是应用配置，不是专家团 ZIP 的无损往返；不能把选择现有专家当成创建精确 Team。此路线增加应用身份和审核成本，本轮不扩大 |
| [云电脑指南](https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Cloud-Computer) | 当前云电脑不支持专家团；本地专家在云端使用前会上传 | 不把云电脑当作团队隔离测试替代；未上传。该限制不推广至所有 Open API 云任务能力 |

项目原生 GUI 入口为左侧“项目”→“+ 新建项目”，表单含名称、指令、连接器、技能、专家，并可选择预设模板预填。保存作用域是项目，新任务取得项目配置；这些是文档事实，不是当前 5.12.1 的操作记录。该表单管理项目上下文和专家选择，不能冒充 Team 编辑器；项目文件修改后的同会话热刷新未确认。项目/任务中的人类成员协作也不能当成 Agent 间消息证据。

**投入结论**：完整专家团 ZIP 维护闭环缺少关键协议，暂缓实现和分发。保留原生手动创建及项目文件两种候选；后者是新的合理接入线索，但增益须由精确加载、再编辑及同任务原生对照证明。未得出“平台只能近似生成专家”的事实结论；只是没有证据足以承担完整精确适配承诺。

## 一手来源与版本

| 来源 | 本次核对内容 | 证据边界 |
| --- | --- | --- |
| [专家团开发规范](https://open.workbuddy.cn/docs/expert-team) | 原生 manifest、Agent Markdown、主理人、成员、头像、连接器声明和系统分配工具 | 文档契约，没有 SDK 或客户端导入实测 |
| [官方模板 ZIP](https://codebuddy-platform-1258344699.cos.ap-beijing.myqcloud.com/open/static/files/trading-team.zip) | 实际下载并用 Python zipfile 只读检查清单及配置 | 下载 SHA256：`4935e7b86b7d32c47d03bb7c70c24adc29a41dc7d74fb9a97596e6d5a3e04345`；未执行、未安装、未复制角色内容 |
| [专家中心](https://www.workbuddy.ai/docs/zh/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Expert-Center) | 左侧专家、详情、召唤、填写任务、继续补充要求 | 面向 WorkBuddy AI 文档；国内客户端 UI/区域差异待核对 |
| [新建任务栏](https://www.workbuddy.ai/docs/zh/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Task-Bar) | 任务目录、模型、技能、专家团和任务权限入口 | 任务权限不是可由专家包声明的每成员 ACL |
| [任务管理](https://www.workbuddy.ai/docs/zh/workbuddy/Task-Management) | 任务状态、工作空间、继续失败或中断的任务 | 用户操作说明，不是可编程运行控制 API |
| [任务对话](https://www.workbuddy.ai/docs/zh/workbuddy/Conversation) | 原生对话入口 | 没有验证成员会话消息事件格式 |
| [更新日志](https://www.workbuddy.ai/docs/zh/workbuddy/Changelog) | 顶部版本 5.11.4 | 本机进程文件为 5.12.1；文档版本不能充当最低兼容版本 |
| [开放平台](https://open.workbuddy.cn/) | 开发者入驻、专家等生态入口 | 未登录、未上传、未提交市场审核 |

前两轮本机观察：Windows，WorkBuddy 进程的 FileVersion=5.12.1、ProductVersion=5.12.1.0。`sky.list_apps()` 与 `sky.list_windows()` 未提供匹配 WorkBuddy 的可定位窗口，当时没有进一步启动应用或尝试操纵后台进程。后续 B2 轮已实际打开程序并发现原生入口，但点击被电脑控制工具状态错误阻断；详见 [status.md 的原生用户闭环验证轮次](status.md)。未读取密钥或内部数据库，未将无关界面内容保存在证据文件中。

## 已确认的结合机制

专家团不是把多个角色拼成一个对话的展示层：官方示例要求主理人建团、调度独立成员并收集输出，且有并行阶段。原生包以 `.codebuddy-plugin/plugin.json` 声明团队及角色，`agents/*.md` 保存定义。CrewBee 可以用这些原生结构承载现有 Team 方法；不需要新增通用调度服务。

官方明确开发者不能自行添加 `tools`。工具表中 AgentTool、SendMessage 标注主 Agent 可用；示例展示 TeamCreate，尚不足以形成稳定可编程接口。主理人中转是该官方示例的规则；**不能据此断言整个 WorkBuddy 平台禁止成员直连**。本适配暂不接受要求直连的正式投影。

## 冲突和未证实项

- 文档要求 `settings.json`，下载模板却只有 `setting.json`，内容为 `{"agent":"trading-team-lead"}`。本实验按文档输出复数文件名；不能声称已通过宿主解析器。
- 文档要求 profession 与 displayName 一致、中文描述 40–50 字；下载模板在这些字段上与文字要求不一致。实现按文档做校验，不把旧示例当成宽松许可。
- 示例中的 Agent 参数和工具名称不构成完整协议；不编造 spawn/stop/resume 的 API 签名。
- 补充核查已确认“我的专家”的创建/修改对话，以及“创建专家团”入口；仍未确认完整 Team 包导入、无损复制/回写、自动升级/回滚链路。技能 ZIP 导入不能用作专家团导入证据，原先仅覆盖选择/召唤的研究不完整。
- 公开页面没有证明插件内可强制每成员只读、越界委派拦截、独立 Reviewer 门禁或接收所有生命周期事件。
- 国际文档和国内开放平台并列记录；没有将地区、企业版、云端和 CLI 视为同一能力面。

## 代码复用证据

- `src/agent-teams/filesystem.ts`：直接调用 `loadTeamDefinitionFromDirectoryWithIssues`，显式选择源目录；不读取默认 OpenCode 用户配置。打包对任何加载 issue 失败，避免运行时的“部分角色仍可用”宽容行为污染交付。
- `src/agent-teams/canonical-agent-id.ts`、`validation.ts`：复用 ID 规范化与语义校验，再映射到本包命名空间和带前缀主理人。
- `src/runtime/team-library-projection.ts`：复用 formal leader 和角色排序。
- `src/normalize/build-agent-prompt-document.ts`、`build-team-prompt-document.ts` 与 `src/render/prompt-document-renderer.ts`：保留现有政策、角色正文及 projection 规则。
- 不复用 OpenCode 的 delegation store、SDK client、权限 mapper 或 task tool，因为它们不是 WorkBuddy 协议。
- `HostCapabilityContract` 目前只有布尔字段，无法完整表达“官方有文档，但本机未验证”；本实验保留局部 diagnostics，不向公共 registry 声明正式支持。

## 最小实验的结论

已证明源资产可精确读取、定制内容能进入原生包、来源与包哈希可复现、硬约束迁移缺口可见。未证明用户能够低成本安装运行；普通用户的增益未超过原生专家团基线。下一步仅验证官方原生创建/修改或导入入口能否承载已有 Team，并提供可核对的保存与更新结果，随后才值得投入真实协作测试和生产分发。

## 原生 UI 补充调查（2026-11-28）

本次补读国内官方页面，纠正之前过度依赖国际文档而遗漏创建与管理入口的问题。版本边界仍是此前本机只读发现的 Windows 5.12.1；本次未重新检测或操作客户端，官方当前页面也没有逐项版本承诺。

| 官方来源 | 新证据 | 仍不能推出的结论 |
| --- | --- | --- |
| [开放平台：专家](https://open.workbuddy.cn/docs/expert) | “我的专家”提供专家和专家团创建入口，之后跳转对话 | 不能据此声称有完整 Team 表单、流程画布、稳定公开读写 API |
| [国内：专家](https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Expert-Center) | 单专家创建和修改由内置工具引导对话；支持角色、领域与提示要求，创建后可召唤；创建与市场上架分开 | 不代表 CrewBee 包可直接导入，也未证明任意 Team 字段、物理保存路径或跨端范围；分享不是标准资产导出 |
| [国内：任务对话](https://www.workbuddy.cn/docs/workbuddy/Conversation) | 阶段/中间步骤、补充消息、停止/继续；MCP 应用可展示交互界面 | 任务停止不等于成员全部终止；MCP UI 展示不等于有专家配置读写权限；回复刷新不是 Team 刷新 |
| [国内：任务管理](https://www.workbuddy.cn/docs/workbuddy/Task-Management) | GUI 任务分组、状态、历史继续 | 任务看板不等于 Leader/成员/通信/审查策略编辑器 |

原生创建与对话辅助是可采用的人类入口，不再把手写 YAML/Markdown 放在普通用户默认路径。但目前仍缺可核对的保存/导出/回写协议，因此保持有限验证，而非因发现入口立即升级到生产开发。下一次实验先判断原生创建/修改对话能否保留既有 Team 身份和完整规则；具体字段、作用域、刷新机制和冲突策略见 [design.md](design.md)。
