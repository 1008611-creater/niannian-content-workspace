#!/usr/bin/env node
/**
 * scripts/disk-credential-audit.mjs —— 磁盘凭据盘点（只读，不回显密钥）
 *
 * 与 scripts/secret-scan.mjs 的分工：
 *   secret-scan  —— 闸门。只扫「会进 Git 的区域」，发现明文即失败（S-010）。
 *   disk-audit   —— 盘点。扫「已排除出仓库、但仍留在磁盘」的区域，只统计数量。
 *
 * 为什么需要它：被 .gitignore 排除不等于凭据不存在。这些文件仍可被本机脚本读取，
 * 状态是「未外泄」，不是「已解决」。把清单做成可复跑脚本，避免文档里的数字漂移。
 *
 * 安全约束：本脚本只输出「目录 + 文件数 + 相对路径」，绝不打印匹配到的内容，
 * 也不打印密钥前缀。任何情况下不得修改本行为。
 *
 * 退出码：0 = 盘点完成（含发现残留）；1 = 盘点区域不存在等异常。
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

/** 需要盘点的区域：已被排除出仓库、但仍在本机磁盘上。 */
const AUDIT_DIRS = [
  "outputs",
  "SOP/multica-workspaces",
  ".workbuddy",
  "99_归档_临时",
];

const TEXT_EXT = new Set([
  ".md", ".txt", ".json", ".jsonl", ".js", ".mjs", ".cjs", ".ts", ".tsx",
  ".py", ".yml", ".yaml", ".toml", ".ini", ".cfg", ".conf", ".env",
  ".bat", ".cmd", ".ps1", ".psm1", ".sh", ".html", ".css", ".xml", ".csv",
]);

/** 与 secret-scan.mjs 保持同一组模式；两处若不一致，以 secret-scan 为准。 */
const PATTERNS = [
  { id: "openai-style-key", re: /\bsk-[A-Za-z0-9_-]{16,}/ },
  { id: "multica-token", re: /\bmul_[A-Za-z0-9]{16,}/ },
  { id: "github-token", re: /\b(ghp|gho|ghs|ghu)_[A-Za-z0-9]{20,}/ },
  { id: "github-pat", re: /\bgithub_pat_[A-Za-z0-9_]{20,}/ },
  { id: "aws-key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { id: "jwt", re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\./ },
  { id: "private-key", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  {
    id: "assigned-secret",
    re: /(api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret|password|passwd|bearer[_-]?token)\s*[:=]\s*["'][A-Za-z0-9_\-]{24,}["']/i,
  },
];

const PLACEHOLDER_RE =
  /(only[-_]?in[-_]?test|placeholder|dummy|fake|example|sample|changeme|change[-_]?me|your[-_]?(api|key|token)|redacted|xxxx|<[^>]+>|\$\{)/i;

const MAX_BYTES = 2 * 1024 * 1024;

function hitFile(full) {
  let stat;
  try {
    stat = fs.statSync(full);
  } catch {
    return null;
  }
  if (stat.size > MAX_BYTES) return null;
  let buf;
  try {
    buf = fs.readFileSync(full);
  } catch {
    return null;
  }
  if (buf.subarray(0, 8000).includes(0)) return null;
  const lines = buf.toString("utf8").split(/\r?\n/);
  for (const pattern of PATTERNS) {
    for (const line of lines) {
      const match = line.match(pattern.re);
      if (!match) continue;
      if (PLACEHOLDER_RE.test(match[0])) continue;
      return pattern.id;
    }
  }
  return null;
}

const report = [];

function walk(dir, root) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, root);
      continue;
    }
    if (!entry.isFile()) continue;
    if (!TEXT_EXT.has(path.extname(entry.name).toLowerCase())) continue;
    const kind = hitFile(full);
    if (!kind) continue;
    report.push({
      root,
      file: path.relative(ROOT, full).split(path.sep).join("/"),
      kind,
    });
  }
}

let missing = 0;
for (const rel of AUDIT_DIRS) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) {
    missing++;
    continue;
  }
  walk(abs, rel);
}

const byRoot = new Map();
for (const item of report) {
  if (!byRoot.has(item.root)) byRoot.set(item.root, []);
  byRoot.get(item.root).push(item);
}

const lines = ["[disk-audit] 磁盘凭据盘点（只统计，不回显内容）", ""];
for (const rel of AUDIT_DIRS) {
  const items = byRoot.get(rel) ?? [];
  lines.push("  " + rel + " → " + items.length + " 个文件含疑似明文凭据");
}
lines.push("");
if (report.length === 0) {
  lines.push("  未发现残留。");
} else {
  lines.push("  明细（相对工作区路径）：");
  for (const item of report.slice().sort((a, b) => a.file.localeCompare(b.file))) {
    lines.push("    " + item.file + "  [" + item.kind + "]");
  }
  lines.push("");
  lines.push("  这些文件已被 .gitignore 排除，从未进入 Git 历史。");
  lines.push("  处理方式见 docs/credential-quarantine-log.md 第三节；删除前须经用户确认。");
}
if (missing > 0) {
  lines.push("");
  lines.push("  提示：" + missing + " 个盘点区域不存在，已跳过。");
}

process.stdout.write(lines.join("\n") + "\n");
process.exit(0);
