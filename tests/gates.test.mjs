#!/usr/bin/env node
/**
 * tests/gates.test.mjs —— 闸门自测
 *
 * 为什么必须有这个文件：质量门本身也是代码，也会失效。如果密钥扫描器因为
 * 正则写错而永远返回 0，CI 依然全绿，但红线已经形同虚设——这是最危险的失败模式，
 * 因为它不报错。
 *
 * 因此每个闸门都必须有「反向用例」：喂给它一个必然违规的样本，它必须失败。
 *
 * 安全约束：本文件会构造**假的**密钥字符串用于测试。所有夹具都写在系统临时目录，
 * 不落在工作区内，避免扫描器扫到自己造出来的样本。
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** 仅用于测试的假密钥，不是任何真实服务的凭据。 */
const FAKE_KEY = "sk-" + "testnotarealkey".repeat(2) + "0";
const FAKE_PLACEHOLDER = "sk-your-api-key-here";

const created = [];

function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "claw-gate-"));
  created.push(dir);
  return dir;
}

function write(dir, rel, content) {
  const full = path.join(dir, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
}

function run(script, cwd) {
  return spawnSync(process.execPath, [path.join(REPO, script)], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, CI: "true" },
  });
}

test.after(() => {
  for (const dir of created) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      /* 清理失败不影响测试结论 */
    }
  }
});

/* ---------------------------------------------------------------- 密钥扫描 */

test("密钥扫描：干净目录必须通过", () => {
  const dir = fixture();
  write(dir, "docs/notes.md", "这里只讲怎么处理凭据，不含真实值。\n");
  const r = run("scripts/secret-scan.mjs", dir);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /干净/);
});

test("密钥扫描：植入明文密钥必须失败", () => {
  const dir = fixture();
  write(dir, "src/config.js", 'const apiKey = "' + FAKE_KEY + '";\n');
  const r = run("scripts/secret-scan.mjs", dir);
  assert.equal(r.status, 1, "扫描器漏过了明文密钥，S-010 形同虚设");
  assert.match(r.stderr, /openai-style-key/);
});

test("密钥扫描：不回显完整密钥", () => {
  const dir = fixture();
  write(dir, "src/config.js", 'const apiKey = "' + FAKE_KEY + '";\n');
  const r = run("scripts/secret-scan.mjs", dir);
  assert.equal(r.status, 1);
  const all = r.stdout + r.stderr;
  assert.ok(!all.includes(FAKE_KEY), "扫描器把完整密钥打进了日志，等于二次泄露");
});

test("密钥扫描：占位符不算违规", () => {
  const dir = fixture();
  write(dir, ".env.example", 'OPENAI_API_KEY="' + FAKE_PLACEHOLDER + '"\n');
  const r = run("scripts/secret-scan.mjs", dir);
  assert.equal(r.status, 0, "占位符被误报：" + r.stderr);
});

/* -------------------------------------------------------------- 骨架完整性 */

test("骨架检查：空目录必须失败", () => {
  const dir = fixture();
  const r = run("scripts/structure-check.mjs", dir);
  assert.equal(r.status, 1, "骨架缺失却没有报错");
  assert.match(r.stderr, /缺文件/);
});

test("骨架检查：本仓库必须通过", () => {
  const r = run("scripts/structure-check.mjs", REPO);
  assert.equal(r.status, 0, r.stderr);
});

/* ---------------------------------------------------------------- 索引一致性 */

test("索引检查：指向不存在的文件必须失败", () => {
  const dir = fixture();
  write(dir, "docs/INDEX.md", "见 `scripts/does-not-exist.mjs`。\n");
  const r = run("scripts/index-check.mjs", dir);
  assert.equal(r.status, 1, "索引指向了不存在的文件却没有报错");
  assert.match(r.stderr, /does-not-exist/);
});

test("索引检查：本仓库必须通过", () => {
  const r = run("scripts/index-check.mjs", REPO);
  assert.equal(r.status, 0, r.stderr);
});

/* ------------------------------------------------------------------- ADR 索引 */

test("ADR 检查：编号重复必须失败", () => {
  const dir = fixture();
  write(
    dir,
    "docs/adr/README.md",
    "| 编号 | 标题 | 状态 |\n|---|---|---|\n| 0001 | 甲 | 生效 |\n| 0001 | 甲 | 生效 |\n"
  );
  write(dir, "docs/adr/0001-first.md", "- 状态：生效\n- 日期：2026-09-17\n");
  const r = run("scripts/adr-check.mjs", dir);
  assert.equal(r.status, 1, "编号重复却没有报错");
  assert.match(r.stderr, /编号重复/);
});

test("ADR 检查：漏登记必须失败", () => {
  const dir = fixture();
  write(dir, "docs/adr/README.md", "| 编号 | 标题 | 状态 |\n|---|---|---|\n");
  write(dir, "docs/adr/0001-first.md", "- 状态：生效\n- 日期：2026-09-17\n");
  const r = run("scripts/adr-check.mjs", dir);
  assert.equal(r.status, 1, "有 ADR 文件却没登记进索引表，却没有报错");
  assert.match(r.stderr, /没有写进索引表/);
});

test("ADR 检查：本仓库必须通过", () => {
  const r = run("scripts/adr-check.mjs", REPO);
  assert.equal(r.status, 0, r.stderr);
});

/* -------------------------------------------------------------- 生成器自检 */

test("生成器：产出的新项目必须能通过自己的质量门", () => {
  const dir = fixture();
  const target = path.join(dir, "generated");
  const gen = spawnSync(
    process.execPath,
    [path.join(REPO, "scripts/new-project.mjs"), target, "自检项目"],
    { cwd: REPO, encoding: "utf8" }
  );
  assert.equal(gen.status, 0, gen.stderr);

  const verify = spawnSync(process.execPath, ["scripts/verify.mjs"], {
    cwd: target,
    encoding: "utf8",
    env: { ...process.env, CI: "true" },
  });
  assert.equal(
    verify.status,
    0,
    "生成器产出的新项目过不了自己的闸门——说明骨架改了但生成器没跟上：\n" +
      verify.stdout +
      verify.stderr
  );
  assert.match(verify.stdout, /全部通过：7\/7 道闸门/);
});


/* ------------------------------------------------------------ 编码完整性 */

test("编码检查：混入 CRLF 必须失败", () => {
  const dir = fixture();
  fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs", "bad.md"), Buffer.from("# 标题\r\n正文\r\n", "utf8"));
  const r = run("scripts/encoding-check.mjs", dir);
  assert.equal(r.status, 1, "骨架范围内混入 CRLF 却没有报错");
  assert.match(r.stderr, /LF 换行/);
});

test("编码检查：出现 U+FFFD 必须失败且不猜测原文", () => {
  const dir = fixture();
  write(dir, "docs/broken.md", "模型名：\uFFFD\uFFFD\uFFFD\n");
  const r = run("scripts/encoding-check.mjs", dir);
  assert.equal(r.status, 1, "内容已损坏却没有报错");
  assert.match(r.stderr, /U\+FFFD/);
});

test("编码检查：本仓库必须通过", () => {
  const r = run("scripts/encoding-check.mjs", REPO);
  assert.equal(r.status, 0, r.stderr);
});

/* -------------------------------------------------------- 文档数字不漂移 */

function fakeVerifyGates(n) {
  const rows = [];
  for (let i = 1; i <= n; i++) rows.push("  { label: \"闸门 " + i + "（S-0" + i + "）\", script: \"scripts/gate" + i + ".mjs\" },");
  return "const GATES = [\n" + rows.join("\n") + "\n];\n";
}

test("文档数字：闸门数量写错必须失败", () => {
  const dir = fixture();
  write(dir, "scripts/verify.mjs", fakeVerifyGates(3));
  write(dir, "docs/acceptance.md", "| A7 | 质量门 | `npm run verify` | 已通过（5/5 道闸门） |\n");
  const r = run("scripts/doc-sync-check.mjs", dir);
  assert.equal(r.status, 1, "文档写着 5 道闸门而实际 3 道，却没有报错");
  assert.match(r.stderr, /实际注册了 3 道/);
});

test("文档数字：会变的数字没标「记录时」必须失败", () => {
  const dir = fixture();
  write(dir, "scripts/verify.mjs", fakeVerifyGates(3));
  write(dir, "docs/acceptance.md", "| A1 | 纳入 Git | `git log` | 已通过（12 次提交） |\n");
  const r = run("scripts/doc-sync-check.mjs", dir);
  assert.equal(r.status, 1, "易漂移数字没有标「记录时」，却没有报错");
  assert.match(r.stderr, /记录时/);
});

test("文档数字：标注「记录时」后必须通过", () => {
  const dir = fixture();
  write(dir, "scripts/verify.mjs", fakeVerifyGates(3));
  write(dir, "docs/acceptance.md", "| A1 | 纳入 Git | `git log` | 已通过（记录时：12 次提交） |\n");
  const r = run("scripts/doc-sync-check.mjs", dir);
  assert.equal(r.status, 0, r.stderr);
});

test("文档数字：本仓库必须通过", () => {
  const r = run("scripts/doc-sync-check.mjs", REPO);
  assert.equal(r.status, 0, r.stderr);
});
/* ------------------------------------------------------------ 磁盘凭据盘点 */

test("磁盘盘点：发现残留也只报告、不阻断", () => {
  const dir = fixture();
  write(dir, "outputs/leak.json", '{"apiKey":"' + FAKE_KEY + '"}\n');
  const r = run("scripts/disk-credential-audit.mjs", dir);
  assert.equal(r.status, 0, "盘点是只读报告，不应阻断流程");
  assert.match(r.stdout, /outputs → 1 个文件/);
  assert.ok(!(r.stdout + r.stderr).includes(FAKE_KEY), "盘点把密钥内容打了出来");
});
