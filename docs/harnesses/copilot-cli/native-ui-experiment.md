# VS Code 原生用户闭环实验记录

日期：2026-11-28。本轮仅选 VS Code；CLI 未启动，云端暂缓。

2026-11-29 后续说明：已从固定 commit 源码和安装包确认最近项目使用独立 shared-data，原命令遗漏该根；下方是历史启动记录，**不要重用该命令/旧实例登录**。新三根参数及验收条件见 [隔离核查](isolation-followup.md)。新准备实例尚未启动，本文原有 UI 结果未扩大。

## 可复现准备与实际运行

- 客户端：VS Code 1.147.0，commit `8a14f0cc1b08d531eb83255ea3764ae22aa932b5`，x64。
- 执行 `node scripts/harnesses/copilot-cli/prepare-ui-probe.mjs` 成功；调用已有公共 loader 和目标投影，无根配置修改。
- 本轮产物根：`.artifacts/harnesses/copilot-cli/native-ui-jVDkMf/`。`probe.json` 保存路径、源摘要和预备标记；其中 execution 字段仅表示准备脚本结束时的状态，不是后续 UI 运行记录。后续观察以本文为准。
- `source-v1/` 是独立复制的 CrewBee 源；`crewbee-ui-probe/.github/agents/` 是单向生成副本。此轮未编辑任一副本。
- 源摘要：`a3d75e2f6d243bf349c0a0ee108984cae9ef056dc243cb044ef8464b79ffcf5f`。
- 任务文件为 calculator.mjs 与 calculator.test.mjs。目标：Explorer 和 Analyst 分别只读调查，由独立 Reviewer 审查，Leader 汇总；任务尚未提交给宿主。
- 预备角色值 `CB_UI_ROLE_20261128_7A`，Team 规则值 `CB_UI_TEAM_20261128_7A`：**尚未通过 UI 输入，也未执行回显验证**。

实际启动方式（以本轮 probe.json 中路径替换变量）：

```powershell
$probe = Get-Content '.artifacts/harnesses/copilot-cli/native-ui-jVDkMf/probe.json' -Raw | ConvertFrom-Json
$env:COPILOT_HOME = $probe.roots.'copilot-home'
$env:COPILOT_CACHE_HOME = $probe.roots.'copilot-cache'
$env:COPILOT_AUTO_UPDATE = 'false'
code --user-data-dir $probe.roots.'user-data' --extensions-dir $probe.roots.extensions --new-window $probe.workspace
```

这些环境变量只用于本次启动进程；是否被 IDE 的具体 Copilot harness 全部采纳仍未验证。

## 实际 UI 观察

通过 computer-use 的 `sky.list_windows` 唯一匹配 `crewbee-ui-probe - Visual Studio Code`，再执行 `sky.get_window_state`。读取真实窗口截图和 accessibility tree；没有用 shell UIA 或私有数据库代替界面。

过滤后的相关原文：

```text
button Open Customizations
text Sign in to use GitHub Copilot models, or add a model with your own API key.
group Models, unavailable while in Restricted mode
group Restricted Mode: Some features are disabled because this folder is not trusted.
text Sign in to use GitHub Copilot.
button Continue without Signing In
```

欢迎层提供登录选项；底层可见实验工作区及 Chat。未点击登录、工作区信任或绕过欢迎层，因此没有获得实际 Agents 列表、可编辑字段、保存/刷新和执行证据。界面可见入口不等于该入口下角色已加载。

启动后指定 user-data 和 extensions 分别有 24 与 1 个条目。未发现安装目录 portable data，未设置 VSCODE_PORTABLE。最近项目列表出现了非实验条目，原因未验证；保留隔离不确定性，不摘录私人条目、不读取其内容。官方说明 portable data 可以覆盖隔离参数，但本机检查不支持据此归因：[Portable mode](https://code.visualstudio.com/docs/setup/portable)。

## 原生对照与判断

| 阶段 | 原生直接使用同一任务 | 本次 CrewBee 候选路径 | 已实测范围 |
| --- | --- | --- | --- |
| 准备 | 在项目维护四个 native Agent profile | 复制 Team 源，经 loader/校验投影四个 profile 与 contract | 仅 CrewBee 准备已执行；原生路径是官方功能推演 |
| 定制 | 在 Customizations 入口编辑角色配置 | 管理模式改唯一源再投影；若直接改 native 副本，须显式分叉 | 均未操作；不能统计点击数/重复编辑点 |
| 加载执行 | 选 Leader，调用成员并独立审查 | 预期同一宿主路径，额外核对 contract 来源和工具绑定 | 登录/信任阻塞，均无运行数据 |
| 升级维护 | 用户管理 native 文件版本和差异 | 额外维护源、投影、基线；候选价值为跨端复用和一致性校验 | 无真实升级或成本测量，不能断言收益成立 |

当前证据只支持“正式入口存在且可进入实验工作区；模型执行前置条件未满足”。不支持“完整 Team GUI”“两个角色确已并行”“配置精确加载”“升级保留定制”或“比原生更省操作”的结论。保留有限验证，待用户完成环境前置动作再恢复 G2–G6；不因环境阻塞否定结合机制，也不扩建 UI/运行时。

后续界面路径的官方依据：[Custom agents](https://code.visualstudio.com/docs/agent-customization/custom-agents)。官方文档调查与本轮本机 1.147.0 实测分列；不把新文档所有字段追认为旧客户端已支持。
