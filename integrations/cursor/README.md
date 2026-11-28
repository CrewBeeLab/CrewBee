# CrewBee Cursor 适配预览

本包使用 Cursor 原生 Team skill + custom subagents，版本 `0.1.0-preview.1`。这是实验适配；本地验证不代表 Cursor 真机验收通过。无新增守护进程、MCP 服务或模型调用。

## 使用发行候选包

需要 Node.js 18+；包内 CLI 已打包依赖。解压后先阅读 `plugin/crewbee-diagnostics.json`。

```sh
node crewbee-cursor.mjs verify --from plugin
node crewbee-cursor.mjs verify --from project
```

CLI 的临时插件入口（由人类执行，会启动 Cursor，会产生模型用量）：

```sh
agent --plugin-dir ./plugin
```

编辑器可在 Customize 使用 Import from Disk（若当前版本/管理员允许），选择 **plugin 子目录**；或复制到 `~/.cursor/plugins/local/crewbee-coding-team/` 后 Reload Window。不要复制整个发行包，不要同时加载同名市场插件、local plugin 和 project 投影。云端不会读取本机 local plugin：使用项目 `.cursor/agents/`、`.cursor/skills/`，或经账户/团队安装的插件。

进入 `/crewbee-coding-team` skill，使用 Custom Mode 保持整个任务的 Owner 合同；Agent 模式用于实施，Ask 模式用于只读父会话。输入目标与范围，让 Owner 按 Team 约束调用真实成员。不要把同名 `/coding-leader` 子 Agent 当作父会话的自动身份切换。

## 定制与预览

普通用户优先在 Cursor Customize 管理安装、作用域和启用状态。完整 Team 字段的图形编辑/回写尚未核实：可在原生 Agent 对话中要求“复制模板到新目录，只修改该目录的 Team 源资产，并展示差异供我审阅”，由 Agent 执行下面的底层流程。手改 YAML/Markdown 是高级/后备入口，不是普通用户必须完成的操作。当前没有 UI 与 CrewBee 的自动双向同步；若 UI 改了生成投影，保留修改并审阅冲突，不能直接重新生成覆盖。

```sh
node crewbee-cursor.mjs copy-team --from templates/general-team --out my-team
```

让 Agent 按定制要求修改新目录中的 `team.manifest.yaml`、`team.policy.yaml`、`*.agent.md`，检查差异后保存；熟悉格式的用户也可手工编辑。源原文与未知字段须保留，是否纳入版本管理由用户决定。创建 `my-cursor.json`，例如：

```json
{"client":"editor","layout":"project","constraintMode":"advisory","communication":"owner-relay","models":{}}
```

```sh
node crewbee-cursor.mjs preview --team-dir my-team --options my-cursor.json --out my-preview-v1
node crewbee-cursor.mjs plan-install --from my-preview-v1 --project PATH_TO_PROJECT
node crewbee-cursor.mjs install --from my-preview-v1 --project PATH_TO_PROJECT --accept-advisory
```

`--accept-advisory` 是使用者审阅权限差异后的明确选择；不可用于需要硬隔离的 Team。默认 strict 会拒绝当前无法强制的 Team 委派/审批等保证。安装只新增 `.cursor/` 文件及 `.crewbee/cursor/receipts/` 收据，相同文件不重复写入；任何冲突均在写入前拒绝。没有隐式扫描其他宿主配置，也不会覆盖已有规则或配置。`models` 使用 canonical agent id 和 Cursor model id；没有映射时明确采用 inherit 并报告源模型策略未应用。

升级先保留旧包，生成新目录并运行 `plan-install`。差异文件需人工审查、备份和确认后替换；本工具不自动覆盖、卸载或清理配置。回滚采用旧包和收据核对，恢复前同样确认用户改动。不要通过改动生成文件来管理 Team，修改源资产并重新生成。

项目安装后在新的 Cursor 会话确认 skill 与 agents 出现；观察子任务卡片、实际 agent ID 和结果，再运行独立 reviewer。安装哈希检查只证明包内一致性，不证明来源可信或原生权限生效。查看仓库 `docs/harnesses/cursor/` 获取研究、协作和验收清单。
