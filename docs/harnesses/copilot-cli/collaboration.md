# 协作合同与验收

## 身份和路由

Team manifest/version、canonical profile ID、sourceDigest 是静态资产身份；sessionId、agentId 是原生运行实例身份，不能混用。CLI `task` 按 profile 指派；原生创建独立上下文及执行并行。适配器不建立调度器或跨进程 mailbox。

`owner-relay` 使用 task 结果返回调用方。`task` 能力映射同时包含 read_agent/list_agents，以支持后台状态和结果读取。独立任务先全部启动再等待，Reviewer 在依赖结果齐备后启动。失败不代表完成；Owner 记录原因、检查已产生副作用，再缩小范围重试。

`native-peer` 是有条件能力：Team 必须显式授予 write_agent，宿主必须启用相应可见性/兄弟通信；先用 list_agents 获取实际 ID，再定向发送。不可用则回到 Owner。当前 guard 无法认证某个 runtime ID 确属授权 Team，peer 模式不能用于需要硬通信隔离的任务；本轮演示采用 owner-relay。云端不开放 native-peer。

## 责任分界

| 行为 | 原生能力 | 本地适配 | 限制 |
| --- | --- | --- | --- |
| 读取 Team | Agent 文件发现 | loader + 校验 + 哈希快照 | 同名来源可能遮蔽插件，需人工核对 |
| 只读角色 | tools 清单 | 不授 edit/create/shell；guard 额外拒绝 | 真实工具曝光未验收；这不是 OS 沙箱 |
| 委派越界 | 原生 task | CLI preToolUse 检查 caller 与 agent_type | hook 输入/超时/入口切换限制，IDE/cloud 无此 guard |
| 并行 | fleet/task | 保留依赖与分工信息 | 并行度由宿主计划/账户决定，提示不能强制 |
| 等待与回收 | read_agent/list_agents | task 能力完整映射 | 状态未知不得声称已结束 |
| 定向消息 | write_agent | 明确 peer 策略和身份规则 | runtime ID 与 Team 关系尚无可靠认证 |
| 用户介入 | 主会话、/tasks | 交互启动，不自动授权 | 取消、恢复和权限继承需真机验证 |
| 完成 | 原生任务结果 | 审查与 evidence 合同 | 没有强制完成门，不把模型报告当独立证明 |

preToolUse 成功返回 `{}`，继续宿主权限判断，绝不自动返回 allow。hook 异常拒绝；宿主超时 fail-open 是已知限制。普通安装未通过启动器绑定时 hook 不影响其他会话。运行中改选 Agent、禁用 hook 或改配置可绕过约束，因此本实现不能承诺不可绕过的 Team 安全边界。

## 最小真实验收（未执行）

使用自有低风险测试仓库，记录 CLI 版本及加载来源。给 Leader 一个包含两个独立只读问题的任务；观察两个不同子 Agent 的运行时间确实重叠，保存各自结果；将结果交给不同 Reviewer，并要求清楚的通过/待解决结论。在主会话补充一条范围约束，确认后续交接采用新约束。

另做越界 task、Reviewer edit/shell、失败重试、/tasks 终止、会话恢复、同名 Agent 冲突和禁用 hook 实验；失败必须记录，不能用 mock 代替。对于 peer 另检查定向发送、对方接收及回复，scope 广播不算定向交接证据。

hook 只记录时间、事件、会话/Agent 名称、工具名、决策及 sourceDigest；不存提示、工具参数或响应正文。subagentStart 可能无 agentId，元数据本身不能证明时间重叠或完整消息送达，必须结合宿主记录。测试目录中的 simulated 事件严格属于模拟。
