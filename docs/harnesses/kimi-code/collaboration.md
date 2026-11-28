# 原生协作协议与验收判据

状态：协议投影已本地测试，**没有真实多 Agent 运行记录**。宿主依据是官方 [Agent 工具与后台任务](https://www.kimi.com/code/docs/en/kimi-code-cli/reference/tools.html) 及 research.md 的固定源码。

## 身份与数据流

Team id/version 属于资产；canonical Agent id 属于 profile；Kimi session id 属于主会话；native agent_id 属于某个独立子实例；task_id 属于这次后台执行。它们不能互换，resume 必须使用返回的 agent id。

Owner 先给两个相互独立成员分别发 `Agent`，参数包括 `subagent_type`、`description`、完整 `prompt`、`run_in_background: true`，然后等待。每份任务携带业务 task_id、目标、相关事实和文件、写入归属、禁止操作、验收检查、交接格式。不要假设子 Agent 能看到主历史。

成员以最终消息返回 status、findings、changed paths、执行过的检查和结果、限制、定向请求。Owner 才拥有当前实例的续接权；向同一 idle child 发送后续任务使用 `resume`，不同时带 `subagent_type`/`model`。peer 定向请求由 Owner 连同证据转交对应成员，不能用新建同名 profile 冒充原实例。

## 原生提供 / 适配补充 / 无法保证

| 行为 | 归属 | 边界 |
| --- | --- | --- |
| 独立上下文与后台并行 | Kimi native Agent | 本轮未调用真实模型验证 |
| 自动结果回传、任务进度 | Kimi tasks 与主会话 | 中间内部历史不自动成为 Owner 上下文 |
| TaskList/TaskOutput/WaitFor/TaskStop | Kimi native tools | stop/timeout 后的部分结果不能当成功证据 |
| parent-owned idle resume | Kimi 原生，源码存在 parent 与 running 检查 | 不代表实时 peer 消息，也不保证进程重启后所有运行可无损恢复 |
| Team 身份、上下文与交付格式 | CrewBee 公共资产 + 本适配渲染 | 自然语言工作方法，不是另一个调度器 |
| 只读 Reviewer 工具过滤 | native frontmatter + 本适配校验 | 不提供 shell；不等于限制读取范围 |
| Leader 委派边界 | explicit subagents + 源码条件行为 | 真实发行版门禁与发现遮蔽仍待验证，strict 要求直接拒绝 |
| 成员直连、内部角色隐藏 | 当前切片不支持 | 明确诊断，不伪造 mailbox 或 UI 隐藏能力 |
| 自动隔离代码目录/合并 | 不提供 | 人类安排不重叠写入范围；不启用 Tower 自动提交 |

## 失败、取消、审查与恢复

失败或停止时保留实际输出与原因，标成 incomplete/blocked/failed。Owner 记录 native task id 和 agent id，在确认已停止、重新核对工作区后才选择 resume 或新实例；新实例必须重新给上下文。并行修改不得靠提示词假设无冲突。

Executor 交付后，Owner 将实际 diff、测试输出、未解决点交给独立 Reviewer。Reviewer 不执行写操作，不以作者自述替代检查。最终 Owner 区分已验证、未验证及需人类决定事项。所有发布/提交/用户配置变更仍按用户授权执行。

## 升级优先级前必须通过的真实实验

1. 人类复制并修改示例 Team；原生实际读取的角色与工具和 provenance 一致。
2. 两个后台成员时间区间真实重叠；保存脱敏 native id/状态证据，不能靠模拟计时证明。
3. A 的具体请求由 Owner 交给 B；Owner 对自己的 A 实例 resume，foreign/running resume 被拒绝。
4. Reviewer 尝试 Bash/Write/Agent 被宿主拒绝；不可仅检查 YAML 名称。
5. 未授权 profile 委派、另一个插件/项目同名 profile 遮蔽时，实际行为可识别且符合策略。
6. 人类 steer 和取消可达；停止/失败后不会进入“已审核完成”；恢复能够辨认部分证据。

成功：以上全部完成，且原生用户路径中的资产维护成本有明确收益。失败：必须另建通用运行时或使用不稳定私有接口才能兑现关键约束，则停止扩展。真实试验需要另行获得宿主/模型运行授权；本轮不读取密钥或账户状态。
