# 核心 Skill 炼化工作区

状态：第一版骨架已建立，原始 Skill 未删除。

## 已确认的业务取舍

- 主线：念念 AI 产品交付、天宫漫剧内容生产、提示词资产沉淀、AI-RPA 控制台、平台内容运营。
- 补强：全流程验收与质量门禁、视频/漫剧生产、图片生成与渠道路由、前端产品质量与上线、API/MCP/鉴权安全、提示词蒸馏与资产管理。
- 暂缓：视频包装和后期特效、文档/PDF/表格、通用协作与路由、其他不确定方向。

## 第一版目标 Skill

| Skill | 默认服务对象 | 状态 |
|---|---|---|
| `sop-core` | 总控 Agent | 已建立 |
| `project-engineering` | 念念 AI / 通用项目 Agent | 已建立 |
| `video-production` | 天宫漫剧 Agent | 已建立 |
| `image-generation-routing` | 图片生产 Agent | 已建立 |
| `web-product-quality` | 念念 AI / 产品质量 Agent | 已建立 |
| `platform-operations` | 平台运营 Agent | 已建立 |
| `integration-safety` | 全部涉及外部系统的 Agent | 已建立 |
| `prompt-asset-ops` | 提示词资产 Agent | 已建立 |
| `data-document-automation` | 暂缓，先不进入默认上下文 | 暂缓 |

## 绑定原则

- 一个 Agent 默认只绑定 1～3 个核心 Skill；
- `sop-core` 只给总控，不和所有业务细节混装；
- `integration-safety` 在涉及 API、MCP、webhook、鉴权或外部提交时绑定；
- 暂缓能力不进入默认 Agent，上线前按需启用；
- 新 Skill 通过真实任务回归后，再禁用旧 Skill；
- 任何删除都必须另行确认。

## 下一步

1. 完善提示词蒸馏与资产管理能力，纳入 `project-engineering` 或单独形成 `prompt-asset-ops`；
2. 为每个核心 Skill 准备一个只读回归任务；
3. 解决 Multica runtime 当前的 502 和 Skill bundle 解析问题；
4. 再创建专用 Agent 和项目，不使用内置 Mika 承担全部业务；
5. 通过连续验证后，才开启一条低频自动化。
