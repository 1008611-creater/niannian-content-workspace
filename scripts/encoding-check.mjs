#!/usr/bin/env node
/**
 * scripts/encoding-check.mjs —— 编码与换行符完整性闸门，对应具名契约 S-015。
 *
 * 为什么需要：文件"能打开"不代表"内容正确"。有三类损坏不会让任何现有闸门失败，
 * 却会真实地毁掉产物：
 *
 *   1. 无效 UTF-8 字节 / U+FFFD 替换字符 —— 中文被按错误编码解码后又写回，
 *      内容永久丢失。本仓库真实发生过：体检报告里的模型名变成乱码，
 *      画布启动入口的整行路径被破坏到无法执行。
 *   2. UTF-8 BOM —— 对 .bat/.cmd 会让第一行 `@echo off` 失效；
 *      但对 .ps1 反而是 Windows PowerShell 5.1 读取非 ASCII 源码的必要条件。
 *   3. CRLF 混入 —— .gitattributes 已规定仓库内一律 LF，混入会产生"整文件变更"的假 diff。
 *
 * 检查范围分两层：
 *   · 全仓库文本文件：无效 UTF-8、U+FFFD（真实损坏，出现在哪里都算错）
 *   · 本仓库自有工程与组件（docs/ scripts/ tests/ .github/ templates/ 画布Agent/ 与根文件）：
 *     再加 BOM、CRLF、Windows 脚本编码规则
 *   领域资料目录（02_MJ自动化/ SOP/ 03_Multica/ knowledge-base/ 等）只做第一层检查，
 *   不把历史快照的既有风格一次性判死。
 *
 * 用法：
 *   node scripts/encoding-check.mjs         只检查（CI 与 npm run verify 用）
 *   node scripts/encoding-check.mjs --fix   顺手修可安全修复的部分
 *
 * --fix 只修「不丢信息」的问题：BOM 有无、CRLF 换行。
 * 无效 UTF-8 与 U+FFFD 是**已经丢失的内容**，脚本绝不猜测原文，只报告。
 *
 * 退出码：0 = 编码干净；1 = 发现损坏。
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const FIX = process.argv.includes("--fix");

/** 体积巨大或明确属于产线外部的目录，不参与扫描（与 secret-scan 保持一致）。 */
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

/** 无扩展名但必须纳入检查的文本文件。 */
const EXTRA_TEXT_FILES = new Set([".gitattributes", ".gitignore", ".editorconfig"]);

/** 强约束范围：本仓库自有工程与组件。 */
const STRICT_PREFIXES = ["docs/", "scripts/", "tests/", ".github/", "templates/", "画布Agent/"];

/**
 * 批处理的中文处理：cmd.exe 按"当前代码页"解释字节，所以要么纯 ASCII，
 * 要么是合法 UTF-8 并在任何非 ASCII 输出之前先 `chcp 65001`。
 * 只写 chcp 而字节不是合法 UTF-8，就会出现本仓库真实发生过的情况：
 * 整行路径变成乱码，双击入口永远起不来。
 */
const BATCH_EXT = new Set([".bat", ".cmd"]);

/** PowerShell 5.1 读无 BOM 的 UTF-8 非 ASCII 源码会乱码，因此这类文件必须有 BOM。 */
const BOM_REQUIRED_IF_NON_ASCII = new Set([".ps1", ".psm1"]);

/** 唯一允许带 BOM 的扩展名（Windows PowerShell 的硬性要求）。 */
const BOM_ALLOWED_EXT = new Set([".ps1", ".psm1"]);

const MAX_BYTES = 2 * 1024 * 1024;
const DECODER = new TextDecoder("utf-8", { fatal: true });

const problems = [];
const fixed = [];
let scanned = 0;

/**
 * 只做「不丢信息」的修复：加/去 BOM、CRLF → LF。
 * 这些操作完全可逆（换行与 BOM 不承载内容），因此可以自动做。
 * 无效 UTF-8 与 U+FFFD 承载的是**已经丢失的内容**，绝不猜测、只报告。
 */
function applyFix(full, rel, buf, { wantBom, wantLf }) {
  let out = buf;
  if (wantLf) {
    const latin = out.toString("latin1").replace(/\r\n/g, "\n");
    out = Buffer.from(latin, "latin1");
  }
  const hasBom = out[0] === 0xef && out[1] === 0xbb && out[2] === 0xbf;
  if (wantBom && !hasBom) {
    out = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), out]);
  } else if (wantBom === false && hasBom) {
    out = out.subarray(3);
  }
  if (out.equals(buf)) return false;
  fs.writeFileSync(full, out);
  fixed.push(rel);
  return true;
}

function isStrict(rel) {
  if (STRICT_PREFIXES.some((p) => rel.startsWith(p))) return true;
  return !rel.includes("/");
}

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
    const ext = path.extname(entry.name).toLowerCase();
    if (!TEXT_EXT.has(ext) && !EXTRA_TEXT_FILES.has(entry.name)) continue;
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
    if (buf.subarray(0, 8000).includes(0)) continue;
    scanned++;

    const strict = isStrict(rel);
    const hasBom = buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf;
    let nonAscii = false;
    for (const byte of buf) {
      if (byte > 127) {
        nonAscii = true;
        break;
      }
    }

    let text;
    try {
      text = DECODER.decode(buf);
    } catch {
      problems.push({
        rel,
        why: "含无效 UTF-8 字节序列：内容在写入时已被错误编码损坏",
      });
      continue;
    }
    if (text.includes("\uFFFD")) {
      problems.push({
        rel,
        why: "含 U+FFFD 替换字符：说明写入时已经发生编码损坏，原文已丢失",
      });
    }
    if (BATCH_EXT.has(ext) && nonAscii && !/chcp\s+65001/i.test(text)) {
      problems.push({
        rel,
        why:
          ext +
          " 含非 ASCII 却没有 `chcp 65001`：cmd.exe 会按本地代码页解释字节，中文会变成乱码",
      });
    }
    if (BOM_REQUIRED_IF_NON_ASCII.has(ext) && nonAscii && !hasBom) {
      problems.push({
        rel,
        why: ext + " 含非 ASCII 却没有 BOM：Windows PowerShell 5.1 会按 ANSI 解码，中文全部乱码",
        fix: { wantBom: true },
      });
    }
    if (!strict) continue;
    if (hasBom && !BOM_ALLOWED_EXT.has(ext)) {
      problems.push({
        rel,
        why: "骨架范围不允许 UTF-8 BOM（.bat/.cmd 带 BOM 会让 @echo off 失效）",
        fix: { wantBom: false },
      });
    }
    if (!BATCH_EXT.has(ext) && buf.toString("latin1").includes("\r\n")) {
      problems.push({
        rel,
        why: "骨架范围必须用 LF 换行（.gitattributes 已规定），检出 CRLF",
        fix: { wantLf: true },
      });
    }
  }
}

walk(ROOT);

/**
 * --fix 阶段：先尝试自动修复，再把已修好的项从问题列表里去掉。
 * 修不掉的（无效 UTF-8、U+FFFD）留在列表里继续阻断。
 */
if (FIX && problems.length > 0) {
  const remaining = [];
  const done = new Set();
  for (const p of problems) {
    if (!p.fix || done.has(p.rel)) {
      remaining.push(p);
      continue;
    }
    let buf;
    try {
      buf = fs.readFileSync(path.join(ROOT, p.rel));
    } catch {
      remaining.push(p);
      continue;
    }
    const changed = applyFix(path.join(ROOT, p.rel), p.rel, buf, p.fix);
    if (!changed) remaining.push(p);
    done.add(p.rel);
  }
  problems.length = 0;
  problems.push(...remaining);
}

if (problems.length === 0) {
  process.stdout.write(
    "[encoding-check] 编码干净：扫描 " + scanned + " 个文本文件，无损坏、无越界 BOM、无 CRLF 混入\n"
  );
  process.exit(0);
}

process.stderr.write("[encoding-check] 发现 " + problems.length + " 处编码问题（S-015 违规）\n\n");
for (const p of problems) {
  process.stderr.write("  " + p.rel + "\n    " + p.why + "\n");
}
process.stderr.write(
  "\n处理方式：用正确的编码重写该文件——仓库内一律 UTF-8 无 BOM + LF；\n" +
    "批处理必须纯 ASCII；PowerShell 含中文时必须带 BOM。\n" +
    "详见 CONSTRAINTS.md 第十一节 与 docs/adr/0007。\n"
);
process.exit(1);
