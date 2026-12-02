# 打包、验证与发布边界

## 2026-12-03 正式 npm 包与投稿准备

`crewbee` 继续使用根 npm 版本与普通 `v<version>` 发布标签。其他宿主使用各自包和标签。根包当前仍是 `0.2.0`，npm 已有同版本，所以下列构建是可审阅候选。

```text
npm ci --ignore-scripts
npm run pack:release
node scripts/harnesses/opencode/release-plan.mjs --check-registry
```

- `pack:release` 在独占目录编译 OpenCode、CLI 及其依赖，构建 Server bundle，复制 Git 跟踪的 bin、模板、README 和 MIT LICENSE。npm 从 staging 生成 tarball，审计路径、清单、归档类型、逐项文件字节和 npm 完整性，再从解包目录运行 CLI 并导入两套插件入口。正式输出为 `.artifacts/release/crewbee-<version>.tgz`。根 `build` / `test` 仍覆盖开发工作树，直接运行根 `npm pack` 也受显式清单保护。
- `release-plan.mjs` 默认只读离线，`--check-registry` 增加公开 npm 查询，`--version 0.2.1-next.1` 可预审拟议版本。计划会记录已占用版本、候选无效、版本或来源不匹配、缺少同 SHA-256 的宿主回执和发布授权。输出到 `integrations/opencode/.artifacts/release-materials-*`，包含 JSON、文件清单、SHA256SUMS、英文预审说明和生态索引投稿草稿。公开材料只使用固定链接、文件相对名、提交和哈希。含内部路径的原始 summary、配置和日志仅供本地诊断。
- 验证正式包的原生加载时运行 `node scripts/harnesses/opencode/release-hosts.mjs`。这会下载三款固定宿主版本 1.18.29、2.2.0、2.4.2，校验二进制完整性，再使用同一正式 tarball 运行隔离检查。随后加 `--require-hosts` 生成严格回执。Windows/macOS CI 验证出包及解包入口，固定宿主矩阵在 Ubuntu 上运行。试验覆盖 CLI 加载，GUI 和模型协作另验。

实际发布沿用经批准的 `release-ci → release-tag → publish`。维护者确定未使用的版本，确认 `package.json` / lockfile 一致，并授权正式 tag 和 npm 操作。发布 workflow 校验 tag 指向 `main` 历史中的准确提交，并检查同一个 tarball 的 SHA-256 和三份真实宿主回执。npm 读回必须与候选字节相同，之后才可将稳定版本升到 `latest`。工作流保留现有 npm 权限配置。创建 GitHub Release、提交上游文档 PR 均需相应授权。

截至 2026-12-03，官方文档继续指向 [npm 发布](https://opencode.ai/docs/build/plugins/#publish) 和 [V1 Ecosystem](https://opencode.ai/v1/docs/ecosystem/) 文档索引。该索引接受 [文档 PR](https://github.com/anomalyco/opencode/blob/dev/services/site/src/docs/v1/content/ecosystem.mdx)。未核验到插件商城的公开投稿机制。生成的生态条目供维护者审阅，尚未向上游提交。

以下为历史验证记录。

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
