# Harness 插件构建、分发与官方目录调研

## 工程实施与发布入口（2026-12-03）

本轮将调研落到独立构建、归档校验、发布计划及候选 CI。脚本统一位于 [scripts/harnesses](../../scripts/harnesses/README.md)，工作流负责环境与薄调用。下表链接各自英文 PR 和维护者操作指南；精确提交、CI、合入与剩余阻塞以 [控制文档](CONTROL.md) 为准。下方 12 月 2 日的完整调研保留为历史依据。

| Harness / 实施 PR | 本轮交付 | 发布路径与仍需处理的条件 |
| --- | --- | --- |
| OpenCode [#55](https://github.com/CrewBeeLab/CrewBee/pull/55) | 独立 staging、根包白名单、同归档宿主与 registry 摘要校验、生态投稿草稿 | [指南](opencode/release.md)：npm `crewbee`；当前 0.2.0 已占用，维护者确定新版本和 npm 权限后才发布；官方生态索引另交文档 PR |
| DeepSeek Harness [#49](https://github.com/CrewBeeLab/CrewBee/pull/49) | repository 元数据、归档与源提交绑定、预览计划、Discover 草稿 | [指南](deepseek-harness/release.md)：独立 npm `preview`，首发权限和 registry 按名安装后续；未查明官方目录投稿 API |
| Gemini CLI [#46](https://github.com/CrewBeeLab/CrewBee/pull/46) | 工作流内归档校验迁入脚本、成品仓库布局、Gallery 资料 | [指南](gemini-cli/release.md)：确定独立公开仓库，添加 topic，固定 Release 后验远程安装；Gallery 自动抓取仍需观察 |
| Kimi Code [#51](https://github.com/CrewBeeLab/CrewBee/pull/51) | 示例 ZIP 补 MIT 与展示元数据，许可与通用自定义导出分离，Python 发布预检 | [指南](kimi-code/release.md)：先独立预览 ZIP；模型权限、真实安装和 Work 送审能否进入 Code 目录仍待确认 |
| Claude Code [#52](https://github.com/CrewBeeLab/CrewBee/pull/52) | 原生插件目录、自建 marketplace、送审资料；发布沿用已审候选 ZIP | [指南](claude-code/release.md)：公开成品来源、原生安装/Hook、发布者与数据说明、门户账户及审核 |
| Cursor [#53](https://github.com/CrewBeeLab/CrewBee/pull/53) | 桌面插件成品与表单资料分开，归档/源码摘要校验，独立预览发布门禁 | [指南](cursor/release.md)：公开目录、Logo、发布者资料和应用内验证；新版 Grok TUI 另验 |
| GitHub Copilot [#47](https://github.com/CrewBeeLab/CrewBee/pull/47) | 固定源码插件与 marketplace 归档、Awesome Copilot 送审草稿 | [指南](copilot-cli/release.md)：公开成品目录及不可变 SHA、Vally 与原生安装/卸载，再提交官方社区目录 |
| CodeBuddy Code [#54](https://github.com/CrewBeeLab/CrewBee/pull/54) | Owner 成品、自建市场、可审阅 CNB 条目/补丁、发布前同归档复验 | [指南](codebuddy-code/release.md)：确定公开分发目录、原生 Leader/Hook 闭环、发布身份和 CNB 投稿权限 |
| WorkBuddy [#50](https://github.com/CrewBeeLab/CrewBee/pull/50) | 项目/专家团归档、版本与许可检查、结构化发布计划 | [指南](workbuddy/release.md)：项目 ZIP 可先预览；专家团仍受 `setting.json` / `settings.json` 官方契约冲突、作者/头像和桌面验收限制；不替自定义资产声明许可 |
| Antigravity [#48](https://github.com/CrewBeeLab/CrewBee/pull/48) | author/图标候选、归档复验、合作伙伴材料；私密联系人不进入 CI artifact | [指南](antigravity/release.md)：真实主体/联系人、公开来源、固定宿主工具调用与合作伙伴审核 |
| Qwen Code [#45](https://github.com/CrewBeeLab/CrewBee/pull/45) | 版本化原生扩展归档、固定 HTTPS 地址计划、Discover 草稿 | [指南](qwen-code/release.md)：授权 Release 后检验直接 URL 安装；不依赖多附件自动选择，不假设有公开商店投稿 |
| TRAE [#44](https://github.com/CrewBeeLab/CrewBee/pull/44) | 版本化 Subagent 导出包、归档边界检查、GitHub 预览计划 | [指南](trae/release.md)：先发布离线导出预览；原生执行与当前载体的公开投稿契约未确认 |
| Codex [#14](https://github.com/CrewBeeLab/CrewBee/pull/14) | 仅静态发布方案：项目角色与独立可用 Skill ZIP 分开 | 本机构建、打包、接入与验收继续暂停；没有启用新的 CI 或商城提交 |

统一发布顺序：从精确提交生成候选并通过 CI → 审阅归档摘要、许可和来源 → 补齐该渠道的原生证据、发布身份与权限 → 维护者批准外部动作 → 发布已审阅的相同字节 → 回读 registry/Release 并验证安装 → 再观察目录收录。平台目录审核和账号授权不能由本地计划中的布尔值代替。

本轮未执行 npm publish、推发布标签、创建 Release、设置远端仓库/topic 或提交商城表单/上游 PR。普通 `v*` 仍只供 OpenCode 根发布链使用；Gemini 的 `v*` 计划仅允许独立分发仓库。候选 Actions artifact 有保留期限，不能冒充永久下载入口。

### 维护者最小操作

1. 选择第一批对外预览渠道及版本。OpenCode 需新的未占用版本；其他宿主使用自己的预览版本。构建、摘要和资料准备不需要先登录商城。
2. 确定 Git 成品的公开存放位置。Gemini 需要独立扩展仓库；Claude、Cursor、Copilot、CodeBuddy 的成品目录必须在平台实际可读取的位置，并给出固定提交。不能把只有 TypeScript 源码的适配器目录当成可安装插件。
3. 对 npm 渠道确认 `crewbee` 和 `crewbee-deepseek-harness` 的发布权限；如使用 Trusted Publishing，在 npm 配置准确的仓库、workflow、环境与允许动作，使用满足官方要求的 Node/npm 版本。不要把 token 写进仓库或送审材料。[npm 官方说明](https://docs.npmjs.com/trusted-publishers/)
4. 对人工送审渠道补真实主体、联系人、图标/支持入口和条款确认。Claude/Antigravity 等私密资料留在本地或官方门户，不进入公共 CI artifact。Cursor 应用内测试、Kimi 模型权限、WorkBuddy 官方契约等缺口按分项指南处理；没有这些证据时不得勾选已验证。
5. 审阅候选提交与摘要后，再批准对应发布/送审动作。发布后核对远端字节和原生安装，再记录官方目录的实际收录结果。GitHub 预览分发和商城审核可以分阶段推进。

核查日期：2026-12-02（Asia/Shanghai）。13 个负责 session 分别核对官方文档、源码和现有产物；主线程复核分发类型、OpenCode 依赖图与根 npm 包清单。这里的“有提交渠道”不等于 CrewBee 已获审核或完成原生验收。本轮不登录、不操作桌面、不调用模型、不实际发布。分支与合并最新状态见 [控制文档](CONTROL.md)。

## 建议与渠道总览

优先保留一份 Team 源资产，按宿主生成独立、固定版本的产物。先通过 GitHub 预览归档形成可复现下载入口，再接入确有公开机制的宿主目录；不为凑“上架”把完整 Team 降成无法独立工作的 Skill。Actions 产物会过期，也不等于正式发布。

| Harness | 官方中心/提交机制 | 推荐分发路线 | 当前发布前缺口 |
| --- | --- | --- | --- |
| OpenCode | V1 官方生态索引接受文档 PR；未查到公开插件商店提交机制 | 现有 npm crewbee + 固定 Release，申请生态收录 | 新发布版本、同一正式 tarball 的 V1/V2 验证、npm 权限 |
| DeepSeek Harness | 内置官方目录无已查明公开投稿；社区 GitHub topic 与自建 Discover 可用 | 独立 tarball → npm preview → 可选自建索引 | npm 包权限、repository 元数据、registry 包名安装 |
| Gemini CLI | 官方 Gallery 自动发现公开仓库 topic 并校验 | 独立扩展仓库/Release → Gallery | 公开分发布局、topic、真实远程安装与收录 |
| Kimi Code | Official/Curated/Custom 目录；Work 个人插件送审已公开，但与 Code 收录关系未确认 | 独立 ZIP Release + 可选自建目录 | ZIP 补 MIT 正文、作者/展示元数据、收录范围确认；模型权限仍阻塞 |
| Claude Code | Anthropic Directory 有门户送审；默认官方市场不是通用 PR 投稿入口 | GitHub 插件目录/归档 → 自建 marketplace → Directory | 可直接读取的成品目录、发布者与数据说明、原生验证、账号 |
| Cursor | 官方桌面市场有提交表单；新版 Grok TUI 索引另有 PR 机制 | 先固定桌面预览；准备公开成品插件仓库再送审 | 应用内验证、公开根目录、Logo/发布材料；新版 TUI 另验 |
| GitHub Copilot | Awesome Copilot 有外部插件提交表单和审查 | 固定 Git 插件目录 + 自建 marketplace → 官方社区目录 | 成品目录/tag或SHA、真实安装/Hook验证、提交者与元数据 |
| CodeBuddy Code | 腾讯 CNB 官方市场公开接受贡献 PR | GitHub Owner 预览 → 自建市场安装更新 → CNB PR | 市场索引、维护者及 Hook 说明、原生 Leader 闭环 |
| WorkBuddy | 开放平台可提审 Skill/专家/专家团；桌面通用插件投稿规范未查明 | 当前先项目 ZIP；专家团确认契约后提审 | 真实头像/作者/许可、桌面验收；setting/settings 官方模板冲突 |
| Antigravity | 官方合作伙伴 Marketplace 有公开表单 | 独立 CLI 归档 → 公开插件仓库 → 合作伙伴审核 | author、方形logo、联系人/组织资料、工具名兼容和实际调用 |
| Qwen Code | 支持自建 Discover；未查到第三方通用商店公开提交机制 | GitHub Release 附件的直接 HTTPS URL | 远程安装验证；自建目录/npm需独立布局；避免附件自动选择误判 |
| TRAE | 有官方市场，未查到面向当前载体的公开投稿规范 | Subagent 离线导出/GitHub预览；Skill/VSIX另论 | 原生执行、载体选择及公开提交契约 |
| Codex | OpenAI 插件门户支持 ZIP 送审；纯 Skill 也可提交 | 本机暂停；恢复后先区分项目角色与可独立 Skill 插件 | 尚未验证的独立插件 ZIP、图标/元数据、角色依赖、发布身份 |

## 构建与发布边界

- 复用各宿主既有隔离构建、契约与归档 CI。跨平台测试和摘要只证明该产物，不替代原生安装、协作、GUI、权限及升级验证。
- 固定源码提交、宿主版本和依赖；每个宿主使用独立版本、文件白名单、归档与校验记录。更新前保留源 Team、旧归档和用户覆盖，确认卸载范围。
- 根普通 `v*` 标签会触发 OpenCode 的 npm 发布流程。其他宿主必须使用独立标签/仓库与受控工作流，不能借用根版本、npm dist-tag或仓库 Latest。
- 实际建分发仓库、改 topic、推发布标签、创建 Release、npm publish、填写表单或向官方提交 PR，均不在本轮执行范围。先把材料补全，再给维护者审阅。
- 官方文档变化可能快于实测。Cursor 在 11 月 30 日公告更名 Grok Build，新 TUI 与现有桌面适配须分开；Gemini/Qwen 等新版本文档不得自动扩大已有兼容范围。
- main 晋级的独立审查发现 OpenCode 插件 92 个源码输入、根 CLI 74 个输入在候选与原 main 之间完全一致，未引用其他 adapter。实际 npm dry-run 仍收录其他适配器的 104 个编译文件、389,905 字节；这是后续正式发包前的隔离/体积事项，不是发现了加载回归。当前根版本 0.2.0 未变，合入本身不会创建发布标签。

## 分项调研与官方证据

以下保留各 session 的当日完整调研快照。个别“main 尚未包含工作流”的叙述反映调研时状态，合并后以控制文档为准。独立发布前仍应刷新官方规则及产品验证。

## opencode

截至 **2026-12-02**，CrewBee 的 OpenCode 插件应继续通过现有 npm 包 `crewbee` 分发，GitHub Release 可提供固定版本的候选归档和校验值。OpenCode 官方 V1 文档有接受 PR 的生态索引。**未查到公开的 OpenCode 插件商店提交机制、上传接口或审核规则。** 维护者 11 月 17 日确认商城在路线图上，截至本次核查未找到已开放的提交入口。 [官方构建与发布文档](https://opencode.ai/docs/build/plugins/#publish) · [V1 生态索引](https://opencode.ai/v1/docs/ecosystem/) · [维护者回复](https://github.com/anomalyco/opencode/issues/28696#issuecomment-6931979175)

| 载体 | 官方构建与加载方式 |
|---|---|
| Server 插件 | V1 用 `@opencode-ai/plugin` 和 `plugin` 配置；V2 用 `@opencode/plugin`、`plugins` 和带 `id`、`setup` 的默认导出。V1 ≥1.18.29 可与 V2 共用默认导出，由 `server`、`setup` 分别接入。npm 包可导出 `.` 或 `./server`，也支持项目和全局本地插件。 [V1 文档](https://opencode.ai/v1/docs/plugins/) · [双入口迁移](https://opencode.ai/docs/build/plugins/migrate-v1#support-v1-and-v2-from-one-package) |
| TUI、Desktop Extension、RPC | V2 可在同一 npm 包增加 `./tui`、`./gui-experimental`、`./rpc`。仅 TUI 的插件配置在 `cli.json`。Desktop GUI 从全局 `opencode.json(c)` 加载，GUI 出包需单文件 CommonJS，官方提供 Vite preset。 [插件包结构](https://opencode.ai/docs/build/plugins/#parts) · [TUI](https://opencode.ai/docs/build/plugins/cli/) · [GUI 构建](https://opencode.ai/docs/build/plugins/gui#build-the-bundle) |
| Skill、Agent | Skill 用项目或全局目录中的 `SKILL.md`，V2 另支持自建 HTTP `index.json` 目录和 Console 工作区分享。Agent 用 `.opencode/agents/*.md`、全局 `agents/` 或 V2 `agents` 配置。两者可按文件分发。CrewBee 完整 Team 的加载与委派仍由其 Server 插件提供。 [Skills](https://opencode.ai/docs/skills/) · [Agents](https://opencode.ai/docs/agents/) |

**用户安装、更新和移除。** 现行 V2 文档提供 `opencode plugin add crewbee@<版本>`、`plugin list`、`plugin check`、`plugin update <配置目标>`、`plugin remove <配置目标>`。精确版本固定，裸包名和 `@next` 需手动更新，`@latest` 或版本范围会跟踪更新。V2 也支持 Git 仓库和本地目录，`plugin add` 不直接接收 tarball。桌面 `Settings → Extensions → Plugins` 的开关只控制 GUI。V1 可通过 `plugin` 数组增删条目并重启，CrewBee 用户也可继续用 `npx crewbee@latest setup`、`update`、`uninstall --dry-run` / `uninstall`。现行 V2 文档对应的新功能应按目标客户端核验。CrewBee 已有真实无模型加载证据为 1.18.29、2.2.0、2.4.2，最新 2.4.3 未纳入该证据。 [V2 插件管理](https://opencode.ai/docs/plugins/#manage) · [桌面入口](https://opencode.ai/docs/plugins/#desktop) · [CrewBee 安装指南](https://github.com/CrewBeeLab/CrewBee/blob/main/docs/guide/installation.md) · [宿主矩阵](https://github.com/CrewBeeLab/CrewBee/actions/runs/46189265579)

**可提交范围。** 现有 `crewbee` 已有 npm manifest、MIT 许可证、仓库和问题链接、双入口 bundle、CLI 与模板，具备 Server 插件分发结构。下一次发布需要未占用版本和正式产物的回读验证，当前 `latest`、`next` 都仍指向 `0.2.0`。如果申请 V1 生态收录，可向 OpenCode `dev` 的 `ecosystem.mdx` 提交一条文档 PR，准备简短描述、仓库链接、安装说明与实际兼容范围，需要 GitHub 账号及对外提交授权。未发现特殊 manifest、签名、截图或单独审核材料的公开要求。GitHub Release 归档由 CrewBee 维护，自建 Skill 目录适合分发 Skill，第三方社区目录各自收录。 [CrewBee manifest](https://github.com/CrewBeeLab/CrewBee/blob/main/package.json) · [npm dist-tags](https://registry.npmjs.org/-/package/crewbee/dist-tags) · [生态索引源码](https://github.com/anomalyco/opencode/blob/dev/services/site/src/docs/v1/content/ecosystem.mdx) · [上游 PR 规则](https://github.com/anomalyco/opencode/blob/dev/CONTRIBUTING.md)

**发布建议与隔离。**

1. 沿用 `release-ci → release-tag → publish`。从干净 checkout 构建一次，检查正式 tarball 的文件清单和 SHA-256，并用**同一个 tarball**验证 V1/V2 真实加载。需要对外预览时先发独立预发行版本到 `next`，回读 registry 包验证后再考虑稳定版本。现有 publish 流程已有打包和 registry 回读，可补正式归档的固定 V1/V2 门禁。 [现有发布工作流](https://github.com/CrewBeeLab/CrewBee/blob/main/.github/workflows/publish.yml) · [候选工作流](https://github.com/CrewBeeLab/CrewBee/blob/main/.github/workflows/harness-opencode-release.yml)
2. Gemini 和 Kimi 已有独立预览归档，但**归档分开，根 npm 包仍有混入风险**。目前 `tsconfig` 编译整个 `src`，npm 白名单放行整个 `dist`，其他宿主编译产物可能进入 `crewbee`。合入 `main` 前应比较合成树的正式包清单，并核对 OpenCode 入口、依赖和加载结果。`dev` 的 #39 已有 V1 SDK 分阶段准备及通过记录，#41/#42 的独立归档并未验证根包边界。 [根构建范围](https://github.com/CrewBeeLab/CrewBee/blob/dev/tsconfig.json) · [#39 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46741569798) · [Gemini #41](https://github.com/CrewBeeLab/CrewBee/pull/41) · [Kimi #42](https://github.com/CrewBeeLab/CrewBee/pull/42)
3. 宿主运行也需要隔离。CrewBee 会调整 OpenCode 内置 Agent 的可见性，并注册委派工具。候选使用独立配置、数据和缓存，V2 用 `--standalone`，避免共享服务影响结果。发布、移动 dist-tag、创建 GitHub Release 或提交生态 PR 均需相应权限和授权。若改用 npm Trusted Publishing，需要 npm 包维护者为 GitHub workflow 配置 OIDC 和所需操作权限。 [CrewBee V2 入口](https://github.com/CrewBeeLab/CrewBee/blob/main/src/adapters/opencode/v2/plugin.ts) · [OpenCode 私有服务](https://opencode.ai/docs/cli/#background-service) · [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)

本次为只读调研。既有验收覆盖加载和定制重载，Desktop Team 编辑往返、真实模型协作与自动升级仍待验证。

## deepseek-harness

截至 **2026-12-02**，DeepSeek Harness 的分发路线已核实。**CrewBee 可先通过 GitHub 预览归档和独立 npm 包分发。DeepSeek 有内置官方目录，但未查到公开提交机制。** 核对基线为 DeepSeek 官方 `master` 提交 `841f76d`，发布于 11 月 28 日，对应 `0.2.3-alpha.3`。npm 的 `alpha` 指向此版本，而 `latest` 和 `next` 均指向 `0.2.2-rc.5`。CrewBee 应继续标明验证过的精确版本。 [官方提交](https://github.com/deepseek-ai/deepseek-harness/commit/841f76d3c51966375ebed9b25512ebce4ac02079) · [npm dist-tags](https://registry.npmjs.org/-/package/@deepseek-ai/dsh/dist-tags)

### 1. 官方载体与构建

- **Plugin / Extension** 通过 Cordis 插件和 npm bundle 分发。`package.json` 的 `dsh.bundle.patch` 指向组合补丁。包内需要包含补丁、可解析的运行入口及其引用资源。Cordis 模块可用 `apply(ctx)` 注册能力，通过 `inject` 声明宿主服务。兼容检查优先使用 `engines.dsh`，缺省时读取 DSH peer 依赖。CrewBee 使用预构建 ESM，现有归档已验证可直接装入。 [插件开发](https://deepseek-harness.github.io/deepseek-harness/develop/basic/) · [Bundle 规范](https://github.com/deepseek-ai/deepseek-harness/blob/master/.agents/notes/implemented/architecture/2026-08-05-profile-plugin-bundles.md)
- **Agent** 用声明式 preset 配置角色及其子插件，随 bundle 安装后可在新会话选择。Settings 提供只读配置查看，Creator 可辅助创作。**Skill** 是扫描目录中的 `<name>/SKILL.md` 或 `<name>.md`，需要 `name` 和 `description`，可放进项目的 `.dsh/skills` 或 `.agents/skills`。CrewBee 的四角色协作依赖 preset 与运行插件，单独分发 Skill 无法交付这套行为。 [Agent preset](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/preset/agent-preset/README.md) · [Preset UI](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/client/ui-agent-preset/README.md) · [Skill 文件规范](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/skill-filesystem/README.md)

### 2. 用户原生安装、更新和卸载

- **安装**可从 Web 的 **Plugins → Add plugin** 输入 npm 精确版本、Git 地址、tarball 或绝对本地路径。CrewBee 已实测 `dsh plugin --profile web add ./crewbee-deepseek-harness-0.1.0-preview.1.tgz --ignore-scripts`。启动 Web 后，在新会话选 `research-preview-team · research-preview-leader`。 [官方安装界面](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/client/ui-plugin-manager/README.md) · [CrewBee 安装指南](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/deepseek-harness/README.md)
- **更新**时，符合条件的第三方 npm 包在 **Installed → Versions** 提供版本选择和 **Show prereleases**。符合条件的 Git 包可从 Discover 更新到同仓库、同目录的新固定提交。当前 tarball 路线使用明确版本的本地归档替换，先保留 Team 源文件、旧归档和 profile 覆盖，再核对新角色。**卸载**用插件详情中的 **Uninstall**，或 `dsh plugin --profile web remove crewbee-deepseek-harness`。CrewBee 已验证重启后四个 preset 全部消失。 [官方更新与卸载](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/boot/plugin-manager/README.md) · [CrewBee 原生验收](https://github.com/CrewBeeLab/CrewBee/actions/runs/46736317607)

### 3. 官方目录、社区发现与自建索引

| 渠道 | 核实结果 |
|---|---|
| **DeepSeek 官方目录** | Plugins 中有随安装版本提供的官方项目及按需安装项。目录由 DeepSeek 在源码维护并编入发行版。未查到第三方公开提交机制、审核材料清单或托管商店发布入口。官方贡献说明目前也暂停接收外部 PR。 [官方目录实现](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/util/official-bundles/README.md) · [贡献说明](https://github.com/deepseek-ai/deepseek-harness/blob/master/CONTRIBUTING.md) |
| **社区发现** | 官网的「社区插件」直达 GitHub `dsh-plugin` 主题页。官方建议给自己的仓库加该 topic，供用户发现。该入口是社区列表，官方目录收录另有其源码名单。 [DeepSeek 官网](https://www.deepseek.com/harness/) · [主题页](https://github.com/topics/dsh-plugin) |
| **自建 Discover 索引** | 官方提供实验性的 **Custom plugin indexes**，默认无索引源。用户可在自己的 profile 添加 HTTPS `index.json`。CrewBee 可用官方生成器发布静态索引，条目指向精确 npm 版本或带包目录的 Git commit。宿主校验格式和安装兼容性，索引内容由维护方负责。 [官方索引规范](https://deepseek-harness.github.io/deepseek-harness/guide/plugin-market) · [参考生成器](https://github.com/deepseek-ai/deepseek-harness/tree/master/apps/plugin-market-generator) |

### 4. CrewBee 现有产物与发布缺口

`crewbee-deepseek-harness@0.1.0-preview.1` 已有 bundle manifest、运行入口、版本约束、MIT LICENSE、第三方许可声明及英文说明。23 文件归档已通过 Windows 和 Linux 的原生安装与卸载验证，专用 CI 17/17 通过。**现有归档可以作为 GitHub Release 附件，也具备独立 npm 预览包的基础。** 公开 npm 查询返回 404，只能确认当前未查到公开包。首发仍需维护者确认包名和发布权限。若采用 GitHub OIDC provenance，当前 manifest 还需要补上与 GitHub 仓库匹配的 `repository.url`。 [现有清单](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/deepseek-harness/package.json) · [实测归档](https://github.com/CrewBeeLab/CrewBee/actions/runs/46736317607/artifacts/15535128544) · [npm provenance 要求](https://docs.npmjs.com/generating-provenance-statements/)

当前 `integrations/deepseek-harness/` 是**源码构建入口**，Git 目录缺少生成的 `cordis.patch.yml`、`plan.json` 和编译入口。若要支持直接 Git 安装，需要建立包含完整构建产物的发布目录或专用仓库，并用固定 commit 验收；现阶段用 Release tarball 即可。 [当前目录](https://github.com/CrewBeeLab/CrewBee/tree/dev/integrations/deepseek-harness) · [构建脚本](https://github.com/CrewBeeLab/CrewBee/blob/dev/scripts/harnesses/deepseek-harness/build.mjs)

### 5. 推荐发布路线

1. **先发布 GitHub 预览归档。** 从获准的发布提交复用现有 CI，锁定宿主与 Node，检查归档清单、SHA256、SRI、Git 来源及原生安装和卸载。由有仓库写权限的维护者批准后创建预览 Release，附上原始 tarball 和校验记录。 [现有 CI](https://github.com/CrewBeeLab/CrewBee/blob/dev/.github/workflows/harness-deepseek-harness-ci.yml) · [GitHub Release 权限](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)
2. **再发布独立 npm `preview`。** 经维护者授权，用有权限的 npm 账号发布同一归档。随后比较 registry SRI，并用空 Web profile 实测 `crewbee-deepseek-harness@0.1.0-preview.1` 的按名安装。后续可另设 OIDC 发布工作流，由维护者配置包级信任和审批。若需要原生发现，再将已验证的 npm 版本加入 CrewBee 自建索引。 [npm 公共包发布](https://docs.npmjs.com/creating-and-publishing-unscoped-public-packages/) · [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)

### 6. 与 OpenCode 主包的隔离风险

DeepSeek 有独立包名、入口、输出目录和 CI。根 `crewbee` manifest 未声明 DSH 依赖。**需要优先核对的是根归档内容**：当前根 `tsconfig.json` 编译整个 `src/**/*.ts`，而根 npm 包收录整个 `dist`。据此静态判断，若把当前 `dev` 提升到 `main` 后重打根包，DeepSeek 适配器的编译文件可能随根包进入发布物。建议把根包归档差异和 OpenCode 安装 smoke 作为提升前的检查，并始终用独立 tarball 发布 DeepSeek。该风险来自源码检查，本轮未重打根包。 [根 TypeScript 配置](https://github.com/CrewBeeLab/CrewBee/blob/dev/tsconfig.json) · [根包发布清单](https://github.com/CrewBeeLab/CrewBee/blob/dev/package.json)

本轮仅做只读核查。按 npm 包名安装、官方 GUI 实际操作及更广的宿主版本仍属于后续验证。 [DeepSeek 后续事项 #35](https://github.com/CrewBeeLab/CrewBee/issues/35)

补充核对：Windows 本地和 Ubuntu 26.04 CI 各自验证了 23 文件归档：通过真实 DSH `0.2.3-alpha.3` CLI 安装并加载四个 preset，卸载后冷启动确认四个 preset 均已移除。Linux 同一任务另通过 17/17 项专项测试。 [Linux 原生日志](https://github.com/CrewBeeLab/CrewBee/actions/runs/46736317607/job/142961046765) · [归档与验证记录](https://github.com/CrewBeeLab/CrewBee/actions/runs/46736317607/artifacts/15535128544)

## gemini-cli

截至 **2026-12-02**，CrewBee Gemini CLI 预览包已具备发布所需的包结构。建议先用 **CrewBeeLab 名下的独立扩展仓库 + GitHub Release** 分发，再通过官方 Gallery 自动收录。这样可以独立管理 Gemini 的版本、更新和回滚。npm Registry 显示 Gemini CLI 最新稳定版是 `0.72.0`，CrewBee 的原生实测仍以 `0.71.1` 为准。[官方发布指南，更新于 2026-05-08](https://geminicli.com/docs/extensions/releasing/) · [官方 npm 版本记录](https://registry.npmjs.org/-/package/@google%2Fgemini-cli/dist-tags)

1. **载体和构建。** Extension 是完整 Team 的原生载体。根目录放 `gemini-extension.json`，配置 `name`、`version`、`description`，可一并携带 `GEMINI.md`、`agents/*.md`、`skills/<name>/SKILL.md`、命令、Hooks、Policy 和 MCP 配置。单个 Skill 也可独立安装，单个 Agent 可用带 YAML frontmatter 的 Markdown 放入项目或用户 `.gemini/agents/`。CrewBee 构建使用仓库现有 TypeScript 依赖、Node.js 24 和 `tar`，归档输出盘需要支持硬链接。运行包自包含，Hook 需要 PATH 上的 `node`。[官方构建指南，更新于 2026-05-14](https://geminicli.com/docs/extensions/writing-extensions/) · [Skill](https://geminicli.com/docs/cli/tutorials/skills-getting-started/) · [Subagent](https://geminicli.com/docs/core/subagents/)

2. **用户原生路径。** 现有归档先验 SHA-256、解包，再运行 `gemini extensions install "<解包目录>"`。正式分发后可直接用 `gemini extensions install <GitHub 仓库 URL> --ref <标签>`，也可用 `--pre-release` 选预览发布。用 `gemini extensions list` 核对，运行 `gemini --extensions crewbee-research-team` 选用。更新用 `gemini extensions update crewbee-research-team`，卸载用 `gemini extensions uninstall crewbee-research-team`，随后开新会话。本地安装会复制源目录，更新依据源清单版本。回滚保留旧归档，并单独管理 Team 源和宿主 overrides。[官方命令参考，更新于 2026-05-14](https://geminicli.com/docs/extensions/reference/) · [CrewBee 使用指南](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/gemini-cli/PREVIEW.md)

3. **目录与分发。** [官方 Gallery](https://geminicli.com/extensions/) 是 Google 托管的发现目录。公开 GitHub 仓库加 `gemini-cli-extension` topic，仓库根或 Release 归档根含清单，官方每日发现，验证通过后列出。未查到公开的手工提交、Google 托管上传或付费商店入口，也未查到通用人工审核材料清单。实际文件由 Git 仓库或 GitHub Releases 分发。组织可通过实验设置 `experimental.extensionRegistryURI` 指向自建 JSON 目录，原生安装源码未提供 npm 包名安装渠道。[官方收录规则](https://geminicli.com/docs/extensions/releasing/#list-your-extension-in-the-gallery) · [自建目录配置](https://geminicli.com/docs/reference/configuration/#experimental) · [安装来源源码](https://github.com/google-gemini/gemini-cli/blob/v0.72.0/packages/cli/src/config/extension-manager.ts)

4. **当前产物能否提交。** `crewbee-research-team` 的 `0.1.0-preview.1` 已含根清单、MIT `LICENSE`、英文说明、三个角色、Hook、Policy 和校验文件。Linux、Windows、macOS 专项 CI 各 12/12 通过，三份归档的 13 个内容文件摘要一致。Windows 上 `0.71.1` 的隔离安装、角色发现和卸载已实测。还需确定公开发布仓库和 topic，创建与清单版本一致的 GitHub 预发布，上传单一通用归档及校验和，并验证从 Release URL 安装和 Gallery 收录。现有 Actions 产物可供试用。运行时 Hook、Policy、模型协作和原生升级仍按有限验证记录。[三平台 CI 产物](https://github.com/CrewBeeLab/CrewBee/actions/runs/46755178845) · [原生验证跟踪 #33](https://github.com/CrewBeeLab/CrewBee/issues/33)

5. **推荐 CI/CD。** 复用现有三平台只读 CI，继续校验白名单和逐文件哈希。发布前补一次当前稳定版的隔离安装、发现和卸载。由有仓库权限的 CrewBeeLab 维护者批准创建公开仓库、设置 topic、打标签和发布预览。发布任务仅对独立扩展仓库授予 `contents: write`，发布后核对版本安装和目录条目。官方流程未列独立 Google 发布者账号或 npm 发布权限。用户运行模型时另按 Gemini CLI 的宿主认证要求操作。[现有 CI](https://github.com/CrewBeeLab/CrewBee/blob/dev/.github/workflows/harness-gemini-cli-ci.yml) · [官方 Release 流程](https://geminicli.com/docs/extensions/releasing/#release-through-github-releases) · [宿主认证](https://geminicli.com/docs/get-started/authentication/)

6. **OpenCode 隔离。** 不在 CrewBee 主仓库打 Gemini 的 `v*` 标签，现有工作流会用它触发 `crewbee` 的 npm 发布流程。Gemini 继续从独占构建目录出包，不改主包版本或 npm 发布规则。另有一处应由主线程在合入前核对：根 TypeScript 构建覆盖 `src/**/*.ts`，而 npm 白名单包含整棵 `dist`，因此新适配编译文件可能进入未来 OpenCode 主包。建议在合入门禁比较 npm 包文件清单，并验证 OpenCode 入口及安装冒烟结果。本轮只读核对，未重跑历史测试。[根 TypeScript 配置](https://github.com/CrewBeeLab/CrewBee/blob/dev/tsconfig.json) · [主包清单](https://github.com/CrewBeeLab/CrewBee/blob/dev/package.json) · [主包发布工作流](https://github.com/CrewBeeLab/CrewBee/blob/dev/.github/workflows/publish.yml)

## kimi-code

**Kimi Code 可以先交付原生插件预览包。** CrewBee 已有 Windows 和 Ubuntu 构建产物，Windows 上已用 Kimi Code CLI 2.8.1 验证本地安装、四角色绑定、重装与卸载。建议先通过独立 GitHub Release 分发 ZIP。Kimi 有公开的个人插件送审入口，但截至 2026-12-02，**未查到公开的 Kimi Code 专用提交机制**，也未确认送审通过后会进入 Code 的目录。 [双平台 CI 产物](https://github.com/CrewBeeLab/CrewBee/actions/runs/46760616361) · [Kimi Code CLI 2.8.1，11 月 26 日发布](https://github.com/MoonshotAI/kimi-code/releases/tag/%40moonshot-ai/kimi-code%402.8.1) · [Kimi 送审说明](https://www.kimi.com/help/plugins-and-skills/publish)

1. **插件载体与构建。** Kimi Code 原生插件使用根目录 `kimi.plugin.json`，也识别 `.kimi-plugin/plugin.json`。插件可声明 Agent Markdown、带 `SKILL.md` 的 Skill、斜杠命令，以及可选的 MCP 和 hooks。CrewBee 的四角色和启动命令适合用同一个插件交付，无需编译宿主扩展。CrewBee 自身用 `node scripts/harnesses/kimi-code/verify.mjs` 导出并校验 ZIP，CI 使用 Node 24 和 Python 3.12。npm 上的 `@moonshot-ai/kimi-code` 是宿主 CLI 的分发包。 [插件规范](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/plugins#plugin-manifest) · [Agent 规范](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/agents) · [Skill 规范](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/skills.html) · [CrewBee 构建说明](https://github.com/CrewBeeLab/CrewBee/blob/dev/docs/harnesses/kimi-code/release.md)

2. **安装、选用、升级和卸载。** 用户下载 ZIP 和 SHA-256，校验并解压，在 Kimi 中执行 `/plugins install <解压目录绝对路径>`，用 `/plugins info crewbee-audit-team` 检查，再从目标项目执行 `kimi --agent audit-leader`。项目或用户目录里的同名 Agent 会优先加载。升级时保留 Team 源和旧导出，先跑 `preflight-reinstall`，处理托管副本的差异后再安装新包并开新会话。重装会替换托管副本，旧导出可用于回滚。卸载用 `/plugins remove crewbee-audit-team`，确认后开新会话。Desktop 有原生 Plugins 设置页，CrewBee 的桌面安装和运行仍待验收。 [CrewBee 安装与定制指南](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/kimi-code/README.md) · [CLI 插件管理](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/plugins#installation-and-management) · [Desktop 插件设置](https://www.kimi.com/code/docs/en/kimi-code-desktop/settings-and-extensions.html#plugins)

3. **目录与托管。** Code 的 **Official** 是 Kimi 官方条目，**Curated** 已收录合作方的第三方插件。**Custom** 可通过 `/plugins marketplace <URL 或路径>` 加载自建 JSON 索引。Kimi 帮助中心的公开送审路径从 **Kimi Work Desktop → Personal → 插件详情**进入，提交联系邮箱后由 Kimi 人工审核。公开资料没有说明 Code 目录是否同步收录、是否接收外部 ZIP，或是否由 Kimi 托管包。Code 官方支持直接安装 HTTPS ZIP 和 GitHub 仓库。仓库 URL 获取的是对应 ref 的源码归档，CrewBee 主仓库根目录不能直接当作 Kimi 插件安装。 [Code 插件目录及安装来源](https://www.kimi.com/code/docs/en/kimi-code-cli/customization/plugins) · [Curated 官方变更日志](https://www.kimi.com/code/docs/en/kimi-code-cli/changelog.html) · [Work 个人插件入口](https://www.kimi.com/help/plugins-and-skills/create) · [2.8.1 来源解析源码](https://github.com/MoonshotAI/kimi-code/blob/62402f1/packages/agent-core-v2/src/app/plugin/source.ts)

4. **当前产物能否提交。** `crewbee-audit-team@0.1.0-preview.1` 的独立 ZIP 已满足 CLI 安装结构，可作为预览候选。公开分发前应在样例 ZIP 补上仓库的 MIT 许可文本，同步调整归档白名单，并补齐作者、主页、许可和展示描述。这些展示字段属于发布完善项，CLI 已能加载当前清单。送审前还需确认收录范围、维护者账号及联系邮箱，并准备权限说明和可复现的安装、升级、卸载记录。历史模型验收在调度成员前被订阅权限拒绝，双成员执行、交接和独立审查仍待验证。 [候选包与验证边界](https://github.com/CrewBeeLab/CrewBee/blob/dev/docs/harnesses/kimi-code/release.md) · [CrewBee 许可证](https://github.com/CrewBeeLab/CrewBee/blob/dev/LICENSE) · [后续验证入口](https://github.com/CrewBeeLab/CrewBee/issues/26)

5. **发布路线与权限。** 保留当前双平台只读 CI。获准发布后，从明确批准的提交构建，校验 ZIP 清单及摘要，在隔离配置中验证正式下载地址，再通过独立手动流程上传 ZIP 与 SHA-256。使用 `crewbee-kimi-code-v…` 一类宿主专属标签。创建标签、上传并公开 Release 需要仓库发布权限和用户授权。申请官方收录另需用户授权及 Kimi 账号，由维护者完成表单。 [现有 CI 工作流](https://github.com/CrewBeeLab/CrewBee/blob/dev/.github/workflows/harness-kimi-code-ci.yml) · [GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases)

6. **OpenCode 隔离风险。** Kimi ZIP 的构建和上传路径已独立，但根 `tsconfig.json` 仍编译所有 `src/**/*.ts`，根 npm 包又收录整个 `dist`。因此 Kimi 编译文件可能随 OpenCode 主包发出，实际 tarball 清单本轮未验证。主线程可在独立检出中对比合入前后的 `npm pack --dry-run --json`，同时核对 OpenCode 入口及产物。宿主专属标签也应避开会触发根 npm 发布的 `v*`。 [根编译配置](https://github.com/CrewBeeLab/CrewBee/blob/dev/tsconfig.json) · [根 npm 包清单](https://github.com/CrewBeeLab/CrewBee/blob/dev/package.json) · [根发布工作流](https://github.com/CrewBeeLab/CrewBee/blob/dev/.github/workflows/publish.yml)

本轮只读核验了官方资料、源码、仓库配置和既有 CI 结果。未重跑构建或模型验收，未操作桌面、登录或发布。

## claude-code

截至 **2026-12-02**，Claude Code 有公开的第三方插件提交入口。CrewBee 当前产物可作为 **CLI 预览**分发。建议先走 GitHub 归档，再做 CrewBee 自建 marketplace。Anthropic Directory 放在原生验证和送审材料齐备之后。[官方发布指南](https://code.claude.com/docs/en/plugins/publish)

1. **载体与构建。** 官方插件以 `.claude-plugin/plugin.json` 为入口，组件包括 `agents/*.md`、`skills/<name>/SKILL.md`、`hooks/hooks.json`、命令和 MCP 等。纯 Markdown/YAML 组件可直接加载。Mods 是在宿主内运行 JS/TS 的插件变体。独立 Skill 和 Agent 也能放在用户或项目配置目录，公开目录按插件 bundle 提交。旧 Desktop Extension（MCPB）独立目录入口已停用，本地 MCP 可作为插件组件。CrewBee 当前用 Node 24、esbuild 和 tar 构建，运行 Hook 需 PATH 上有 Node 18+。[插件组件](https://code.claude.com/docs/en/plugins/components) · [Mods](https://code.claude.com/docs/en/plugins/mods/overview) · [目录提交类型](https://claude.com/docs/directory/publish)

2. **原生安装、更新和卸载。** 当前 `.tgz` 先解压，再用 `claude --plugin-dir "<目录>" --agent crewbee-native-review-team:native-review-leader` 按会话加载。升级或回滚时在新会话选择相应目录，下次启动省略 `--plugin-dir` 即可停用。官方也支持直接加载目录或 ZIP。市场分发则用 `claude plugin marketplace add <源>`，再用 `claude plugin install <名称>@<市场>`，支持用户、项目和本地作用域。更新和卸载分别用 `plugin update`、`plugin uninstall`，当前会话可用 `/reload-plugins` 应用变化。自建市场默认关闭自动更新。通过 Claude.ai Directory 添加的插件同步为 `<name>@synced`，从 Claude.ai 移除。[安装与管理](https://code.claude.com/docs/en/plugins/install) · [会话加载](https://code.claude.com/docs/en/plugins/cli-reference#flags-that-load-a-plugin-for-one-session)

3. **渠道的区别。**

   | 渠道 | 已核实机制 |
   | --- | --- |
   | Anthropic 托管目录 | 可从开发者门户提交 GitHub 插件目录。首版经人工审核，每版接受自动校验和安全扫描。上架后可同步到 Claude Code。[开发者门户](https://claude.ai/directory/manage) · [提交与审核](https://claude.com/docs/plugins/submit) |
   | 默认官方市场与社区索引 | `claude-plugins-official` 默认注册。官方仓库不受理第三方 PR，未查到面向一般第三方直接进入该默认索引的公开提交机制，官方文档指向合作联系人。`claude-community` 是审核后的只读镜像，用户需自行添加。[官方市场](https://code.claude.com/docs/en/plugins/anthropic-marketplaces) · [社区镜像](https://github.com/anthropics/claude-plugins-community) |
   | 自建市场、GitHub 与 npm | 自建 `.claude-plugin/marketplace.json` 无需 Anthropic 审核，可指向 Git 仓库、子目录、HTTPS ZIP 或独立 npm 包。GitHub Release 可直接托管归档。GitHub Release `.tgz` 不可填作 `npm` 来源。npm 分发需要独立包及发布权限。[自建市场](https://code.claude.com/docs/en/plugins/create-marketplace) · [来源格式](https://code.claude.com/docs/en/plugins/marketplace-reference#npm-plugin-source) |

4. **CrewBee 的送审缺口。** 现有 `crewbee-native-review-team@0.1.0-preview.1` 归档包含 manifest、4 个 Agent、Hook、README、MIT LICENSE 和校验清单，Windows 与 Ubuntu 离线候选已有验证。当前缺 GitHub 上可直接读取的**生成后插件目录**，源码示例目录和 CI 归档均不能直接作为门户提交来源。建议补齐 `author`、`homepage`、`repository`，固定插件名并逐版递增版本。现有 `node …/guard.mjs` 命中官方列出的非 shell 脚本人工复核条件，应提供可读源码，并说明 Hook 的输入、权限行为及数据处理。提交还需数据处理问答、联系邮箱和合规确认。账号需有付费 Claude.ai 计划、对应组织提交权限及已连接且有仓库写权限的 GitHub 账号。私有仓库可先送审，上线前须公开。[现有候选 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46736088513) · [送审检查表](https://claude.com/docs/plugins/pre-submission-checklist) · [提交条件](https://claude.com/docs/plugins/submit#before-you-submit-a-plugin)

5. **建议的 CI/CD。** 保留现有隔离构建和白名单归档，补原生 `plugin validate --strict --json` 与临时 marketplace 安装、发现、更新和卸载验证，再考虑带 SHA-256 的 GitHub 预发布及 ZIP 资产。现有发布脚本要求独立 `harness-claude-code-v…` 标签、人工真机证据和显式发布。创建标签、Release、推送市场索引、连接账号或提交门户均需用户授权。门户可用定时检查，配置 GitHub webhook 另需仓库管理员权限。当前仍缺完整官方 CLI，原生加载、Hook 与协作效果待验收。[发布脚本](https://github.com/CrewBeeLab/CrewBee/blob/dev/scripts/harnesses/claude-code/release.mjs) · [原生验收 #30](https://github.com/CrewBeeLab/CrewBee/issues/30)

6. **OpenCode 隔离。** Claude Code 的输出在 `.artifacts/harnesses/claude-code/`，独立标签不匹配根 `v*` npm 发布触发器。仍有一个合入风险：根 TypeScript 构建覆盖 `src/**/*.ts`，而根 npm 包收录整个 `dist`，所以 Claude Code 编译产物可能被带进 OpenCode 主包。建议由主线程在合入前比较 `main` 与候选树的 npm 归档文件清单及入口，并核对根发布测试。市场索引和版本留在宿主分发目录，避免借用根包版本或 npm dist-tag。[根编译范围](https://github.com/CrewBeeLab/CrewBee/blob/dev/tsconfig.json) · [npm 包清单](https://github.com/CrewBeeLab/CrewBee/blob/dev/package.json) · [根发布工作流](https://github.com/CrewBeeLab/CrewBee/blob/dev/.github/workflows/publish.yml)

## cursor

截至 **2026-12-02**，Cursor 已更名为 Grok Build。CrewBee 当前归档可继续作为**桌面端和旧版 `cursor-agent` 的 GitHub 预览包**分发。官方公开市场有提交入口，但现有归档还不能直接送审：需要准备公开插件源码仓库，并补齐表单要求的应用内验证。新版 `grok` TUI 有独立的市场和验证路径。 [官方更名公告](https://forum.cursor.com/t/cursor-is-now-grok-build/179623) · [官方提交表单](https://grok.com/marketplace/submit-a-plugin)

1. **载体与构建**  
   桌面原生插件使用 `.cursor-plugin/plugin.json`，可打包 `skills/<name>/SKILL.md`、`agents/*.md`、规则、命令、Hooks 和 MCP。独立项目资产也可放在 `.cursor/skills/` 和 `.cursor/agents/`。开放标准 Agent Plugin 使用根目录 `plugin.json`，在桌面端承载 Skills 和 MCP，CrewBee 的自定义 subagents 需要原生格式。这些文本组件无需宿主 SDK 编译。编辑器 Extensions 另走 VSIX / Open VSX，可用 `vscode.cursor` API 注册插件目录。 [插件规范，11 月 23 日](https://docs.grok.com/build/agents-window/reference/plugins) · [Subagents](https://docs.grok.com/build/agents-window/subagents) · [Extensions](https://docs.grok.com/build/agents-window/help/customization/extensions) · [Extension API](https://docs.grok.com/build/agents-window/extension-api)

2. **安装、更新、卸载**  
   桌面用户在 **Customize** 选择项目或用户范围安装。支持本地导入的环境可选 **Import from Disk**，或把插件放进 `~/.cursor/plugins/local/` 后重载。首次加载后在新对话选 `/crewbee-coding-team`。更新本地副本前保留定制，替换后重载。卸载可从 Customize 管理对应安装，或移除该本地副本后重载。项目布局按安装收据，只考虑移除 `addedFiles` 中哈希仍匹配的文件。旧版 `cursor-agent` 可在支持 `--plugin-dir` 的构建中临时加载，后续启动省略该参数即可。新版 `grok` 有自己的 `.grok` 路径及 `plugin install/update/uninstall`，CrewBee 尚未验证这条路线。 [桌面插件指南，11 月 28 日](https://docs.grok.com/build/agents-window/plugins) · [CrewBee 英文指南](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/cursor/README.md) · [新版 TUI 命令](https://docs.grok.com/build/cli/reference)

3. **发布渠道**  
   - **官方桌面市场**：公开 Git 源码经人工审核后进入官方目录，更新需请求重新索引并接受复审。官方文档指向 Cursor 提交页，Grok 共用表单也明确提供 Cursor 选项。未查到公开的自动提交 API。 [官方目录](https://cursor.com/marketplace) · [Cursor 提交页](https://cursor.com/marketplace/publish) · [Grok 共用表单](https://grok.com/marketplace/submit-a-plugin) · [发布条款](https://cursor.com/marketplace-publisher-terms)
   - **新版 TUI 官方索引**：`xai-org/plugin-marketplace` 接受 GitHub PR。远程源需固定到公开可达的完整提交 SHA，提交后由 CI 和维护者审查。新版也能浏览 Cursor 市场，但浏览入口无法证明 CrewBee 插件在 TUI 中可用。 [官方索引贡献指南](https://github.com/xai-org/plugin-marketplace/blob/main/CONTRIBUTING.md) · [Grok Build 更新日志](https://grok.com/product/build/changelog)
   - **自建与团队分发**：桌面团队可通过 Dashboard 导入 Git 仓库。多插件仓库使用根目录 `.cursor-plugin/marketplace.json`，可手动刷新。GitHub 自动刷新需要安装相应 GitHub App。团队的托管副本和个人 Skill 发布是另有权限控制的渠道，个人 Skill 发布只打包一个 Skill。GitHub Release 可分发预览归档，npm 可另发 CLI，但两者都不会自动加入宿主市场。 [团队市场与托管说明](https://docs.grok.com/build/agents-window/plugins) · [GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases)

4. **CrewBee 提交差距**  
   `0.1.0-preview.1` 的内层 `plugin/` 已有有效 manifest、Skill、自定义 agents 和 `MIT` 声明，外层归档也有 `LICENSE`。主仓库根目录没有插件 manifest 或 `.cursor-plugin/marketplace.json`，因此不能把现有仓库根 URL 或 `.tgz` 当作可索引插件提交。建议把内层插件内容作为独立公开仓库的根目录，补齐完整英文 README、`LICENSE`、Logo、测试步骤和版本记录。提交人需获 CrewBeeLab 授权，提供工作邮箱和组织资料，接受发布条款，并如实确认本地和应用内测试均通过。此次未登录，实际提交是否触发额外账号验证仍未知。当前完成的是静态格式、归档和离线安装验证，应用内验收由 #32 跟踪。 [官方提交清单](https://docs.grok.com/build/agents-window/reference/plugins#submission-checklist) · [表单字段](https://grok.com/marketplace/submit-a-plugin) · [Issue #32](https://github.com/CrewBeeLab/CrewBee/issues/32)

5. **建议发布顺序与隔离**  
   先保留现有 Ubuntu / Windows CI，运行 `scripts/harnesses/cursor/verify.mjs` 和 `pack.mjs`，只上传 Cursor TGZ、SHA-256 和报告。Ubuntu、Windows 候选均已通过 CI。取得授权后，由有写权限的维护者用独立 `cursor-v<version>` tag 发布 GitHub prerelease。现有手动工作流还要求宿主证据 URL 和 `cursor-release` environment，实际审核人需由仓库管理员配置。原生验证完成后，再由授权代表提交桌面市场。继续将构建输出和发布工作流留在 Cursor 专属路径，保持根 `crewbee` 的 `bin`、`exports`、npm 打包范围和 OpenCode 发布流程独立。若以后确需 npm 分发 Cursor CLI，使用独立包名和发布配置。 [候选 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46736388068) · [Cursor 发布工作流](https://github.com/CrewBeeLab/CrewBee/blob/dev/.github/workflows/harness-cursor-release.yml) · [根包配置](https://github.com/CrewBeeLab/CrewBee/blob/dev/package.json)

## copilot-cli

截至 **2026-12-02**，CrewBee Copilot CLI 已有可分发的预览归档。推荐先用独立的 GitHub 预发布交付下载包，再准备自建 marketplace。公开目录方面，**Awesome Copilot 有明确的第三方提交入口**，但现有 Actions 归档尚不能直接送审。

1. **官方载体与构建。** CLI 插件是一个以 `plugin.json` 为根的目录。当前 CLI 识别 Agent Plugins `1.0.0`、`1.1.0` 和旧格式，Awesome Copilot 外部送审要求 `1.0.0`。可移植组件是 `skills/<name>/SKILL.md` 和根 `mcp.json`。CLI 的 Agent Markdown、hooks、命令、规则和 LSP 放在 `com.github.copilot/`。独立 Agent 可放项目 `.github/agents/` 或用户 `~/.copilot/agents/`。实验性 CLI Extension 则以 `extension.mjs`、`.cjs` 或 `.js` 在 Node.js 运行，需要启用实验功能和用户批准。CrewBee 目前交付的是插件，构建使用 Node.js、esbuild 和 `tar`。[插件格式](https://docs.github.com/en/copilot/reference/plugin-and-marketplace-reference) · [Agent](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/create-custom-agents-for-cli) · [Skill](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-skills) · [CLI Extension](https://docs.github.com/en/copilot/concepts/customizations/extensions)

2. **原生安装、更新、卸载。** 解包后先用 `node "<插件目录>/launch.mjs" --check` 预检，再用 `copilot --plugin-dir "<插件目录>"` 临时加载，在 `/agent` 选 `copilot-demo-leader` 并检查来源。长期分发优先用 `copilot plugin marketplace add OWNER/REPO` 和 `copilot plugin install NAME@MARKETPLACE`。更新先刷新目录，再运行 `copilot plugin update NAME`。卸载用 `copilot plugin uninstall NAME`，然后重新打开会话核对。CLI 参考目前仍列出 Git 仓库、子目录和本地路径直装，Awesome Copilot 学习指南已标记这类直装将弃用。定制应保留在 Team 源的独立副本里，每次重建到新目录。[CLI 命令参考](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference) · [弃用说明](https://github.com/github/awesome-copilot/blob/main/website/src/content/docs/learning-hub/installing-and-using-plugins.md)

3. **分发渠道。** 内置的 [Awesome Copilot 目录](https://awesome-copilot.github.com/plugins/) 接受外部插件申请，批准后索引发布者自己的仓库。另一个 [GitHub 官方插件集合 `github/copilot-plugins`](https://github.com/github/copilot-plugins) 目前在 CLI 中需手动注册。该仓库有通用贡献 PR 指南，**未查到公开提交第三方产品上架的专门机制**。自建 marketplace 使用 Git 仓库中的 `.github/plugin/marketplace.json`；GitHub Releases 可分发归档和校验和。CLI 官方安装格式未列 npm registry。`gh skill publish` 面向独立 Skill，VS Code Marketplace 的 VSIX 则使用另一套发布者账号和工具。[外部提交表单](https://github.com/github/awesome-copilot/blob/main/.github/ISSUE_TEMPLATE/external-plugin.yml) · [自建 marketplace](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/create-and-share-plugin-marketplaces) · [Skill 发布](https://cli.github.com/manual/gh_skill_publish) · [VSIX 发布](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)

4. **CrewBee 送审差距。** [现有 `0.1.0-preview.2` 归档](https://github.com/CrewBeeLab/CrewBee/actions/runs/46737214533/artifacts/15536189645) 已包含 1.0 manifest、四个 Agent、hooks、运行脚本、README 和 MIT 许可证，Ubuntu 打包及离线预检已通过。当前主要缺的是**公开仓库中可直接读取的成品插件目录**，以及固定该目录的 tag 或完整 SHA。还需确定提交者身份、`author.name`、小写关键词与版本对应关系。MIT 已具备，主页和作者 URL 可选。外部表单提交后要过 manifest 校验、`vally lint`、真实 CLI 安装 smoke 和人工审核。现有预检未验证宿主发现、卸载、hook 激活或 Fleet。[审核规则](https://github.com/github/awesome-copilot/blob/main/CONTRIBUTING.md#adding-external-plugins) · [CrewBee 原生验收 #31](https://github.com/CrewBeeLab/CrewBee/issues/31)

5. **推荐 CI/CD。** 复用现有 Copilot PR CI 的归档、SHA-256 与文件清单。下一步补独立的目录 schema 检查，以及隔离环境下的 CLI 安装、来源核对、卸载 smoke。通过后将同一提交的成品放到可固定版本的 Git 路径，用独立的 `copilot-cli-v…` tag 和 GitHub 预发布交付。需要原生发现时再挂自建 catalog，随后由授权维护者提交 Awesome Copilot 表单。建公共分发仓库、推 tag、发布 Release 和提交审核均需另行授权及相应 GitHub 权限。[现有 Copilot CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46737214533) · [GitHub Release 权限](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases)

6. **与 OpenCode 主包隔离。** Copilot 继续使用独立工作流、产物目录、版本和 tag。根 `crewbee` 的入口仍指向 OpenCode，根发布工作流监听 `v*`。此外，根 TypeScript 构建覆盖 `src/**/*.ts`，npm 文件清单包含整个 `dist`。因此即使入口没有变化，Copilot 编译文件也可能进入主包。合入 `main` 前，应由主线程对比 npm 包文件清单与 OpenCode 加载结果，再决定是否收窄主包的发布范围。[根包配置](https://github.com/CrewBeeLab/CrewBee/blob/dev/package.json) · [根发布工作流](https://github.com/CrewBeeLab/CrewBee/blob/dev/.github/workflows/publish.yml)

官方现已记录 VS Code 通过 Agent Customizations 管理 Git marketplace，以及云端通过仓库设置启用插件。CrewBee 仍只交付 CLI 预览，VS Code 原生验收待安排，云端执行后置。本轮为只读核查。[VS Code 插件文档](https://code.visualstudio.com/docs/agent-customization/agent-plugins) · [云端插件配置](https://docs.github.com/en/copilot/how-tos/use-copilot-agents/cloud-agent/configuring-agent-settings)

## codebuddy-code

截至 **2026-12-02**，CodeBuddy Code 有可核验的官方插件收录入口：腾讯的 CNB 官方市场仓库公开接受插件贡献 PR。CrewBee 的 `.4` Owner 包已经可以作为独立 CLI 预览分发。建议先走 GitHub 预发行，再验证自建 marketplace 的安装和更新，最后申请官方收录。当前官方文档列出 CLI `2.188.1`，CrewBee 的真机证据限于 Windows `2.187.0`。 [官方市场仓库](https://cnb.cool/codebuddy/marketplace) · [官方版本记录](https://www.codebuddy.cn/docs/cli/release-notes/v2.188.1)

1. **载体和构建。** CLI 扩展以插件目录交付，使用 `.codebuddy-plugin/plugin.json`，同级放 `agents/*.md`、`skills/<name>/SKILL.md`、`hooks/hooks.json`，也可携带 MCP、LSP 等组件。官方参考还列出 `.workbuddy-plugin` 和 `.claude-plugin` 兼容入口。Skill 和 Agent 也能独立放在项目或用户的 `.codebuddy/` 下。纯声明组件无需专用编译器。CrewBee 用 Node 20/24、esbuild 和 `tar` 生成插件，运行 Hook 时只需 PATH 上有 `node`。 [插件参考](https://www.codebuddy.cn/docs/cli/plugins-reference) · [Skills](https://www.codebuddy.cn/docs/cli/skills) · [Agents](https://www.codebuddy.cn/docs/cli/sub-agents)

2. **原生安装、更新和卸载。** 预览包解压后用 `codebuddy plugin validate <目录>` 校验，再用 `codebuddy --plugin-dir <目录>` 加载。切换目录即可升级或回滚，下次启动省略该参数即卸载。市场路径是 `/plugin marketplace add <来源>`，再安装 `插件名@市场名`，可选用户、项目或项目本地作用域。更新先刷新市场，再执行 `codebuddy plugin update`，卸载用 `codebuddy plugin uninstall`。安装后的缓存按版本管理，更新内容要升版本。 [创建插件](https://www.codebuddy.cn/docs/cli/plugins) · [市场管理](https://www.codebuddy.cn/docs/cli/plugin-marketplaces)

3. **分发渠道。**

   | 渠道 | 核实结果 |
   |---|---|
   | **官方市场** | 内置于 `/plugin` 的发现页，官方文档使用 `codebuddy-plugins-official`。CNB 仓库 README 明确接受贡献 PR，要求完整插件清单、清晰 README 和基本安全审查。公开列表可见外部 fork 的投稿。未查到独立的公开卖家后台、自助上传 API 或审核时限。 [官方市场](https://www.codebuddy.cn/docs/cli/plugin-marketplaces#官方市场) · [投稿列表](https://cnb.cool/codebuddy/marketplace/-/pulls) |
   | **自建 marketplace** | 官方支持 GitHub/Git、本地目录和 HTTP 清单。Git 仓库可同时托管目录与插件文件。HTTP JSON 清单不会递归拉取 CrewBee 的 Skills、Agents 和 Hooks，应配正式的 Git 等包来源。 [自建市场规范](https://www.codebuddy.cn/docs/cli/plugin-marketplaces#创建自己的市场) |
   | **GitHub Release / npm** | GitHub Release 可直接挂 Owner `.tar.gz` 和校验文件，用户解压后加载。官方 `2.77.0` 已宣布支持 npm 插件来源，但 CrewBee 尚无独立 npm 插件包或原生验证。npm 上的 `@tencent-ai/codebuddy-code` 是宿主安装包。 [GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository) · [npm 插件来源公告](https://www.codebuddy.ai/docs/cli/release-notes/v2.77.0) |

4. **CrewBee 可提交程度。** `.4` 已有 kebab-case 名称、预发行 SemVer、描述、MIT `LICENSE`、README、校验和，以及自包含 Hook。Owner 清单已获 Windows `2.187.0` 原生校验，旧 `.3` 同版本宿主曾发现四个角色。**GitHub 预发行材料已具备，官方市场 PR 还需整理。** 需把解压后的插件目录与 marketplace 条目接好，补充来源、维护者、兼容边界及 Hook 的执行范围说明，准备官方安全审查。`author`、`repository`、`homepage` 属普通清单的可选元数据。Leader 实际绑定、并行协作和 Web 编辑仍在 [#36](https://github.com/CrewBeeLab/CrewBee/issues/36) 跟进。 [现有候选](https://github.com/CrewBeeLab/CrewBee/actions/runs/46736100877/artifacts/15536940052) · [插件清单字段](https://www.codebuddy.cn/docs/cli/plugins-reference)

5. **发布流程和授权。** 复用已通过的 Windows/Linux × Node 20/24 CI。独立预检校验清单、文件列表、Hook 和 SHA-256，锁定同一源码提交的 Owner 归档。获授权后，由有仓库写权限的维护者推送 `codebuddy-code-v<版本>`，使用现有工作流创建 GitHub 草稿预发行，再单独确认公开。核查时默认分支 `main` 还没有该工作流，因此当前不能发起 `workflow_dispatch`。市场版应先验证隔离的安装、更新和卸载，官方投稿需经授权的 CNB 账户提交 fork PR，并由上游审查。现有 GitHub environment 名称本身不能证明已配置审批。 [CrewBee 发布工作流](https://github.com/CrewBeeLab/CrewBee/blob/dev/.github/workflows/harness-codebuddy-code-release.yml) · [GitHub 手动触发条件](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)

6. **与 OpenCode 主包隔离。** 保留独立归档、版本、tag 和工作流。根 npm 发布由普通 `v*` tag 触发，入口仍指向 OpenCode。合入 `main` 前应核对根 npm 的实际文件清单，因为根 `tsconfig` 编译 `src/**/*.ts`，而 npm 白名单包含整个 `dist`，适配器编译文件可能随主包进入。应确认 OpenCode 入口、包版本和发布触发条件保持预期。 [根包配置](https://github.com/CrewBeeLab/CrewBee/blob/dev/package.json) · [根编译配置](https://github.com/CrewBeeLab/CrewBee/blob/dev/tsconfig.json) · [npm 发布工作流](https://github.com/CrewBeeLab/CrewBee/blob/dev/.github/workflows/publish.yml)

## workbuddy

截至 **2026-12-02**，CrewBee 可以通过 GitHub Actions 分发 **WorkBuddy 项目预览 ZIP**。正式上架最匹配的载体是开放平台的 **专家团**，现有包还缺提交材料和桌面验收。WorkBuddy 桌面通用插件市场已经上线，但未查到可核验的公开提交机制。另有一个明确接受贡献 PR 的官方市场，服务于 **WorkBuddy Code CLI**。[桌面更新日志](https://www.workbuddy.cn/docs/workbuddy/Changelog) · [开放平台](https://open.workbuddy.cn/docs) · [CLI 官方市场](https://cnb.cool/codebuddy/marketplace)

1. **载体与构建。** 桌面支持项目级 `.codebuddy/agents/`、`rules/`、`commands/`，也支持把 Skill、Agent、MCP、命令和 Hooks 装到通用插件里。Skill 市场包以带 YAML frontmatter 的 `SKILL.md` 为核心，需补中英文展示信息、作者和版本。专家团 ZIP 要有 `.codebuddy-plugin/plugin.json`、主理人 `settings.json`、成员 Markdown 和头像，工具权限由系统分配。CLI 自建市场使用 `.codebuddy-plugin/marketplace.json` 索引独立插件目录。桌面通用插件的完整构建及提交契约仍待官方确认。[项目配置](https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Project) · [桌面插件](https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Plug-In) · [Skill 规范](https://open.workbuddy.cn/docs/skill) · [专家团规范](https://open.workbuddy.cn/docs/expert-team) · [CLI 插件规范](https://www.workbuddy.cn/docs/cli/plugins-reference)

2. **安装、更新、卸载。** 项目预览解压到新目录，在 WorkBuddy 代码开发模式打开该工作目录，新建任务后选 `/crewbee-general-team`。升级解压到另一目录并合并定制，卸载时关闭任务、移走工作目录。桌面市场插件可一键安装，从已安装卡片更新或停用，并在管理页卸载。Skill 支持市场安装和本地 ZIP 上传。专家团市场里选择后直接召唤，个人专家可在「我的专家」修改、分享和删除。私有专家团 ZIP 的导入、更新和回滚仍未证实。CLI 则用 `/plugin install`、市场更新和 `/plugin uninstall` 管理。[预览指南](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/workbuddy/project-preview.md) · [插件管理](https://www.workbuddy.cn/docs/workbuddy/Plugins) · [技能管理](https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Skills-Market) · [专家中心](https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Expert-Center) · [CLI 市场](https://www.workbuddy.cn/docs/cli/plugin-marketplaces)

3. **分发渠道。** WorkBuddy 开放平台托管 Skill、专家、专家团及连接器，流程是认证、提审、获批后发布。桌面官方文档另确认可添加第三方市场地址，但未查到该入口的公开索引规范或通用插件投稿细则。CLI 官方 CNB 市场接受 PR，要求完整 `plugin.json`、README 和基本安全审查。CLI 自建市场可用 GitHub/Git 或 HTTP 索引，npm 可作为目录条目的包来源。SkillHub 是 WorkBuddy 技能市场可发现的另一个审核渠道，适合独立 Skill。GitHub Actions 和 Releases 可直接分发 CrewBee 项目 ZIP。[开放平台入驻](https://open.workbuddy.cn/docs/onboarding) · [CLI 官方投稿](https://cnb.cool/codebuddy/marketplace) · [CLI 自建市场](https://www.workbuddy.cn/docs/cli/plugin-marketplaces) · [腾讯 SkillHub](https://github.com/Tencent/skillhub)

4. **当前提交缺口。** 项目预览可供下载，只有项目配置和来源校验文件，缺市场登记用的插件清单和索引。专家团候选已有清单骨架，但严格预检仍会拦截未支持的运行约束、占位作者和头像，以及缺失的宿主证据。还需确认类目和正式版本、随包附 MIT 许可文本，并准备角色分工、测试步骤、依赖、权限及数据用途说明。专家团规范的 `license` 和 `homepage` 字段可选。此次重新读取官方模板，仍只有单数 `setting.json`，与规范的 `settings.json` 冲突，提交前应请平台确认。开放平台认证与提审由获授权的主体完成。[已验证项目预览](https://github.com/CrewBeeLab/CrewBee/actions/runs/46737172372/artifacts/15537076058) · [官方模板](https://codebuddy-platform-1258344699.cos.ap-beijing.myqcloud.com/open/static/files/trading-team.zip) · [开发者公约，2026-10-22](https://open.workbuddy.cn/docs/developer-agreement)

5. **推荐发布路线。** 先延续独立项目 ZIP。PR CI 已有类型检查、回归、精确白名单、SHA256 和 Actions 上传。正式对外分发时，经用户授权，用独立 WorkBuddy 版本和 GitHub 预发布入口附 ZIP、校验文件、许可及变更说明。专家团市场路线等平台确认包契约并取得桌面核心流程证据后，再由有权限的发布者手动提审。公开 Open API 未查到资产提审或发布端点，因此不依赖它做自动上架。[现有专项 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46737172372) · [Open API](https://open.workbuddy.cn/docs/openapi) · [WorkBuddy 跟踪 Issue #28](https://github.com/CrewBeeLab/CrewBee/issues/28)

6. **OpenCode 隔离。** WorkBuddy 产物只走独立构建目录、版本和工作流。根 `crewbee` npm 包的入口仍指向 OpenCode，但根 TypeScript 构建会编译 `src/**/*.ts`，npm 文件列表又包含整个 `dist`，因此 WorkBuddy 源码仍可能影响根类型检查和 npm 包体积。主线程合入前应核对 OpenCode 入口、归档差异和安装烟测。本轮仅做只读核查。[根包配置](https://github.com/CrewBeeLab/CrewBee/blob/dev/package.json) · [根 TypeScript 配置](https://github.com/CrewBeeLab/CrewBee/blob/dev/tsconfig.json)

## antigravity

截至 **2026-12-02**，CrewBee Antigravity 已具备可分发的 **CLI 预览包**。建议先用独立 GitHub Release 分发版本化归档，再补齐材料申请 Google 合作伙伴上架。官方 Marketplace 确有公开提交表单，当前包仍缺发布者署名和随包图标。

1. **载体与构建。** CrewBee 应继续用 Antigravity 原生插件目录。独立包在根目录放 `plugin.json`，多宿主仓库可用优先级更高的 `.antigravity-plugin/plugin.json`，组件仍放插件根目录。原生格式支持 `skills/<name>/SKILL.md`、`agents/<name>.md`、`rules/`、`mcp_config.json` 和 `hooks.json`。Skill 和 Agent 也可单独放入项目 `.agents/` 或用户配置目录。Google 为 VS Code 等编辑器提供的 IDE Extension 是另一种载体。跨客户端 Agent Plugins 标准可复用 Skill 和 MCP，CrewBee 当前四角色包仍采用 Antigravity 原生格式。[构建文档](https://antigravity.google/docs/build-plugins/) · [Manifest Schema](https://antigravity.google/schemas/v1/plugin.json) · [发现规则](https://antigravity.google/docs/customization-discovery/) · [IDE Extensions](https://antigravity.google/docs/ide/extensions/) · [Agent Plugins 兼容表](https://agent-plugins.org/compatible-clients)

2. **安装、更新和卸载。** CLI 最短路径是解压 `.tgz`，运行 `agy plugin validate --strict ./crewbee-audit-team`、`agy plugin install ./crewbee-audit-team`，用 `agy plugin list --json` 检查来源和版本，再用 `agy --agent audit-leader` 选 Team。卸载用 `agy plugin uninstall crewbee-audit-team`。App 从 **Customizations → Marketplace / Installed** 安装和管理，市场包有自动更新。对 CrewBee 本地包，建议先备份源文件、安装副本和旧归档，再停用并安装选定版本。同名替换和回滚尚待原生验收。CLI 1.5.20 已验证隔离用户目录发现，项目 `.agents/plugins/` 副本未出现在当时的 CLI 列表里。[插件管理](https://antigravity.google/docs/plugins/) · [CrewBee 预览指南](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/antigravity/README.md)

3. **发布渠道。** Google 于 **2026-10-29** 公布 App 和 CLI 的官方 Marketplace，包含 Google 官方目录 `antigravity-plugins-official` 和审核后的合作伙伴目录 `antigravity-plugins-partners`。合作伙伴走 Google 表单人工审核，获准后由官方目录提供安装和深链。GitHub 仓库 URL 和本地目录是另有文档支持的直接安装渠道。未查到公开的自助发布 API、注册自建 Marketplace 的机制，或 npm 包名直装入口。现有 `.tgz` 可作为 GitHub 下载件，解压后以目录安装。[官方公告](https://antigravity.google/blog/plugin-marketplace-in-antigravity) · [官方目录](https://antigravity.google/docs/marketplace/) · [合作伙伴提交表单](https://forms.gle/2EX5RFYPoJe1UgxR9)

4. **CrewBee 上架缺口。** `crewbee-audit-team@0.1.0` 已有合法 ID、版本、描述、启动提示、README、MIT 声明及许可证文件。须增加发布者 `author` 和随包方形 `logo`，并更新归档白名单纳入图标。建议补官网、源码及公开支持链接。表单已匿名读取，要求组织名称和域名、技术联系人、联系邮箱、公开支持入口、插件说明及文档 URL。开发者账号资格、审核时限和后续交件方式仍未确认。另有一项兼容风险：当前投影使用 `view_file` 等旧工具名，最新文档对相应工具使用 `read_file` 等名称。历史严格校验通过，实际工具调用仍待按目标版本确认。[上架清单](https://antigravity.google/docs/build-plugins/#publish-to-the-antigravity-marketplace) · [当前工具名](https://antigravity.google/docs/hooks/) · [子 Agent 校验限制](https://antigravity.google/docs/subagents/)

5. **推荐发布流程。** 现有 [Antigravity CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46737480664) 已成功，提供 [预览归档及 SHA-256](https://github.com/CrewBeeLab/CrewBee/actions/runs/46737480664/artifacts/15537675605)。后续沿用宿主专属流程做类型和契约检查、白名单打包、摘要校验，再加固定版本 `agy` 严格预检与隔离发现。经授权后，把候选归档发布到独立 GitHub Release。若要提供 GitHub URL 直装，再准备插件目录作为仓库根的分发仓库，并验证安装入口。正式上架由获授权的组织代表填写 Google 表单。终端用户从 Marketplace 安装需要登录 Antigravity。

6. **与 OpenCode 隔离。** `dev` 与 `main` 的 npm `crewbee` 入口仍指向 OpenCode，但根 TypeScript 配置编译全部 `src/**/*.ts`，npm 又收录整个 `dist`。因此应检查主包归档清单，防止 Antigravity 编译文件随 OpenCode 主包进入分发。Antigravity 使用独立产物和 `harness-antigravity/v…` 标签，避开触发 npm 发布的根 `v*` 标签。当前阶段保持预览，App、安装替换、实际并行和权限执行按 [#26](https://github.com/CrewBeeLab/CrewBee/issues/26) 跟进。

## qwen-code

截至 **2026-12-02**，建议 CrewBee 先通过 **GitHub Release 附件的固定 HTTPS 链接**分发 Qwen Code 预览。现有归档符合官方扩展包结构；**未查到 Qwen Code 面向第三方的通用商店公开提交机制**。本次查阅了当日发布的 [Qwen Code v0.29.2](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.2) 文档与源码；CrewBee 候选仍以 **v0.29.0** 为目标。

1. **载体与构建。** CrewBee 应保留原生 Extension 格式：根目录 `qwen-extension.json`，配套 `commands/` 和 `agents/`。独立 Skill 可用 `SKILL.md` 放入项目或用户的 `.qwen/skills/`；独立 Agent 可用带 YAML frontmatter 的 Markdown 放入 `.qwen/agents/`。原生扩展也可捆绑这些文件。可移植 Agent Plugins v1 的根 `plugin.json` 在 Qwen 中支持 Skills 和部分 MCP，但会忽略 Agents、Commands 和 Hooks，无法承载现有 Team。纯文档扩展无需编译 Qwen 或捆绑平台二进制；CrewBee 源码生成需要 Node.js ≥22、锁定依赖和 `tar`。[原生扩展](https://qwenlm.github.io/qwen-code-docs/en/users/extension/introduction/) · [Agent Plugins v1](https://qwenlm.github.io/qwen-code-docs/en/users/extension/agent-plugins/) · [Skills](https://qwenlm.github.io/qwen-code-docs/en/users/features/skills/) · [Subagents](https://qwenlm.github.io/qwen-code-docs/en/users/features/sub-agents/)

2. **用户原生路径。** 从临时项目运行 `qwen extensions install ./crewbee-qwen-code.tar.gz --scope project`，用 `qwen extensions list` 核对。重新启动 Qwen 并启用 Agent Team，在 `/agents manage` 确认三个成员来自扩展，再选 `/crewbee:inspection-team`。可用 `qwen extensions update crewbee-inspection-team` 从原来源更新；固定版本的归档保留作回滚，卸载用 `qwen extensions uninstall crewbee-inspection-team`。CLI 扩展变更在重启后反映到现有会话。v0.29.2 源码另有 Web Shell 归档上传入口，属于当前实例的安装操作。[官方管理命令](https://qwenlm.github.io/qwen-code-docs/en/users/extension/introduction/#extension-management) · [CrewBee 试用指南](https://github.com/CrewBeeLab/CrewBee/blob/dev/integrations/qwen-code/README.md) · [Web Shell 上传实现](https://github.com/QwenLM/qwen-code/blob/v0.29.2/packages/cli/src/serve/routes/workspace-extensions.ts#L1029)

3. **目录、审核与托管。** Discover 读取用户主动添加的 Git、本地或 HTTPS `marketplace.json`，默认来源清单为空。`/extensions explore` 指向 Gemini 和 Claude 的外部目录。QwenLM 确有自己的 **MM Plugins Hub**，范围是该项目的多模态插件。Qwen Code README 的 **Ecosystem** 有维护者批准外部项目链接的先例，但没有查到公开收录标准，也没有证据表明收录会进入 Discover。GitHub 和 npm 是官方支持的自助分发渠道。上游关于澄清第三方分发的文档 PR 截至核对时仍未合并。[Discover 源码](https://github.com/QwenLM/qwen-code/blob/v0.29.2/packages/core/src/extension/sourceRegistry.ts#L235) · [Explore 源码](https://github.com/QwenLM/qwen-code/blob/v0.29.2/packages/cli/src/ui/commands/extensionsCommand.ts#L24) · [MM Plugins Hub](https://qwenlm.github.io/qwen-mm-plugins-hub/) · [收录先例](https://github.com/QwenLM/qwen-code/pull/8710) · [上游文档 PR](https://github.com/QwenLM/qwen-code/pull/18296)

4. **现有产物与缺口。** `crewbee-inspection-team@0.1.0` 已有根 manifest、Leader 命令、三个 Agent、MIT 许可和校验清单，可作为 GitHub **预览附件**。直接从 `CrewBeeLab/CrewBee` Git 根安装缺根扩展 manifest；npm 还缺独立包名、发布用 `package.json`、文件白名单和发布者权限；自建目录还缺独立的 `marketplace.json`。公开预览应附支持版本、权限边界、安装回滚说明和已知限制。Windows、Ubuntu CI 与下载摘要已验证；真实安装、并行协作和 GUI 回写仍由 #37 跟进。[候选 CI](https://github.com/CrewBeeLab/CrewBee/actions/runs/46736467116) · [验收跟踪 #37](https://github.com/CrewBeeLab/CrewBee/issues/37)

5. **发布流程与 OpenCode 隔离。** 保留现有只读 preflight，按固定提交构建、校验白名单与 SHA-256，之后由获授权的仓库发布者用 `harness-qwen-code-vX.Y.Z` 发布独立预览；用户安装明确指向该附件的 HTTPS URL。**直接指定附件很重要**：在 v0.29.2 中，通用资产的自动选择要求附件总数为一，另挂 `archive.sha256` 会使该分支失效，宿主可能转而下载仓库源码。保留根 `crewbee` 包、版本、`bin`、`dist` 和 `v*` 发布工作流的 OpenCode 边界；不要把 Qwen Release 标记为仓库 Latest。若后续确需 npm，再用独立包名，由有权限的发布者完成账号和 2FA 或设置信任发布。创建 tag、Release、发布 npm 或登记自建目录均需单独授权。[官方发布指南](https://github.com/QwenLM/qwen-code/blob/v0.29.2/docs/users/extension/extension-releasing.md) · [资产选择源码](https://github.com/QwenLM/qwen-code/blob/v0.29.2/packages/core/src/extension/github.ts#L965) · [CrewBee 根发布工作流](https://github.com/CrewBeeLab/CrewBee/blob/dev/.github/workflows/publish.yml) · [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)

本轮为只读核验，未修改代码、重跑宿主验收或发布产物。

## trae

截至 **2026-12-02**，CrewBee TRAE 适配可通过 GitHub 分发为**中国版桌面 Subagent 离线导出器**。TRAE 确实有官方插件市场和扩展市场，但在核查的官方资料中，**未查到公开提交机制**，包括第三方提交入口、包规范和审核规则。完整 Team 运行、GUI 定制往返及原生升级仍待实测。

| 载体 | 构建要求与用户路径 | 发布渠道 |
| --- | --- | --- |
| 中国版桌面文件式 Subagent | 无需编译。Markdown 包含 YAML `name`、`description` 和角色正文，可用 `tools` 声明工具白名单。放入项目 `.trae/agents/`，必要时开启 Beta 的 Subagents 目录，由内置 Agent 调用。项目同名成员优先于用户级。更新时对比已安装文件和新旧导出，卸载时移除本次安装的文件。宿主刷新时机待实测。 | 可随 Git 仓库或归档分发，适合当前 CrewBee。 [官方文件规范](https://docs.trae.cn/ide_subagents) |
| 中国版 GUI 自定义 Agent | 在对话输入框 `@` 创建，填写提示词、调用标识和工具。可在设置中编辑、删除或生成分享链接，接收者通过链接导入。 | 官方支持分享链接、掘金分享及一键导入示例目录。未查到第三方进入官方示例目录的公开提交流程，也未确认链接重新导入会更新已有副本。 [管理智能体](https://docs.trae.cn/ide_agent) · [官方示例目录](https://docs.trae.cn/ide_custom-agents-ready-for-one-click-import?lang=zh) |
| 中国版 IDE 扩展 | VS Code 兼容扩展需要独立 `package.json`，含 `publisher`、`name`、SemVer `version`、`engines.vscode`，并按功能声明入口或贡献项，用 `vsce` 构建 `.vsix`。TRAE 支持从扩展栏搜索安装，也支持导入本地或从 Microsoft 下载的 VSIX。可下载指定版本手工换装，TRAE 自动更新与卸载行为未实测。 | Microsoft Marketplace 有公开发布流程，需要发布者账号。Open VSX 有公开 registry，也可自建，但未查到 TRAE 官方承诺索引 Open VSX 或允许切换至自建源。 [TRAE 扩展市场](https://docs.trae.cn/ide_manage-extensions) · [Microsoft 发布规范](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) · [Open VSX](https://github.com/eclipse-openvsx/openvsx) |
| AI 插件、Skill、MCP | AI 插件可组合 Skill、MCP 和连接器。在「设置 → 插件市场」安装，在详情页启用、禁用或卸载。Skill 可用含 `name`、`description` 的 `SKILL.md` 本地导入，也可随仓库放进项目技能目录。TraeWork 支持根部有 `SKILL.md` 的 ZIP 或 `.skill`。自建 MCP 可通过 JSON 或安装链接接入。 | TRAE 托管供用户安装的目录，未查到公开提交和审核机制。GitHub 和开放 Skill 生态可单独分发。npm 可承载真实的 Node CLI 或 MCP Server，当前归档没有 MCP Server 入口。 [AI 插件市场](https://docs.trae.cn/ide_marketplace) · [IDE Skill](https://docs.trae.cn/ide_skills) · [TraeWork Skill](https://docs.trae.cn/work_skills) · [MCP 安装链接](https://docs.trae.cn/ide_mcp-server-install-links) |

**CLI 2.0、国际版及企业版。** 中国版 CLI 2.0 文档列出 `/plugins`、`/skills`、`/agents`，还提供 CLI 自身的 `update` 命令。未查到 CLI 插件发布 manifest、自建 marketplace 或插件更新卸载的公开契约，桌面文件格式也未验证与 CLI 兼容。国际版已确认支持从 GitHub 导入 Skill，更新日志也记录了文件式 Subagent 开关，当前导出器仍仅提供国际版 preview。企业版支持企业账号创建、发布及编辑单 Agent，也支持旗舰版管理员分发企业 Skill，作用域为企业内部。 [CLI 扩展](https://docs.trae.cn/cli_tools-and-extensions?lang=zh) · [CLI 参数](https://docs.trae.cn/cli_command-line-parameters) · [国际版 Skill](https://www.trae.ai/blog/trae_tutorial_0115) · [国际版更新日志](https://www.trae.ai/changelog) · [企业智能体](https://docs.trae.cn/enterprise_enterprise-exclusive-agent) · [企业技能](https://docs.trae.cn/enterprise_skills)

**当前产物与推荐路线。** PR #25 已合入 `dev`。现有 `0.1.0` 归档带独立 CLI、示例 Team、MIT 许可证和依赖许可证、SHA-256 及验证回执，运行需要 Node.js 20+。成功的 PR CI 有 Windows/Linux × Node 20/22 四份产物，保留 14 天。归档具备预览分发条件，缺少 VSIX manifest 和扩展入口，也没有可直接导入的 `SKILL.md` 包。TRAE 市场的账号资格、许可证条件和审核材料尚无公开规范可核对。 [PR #25](https://github.com/CrewBeeLab/CrewBee/pull/25) · [CI 产物](https://github.com/CrewBeeLab/CrewBee/actions/runs/46736150176)

1. **近期沿用 Actions 预览。** 保留类型检查、契约测试、归档白名单、解包 CLI smoke 及校验回执。用户核对 SHA-256 后解包，在新目录导出，再手工安装成员。
2. **需要长期下载链接时，经授权发布独立 GitHub 预发行版。** 从指定提交构建，锁定并复核归档、SHA-256 和回执，再由有仓库写权限的维护者发布。使用 `trae-v0.1.0-preview.N` 一类独立标签。只有出现明确的一键安装需求，再做独立 VSIX 和双端兼容验证。Microsoft 发布需发布者账号，npm 备选需独立包名及 npm 发布授权。 [GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository) · [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)
3. **保护 OpenCode 主包。** TRAE 构建继续使用独立输出和工作流。根发布匹配 `v*` 标签，根 `prepack` 会清理并重建 `dist`，根包还会收录整个 `dist`。主线程合并前应检查根包清单、大小和 OpenCode smoke，防止根 TypeScript 构建把 TRAE 编译物顺带收入主包。本轮只读核对确认 `dev` 对 `main` 的根 `package.json` 差异仅是测试命令，锁文件和根发布工作流无差异。 [根包配置](https://github.com/CrewBeeLab/CrewBee/blob/dev/package.json) · [根发布工作流](https://github.com/CrewBeeLab/CrewBee/blob/dev/.github/workflows/publish.yml)

本轮仅核查公开资料和现有 GitHub 状态。TRAE 仍为有限验证预览，Codex 本机接入与验收继续暂停。

## codex

截至 **2026-12-02（北京时间）**，OpenAI 已公开 Codex 插件的提交机制，支持纯 Skill 插件上传 ZIP、审核和发布。CrewBee 当前产物还不适合提交。建议先通过 GitHub 分发可审阅的项目级 Team 预览，验证通过后，再把能独立使用的入口 Skill 单独提交官方目录。

1. **官方载体。** 推荐使用根目录 `plugin.json`、`skills/<name>/SKILL.md` 和可选 `assets/` 的 Agent Plugins 1.0 格式。纯 Skill 写好 `name`、`description`、说明及引用资源即可，无需 Node 构建或 MCP 服务。旧 `.codex-plugin/plugin.json` 仍受支持。Plugin Extensions 是基于 MCP 的侧栏、表单和文件 UI 扩展，适用界面需逐项核验。Codex 自定义 Agent 则是项目或用户 `.codex/agents/*.toml`，必需 `name`、`description`、`developer_instructions`，继承父会话权限。没有查到官方插件安装会自动部署这些角色的依据。 [插件打包](https://developers.openai.com/plugins/build/plugins#plugin-structure) · [Skills](https://learn.chatgpt.com/docs/build-skills) · [Extensions](https://developers.openai.com/plugins/build/extensions) · [Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents#custom-agents)

2. **用户安装、更新、卸载。** 桌面从 **Plugins** 打开详情并安装，再开新会话。CLI 可用 `/plugins`，也有 `codex plugin add/list/remove`。自建目录通过 `codex plugin marketplace add` 加入，Git 来源可用 `marketplace upgrade` 刷新。桌面本地目录改包后按文档重启。项目级 Skill 和角色随仓库版本管理，插件卸载只移除插件包，另放入项目的角色文件仍由项目管理。当前官方文档注明 IDE 扩展不支持插件。 [安装与卸载](https://learn.chatgpt.com/docs/plugins) · [CLI 命令](https://learn.chatgpt.com/docs/developer-commands#codex-plugin) · [本地目录刷新](https://developers.openai.com/plugins/build/plugins#install-a-local-plugin-manually)

3. **发布渠道。** **官方托管发布**走 OpenAI Platform 的 Plugins 门户，上传 ZIP、修复自动检查问题、提交审核、批准后手动发布。公众通过 ChatGPT 与 Codex 共用目录发现插件。Skill 或元数据更新上传新版本 ZIP；远程 MCP 服务另行部署。**自建 marketplace** 可从项目、本地或 Git 提供，也可引用 npm 包。组织还可由管理员授权 GitHub 后导入并同步。**GitHub Release** 适合提供固定版本归档和校验和，**npm** 可以作为自建目录的包源，Codex 下载时不运行生命周期脚本。未查到将外部 GitHub/npm 包仅登记为官方目录索引的独立公开流程，也未查到可替代门户审核和发布的公开自动化 API。 [开发者门户](https://platform.openai.com/plugins) · [提交与更新](https://developers.openai.com/plugins/deploy/submission) · [Marketplace 格式](https://developers.openai.com/plugins/build/plugins#marketplace-metadata) · [组织 GitHub 同步](https://learn.chatgpt.com/docs/enterprise/plugin-management)

4. **CrewBee 的提交差距。** 核验时 [PR #14](https://github.com/CrewBeeLab/CrewBee/pull/14) 仍是开放草稿，`origin/dev` 的 `b1ccda7` 未包含 Codex 适配。`f6524ff` 的脚本拟生成 CLI、角色和插件合装 `.tgz`，该版打包未运行。提交候选需单独做一个插件根的 ZIP，补上架名称、简介、长描述、发布者、分类和图标，并为每次更新明确独立 SemVer。仓库已有 MIT，建议在独立 ZIP 中声明并附正文；如果另发 CLI，保留其依赖许可证，并排除历史实验文档和本机路径。最大缺口是当前 Leader Skill 依赖另装的角色。应先验证角色缺失时仍有清晰、可用的行为，避免安装后误以为整个 Team 已就绪。纯 Skill 需通过技能扫描和政策确认；五正例、三反例、演示视频及按需测试凭据是远程 MCP 路线的材料。若入口必须依赖本地执行，另核对 `requires_local_executor` 的桌面限定与组织资格。 [当前打包脚本](https://github.com/CrewBeeLab/CrewBee/blob/f6524ff78f02e751b0e5c62d78a7b57072ea4a70/scripts/harnesses/codex/pack.mjs) · [提交校验规则](https://developers.openai.com/plugins/deploy/submission-errors) · [桌面限定提交](https://developers.openai.com/plugins/deploy/desktop-only)

5. **推荐路线与授权。** 恢复验证获准后，先用独立 Codex CI 生成项目角色预览和候选 Skill ZIP，检查 schema、文件白名单、版本、许可证、解包哈希和 CLI smoke，再用隔离环境验证发现、安装、升级、卸载及角色缺失行为。通过后优先用固定 Git tag 或 SHA 的 marketplace 配合 GitHub 归档分发。有独立使用价值的 Skill 再走官方目录。GitHub 发布、组织导入、目录上传送审及正式发布都需相应授权。官方提交还需组织所有者或 `Apps Management Write` 权限及已验证的个人或企业身份。当前无需用户登录。 [官方提交权限与身份](https://developers.openai.com/plugins/deploy/submission#confirm-access-and-publishing-identity)

6. **与 OpenCode 隔离。** 根包 `crewbee` 的入口仍指向 OpenCode，根 TypeScript 覆盖 `src/**/*.ts`，而 npm 白名单纳入整个 `dist`。未来合入 Codex 源码时，需检查编译产物是否意外进入 OpenCode npm 包，以及根测试是否会拾取依赖独立 bundle 的 Codex 用例。保留独立入口、产物目录、包名和工作流，Codex tag 避开根发布工作流的 `v*`。合入前用同一基线对比 OpenCode 的 npm 包清单、入口和既有 smoke。 [根包定义](https://github.com/CrewBeeLab/CrewBee/blob/b1ccda7/package.json) · [根编译范围](https://github.com/CrewBeeLab/CrewBee/blob/b1ccda7/tsconfig.json) · [根发布工作流](https://github.com/CrewBeeLab/CrewBee/blob/b1ccda7/.github/workflows/publish.yml)

本轮只读核验官方资料、仓库和 PR。Codex 本机接入、构建、打包、安装和验收继续暂停。

