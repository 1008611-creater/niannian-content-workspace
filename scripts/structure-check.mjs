#!/usr/bin/env node
/**
 * scripts/structure-check.mjs —— 工程骨架完整性闸门，对应具名契约 S-011。
 *
 * 检查的是"骨架文件是否存在且非空"，不检查内容质量。
 * 退出码：0 = 骨架完整；1 = 缺件。
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

/** 必需文件：缺失即阻断。 */
const REQUIRED_FILES = [
  { file: "AGENTS.md", why: "项目铁律与红线" },
  { file: "CONSTRAINTS.md", why: "工程约束" },
  { file: "README.md", why: "入口说明" },
  { file: "CONTRIBUTING.md", why: "贡献与协作规范" },
  { file: ".gitattributes", why: "换行符归一化" },
  { file: "docs/INDEX.md", why: "上下文装载索引" },
  { file: "docs/product-spec.md", why: "产品定义" },
  { file: "docs/architecture.md", why: "架构边界" },
  { file: "docs/lifecycle.md", why: "生命周期状态机" },
  { file: "docs/risk-levels.md", why: "变更风险分级" },
  { file: "docs/acceptance.md", why: "验收标准" },
  { file: "docs/implementation-plan.md", why: "实施计划" },
  { file: "docs/adr/README.md", why: "架构决策记录索引" },
  { file: ".github/pull_request_template.md", why: "PR 检查模板" },
  { file: ".github/workflows/ci.yml", why: "CI 质量门" },
  { file: ".github/dependabot.yml", why: "依赖漏洞巡检" },
  { file: ".github/ISSUE_TEMPLATE/bug_report.yml", why: "缺陷报告模板" },
  { file: ".github/ISSUE_TEMPLATE/feature_request.yml", why: "需求模板" },
  { file: "scripts/secret-scan.mjs", why: "密钥扫描闸门" },
  { file: "scripts/index-check.mjs", why: "索引一致性闸门" },
  { file: "scripts/encoding-check.mjs", why: "编码与换行符完整性闸门" },
  { file: "scripts/adr-check.mjs", why: "ADR 索引一致性闸门" },
  { file: "scripts/doc-sync-check.mjs", why: "文档数字不漂移闸门" },
  { file: "scripts/gate-selftest.mjs", why: "闸门自测闸门" },
  { file: "scripts/disk-credential-audit.mjs", why: "磁盘凭据盘点" },
  { file: "scripts/new-project.mjs", why: "新项目骨架生成器" },
  { file: "scripts/verify.mjs", why: "总质量门" },
  { file: "tests/gates.test.mjs", why: "闸门反向用例" },
  { file: "docs/runbook.md", why: "运维手册" },
];

/** 必需目录。 */
const REQUIRED_DIRS = [
  { dir: "docs/adr", why: "架构决策记录" },
  { dir: "scripts", why: "工程脚本" },
  { dir: ".github/workflows", why: "CI 工作流" },
];

/** ADR 至少要有这些篇数，防止只有空目录。 */
const MIN_ADR_COUNT = 2;

const problems = [];

for (const item of REQUIRED_DIRS) {
  const full = path.join(ROOT, item.dir);
  let stat;
  try {
    stat = fs.statSync(full);
  } catch {
    problems.push(`缺目录：${item.dir}（${item.why}）`);
    continue;
  }
  if (!stat.isDirectory()) problems.push(`不是目录：${item.dir}（${item.why}）`);
}

for (const item of REQUIRED_FILES) {
  const full = path.join(ROOT, item.file);
  let stat;
  try {
    stat = fs.statSync(full);
  } catch {
    problems.push(`缺文件：${item.file}（${item.why}）`);
    continue;
  }
  if (!stat.isFile()) {
    problems.push(`不是文件：${item.file}（${item.why}）`);
    continue;
  }
  if (stat.size < 32) {
    problems.push(`内容过短（疑似占位）：${item.file}（${item.why}）`);
  }
}

const adrDir = path.join(ROOT, "docs", "adr");
let adrCount = 0;
try {
  adrCount = fs
    .readdirSync(adrDir, { withFileTypes: true })
    .filter((e) => e.isFile() && /^\d{4}-.+\.md$/.test(e.name)).length;
} catch {
  adrCount = 0;
}
if (adrCount < MIN_ADR_COUNT) {
  problems.push(`docs/adr/ 至少需要 ${MIN_ADR_COUNT} 篇编号决策记录，当前 ${adrCount} 篇`);
}

/** 防呆：不允许在根目录堆积临时探针文件。 */
const strayPrefixes = ["__probe", "__patchtest", "__cjk", "__f", "__r_", "__s", "__t_", "__u_", "__v", "__w_", "__x_", "__y", "__z", "__q", "__b", "__c", "__stdin", "__env"];
let strays = [];
try {
  strays = fs
    .readdirSync(ROOT, { withFileTypes: true })
    .filter((e) => e.isFile() && strayPrefixes.some((p) => e.name.startsWith(p)))
    .map((e) => e.name);
} catch {
  strays = [];
}
if (strays.length > 0) {
  problems.push(`根目录存在临时探针文件，需删除：${strays.join(", ")}`);
}

if (problems.length === 0) {
  process.stdout.write(
    `[structure-check] 骨架完整：${REQUIRED_FILES.length} 个必备文件 + ${adrCount} 篇 ADR\n`
  );
  process.exit(0);
}

process.stderr.write(`[structure-check] 发现 ${problems.length} 处骨架问题\n\n`);
for (const p of problems) process.stderr.write("  - " + p + "\n");
process.stderr.write("\n补齐后再提交。详见 docs/INDEX.md。\n");
process.exit(1);
