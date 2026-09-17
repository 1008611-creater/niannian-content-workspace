#!/usr/bin/env node
/**
 * scripts/doc-sync-check.mjs —— 文档数字不漂移闸门，对应具名契约 S-016。
 *
 * 解决的问题：文档里写死的"数字事实"最容易过期，而且过期了没人发现。
 * 本仓库真实发生过：闸门从 3 道扩到 5 道之后，CONTRIBUTING、提示词库、
 * 实施计划、ADR 0003 四处仍然写着"三道闸门"，验收清单还写着"5 次提交"、
 * "扫描 361 个文本文件"。这类错误人工审查看不出来，因为它"读起来是对的"。
 *
 * 检查两类：
 *   1. 闸门数量一致性 —— 凡是文档里出现「N 道闸门」，N 必须等于
 *      scripts/verify.mjs 里真实注册的闸门数。真实值只有一个来源。
 *   2. 易漂移数字必须显式标注为快照 —— docs/acceptance.md 里的
 *      「N 次提交」「N 个文本文件」「N 次运行」这类会天天变的数字，
 *      必须写成"记录时"快照，否则会被误读成当前值。
 *
 * 退出码：0 = 一致；1 = 有漂移。
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const VERIFY = path.join(ROOT, "scripts", "verify.mjs");

/** 真实值来源：verify.mjs 里 GATES 数组的条目数。 */
function realGateCount() {
  let text;
  try {
    text = fs.readFileSync(VERIFY, "utf8");
  } catch {
    process.stderr.write("[doc-sync-check] 读不到 scripts/verify.mjs，无法确定闸门数量\n");
    process.exit(1);
  }
  const block = text.match(/const\s+GATES\s*=\s*\[([\s\S]*?)\n\];/);
  if (!block) {
    process.stderr.write(
      "[doc-sync-check] 在 scripts/verify.mjs 里找不到 GATES 数组——闸门清单可能被改成了别的形式\n"
    );
    process.exit(1);
  }
  return (block[1].match(/label\s*:/g) || []).length;
}

/** 需要检查的文档范围：本仓库自有工程文档。 */
const DOC_FILES = [
  "README.md",
  "AGENTS.md",
  "CONSTRAINTS.md",
  "CONTRIBUTING.md",
  "docs/INDEX.md",
  "docs/acceptance.md",
  "docs/architecture.md",
  "docs/lifecycle.md",
  "docs/risk-levels.md",
  "docs/runbook.md",
  "docs/implementation-plan.md",
  "docs/review-report.md",
  "docs/prompts/README.md",
  "docs/prompts/01-新项目启动.md",
  "docs/prompts/02-需求规格.md",
  "docs/prompts/03-开发计划.md",
  "docs/prompts/04-实现.md",
  "docs/prompts/05-审查.md",
  "docs/prompts/06-完成前验证.md",
];

/** 易漂移数字：必须写成"记录时"快照，否则会被误读为当前值。 */
const VOLATILE_PATTERNS = [
  { re: /\d+\s*次提交/, note: "提交次数" },
  { re: /\d+\s*次运行/, note: "CI 运行次数" },
  { re: /扫描\s*\d+\s*个文本文件/, note: "扫描文件数" },
];

const SNAPSHOT_MARKER = "记录时";

const problems = [];
const actual = realGateCount();
let checked = 0;

for (const rel of DOC_FILES) {
  const full = path.join(ROOT, rel);
  let text;
  try {
    text = fs.readFileSync(full, "utf8");
  } catch {
    continue;
  }
  checked++;
  const lines = text.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const where = rel + ":" + (i + 1);

    /** 检查 1：闸门数量必须等于真实值。 */
    for (const m of line.matchAll(/(\d+)\s*道闸门/g)) {
      const claimed = Number(m[1]);
      if (claimed !== actual) {
        problems.push({
          where,
          why:
            "写着「" + claimed + " 道闸门」，但 scripts/verify.mjs 实际注册了 " + actual + " 道",
          line,
        });
      }
    }
    for (const m of line.matchAll(/全部通过：(\d+)\/(\d+)\s*道闸门/g)) {
      const claimed = Number(m[1]);
      const total = Number(m[2]);
      if (claimed !== actual || total !== actual) {
        problems.push({
          where,
          why:
            "写着「全部通过：" + claimed + "/" + total + " 道闸门」，实际是 " + actual + "/" + actual,
          line,
        });
      }
    }

    /** 检查 2：易漂移数字必须标注为快照。 */
    if (rel === "docs/acceptance.md") {
      for (const p of VOLATILE_PATTERNS) {
        if (p.re.test(line) && !line.includes(SNAPSHOT_MARKER)) {
          problems.push({
            where,
            why:
              p.note + "是会变的数字，必须写成「" + SNAPSHOT_MARKER + "」快照，否则会被误读成当前值",
            line,
          });
        }
      }
    }
  }
}

if (problems.length === 0) {
  process.stdout.write(
    "[doc-sync-check] 文档数字一致：检查 " + checked + " 个文档，" + actual + " 道闸门的说法全部对得上\n"
  );
  process.exit(0);
}

process.stderr.write(
  "[doc-sync-check] 文档数字已漂移（S-016 违规），共 " + problems.length + " 处\n\n"
);
for (const p of problems) {
  process.stderr.write("  " + p.where + "\n    " + p.why + "\n    > " + p.line.trim() + "\n");
}
process.stderr.write(
  "\n处理方式：把数字改成与真实来源一致。闸门数量的唯一真实来源是 scripts/verify.mjs；\n" +
    "会随时间变化的数字必须标注为「记录时」快照。详见 CONSTRAINTS.md 第十一节。\n"
);
process.exit(1);
