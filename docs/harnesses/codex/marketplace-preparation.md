# Codex 官方目录发布准备

**2026-12-14 更新**　已实现 [桌面限定 Skills only 候选和本地市场](release.md)，沿用项目角色并增加明确授权的 setup，Client 实测结果见 [CLI 摘要](evidence/cli-2026-12-14.json)。当前策略优先解决按项目启用 Team 和实际委派入口。下文无本地执行的纯预检方案保留为历史备选，未送审。

2026-12-03（北京时间）。对照 [main 发布计划 4a0423a](https://github.com/CrewBeeLab/CrewBee/blob/4a0423a/docs/harnesses/PUBLISHING.md) 和 [草稿 PR #14](https://github.com/CrewBeeLab/CrewBee/pull/14)。实现基线为 `f6524ff78f02e751b0e5c62d78a7b57072ea4a70`。本轮完成静态方案和脚本审阅。本机接入、构建、打包、安装、模型与验收继续暂停，当前无需登录或操作门户。

## 拟交付的两个产物

| 产物 | 内容与使用条件 | 发布判据 |
| --- | --- | --- |
| 项目 Team 预览 | 单独的 GitHub 预览归档。包含项目相对路径 `.codex/agents/*.toml`、`.agents/skills/crewbee-<team>/`、投影回执、安装和移除说明、许可证；如有必要另带 Node 24 导出 CLI 及依赖许可证。使用者审阅差异后自行放入选定项目。 | 确认原生角色和对应技能来自同一已验证的 Team 版本，覆盖和手工定制不被静默改写。现有 guidance 只传达协作约定，逐角色权限无法等价强制。 |
| 官方目录纯 Skill ZIP | 一个插件根，包含 `plugin.json`、`skills/crewbee-team-preflight/SKILL.md`、明确引用的必要资料、`assets/` 图标和 `LICENSE`。最小用途拟定为「审阅 Team 使用准备度」，接收用户自愿提供的 Team 简介或脱敏回执，指出缺失成员、能力差异和人工核对项。输入不完整时明确缺项。 | 清洁会话中，无 CrewBee CLI、项目 Agent、MCP 或本地执行时仍能得出有用结果。通过此门槛后再准备送审。若用途只能在已装 Team 角色时成立，继续只分发项目预览，待有明确桌面限定场景再评估官方路径。 |

现有 `crewbee-<team>` Leader Skill 引导宿主按 canonical ID 调用项目成员，应保留在项目预览。官方目录候选使用独立 Skill 名，避免与项目技能同名。插件启用或卸载和项目 TOML 生命周期分开，目录安装路径不能保证加载项目角色。若未来确需本地执行，按官方文档评估 `requires_local_executor`、桌面入口与组织资格。 [插件结构](https://developers.openai.com/plugins/build/plugins#plugin-structure) · [自定义 Agent](https://learn.chatgpt.com/docs/agent-configuration/subagents#custom-agents) · [桌面限定提交](https://developers.openai.com/plugins/deploy/desktop-only)

## 脚本静态审阅

| 现有入口 | 可复用 | 待补 |
| --- | --- | --- |
| `scripts/harnesses/codex/build.mjs` | 用 esbuild 生成隔离 CLI/adapter bundle，输出到宿主自有目录，使用 Node 24 目标。 | 将项目候选固定到明确的源码提交、锁文件和 Node 版本。纯 Skill ZIP 直接打包审阅过的内容。 |
| `src/adapters/codex/cli.ts`、`artifacts.ts` | 显式根目录和 Team ID，读取诊断阻断导出，新目录写入，回执与漂移校验，可用于项目预览。 | 生成回执是产物完整性记录，原始 YAML/Markdown 保持权威。需要独立验收同名冲突、用户修改、升级和移除，记录当前权限差异。 |
| `scripts/harnesses/codex/pack.mjs` | 现有设计包含构建后动态导入、明确选择 `coding-team`、输入白名单、拒绝符号链接、逐字节摘要、解包文件集核对和 `--help` smoke。保留暂存归档做完校验后再公布最终名的做法。 | 该脚本构造合装 `.tgz`，只具备预览原型结构，当前候选尚未执行。公开成品需移除历史实验文档、机器路径和日志，补归档级 SHA-256、源码提交及 Team 摘要。官方 ZIP 需分别校验目录 manifest、元数据、技能引用和 ZIP 结构。 |

## 门户准备

- 建议商店条目先用工作名 `CrewBee Team Preflight`，短描述 `Review agent team readiness`。上线前需确认稳定包名和独立 SemVer、说明适用输入和限制、选择官方分类、署名已验证组织或个人，并准备方形图标、支持联系信息及公开隐私说明。纯 Skill 的四个 HTTPS URL 在上传元数据校验中与远程 MCP 的要求不同，仍应按目录政策准备支持与隐私资料。 [上架字段与图标](https://developers.openai.com/plugins/deploy/submission#listing-metadata) · [目录政策](https://developers.openai.com/plugins/plugin-guidelines)
- 门户用一个插件根的 ZIP。核查有效 Skill、引用可解析、无额外包根或文件、无链接和路径穿越、无大小写或 Unicode 归一冲突，满足平台大小与数量限制。把上架材料连同归档 SHA-256 和源码提交交给维护者审阅。该路线需要技能安全扫描和政策确认。远程 MCP 的专用测试例、视频、域验证与测试凭据属于后续引入 MCP 时才适用的范围。 [ZIP 与提交校验](https://developers.openai.com/plugins/deploy/submission-errors)
- 维护者获准后选定 OpenAI 组织和项目，以组织所有者或具有 `Apps Management Write` 的成员身份，使用已验证发布身份上传草稿。处理扫描反馈后由获授权维护者送审，批准后单独决定发布。技能或元数据更新需准备新版本 ZIP。当前没有该候选的上传、审核或发布结果。 [门户与权限](https://developers.openai.com/plugins/deploy/submission#confirm-access-and-publishing-identity)

## 暂停解除后的最小步骤

1. 确认恢复许可与目标客户端，固定候选 commit，复核 #14 与当前 main 的公共依赖和文件范围。先补项目预览白名单和纯 Skill 独立入口，生成互不混用的两个候选。
2. 设计独立 Codex 检查任务，使用只读仓库权限、固定依赖和独占输出，做宿主范围的类型和契约检查、显式归档文件清单与 SHA-256、独立解包核对。项目包校验回执与 CLI smoke，目录包校验 manifest/schema、Skill frontmatter、引用文件与图标。CI 产物用于复查；按源码 SHA、版本和检查结论记录结果。
3. 再做获准的隔离原生验收，先确认项目技能和角色发现、单独安装纯 Skill、缺少角色时的行为，以及更新或卸载对用户文件的影响。历史 CLI 0.146.0 证据只到技能发现。任何「Team 协作」发布说明都以真实角色执行和审查证据为准。
4. 对比同一基线的 OpenCode 入口、npm 归档清单与 smoke。当前根 TypeScript 递归覆盖 `src`，根 npm 包包含整个 `dist`，根测试会搜寻 `tests/**/*.test.mjs` 但尚未构建 Codex 测试依赖的 bundle。这两条都是晋级前要处理的隔离风险。发布使用独立仓库或 `codex-v*` 一类标签，避免根 `v*` 的 OpenCode npm 流程。 [根编译范围](https://github.com/CrewBeeLab/CrewBee/blob/4a0423a/tsconfig.json) · [根测试入口](https://github.com/CrewBeeLab/CrewBee/blob/4a0423a/scripts/test.mjs) · [根发布触发器](https://github.com/CrewBeeLab/CrewBee/blob/4a0423a/.github/workflows/publish.yml)
5. 项目预览先用固定 SHA/tag 的 GitHub 分发，独立 Skill 通过清洁会话验收后再送目录。正式标签、Release、上传、送审和发布分别按实际授权执行。当前仅有检查设计与材料清单，发布工作流和门户操作继续暂停。
