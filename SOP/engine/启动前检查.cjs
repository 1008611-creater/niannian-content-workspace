#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const checks = [];
function check(name, ok, detail) { checks.push({ name, ok, detail }); }

check('SOP 真源', fs.existsSync(path.join(ROOT, '00-总控.md')), '00-总控.md');
check('产物验收规范', fs.existsSync(path.join(ROOT, '06-产物验收与可控性.md')), '06-产物验收与可控性.md');
check('前期准备清单', fs.existsSync(path.join(ROOT, '07-SOP前期准备清单.md')), '07-SOP前期准备清单.md');
check('Skill 盘点结果', fs.existsSync(path.join(ROOT, 'skill-inventory.json')), 'skill-inventory.json');
check('本地体检引擎', fs.existsSync(path.join(ROOT, 'engine', 'daily_scan.cjs')), 'engine/daily_scan.cjs');
check('Multica Skill 包', fs.existsSync(path.join(ROOT, 'multica-skill.zip')), 'multica-skill.zip');

const node = process.execPath;
try {
  execFileSync(node, ['--check', path.join(ROOT, 'engine', 'daily_scan.cjs')], { stdio: 'ignore' });
  check('体检引擎语法', true, 'node --check 通过');
} catch {
  check('体检引擎语法', false, 'node --check 失败');
}

const all = checks.every(x => x.ok);
console.log(`SOP 启动前检查：${all ? 'PASS' : 'BLOCKED'}`);
for (const x of checks) console.log(`${x.ok ? '✅' : '❌'} ${x.name}：${x.detail}`);
console.log('\n当前仍需完成：');
console.log('✅ Skill 取舍已拍板，核心 Skill 第一版已建立');
console.log('⚠️ Multica Skill bundle 最小执行链回归');
console.log('⚠️ L0 连续 3 次稳定验证');
console.log('⏸️ 生产 Autopilot 和原有 6 条自动化保持暂停');
process.exitCode = all ? 0 : 1;
