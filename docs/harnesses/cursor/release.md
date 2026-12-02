# 打包与发布边界

当前为 `0.1.0-preview.1` 可构建交付预览，面向 Grok Build 桌面端（原 Cursor）和旧版 `cursor-agent`。新版 `grok` TUI、云端和 Projects 暂缓；没有已认证宿主版本。包内 CLI 建议 Node 22+，本地构建使用 Node 24.13.1，自动 CI 使用 Node 22。

## 已有本地流程

```sh
node scripts/harnesses/cursor/verify.mjs
node scripts/harnesses/cursor/pack.mjs
```

只复用已安装的 TypeScript/esbuild/yaml/zod。构建隔离在 `.artifacts/harnesses/cursor/build`；每次 pack 用唯一 `releases/candidate-*`，不清理根 dist、不修改根依赖、不运行根 prepack。包内 CLI 打包了运行依赖，使用系统 tar 生成 tgz；无 npm publish 过程。

tgz 包括：原生 `plugin/` 与 `project/` 两种投影、逐文件 receipt、源快照、诊断、单文件 CLI、general-team 可编辑模板、README、MIT LICENSE、SHA256SUMS。脚本解压实际 tgz，对 42 个文件核对哈希，并用解压 CLI 验证 General Team 复制、预览、校验、安装计划与隔离安装。归档本身旁存 SHA-256 与 pack-report。mtime 等归档元数据未归一，不宣称 tgz 字节可重复构建；相同输入投影文本已验证确定性。

## 安装、升级、卸载

使用说明见 `integrations/cursor/README.md`。IDE Import from Disk/本地目录、CLI `--plugin-dir` 属于宿主原生入口；项目 install 仅新增配置并记录收据。云端不读取本机 local plugin。

升级/回滚通过新候选目录、plan-install 和旧包哈希对照；冲突时拒绝覆盖，人工审阅后替换。卸载按宿主 Customize 移除对应插件；项目文件仅考虑清理收据 `addedFiles` 中 SHA-256 仍一致且无人依赖的文件。旧收据需用安装前 diff 或备份确认归属。不自动删除、迁移或修改全局配置。

## CI/CD

- `harness-cursor-ci.yml`：Ubuntu/Windows，npm ci --ignore-scripts，隔离类型/契约测试、打包及无凭据 smoke，上传候选 artifact。
- `harness-cursor-release.yml`：手动运行默认仅候选；只有 `publish=true` 才到 `cursor-release` environment 的 GitHub prerelease job；要求已有匹配 `cursor-v<adapterVersion>` tag 与人工验收记录 URL，不创建 tag、不改变根版本、不提交代码。
- **environment 名称不等于审批已设置**：需维护者以后明确配置 required reviewers；本轮没有远端设置修改。URL 非空校验不证明人工验收内容真实，维护者仍需阅读证据并批准。
- 已存在同名 release 时不使用 clobber；失败后人工核对远端产物，不能凭重试覆盖。

市场插件需要一个根目录正确的独立插件仓库或多插件 marketplace 入口，官方要求人工审查。当前 CrewBee 根没有 Cursor marketplace manifest，不能把 CrewBee 主仓库 URL 当成已可直接提交的单插件仓库。若后续决定发布，将审核过的 `plugin/` 内容交付专用仓库或由主 session 配置 monorepo marketplace，再到 [官方提交页](https://cursor.com/marketplace/publish) 人工提交；现阶段不实施该工作。

未提交、推送、建 tag、运行远端 workflow、GitHub Release、上传市场、修改用户配置或处理密钥。新增工作流在优先级修正前已写出，保留但不因存在工作流而推动实际发布。

## 自审后的候选边界（2026-11-29）

模板改为固定 10 个文件白名单，模板目录及文件链接拒绝，额外 `.env`、缓存、笔记不会随目录递归入包。tar 先写 `.tgz.pending`；实际归档校验、解压 CLI smoke、哈希及报告完成后才改成 `.tgz`，失败数据保留供诊断，不作可分发包。小型 fixture 的内容清单与注入失败用例通过；本轮没有重打完整候选，历史 41 文件包不含自审修复。

工作流定义及发布 gate 未改动，也未手动执行。Git 提交/推送和 Draft PR 已单独获授权；上文“未提交/推送”是历史切片记录。environment 审批配置与宿主验收仍非本轮证据，禁止合并、自动合并、tag 和发布。

## Preview handoff (2026-12-02)

Download the platform artifact from [PR #22 checks](https://github.com/CrewBeeLab/CrewBee/pull/22/checks), then extract the inner `.tgz` and follow the packaged README. The archive contains the General Team options needed for the documented offline project workflow. Compare any download against its own adjacent SHA-256 file. The current candidate is for review, and host validation remains tracked in [the follow-up issue drafts](follow-up-issues.en.md).

## Desktop marketplace candidate (2026-12-03)

Use the [release runbook](marketplace-release.en.md) for the separate `0.1.0-preview.2` desktop marketplace staging directory, checks and submission materials. The GitHub preview archive now includes `crewbee-build-source.json`, so its file verification count is 43. The source identity and checksums are verified again before the protected release job can publish.
