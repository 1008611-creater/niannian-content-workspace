# WorkBuddy 工作区记忆（长期沉淀）

## 价值锚定原则（2026-09-03 老大拍板，最高优先）
- **一切以"能不能变现"锚定价值。** 每份 SOP 头部必须有变现锚点行；写不出的不入库。
- **北极星（2026-09-04 老大拍板，最高优先，一切向它对齐）**：尽快入局两大板块变现——①**电商**：自媒体导流+虚拟资料带货(卖方法论/信息差/渠道)+挂橱窗+自动发货；②**短剧漫剧**：转绘复刻=什么火做什么+在别人基础上+1发展。判断一切工作的标尺=是否让这两大板块更快出钱。技术固定挂接：Multica/念念画布/提示词库/Playwright+FastAPI。已写入 00-总控北极星段 + 08-战略审计 09-04 版。
- SOP 库：`E:\WORKBUDDY\Claw\SOP\`，业务线共 9 条（10 主站 / 12 短剧·天宫+安娜 / 11 提示词库 / 13 带货 / 14 智剪售卖 / 15 DeepTutor / 16+19 自媒体分发+AI视频生产 / 20+21 虚拟资料电商+自动发货 / 22 转绘复刻），优先级 **8并行9 > 1并行4 > 7 > 5并行2 > 6 > 3**（09-04 老大拍板：电商+转绘两大板块最重要）。18 = AI 视频生产总路线（能力地图+选路，2026-09-04 建）。
- 出问题只查 `17-故障与运维一册.md`（03+05 已并入留档）。
- **转绘渠道固定（2026-09-04/05 老大拍板）**：作图 = **OpenLux 主力**（`openlux-imagegen`，gpt-image-2-c，一致性/改图）+ **MJ 辅助**（`mxai-rpa-mcp`，风格/封面，付费需当次授权）；**生视频 + 剪辑合成 = OpenChatCut（念念智剪 `edit.cauai.fun`）外部 MCP 主渠道**（119 工具：`submit_video` 支持 Seedance/Kling/Hailuo + 首尾帧；粗剪→配音→字幕→BGM→导出全链）；`video-gateway`（FastAPI+PW）**降为冗余通道**，只在缺模型/缺额度/更低价时用。
- **剪辑层已一锤定音**：所有视频的剪辑合成统一走 OpenChatCut，**不自己拼 ffmpeg、不手工点网站**；ffmpeg 轻量链只作服务不可用降级。客户端 `E:\WORKBUDDY\Claw\engine\openchatcut_mcp.py`（付费写操作默认拦截）。**硬前提**：`openchatcut_status` 的 `connected` 必须为 true，否则编辑类工具不可用（需老大在浏览器打开 edit.cauai.fun 项目页）。
- **画布固定用 `hb.cauai.fun`（2026-09-04 老大拍板，比念念画布更优）**：302 → `/login.html`，**nginx 站点门禁需登录**（未登录探测不到内部能力，类型待确认）。念念画布 `ai.cauai.fun/studio/` 已弃用（text 节点依赖 api.asxs.top、video 节点依赖 127.0.0.1:18091 均不通）。
- **视频渠道 = 自建 `video-gateway`（FastAPI + Playwright）**：位置 `E:\codex\niannianai\video-gateway\`，端口 8912。把老大手上的多个生视频网站接成统一 `/jobs` 接口；**一个站一个 adapter 文件**（`adapters/<站id>.py`，实现 probe/submit/poll/fetch），加站不动主服务。`channels.json` 是渠道注册表，**当前渠道数 0，等老大给网站清单**。六条铁律：CDP 连已登录浏览器不碰登录 / 付费走确认门 / request_id 幂等 / 超时标 unknown 不重试 / 产出必须带 sha256 溯源 / 一站一上下文。
- 转绘框架 = 七层六门 v3，写在 `22-短剧漫剧转绘复刻SOP.md`（L0选品/L1结构/L2资产/L3作图/L4画布/L5视频网关/L6合成/L7交付）。
- 项目权威索引：`E:\codex\niannianai\PROJECT_INDEX.md` + `项目审计报告_2026-08-27.md`——89 个目录只是主站候选/发布快照，不是独立产品。

## 网站集群与统一登录（2026-09-05 老大拍板，SOP-23）
- 目标：一个账户通所有站；主站串联；分区 = AIGC 专区 / 建站开发 / 学业助手（论文·比赛·作业），每板块有交流区；新手向与重要的放最前。
- **在跑的 7 站**：`cauai.fun`+`www`（作品集门户）、`ai.cauai.fun`（念念AI 短剧，受保护主站）、`edit.cauai.fun`（念念智剪）、`hb.cauai.fun`（画布，nginx 门禁）、`api.cauai.fun`（矿泉水 API）、`tutor.cauai.fun`（DeepTutor）、`video.cauai.fun`（AI 视频服务·案例报价）。**不存在的子域**：sso/auth/account/portal/canvas/studio/bbs 等（别再猜）。
- 统一账户方案：新增 `pass.cauai.fun` Passport（JWT，cookie `domain=.cauai.fun`）+ 三档接入（A 改码校验 / B nginx auth_request / C 静态身份条）；**用户库并入已有 `zhuanhuiyuangong/license-server`，绝不另起一套**。
- **硬坑**：`edit.cauai.fun/api/external-mcp/mcp` 是 SSE，被 nginx auth_request 拦会断 → 该路径单独放行或改 token 校验，否则剪辑自动化全坏。
- 门户三件套：顶栏身份条（每站都要）+ 站点集群底栏（每站页脚）+ 独立 `/sites` 集群页（分区筛选/搜索/状态灯）。社区先轻后重（外链+收集表），有日活再建论坛。
- **2026-09-05 老大全部拍板（详见 SOP-23 第十节）**：**0 用户**（不做迁移，直接建新库、随时可停、无红线）；登录=邮箱密码；账户带积分/余额/订单；账户中心 `pass.cauai.fun`；**门户 = `ans.cauai.fun`（不是根域）**——它已是活站「ANS · AI Never Stop」SPA（米白 #f6f2e9，ip 114.134.185.16 不在 fleet 里，第四台机器待查），门户是**改造它**；第一目标 = 流量曝光 + 内容变现 + **积分体系统一度量衡（100 积分 = 1 元，只在 Passport 记一本账）**；三专区都要做（AIGC 优先，其余标建设中）；交流区先用**微信二维码**（四群）；12 站全上含 404 的 app。
- 门户 v2 产物：`outputs/web/2026-09-05-cauai-portal/ans-portal.html`（ANS 米白风、单文件无 CDN、四视图、18 条站点数据、可直接部署为 ans 首页）。
- 阶段：P0 静态集群页 → P1 Passport+门户+积分 → P2 edit/hb/tutor → P3 ai 主站迁移（需回滚基线）。

## 多智能体体系（2026-09-07 建立，见 SOP-24）

- 落地计划：`E:\WORKBUDDY\Claw\SOP\24-多智能体生产体系落地计划.md`（编制、批次、前置准备、验收闸门）。
- **⚠️ P0 未决：业务线清单三个来源三个版本**（`00-总控.md` 写 4 条且优先级与北极星冲突；
  `SOP/` 实际成文的是 19/20/21/22/23；记忆里「9 条」多为概念编号无文档）。
  **建智能体前必须先核准**，否则照错地图干会全面污染。
- **`00-总控.md` 已过时**（2026-08-31 版本，4 条线），它本是所有智能体的必读文件，需重写。
- 编制定 3 个：Mika 总控（omni-safe）+ 转绘 + 电商（工人用 `deepseek1-deepseek-v4-flash`）。
  **基建不建智能体**——巡检是脚本活，违反「能落到 L0 的绝不花钱」铁律。
- 铁律：共用能力做成 skill 绑定，不写进各自 instructions；派活必须带 `done_when`；
  重试 ≤3 次转人工；子智能体指令必须写「不要直接对用户说话」。
- Multica 机制：只有 `instructions` 进运行时（description 只是目录文案）；
  create 不自动绑 skill；改模型名前必须实测 `/v1/responses` 返回 200。

## 电商线真实状态（2026-09-07 实探：不是从零开始，是接上断掉的一段）

- `E:\codex\niannianai\goods-delivery\` **已建成并跑通过**：FastAPI 六接口
  （`POST /batch` 建卡密、`POST /pay/notify` 支付回调、`POST /redeem` 兑换、`GET /goods`、`GET /stock`、`GET /health`）。
- SQLite 实况：vouchers **70 张卡密**、redemptions **2 笔已兑换**（真成交，订单号 `LDXP20260904001`）、events 6 条。
- 已有真实商品 `info-gap-30` = 「AI 短视频生产信息差 30 条」**19.9 元**，
  资料在 `E:\WORKBUDDY\Claw\outputs\goods\2026-09-04-AI短视频生产信息差30条\`（正文 5696 字节 + 上架清单 + 交付说明 + 导流样片）。
- **启动必须用 hermes venv 的 python**（managed python 没装 uvicorn/fastapi）：
  `C:\Users\lsb\AppData\Local\hermes\hermes-agent\venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8910`。
  实测 `/health` → 200 `{"ok":true,"db":true}`，`/stock` → unused 67 / issued 1 / redeemed 2。
- **建包 runner**：`E:\WORKBUDDY\Claw\engine\sop20_run.py <品类代号> <选题名>`，
  一键生成资料包六件套 + 选品评分卡 + 验收清单 + 脱敏自检脚本 + 台账 CSV，**幂等可重跑**。
- SOP-20 已补到 224 行（53 → 224），含选品评分卡、脱敏命令集、验收存证包三节。

## 战略转向：收集 > 造货（2026-09-07 老大拍板）

- **自动收集比造货更重要，花钱收集也可以**；要能卖要曝光；**但哪怕没卖出去，也要先把知识库做好——自己能查到、用上、看到**。
- 核心洞察：**收集做到位了，造货就是一次导出**。收集层解决的是「货源」，不是另一个项目。
- 四层架构：**L1 采集（RSSHub + changedetection.io + Crawl4AI）→ L1.5 编排（GitHub Actions，年成本约 3 美元）→ L2 加工（Multica 智能体）→ L3 知识库（思源 SiYuan 首选，块级 = 一条信息差一块）→ L4 出口（自用 / 打包接 sop20_run.py+8910 / 周报接 SOP-16/19）**。
- **L3 是资产，L4 是变现；反过来做（先想怎么卖）两头空。**
- 红线：收集 ≠ 可卖，卖前必须走 SOP-20 脱敏重写。
- 详见 `E:\WORKBUDDY\Claw\SOP\26-信息资产自动收集与知识库SOP.md`。

## 想法沉淀流水线（2026-09-03 建立）
- 老大的核心诉求：想法多，要低成本沉淀成 SOP，有复利。
- 机器位置：`E:\WORKBUDDY\Claw\SOP\09-想法沉淀流水线.md` + `想法收集箱.md`（已接入 00-总控.md 文件导航）。
- 分工：老大只丢一句话（想法/踩坑/「沉淀」）；助手负责分拣三层（A=skills 自动触发 / B=SOP 编号手册 / C=memory）、写 SOP、登记复利账本、扫收集箱标 ✅。
- SOP 四要素缺一不收：触发条件 / 步骤 / 坑 / 验收。
- 复利账本在 09 文档里，每次使用 +1；高频 SOP 优先升级为自动化。
- 写新 SOP 前必查 `SOP/skill-inventory.md` 和账本，已有的一律更新不新建。

## Multica / LLM 通路现状（2026-09-17 起：OmniRoute 已删除）

> **本节 2026-09-17 重写。** OmniRoute 聚合网关（`127.0.0.1:20128`）连同 `.omniroute` 目录、
> npm 包、命令入口、开机启动项**已整体删除**，LLM 统一**直连 McGrox**（`https://mcgrox.top/v1`）。
> 下面保留的旧条目一律视为**历史快照**，命令作废。

- **当前 LLM 通路**：直连 McGrox。探活 `curl -s -o NUL -w "%{http_code}" --max-time 15 https://mcgrox.top/v1/models`
  （`401/403` 也算链路活着）。**Key 只进环境变量，绝不落盘到工作区。**
- **模型名规则（仍然有效）**：Multica/Codex 的 model 必须与 `~/.codex/config.toml` 里
  `model_provider` 指向的段配套；写裸名会被解析成不存在的 provider，报
  `404 No active credentials for provider: xxx`。**改名前先实测一次，文档里的名字会过期。**
- token：已轮换（旧 token 作废），守护进程自动续期，config.json 里的 token 是唯一有效值；脚本从 config.json 动态读，无需硬编码。
- 守护进程稳定启动方式：`E:\WORKBUDDY\Claw\multica-daemon-start.bat`（先清死代理变量 127.0.0.1:7897）+ 计划任务（绕开沙箱进程树清理）。
- ~~网关 127.0.0.1:20128 只收 HTTPS；探测必须 `curl -k https://`。~~ **作废**：网关已删除。
- ~~桌面程序重启后必查 model 字段是否被重置（跑 multica_set_all_models.cjs）。~~ **部分作废**：
  脚本默认值还是旧组合名 `1`，**不要直接跑**；确需批量改模型时先确认目标 provider 与模型名。
- 完整坑与流程：`SOP\17-故障与运维一册.md` 第二节（LLM 通路）+ `E:\WORKBUDDY\Claw\03_Multica\Multica上手包.md`（OmniRoute 段落为历史快照）。
