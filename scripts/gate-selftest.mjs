#!/usr/bin/env node
/**
 * scripts/gate-selftest.mjs —— 闸门自测，对应具名契约 S-014。
 *
 * 为什么需要：闸门本身也会坏。如果密钥扫描的正则写错，它永远返回 0，
 * CI 依然全绿，但红线已经失效——而且**不报错**。这是最危险的失败模式。
 *
 * 做法：跑 tests/ 下的反向用例。每个闸门都必须能证明「喂给它违规样本时它会失败」，
 * 只证明「干净时通过」是不够的。
 *
 * 退出码：0 = 全部自测通过；1 = 有闸门失效。
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const TEST_DIR = path.join(ROOT, "tests");

let files;
try {
  files = fs
    .readdirSync(TEST_DIR)
    .filter((n) => n.endsWith(".test.mjs"))
    .sort()
    .map((n) => path.join("tests", n));
} catch {
  process.stderr.write("[gate-selftest] 找不到 tests/ 目录，闸门没有自测覆盖\n");
  process.exit(1);
}

if (files.length === 0) {
  process.stderr.write("[gate-selftest] tests/ 下没有 *.test.mjs，闸门没有自测覆盖\n");
  process.exit(1);
}

const result = spawnSync(process.execPath, ["--test", ...files], {
  cwd: ROOT,
  stdio: "inherit",
  env: { ...process.env, CI: "true" },
});

if (result.error) {
  process.stderr.write("[gate-selftest] 无法执行测试：" + result.error.message + "\n");
  process.exit(1);
}

if (result.status !== 0) {
  process.stderr.write(
    "\n[gate-selftest] 有闸门未能通过反向用例——它可能已经失效，不能发布。\n"
  );
  process.exit(result.status ?? 1);
}

process.stdout.write("\n[gate-selftest] 闸门自测通过：" + files.length + " 个测试文件\n");
process.exit(0);
