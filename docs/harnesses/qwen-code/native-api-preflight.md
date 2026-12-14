# B2 静默原生加载前置（2026-11-29）

状态：启动/真实 API 尚未执行。此处是固定 v0.29.0 官方源码确认的操作合同；不是伪造的 HTTP 测试报告。证据位于 `.artifacts/harnesses/qwen-code/b2-20261129-6112256d/`，宿主下载已按单次 50 秒边界结束，不继续重试。

## 完整包与启动

官方来源：[v0.29.0 release](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.0)，[Windows standalone ZIP](https://github.com/QwenLM/qwen-code/releases/download/v0.29.0/qwen-code-win-x64.zip)。官方 release API 返回大小 **75,902,457** 字节，SHA256：

```text
11eeebb10e21f0a93a1d289081b64b9c5df067cf4edb2828242fe1c8c05423a8
```

用户仅需提供完整包的本地路径，不需要全局安装或提供任何 key。后续先核验 hash，再解包到新的宿主隔离目录；检查包内路径和真实文件后才运行。官方 [standalone 打包脚本](https://github.com/QwenLM/qwen-code/blob/v0.29.0/scripts/create-standalone-package.js) 定义顶层 `qwen-code/`、`node/node.exe`、`lib/cli-entry.js` 和 `bin/qwen.cmd`。直接执行随包 node 与 entry，可避免通过可见终端/批处理窗口启动。

拟执行 argv（必须在完整包验证后，当前未执行）：

```text
<unpacked>/qwen-code/node/node.exe <unpacked>/qwen-code/lib/cli-entry.js --version
<unpacked>/qwen-code/node/node.exe <unpacked>/qwen-code/lib/cli-entry.js serve --hostname 127.0.0.1 --port 0 --workspace <new-test-workspace> --no-open
```

以 `spawn(..., { windowsHide: true, shell: false })` 隐藏运行，stdout/stderr 保存到该轮新证据目录；记录 PID 和实际监听地址，结束时只停止本轮启动的进程，不关闭用户程序。`--port 0` 由 OS 分配端口，避免抢占已有服务；Web Shell 静态资源默认启用但不打开浏览器。[serve 参数源码](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/cli/src/commands/serve.ts)。

子进程使用显式最小环境：只继承运行所需系统路径/平台变量，其 HOME/USERPROFILE、APPDATA/LOCALAPPDATA、TMP/TEMP、QWEN_HOME、QWEN_RUNTIME_DIR 都指向本轮新建目录。不继承模型 key、服务 token、云认证目录等，不读取其值。`QWEN_HOME` 是 Qwen 根本身，不再附加 `.qwen`。[Storage.getGlobalQwenDir](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/core/src/config/storage.ts)。隔离配置只有实验所需功能开关，Agent Team 和 Agent Collaboration 分别记录；不得修改真实配置或为通过测试放宽全局信任。

## 无认证 API 的边界

官方协议允许无 token 的 primary loopback listener；此时不带 Authorization，但 workspace trust、ownership、client id、功能和 mutation 检查仍生效。[协议认证章节](https://github.com/QwenLM/qwen-code/blob/v0.29.0/docs/developers/qwen-serve-protocol.md)。这不表示模型调用无需账号，也不表示远程可无认证访问。

先请求 `/health`、`/capabilities`，只记录版本/能力和 HTTP 状态，不导出账号或环境。若接口有 trust/auth 错误，保留错误码并停止依赖步骤；不自动复制凭据、不猜 token、不绕过认证。模型执行仅在运行环境明确可用且保持只读任务时另行验证；需要登录时交由用户安排。

## 三类对象分开验证

| 对象 | 固定版本官方实现入口 | 最小保存→回读/重载检查 |
| --- | --- | --- |
| 文件型 Subagent | `GET/POST /workspace/agents`，`GET/POST /workspace/agents/:agentType`；显式 workspace/global scope | 新建不同名 Agent，description/systemPrompt 放 ROLE-V1；GET 确认 level/source 后 POST 改 ROLE-V2，再 LIST/GET。LIST 使用 force:true 重扫；保存成功但 reload 失败有独立错误码，不能计为应用成功 |
| Workspace roster | `/workspaces/:workspace/agent/agents`，与文件定义的 `/workspaces/:workspace/agents` **不同** | 按实际 capability 创建独立 roster 身份，记录 instructions/agentType 与返回 id；不得假定 native id 就是 CrewBee canonical id |
| Squad | `GET/POST /workspaces/:workspace/agent/squads`，`PATCH .../:squadId` | 需可信工作区及 experimental.agentCollaboration；选择已存在 roster Leader/成员，instructions 放 RULE-V1，再 PATCH RULE-V2，GET 回读；保存发 changed/squads。不能将规则字符串当作结构化审核策略 |

依据：[文件 Agent routes](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/cli/src/serve/workspace-agents.ts)、[roster routes](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/cli/src/serve/routes/workspace-agents.ts)、[Squad routes](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/cli/src/serve/routes/session-agent-squads.ts)。这些是官方实现可确认的实验接口；长期第三方兼容承诺仍须查明，不能据此直接发布自动同步插件。无需读取或修改私有 store。

本轮没有真实请求结果。即使上述全部通过，也只证明对应 API 层；两个独立成员、定向交接、审核及原生 GUI 可达性还需分别留下真实证据。

## 副本维护判断

已对官方 UI helper 原样隔离编译并执行 6 个判定，报告 `official-ui-source-probe.json`；未 mock daemon，也未称宿主测试。Extension/Builtin 不可编辑，Project/User 可编辑。另已阅读原生 manager 的 by-name 解析顺序：session → project → user → extension → builtin；指定 scope 查询则不会回退。[manager 源码](https://github.com/QwenLM/qwen-code/blob/v0.29.0/packages/core/src/subagents/subagent-manager.ts)。

因此，把只读扩展 Agent 复制为项目 Agent 会产生两个编辑源；同名复制会改变实际分派来源，不同名复制需重绑 Team。现有 CrewBee 导出器无法吸收 native 修改或保留来回转换时未知 Team 字段。**暂缓把该副本方案产品化**，而不是断言原生 GUI 没价值。重启条件是通过显式导入/差异或单一编辑源方案消除该维护问题，并通过实际 G4–G6 对照。
