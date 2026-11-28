# Cursor PR #22 自审（2026-11-29）

审阅起点 `d36cbab283d1a04d8581a03bebff669e03f37125`；本地公共基线 `854ec247e7c6853efb51d11403e95ac0c4155088`。这是作者代码自审，不是外部批准或宿主验收。编辑器/CLI 仍为 C 有限验证，Projects/cloud 仍后续阶段。

## 四项结论

| 范围 | 实际路径与结论 |
| --- | --- |
| 原生接入 | `src/adapters/cursor/index.ts:109` 起生成 agents、Team skill、Cursor plugin manifest；与本日官方格式一致。默认 strict 拒绝无法强制的 Team 边界，direct-required 仍拒绝。Customize、CLI 插件和刷新路径只有官方资料证据，未进行宿主/GUI 验收。 |
| 准确加载 | `index.ts:46` 显式单 Team，无多源优先级合并。修复空字符串回退 builtin，启用公共 strictBody 并拒绝所有 loadIssues。`files.ts:43` 从便携源重算投影，对比完整收据、哈希、实际文件集合与内容，拒绝错误身份、诊断删除及额外原生资产。未知字段不等于可执行政策，公共 parser 缺口见下文。 |
| 定制保留 | `files.ts:14,27,88,105`：路径/符号链接检查、新文件独占写入、同内容幂等、全计划冲突拒绝；补查非目录祖先，避免后续路径失败前已写入其他文件。保护不等于事务或对抗并发文件系统攻击。升级仍人工审阅，新根恢复是夹具实验，不是产品升级器/原地回滚。 |
| 打包边界 | `scripts/harnesses/cursor/package-files.mjs:6,11,25`：固定 10 个模板文件白名单、拒绝模板链接、校验成功后才将 `.tgz.pending` 改成 `.tgz`。`pack.mjs:38` 在改名之前完成解压校验、CLI smoke 和报告。构建与包在同一 pack 调用，但本轮未重跑完整候选。release 仍仅手动 dispatch，环境名/HTTPS 证据链接不代表已配置审批或真实验收。 |

原生格式依据：[Plugins reference](https://cursor.com/docs/reference/plugins)、[Subagents](https://cursor.com/docs/subagents)、[Customize](https://prod.cursor.com/docs/customize-cursor)。官方确认 `.cursor-plugin/plugin.json` 的 agents/skills 目录入口，以及 subagent 的 model/readonly/is_background 字段；未据此推断真实加载或完整 Team GUI 支持。

## 修复的具体触发路径

- P1：正文不含 `##` 段落时，旧入口未传 strictBody，正文可能被丢弃却成功生成。现明确拒绝，并保留源文件。
- P2：显式 `--team-dir ""` 会走 builtin；现只有未指定目录才选择 builtin。
- P1：改收据 team/diagnostics，删哈希条目，或添加带正确哈希的 `.cursor/mcp.json`，旧校验未与生成合同绑定。现重算源投影并拒绝不一致；这不提供作者认证/签名，不能证明源可信。
- P2：目标中间路径是普通文件时，逐文件写入可能在后续 mkdir 失败前留下先写的文件。现在预检拒绝非目录祖先；磁盘错误/竞态仍可能留下部分新文件，保留供检查，不承诺事务。
- P1：模板目录新增 `.env`/本地笔记会被递归打入候选。改为固定文件白名单，不把整个目录当发布内容。
- P2：归档完成后验证失败仍保留 `.tgz` 名称，容易被当成可分发候选。现失败仅保留 `.pending`；最终改名是成功路径最后一步，CI 的 `*.tgz` 不匹配失败归档。

## 本轮实际验证

Windows、Node v24.13.1；复用现有依赖。仅对 adapter/files 两入口做隔离 esbuild 编译，执行 Cursor noEmit 类型检查及 `node --check scripts/harnesses/cursor/pack.mjs`。

- `node --test --test-name-pattern self-review tests/harnesses/cursor/adapter.test.mjs`：新增 6 项通过，覆盖上述触发路径；其中额外资产用例改为正确内容哈希后单独再跑通过。
- `node --test --test-name-pattern "preview integrity|project install|one conflict" tests/harnesses/cursor/adapter.test.mjs`：受影响 3 项通过。
- `node --test --test-name-pattern "file Team copy" tests/harnesses/cursor/adapter.test.mjs`：受影响文件 Team 加载用例通过。
- 白名单与 `.pending` 用例只创建小型 fixture 归档，列出内容并注入验证失败；不是重新打发行候选。

共 10 项不同用例通过。未重跑完整 verify/build/pack、生命周期实验、模型、真实 Cursor、GUI 或 G1–G6；旧候选包不含本轮修复。PR 自动 CI 状态单独记录在交付回执，不提前声称通过。

## 公共依赖与剩余阻塞

公共 `parsers.ts:814-817` 的正文/frontmatter 同名过滤已交主 session；其已在 #12 的 `1de157d7fb994b6f174d81c07ec7353c1af82d0e` 修复 opt-in strictBody 冲突诊断。Cursor 已启用 strictBody 且拒绝 loadIssues；本分支不 cherry-pick/rebase 公共修复，本地没有重复运行公共用例。

`parsers.ts:981-995` 的未知 policy 顶层字段及其他嵌套字段可能仍在映射时丢失，已提出公共诊断/保留请求。原始源文件和 copy-team 原文保留，但不能承诺便携规范化快照保留所有未知字段或赋予其运行语义；本轮不复制 parser 绕过公共层。

完整 Team UI/回写、真实并发与交接、权限强制及原生对照仍未验证。GUI 待用户安排；本轮不要求登录、不安装/下载、不操作桌面。依赖 #12 / harness/shared；禁止合并、自动合并、tag 和发布。
