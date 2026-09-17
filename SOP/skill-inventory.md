# Skill 资产盘点（只读）

盘点日期：2026-08-31

## 数量

| 目录 | SKILL.md 数量 |
|---|---:|
| `C:/Users/lsb/.codex/skills` | 204 |
| `C:/Users/lsb/.agents/skills` | 29 |
| `C:/Users/lsb/.workbuddy/skills` | 221 |
| 合计 | 454 |

## 重复与冗余

- 454 个 Skill 文件中只有 263 个不同内容哈希；
- 188 组完全重复内容；
- 379 个文件属于重复组；
- 约 191 个文件是重复副本；
- 同名 Skill 组约 188 组。

结论：当前问题主要不是能力不够，而是重复副本、路由入口过多、领域边界不清和描述入口超预算。

## 建议的炼化目标

第一阶段不删除原始 Skill，只生成以下目标 Skill 的设计和候选清单：

1. `sop-core`：零 token 门禁、决策卡、产物验收、停止条件；
2. `project-engineering`：项目探索、实现、测试、审查、回滚；
3. `video-production`：视频/漫剧/镜头/动作迁移/导出验收；
4. `image-generation-routing`：文生图、图生图、渠道选择、失败降级；
5. `web-product-quality`：前端设计、可访问性、站点审计、部署验收；
6. `data-document-automation`：表格、文档、PDF、报告和数据处理；
7. `platform-operations`：抖音/快手/小红书等平台内容生产、发布前验收；
8. `integration-safety`：MCP、API、鉴权、凭证、审计和外部动作批准。

## 合并原则

- 先保留原件，再做新 Skill；
- 同内容只保留一个逻辑真源；
- 领域总路由器只负责选择，不执行具体工作；
- 原子 Skill 只描述一种可验证能力；
- 每个 Skill 必须写清：适用条件、输入、步骤、产物、验收、停止条件；
- 每个 Agent 默认只挂 1～3 个目标 Skill；
- 旧 Skill 只有在新 Skill 通过真实任务回归后才允许禁用；
- 删除属于最后一步，必须有清单、备份和人工确认。

## 重点合并候选

- HyperFrames 视频族：`hyperframes`、`hyperframes-core`、`hyperframes-animation`、`hyperframes-creative`、`hyperframes-media`、`hyperframes-cli`，以及视频生产/字幕/重剪相关 Skill；
- 前端设计族：`frontend-design`、`impeccable`、`refactoring-ui`、`redesign-skill`、`ux-heuristics`、`web-typography`、`frontend-taste-router`、`ui-ux-pro-max`；
- 图像渠道族：`beecode-image2`、`ikun-image2`、`krill-image2`、`mikoto-gpt-image-2`、`image2-direct`、`image2-skill`、`runninghub-image2-*`、`openlux-image-gen`；
- Agent/协作/路由族：多个 workflow、router、handoff、collaboration Skill，需要只保留一个总路由入口；
- 文档和媒体工具族：先按产物类型归并，不按供应商复制入口。

## 不应合并或删除

- `.codex/skills/.system/` 下的系统 Skill；
- 当前项目明确依赖的专项 Skill；
- 含有重要脚本、模板、凭证边界或不可替代参考资料的 Skill；
- 尚未完成真实回归验证的 Skill。

详细原始机器盘点数据：`skill-inventory.json`。本文件是策略摘要，不代表已经执行删除或禁用。
