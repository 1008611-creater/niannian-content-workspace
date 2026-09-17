# docs/INDEX.md —— 文档索引与上下文装载

AI 不应一开始就读整个仓库。**按任务读取最小必要上下文。**

## 固定上下文包

任何任务开工前，先读：

```text
AGENTS.md
+ docs/INDEX.md（本文件）
+ 目标模块文档（见下表）
+ 当前任务的规格 / issue
+ docs/acceptance.md 中对应验收项
```

只有在需要时才继续展开 `SOP/`、`knowledge-base/`、`engine/`。

---

## 按任务类型读什么

| 我要做的事 | 必读 | 选读 |
|---|---|---|
| 改规则 / 红线 | `AGENTS.md`、`00_项目控制台\红线与授权规则.md` | `docs/adr/` |
| 改工程流程 | `docs/lifecycle.md`、`docs/risk-levels.md`、`CONSTRAINTS.md` | `.github/pull_request_template.md` |
| 开一个新项目 | `scripts/new-project.mjs`、`docs/lifecycle.md` | `AGENTS.md`、`CONSTRAINTS.md` |
| 需要标准提示词 | `docs/prompts/` | `docs/lifecycle.md` |
| 改架构 | `docs/architecture.md`、`CONSTRAINTS.md` | `docs/adr/` |
| 做出图 / MJ 相关 | `02_MJ自动化\README.md`、`02_MJ自动化\能力文档\` | `docs/acceptance.md` |
| 做 Multica 相关 | `03_Multica\Multica上手包.md`、`03_Multica\README.md` | `SOP\24-多智能体生产体系落地计划.md` |
| 做画布相关 | `画布Agent\README.md`、`画布Agent\当前状态-*.md` | `docs/architecture.md` |
| 做内容生产 | `SOP\18-AI视频生产总路线.md`、`SOP\19-自媒体AI视频生产SOP.md` | `docs/product-spec.md` |
| 看项目现状 | `00_项目控制台\项目状态.yaml` | `00_项目控制台\待确认清单.md` |

---

## 文档清单

### 工程骨架（本目录）

| 文件 | 作用 |
|---|---|
| `product-spec.md` | 产品目标与用户场景 |
| `architecture.md` | 技术架构、分层与依赖方向 |
| `acceptance.md` | 当前版本验收条件 |
| `implementation-plan.md` | 当前任务计划（垂直切片） |
| `lifecycle.md` | 九阶段开发状态机 |
| `risk-levels.md` | L0–L3 变更风险分级 |
| `credential-quarantine-log.md` | 凭据隔离记录（不含密钥内容） |
| `runbook.md` | 运维手册（出事时照着做） |
| `review-report.md` | 独立审查报告（本轮改动的审查结论） |
| `adr/` | 架构决策记录 |

### 工程骨架（仓库根）

| 文件 | 作用 |
|---|---|
| `AGENTS.md` | 项目铁律、红线、授权规则、具名契约 |
| `CONSTRAINTS.md` | 可执行约束（安全/数据/架构/性能/测试） |
| `PROJECT_CONTEXT.md` | 工作区审计结论（技术栈、目录职责、凭据位置、缺口） |
| `CONTRIBUTING.md` | 提交与 PR 操作流程 |
| `.gitattributes` | 统一换行符为 LF，避免"全文件变更"的假 diff |
| `.github/workflows/ci.yml` | CI 质量门（推送与 PR 必过） |
| `.github/pull_request_template.md` | PR 检查清单 |
| `.github/dependabot.yml` | 依赖与 Actions 每周漏洞巡检 |
| `.github/ISSUE_TEMPLATE/` | 缺陷与需求模板（强制写证据与风险等级） |
| `scripts/verify.mjs` | 总质量门，本地与 CI 同一条命令 |
| `scripts/secret-scan.mjs` | 密钥扫描（S-010） |
| `scripts/structure-check.mjs` | 骨架完整性（S-011） |
| `scripts/encoding-check.mjs` | 编码与换行符完整性（S-015） |
| `scripts/doc-sync-check.mjs` | 文档数字不漂移（S-016） |
| `scripts/index-check.mjs` | 索引一致性（S-013） |
| `scripts/adr-check.mjs` | ADR 索引一致性（S-013） |
| `scripts/gate-selftest.mjs` | 闸门自测（S-014） |
| `scripts/disk-credential-audit.mjs` | 磁盘残留凭据盘点（只统计，不回显） |
| `scripts/new-project.mjs` | 把本骨架复制成一个新项目（模板不存第二份，避免过期） |
| `tests/gates.test.mjs` | 闸门反向用例，证明闸门会失败 |
| `docs/prompts/` | 固定提示词库（启动/规格/计划/实现/审查/完成前验证） |

### 项目控制台

| 文件 | 作用 |
|---|---|
| `00_项目控制台\项目章程.md` | 最终目的、路线顺序、第一阶段定义 |
| `00_项目控制台\红线与授权规则.md` | 六条绝对不做 + 授权流程 |
| `00_项目控制台\待确认清单.md` | 需用户本人拍板的事项 |
| `00_项目控制台\关键路径.md` | 各生产目录真实位置 |
| `00_项目控制台\项目状态.yaml` | 当前机器可读状态 |

### 领域文档

| 目录 | 内容 |
|---|---|
| `02_MJ自动化\能力文档\` | MJ 出图能力审计、修复清单、运维手册、台账对账 |
| `SOP\` | 各业务线作业方法论（00 总控、18 视频总路线、19 自媒体、22 转绘等） |
| `knowledge-base\docs\` | 知识库源文档（可检索） |

---

## 权威数据源（不要重复维护）

| 事实 | 唯一权威 |
|---|---|
| 项目状态 | `00_项目控制台\项目状态.yaml` |
| 红线与授权 | `00_项目控制台\红线与授权规则.md` |
| 待拍板事项 | `00_项目控制台\待确认清单.md` |
| MJ 出图台账 | `E:\codex\multica\mj-automation\receipts\mxai-tasks.jsonl` |

_建立：2026-09-17_
