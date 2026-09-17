# 22 · 短剧漫剧转绘复刻 SOP（什么火做什么，在别人基础上发展）

> **变现锚点**：①**内容资产**——爆款结构 + 自有产能 = 播放分成/商单；②**卖手艺**——跑通的转绘配方对外接单。转绘是"用别人验证过的需求，配自己的产能"，是两条钱路里成功率最高的一条。
> 核心哲学（老大原话）：**复刻 = 什么火做什么；发展 = 在别人做的基础上加自己的东西**。复刻结构，不抄表面。
> **框架版本 v3.2（2026-09-05 老大拍板）**：作图 = OpenLux 主力 + MJ 辅助；**画布 = `hb.cauai.fun`**（比念念画布更优，念念不再作转绘编排层）；**视频 + 剪辑合成 = OpenChatCut（念念智剪 `edit.cauai.fun`）外部 MCP 为主**（119 个工具，生视频/配音/字幕/BGM/导出全可编程）；`video-gateway`（FastAPI + Playwright）降为**多站冗余通道**，只在 OpenChatCut 缺模型/缺额度时补位。
> **L5 视频渠道增补（2026-09-05 实测跑通）**：OpenChatCut 编辑器离线（`connected=false`）期间，L5 改走两条**已实跑验证**的低成本视频渠道——**① AgnesFlash（`agnes-video-2.5-flash`，免费，apihub.agnes-ai.com/v1）** + **② MiniMax H3（RunningHub 工作流 `2085388519102570497`，约 0.5 元/条 5 秒）**。两条都已出真实样片，详见第七节 C3 / C4。OpenChatCut 恢复在线后仍可作 L6 合成主链。

## 一、触发条件

- 老大丢一个爆款链接/剧名："这个火，做一版"
- `douyin-daily-hot` 热榜连续 2 天出现同结构爆款
- 12 号天宫/安娜产能空窗期，用转绘填产能赚现金流

## 二、选品（什么火做什么）

1. **来源**：`douyin-daily-hot`（抖音日榜，全平台收录）+ `kuaishou-video-scout`（快手）+ 红果/短剧热榜；每周出一张《爆款候选表》：剧名/集数/完播钩子/冲突结构/可转绘性评分
2. **可转绘性三问**：① 结构强不强（钩子+反转+情绪点是否可拆）② 场景资产重不重（全剧 3 个场景 > 30 个场景）③ 合规不合规（涉案/未成年/医疗承诺类不碰）
3. **只选 Top1**：一周只开一部，开新必关旧

## 三、复刻的边界（红线，先于一切步骤）

| 可复刻（结构） | 不可复刻（表面） |
|---|---|
| 钩子位置、冲突节奏、反转时点、情绪曲线、集数结构 | 原片画面、台词原文、角色姓名、演员形象、品牌、配乐 |
| "婆媳冲突→当众打脸→和解"这类叙事骨架 | 具体剧情文本照搬 |

- 台词全部重写（保留冲突强度，换表达）；角色全部新建资产卡（不模仿真实公众人物，mx 家族同款规矩）
- 原片只作**证据源**（拆结构），不作素材源——任何原片帧不进入成片
- 方法论依据：`realistic-commerce-video-replication/references/replication-loop.md`（分离可迁移结构 vs 不可迁移表面）

---

## 四、工作流框架（七层 · 七个门）★ 核心

> 全链骨架。**每层有明确输入/输出/验收门，门不过不进下一层**。层与层之间靠画布的节点边串起来，不是靠文件夹。

```
L0 选品  →《爆款候选表》
  ↓ 门1：可转绘性三问全过（结构强 / 场景轻 / 合规）
L1 结构  → 证据时间轴 +《结构卡》+ 重写台词          【0 成本，纯脑力】
  ↓ 门2：证据时间轴带时码，不是自由文本
L2 资产  → 角色卡 / 场景卡 / 道具卡（身份唯一锚点）   【0 成本】
  ↓ 门3：角色卡能锁住一致性（两张图实测同一个人）
L3 作图  → 首帧 + 分镜图   【OpenLux 主力 / MJ 辅助】
  ↓ 门4：分镜图 storyboard 评分 ≥4/5 且跨图人物一致
L4 编排  →【hb.cauai.fun 画布】节点谱系 + 版本 + 单节点重跑
  ↓ 门5：reload 后节点/边/资产 ID 全部持久化
L5 视频  → 分镜视频   【OpenChatCut submit_video 主 / video-gateway 冗余】
  ↓ 门6：样片 3 秒内有钩子 + 有增量 + 三零自查过
L6 合成  → 粗剪+配音+字幕+BGM+导出  【OpenChatCut 外部 MCP 全链】
  ↓ 门7：verify_export 过 + 导出文件 sha256 登记
L7 交付  → 发布包 + 19 号分发 + 48h 数据回填
```

### 每层干什么

| 层 | 输入 | 输出 | 谁干 | 成本 |
|---|---|---|---|---|
| L0 选品 | 公开榜单/热榜 | 《爆款候选表》 | 助手 | 0 |
| L1 结构 | 候选 Top1 | 证据时间轴 + 结构卡 + 台词 | 助手+老大拍板 | 0 |
| L2 资产 | 结构卡 | 角色卡/场景卡（≤4角色 ≤3场景） | 助手 | 0 |
| L3 作图 | 资产卡 + 分镜表 | 首帧图 + 分镜图 | **OpenLux / MJ** | 生图次数 |
| L4 编排 | L2卡 + L3图 | 画布节点谱系（可追溯、可重跑） | 助手 + hb 画布 | 0 |
| L5 视频 | 分镜图 + 提示词 | 分镜视频片段 | **AgnesFlash（免费）** + **MiniMax H3（RunningHub，~0.5 元/条）**（当前主用）/ OpenChatCut（离线待恢复） | Agnes 免费 / H3 ~0.5 元·5s |
| L6 合成 | 视频片段 + 台词 | 成片（粗剪+配音+字幕+BGM+导出） | **OpenChatCut 外部 MCP** | 0（除 TTS/BGM 生成） |
| L7 交付 | 成片 | 发布包 + 数据 | 老大发布（R2） | 0 |

> **L6 为什么从 ffmpeg 换成 OpenChatCut**：老大的原话"剪辑用 OpenChatCut 就行"。它不只是剪辑器——`submit_video` / `submit_voice` / `submit_music` / `edit_captions` / `submit_export` 一套 MCP 全有，等于把 L5 后半段和整个 L6 都装进了一个可编程服务里，省掉自建网关和手工 ffmpeg。ffmpeg 轻量链（`lightweight-kenburns-video`）**保留作降级**，只在 OpenChatCut 不可用时才走。

---

## 五、渠道层 A · 作图（OpenLux 主力 + MJ 辅助）

### OpenLux（主力，一致性优先）

- **是什么**：`gpt-image-2-c`，本机**最高优先生图渠道**，skill = `openlux-imagegen`，配置已在 `scripts/config.json`，开箱即用
- **干这些活**：角色首帧、分镜图、图生图改图（传参考图锁定同一个人）、一致性复刻
- **关键参数**：尺寸档 `1024x1536`（竖 9:16）/ `2304x4096`（真 4K 竖，实际返回 2160x3840）；`quality=high`
- **三个必守的坑**：
  1. **`n` 参数会静默少给**（传 3 只回 2，还返回 200）→ 要几张就分几次调，每次 `n=1`
  2. **`/v1/images/edits` 不能用**（multipart 解析失败）→ 图生图走 `/v1/images/generations` 的 `image` 参数
  3. **单张 40–75 秒** → 超时给到 300s 以上，别按默认值跑

### MJ（辅助，风格优先）

- **是什么**：`mxai-rpa-mcp`，MCP 工具驱动 MXAI（MJ 中文镜像），skill 自带 node_modules
- **干这些活**：氛围板、封面、风格探索、OpenLux 做不出的质感
- **规矩（付费动作）**：
  - `mxai_generate` **消耗积分 = 付费动作，必须老大当次明确授权**
  - 首次需老大在弹出浏览器里手动登录 mxai.cn（登录态存本机 profile，之后免登）
  - 遇真人校验/验证码 → **停手叫老大**，不绕过
  - 只下载**整张 4 宫格原图**（`via=button`，约 1856×2464），不要缩略图兜底

### 双通道怎么选

| 场景 | 走谁 |
|---|---|
| 角色首帧 / 分镜 / 一致性复刻 / 改图 | **OpenLux** |
| 氛围板 / 封面 / 风格探索 | **MJ** |
| 拿不准 | OpenLux（成本更低、可脚本批量） |

**降级规则**：OpenLux 失败或一致性锁不住 → 换 MJ 出风格锚图 → 再把 MJ 图当参考图喂回 OpenLux 做图生图锁一致性。不许反过来用 OpenLux 图去 MJ 硬套。

---

## 六、渠道层 B · 画布（hb.cauai.fun）

### 当前已知状态（2026-09-05 已登录探测，门禁已解决）

| 项 | 状态 |
|---|---|
| `https://hb.cauai.fun/` | 302 → `/login.html`（未登录时） |
| 门禁 | `POST /agnes/auth` 密码 JSON → `Set-Cookie: canvas_auth=...`（HttpOnly，30 天）；探测接口 `GET /agnes/v1/models` |
| **密码** | 在 1757 服务器 `canvas-agnes-proxy` 容器环境变量 `SITE_PASSWORD` 里（`docker inspect canvas-agnes-proxy` 可查，明文不写入文档） |
| **部署架构（2026-09-05 实测）** | `haika-kidswear-1757`（38.76.193.254）：`cloudflared-canvas.service`（CF Tunnel，token 模式）→ `canvas-web`（nginx 容器，127.0.0.1:18085，静态画布 `/opt/infinite-canvas`）→ `/agnes/*` → `canvas-agnes-proxy`（Node 容器 :8787，密码验证 + Agnes API 代理） |
| **重大发现：画布内置 Agnes 代理** | `/agnes/v1/models` 返回 `agnes-video-2.5-flash`（720P，flash 免费档）；容器 env 里的 `AGNES_API_KEY` 与本地 Agnes key 同一把 → **L5 生视频可走 hb 代理通道（带 cookie），也可直连 apihub（用 key），两入口同源** |
| 画布默认参数 | 容器 env：`DEFAULT_AR=9:16`、`DEFAULT_SECONDS=12`、`AGENT_UPLOAD=auto` |
| 与念念画布关系 | 老大判定 **hb 更优**；念念画布（`ai.cauai.fun/studio/`）不再作为转绘编排层 |

> 排查门禁的坑（留档）：hb 走 CF 橙云，源站 IP 被隐藏；fleet.md 原本没登记 hb；1757 的 Web 栈是 **Caddy/Docker 不是 nginx**（宿主机没有 /etc/nginx，80/443 是 docker-proxy）——按"nginx 配置"找会扑空，要按 `docker ps` + `docker inspect <容器> Env` 找。

> 念念画布的已知问题（留档，解释为什么换）：text 节点依赖 `api.asxs.top`（curl 不通）、video 节点依赖 `127.0.0.1:18091`（不通）→ 只能当编排层，当不了执行层。

### 画布内部能力探测结果（2026-09-05 晚 · 助手已登录完成探测 ✅）

> 老大 2026-09-05 授权："你自登录就行，SOP 不需要我去操作" → 助手用服务器 env 里找回的密码自行登录并完成全量探测。

**① 画布本体 = 纯前端 SPA（产品名「无限画布」infinite-canvas）**

| 项 | 结论 |
|---|---|
| 前端 | Vue/Svelte SPA，主包 `/assets/index-*.js`（3.7MB），主题/配置存 localStorage |
| **画布数据存哪** | **全在浏览器 localStorage，无服务端画布 API**：`infinite-canvas:canvas_store`（画布）、`:asset_store`（资产）、`:ai_config_store`（渠道配置）、`:plugin_store`、`:prompt_source_store_v2`、`:theme_store` |
| 对 L4 的影响 | **画布不能靠 API 编排**。要程序化操作只能：A) Playwright/CDP 连浏览器改 localStorage + 刷 UI；B) 导出/导入 JSON。`__rfStore` 不是权威源 |
| 持久化 | 无保存请求（本地存储），换浏览器/清缓存即丢 → **重要画布必须导出 JSON 留档** |

**② 生成渠道（画布 `ai_config_store` 默认配置）**

| 渠道 | baseUrl | 模型 | 说明 |
|---|---|---|---|
| `default` | `https://api.openai.com` | `gpt-image-2`(图) / `grok-imagine-video`(视频) / `gpt-5.5`(文本) / `gpt-4o-mini-tts`(音频) | apiKey 为空，**需老大在画布配置里填 key** |
| 内置 Agnes 渠道 | `/agnes`（代理） | `agnes-video-2.5-flash`（720P，flash 免费） | 免费用，**转绘 L5 主通道** |

**③ `/agnes` 视频代理 API 合同（2026-09-05 实测确认）**

| 项 | 值 |
|---|---|
| 基址 | `https://hb.cauai.fun/agnes`（nginx 反代到 `canvas-agnes-proxy:8787`，自动补 `Bearer <PROXY_ACCESS_TOKEN>`） |
| 鉴权 | Cookie `canvas_auth=<AUTH_COOKIE>`（30 天）+ **浏览器 UA**（非浏览器 UA 会被 CF 拦 403/1010） |
| 端点 | `GET /health`、`GET /v1/models`、`POST /v1/videos`、`GET /v1/videos/{id}`、`GET /agnesapi` |
| 提交方式 | JSON 或 multipart/form-data 双通道 |
| 字段 | `model` / `prompt` / `mode` / `seconds`(4-12) / `aspect_ratio`(JSON) 或 `size`(form) |
| **mode 三值** | **`text`**（纯文生视频）/ **`keyframe`**（首帧+尾帧，`first_frame`/`last_frame`）/ **`reference`**（全能参考图 `images[]`，最多 5 张）。不传则自动推断 |
| 图片入参 | **只吃公网 URL**（`http(s)://` 直接用）；传本地路径会被当容器内路径 `readFileSync`；**传 base64/data URL 会 ENAMETOOLONG 炸** |
| 轮询 | `GET /v1/videos/{id}`；代理内置 20s 缓存节流，Agnes 免费额度约 **1 次/分钟** → 外部轮询间隔 ≥45s |

> **keyframe 首尾帧模式是转绘的最优解**：分镜图当首帧 → 人物一致性由首帧锁死，比纯 text 生成可控得多，且走 Agnes 免费档。

**④ 排查 / 踩坑（写进 SOP 免得重踩）**

1. **代理内置图床不可用**：`AGENT_UPLOAD=auto` 会把本地图传到 uguu.se / tmpfiles.org / catbox.moe，但 **Agnes 下不动那些链接**（报 `media URL could not be downloaded`）。→ **图床统一走 RunningHub**（`POST /openapi/v2/media/upload/binary`，返回腾讯云 COS 直链，24h 有效），拿到 URL 再喂代理。
2. **Cloudflare 1010**：Python urllib 默认 UA 会被 CF 拦（`403 error code: 1010`）。所有请求必须带浏览器 UA + Origin/Referer。
3. **路由是 `/v1/videos`（复数）**，不是 `/v1/video/generations`——按 OpenAI 惯例猜会全部 404。
4. **门禁是 cookie 校验不是 Basic Auth**（Basic Auth 强制带用户名，做不到"只输密码"）；`/assets/`、`/config.js` 无 cookie 直接 403（不是 302），`proxy_read_timeout 600s`、`client_max_body_size 64m`。

### L4 操作法（按已探明架构定稿）

- **画布编排优先走 Canvas Agent**：画布原生支持 Agent 协议；Playwright/CDP 只用于接入、刷新与故障兜底，不再把浏览器直写当主链路
- **生成走 `/agnes` 代理 API**（不点 UI）：keyframe 模式 + RunningHub 图床，见上表
- **每次改完画布导出 JSON 留档**（数据在 IndexedDB `infinite-canvas` v5 的 `app_state`，不是 localStorage；清缓存会丢）
- **付费生成只停手**：画布上任何"生成"按钮 = 花钱，**不点，等老大**

### L4 Canvas Agent 通道（2026-09-05 实测全通，程序化编排正解）

画布原生支持本地 Agent 接入（协议 v6），**不需要自己造 Playwright 编排**：

- **真实包名 `@basketikun/canvas-agent`**（v0.6.0，npm 可查）。⚠️ 不是 `@bucketit/kanvas-agent`（不存在，npm 404——此前登记错误）。
- **npx 直接跑会因缓存损坏报 `Cannot find module './once.js'`** → 改本地安装：`E:\WORKBUDDY\Claw\engine\canvas-agent\`，启动 `"C:\Program Files\nodejs\node.exe" node_modules/@basketikun/canvas-agent/dist/index.js`。
- 启动输出 `Local URL: http://127.0.0.1:17371` + `Connect token`（**每次启动会变**），并内置 Codex app-server（bundled 0.146.0）。
- **画布侧连接**：URL hash 带 `#agentUrl=http://127.0.0.1:17371&agentToken=<token>` 打开即可自动握手；token 落 `localStorage["canvas-agent-token"]`，之后重开画布自动重连。已验证顶栏出现绿点「Codex 已连接」。
- **协议**：下行 SSE `GET /events?token=&clientId=`（event `hello`，含 conversation 状态与 MCP 列表）；页面连接后会自动通过 `POST /canvas/state?token=&clientId=` 上报完整 snapshot → `{"ok":true}`；**外部脚本不可再用空的 `{"hasCanvas":true}` 覆盖快照**，否则 Agent 会误报 0 节点；工具端点 `/agent/codex/*`（approval/interrupt/history-ack/skills）与 `/agent/local-file/reveal`、`/agent/message-assets/`。
- **自带 MCP 已 ready 的有 8 个**：figma、figwright、**infinite-canvas**、openaiDeveloperDocs、chatcut、node_repl、figma_desktop、**openchatcut**——即画布 Agent 内可直接调念念智剪剪辑。
- **模型通道坑（2026-09-05 晚实测）**：canvas-agent bundled Codex 0.146.0 走本项目网关时流式断连；改用**本机 Codex 0.145.0**（环境变量 `CANVAS_CODEX_BIN="C:\Users\lsb\AppData\Roaming\npm\node_modules\@openai\codex\bin\codex.js"`，已在 dist `agent/codex-client.js`、`agents.js` 打补丁，原文件备份 `.bak`）后 turn 闭环：`[6] turn 响应 ok` + `[turn.completed] status=completed`。
- **读画布验证（2026-09-06 凌晨实锤）**：`GET /health?token=` 看 `hasCanvas`；直接 `POST /api/tools {"name":"canvas_get_state"}` 返回 7 节点（5 图 + 2 视频）与画布一致——这就是 Codex agent 实际调用 infinite-canvas 工具的同一条路径，无需再烧一轮对话验证。
- 脚本：`E:\WORKBUDDY\2026-09-01-17-32-55\canvas_agent_run.py`（一键：连 agent → 刷画布 → 等就绪 → 下发 → 回收回复，**不再覆盖快照**）；另有 `canvas_agent_attach.py`、`canvas_agent_connect.py`。
- ⚠️ `launch_persistent_context` 的 Playwright 脚本退出会带走浏览器 → Chrome 必须用 `subprocess.Popen` 独立启动（profile `E:\WORKBUDDY\Claw\engine\.chrome-canvas` + `--remote-debugging-port=9222`）。

### L4.5 一键生产链（canvas_stack_up + run_production，2026-09-06 实测）

把"拉栈→下发→回收"做成两条命令，整条链可无人值守复跑：

- **`E:\WORKBUDDY\2026-09-01-17-32-55\canvas_stack_up.py`**：幂等拉起生产栈。
  - 若 `127.0.0.1:17371` 未起 → 后台起 agent（带 `CANVAS_CODEX_BIN` 补丁切本机 Codex 0.145.0），从 `agent*.log` 读 `Connect token`。
  - 若 `127.0.0.1:9222` 未起 → 用 profile `E:\WORKBUDDY\Claw\engine\.chrome-canvas`（含 hb.cauai.fun 登录 cookie）起 headless Chrome，`--no-proxy-server --proxy-bypass-list=*`（**必须免代理，否则 127.0.0.1 被本机代理劫持连不上**）。
  - CDP 连上后新开画布页并注入 `#agentUrl=http://127.0.0.1:17371&agentToken=<token>`，等 `window.__infiniteCanvasAgentClientIdPromise` 注册。
  - 成功打印 `{"token":...,"clientId":...,"ready":true}`。
- **`E:\WORKBUDDY\2026-09-01-17-32-55\canvas_agent_run.py "<指令>" [监听秒数]`**：连 agent → 刷画布（**不覆盖快照**）→ 等会话 `ready/warning` → `POST /agent/codex/turn` 下发 → SSE 监听 + 读 `/agent/codex/threads/<tid>` 回收最终回复。
- **`run_production.bat`**：先 `canvas_stack_up.py` 再 `canvas_agent_run.py "<生产指令>"`，双击即跑。

**实测结论（2026-09-06 上午）**：
- 栈可一键拉起（agent 17371 + CDP 9222 + 画布页 clientId 全部在线），MCP 7/8 就绪（含 openchatcut）。
- turn 闭环成功：极简指令回「收到」；读画布指令回 9 节点结构（5 图 + 2 视频 + 1 文本 + 2 连线）。
- **免费通道现状（关键阻塞）**：agent 工具集里 `openchatcut` 无可免确认免费通道，`submit_video` 会消耗 credits。按 L4「付费生成只停手」规则，agent 正确拒绝花钱、未改画布、未生成视频。
- **[2026-09-06 下午补充] 用户已授权付费（消耗 credits 没关系）→ 确认门解除，但 `submit_video` 仍有 `connected` 硬前提**：直调 `openchatcut_mcp.py` 返回 `No OpenChatCut editor is connected. Open the target project in OpenChatCut first.`。`connected=true` 必须由【已登录 edit.cauai.fun 的浏览器】打开目标项目编辑器页并保持；本机 headless Chrome（`.chrome-canvas` profile）只有 hb 的 `canvas_auth`，**无 edit.cauai.fun 登录态** → 自动化无法 connected。精确编辑器 URL（hash 路由，别用 `/editor/` 无 #）：`https://edit.cauai.fun/#/editor/5c572afc-4cff-4432-a019-04c72bcef344`。**直调路径可行**：`auto_produce.py` 在 connected=true 时直调 submit_video 即可生成（MCP 认证独立于浏览器 cookie，status 能直连返回）。详见下「镜头3 打脸自动生产」。
- **镜头3（打脸）定位**：`image-1788617130249-b5v6i`（分镜-打脸.jpg），目前只是图片节点，待生成视频；先例 `护短` 已跑通 image→video→成品，证明链路可行。
- **外部容量坑仍在**：deepseek-v4-flash 路由偶发 503「Chat admission capacity」/ 长 turn 卡 `running` 不前进，非机器问题，需重试或等容量恢复。

**确认门（不可绕过）**：任何视频生成若需付费/扣额度，必须老大显式批准；自动化也只允许免费通道，付费即停手报告。

### 画布里要建什么（转绘专用节点结构）

```
[角色卡节点] ──derived_from──> [场景卡节点] ──derived_from──> [镜头节点]
                                                                  │
                                          variant_of ──> [候选镜头 v2/v3]
```

- 每条边必须带 `derived_from` / `variant_of` 语义，不要只连线不标类型
- 节点数据里存**资产 ID 和任务 ID**，不存图片字节、不存带签名的临时 URL
- 候选镜头用 `variant_of` 挂在主镜头下，选中的标 `approved_to` 进成片
- **价值锚点**：改角色卡 → `derived_from` 边一眼看出哪些镜头要重做。这是画布在这条链上唯一不可替代的作用

### 门 5 验收

- reload 页面后：节点位置、边、资产 ID、任务 ID **全部还在**
- 业务 store 里 `dirty` 回到 `false`，或网络日志看到保存成功
- 点开节点能看到正确参数

---

## 七、渠道层 C · 视频（OpenChatCut 主 + video-gateway 冗余）

### C1 · OpenChatCut `submit_video`（主渠道，优先走这条）

**一条 MCP 调用就出分镜视频**，不用再点任何网站 UI：

| 能力 | 说明 |
|---|---|
| 模型 | Seedance 2.0、Kling、MiniMax Hailuo、BytePlus Seedance（`model` 参数指定） |
| 首尾帧 | `firstFrame` / `lastFrame` —— **转绘最需要的能力**，拿 L3 分镜图当首帧锁人物 |
| 参考图 | `refImages` / `refVideos` / `refAudios` / `refVideoMode` |
| 时长画幅 | `durationSeconds` / `ratio` / `resolution` |
| 其他 | `cameraFixed`、`generateAudio`、`watermark`、`seed`、`shotType`、`promptOptimizer` |
| 异步 | `submit_video` 返回 job → `track_progress(action=wait, jobIds=[...])` 等结果 |
| 重跑 | `rerun_generation(jobId)` 用原始参数重跑（**会再扣一次费，需老大同意**） |

**规矩**：
- `submit_video` = **付费动作**，逐条报预算（条数 × 单价），老大点头才发
- 出来的片段自动进项目媒体池，带 assetId，**溯源靠 assetId + jobId**（对应门 6 的溯源要求）
- 要拿到本地文件走 `submit_export` / `submit_render_job` + `track_export` + `verify_export`

### C2 · video-gateway（冗余通道）

> **什么时候才用它**：OpenChatCut 里没有想要的模型、额度用完、或某个站有独家低价。能用 C1 就别开这条。
> **为什么还留着**：老大手上有很多生视频网站，逐个手工点不可规模化。网关把这些网站**接成统一接口**，上层只认 `/jobs`，不关心背后是哪个站、要不要换号。

### 架构

```
上层（SOP / 助手脚本）
      ↓  只认统一接口
┌─────────────────────────────────┐
│  video-gateway  (FastAPI)       │
│  /channels  /jobs  /jobs/{id}   │
│  幂等 · 状态机 · 对账 · 熔断     │
└──────────────┬──────────────────┘
               ↓  每个站一个 adapter
   ┌───────┬───────┬───────┐
   │站点A  │站点B  │站点C  │   ← Playwright 驱动已登录浏览器
   └───────┴───────┴───────┘
```

- 代码位置：`E:\codex\niannianai\video-gateway\`
- 运行环境：托管 venv `C:\Users\lsb\.workbuddy\binaries\python\envs\default`（已装 fastapi/uvicorn，**Playwright 需另装**）
- 常驻启动：用 `run_in_background`，别用 `&`（沙箱会杀进程树，multica 同款坑）

### 统一接口契约

| 接口 | 作用 |
|---|---|
| `GET /health` | 服务存活 |
| `GET /channels` | 渠道清单：站名 / 能力（文生视频·图生视频·首尾帧） / 单价 / 可用状态 / 余额 |
| `POST /jobs` | 提交任务 `{channel, capability, prompt, refs[], params, request_id}` |
| `GET /jobs/{id}` | 查状态 `{status, progress, result_path, error}` |
| `GET /jobs?status=` | 任务列表（对账用） |
| `GET /stock` | 各站额度/余额看板 |

状态机：`queued → running → succeeded / failed / unknown`

### 每个 adapter 必须实现四个方法（接入新站只有这一个规矩）

| 方法 | 干什么 |
|---|---|
| `probe()` | 登录态/余额是否可用（不改任何数据） |
| `submit(payload)` | 提交生成，返回站内 job_id |
| `poll(job_id)` | 轮询状态 |
| `fetch(job_id)` | 下载产出到本地，返回路径 + sha256 |

加新站 = 复制 `adapters/_template.py` 改新文件 + 在 `channels.json` 登记。**不动主服务**。

### 六条铁律

1. **CDP 连已登录浏览器**，`headless:false`；**不存账号密码、不碰登录**（R2 红线）
2. **提交生成 = 付费动作**：走确认门，`auto_approve_under` 预算内自动放行，超限停手等老大
3. **幂等**：`request_id` 唯一键，重复提交返回首次结果不重复扣费（照抄 DeepTutor 卡密模式）
4. **超时 = `unknown`，绝不自动重试**——重试可能二次扣费；标记待人工对账
5. **产出溯源**：落盘必须记录 来源站 / 任务号 / 时间戳 / 本地路径 / sha256，缺一项视为来源不明，**禁止进成片**
6. **一个站一个浏览器上下文**，多站并行不串号

### 老大要提供的：网站清单

按这个格式给我，有几个给几个（**先给 1 个跑通再扩**）：

| 站名 | 网址 | 有没有 API | 单价 | 能力（图生视频/首尾帧/时长档） | 账号在手？ |
|---|---|---|---|---|---|
| ？ | ？ | ？ | ？ | ？ | ？ |

---

### C3 · AgnesFlash（免费视频模型，L5 当前主用之一）

> **价值**：完全免费、可无限量铺量，适合"什么火做什么"的批量转绘试探；成本为零，只受免费档速率限制（见下）。

- **是什么**：`agnes-video-2.5-flash`（Agnes AI / Pavo 平台），OpenAI 兼容接口 `https://apihub.agnes-ai.com/v1`
- **鉴权**：`Authorization: Bearer <AGNES_API_KEY>`（Key 由老大提供，存环境变量，**不写进 SOP/代码/日志**）
- **接口**：`POST /v1/video/generations`（⚠️ path 只到 `/v1`，再拼 `video/generations`，不要写成 `/v1/v1/...`）
- **请求字段（2026-09-05 实测）**：

  | 字段 | 必填 | 说明 |
  |---|---|---|
  | `model` | 是 | `agnes-video-2.5-flash`（还有付费档 `agnes-video-2.5`） |
  | `mode` | 是 | **`text`**（2026-09-05 实测确认，`text2video`/`t2v`/`i2v`/`text-to-video`/`image-to-video` 全部 `invalid mode`） |
  | `prompt` | 是 | 英文/中文 motion 描述 |
  | `aspect_ratio` | 否 | 如 `"9:16"` |
  | `seconds` | 否 | **必须是字符串** `"5"`，传数字会 400 |
  | `duration` | ❌ | 不支持，传了直接 400 |

- **响应**：同步返回 `data[0].url` 或异步返回 `id`（轮询 `GET /v1/video/generations/{id}` 等）；本机脚本 `agnes_gen.py` / `agnes_patient.py` 已处理两种形态
- **成本**：**免费**（Flash 档不耗积分）
- **状态（2026-09-05）**：接口已连通、schema 已探明；样片 `agnes-护短.mp4` 后台退避重试生成中（免费档 429 限速，需 60–90s 间隔）

**三条必守的坑**：
1. **免费档速率限制（429）**：免费用户有请求频率上限，连发必 429 → 生产必须错峰 / 单并发限速（每条间隔 ≥60s），别批量猛发
2. **`seconds` 必须是字符串**：传数字 → `json: cannot unmarshal number into ... seconds of type string`
3. **`mode` 枚举 = `text`（已实测确认）**：限速检查与 mode 校验存在竞态——限速时返回 429（不校验 mode），不限速时才返回 `invalid mode`，所以盲猜会被 429 掩盖。已确认无效：`text2video` / `t2v` / `i2v` / `text-to-video` / `image-to-video`；**有效：`text`**（2026-09-05 18:57 提交成功返回 task id）。**教训：探这类接口要用"后台脚本 + 落盘日志 + 无缓冲输出（python -u）"，前台盲试既慢又丢过程证据**

### C4 · MiniMax H3（RunningHub 工作流，L5 当前主用之一）

> **价值**：一图参考生视频 = 拿 L3 分镜图当参考图锁人物，是转绘"首帧→视频"最贴合的链路；成本极低（约 0.5 元/条 5 秒），用户已授权跑通。

- **是什么**：RunningHub 已发布工作流 `2085388519102570497`（`MiniMax H3 FL2VA 开源版一图纯图片参考工作流`），skill = `runninghub-workflow-api`
- **接口**：`POST /openapi/v2/run/workflow/2085388519102570497`，`Authorization: Bearer <RUNNINGHUB_API_KEY>`
- **节点契约（nodeInfoList）**：

  | nodeId | fieldName | 类型 | 说明 |
  |---|---|---|---|
  | `4` | `image` | IMAGE | 上传分镜图后拿到的 `download_url` |
  | `6` | `aspect_ratio` | LIST | `"9:16"` |
  | `6` | `duration_seconds` | FLOAT | `5` |
  | `6` | `width` | INT | `576` |
  | `6` | `height` | INT | `1024` |
  | `7` | `prompt` | STRING | 镜头运动/motion 描述（中文） |

- **流程**：本地分镜图 → `POST /openapi/v2/media/upload/binary` 拿 `download_url` → 组装 `nodeInfoList` → 提交拿 `taskId` → `POST /openapi/v2/query` 轮询到 `SUCCESS` → 下载 `results[].url`
- **实测（2026-09-05 跑通）**：taskId `2096185373532319746` → 输出 `h3-护短.mp4`（576×1024，5.17s，h264+aac，1.13MB），ffprobe 验证有效
- **⚠️ 一图参考的角色边界（抽帧实测发现）**：一图版把**主角锁得很好**（糯糯双丫髻/红布条/补丁短褐/赤足全程一致），但**画面里的次要角色会被丢出画外**——护短分镜里的两位师兄没出现在成片帧里。**多角色镜头必须换 H3 四图参考工作流 `2084692763471335426`**（每角色一张参考图），一图版只用于单人镜头
- **结算（⚠️ 纠正注册表）**：查询回读 `usage.consumeMoney=0.5`、`consumeCoins=null` → **实际约 0.5 元/条 5 秒，不是注册表原写的"纯 RH 币 130"**。RunningHub 注册表 `published-workflow-registry.json` 该条 `billing_contract` 已据本次实测更正为 `money` 模式。仍属极低成本，符合"成本特别低"
- **成本**：约 0.5 元/条（5 秒）；用户已授权
- **铁律（沿用 runninghub-workflow-api）**：提交不自动重试（防重复扣费）；`SUCCESS` 后才下载；结算必须回读 `consumeMoney/consumeCoins`

---

## 八、渠道层 D · 剪辑合成（OpenChatCut 外部 MCP）★ 老大 2026-09-05 拍板

> 老大原话：**"剪辑用 OpenChatCut 就行"**。产品名对外叫**念念智剪**，线上入口 `https://edit.cauai.fun`。
> 2026-09-05 实测：MCP 端点 `https://edit.cauai.fun/api/external-mcp/mcp` **通**，`initialize` 握手返回 `serverInfo=openchatcut v1.0.0`，`tools/list` 返回 **119 个工具**。

### D1 · 调用方式（脚本直调，不点 UI）

**客户端**：`E:\WORKBUDDY\Claw\engine\openchatcut_mcp.py`（已封装会话/鉴权头/SSE 解析/付费拦截）

```bash
PY="C:/Users/lsb/.workbuddy/binaries/python/envs/default/Scripts/python.exe"
cd E:/WORKBUDDY/Claw/engine
$PY openchatcut_mcp.py status                       # 只读：编辑器是否在线
$PY openchatcut_mcp.py tools 关键词                  # 搜工具
$PY openchatcut_mcp.py call list_projects '{}'       # 只读调用
$PY openchatcut_mcp.py call submit_video '{...}' --paid-ok   # 付费调用（需已过确认门）
```

**脚本自带付费拦截**：`submit_*` / `edit_*` / `delete_*` 等写操作默认拒绝，必须显式加 `--paid-ok`，防止手滑烧钱。

### D2 · MCP 会话契约（顺序不能乱，来自服务端 instructions）

```
1. POST initialize                    → 拿 Mcp-Session-Id（后续每请求都带这个头）
2. notifications/initialized          （通知，无 id）
3. target_project{projectId}          → 会话内绑定项目/编辑器/基线版本【不可更改】
4. begin_edit_session{approvalMode}   → 拿 editSessionId
       approvalMode=manual（默认）：草稿等老大理人批准
       approvalMode=auto           ：review 时自动应用整份草稿
5. 每个 draft-safe 工具都带 editSessionId 施工
6. review_edit_session{editSessionId, summary}
7. 轮询 get_edit_session → **status=applied 才算成功**，之前不许宣告成功
```

- session 变 `stale` / `cancelled` / `failed` → **开新会话**，不要复用
- `load_skill` 是只读的，`target_project` 之后可随时调（拿内置工作流指引）

### D3 · 粗剪成片五步链（转绘成片走这条）

| 步 | 工具 | 干什么 |
|---|---|---|
| 1 | `assemble_rough_cut{beats, ratio, transition}` | 按 L1 结构卡把选中的分镜片段拼成粗剪时间线（`ratio` 用 9:16） |
| 2 | `render_rough_cut_voiceover{provider, voiceId}` | 按 L1 重写台词渲染配音（TTS = 付费，先报预算） |
| 3 | `prepare_rough_cut_captions{template, pacing}` | Qwen3-ForcedAligner 强制对齐 → 生成字幕轨（**不可用普通 ASR 平均分配替代**） |
| 4 | `place_rough_cut_bgm{assetId, volume}` | 铺 BGM（`submit_music` 生成则另计付费） |
| 5 | `check_rough_cut_ready` | 结构预检：时长/缺源/配音对字幕 全过才导出 |

**导出**：`submit_export`（同步，短片）或 `submit_render_job`（异步）→ `track_export(action=wait)` → `verify_export`（导出质检）→ `read_export_history` 取文件。

### D4 · 素材怎么进项目

| 场景 | 工具 |
|---|---|
| 本地分镜图/视频推进项目 | `request_asset_upload_url` → 上传字节 → `finalize_uploaded_asset`；或 `import_media` 会话流程 |
| 公网 URL 素材 | `download_media{url}`（推荐，真正下载）/ `push_asset{filePath=URL}`（只登记） |
| 素材整理 | `manage_media_pool`（建目录/移动/改名） |

### D5 · 五条铁律

1. **付费动作逐条报预算**：`submit_video` / `submit_voice` / `submit_music` / `submit_sound` / `submit_image` / `submit_motion_graphic` 全是花钱的，老大当次批准才发
2. **编辑器必须在线**：`openchatcut_status` 里 `connected=false` 时编辑类工具不可用 → **先让老大在浏览器打开 `edit.cauai.fun` 的那个项目**，再开工（2026-09-05 实测就是 false）
3. **applied 才算成功**：`review_edit_session` 后不查 `get_edit_session` 就报"做好了" = 假交付
4. **manual 模式要人批**：默认 manual 会卡在等老大点批准；要无人值守才用 auto，且 auto 会一次应用整份草稿，出问题范围更大
5. **溯源不能断**：导入的每个素材记 assetId、每次生成记 jobId，导出文件记 sha256，缺一项不进发布包（与 L5 六条铁律同源）

### D6 · 降级链

```
OpenChatCut 不可用（编辑器离线 / 服务挂 / 额度空）
   ↓
ffmpeg + edge-tts 轻量链（skill: lightweight-kenburns-video，已验证可出片）
   ↓
仍不行 → 停下报老大，不硬凑
```

---

## 九、技术挂接

| 环节 | 用什么 |
|---|---|
| 多集并行/智能体调度 | **Multica**（组合1，model=`1`；拆片/出图/生视频分智能体跑，守护进程用 multica-daemon-start.bat 起） |
| L0 选品 | `douyin-daily-hot`（**需 REDFOX_API_KEY，未配**）+ `kuaishou-video-scout`；未配时降级公开榜单检索 |
| L1 结构 | `mx-shortdrama-01-frame-extract` 抽帧、`02-source-timeline` 证据时间轴、`screenwriter` 重写 |
| L2 资产 | `mx-shortdrama-04-character-assets` 规格（角色卡=身份唯一依据） |
| L3 作图 | **OpenLux**（`openlux-imagegen`，主力）+ **MJ**（`mxai-rpa-mcp`，辅助/风格） |
| L4 编排 | **hb.cauai.fun 画布**（门禁登录在老大侧；助手 CDP 连接 + 内部上传 + 业务 store 直写） |
| L5 视频 | **OpenChatCut `submit_video`**（主，首尾帧锁人物）/ video-gateway（冗余） |
| L6 合成 | **OpenChatCut 外部 MCP**（粗剪→配音→字幕→BGM→导出，客户端 `Claw\engine\openchatcut_mcp.py`）；降级 = `lightweight-kenburns-video`（ffmpeg + edge-tts） |
| 剪辑产品 | 念念智剪 `https://edit.cauai.fun`（品牌/部署/契约见 skill `niannian-zhijian`） |
| 浏览器自动化底座 | `agent-browser`（浏览器操作统一入口，plugin 层）+ `ai-rpa-automation`（Playwright 任务编排，确认门纪律，合 R2 红线） |
| 提示词资产 | SOP-11 提示词库（跑通的转绘提示词全部回库） |
| 分发 | 19 号；转绘号独立于五号矩阵，新号先过养号规矩 |
| 出海二线 | 同一 L1 证据，换目标区域走 mx 全链（墨西哥 es-MX 等，逐任务由老大指定区域和语言） |

## 十、坑

| 坑 | 规矩 |
|---|---|
| 复刻滑成抄袭（台词/画面照搬） | 第三节红线表逐条勾；成片前自查"原片帧/原文台词/真人名"三零 |
| 生视频按秒烧钱失控 | 一部剧先做**第 1 集样片**验证链路，过了再批量；每步报预算，超实验卡上限即停 |
| L1 证据不齐就开做 | 证据时间轴 blocked = 全链停，只重跑对应段，不拿自由文本凑 |
| 角色跨集脸崩 | 角色卡是唯一身份依据；跨集建剧级身份库，换装只加状态卡 |
| 竖屏原片裁成横板 | 画幅跟原片/目标平台，9:16 原片全程 9:16 |
| 转绘号与五号矩阵互染 | 转绘号独立养号、独立发布包，不互@ |
| **画布没探明就写死流程** | hb 画布有 nginx 门禁，未登录看不到能力；**先探测再定稿**，不猜 |
| **React Flow store 当权威** | `__rfStore` 改完会回滚，必须找业务 store 直写 |
| **MJ 未经授权就生成** | `mxai_generate` 消耗积分，必须老大当次授权；遇验证码停手 |
| **OpenLux 传 n>1** | 会静默少给（传 3 回 2 还 200）；要几张分几次调 |
| **网关超时自动重试** | 可能二次扣费；超时标 `unknown`，人工对账 |
| **多站共用一个浏览器上下文** | 串号串额度；一个站一个上下文 |
| 视频产出没溯源就进成片 | 缺来源站/任务号/sha256 视为来源不明，禁止使用 |
| 常驻服务用 `&` 起 | 沙箱杀进程树，服务秒死；用 `run_in_background` 或计划任务 |
| **编辑器离线还硬调编辑工具** | `openchatcut_status` 的 `connected=false` 时一切编辑调用白费；先让老大打开 `edit.cauai.fun` 项目页 |
| **review 完不查 status 就报成功** | 必须 `get_edit_session` 看到 `applied` 才算；manual 模式还要老大点批准 |
| **会话 stale 了还复用** | 报错就开新 MCP 会话，别拿旧 session id 重试 |
| **auto 模式一把梭** | auto 在 review 时应用整份草稿，错了范围大；大改默认 manual |
| **拿普通 ASR 当字幕时间轴** | 字幕必须走 Qwen3-ForcedAligner 强制对齐（`prepare_rough_cut_captions`），平均分配=口型对不上 |
| **本地素材直接塞本地路径** | `push_asset` 只吃公网 URL；本地文件走 `request_asset_upload_url` + `finalize_uploaded_asset` |
| **H3 一图参考硬上多角色镜头** | 一图版只锁主角，次要角色会被丢出画外（实测）；多角色换四图参考工作流 `2084692763471335426` |
| **edge-tts 的 mp3 直接量时长** | 自带首尾静音，`"还有我。"` 量出 2.0s（实际 0.9s），字幕会被排到片尾外；先 silenceremove 修剪再计时 |
| **探陌生 API 在前台盲试** | 限速 429 会掩盖字段校验错误，且前台试错既慢又丢证据；用后台脚本 + `python -u` + 落盘日志逐项扫 |

## 十一、验收

- 《爆款候选表》+《结构卡》+ 证据时间轴落盘 `E:\WORKBUDDY\Claw\outputs\video\<日期-剧名>\`
- L3 出图：同一角色跨场景一致性实测通过（≥2 张图肉眼同一人）
- L4 画布：门 5 三项全过（持久化 / dirty 回落 / 参数可见）
- L5 视频：每个镜头有溯源记录（OpenChatCut jobId / assetId，或网关 站+任务号+sha256）
- L5.5 剪辑：`openchatcut_status` 的 `connected=true` 才开工；`check_rough_cut_ready` 全过
- L6 导出：`verify_export` 通过 + 成片落盘 + sha256 登记 + `get_edit_session` 状态 `applied`
- 第 1 集样片：钩子@3s 内、有增量、三零自查过、台账登记
- 发布后 48h 报真实数据；完播 <10% → 回第三节重拆结构，不换皮硬发

## 附：当前项目实例

- `E:\WORKBUDDY\Claw\outputs\video\2026-09-04-糯糯下山-转绘\`（候选表 / 结构卡 v0.1 / 台词 / 资产卡 / 2 张首帧）
- 状态：**L3 全部分镜图已完成（5 张：2 首帧 + 3 分镜，糯糯跨场景一致性门3通过）；L5 已跑通 MiniMax H3，AgnesFlash 后台生成中**
- 产出（2026-09-05 实测）：
  - L3：`首帧-S1山门.png` / `首帧-S2药圃.png` / `分镜-S2药圃.png` / `分镜-护短.png` / `分镜-打脸.png`（OpenLux 出，sha256 见 `04-L3验收与L5就绪清单.md`）
  - L5：`h3-护短.mp4`（MiniMax H3，576×1024，5.17s，h264+aac，1.13MB，taskId `2096185373532319746`，结算 0.5 元）；`agnes-护短.mp4`（AgnesFlash，后台生成中）
- **keyframe 首尾帧实跑成功（2026-09-05 晚，L5 最优通道确认 ✅）**：`分镜-护短.png` 当首帧 → RunningHub 图床拿 URL → `POST hb/agnes/v1/videos`（mode=keyframe, 9:16, 5s）→ taskId `task_krLRT64U8dcZRhFq5Nn3PRbRAJL6ytx6` → 2 分钟 completed → `video_url` 直接可下载 → `shots/hb-keyframe-护短.mp4`（704×1088, 5.18s, h264+aac, 1.5MB）。**抽帧验收：三位角色（糯糯/钱多多/陆星河）全程在画面且一致，钱多多搭肩护短的叙事动作真实演出——H3 一图参考丢角色的问题在 keyframe 模式下不存在**。脚本 `hb_keyframe.py`。
- 阻塞（2026-09-05 晚更新）：
  1. ~~**hb 画布待登录探测**~~ → **已解决（2026-09-05 晚）**：门禁密码已从 1757 `canvas-agnes-proxy` 容器 env 找回并线上验证通过（`POST /agnes/auth` 200 + `canvas_auth` cookie 30 天）；画布内置 Agnes 代理已探明。剩余动作：**浏览器里登录一次**（密码问老大要或从服务器 env 查）→ 助手即可用 CDP/带 cookie API 进 L4 探测节点谱系
  2. **OpenChatCut 编辑器离线**：`connected=false` → L5/L6 当前改走 AgnesFlash + H3（已绕过，非硬阻塞）；恢复后 OpenChatCut 可作 L6 合成主链
  3. **AgnesFlash 免费档速率限制 429**：生产需错峰单并发限速；hb 代理通道同样受限（同 key 同源）
- ~~video-gateway 待网站清单~~ → **不再是阻塞**（OpenChatCut + Agnes + H3 已覆盖 L5）

---

## 十二、统一付费确认门 SOP（2026-09-07 补 · Mika 起草 / 助手落盘）

> 全链路付费动作的唯一执行标准。C1/C2/C3/C4/D1/D5 中涉及积分、余额、Token、API 计费的条款，凡与本节冲突以本节为准；未覆盖场景按「先停后问」处理，不得自行推断。

### 触发条件

满足任一情形，必须立即暂停自动化并进入确认门：

- 调用任何已知计费的工具与 API（含 `submit_video` / `submit_voice` / `submit_music` / `submit_image`、OpenLux n>1、Agnes / H3 生成、TTS 渲染）
- 单次请求预估消耗 ≥ 0.1 元或 ≥ 10 积分
- 同一任务 24h 内累计触发付费动作 ≥ 3 次
- 网关返回 unknown / 超时 / 重试态，且该请求历史上曾产生扣费
- 切换模型、分辨率、时长档位导致单价变化
- 首次使用新账号、新渠道、新代理通道
- 遇到真人校验、验证码、风控拦截

### 单次预算上限与分级

| 级别 | 单次上限 | 典型场景 | 审批 |
|---|---|---|---|
| L0 | 0 元 | 纯读取、探测、状态查询 | 无需确认 |
| L1 | ≤ 0.5 元 | 单张图、短语音 TTS、flash 档视频 | 老大当次文字确认 |
| L2 | 0.5–2 元 | 高清视频、多张批量、配音 + BGM | 文字确认 + 复述金额 |
| L3 | 2–10 元 | 整集样片、多角色联动 | 语音/视频确认 + 书面回执 |
| L4 | > 10 元 | 批量生产、新通道压测 | 书面确认 + 项目级预算备案 |

- 超出当前级别上限：自动降级至上一级可执行范围或熔断，**不得拆分绕过**
- 「实验卡」阶段默认锁定 L1；通过样片验收后方可申请提升至 L2/L3

### 确认渠道与话术模板

**唯一有效渠道**：当前对话窗口（或老大指定的实时会话）。邮件 / 工单 / 异步留言仅作事后备案，不作为事前授权。

助手发出：

> 【付费确认】任务：<任务名>
> 动作：<工具名 + 关键参数>
> 预估消耗：<金额/积分>（<级别>）
> 用途：<一句话说明产出物及必要性>
> 替代方案：<免费/低成本选项，无则写「无」>
> 请回复「同意 <金额>」或「拒绝」。

老大回复判定：
- 有效：「同意 <金额>」「同意」「OK <金额>」
- **无效**：「嗯」「好」「试试」「看着办」、纯表情、未含金额的模糊肯定 → 必须重发完整话术，不得视为已授权

### 确认后回传自动化

1. 把确认原文存档到任务记录 / 日志（含时间戳）
2. 调用时显式传 paid 标志，并记录 `paid_confirmed_by` + `confirmed_at` + `amount`
3. 同任务、同参数、同金额、2 小时内可复用该确认；超时或参数变更需重新走门
4. 确认凭证与调用日志必须一一对应，缺失即视为未授权

### 超时未确认

| 等待时长 | 处置 |
|---|---|
| ≤ 15 min | 保持暂停，每 5 min 重发一次（最多 3 次） |
| 15–60 min | 标记 blocked，注明「待付费确认」，不再重试 |
| > 60 min | 自动取消本次付费请求，释放队列；需老大主动发起新指令 |

- 禁止在超时期间执行任何「试探性」「预加载」「缓存预热」等变相付费操作

### 超预算熔断

- **单次超限**：立即中止，不重试、不降级、不拆分
- **24h 累计超限**：暂停该任务所有付费动作，仅允许 L0；恢复需老大重置日限额
- **异常扣费（unknown / 重复计费）**：立即冻结相关通道，保留原始响应体与时间戳，24h 内人工对账；对账未完成前该通道不可复用
- 熔断事件必须在 5 min 内记录：触发点、已消耗、剩余额度、熔断类型、恢复条件

### 附则

- 适用于所有自动化脚本、MCP 工具、浏览器 RPA、手动 UI 点击；无例外
- 每月 1 日导出全量付费确认日志存档

---

## 十三、L0 选品数据源落地（2026-09-07 补 · Mika 起草 / 助手落盘）

> ⚠️ 本节由 Mika 起草。**RedFox 的平台地址、接口路径、字段名属待核实项**，首次配置前必须先验证；未核实前不得写进自动化脚本。

### REDFOX_API_KEY 配置（核实后执行）

1. 注册 RedFox 开放平台开发者账号，创建「短剧/漫剧内容分析」类应用，提交审核
2. 审核通过后在密钥管理页生成 `REDFOX_API_KEY`（同时记录 APP_SECRET）
3. 写入用户级环境变量并验证非空：
   ```powershell
   [Environment]::SetEnvironmentVariable("REDFOX_API_KEY","你的密钥","User")
   ```
4. 验证通过后，把第九节技术挂接表 `douyin-daily-hot` 行的「未配」改为「已配」
5. 连通性验证：预期返回配额与延迟；401 检查密钥完整性，403 检查应用审核与 IP 白名单

### 未配置时的降级方案

| 层级 | 触发条件 | 替代数据源 | 时效 | 权重调整 | 人工介入 |
|---|---|---|---|---|---|
| Fallback-A | KEY 缺失或 401 | 抖音公开热榜（RSS + 爬虫） | T+4h | 热度分 ×0.7 | 无需 |
| Fallback-B | A 连续 3 次失败 | 飞瓜免费版导出 CSV | T+24h | 热度分 ×0.5 | 每日 10:00 前上传 |
| Fallback-C | B 缺失或格式错 | 历史选品库近 7 日 Top50 缓存 | T+7d | 热度分 ×0.3，标记「过期复用」 | 负责人确认 |
| Disabled | 全部不可用 | 无 | — | 跳过 L0，人工提报 | 通知负责人 |

实现要点：
- 启动时读 KEY，为空则立即切 Fallback-A，不尝试调用 RedFox
- 每次降级输出日志 `[L0-DOWNGRADE] from= to= reason=`
- Fallback-B 的 CSV 目录设文件监控，文件到位自动解析
- 所有降级产出必须标记 `data_source`，下游据此调整阈值

### 选品评分表模板

| 字段 | 类型 | 必填 | 评分规则 | 备注 |
|---|---|---|---|---|
| drama_id | string | ✅ | — | 唯一标识 |
| title | string | ✅ | — | 原始标题 |
| heat_score | float | ✅ | 归一化 0-100 | 降级源按权重折算 |
| pay_conversion_rate | float | ⚠️ | ≥3% 满分 30，每低 0.5% 扣 5 | 降级时置 0，标记 no_pay_data |
| audience_match | float | ✅ | ≥80% 得 25，每低 10% 扣 4 | 降级时人工补填，4h 超时取默认 15 |
| content_safety | enum | ✅ | safe=20 / warning=10 / risk=0 | risk 自动剔除 |
| recency_bonus | float | ✅ | 24h +15 / 48h +8 / 72h +3 | 按数据源时间戳 |
| final_score | float | ✅ | heat*0.3 + pay*0.3 + audience*0.25 + safety*0.2 + recency*0.15 | ≥70 进 L1 候选，60-69 观察，<60 淘汰 |
| data_source | enum | ✅ | 自动填充 | redfox / douyin_rss / feigua_csv / history_cache |
| flags | string[] | ❌ | 自动生成 | 供 L1 复核 |

- ⚠️ 字段在降级场景可能为空，评分引擎必须实现空值兜底，不得因缺字段丢弃整条记录
- 测试期可把 pay 权重降至 0.2、heat 升至 0.4；稳定变现期恢复默认
- 每批选品结束后导出评分明细存档，保留至少 90 天

---

## 十四、L3 分镜图产出模板（2026-09-07 补 · 转绘智能体起草 / 助手落盘）

> 本节是 L3 作图层的**可执行产出模板**。凡涉及分镜图提示词、一致性约束、验收标准的条款，以本节为准；第四节 L3 行与第九节技术挂接表 L3 行只作索引引用。

### 触发条件

满足以下全部条件才进 L3：

- L1 结构卡已定稿（版本 ≥ v1.0，证据时间轴带真实时码，非推演值）
- L2 资产卡已落盘（角色卡 + 场景卡 + 道具卡，身份锚点齐全）
- 门 2 通过：证据时间轴不是自由文本，每拍带时码- 门 3 前置：角色卡能锁住一致性（至少 2 张图实测同一人）
- 作图渠道已就绪：OpenLux（`gpt-image-2-c`）额度可用，或 MJ 已获老大当次授权- 付费确认门已过：OpenLux n>1 或 MJ 生成属付费动作，须先走第十二节确认门

### 分镜图提示词模板

> **结构固定**，每次出图按此模板填写，不自由发挥。模板设计原则：**身份前置**——角色卡要素排在最前，场景和动作在后，确保生图模型优先锁定人物身份。

#### 1. 首帧提示词模板（每场一张，用于后续分镜的图生图参考锚点）

```
[画幅] 9:16 竖屏，1024×1536，quality=high

[风格基调] 国风三维动画质感，柔光，青绿主色 + 暖木色点缀，晨雾散射光，边缘光勾勒轮廓

[角色卡要素]
- 发型：{{角色发型}}
- 服装：{{角色服装描述}}
- 特征物：{{角色特征物（必现锚点）}}
- 年龄感：{{角色年龄感}}
- 体态：{{角色身高/体型}}

[场景卡要素]
- 场景名：{{S1/S2/S3}}
- 场景要素：{{场景关键要素列表}}
- 光线：{{场景光线设定}}

[动作/情绪] {{角色在该场的初始状态动作与情绪基调}}

[镜头] 中近景，人物占画面 55–70%

[负面] 无文字、无水印、无 logo、无 UI 元素
```

#### 2. 分镜图提示词模板（每个镜头一张，以首帧为参考图做图生图）

```
[画幅] 9:16 竖屏，1024×1536，quality=high

[参考图] {{首帧文件名}}（作为图生图参考，锁住人物脸和服装）

[风格基调] 国风三维动画质感，柔光，青绿主色 + 暖木色点缀

[角色卡要素]（逐角色列出，多角色镜头每个角色单独一段）
- 角色1：{{姓名}}｜{{发型}}+{{服装}}+{{特征物}}
- 角色2：{{姓名}}｜{{发型}}+{{服装}}+{{特征物}}
- 角色N：...

[场景卡要素]
- 场景：{{S1/S2/S3}}
- 要素：{{场景关键要素}}

[动作/情绪] {{本镜头叙事动作描述，含角色间互动关系}}

[镜头/光线] {{景别}}，{{光线设定}}

[负面] 无文字、无水印、无 logo、无 UI 元素、无画外角色残肢
```

#### 3. 填写示例（护短镜头，已跑通）

```
[画幅] 9:16 竖屏，1024×1536，quality=high

[参考图] 首帧-S1山门.png

[风格基调] 国风三维动画质感，柔光，青绿主色 + 暖木色点缀

[角色卡要素]
- 糯糯｜双丫髻碎发+褪色红布条+灰绿粗布短褐左膝补丁+腰间旧葫芦+赤足草鞋
- 钱多多｜圆脸微胖+褐色短打+腰间干粮袋+手里拿饼
- 陆星河｜高马尾+月白弟子服+青色剑穗佩剑

[场景卡要素]
- 场景：S2 后山药圃
- 要素：木篱、药畦、返青草药、竹筒水渠

[动作/情绪] 钱多多搭肩护住糯糯，陆星河持剑挡前，糯糯低头不自知；三人对峙外部威胁，护短情绪峰

[镜头/光线] 中近景三人构图，侧逆光 + 灵气微粒

[负面] 无文字、无水印、无 logo、无 UI 元素
```

### 一致性约束

#### 角色一致性

| 约束项 | 规则 |
|---|---|
| 锚点完整性 | 发型 + 服装 + 特征物三样每镜必在，缺一即判脸崩 |
| 参考图来源 | 全集分镜统一用 S1 首帧做图生图参考，不中途换参考图 |
| 多角色镜头 | 每个角色单独列出角色卡要素，不合并描述 |
| 换装/受伤 | 允许状态变化（如受伤、换场景），但必须加状态卡，原身份锚点不动 |
| 跨集身份延续 | 换集不换人，新集出图前先读资产卡，不凭记忆写提示词 |
| 验收方法 | 同角色跨 ≥2 张图肉眼比对，锚点三样全在 = 通过；出现"换脸感" = 回资产卡，不硬调提示词 |

#### 场景一致性

| 约束项 | 规则 |
|---|---|
| 场景数量上限 | 全剧锁定 ≤3 个主场景，不新增第 4 个 |
| 场景改造 | 需要新场景时优先改造现有场景（换时间/天气/角度），不换建模 |
| 场景要素 | 每次出图必须包含场景卡中列出的全部关键要素 |
| 场景复用 | 同一场景跨镜头要素必须一致（木篱位置、药畦数量等不漂移） |

#### 光影一致性

| 约束项 | 规则 |
|---|---|
| 风格基调 | 全剧统一：国风三维动画质感 + 柔光 + 青绿暖木配色 |
| 光线来源 | 按场景卡光线设定，不随意改变光源方向 |
| 时间过渡 | 同场内光线一致；跨场光线变化须与剧情时间线对应（晨→午→暮） |
| 画幅 | 全程 9:16 竖屏，原片竖屏不转横，画幅参数固定不漂移 |

### 坑

| 坑 | 规避 |
|---|---|
| **OpenLux n>1 会静默给多张** | 默认给 3 图扣 2 次（约 200 积分）；要几张分几批调，n=1逐张出 |
| **MJ 未授权就生成** | `mxai_generate` 消耗积分，必须老大当次授权；遇验证码停手 |
| **反向用 OpenLux 图去 MJ 硬定风格** |降级规则：OpenLux 失败或一致性锁不住 → 换 MJ 出风格参考图 → 再把 MJ 图当参考喂回 OpenLux 做图生图锁一致性；不允许反过来用 OpenLux 图去 MJ 硬定 |
| **提示词自由发挥导致脸崩** | 必须按模板填写，角色卡要素前置；出现换脸感回资产卡，不靠改提示词硬试 |
| **分镜图没溯源就进 L5** | 每张分镜图必须记 sha256（前 16 位）+ 生成渠道 + 耗时，写入验收清单 |
| **多角色镜头用单图参考丢角色** | OpenLux 图生图可锁多角色；若改走 H3 视频生成，多角色镜头必须换四图参考工作流 `2084692763471335426`，一图版只锁主角 |
| **画幅漂移** | 全程 9:16，出图参数固定 1024×1536；竖屏原片不转横 |
| **复刻滑成抄袭** | 提示词只复刻结构（钩子位置/情绪节奏），不复刻原片画面、角色姓名、演员形象；角色全部新建资产卡 |

### 验收标准

- [ ] 每个镜头一张分镜图，全集分镜图数量 = 结构卡镜头数
- [ ] 首帧每场至少一张，作为后续分镜图生图参考锚点
- [ ] 同一角色跨 ≥2 张图肉眼比对：发型 + 服装 + 特征物三样全在- [ ] 多角色镜头所有角色均在画面内，无画外残肢
- [ ] 画幅统一 9:16（1024×1536），无横屏混入
- [ ] 光影风格与资产卡场景光线设定一致
- [ ] 每张图 sha256（前 16 位）+ 生成渠道 + 耗时已登记到验收清单
- [ ] 文件命名规范：`首帧-S{{场号}}{{场景名}}.png` / `分镜-{{镜头名}}.png`
- [ ] 落盘路径：`E:\WORKBUDDY\Claw\outputs\video\<日期-剧名>\shots\`
- [ ] 门 4 通过：分镜图 storyboard评分 ≥4/5 且跨图人物一致

---

## 十五、L6 配音字幕产出模板（2026-09-07 补 · 转绘智能体起草 / 助手落盘）

> 本节是 L6 合成层配音与字幕的**可执行产出模板**。主链为 OpenChatCut 外部 MCP（第八节 D 路），当前编辑器离线时走降级链（ffmpeg + edge-tts，`lightweight-kenburns-video`）。**模板不依赖 OpenChatCut 自动执行**——两条链路共用本模板的配音/字幕参数，切链时只换执行工具不换参数。

### 触发条件

满足以下全部条件才进 L6：

- L5 视频片段已落盘，每个镜头有溯源记录（渠道 + taskId + sha256）
- 门 6 通过：样片 3 秒内有钩子 + 有增量 + 三零自查过
- L1 重写台词已定稿（`02-第一集重写台词.md` 或等效文件）
-付费确认门已过：TTS 渲染（`render_rough_cut_voiceover` 或 edge-tts 调用）属付费动作，须先走第十二节确认门
- 执行链路已确定：
  - **主链**：`openchatcut_status` 的 `connected=true` → 走 OpenChatCut MCP 五步链 - **降级链**：`connected=false` → 走 ffmpeg + edge-tts（`lightweight-kenburns-video` skill），已验证可出成品

### 配音 voiceId 选择表

> voiceId 按角色性格匹配，不按声线好听选。选定后全剧锁定，不换集换声。

| 角色类型 | 性格特征 | voiceId（edge-tts） | voiceId（OpenChatCut TTS） | 语速 | 音量增益 |
|---|---|---|---|---|---|
| 少年男主 / 傲气师弟 | 锐、少年感、不服 | `zh-CN-YunjianNeural` | `seed-tts-male-young-sharp` | +10% | 1.4x |
| 喜庆配角 / 圆脸师兄 | 温厚、喜感、暖 | `zh-CN-YunxiNeural` | `seed-tts-male-warm-jolly` | 默认 | 1.4x |
| 冷峻师兄 / 沉默型 | 低沉、克制、短句多 | `zh-CN-YunyangNeural` | `seed-tts-male-deep-restrained` | -5% | 1.4x |
| 少女主 / 天真不自知 | 童声感、认真、清亮 | `zh-CN-XiaoyiNeural` | `seed-tts-female-child-clear` | 默认 | 1.4x |
| 成年女性 / 长辈 | 沉稳、威严或慈 | `zh-CN-XiaoxiaoNeural` | `seed-tts-female-mature-calm` | 默认 | 1.4x |
| 反派 / 挑衅者 | 尖锐、刻薄或阴沉 | `zh-CN-YunyangNeural`（降调） | `seed-tts-male-villain` | -5% | 1.3x |

> - voiceId 选定后写入角色卡（资产卡追加 `voiceId` 字段），跨集不换。
> - edge-tts 为降级链默认 TTS 引擎；OpenChatCut 恢复后 `render_rough_cut_voiceover` 的 `provider` + `voiceId` 参数照此表填。
> - 实测跑通的配音：陆星河 = `zh-CN-YunjianNeural`「我师妹种的草，你赔不起。」；钱多多 = `zh-CN-YunxiNeural`「还有我。」。

### 字幕样式参数

| 参数 | 值 | 说明 |
|---|---|---|
| 字体 | 微软雅黑（`Microsoft YaHei`） | 抖音竖屏通用，中文渲染稳定 |
| 字号 | 30px | 9:16 竖屏底部可读，不遮挡人物面部 |
| 字色 | 白色 `#FFFFFF` | 主色 |
| 描边 | 黑色 `#000000`，2px | 保证浅色背景上可读 |
| 位置 | 底部居中，距底边 8% 画面高度 | 避开抖音底部 UI 区域 |
| 对齐 | 居中 | 单行/双行均居中 |
| 行数上限 | 每条字幕 ≤2 行 | 超长台词拆分为多条，按句号/逗号断句 |
| 单条时长 | 最短 0.8s，最长 3.0s | 短于 0.8s 合并到前条；长于3.0s 拆分 |
| 烧录方式 | libass 烧录（硬字幕） | 降级链用 ffmpeg `-vf subtitles`；主链用 `prepare_rough_cut_captions` |
| 对齐引擎 | **Qwen3-ForcedAligner 强制对齐** | 主链：`prepare_rough_cut_captions`；降级链：按 edge-tts 修剪后音频时长按比例分配 |

> **铁律**：字幕时间轴必须走强制对齐，**不可用普通 ASR 平均分配**——平均分配会导致口型对不上，成品观感劣化。

### 导出命名规范

| 产出类型 | 命名格式 | 示例 |
|---|---|---|
| 单镜头配音字幕成品 | `成品-{{镜头名}}-带配音字幕.mp4` | `成品-护短-带配音字幕.mp4` |
| 整集合集成品 | `成品-{{剧名}}-第{{N}}集.mp4` | `成品-糯糯下山-第1集.mp4` |
| 配音音频（中间产物） | `配音-{{角色名}}-{{镜头名}}.mp3` | `配音-陆星河-护短.mp3` |
| 字幕文件（中间产物） | `字幕-{{镜头名}}.ass` | `字幕-护短.ass` |
| 落盘路径 | `E:\WORKBUDDY\Claw\outputs\video\<日期-剧名>\shots\` | — |
| 溯源登记 | 成品文件 sha256（前16 位）+ 合成链路 + 源片段列表 | 写入验收清单 |

### 坑

| 坑 | 规避 |
|---|---|
| **edge-tts 的 mp3 带首尾静音** | `"还有我。"` 直接量出 2.016s（修剪后实际 0.876s），不修剪字幕会被排到片尾外被截断；**先 silenceremove 修剪再计时** |
| **拿普通 ASR 当字幕时间轴** | 字幕必须走 Qwen3-ForcedAligner 强制对齐（主链 `prepare_rough_cut_captions`）；降级链按修剪后音频时长按比例分配，不可平均切分 |
| **编辑器离线还硬调编辑工具** | `openchatcut_status` 的 `connected=false` 时一切编辑调用白费；先确认状态，离线则切降级链，不反复试 |
| **review 完不查 status 就报成功** | 主链必须 `get_edit_session` 看到 `applied` 才算完成；manual 模式还要老大点批准 |
| **会话 stale 了还复用** | 报错就开新 MCP 会话，别拿旧 session id 重试 |
| **本地素材直接塞本地路径** | 主链 `push_asset` 只吃公网 URL；本地文件走 `request_asset_upload_url` + `finalize_uploaded_asset` |
| **auto 模式一把梭** | auto 在 review 时应用整份草稿，错了范围大；大改默认 manual |
| **混音盖过原视频音轨** | 配音增益 1.4x + 原视频音轨 0.25x（amix weights），配音为主、原音为辅；不可完全静音原轨（会丢环境感） |
| **字幕字号过小** | 30px 是 9:16 竖屏下限；小于 30px 在手机端不可读 |
| **配音 voiceId 跨集不一致** | voiceId 选定后写入角色卡，跨集不换；换声 = 换人，观众会出戏 |
| **TTS 未走付费确认门** | edge-tts 虽免费但 `render_rough_cut_voiceover` 属付费动作，须先走第十二节确认门 |
| **导出文件没溯源就进发布包** | 成品必须记 sha256 + 合成链路 + 源片段列表，缺一不进 L7 发布 |

### 验收标准

- [ ] 配音 voiceId 与角色卡一致，跨镜头不换声
- [ ] 每条配音已 silenceremove 修剪首尾静音，无片尾外截断
- [ ] 字幕时间轴与配音对齐（强制对齐或按修剪后时长比例分配），口型不漂移
- [ ] 字幕样式符合参数表（微软雅黑 30px 白字黑边底部居中）
- [ ] 混音比例：配音 1.4x + 原视频音轨 0.25x，配音为主原音为辅
- [ ] 成品文件命名符合规范，落盘到 `shots\` 目录
- [ ] 成品 sha256（前 16 位）+ 合成链路 + 源片段列表已登记到验收清单
- [ ] 主链：`get_edit_session` 状态 `applied` + `verify_export` 通过 + 成片落盘
- [ ] 降级链：ffprobe 验证有效（h264+aac，分辨率/时长与预期一致）+ 成片落盘
- [ ] 门 7 通过：`verify_export` 过 + 导出文件 sha256 登记 + 成片落盘

---

以上两节可直接粘贴到 SOP 第十三节之后。两节均不依赖 OpenChatCut 自动执行——L3 只涉及作图（OpenLux/MJ），L6 明确写了主链/降级链双路径，降级链（ffmpeg + edge-tts）已实测跑通出过成品（`成品-护短-带配音字幕.mp4`）。所有参数（voiceId、字幕样式、命名格式、混音比例）均来自实测跑通的项目事实，非推断值。

---

## 十六、执行手册（一步一条命令）★ 2026-09-07 固化

> **为什么补这节**：L5/L6 早就跑通过，但每次都靠临时脚本（`h3_batch.py` / `ep1_compose.py` 硬编码），换题材要重写代码。
> 现在固化成 `engine/sop22_run.py`：**换题材只改 project.json，不改一行代码**。
> 设计原则与 SOP-20 一致（幂等可重跑、每步落证、缺素材就停不产残片）。

### 16.1 环境（一次配好）

| 项 | 值 | 坑 |
|---|---|---|
| Python | `C:/Users/lsb/.workbuddy/binaries/python/versions/3.13.12/python.exe` | **不能用 `envs/default`** —— 它没装 `edge_tts`（实测 ModuleNotFoundError）；`versions` 与 hermes venv 都有 |
| ffmpeg | 自动探测 `C:/Users/lsb/AppData/Local/Programs/ffmpeg/bin/` | 探测失败会退回裸 `ffmpeg`，需保证在 PATH |
| `RUNNINGHUB_API_KEY` | 环境变量，32 位 | 只在 `shoot` 需要；`compose` 不需要网络 |

### 16.2 三条命令跑完一个项目

```bash
PY="C:/Users/lsb/.workbuddy/binaries/python/versions/3.13.12/python.exe"
RUN="E:/WORKBUDDY/Claw/engine/sop22_run.py"

# 1) 建骨架（生成 project.json 模板 + shots/ref/tts/成品 四个目录）
$PY $RUN init <项目名>

# 2) L5 出片（付费，约 0.5 元/条 5 秒；已有同名 mp4 自动跳过，不重复烧钱）
$PY $RUN shoot  <项目目录> [镜头名]     # 不带镜头名=全部

# 3) L6 合成（0 成本：edge-tts + ffmpeg，出带配音+烧录字幕的成片）
$PY $RUN compose <项目目录>

# 随时看进度
$PY $RUN status <项目目录>
```

**成本参照（实测）**：MiniMax H3 一图参考生视频 ≈ **0.5 元 / 条 5 秒**；edge-tts + ffmpeg 合成 **0 元**。
一个 6 段 20 句台词的 1 分钟竖屏成片 ≈ **5 元**（10 条素材 × 0.5）。

### 16.3 project.json 字段（换题材只改这里）

| 字段 | 说明 |
|---|---|
| `name` | 项目名，成品命名用 |
| `ratio` / `width` / `height` / `fps` | 默认 `9:16` / 576×1024 / 30（短视频竖屏通用） |
| `shot_prefix` | 生成片段前缀，默认 `h3` |
| `ref_base_url` | 参考图公网基址（H3 只吃 URL，不吃本地路径）；也可在 shot 里写死 `ref_url` |
| `voices` | 角色 → edge-tts 声线映射（默认四档：旁白男/青年男/少年男/少女） |
| `shots[]` | L5 分镜表：`name` / `ref_file` / `prompt` / `duration` |
| `segments[]` | L6 段落表：`name` / `minlen` / `clips[]` / `lines[{voice,rate,text}]` |

### 16.4 幂等与容错（都实测过）

- **shoot**：目标 mp4 已存在且 > 50KB → 跳过（**这条是钱的保护伞**，重跑不会重复扣费）
- **shoot 超时**：轮询上限 10 分钟，超时标失败**不重试**（重试 = 重复扣费），打印 taskId 供人工回取
- **compose 素材硬校验**：任一 clip 缺失就立刻停并列出清单，**绝不产出残片**
- **TTS 断点续跑**：已存在且 > 1000 字节的 mp3 直接复用；edge-tts 失败按 1/3/6/10/15/20/30/45 秒退避重试 8 次

### 16.5 坑（都是踩过的）

1. **ffmpeg filter 里不能用 Windows 绝对路径**——`subtitles=E:/xxx/subs.ass` 的盘符冒号会被当分隔符，整条 filter 解析失败。**解法：用相对文件名 `subs.ass` + `cwd=项目目录`**（脚本已这么写，别改回去）。
2. **H3 只接受公网图片 URL**，本地路径传进去会静默失败。参考图必须先有可访问 URL（现用 `hb.cauai.fun/show/...`）。
3. **`envs/default` 没装 edge_tts**，用它跑 compose 会在 import 阶段就崩。
4. **段长自动适配**：段长 = max(`minlen`, 台词总时长 + 间隙)，片段总时长不足时用 `setpts` 放慢填满（速度系数 < 1 = 放慢），超出则**末帧定格补足**（`tpad=stop_mode=clone`）——所以片段比台词短也能出片，不会黑屏。
5. **素材有音轨才混原声**（0.15 倍压低），无音轨段自动跳过混音分支，否则 `amix` 会因缺流报错。

### 16.6 验收（七项，全勾才算交付）

- [ ] `status` 显示素材 齐 N / 缺 0
- [ ] `成品/<项目名>-成片.mp4` 落盘且 > 1MB
- [ ] ffprobe 校验：H.264 + AAC、576×1024、时长符合预期
- [ ] 抽帧 3 张（开头/中间/结尾）确认无黑屏、无绿边、字幕中文渲染正常
- [ ] 配音与画面对得上（末帧定格时字幕不跑飞）
- [ ] 成本登记：条数 × 0.5 元写入台账
- [ ] 溯源：每条素材的 taskId / 参考图文件名可查
