# 分发边界与已保留脚本

状态：有限验证；**没有新增 CI/CD 工作流，没有实际发布或市场提交**。优先级修正前写出的打包脚本保留，仅用于验证产物可搬运和内容一致性。

已有 `cli.mjs project|pack`：复用本仓库 TypeScript/YAML 依赖，构建到 `integrations/gemini-cli/.artifacts/build-<unique>/`，不碰根 dist，不安装依赖、不修改 lockfile。生成目录必须不存在。`pack` 使用系统 tar 创建 `tar.gz` 并附 SHA-256；归档根是 Extension 根，不含 node_modules、源仓库、凭据或用户配置。

包内容：manifest、Leader `GEMINI.md`、三名原生子 Agent、一个自定义命令、BeforeTool Hook/边界、Policy TOML、adapter/host/Team 内容摘要、逐文件 SHA-256、README、LICENSE。没有把 tar.gz 宣称为可直接 `gemini extensions install <tar.gz>` 的官方接口；先解包、检查，再安装目录。

版本：适配器候选 `0.1.0-preview.1`；示例 Team `1.0.0`；研究基线 Gemini `0.71.1`。Extension manifest 使用适配器版本，Team 内容另有摘要。正式多 Team 包身份、Team/adapter 双版本发布策略待产品验证，不抢定公共发行规则。

用户安装、更新、卸载及回滚命令见 [集成说明](../../../integrations/gemini-cli/README.md)。本轮只在独占本地输出目录操作；任何真实用户安装、提交、推送、上传市场或发布都仍需明确授权。

如果上调优先级：先完成真实协作验收，再接入只读 CI（隔离类型检查、契约测试、官方宿主无凭据加载、产物校验）；CD 默认只做预检/产物，人工批准后才创建版本标签/Release。仓库远端、环境审批和 Marketplace 上架均未配置；当前阶段不为形式完整添加空工作流。
