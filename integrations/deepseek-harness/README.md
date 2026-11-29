# CrewBee for DeepSeek Harness

这个预览包把已有 CrewBee Team 资产加载为 DeepSeek Harness Web 的原生角色，适合只读资料研究、代码阅读与独立审查。兼容目标是 DSH `0.2.3-alpha.3`。真实模型协作使用 Windows、Node `24.22.3` 和账号模型 `deepseek-account/deepseek-flash` 验证。

## 安装和使用

从本仓库通过验证的构建取得 `crewbee-deepseek-harness-0.1.0-preview.1.tgz`。在已配置的 DSH 安装中运行：

```sh
dsh plugin --profile web add ./crewbee-deepseek-harness-0.1.0-preview.1.tgz --ignore-scripts
```

重新启动同一个 Web profile。打开所需工作区，在新会话的 Agent preset 选择器中选择 `research-preview` 的 Leader。包内 `plan.json` 记录完整 preset ID、角色和 Team 摘要。文件工具范围为 `read`、`glob`、`grep`。在真实模型用例中，两个成员并行读文件，Leader 向 Reviewer 转交结果，Reviewer 独立重读并审查。

结束活跃会话后，可用 `dsh plugin --profile web remove crewbee-deepseek-harness` 从该 profile 移除包。仍需使用旧会话时，保留其匹配的包与 Team revision。

## 定制 Team

解包后，用包内 CLI 创建源资产，并从源资产生成新 bundle。两个目标路径应尚未存在：

```sh
node ./cli.mjs init ./my-team
node ./cli.mjs project ./my-team ./my-team-bundle owner
```

修改 `my-team` 的角色和 Team 资产后，生成到新目录。在 bundle 输出目录运行 `npm pack --ignore-scripts`，再通过相同的 DSH 插件入口安装新归档。只在确认 Team 内容可分发后共享该归档。

若早期模板生成的 Agent 同时包含 YAML 的 `examples` 和 Markdown 的 `## Examples`，应在源资产中为 Markdown 部分使用唯一标题，例如 `## Supplemental Examples`。新建 Team 时已为示例资产区分这两个字段。

默认 `owner` 模式通过 Leader 转交。需要成员直连时，以 `direct` 生成。直连由发送角色的 `default_consults` 或 `default_handoffs` 显式授权，并受同一原生会话树和 Team revision 约束。真实模型已验证同树内单个声明边送达并冷续接原接收会话。

CrewBee 源资产是可移植版本的编辑源。DSH Settings 的 preset 配置视图用于浏览。原生 profile 的本地覆盖独立保存，用户可选择需要带入新 revision 的定制。保留旧包和原始资产，核对新版本的四个角色后再为新会话切换。GUI Team 创作、源回写、通用升级合并和活跃会话迁移处于预览范围之外。

## 使用边界

适配器拒绝已识别且不可映射的写权限、模型、审批及扩展设置。未知约束的执行尚无保证。原生工具守卫限制模型能调用的工具，宿主进程及可信插件继续具有宿主自身权限。支持范围和发布检查见仓库 [DeepSeek Harness 适配说明](https://github.com/CrewBeeLab/CrewBee/tree/main/docs/harnesses/deepseek-harness)。
