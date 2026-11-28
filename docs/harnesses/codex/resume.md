# 继续已有隔离实验

> **已暂停（2026-11-29 用户最新要求）**：目前只允许项目内修改，不操作现有本机 Codex 环境，不构建、安装或验收。本页命令仅作历史实验记录，不应继续运行；不需要用户登录，旧模型授权不再作为恢复依据。恢复须有用户新的明确安排。

2026-11-29。现有测试根固定为 `integrations/codex/.artifacts/loops/b1-pe98Qg`。不要重新运行 `--prepare` 来解决登录：新根不会复用旧根的登录。没有新的模型授权要求；本流程沿用已授权的一次有界实验，每次执行仍需显式 `--run`。

## 1. 先静默预检

在 CrewBee 仓库根运行：

```powershell
node scripts/harnesses/codex/loop-experiment.mjs --resume-root integrations/codex/.artifacts/loops/b1-pe98Qg
```

默认只校验已有产物、调用官方 `codex login status` 并写入新的 `resume-attempts/preflight-*` 报告。不会读取 auth/token 文件、复制凭据、改写配置、启动登录或运行模型。也可以直接使用 `scripts/harnesses/codex/resume-experiment.mjs`，参数相同。

当前真实结果为 `not-logged-in`，`execution.attempted=false`。报告会按实际路径和 `--codex` 选项生成 PowerShell 登录命令；若只是进程错误/超时，会区分为 `check-failed` / `timeout`，不会伪称未登录。

## 2. 用户在方便操作时自行登录

**这一步可能打开登录浏览器。助手不会自行执行，请在不影响你其他工作的时间运行：**

```powershell
$previousCodexHome = $env:CODEX_HOME
try {
  $env:CODEX_HOME = 'F:\1-CrewBeeLab\CrewBee\integrations\codex\.artifacts\loops\b1-pe98Qg\codex-home'
  codex login
} finally {
  $env:CODEX_HOME = $previousCodexHome
}
```

只由官方 CLI 管理登录；不向助手提供 token，不复制真实用户 auth 文件。命令结束恢复该 PowerShell 的 `CODEX_HOME`。指定根已有 `cli_auth_credentials_store = "file"` 配置，脚本不会重建或覆盖它。再次运行第 1 步确认 ready。

## 3. 就绪后执行一次有界任务

```powershell
node scripts/harnesses/codex/loop-experiment.mjs --resume-root integrations/codex/.artifacts/loops/b1-pe98Qg --run --timeout-ms 30000
```

无论有无 `--run`，都先重新预检登录。未就绪绝不调用模型；就绪且有 `--run` 时最多启动一个 `codex exec`，使用 read-only 父沙箱、never 审批和原 fixture 提示。超时保留输出后退出，不自动重试。已有 Team guidance 仍不等于逐成员权限强制。

每次新建证据子目录，不覆盖历史日志。进程 exit 0 也不会自动认证 G3：仍须审核实际成员线程、标记值、重叠执行、消息和独立审查证据。暂不运行原生对照或其他 revision，先确认 G3。

## 参数与退出结果

| 参数 | 行为 |
| --- | --- |
| `--resume-root PATH` | 必须存在；没有隐式新建测试根 |
| `--codex-home PATH` | 可选，默认 `<root>/codex-home`；必须已存在且位于测试根内，拒绝符号链接及外部真实用户根 |
| `--codex EXECUTABLE` | 默认 codex；测试支持显式 Node `.mjs/.js` fixture，不会下载客户端 |
| `--revision ...` | v1-custom（默认）、v1b-edited、v2-resolved、rollback-host-project；已有目录与 receipt 必须有效，漂移时停止 |
| `--login-timeout-ms N` | 默认 10000；整数 1000–60000 |
| `--timeout-ms N` | 模型执行默认 30000；整数 1000–60000 |
| `--run` | 预检 ready 后执行一次；无此参数永远不执行模型 |

入口返回：0=预检就绪或进程完成，1=参数/文件等错误，2=登录预检未就绪，3=模型进程失败/超时。以 JSON 中 `login` / `execution` / `conclusion` 为详细结果，不能把返回码解释为完整 Team 验收。

`--prepare` 保留为新建 fixture 的显式入口，只准备文件与发现探针，不执行模型；本轮未重跑该准备流程。resume 不负责会话历史续跑，而是复用已登录测试环境重新执行一次验收任务。
