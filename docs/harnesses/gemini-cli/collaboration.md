# 原生协作合同

基线 `v0.71.1`；源码支持与真实会话验证分开。

| 项目 | 原生能力 | 最小适配 / 未支持 |
| --- | --- | --- |
| 身份 | 主会话、子调用 ID、Agent 定义名 | canonical ID；正式 Leader 投影到主会话，三个成员投影原生 agents 文件 |
| 独立上下文 | 每次 local executor 的独立 loop | 不等于持久、可恢复的独立聊天 session |
| 并行启动 | scheduler 可并发同批 invoke_agent | Owner 提供两个独立问题；不写 Promise 模拟器冒充原生协作；真实重叠尚待验证 |
| 发/收 | 主会话调用 `invoke_agent(agent_name,prompt)`，子任务完成返回结果 | prompt 含 task ID、发/收件人、范围、证据、预期输出和完成条件；不是类型化消息协议 |
| 成员直连 | 子 Agent 看不到 Agent 工具 | 不支持；需要直连则拒绝。明确 owner-relay 才翻译边关系 |
| Owner 中转 | Owner 读取结果并发起下一次委派 | 限定其已声明 targets；成员返回的定向请求由 Owner 按 Team 边审核，边级转发语义仍靠提示约束 |
| 等待 | 当前批次工具完成后返回主 loop | 审查依赖研究结果；不提前宣称完成 |
| 取消 | 本地 executor 接收 AbortSignal；UI 可停止当前请求 | 真机取消传播未验；没有独立成员 cancel 接口封装 |
| 失败/恢复 | executor 有 turn/time limit、工具错误与停止原因 | 重新委派是新调用；不承诺恢复同一成员上下文或持久 mailbox |
| 审查 | Reviewer 独立定义、独立 loop | 顺序和审核通过是提示契约，未实现硬完成门禁 |
| 证据 | 宿主工具结果、活动事件和日志 | 只记录事实；不收集额外遥测、不复制对话和凭据 |

验收脚本（人工且需模型调用授权）：复制并定制 Team；核对成员/上下文；Owner 同批委派 explorer 与 analyst，记录不同调用 ID 和重叠时间；传递两者的证据给 Reviewer，记录 Reviewer 独立结果；尝试 foreign-agent 和 shell 应被拒绝；中途停止一个批次并确认不再执行，然后以新调用恢复。只有全流程实测后，才能评估优先级上调；现有 Node Hook 子进程测试只验证协议拒绝，不是上述验收。
