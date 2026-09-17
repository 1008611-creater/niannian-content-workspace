# 02 · 四条业务线地图

> 你的钱和时间的去处。每条线回答三件事：
> **要什么收益 → 现在到哪了 → 下一步是什么**

状态快照：2026-08-31

---

## 业务线 1 · 念念 AI 画布 ⭐ 主线

**要的收益**：画布全节点端到端跑通，能交付客户使用。

| 项目 | 内容 |
|---|---|
| 本地仓库 | `E:\codex\niannianai\niannian-ai-main` |
| 生产站点 | https://ai.cauai.fun |
| 生产主机 | SSH `haika-niannian-admin` → `/opt/niannian-ai` |
| 服务 | `niannian-ai.service`（www-data） |
| 环境变量 | `/etc/niannian-ai/canvas.env` |
| 渠道配置 | `/srv/niannian-data/niannian-ai/model-control-config.json`（改前必备份） |
| 工作清单 | `E:\codex\niannianai\.workbuddy\memory\niannian-roadmap.md` |
| 测试账号 | `1453637677@qq.com` / `lsb123456` |
| 验收铁律 | **必须真实登录、真实跑、亲眼看效果**（Playwright）。CI 已废，不算数 |

**当前进度**（roadmap）：总 62 行结构，已完成 2 项、待办多项，具体如下：

| 节点 | 状态 |
|---|---|
| s2-image2 图生图节点（OpenLux gpt-image-2-c） | ✅ 已验证（PR #302 已合并） |
| 生成画布 image 节点端到端 | ✅ 已验证（2026-08-26 真实登录通过） |
| 画布 UI 全节点冒烟 | ✅ 7/8 PASS |
| text 文本节点（asxs） | ❌ 卡死：上游 `api.asxs.top` 从生产机不可达 |
| h3 图像节点（runninghub） | ❌ 路由 bug：`server.js:8568-8572` 把 `nodeType==='image'` 一律提交给 image 渠道 |
| video 视频节点（dola/seedance/animate） | ❌ 卡死：dola 服务 `127.0.0.1:18091` 未部署 |
| 积分计费核算 | ⏳ 待验 |

**下一步**：三个卡点都是**外部环境问题**，不是代码逻辑问题。
要么换上游渠道，要么部署 dola 服务 —— 这是需要你拍板的决策，不是自动化能解决的。

**✅ 已修复（2026-08-31）**：该仓库曾有 **951 个文件处于删除状态**（`studio/` 从 635 掉到 179），
已全部从 git（HEAD `b41e040`）恢复，`studio/` 现为 749 个文件。
10 个真实改动（app.js / server.js / studio/index.html 等）在恢复前后都做了备份，完好无损。
备份留存于 `E:\WORKBUDDY\Claw\SOP\recovery-20260831-modified-backup\`。
> 这类问题会**反复发生**（环境清理机制），恢复流程见 [`05-常见故障急救.md`](./05-常见故障急救.md)。

---

## 业务线 2 · 天宫漫剧（洪荒之天庭天兵）

**要的收益**：内容资产持续产出，且跨阶段事实不打架（角色名、设定、分镜一致）。

| 项目 | 内容 |
|---|---|
| **真实路径** | `E:\codex\niannianai\zhuanhuiyuangong\output\洪荒之天庭天兵\` |
| ⚠️ 错误路径 | `漫剧\天宫漫剧\洪荒之天庭天兵\` —— **不存在**，两个自动化里都写错了 |
| 团队目录 | `E:\codex\niannianai\zhuanhuiyuangong\` |
| 交接包 | `zhuanhuiyuangong\天宫漫剧_全流程交付包_20260826\` |
| 调试目录 | `zhuanhuiyuangong\tmp\天宫漫剧_团队交接包\` |
| 出图轨道 | **Midjourney V8.2 是唯一静态出图轨道**（不得混入 OpenLux / 旧版 MJ / 旧提示词） |

**当前进度**（目录实测）：

| 阶段 | 状态 |
|---|---|
| S0–S4 前期文档 | ✅ 在（`S0-S4前期文档/`） |
| S5 | ❌ **缺失** |
| S6 MJ8.2 资产批次 | ✅ 在（`S6_MJ8.2资产批次01/`）+ 资产档案 EP01 |
| S7 / S8 / S9 | ❌ 缺失 |
| 废弃标记 | ⚠️ 有 `归档标记_已废弃.md`，说明部分内容已作废 |

**核心风险**：S5 缺失、S7+ 未开始。**从 S6 直接跳 S7 是有断层的** —— 这正是巡检要盯的。

**✅ 已于 2026-08-31 修正**：两个自动化的路径已从 `漫剧/天宫漫剧/洪荒之天庭天兵/`（不存在）
改到上面的真实路径，并加入「已知现状基线」（避免把 S5/S7+ 缺失当成新发现反复上报）。
两条均保持暂停，等你发话才开。

---

## 业务线 3 · 提示词库（prompts.chat）

**要的收益**：提示词资产只增不减、可检索、跨项目复用。**复利型资产**。

| 项目 | 内容 |
|---|---|
| 本体 | **服务器上的 PostgreSQL，不是本地文件** |
| 服务器 | `haika-niannian-admin`（103.85.227.94:22，用户 niannian-admin） |
| 容器 | Docker `prompts-chat-db` → 库 `prompts_chat` |
| 本地访问 | 经 `localhost:5433` 隧道 |
| 写入通道 | `E:\codex\niannianai\zhuanhuiyuangong\tools\distiller\db_client.py` |
| 读取通道 | `C:\Users\lsb\.workbuddy\skills\prompt-vault\scripts\prompts_mcp_server.py` |
| 固定 USER_ID | `cmt7jxumq0000uvbwk3yzb42c` |
| 运行入口 | `cd tools/distiller && python run.py` |

**⚠️ 易错点**：本地 `prompts/` 目录 和 `prompt-vault-indexes/*.json` **只是缓存/索引，不是库本体**。
修库问题别去修本地文件。

**已知缺口**：Web 面板公网 URL 本地无记录，需登服务器 `docker ps` 查。

---

## 业务线 4 · AI-RPA 自动化工具控制台

**要的收益**：让 AI 员工能安全地调用任务、产生本地证据、可断点复核。

| 项目 | 内容 |
|---|---|
| 工作目录 | `E:\codex\niannianai\zhuanhuiyuangong\ai-rpa-console` |
| 相关 Skill | `C:\Users\lsb\.workbuddy\skills\ai-rpa-automation` |
| 进度文件 | 项目内 `PROGRESS.json` |

**优先级队列**（按序推进，一次只做一项，小而可回滚）：

| ID | 任务 | 状态 |
|---|---|---|
| P0-EXEC-01 | 本地批次准备闭环（normalized.jsonl + 回执索引） | ⏳ |
| P0-EXEC-02 | 只读安全执行器（默认拒绝一切写/付费/登录动作） | ⏳ |
| P0-API-01 | AI 员工调用的批次协议（prepare 只能生成摘要，绝不提交） | ⏳ |
| P1-QUALITY-01 | 统一前后端校验 + 去重 + 状态转换保护 | ⏳ |
| P1-UX-01 | 新手可理解的可视闭环 | ⏳ |
| P1-TEST-01 | 可重复的接口回归测试 | ⏳ |
| P2-ADAPTER-01 | MXAI 真实页面只读侦察（**需你明确授权**） | 🔒 |

**安全红线**（已写进自动化 prompt）：
不读写密码/Cookie/Token；不自动登录第三方；不执行付费生成；不绕过验证码风控；
不 push、不建仓、不公开发布、不发消息、不删文件、不装依赖。

---

## 优先级建议

```
1. 念念 AI      ← 唯一直接变现的产品，投入产出最明确
2. 提示词库     ← 复利资产，攒一次用很久，且已脚本化成本极低
3. 天宫漫剧     ← 周期长，且当前 S5/S7+ 断层，需要你先补内容决策
4. AI-RPA       ← 内部工具，等前三条跑顺了再投
```

**什么时候调整**：
- 念念的三个卡点解决后 → 加大投入（那时自动化才有活干）
- 提示词库增长停滞 → 检查 distiller 是否还在跑
- 天宫漫剧 S5 补齐 → 再开每日巡检，否则巡检只会反复报同一件事
