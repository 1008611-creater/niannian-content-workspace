# 21 · 橱窗与自动发货 SOP（Playwright + FastAPI）

> **变现锚点**：让 20 号的每一单**睡觉时也能交付**——成交到发货 ≤1 分钟、零人工。自动发货是虚拟资料电商的命门：发不了货 = 退款 + 差评 + 封号。

## 一、触发条件

- 20 号选品定稿、要建卡密批次时
- 橱窗要开通/上架/改价时
- 对账、查发货失败时

## 二、架构（已拍板：Playwright + FastAPI）

```
买家付款（LDXP pay.ldxp.cn，DeepTutor 已验证的支付通道）
→ 支付回调 → FastAPI 卡密服务（扣库存、发卡密+网盘链接）
→ 买家收到卡密 → 兑换页领资料
橱窗侧（抖音）：Playwright 自动化 = 上架/改价/取订单数据（确认门纪律）
```

**可复用现成资产**：
- LDXP 支付 + 卡密兑换：DeepTutor（tutor.cauai.fun）billing.py 三档已在收钱，照抄其回调/发卡逻辑
- 卡密库存架构：Dola license-server（Cloudflare Worker + D1，dola.cauai.fun）——卡列表结构可直接参考

## 三、步骤

### A. 自动发货服务（FastAPI）
1. 建服务目录 `E:\codex\niannianai\goods-delivery\`（已建），FastAPI 接口：`POST /batch` 建卡密批次、`POST /pay/notify`（LDXP 回调验签）、`POST /redeem`（卡密兑换）、`GET /stock`（库存看板）、`GET /goods`（上架清单）
2. 卡密批次：SQLite 存（code、status、goods_id、created、redeemed_at）；建批 = 20 张起，`secrets.token_urlsafe(8)` 生成
3. 回调验签失败只记日志不发货；同一卡密重复兑换只返回首次结果（幂等，request_id 唯一键照抄 DeepTutor billing.py）
4. **商品登记必须走 `goods.json`**（title / price / files / lead_magnet）：`/goods` 会校验 files 是否真实存在，`files_ok=false` 直接暴露——**不发空包**。兑换成功后返回的就是 goods.json 里的真实交付文件清单
5. 发货内容 = 网盘链接 + 提取码 + 更新说明页链接；**网盘链接失效 = 事故**，每月 1 号巡检一次
6. 验收：本地起服务 → 模拟回调 → 兑换成功 → 库存 -1；再模拟重复回调/错误签名，确认不发货
7. 上线前必出 `上架清单.md`（商品信息 / 四件套状态 / 实测记录 / 老大待执行），落 `Claw\outputs\goods\<日期-品名>\`

### B. 橱窗操作（Playwright，走 ai-rpa-automation 底座）
1. 开通：抖音 App 内完成实名认证 + 保证金（**这步老大手机操作，R2 红线**）；助手只产出"开通条件核对单"
2. 上架/改价/取数：任务文件（JSONL）→ Playwright 复用登录态 → **到提交前停确认门** → 老大确认 → 执行 → 截图回执落盘
3. 虚拟品合规：只挂允许类目（见 20 号坑表）；上架文案不含收益承诺

### C. 对账
- 每天 22:00：LDXP 到账笔数 vs 卡密已发笔数 vs 橱窗订单数，三数对齐记台账；差 ≥1 → 次日优先查

## 四、坑

| 坑 | 规矩 |
|---|---|
| 支付回调不验签 = 白送 | 验签失败零容忍，只记日志 |
| 网盘链接过期/被和谐 | 月度巡检 + 交付说明页留备用链接入口 |
| Playwright 登录态过期静默失败 | 每次任务先跑"登录态探针"，失败即停报老大，不盲跑 |
| 沙箱/死代理老坑 | 服务与脚本启动前清代理变量（`env -u HTTP_PROXY...`）；常驻服务用计划任务起（multica 同款坑） |
| 托管 Python 环境默认没装 fastapi | 开工前先 `pip install fastapi uvicorn`（清华镜像+清代理），写进开工第一步，别等写代码时才发现 |
| 自动发货=无人值守=事故放大器 | 单日发货上限熔断（如 50 单/日），超限停发人工看 |
| 后台起的服务随命令结束被杀（multica 同款坑） | 用 run_in_background 或计划任务起 uvicorn；`curl` 连不上先查进程是否还在 |
| 商品没登记进 goods.json 就发卡 | 兑换返回"未登记商品"= 收了钱给不出货；建批次前先 `GET /goods` 确认 files_ok |

## 五、验收

- 模拟支付回调 → 1 分钟内卡密发出、兑换成功、库存正确（三数对齐）
- 错误签名/重复回调不发货
- Playwright 上架 1 个测试品全链路（含确认门）走通，截图回执在
