# Buddy Review Team

这是可直接复制定制的 CrewBee 文件型 Team，限定为代码静态审阅。
Owner 先并行启动 explorer、analyst，收集真实结果后交给 reviewer 独立复核。
只读成员只获得 Read、Glob、Grep；不提供 Shell、MCP 或嵌套委派。

修改此源目录中的 manifest、policy、agent 文件，再重新打包到新的输出目录。
生成插件是运行投影；不要把 /agents 对生成文件的临时编辑当作源资产。
默认 owner 模式；direct-preview 仅用于另行验证原生 Agent Teams。
