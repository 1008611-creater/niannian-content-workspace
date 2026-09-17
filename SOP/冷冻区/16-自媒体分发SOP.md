# 16 · 自媒体分发 SOP（流量放大器线）

> **变现锚点**：四账号流量 → 星图/广告/带货导流 → 收钱。它本身不直接卖东西，**它是 13 带货线和 12 短剧线的放大器**——内容生产出来不发，等于白做。
> ⚠️ 内容生产段（账号要什么视频、T2 怎么生产）不在本文件——看 [`19-自媒体AI视频生产SOP.md`](./19-自媒体AI视频生产SOP.md)；本文件只管发布执行+数据回读。

## 一、要什么收益

内容在四个账号上稳定分发并产生真实数据（播放/涨粉/转化）。
衡量：每条内容有后台真实数据回读，账号资产只增不减。

## 二、触发条件

- 12/13 产出了新内容需要发布时
- 周度复盘账号数据时

## 三、步骤

1. **看主控台**：`E:\codex\niannianai\zimeiti\主控台.md`（四账号运营状态）+ `README.md`（迁移边界、草稿优先规则）
2. **内容入库**：草稿先进工作区，按平台（抖音/快手/小红书）适配
3. **发布**：优先用现成工具链——`douyin-mcp`、`xiaohongshu-mcp`、`douyin-upload-mcp-skill`、`social-push`、TryPost（Laravel 排期发布系统，`zimeiti/projects/trypost`）；首次用任何发布工具前先小样验证
4. **数据回读**：后台真实数据（不靠截图脑补），回填台账
5. 周度复盘：哪类内容涨播放 → 反喂 12/13 的选题

## 四、坑

| 坑 | 规矩 |
|---|---|
| 工作区下有 15 个相关仓库（agent-reach、aitoearn、clipforge、content-pilot、socialforge 等），**功能重叠严重** | 每类需求只锁定一个工具，选型结果记在本 SOP，不重复试 |
| 平台风控：自动发布易触发限流/封号 | 新账号/新工具先手动发 3 条养权重；发布频率设上限 |
| 草稿优先规则写在 zimeiti/README.md | 发布前先读，别跳过草稿审 |
| 敏感词 | 有现成 `chinese-sensitive-words-mcp`，发布前过一遍 |

## 五、验收标准

- 每条发布内容在平台后台可查到（链接 + 数据）
- 台账更新：内容 → 平台 → 数据 三列对得上
- 无封号/限流异常

## 六、A 层执行件

- `douyin-publish-operator`、`douyin-caption-cover`、`kuaishou-publisher`、`kuaishou-publish-packager`、`embedded-captions` 等 skills 已在库存，直接用不重造。
