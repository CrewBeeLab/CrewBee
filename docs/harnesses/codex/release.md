# Codex 插件迭代和发布计划

## 2026-12-15 · 0.1.0-preview.3

| 阶段 | 完成条件 | 状态 |
| --- | --- | --- |
| 项目启用 | 内置和自定义 Team 差异预览、审批、重复执行、定制保护及不同仓库隔离 | 已通过离线检查和原生项目指令对照，见[记录](evidence/project-activation-2026-12-15.json) |
| 分支和 CI | 在 PR #14 对 dev 验证专用 Windows 打包、CLI 和原有 OpenCode 检查 | 通过 PR 跟进，禁止从工作区直接发布 |
| 实际协作 | 隔离授权后，给新会话一条普通只读任务，核实角色、执行重叠、证据交接和独立审查，保留脱敏回执 | 等待真实验证，单看回复标题不算选角成功 |
| 干净桌面试装 | 真实桌面安装，检查引导、差异、批准、重开会话、结果和卸载保留 | 待验证 |
| 送审 | 选定与实测字节一致的 skills ZIP，核实组织权限、开发者身份、政策声明与门户扫描 | 未上传，等待以上条件 |
| 正式发布 | 平台审核通过，维护者另行确认公开发布 | 不自动发布 |

每次修复只复测受影响链路。若归档变化，重新绑定 SHA-256、安装和执行证据，不能沿用不同版本的验收。Windows CI 使用 `scripts/harnesses/codex/verify-preview.ps1` 和固定摘要的 Codex 0.177.4，禁止上传临时 home、缓存和日志。下载目录只包含两个 ZIP、一个 TGZ、校验和、无登录探针结果与提交号。CI 归档含时间戳，核对共用文件字节和来源后再选择送审候选。

本地复查可用 `./scripts/harnesses/codex/verify-preview.ps1 -CodexBinary <absolute-path>`。参考[英文使用说明](../../../integrations/codex/plugin/README.md)、[官方桌面限定说明](https://developers.openai.com/plugins/deploy/desktop-only)及[提交要求](https://developers.openai.com/plugins/deploy/submission)。下面各版本保留为历史。

## 2026-12-14 · 本地候选 0.1.0-preview.2

构建输入为草稿 #14 的 `f6524ff` 加当前未提交改动。最终选择的输出位于本 worktree 的 `integrations/codex/.artifacts/releases/0.1.0-preview.2-8MNtFQ/`。以下哈希仅对应这次归档，重新打包的时间戳可能不同。归档目录及 CLI 临时目录均由 Git 忽略，仓库内有[脱敏证据](evidence/cli-2026-12-14.json)。未上传、送审或发布。

| 文件 | 用途 | SHA-256 |
| --- | --- | --- |
| `crewbee-codex-0.1.0-preview.2.tgz` | 项目预览，含 CLI、项目快照、市场与许可证 | `32b8f326b9fb19c6a3ad5d0959f8cc4000226262fd196ec48b772a4b99ce3dc0` |
| `crewbee-local-0.1.0-preview.2.zip` | 本地市场，先解压再注册，23 个文件 | `e96541624763d8c06de8a0319d5a4c4713189455abcf5ef9e7f14d4229cd6fed` |
| `crewbee-skills-0.1.0-preview.2.zip` | 桌面限定 Skills only 送审候选，插件根 21 个文件 | `8f6d9c847cebaf4d4af0927678bbd4d1431d55313c2b876fba4c47bc3822a834` |

本机使用现有依赖与 bsdtar 3.8.9。未运行根 build、test、pack。独立入口如下，参数为占位符。CLI 探针只针对本仓库已审阅的本地构建，执行其中的 setup 脚本。不要用它检查陌生归档。

```text
node scripts/harnesses/codex/pack.mjs
node <typescript/bin/tsc> --noEmit -p integrations/codex/tsconfig.json
node --test tests/harnesses/codex/*.test.mjs
node scripts/harnesses/codex/plugin-probe.mjs <absolute-codex-exe> <release-directory-name>
```

- pack 只选用内置 coding-team 1.0.0，生成有权限差异告警的 guidance。项目 CLI 默认 strict。市场和送审 ZIP 的插件内容来自同一目录，逐文件比对解包结果。预览 tgz 内项目回执和 CLI 帮助已复查，未打入测试、实验报告或其他宿主构建产物。未跑根 OpenCode 回归或新 CI。
- probe 使用临时 HOME、CODEX_HOME、项目和缓存、环境白名单、回环无服务代理及临时凭据存储。官方 CLI 经过 `plugin marketplace add`、`plugin list --available`、`plugin add`、`app-server`、`plugin remove` 和 `plugin marketplace remove`。只使用初始化、配置、技能列表和实验性 plugin/read RPC。CLI 0.177.4 的引导字段、缓存内容、角色碰撞对照和卸载结果见[核查说明](astra-2026-12-14.md)。没有线程或模型请求。
- [安装与使用](../../../integrations/codex/plugin/README.md)需要用户使用自己的目标上下文另行决定。setup 需要 Node 24，按[官方桌面要求](https://developers.openai.com/plugins/deploy/desktop-only)设置 `extensions["com.openai"].requires_local_executor`。送审 ZIP 根含 plugin.json、assets、skills 和 LICENSE，不含 marketplace、MCP 或 hooks。引导指向 `./skills/crewbee-setup/SKILL.md`。图标复用仓库 1024×1024 PNG。提交之前仍须核实品牌、开发者身份、支持与隐私资料、桌面资格、真实工作流、干净安装、扫描结果和公共依赖。当前没有这些批准。
- [门户](https://platform.openai.com/plugins)只接受另行授权的上传与提交。若门户拒绝本地执行标志，需由提交组织联系 OpenAI 确认。未提供自动升级器、用户配置写入或自动发布工作流。旧方案中的无本地执行预检 Skill 暂未制作。

## 历史计划与限制（以下以当日为准）

日期：2026-11-28。优先级：有限验证。没有发布包、市场条目或 CI/CD 工作流。

2026-12-03 已按最新 main 发布计划完成 [官方目录静态准备方案](marketplace-preparation.md)，列出项目 Team 预览、独立 Skill ZIP、门户材料及检查顺序。现有暂停边界继续生效。

2026-11-29 静态自审修订：本机接入、构建、打包、安装及验收仍暂停。脚本现在等待 build 后再动态加载产物，显式选定无诊断的 coding-team；仅复制列明的文档/许可证及生成资产，拒绝文档/许可证路径中的链接。归档先写 `.pending`，精确文件集/字节摘要与 smoke 成功后才改名 `.tgz`。包内使用独立说明而非仓库 README 的相对路径。仅语法检查通过，**未运行打包及上述失败路径，不是发布 gate 已验收**；`.pending` 和 staging 目录不应被分发。脚本不提供发布或自动安装入口，暂停由当前操作约束控制，不能把存在脚本理解为获准运行。

## 已写内容与实际状态

- `scripts/harnesses/codex/build.mjs`：已运行，esbuild 将公共依赖和适配器打包到 `integrations/codex/.artifacts/build`，不运行根 build/clean。
- `scripts/harnesses/codex/pack.mjs`：优先级调整前已写，**未运行、未验收**。设计为新版本目录、bundle + project assets + portable plugin + 文档/许可证、逐文件哈希、tar 解包检查；不能当作已经通过的发布流程。
- 适配器常量版本 `0.1.0-preview.1` 只标识本地原型，不改变 CrewBee 根包版本。
- 不创建 `.github/workflows/harness-codex-ci.yml` / `harness-codex-release.yml`。不因形式完整而补发布流水线。

## 候选分发结构

若后续通过价值与真机验收，候选为独立 tgz（Node 24 CLI 工具 + 原生项目资产），外加技能插件。插件 portable `plugin.json` 使用 [官方打包规范](https://developers.openai.com/plugins/build/plugins)，无需 MCP 服务即可分发工作流。原生角色安装仍是单独动作，不宣称插件安装自动发现 `project/.codex/agents`。

本机 CLI 探针版本 0.146.0 是验证点，**不是最低版本承诺**。桌面、IDE、其他系统需独立验证。bundle 依赖已有 yaml/zod/esbuild，未新增依赖或修改 lockfile；未来独立分发需核验许可证、包内容和供应链摘要。

## 安装、更新与回滚边界

当前只提供全新目录导出/verify。用户真实 `.codex` / `.agents` 配置未改。未来安装器应先显示碰撞和差异，核对先前 receipt，保留可恢复版本；不能覆盖人工修改。卸载只处理明确由适配器创建且未漂移的文件；本轮没有实现删除操作。

已启用插件的更新遵循宿主重新发现/新会话机制，角色/权限变更不得追认旧会话已应用。插件开关与项目角色是两个来源，卸载插件不等于移除项目角色。

## 重启后 CI/CD 验收门槛

只有 [status.md](status.md) 的重启条件成立才实施：隔离 typecheck、契约测试、打包解包校验、无凭据宿主加载；真实模型验收单独显式触发。先验证预览包，再考虑人工触发发布及版本/tag 对齐。正式市场提交、上传、GitHub Release、配置 token/远端审批均需另行授权；本轮未执行或配置这些动作。
