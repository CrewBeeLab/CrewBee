# 协作模型与可执行边界

对象：CodeBuddy Code CLI 2.187.0 文档能力。所有宿主运行性质仍需真机验证。

## 默认 owner 模式

- 身份：主会话显式选择带插件前缀的 formal Leader；角色 ID 使用公共 canonical ID。成员用精确 `subagent_type` 委派。
- 并行：Owner 在等待前发起 explorer 和 analyst 的两个 `Agent(run_in_background=true)`，用原生 `TaskOutput` 等待；结果中应记录不同 task/session 标识及时间重叠。现有测试没有模拟调度器，也没有宣称已发生并行。
- 上下文：每次委派传入任务 ID、问题、允许读取范围、输入证据、输出约定。成员不会自动得到完整 Owner 对话历史。
- 通信：子代理向调用者返回结果；Owner 将两份证据定向交给独立 reviewer。成员不拥有 Agent、Workflow、Skill、Shell 或 MCP 旁路。
- 边界：Hook 拒绝不在 Owner 目标列表中的 Agent；拒绝 fork、未经验证的 resume、权限升级和命名 teammate。成员的工具白名单由原生 frontmatter 承载，真实强制效果待验证。
- 等待/取消：running 不算完成；要求 Owner 使用 TaskOutput/TaskStop，保存已返回的证据。取消不意味着已有文件变动自动回滚；示例只读，不授权写入。
- 恢复：因为 resume 的角色绑定未经核验，本切片明确拒绝 resume 子任务；从已审阅 handoff 启动新子任务。Owner 会话恢复由宿主管理，恢复后需重新核对 Team 摘要。
- 独立审查：reviewer 不参与前两份分析，核实证据和误报，再由 Owner 汇总。该流程是工作约定，不能保证模型必然遵守或审阅正确。

## direct-preview 模式

显式 `--mode direct-preview` 才投影 TeamCreate/Delete、SendMessage、TaskCreate/Get/List/Update。由原生 Agent Teams 负责成员生命周期、信箱和任务状态，适配器不直接写宿主 teams/tasks 目录。

Agent 调用必须包含 `team_name`，成员 `name` 与 canonical 角色一致。SendMessage 拒绝广播和未知收件人；成员结果可直接发送给队友，用户可使用原生 `@成员名` 介入。关闭使用原生 shutdown 请求；清理由 Leader 在成员关闭后进行。

**发送者未认证**：公开 Hook 示例没有可靠 caller role，当前检查只能限制目标集合，不能证明“A 只能给 B 发消息”，也不能阻止成员错误认领任务。因此 direct-preview 是原生消息实验入口，不是已实现 Team 逐边权限控制。其显式工具扩展仅适用于用户选择该实验模式；要求硬通信图的 Team 不应使用此模式。

## 需要真实证据的共同场景

1. 人类复制 Team，修改 reviewer 输出约定，打包后确认真实角色读到新内容。
2. 两个原生成员有不同任务身份，并出现真实运行时间重叠。
3. Owner 转交带任务 ID 的证据，或 direct-preview 接收者实际收到消息。
4. Reviewer 与原始执行角色不同，回报可核查的发现。
5. 用户中途改变范围/取消一个成员，观察未完成状态、取消结果与新任务恢复。
6. 请求外部角色、写文件、Shell、嵌套委派及权限升级，确认被拒绝而非仅口头承诺。

收集最小脱敏证据：CLI 版本、客户端/OS、Team 摘要、任务身份、时间、输入输出类型、拒绝结果；不存原始凭据或无关私有正文。未完成这些步骤前不升级为正式适配。
