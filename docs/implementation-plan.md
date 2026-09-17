# 当前实施计划

规则：按**垂直切片**拆任务，不按文件夹拆。每个任务改 2 到 5 个文件，
有明确输入输出和独立验证命令，标注依赖与风险级别。

最后更新：2026-09-17

---

## 本批目标

把「只有规则集合」补成「可执行的工程骨架」，并把工作区推上 GitHub，
使后续所有开发都有统一流程与质量门。

对应验收：`docs/acceptance.md` 第一节 A1 到 A12。

---

## 任务切片

### T1 安全闸门（L3）

- **输入**：工作区审计结果
- **改动**：`engine/apilio_img.py`、`engine/apilio_img2.py`、`engine/apilio_imgtest.py`
- **内容**：移除硬编码密钥，改为环境变量读取，缺失即明确退出
- **验证**：语法检查通过；全仓密钥扫描无该密钥残留
- **状态**：已完成

### T2 凭据隔离（L3）

- **输入**：含明文 token 的 Multica 备份文件
- **改动**：移出工作区到隔离区；登记隔离记录
- **验证**：工作区内该文件不存在；隔离区文件存在
- **状态**：已完成

### T3 铁律与约束（L1）

- **输入**：`项目章程.md`、`红线与授权规则.md`、参考思路
- **产物**：`AGENTS.md`、`CONSTRAINTS.md`
- **验证**：两文件存在，且覆盖六条红线、三条具名契约、八类约束
- **状态**：已完成

### T4 文档骨架（L1）

- **输入**：项目章程、项目状态、参考思路
- **产物**：`docs/INDEX.md`、`docs/product-spec.md`、`docs/architecture.md`、
  `docs/lifecycle.md`、`docs/risk-levels.md`、`docs/acceptance.md`、
  `docs/implementation-plan.md`、`docs/adr/`
- **验证**：文件齐全，`docs/INDEX.md` 能指向每一个
- **状态**：已完成

### T5 统一质量门（L2）

- **输入**：本工作区无测试基础设施的现状
- **产物**：`scripts/verify.mjs`、`scripts/secret-scan.mjs`、
  `scripts/structure-check.mjs`、更新 `package.json`
- **验证**：`npm run verify` 返回 0；故意注入假密钥时扫描返回非 0
- **状态**：已完成

### T6 CI 与协作模板（L2）

- **产物**：`.github/workflows/ci.yml`、`.github/pull_request_template.md`、
  `.github/ISSUE_TEMPLATE/`（缺陷、需求、config）、`.github/dependabot.yml`
- **验证**：YAML 语法有效；PR 模板含用户路径、范围、验证、安全四项；
  Issue 模板强制填写真实证据与风险等级
- **状态**：已完成

### T7 仓库边界（L3）

- **输入**：工作区体积审计（3.7 GB，含大量生成物与密钥）
- **产物**：`.gitignore`
- **内容**：排除生成物、归档、其他项目、内嵌仓库、凭据目录
- **验证**：`git status` 不出现被排除目录；`git check-ignore` 逐条命中
- **状态**：已完成

### T8 上云（L2）

- **输入**：T1 到 T7 全部通过
- **内容**：`git init`、首次提交、创建 GitHub 仓库、推送
- **验证**：仓库 URL 可打开；推送内容不含密钥
- **状态**：已完成
- **结果**：仓库 https://github.com/1008611-creater/niannian-content-workspace（private）；
  首次提交 `5084f1c`（319 个文件）；CI 运行 `35178403296` 结论 success（28 秒）

### T9 索引一致性闸门（L2）

- **输入**：`docs/INDEX.md` 里的路径会随文件改名而漂移，无人发现
- **产物**：`scripts/index-check.mjs`，挂入 `npm run verify`
- **验证**：索引指向不存在的文件时返回非 0；骨架文件漏登记时返回非 0
- **状态**：已完成

### T10 可复制工程模板（L2）

- **输入**：参考思路建议抽出 `project-template/`，但静态模板会随时间过期
- **产物**：`scripts/new-project.mjs` + `templates/project-doc-stubs/`
- **内容**：从本仓库**活着的**骨架直接生成新项目，模板只有一处权威；
  项目专属文档（规格/架构/验收/计划）生成明确的「待填写」空壳
- **验证**：在临时目录生成新项目，其 `npm run verify` 全绿
- **状态**：已完成

### T11 标准提示词库（L1）

- **输入**：参考思路给出的六段提示词散落在文档里，无固定入口
- **产物**：`docs/prompts/`（README + 六个提示词文件）
- **内容**：新项目启动、需求规格、开发计划、实现、审查、完成前验证
- **验证**：`docs/INDEX.md` 可索引到；每个提示词标注适用阶段与完成条件
- **状态**：已完成

### T12 闸门自证（L2）

- **输入**：闸门全绿但无法证明「违规时会失败」，扫描器正则写错会静默失效
- **产物**：`tests/gates.test.mjs`、`scripts/gate-selftest.mjs`
- **内容**：每道闸门配反向用例；自测作为最后一道闸门进入 `npm run verify`
- **验证**：13 条用例全绿，含「植入明文密钥必须失败」「不回显完整密钥」
- **决策记录**：`docs/adr/0005-gates-must-prove-they-fail.md`
- **状态**：已完成

### T13 ADR 索引闸门（L2）

- **输入**：`docs/adr/README.md` 的索引表出现重复行，无人发现
- **产物**：`scripts/adr-check.mjs`
- **内容**：校验索引表与 ADR 文件双向一一对应、编号不重复、每篇有状态与日期行
- **验证**：删掉重复行后全绿；人为制造漏登记时返回非 0
- **状态**：已完成

### T14 磁盘凭据盘点（L3）

- **输入**：文档里的残留凭据清单是概括写法，数字与实际不符
- **产物**：`scripts/disk-credential-audit.mjs`
- **内容**：只统计不回显，覆盖 `outputs/`、`SOP/multica-workspaces/`、`.workbuddy/`、`99_归档_临时/`
- **验证**：实测四个区域共 37 个文件；`git ls-files` 与 `git log --all` 对这些目录命中数为 0
- **状态**：已完成

### T15 运维手册（L1）

- **输入**：故障处理知识散落在多个文档，出事时找不到
- **产物**：`docs/runbook.md`
- **内容**：开工前检查、故障排查、密钥处置、质量门失败处理、回滚、发布与付费边界
- **验证**：`docs/INDEX.md` 可索引到
- **状态**：已完成

### T16 生成器跟随骨架（L2）

- **输入**：新增闸门后，生成器产出的新项目过不了自己的质量门
- **产物**：`scripts/new-project.mjs`、`templates/project-doc-stubs/runbook.md`、
  `templates/project-doc-stubs/credential-quarantine-log.md`
- **内容**：生成器同步产出新脚本与文档空壳；ADR 索引按实际生成内容产出，不照抄
- **验证**：生成到临时目录后 `npm run verify` 全绿；该检查已固化为自动化用例
- **状态**：已完成

### T17 编码与换行符完整性闸门（L2）

- **输入**：扫描发现 5 个文件存在真实编码损坏（含一个无法双击运行的 `.bat` 入口），
  而当时没有任何闸门会因此失败——文件能打开、能提交，但内容是错的
- **产物**：`scripts/encoding-check.mjs`
- **内容**：全仓库检查无效 UTF-8 与 U+FFFD；自有工程范围再加 BOM 与 CRLF 规则；
  `--fix` 只修「不丢信息」的问题（BOM、CRLF），已丢失内容只报告不猜测
- **验证**：5 处损坏修复后闸门全绿；反向用例证明 CRLF 与 U+FFFD 都会让它失败
- **状态**：已完成

### T18 文档数字不漂移闸门（L2）

- **输入**：闸门从 3 道扩到 5 道后，四处文档仍写「三道闸门」，验收清单还写着旧的提交数与文件数
- **产物**：`scripts/doc-sync-check.mjs`
- **内容**：闸门数量的唯一真实来源是 `scripts/verify.mjs` 的 `GATES` 数组；
  会随时间变化的数字（提交数、扫描文件数、CI 运行数）必须标注「记录时」
- **验证**：反向用例证明「写错闸门数」与「易漂移数字未标注」都会失败
- **状态**：已完成

### T19 生成器与骨架同步（L2）

- **输入**：T17/T18 新增闸门后，生成器产出的新项目引用不存在的脚本，过不了自己的质量门
- **产物**：`scripts/new-project.mjs`、`scripts/structure-check.mjs`、`scripts/index-check.mjs`、
  `templates/project-doc-stubs/runbook.md`、`tests/gates.test.mjs`
- **内容**：新脚本进入生成器清单与 `package.json`；骨架清单与索引登记同步；
  模板运维手册补上两道新闸门的失败处理；生成器自检用例保留
- **验证**：生成到临时目录后 `npm run verify` 全绿（该检查已固化为自动化用例）
- **状态**：已完成

### T20 审计与审查产出（L1）

- **输入**：`docs/prompts/01` 要求的 `PROJECT_CONTEXT.md` 从未产出；审查报告缺失
- **产物**：`PROJECT_CONTEXT.md`、`docs/review-report.md`、`docs/adr/0007`
- **内容**：记录技术栈、目录职责、现有测试、凭据位置、质量门缺口；
  按 `docs/prompts/05` 的顺序给出独立审查结论
- **验证**：两份文件被 `docs/INDEX.md` 索引，`npm run verify` 全绿
- **状态**：已完成

---

## 依赖关系

```text
T1 ─┐
T2 ─┼─► T7 ─► T8
T3 ─┤
T4 ─┤
T5 ─┤
T6 ─┘
```

T1、T2 是安全前置，必须先于 T8。T8 前必须重跑 `npm run verify`。

---

## 下一批（本批完成后）

1. 接 MJ 稳定产出验收（`docs/acceptance.md` 第二节 B1 到 B6）
2. 唤醒 Multica 阶段 0
3. 天宫漫剧重启

_建立：2026-09-17_
