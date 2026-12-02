# 已有打包与发布候选设计

当前分发准备候选为 `0.1.0-preview.5` Owner CLI 插件预览，见 [Quickstart](quickstart.md) 与 [marketplace readiness](marketplace.md)。Windows `2.187.0` 的历史原生加载证据对应 `.1` 和指定 `.3` Owner 示例包，`.4` 有清单校验证据。市场候选可生成，实际部署、收录和 Web 集成仍未执行。

## 本地预检

```text
node scripts/harnesses/codebuddy-code/preflight.mjs
```

复用现有 esbuild、TypeScript、yaml，无新增根依赖。构建与测试生成物仅在 `integrations/codebuddy-code/.artifacts/` 的唯一目录；不调用根 build/test/pack，不清理 dist。Node 24.13.1/Windows 本机已验证；Node 20、Linux 和托管 CI 未验证。tar 需在 PATH 中。

插件包含 manifest、4 个原生 Agents、一个手动 Skill、会话 Hooks、独立 Node Hook 脚本、Team contract、README、LICENSE、checksums，共 12 文件。Hook 自包含，无运行时 npm 安装。未捆绑账户、用户配置、外部 MCP 或模型供应商配置。tar.gz 是分发存档；宿主 `--plugin-dir` 使用解包后的目录，不直接传 tar.gz。

pack 默认 owner；direct-preview 只作验证候选，文件名以 `-direct-preview.tar.gz` 结尾。tar 内逐文件 SHA-256 与存档摘要用于内容核对；归档没有设置固定 mtime，所以不承诺不同构建的 tar 字节完全相同。

## 安装、升级和回滚

本轮仅本地 `--plugin-dir <path>` 加载，见 design.md。更新生成新的目录，新会话切换路径；回滚指回旧目录；卸载为不再加载该参数。不会覆盖已有产物或用户 settings。

本地准备脚本生成独立 marketplace 清单和插件目录，用户可通过 `/plugin` 或 `codebuddy plugin install <name>@<marketplace> --scope local` 选择作用域。更新、禁用与卸载由宿主管理，继续在独立源目录定制 Team。没有上线市场条目，市场安装、缓存升级和回滚仍待实测。

## CI/CD 文件现状

- `harness-codebuddy-code-ci.yml`：PR 路径触发 + 手动；Windows/Linux × Node 20/24；类型检查、契约测试、两种模式打包、解包校验、无凭据 Hook smoke；上传候选工件。初始交付没有托管运行证据；PR 自动 CI 状态另见对应提交检查，不代表原生宿主验收。
- `harness-codebuddy-code-release.yml`：仅手动，默认 prepare。`publish_draft=true` 是明确的远端上传入口；要求已存在 `codebuddy-code-v<adapterVersion>` tag 与校验 HEAD 一致，再进入 `codebuddy-code-release` environment 创建 GitHub draft/prerelease。
- environment 名字不等于审批已配置。本任务未配置保护规则或 token，也未执行远端动作。草稿只发布 owner 模式；没有 npm/市场自动上传。
- `release-candidate.mjs` 只在一个干净 CI 预检候选下准备本地文件；不自行创建 tag、提交或推送。重复候选会拒绝，避免拿错版本。

按照用户最新要求，先验证真实用户增益与原生角色读取。发布正式版本、创建/推送 tag、上传草稿/市场和远端设置变更都仍需明确授权；当前不请求这些权限。

## B2 原生预检补充（2026-11-29）

已用官方摘要校验的 Windows 原生 2.187.0 完成 manifest validate、inline 插件发现及 4 Agent 重载计数核对；不是完整用户验收。`host-preflight.mjs` 和 `host-api-probe.mjs` 提供独占配置目录下的本地复核入口，参数、日志与失败边界见 status.md。两者不下载、不全局安装、不登录、不发布。

本轮暴露 CLI `agents --json` 分派冲突、插件 Leader 未进入 Web 派发目录，以及所测 settings PUT 路由 404；尚不能把 CLI 校验通过作为发布门槛全部满足。普通项目角色编辑后的目录刷新也未闭环。保留既有候选及工作流，不扩展或运行 CD；宿主二进制、实验副本和本地日志留在忽略的 `.artifacts/`，不加入 CrewBee 发布包。

后续单次重启已证明普通项目角色描述 B 可被新进程读取；仅 plugin reload 不足，模型行为与完整 Team 升级回滚仍未验收。`.2` 将这些范围写入生成 README、contract.support、pack 报告和本地预检输出；Skill 在无法确认主角色绑定时要求停止，不复制或覆盖用户角色。pack 的 validation 字段是打包当时的记录；预检另附 smoke 执行结果，不将历史原生观察转成当前包的 `realHostExecuted=true`。

## 自审后的候选完整性边界

pack 只传枚举出的生成文件给 tar，失败保留 `.partial`，成功后才生成最终 `.tar.gz` 与报告。`release-candidate.mjs` 要求当前 checkout 干净，选中预检记录为同一 HEAD 且全程干净；实际 archive、pack 报告、预检及 smoke 的摘要必须一致，解析真实路径后均在本宿主工件根内。写入的是已验证的同一字节快照，已有候选目录仍拒绝覆盖。

旧预检缺少 sourceRevision/sourceClean 会被拒绝；不得手工补写证据绕过。将来获准准备候选时，应在干净 checkout 重新预检。本轮没有执行该完整流程或远端发布；`.3` 的定向检查不等同于发布门槛全部满足，版本对应证据见 status.md。
