# 分发边界与已保留脚本

2026-12-03 发布准备见 [Gallery 与 GitHub Release 预检](publish-readiness.md)。三平台 CI 生成独立仓库根、归档和可审阅材料。公开仓库、topic、标签可用性和发布授权仍需维护者确认。

2026-12-02 06:00 轮次：按预览交付优先的现行授权，新增 `harness-gemini-cli-ci.yml`，在 Linux、Windows、macOS 执行既有隔离类型编译、契约/打包边界测试、实际预览打包，并独立核验最终归档 SHA-256、完整文件集合及逐文件哈希。仅上传归档与校验和，不上传 profile、源目录或依赖缓存。没有 CD、发布、登录、宿主启动或模型调用。三平台打包成功不代表 #33 中的三平台原生安装/卸载已完成。以下“不新增 CI”保留为先前阶段的历史决定，以本段为准。

2026-12-02 更新：可交付本地预览候选 `0.1.0-preview.1`。使用 [English quick start](../../../integrations/gemini-cli/PREVIEW.md) 的 `pack` 命令构建，将归档与 SHA-256 配对交付。最终归档包含同一英文说明，解包到新目录后按 Gemini CLI 的目录安装入口操作。隔离 Windows 已验证安装、发现和卸载。后续验证见 [英文 issue 草案](preview-issues.md)。下文保留先前实验和打包边界。

状态：有限验证；**没有新增 CI/CD 工作流，没有实际发布或市场提交**。优先级修正前写出的打包脚本保留，仅用于验证产物可搬运和内容一致性。

已有 `cli.mjs project|pack`：复用本仓库 TypeScript/YAML 依赖，构建到 `integrations/gemini-cli/.artifacts/build-<unique>/`，不碰根 dist，不安装依赖、不修改 lockfile。生成目录必须不存在。`pack` 使用系统 tar 创建 `tar.gz` 并附 SHA-256；归档根是 Extension 根，不含 node_modules、源仓库、凭据或用户配置。

包内容：manifest、Leader `GEMINI.md`、三名原生子 Agent、一个自定义命令、BeforeTool Hook/边界、Policy TOML、adapter/host/Team 内容摘要、逐文件 SHA-256、README、LICENSE。没有把 tar.gz 宣称为可直接 `gemini extensions install <tar.gz>` 的官方接口；先解包、检查，再安装目录。

版本：适配器候选 `0.1.0-preview.1`；示例 Team `1.0.0`；研究基线 Gemini `0.71.1`。Extension manifest 使用适配器版本，Team 内容另有摘要。正式多 Team 包身份、Team/adapter 双版本发布策略待产品验证，不抢定公共发行规则。

用户安装、更新、卸载及回滚命令见 [集成说明](../../../integrations/gemini-cli/README.md)。本轮只在独占本地输出目录操作；任何真实用户安装、提交、推送、上传市场或发布都仍需明确授权。

如果上调优先级：先完成真实协作验收，再接入只读 CI（隔离类型检查、契约测试、官方宿主无凭据加载、产物校验）；CD 默认只做预检/产物，人工批准后才创建版本标签/Release。仓库远端、环境审批和 Marketplace 上架均未配置；当前阶段不为形式完整添加空工作流。

## 2026-11-29 自审后的本地打包边界

`packExtension` 在归档前检查 `crewbee-files.json`、文件哈希及文件集合；拒绝额外文件、手改投影和链接，只打包显式白名单。生成目录仍必须全新，路径祖先不得为符号链接/junction，入口 manifest 最后写出。不要把模板、用户配置或其他目录复制进生成目录再打包。

tar 先写唯一 `.crewbee-pack-incomplete-*` 中的 `.partial` 文件；仅成功后使用同文件系统硬链接排他发布校验和及归档，最终 `.tar.gz` 最后出现。失败暂存保留供诊断，不可安装/发布；不支持硬链接会报错，中断可能留下单独校验和，选择新目标重试。此机制保护正常重复运行和已存在的链接，不是抵御同机恶意进程实时替换文件的安全沙箱。

本轮只生成定向回归的临时归档并检查内容，不形成新版发行包，不新增 CI/CD 或发布动作。原生验收与人工发布门槛不变。
