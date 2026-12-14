# 预检和分发方案（未发布）

The [December 3 release preparation guide](publishing.md) documents the versioned candidate, direct GitHub attachment URL, local checks, and optional Discover index.

The December 2 deliverable is a Qwen Code 0.29.0 CLI preview archive. See the [English installation, customization, and uninstall guide](../../../integrations/qwen-code/README.md) and the [follow-up issue drafts](issue-ready.md). First-party workflows build and upload candidate artifacts for review. Live host and GUI follow-ups do not gate this preview artifact.

优先级调整前已编写的打包与工作流保留，当前仅作为有限验证资产，不推动正式发版。

本地前置条件：仓库现有依赖、Node.js >=22、tar。运行时 extension 不依赖 CrewBee 守护进程，也不含 npm 依赖、hooks、MCP 或安装脚本。构建只使用既有 TypeScript、esbuild、yaml；本轮没有安装根依赖或改 lockfile。

```sh
node scripts/harnesses/qwen-code/verify.mjs
node scripts/harnesses/qwen-code/package.mjs --team integrations/qwen-code/teams/inspection-team --binding integrations/qwen-code/inspection.binding.json --out .artifacts/harnesses/qwen-code/release-preview
```

输出目录必须不存在。包含 `extension/`、`crewbee-qwen-code.tar.gz`、`archive.sha256`。归档根目录直接是 qwen-extension.json，非 npm 的 package/ 包装。内部 checksums.json 校验生成文件；sourceHash 表示 Team 内容和 binding 身份，归档因文件时间戳可能不同，不宣称逐字节可重复。

manifest 的 version 跟随 Team manifest；未来 adapter 发布标签建议独立 `harness-qwen-code-vX.Y.Z`，不要复用 CrewBee 根发布流水线。本次不创建 tag、Release 或 npm 包，不上传市场。

人工审阅候选包后，可使用官方 `qwen extensions install <本地目录或归档>`。更新/回滚应保留旧版本归档并审阅差异；如需替换已装扩展，先确认后用原生 `qwen extensions uninstall crewbee-inspection-team` 再安装选定版本。相关操作改变用户配置，本轮未执行。用户定制须保存在源 Team，不能编辑生成目录后期待重建保留修改。

CI `harness-qwen-code-ci.yml` 计划在 Linux/Windows、Node 22 验证类型、隔离构建、契约、打包清单和拒绝覆盖；不调用根 clean/build/test。release workflow 只在人工触发后复跑验证并生成可下载候选 artifact，permissions 为 contents:read，无 publish 步骤。二者仅写入本地，未在 GitHub 执行，也未配置远端环境审批。

真正发布前置条件：最小真机实验通过、确认实际用户维护价值、明确支持矩阵、校验版本/许可证/校验和、用户授权发布渠道。无凭据离线测试不能代替真实宿主加载，更不能代替模型协作验收。

## 自审后候选边界（2026-11-29）

`build.mjs` 记录依赖输入及生成 bundle 的 SHA256；`package.mjs` 拒绝缺少记录或与源码/输出不符的构建，并以 `strictBody:true` 加载资产。修改源资产后需重新打包到新目录；修改 adapter/公共依赖后需重新隔离构建，不复用旧 bundle。

归档只包含投影白名单和 checksums，不递归打包源 Team 或仓库；输出路径有 symlink/junction 时拒绝。tar 失败不产生正式归档名或 `extension/`，只保留 pending 诊断，不能作为候选安装。并发恶意进程替换目录不属于该本地导出器的安全隔离承诺；用户可写的独立输出父目录仍是前置条件。

本轮仅修复导出缺陷，未新增安装、升级、回滚或 GUI 同步能力。草稿 PR 的自动 CI 状态以对应 head 为准，历史离线结果不替代新合成树验证或宿主验收。
