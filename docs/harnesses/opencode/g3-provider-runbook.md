# G3 无凭据准备与用户就绪后的运行

日期：2026-11-29。入口只复用现有 OpenCode 2.x CLI，不下载、不自动登录，不读取、复制、导出凭据或打开凭据数据库。`prepare` 已在 2.4.1 执行；**`run` 的真实模型路径尚未执行**。它不会自动宣布 G3 通过。

## 准备（不调用模型）

```powershell
node scripts/harnesses/opencode/g3-entry.mjs prepare <已有的2.x可执行文件> <provider/model>
```

需要此前验证候选 `.artifacts/latest.json` 及 tgz。prepare 创建独占 `g3-ready-*`，解包并校验同一候选；复制 general-team，生成只读 fixture，把 Team 的所有角色模型设为传入值，并投影禁止 edit/shell/web 工具。真实 `run --help` 与 `debug agents --standalone` 检查入口、角色及权限字段，但这不是权限执行/模型可用性证明。`recipe.json` 记录宿主摘要、模型和路径；`task.txt` 要求两成员独立读数、先启动后台任务，再把证据交给第三个独立 reviewer。

当前无凭据准备结果：`integrations/opencode/.artifacts/g3-ready-pFurRS/`，宿主 2.4.1，模型名称 `openai/gpt-5.5` 仅取自现有模板作为参数实验，**没有证实用户有权使用、模型仍可用或能够联网**。应以用户实际可用且支持工具调用的 `provider/model` 重新 prepare，不要凭示例盲跑。

该准备环境的真实 Agent 列表尚未返回选定 model（字段为空）；run 的模型投影检查因此不会放行此状态。完成 provider 配置后，四个参与角色必须实际投影到所选 provider/model；仅填入模型名称或两个确认参数不能代替配置成功。

## 用户必须自行完成的 provider 前置动作

1. 选择可合法使用的 provider/model，确认网络、额度/费用以及子 Agent 工具调用可用；本流程不要求购买或新开通服务。只支持显式 provider/model，当前入口不接受 `#variant`。
2. 在用户自行打开的新终端中，将**准备目录**的 `manual-environment.json` 设置为该进程环境，再进入其 `project`。其中 HOME、USERPROFILE、XDG_DATA_HOME、OPENCODE_CONFIG_DIR 等必须同时生效，避免误用日常账号的服务/数据根。不要复用含 provider 环境凭据的旧 shell；执行入口本身也不会继承这些变量。
3. 仅由用户在该隔离环境使用官方 `opencode auth login <provider> --standalone` 或 TUI `/connect` 完成认证，随后选择/确认模型。使用自定义端点的用户应自行修改该隔离 `runtime/config/opencode.json` 的 providers 配置，保留插件条目；不要改真实用户配置。不要向聊天发送密钥，不使用 auth export/import，不复制 auth.json/SQLite，不把账号数据提交到仓库。
4. 当前 runner 不读取账号状态，也不会通过试错请求检测有效性。完成前置后，用户显式传入 `--provider-ready` 声明该隔离 provider 已就绪，并用 `--allow-model-request` 允许该次模型请求与可能的费用。缺任一参数会在读取实验目录和启动宿主之前失败。

用户设置隔离目录的示意（只包含路径，不包含凭据；由用户在准备好操作时执行）：

```powershell
$experiment = '<prepare输出的g3-ready目录>'
$variables = Get-Content (Join-Path $experiment 'manual-environment.json') -Raw | ConvertFrom-Json
$variables.PSObject.Properties | ForEach-Object {
  [Environment]::SetEnvironmentVariable($_.Name, [string]$_.Value, 'Process')
}
Set-Location (Join-Path $experiment 'project')
# 仅用户本人执行官方认证；不要在代理聊天传入认证信息。
& '<同一OpenCode二进制>' auth login '<provider>' --standalone
```

V2 的账号存储由宿主管理，本入口不直接访问。官方依据：[CLI providers](https://opencode.ai/docs/cli/providers/)、[providers 配置](https://opencode.ai/docs/providers/)、[2.4.1 命令定义](https://github.com/anomalyco/opencode/blob/v2.4.1/packages/cli/src/commands/commands.ts)。仅 GUI/身份操作由用户在方便时安排，代理不主动打开窗口或自动登录。

## 发起与验收

从 CrewBee 仓库根执行（仅用户就绪后）：

```powershell
node scripts/harnesses/opencode/g3-entry.mjs run <g3-ready目录> --provider-ready --allow-model-request
```

runner 再核对宿主哈希、角色模型与禁止 edit/shell 的投影，然后使用 `run --standalone --agent general-leader --model <provider/model> --format json`。父请求最多等待 180 秒，不循环重试；退出/超时都保留 execution-* 日志。超时只是调用未完成，不能冒充所有子任务均已取消。由于此任务只读，不以该限制测试写入安全性。

即使命令退出 0，也只记“证据待审阅”。逐项检查：两个独立 child session 的真实工具/读取事件及重叠起止时间；父侧收到真实结果后再创建第三个 review session；reviewer 独立读取并给出 18 与证据；parent/child ID、交接内容和最终收口可关联。只看到模型自述、marker 或 task 数量不算通过。

通知/跟进/介入需另列：当前 CrewBee 仍覆盖原生 subagent，轮询 delegate_status 不等于宿主主动通知。用户可在同一隔离目录/环境用 `run --standalone --session <实际父sessionID> <跟进指令>` 追加指示，记录复用的 child ID、忙碌拒绝/取消/继续行为；该入口未自动编排活跃运行中的介入。需要完整导出时，用户使用官方 `session export <实际父sessionID> --sanitize --standalone` 并先检查脱敏结果；不要读取内部数据库。本轮没有执行这些命令。GUI 观察仍“待安排 GUI 验证”。

权限投影仅是开跑前检查，实际宿主执行规则、模型质量、原生通知和跨轮恢复都仍待真实模型验收。不得为补齐结果临时绕过权限或读取凭据。
