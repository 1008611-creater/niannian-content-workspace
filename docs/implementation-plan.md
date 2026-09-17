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
  `.github/ISSUE_TEMPLATE/`、`.github/dependabot.yml`
- **验证**：YAML 语法有效；PR 模板含用户路径、范围、验证、安全四项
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
- **状态**：待执行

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
