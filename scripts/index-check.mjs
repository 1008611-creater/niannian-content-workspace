#!/usr/bin/env node
/**
 * scripts/index-check.mjs —— 索引一致性闸门，对应具名契约 S-013。
 *
 * 解决的问题：文档索引最容易漂移。docs/INDEX.md 里写了一个文件，
 * 文件被改名或删掉之后没人发现，AI 下次就照着不存在的路径去找。
 *
 * 做法：只校验"工程骨架"范围内的路径（docs/、scripts/、.github/ 与根文件），
 * 因为这些文件必须随仓库存在。业务目录（如 01_画布与验收）可能被 .gitignore
 * 排除，不在此闸门职责内，避免 CI 误报。
 *
 * 退出码：0 = 索引与实体一致；1 = 有路径对不上。
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const INDEX_FILE = path.join(ROOT, "docs", "INDEX.md");

const SKELETON_PREFIXES = ["docs/", "scripts/", "tests/", ".github/"];
const SKELETON_ROOT_FILES = new Set([
  "AGENTS.md",
  "CONSTRAINTS.md",
  ".gitattributes",
  "README.md",
  "CONTRIBUTING.md",
  "package.json",
]);

/** 索引里允许出现但不需要存在的示意路径。 */
const IGNORE = new Set([
  "docs/INDEX.md", // 自引用
]);

let text;
try {
  text = fs.readFileSync(INDEX_FILE, "utf8");
} catch {
  process.stderr.write("[index-check] 读不到 docs/INDEX.md，无法校验索引\n");
  process.exit(1);
}

/** 抓取反引号里的路径写法，兼容 Windows 反斜杠。 */
const referenced = new Set();
for (const match of text.matchAll(/`([^`\n]+)`/g)) {
  const raw = match[1].trim().replace(/\\/g, "/");
  if (!raw || raw.includes("*") || raw.includes(" ")) continue;
  if (SKELETON_PREFIXES.some((p) => raw.startsWith(p)) || SKELETON_ROOT_FILES.has(raw)) {
    referenced.add(raw);
  }
}

const missing = [];
for (const rel of referenced) {
  if (IGNORE.has(rel)) continue;
  if (!fs.existsSync(path.join(ROOT, rel))) missing.push(rel);
}

/** 反向检查：骨架必备文件是否都写进了索引，防止"文件存在但没人知道"。 */
const SHOULD_BE_INDEXED = [
  "AGENTS.md",
  "CONSTRAINTS.md",
  "docs/lifecycle.md",
  "docs/risk-levels.md",
  "docs/acceptance.md",
  "docs/implementation-plan.md",
  "docs/credential-quarantine-log.md",
  "docs/runbook.md",
  "scripts/verify.mjs",
  "scripts/secret-scan.mjs",
  "scripts/structure-check.mjs",
  "scripts/encoding-check.mjs",
  "scripts/index-check.mjs",
  "scripts/doc-sync-check.mjs",
  "scripts/adr-check.mjs",
  "scripts/gate-selftest.mjs",
  "scripts/disk-credential-audit.mjs",
  "scripts/new-project.mjs",
  "tests/gates.test.mjs",
  ".github/workflows/ci.yml",
  ".github/pull_request_template.md",
  ".github/dependabot.yml",
];
/**
 * 索引里允许用短名（如 `implementation-plan.md`）列出同目录文件，
 * 因此只要全路径或文件名任一出现即算已登记。
 */
const unlisted = SHOULD_BE_INDEXED.filter((rel) => {
  if (text.includes(rel)) return false;
  return !text.includes(path.basename(rel));
});

const problems = [];
if (missing.length) problems.push("索引指向了不存在的文件：" + missing.join("、"));
if (unlisted.length) problems.push("骨架文件没有写进索引：" + unlisted.join("、"));

if (problems.length === 0) {
  process.stdout.write(
    "[index-check] 索引一致：" + referenced.size + " 条骨架路径全部命中\n"
  );
  process.exit(0);
}

  process.stderr.write("[index-check] 索引与实体不一致（S-013 违规）\n\n");
for (const p of problems) process.stderr.write("  - " + p + "\n");
process.stderr.write("\n修 docs/INDEX.md 或补文件，两边必须对得上。\n");
process.exit(1);
