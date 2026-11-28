# 打包与发布边界

状态：有限验证草稿，0.1.0；未发布、未创建标签。范围修正前已编写脚本保留，停止扩展渠道。

- build.mjs：esbuild 将公共依赖和适配器打包为 adapter.cjs / cli.cjs，新输出 integrations/trae/.artifacts/build-*；不清共享 dist。
- pack.mjs：新建 release-*，含 bundle、example-team、文档、许可证和校验清单，生成 tar.gz + SHA-256；解包校验全部文件并以解包 CLI 做无凭据 native 示例导出。
- 开发依赖复用现有 esbuild / TypeScript / yaml / zod；不修改锁文件，不跑根 prepack。分发包只需 Node >=20，打包机需 tar；本机 Node 24 通过不代表 Node 20/22 实测。
- 适配版本由 TRAE_ADAPTER_VERSION 定义，Team 版本独立。候选 package 元数据 private，无 npm publish 生命周期。
- harness-trae-ci.yml：PR 路径过滤或人工触发；Windows/Linux、Node 20/22，类型、测试、打包 smoke。公共依赖变化也触发。
- harness-trae-release.yml：仅人工触发，检查后上传 Actions 候选 artifact；contents: read，不创建 Release、不推 tag、不上传市场、不操作平台凭据。文件存在不代表已运行；未来触发仍需用户授权。
- 当前不提供公开发布命令。先通过真实宿主和价值验收，再确认渠道、不可变标签和发布条件；市场格式未验证，不把 tar.gz 宣称为 TRAE 插件包。
- 安装更新回滚见 design.md 与集成 README。导出要求新目录；宿主安装为授权后的人工操作，核对哈希和同名冲突。保留旧包与源版本，卸载不删除原始 Team、不清理其他宿主资产。
