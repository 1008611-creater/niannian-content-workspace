#!/usr/bin/env node
/**
 * scripts/adr-check.mjs —— ADR 索引一致性闸门，对应具名契约 S-013。
 *
 * 解决的问题：docs/adr/README.md 的「现有记录」表最容易和实际文件脱节——
 * 写了文件却没建、建了文件却没登记、同一编号出现两行。这类错误人工审查看不出来。
 *
 * 检查三件事：
 *   1. 表里登记的编号，都能在 docs/adr/ 下找到对应文件
 *   2. docs/adr/ 下的编号文件，都在表里登记过
 *   3. 编号不重复（表里不重复，文件里也不重复）
 *
 * 退出码：0 = 一致；1 = 不一致。
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const ADR_DIR = path.join(ROOT, "docs", "adr");
const README = path.join(ADR_DIR, "README.md");

let readme;
try {
  readme = fs.readFileSync(README, "utf8");
} catch {
  process.stderr.write("[adr-check] 读不到 docs/adr/README.md\n");
  process.exit(1);
}

let files;
try {
  files = fs
    .readdirSync(ADR_DIR, { withFileTypes: true })
    .filter((e) => e.isFile() && /^(\d{4})-.+\.md$/.test(e.name))
    .map((e) => ({ name: e.name, id: e.name.slice(0, 4) }));
} catch {
  process.stderr.write("[adr-check] 读不到 docs/adr/ 目录\n");
  process.exit(1);
}

/** 表行形如：| 0001 | 标题 | 生效 | */
const listed = [];
const seen = new Map();
for (const line of readme.split(/\r?\n/)) {
  const m = line.match(/^\|\s*(\d{4})\s*\|\s*([^|]+?)\s*\|/);
  if (!m) continue;
  const id = m[1];
  const title = m[2];
  if (seen.has(id)) {
    listed.push({ id, title, duplicate: true });
  } else {
    seen.set(id, title);
    listed.push({ id, title, duplicate: false });
  }
}

const problems = [];

const dupIds = listed.filter((r) => r.duplicate).map((r) => r.id);
if (dupIds.length) {
  problems.push("索引表里编号重复：" + [...new Set(dupIds)].join("、"));
}

const fileIds = new Set(files.map((f) => f.id));
const listedIds = new Set(listed.map((r) => r.id));

for (const id of listedIds) {
  if (!fileIds.has(id)) problems.push("索引表登记了 " + id + "，但 docs/adr/ 下没有对应文件");
}
for (const id of fileIds) {
  if (!listedIds.has(id)) problems.push("docs/adr/ 下有 " + id + "，但没有写进索引表");
}

const dupFiles = files.map((f) => f.id).filter((id, i, arr) => arr.indexOf(id) !== i);
if (dupFiles.length) {
  problems.push("docs/adr/ 下编号重复：" + [...new Set(dupFiles)].join("、"));
}

/** 每篇 ADR 必须有状态、日期两行，防止空壳。 */
for (const f of files) {
  const text = fs.readFileSync(path.join(ADR_DIR, f.name), "utf8");
  if (!/^-\s*状态[：:]/m.test(text)) problems.push(f.name + " 缺「状态」行");
  if (!/^-\s*日期[：:]/m.test(text)) problems.push(f.name + " 缺「日期」行");
}

if (problems.length === 0) {
  process.stdout.write(
    "[adr-check] ADR 索引一致：" + files.length + " 篇决策记录，编号无重复、无缺登记\n"
  );
  process.exit(0);
}

process.stderr.write("[adr-check] ADR 索引与实体不一致（S-013 违规）\n\n");
for (const p of problems) process.stderr.write("  - " + p + "\n");
process.stderr.write("\n修 docs/adr/README.md 或补文件，两边必须对得上。\n");
process.exit(1);
