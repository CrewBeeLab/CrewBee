# 打包、验证与发布边界

2026-11-29 自审修正：候选构建只复制 Git 已跟踪的 bin/templates/根 shim/README/LICENSE 文件（采用当前文件内容；新增发布输入须先纳入 Git），拒绝链接及目标覆盖，避免临时资料随递归目录进入包。生成 dist 仍来自独占输出目录。release-candidate 的 tgz 上传须所有步骤成功；always 上传的 release-evidence 仅含诊断日志/摘要。失败输出可保留在本地独占运行目录用于诊断，不是通过预检的包；latest.json 仍只表示上一次完整 verify 成功，使用前核对 runRoot/hash 和另存的宿主 gate 结果。

此版本将已启用 Team 的读取/严格正文错误改为初始化失败；修复配置或显式禁用损坏来源后重启，不自动替换成默认 Team。旧“跳过损坏角色继续启动”的行为有意收紧，正常局部覆盖和默认配置创建保留。尚未发布，不提升包版本；公共 strictBody 冲突诊断依赖 PR #12 的合成树。

本轮继续发布同一个 `crewbee` npm 包，不新增 OpenCode 专属包名或市场。V1 `server` 与 V2 `setup` 同一 bundle；当前源码版本 0.2.0，本轮没有提升版本，生成的 tgz 是未发布候选，不能冒充已存在的同版本 registry 包。

## 本地可复验入口

```powershell
node scripts/harnesses/opencode/verify.mjs
node scripts/harnesses/opencode/local-host-round.mjs <已有的OpenCode2.x可执行文件>
node scripts/harnesses/opencode/upgrade-round.mjs <已有的OpenCode2.x可执行文件>
node scripts/harnesses/opencode/g3-entry.mjs prepare <已有的OpenCode2.x可执行文件> <provider/model>
node scripts/harnesses/opencode/host-smoke.mjs 1.18.29
node scripts/harnesses/opencode/host-smoke.mjs 2.2.0
node scripts/harnesses/opencode/host-smoke.mjs 2.4.2
```

`verify` 使用已有 node_modules 中的 TypeScript/esbuild，不安装根依赖。若尚无依赖，请在专用干净 checkout 按现有流程安装，不能在并行共享 checkout 改 lockfile。脚本不清理共享 dist，所有输出在 `integrations/opencode/.artifacts/verify-*`；失败日志保留，不自动删除。`latest.json` 只在完成后更新。Node 24 为本轮验证环境；package engines 继承 >=18，不把一次 Node 24 运行视作所有 Node 版本验收。

内容：独立编译 OpenCode 适配及公共依赖、CLI；bundle 双入口；复制既有 bin/templates；运行 OpenCode 契约测试、Team 资产测试与 CLI version smoke；复制 package metadata 但移除 staging lifecycle scripts；使用 `npm pack --ignore-scripts`；检查 npm files 清单与 SHA-256。依赖继续沿用根 package 的 yaml/zod，未加依赖。源码型声明与原有 bin 入口保留；包清单无测试日志、宿主下载、私有资料和用户配置。

host smoke 下载固定版本官方平台包、校验 npm dist integrity、检查 archive 路径、解包候选 tgz；1.x debug agent，2.x debug agents --standalone。配置/数据/cache/appdata 全部隔离，环境不传 provider key；无真实推理、账户开通或全局安装。下载失败是环境失败，不能算加载通过。网络下载与官方 binary 启动仍是外部工具执行，应保留版本和完整性记录。

已从官方渠道下载的宿主平台 tgz 可作为第三个命令参数复用，例如 `host-smoke.mjs 2.4.2 <host.tgz>`；脚本仍回读固定版本 metadata 并校验完整性，不直接信任文件名。

## CI / CD

PR #23 首轮 CI 的 2.4.2 缺失 Agent 已定位为 smoke 的 npm-style file: 引用；改用标准 file:// 目录 URL，保留 2.4.2 与全部 Agent 断言。OPENCODE_PRINT_LOGS 打开且 failure.json 纳入失败证据上传。首轮 1.18.29/2.2.0 已成功，本地不重复；修复后的 2.4.2 仍由自动 CI 验收，见 status.md 的记录。候选工作流失败也保留诊断，并不意味着允许发布失败候选。

G5 补充：upgrade-round 使用同一插件候选，准备并保留五套 Team 快照，真实加载显式冲突决策与回滚，核验未知字段/原文和 prompt 摘要；不是自动升级命令，也不修改用户现有目录。2.4.1 已通过。G3 prepare 不发模型请求；run 必须由用户完成隔离 provider 配置并明确声明，见 [前置与执行说明](g3-provider-runbook.md)。本轮只验证准备及拒绝误运行保护，没有执行模型 run；不把它接入无凭据 CI 自动发请求。

2026-11-29 新增 local-host-round：复用已安装的 2.x binary，不下载、不改全局安装；校验/解包候选 tgz，在隔离配置内对比原生 Markdown Agent 与 CrewBee 定制 Team 的真实发现、prompt 指纹及进程重启重载。已在 Desktop 2.4.1 附带 CLI 通过；它没有模型请求、GUI 编辑、升级冲突或热重载验收。现有下载型 smoke 与发布矩阵不因这一单版本结果宣称全部通过。

- `harness-opencode-ci.yml`：PR 路径触发和人工触发；固定 1.18.29 / 2.2.0 / 2.4.2 matrix，各自编译、测试、打包及真实无凭据加载。只读仓库权限。
- `harness-opencode-release.yml`：仅人工触发的候选预检；全矩阵加载后保存候选 tarball/证据。不申请 npm token，不 bump/tag/commit/publish，不宣称已配置环境审批。
- 真正 CD 保留现有 `release-ci → release-tag → publish` 单入口链，避免两套脚本竞争版本与 dist-tag。本轮没有运行 Actions 或更改远端。新增安全门整合请求见 [integration-requests.md](integration-requests.md)。

## 人类安装、更新、回滚

正常用户继续现有 `setup` / `doctor` / `update`；特定版本应显式选定并记录。真实升级前保留 plugin 配置与 Team 资产版本；候选先在隔离配置加载。失败则恢复此前选定插件版本与 Team 版本、重启新会话，再 doctor/inspect；不靠删除用户会话数据库修复插件。卸载沿用现有 CLI，先检查影响范围并获取用户确认。不会自动删除定制 Team。

真正发布仍需用户另行授权提交、推送、运行远端发布；当前不需要为完成本地交付提前请求这些权限。
