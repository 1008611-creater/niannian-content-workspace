# 运行环境

本机正在跑的服务、端口和它们的开关。**这些进程不在工作区内，本目录只做记录。**

## 服务清单（2026-09-21 实测）

| 服务 | 地址 | 状态 | 作用 | 依赖 |
|---|---|---|---|---|
| MJ 出图桥 | http://127.0.0.1:8765 | ✅ 在跑 | 中文版 MJ 自动出图 | 代理 7897 必须在线 |
| MJ 看护 | 每 5 分钟一轮 | ✅ 在跑 | 桥掉线时自动拉起 | 开机自启已装 |
| 画布 Agent | http://127.0.0.1:17371 | ⛔ 已停 | 让 hb.cauai.fun 画布能被读写 | 画布网页要连上它 |
| Multica 守护进程 | — | ⛔ 已停 | 派活、跑任务 | 代理 7897 必须在线 |
| 本机代理 | 127.0.0.1:7897 | ✅ 在线 | MJ 与 Multica 的联网出口 | 用户手动开 |

实测证据：

- MJ 桥 `/health` 返回 `ok: true`、`bridge: 2026-09-14.5`；python 进程 29852 监听 8765。
- 看护进程 27148 在跑 `watchdog_loop.ps1`；启动文件夹有 `MJ-Bridge-Autostart.vbs`。
- 画布 Agent：17371 端口无监听、连通性检测为 False；`agent.out.log` 最后写入 2026-09-16 21:56。
- Multica：`C:\Users\lsb\.multica\daemon.pid` 记的 PID 70684 已不存在，node 进程里没有 multica，`daemon.log` 最后一条 2026-09-21 12:41。
- 代理 7897：端口可连通。

## 常用检查

- MJ 桥健康：`http://127.0.0.1:8765/health` 返回 `ok: true`
- 画布 Agent：`http://127.0.0.1:17371/health` 返回 `ok: true`、`protocolVersion: 6`（当前服务未运行，会连不上）
- 代理：端口 7897 能连通

## 已知坑

1. **代理没开 → MJ 和 Multica 全部卡住。** 任务集体不动时先查这条。
2. 画布 Agent 进程在跑，但画布网页没连上时，`clients` 会是 0。需要在网页右上角 Agent 面板点一次 Connect。
3. Multica 守护进程的日志里出现 `proxyconnect ... actively refused`，就是代理没开。
4. 画布 Agent 启动脚本：双击 `画布Agent\启动画布Agent.bat`（纯 ASCII 包装，内部调用 `start-canvas-agent.ps1`，会自动开画布并带上连接参数）。旧的 `启动画布Agent.ps1` 是历史文件，已不再使用。
5. 看护在桥健康时**保持安静**是设计行为，不是卡死。判断依据是 `/health` 能不能返回，而不是日志有没有新行。

_更新：2026-09-21_