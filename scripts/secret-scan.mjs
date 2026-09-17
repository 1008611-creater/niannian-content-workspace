#!/usr/bin/env node
/**
 * scripts/secret-scan.mjs —— 密钥扫描闸门，对应具名契约 S-010。
 *
 * 退出码：0 = 干净；1 = 发现疑似明文凭据。
 *
 * 本文件自身必须包含模式字面量，因此被排除在扫描范围之外，
 * 这一点已在 docs/adr/0002-credentials-out-of-workspace.md 中记录。
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

/** 体积巨大或明确属于产线外部的目录，不参与扫描。 */
const SKIP_DIRS = new Set([
  ".git", "node_modules", ".venv", "venv", "__pycache__", ".vercel", ".next",
  "dist", "build", "logs", "run",
  "outputs", "99_归档_临时", "08_其他项目", "01_画布与验收",
  ".workbuddy", ".chrome-canvas", "canvas-agent", "_garden-skills", "_h3easy-src",
  "multica-workspaces", "site",
]);

const TEXT_EXT = new Set([
  ".md", ".txt", ".json", ".jsonl", ".js", ".mjs", ".cjs", ".ts", ".tsx",
  ".py", ".yml", ".yaml", ".toml", ".ini", ".cfg", ".conf", ".env",
  ".bat", ".cmd", ".ps1", ".psm1", ".sh", ".html", ".css", ".xml", ".csv",
]);

const SKIP_FILES = new Set([
  "scripts/secret-scan.mjs",
  "package-lock.json",
]);

/** 文档中描述"凭据"这一概念本身是允许的，只要不含真实值。 */
const ALLOWLIST = [
  { file: "docs/adr/0002-credentials-out-of-workspace.md", reason: "记录凭据类型，不含真实值" },
  { file: "docs/acceptance.md", reason: "验收清单描述，不含真实值" },
  { file: "CONSTRAINTS.md", reason: "约束条款描述，不含真实值" },
  { file: "AGENTS.md", reason: "红线条款描述，不含真实值" },
];

const MAX_BYTES = 2 * 1024 * 1024;

const PATTERNS = [
  { id: "openai-style-key", note: "OpenAI 风格密钥", re: /\bsk-[A-Za-z0-9_-]{16,}/ },
  { id: "multica-token", note: "Multica 访问令牌", re: /\bmul_[A-Za-z0-9]{16,}/ },
  { id: "github-token", note: "GitHub 令牌", re: /\b(ghp|gho|ghs|ghu)_[A-Za-z0-9]{20,}/ },
  { id: "github-pat", note: "GitHub 细粒度令牌", re: /\bgithub_pat_[A-Za-z0-9_]{20,}/ },
  { id: "aws-key", note: "AWS Access Key", re: /\bAKIA[0-9A-Z]{16}\b/ },
  { id: "jwt", note: "JWT", re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\./ },
  { id: "private-key", note: "私钥文件内容", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  {
    id: "assigned-secret",
    note: "被赋值的疑似密钥",
    re: /(api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret|password|passwd|bearer[_-]?token)\s*[:=]\s*["'][A-Za-z0-9_\-]{24,}["']/i,
  },
];

/**
 * 占位符识别：测试夹具里常写 'configured-xxx-key-only-in-test' 这类假值。
 * 没有这层过滤，真问题会被误报淹没。
 */
const PLACEHOLDER_RE =
  /(only[-_]?in[-_]?test|placeholder|dummy|fake|example|sample|changeme|change[-_]?me|your[-_]?(api|key|token)|redacted|xxxx|<[^>]+>|\$\{)/i;

function isPlaceholder(value) {
  return PLACEHOLDER_RE.test(value);
}

function redact(value) {
  return value.slice(0, 6) + "…<redacted:" + value.length + ">";
}

function isBinary(buf) {
  return buf.subarray(0, 8000).includes(0);
}

const findings = [];
let scanned = 0;

function walk(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(ROOT, full).split(path.sep).join("/");
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(full);
      continue;
    }
    if (!entry.isFile()) continue;
    if (SKIP_FILES.has(rel)) continue;
    if (ALLOWLIST.some((a) => a.file === rel)) continue;
    if (!TEXT_EXT.has(path.extname(entry.name).toLowerCase())) continue;
    let stat;
    try {
      stat = fs.statSync(full);
    } catch {
      continue;
    }
    if (stat.size > MAX_BYTES) continue;
    let buf;
    try {
      buf = fs.readFileSync(full);
    } catch {
      continue;
    }
    if (isBinary(buf)) continue;
    const lines = buf.toString("utf8").split(/\r?\n/);
    scanned++;
    for (const pattern of PATTERNS) {
      for (let i = 0; i < lines.length; i++) {
        const match = lines[i].match(pattern.re);
        if (!match) continue;
        if (isPlaceholder(match[0])) continue;
        findings.push({
          file: rel,
          line: i + 1,
          id: pattern.id,
          note: pattern.note,
          preview: redact(match[0]),
        });
      }
    }
  }
}

walk(ROOT);

if (findings.length === 0) {
  process.stdout.write(
    "[secret-scan] 干净：扫描 " + scanned + " 个文本文件，未发现明文凭据\n"
  );
  process.exit(0);
}

process.stderr.write(
  "[secret-scan] 发现 " + findings.length + " 处疑似凭据（S-010 违规）\n\n"
);
for (const f of findings) {
  process.stderr.write(
    "  " + f.file + ":" + f.line + "\n" +
    "    类型：" + f.note + " (" + f.id + ")\n" +
    "    预览：" + f.preview + "\n\n"
  );
}
process.stderr.write(
  "处理方式：把凭据移到工作区外，改为从环境变量读取，不要写进任何文档。\n" +
  "详见 CONSTRAINTS.md 第一节 与 docs/adr/0002。\n"
);
process.exit(1);
