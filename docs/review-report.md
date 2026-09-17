# 独立审查报告

对**本轮工程系统化改动**（分支 `chore/engineering-systemization-v2`）的独立审查记录。
按 `docs/prompts/05-审查.md` 的顺序：功能正确性 → 架构 → 安全 → 性能 → 可维护性 → 测试完整性。

审查日期：2026-09-18

## 审查范围

| 改动 | 内容 |
|---|---|
| 新增 `scripts/encoding-check.mjs` | 编码与换行符完整性闸门（S-015） |
| 新增 `scripts/doc-sync-check.mjs` | 文档数字不漂移闸门（S-016） |
| 修改 `scripts/verify.mjs` | 闸门从 5 道扩到 7 道 |
| 修改 `scripts/new-project.mjs` | 生成器跟随骨架 |
| 修改 `scripts/structure-check.mjs`、`scripts/index-check.mjs` | 清单登记新脚本 |
| 修改 `tests/gates.test.mjs` | 为两个新闸门补反向用例 |
| 修改文档 | `AGENTS.md`、`CONSTRAINTS.md`、`README.md`、`CONTRIBUTING.md`、`docs/` 多处 |
| 新增 ADR 0007 | 记录本次决定 |
| 修复 5 处真实文件损坏 | 见 ADR 0007 的背景节 |

## 发现与处理

| # | 级别 | 问题 | 处理 |
|---|---|---|---|
| 1 | blocking | 生成器产出的新项目引用不存在的 `scripts/encoding-check.mjs`，过不了自己的质量门 | 已修：生成器清单与 `package.json` 同步补齐 |
| 2 | blocking | 5 个文件存在真实编码损坏（含一个无法执行的 `.bat` 入口） | 已修：按权威来源重建，未猜测原文 |
| 3 | important | 文档多处仍写「三道闸门」「五分之五道闸门」 | 已修，并由 S-016 闸门自动阻断复发 |
| 4 | important | 易漂移数字（提交数、扫描文件数、CI 运行数）被写成当前值 | 已修：统一标注「记录时」 |
| 5 | important | ADR 0005 写死「第五道闸门」，新增闸门后即失真 | 已修：改为「最后一道」，不写死序号 |
| 6 | nit | `scripts/index-check.mjs` 有一处多余缩进 | 记录，不阻塞 |
| 7 | praise | 闸门自测能捕获「生成器与骨架脱节」这类静默失败，这是本仓库最有价值的一道闸门 | — |

## blocking 结论

blocking 问题已全部修复，并在 `tests/gates.test.mjs` 中固化为自动化用例，防止复发。

## 未覆盖的部分（诚实声明）

- 领域资料目录（`SOP/`、`03_Multica/`、`knowledge-base/`、`02_MJ自动化/`）只做「无效 UTF-8 + U+FFFD」一层检查，
  不检查 BOM 与 CRLF 风格，避免把历史快照一次性判死。
- 磁盘残留凭据文件未删除，需用户确认。
- S-016 只能校验**阿拉伯数字**写法（`7 道闸门`）。历史叙述若写成中文数字（「三道闸门」）
  不会被拦。这是有意的取舍：把中文数字也纳入会让「描述历史」被误判为「声称当前值」，
  而误报会导致闸门被长期忽略，比漏报更危险。
- MJ 付费出图端到端仍未验证。

_审查：2026-09-18_
