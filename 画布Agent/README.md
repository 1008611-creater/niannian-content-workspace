# 画布 Agent（hb.cauai.fun 直连）

## 这个文件夹是什么

它让 Codex 能直接读写你 `hb.cauai.fun` 画布上的节点：铺图、建流程、连线、跑生成。

## 怎么用

双击 **启动画布Agent.bat**。它会做两件事：
1. 在本机启动画布 Agent（只监听 127.0.0.1:17371）
2. 打开 hb.cauai.fun 并自动填好地址和连接令牌

画布打开后右上角 Agent 面板显示已连接，就成了。之后你只要保持 Agent 运行，我可以随时直接操作画布。

## 文件说明

- `启动画布Agent.bat` — 双击入口（纯 ASCII 包装）
- `start-canvas-agent.ps1` — 实际逻辑：启动 Agent 并自动打开画布、带上连接参数
- `start-agent.cmd` / `start-agent.ps1` — 只启动服务、不开画布（给自动化用）
- `canvas-api.mjs` — 我用的直连工具，你不用管
- `mcp-server/` — Agent 本体副本（含 dist 与依赖链接）

## 为什么要用这个副本


你系统里原本的启动方式是 `npx -y @basketikun/canvas-agent mcp`。
npx 在当前网络环境下会报 `ENOTCACHED`（离线缓存模式且无缓存），导致 Agent 从来没能启动成功——
这就是 9 月 7 日以来画布工具一直不可用的真正原因。

本副本直接用本机 node 运行 Agent，不经过 npx，因此不受影响。

## 安全说明

- Agent 只监听本机回环地址，不对公网开放。
- 连接令牌保存在 `%USERPROFILE%\.infinite-canvas\canvas-agent.json`，脚本只读取、不回显。
- 自动连接链接会把令牌放在网址 `#` 之后，浏览器历史里可能留有记录；介意的话用完清一次历史。

## 如果失败

把最小化窗口里的报错截图发我。常见原因：node 路径变了、17371 端口被占。
