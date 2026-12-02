# 原生协作合同与验证边界

依据：[普通子 Agent](https://code.claude.com/docs/en/sub-agents)、[Agent teams](https://code.claude.com/docs/en/agent-teams)、[Hooks](https://code.claude.com/docs/en/hooks)。检索 2026-11-28；以下执行行为尚未真机确认。

| 环节 | 原生机制 | 适配补充 | 当前保证 |
| --- | --- | --- | --- |
| 身份 | plugin-scoped Agent type；每次 Agent 调用返回实际 ID | canonical ID -> `crewbee-<team>:<canonical-id>` | 离线校验唯一映射；运行实例 ID 由宿主分配 |
| 任务/上下文 | 独立上下文与原生委派 prompt | 要求 task ID、目标、文件归属、结果格式、证据位置；附 Team 合同 | 任务 envelope 是提示约定，不是新队列 |
| 并行 | Agent + run_in_background | Owner 在等待前派发独立工作 | 真实重叠执行尚未验证；没有单模型假扮多角色 |
| 委派边界 | tools 白名单；原生主线程 Agent(type) 限制有局限 | PreToolUse 检查 role.delegates 的完整类型；拒绝 builtin/跨 Team/fork/name/team_name | 策略函数和打包 Hook 进程负例通过；依赖宿主调用 Hook |
| Owner 通信 | SendMessage；结果完成通知 | 成员只能发送 to=main；Owner 用实际返回 ID 继续工作 | 成员路径有 Hook 检查；Owner 发往哪些已有实例未建立强 ACL |
| 成员直连 | 当前原生 SendMessage 支持已知收件人；命名和 teams 有条件差异 | native-direct 明确选择；目标限制来自 Team 提示 | 无 ID -> role 追踪库，收件人范围不是强制；不能凭策略函数断言消息送达 |
| 等待/失败 | 宿主完成通知、失败和部分输出 | 必须区分 running/failed/partial/completed | 未实现独立状态机，不把空响应当成功 |
| 取消/恢复 | /tasks、TaskStop、SendMessage/宿主恢复 | 用户主动取消不可自动重启；保留实际 ID 与上下文证据 | 恢复是否成功需看实际通知；取消不撤销文件 |
| 独立审查 | 另一次 Agent 调用的独立上下文 | 交给未实施该改动的 reviewer，给确定版本/路径和检查输出 | 角色只读由 tools 约束；审查独立性、质量和完成标准为语义约束 |

没有自建 mailbox，不编辑宿主 `~/.claude/teams` 状态，不把项目 Teams 配置伪装为宿主原生格式。实验性 Agent teams 不属于本切片支持；其 in-process 模式会附加消息/任务工具，字段继承和权限行为还会与普通 Agent 不同，需要独立适配实验。

## 约束解释

- 已实现：保守工具映射、显式工具列表、deny 优先、ask 转成原生审批请求、不返回 allow 盖过用户设置、作用域匹配的委派拒绝。
- 有条件：Hook 本身必须加载，node 必须可执行，agent_type 必须与已核对文档一致；工具错误返回 2 的分支只验证了本地进程。Hooks 被禁用、平台策略或其他 Mods 改变行为时不能保证同样结果。
- 提示约束：任务拆分、文件归属、交付审查顺序、证据是否真实、审批文字表达、Owner 不跨运行实例发消息。
- 不支持：任意权限 pattern 安全翻译、抽象 runtime assets 自动映射、团队生命周期持久管理、强制 semantic completion、跨客户端一致性认证。

示例只允许 Read/Glob/Grep/SendMessage，Owner 额外持有 Agent/TaskStop。执行测试、命令或修改均不在其工具内。把 Bash 给予其他定制角色时，“禁止 Edit/Write”不能等同文件系统只读；宿主 sandbox/权限仍需单独设置，当前不替用户修改。
