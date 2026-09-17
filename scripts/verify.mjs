#!/usr/bin/env node
/**
 * scripts/verify.mjs —— 总质量门，把各道闸门串成一条命令。
 *
 * 用法：npm run verify
 * 退出码：0 = 全部通过；非 0 = 第一道失败的闸门。
 *
 * 设计原则：闸门只增不减。任何新增约束都应先落成一个可执行的检查脚本，
 * 再挂到这里，而不是写成一句"请注意"。
 */
import { spawnSync } from "node:child_process";

const GATES = [
  { label: "密钥扫描（S-010）", script: "scripts/secret-scan.mjs" },
  { label: "工程骨架完整性（S-011）", script: "scripts/structure-check.mjs" },
  { label: "编码与换行完整性（S-015）", script: "scripts/encoding-check.mjs" },
  { label: "索引一致性（S-013）", script: "scripts/index-check.mjs" },
  { label: "ADR 索引一致性（S-013）", script: "scripts/adr-check.mjs" },
  { label: "文档数字不漂移（S-016）", script: "scripts/doc-sync-check.mjs" },
  { label: "闸门自测（S-014）", script: "scripts/gate-selftest.mjs" },
];

let passed = 0;

for (const gate of GATES) {
  process.stdout.write(`\n[verify] ${gate.label} → node ${gate.script}\n`);
  const result = spawnSync(process.execPath, [gate.script], {
    stdio: "inherit",
    env: { ...process.env, CI: "true" },
  });
  if (result.error) {
    process.stderr.write(`[verify] 无法执行 ${gate.script}：${result.error.message}\n`);
    process.exit(1);
  }
  if (result.status !== 0) {
    process.stderr.write(`\n[verify] 失败：${gate.label}\n`);
    process.exit(result.status ?? 1);
  }
  passed++;
}

process.stdout.write(`\n[verify] 全部通过：${passed}/${GATES.length} 道闸门\n`);
process.exit(0);
