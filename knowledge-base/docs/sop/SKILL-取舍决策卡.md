# Skill 取舍决策卡

日期：2026-08-31

## 先给结论

老大不需要逐个审核 454 个 Skill，只需要决定三件事：

1. 哪些业务是未来 30 天主线；
2. 哪些能力必须重点补强；
3. 哪些方向可以暂缓。

其余重复、低价值和过期入口，由我按规则合并、压缩和隔离；原始文件先不删除。

## 当前资产事实

- 扫描到 454 个 `SKILL.md`；
- 263 个不同内容；
- 188 组完全重复内容；
- 379 个文件属于重复组；
- 约 191 个重复副本；
- 当前单一 Agent 不适合挂载全部 Skill。

## 推荐保留的核心能力簇

| 编号 | 目标 Skill | 默认决策 | 说明 |
|---|---|---|---|
| A | `sop-core` | 保留并补强 | 每日决策、零 token 门禁、产物验收、停止条件 |
| B | `project-engineering` | 保留并补强 | 项目分析、实现、测试、审查、回滚 |
| C | `video-production` | 保留并补强 | 天宫漫剧、视频、镜头、动作迁移、导出验收 |
| D | `image-generation-routing` | 保留并补强 | 图像意图路由、视觉模型、渠道降级、成品验收 |
| E | `web-product-quality` | 保留并补强 | 前端、站点审计、鉴权、安全响应头、部署验收 |
| F | `integration-safety` | 保留并补强 | API、MCP、权限、凭证、审计、外部动作批准 |
| G | `data-document-automation` | 建议保留 | 表格、文档、PDF、报告和结构化数据 |
| H | `platform-operations` | 待老大决定 | 抖音、快手、小红书等内容生产、发布前检查 |

## 我建议直接按规则处理的内容

以下不需要老大逐个挑：

- 完全重复的副本：只保留一个逻辑真源，其余先标记为副本；
- 同一能力的供应商入口：合并为“意图路由 + 渠道适配”；
- 过期版本、快照、验证副本：归入 archive，不进默认上下文；
- 只会转发、没有验收标准的路由器：并入对应核心 Skill；
- 没有实际项目依赖、没有脚本/模板/参考价值的 Skill：列入暂缓；
- 系统保留目录 `.codex/skills/.system/`：不动。

## 重点合并候选

### 视频生产

合并候选：`hyperframes`、`hyperframes-core`、`hyperframes-animation`、`hyperframes-creative`、`hyperframes-media`、`hyperframes-cli`、`embedded-captions`、`motion-graphics`、`pr-to-video`、`product-launch-video`、`remotion-to-hyperframes`、`talking-head-recut`、`website-to-video`。

目标：一个总入口负责判断任务类型，下面保留少量原子步骤，不让十几个 Skill 同时抢路由。

### 前端和产品质量

合并候选：`frontend-design`、`impeccable`、`refactoring-ui`、`redesign-skill`、`ux-heuristics`、`web-typography`、`frontend-taste-router`、`ui-ux-pro-max`。

目标：统一为“产品质量”能力，区分设计、可用性、安全和发布验收。

### 图片生产

合并候选：`beecode-image2`、`ikun-image2`、`krill-image2`、`mikoto-gpt-image-2`、`image2-direct`、`image2-skill`、`runninghub-image2-*`、`openlux-image-gen`。

目标：先识别用户要文生图还是图生图，再根据视觉能力和渠道健康度选择 provider。

## 需要老大拍板的最少问题

### 1. 未来 30 天主线（可多选）

- 念念 AI 产品交付
- 天宫漫剧内容生产
- 提示词资产沉淀
- AI-RPA 控制台
- 平台内容运营

### 2. 最需要补强的能力（可多选）

- 全流程验收与质量门禁
- 视频/漫剧生产
- 图片生成与渠道路由
- 前端产品质量与上线
- API/MCP/鉴权安全
- 提示词蒸馏与资产管理

### 3. 暂时可以压缩或隐藏的方向（可多选）

- 平台发布和运营
- 视频包装和后期特效
- 文档/PDF/表格
- 通用协作与路由
- 其他暂不确定方向

## 已收到老大决策

```text
主线：1、2、3、4、5（全部五条业务线）
补强：1、2、3、4、5、6（全部六类能力）
暂缓：2、3、4、5（视频后期、文档/PDF/表格、通用协作/路由、其他不确定方向）
```

解释：主线全部保留，表示五条业务线都要服务；补强全部选择，表示质量门禁、视频、图片、前端、安全、提示词都要进入核心建设；暂缓项优先压缩默认上下文，不代表删除，之后仍可按需启用。

## 执行策略

按这个选择自动完成：

1. 先把全部重复内容做逻辑去重；
2. 将主线业务分别绑定到专用 Agent；
3. 优先补强验收、视频、图片、前端、安全和提示词资产能力；
4. 将暂缓方向放入按需 Skill，不进入默认 Agent 上下文；
5. 新 Skill 通过真实任务回归后，再安全隔离旧 Skill；
6. 全程保留原文件、清单和回滚路径，不直接删除。
