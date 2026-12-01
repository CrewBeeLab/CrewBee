# Preview delivery policy (2026-12-02)

The offline exporter archive can be delivered before full native acceptance. Successful PR CI uploads platform-specific candidates, SHA-256 and verification receipts. The English package README covers installation, source editing, conflict review, removal and issue reporting. Native discovery, GUI and live collaboration remain open follow-ups in [follow-up.md](follow-up.md). Earlier requirements below that defer all archive delivery until native/value acceptance are superseded for this experimental exporter. Full Team runtime support remains deferred.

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


2026-11-29 自审修正：打包输入由 package-files.mjs 逐文件白名单列出（包括两份指定历史证据），不再递归收录整个文档/示例目录；新增文件需明确列入。源链接/目录联接与非普通文件拒绝，复制不覆盖目标。tar 先生成 .tar.gz.pending，归档结构/哈希及解包 CLI smoke 全部通过后才晋升为 .tar.gz；失败候选保留 pending，不匹配上传 glob。CI 的成功步骤依赖仍保留，未设置外部正式发布门禁。

本次仅做白名单复制与失败晋升回归、脚本语法检查，没有重新打完整包；历史包不能当作包含本次修复的候选。未知源字段诊断尚依赖公共层，真实宿主验收仍是未来发布前提。
