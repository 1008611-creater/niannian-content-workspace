#!/usr/bin/env node
/**
 * L0 零 Token 每日体检引擎
 * ---------------------------------------------------------------
 * 目的：把「确定性检查」全部免费做完，只把真正需要判断的部分留给模型。
 * 本脚本不调用任何大模型、不产生任何 token 消耗、不做任何写操作（只写报告文件）。
 *
 * 用法：
 *   node daily_scan.cjs              # 跑体检，输出报告到 ../reports/YYYY-MM-DD.md
 *   node daily_scan.cjs --quick      # 跳过耗时的大目录统计
 *   node daily_scan.cjs --stdout     # 只打印到控制台，不写文件
 *
 * 维护：新增检查项 = 在 CHECKS 数组里加一个 {id, title, fn} 即可。
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync, execSync } = require('child_process');

const HOME = os.homedir();
const SOP_DIR = path.resolve(__dirname, '..');
const REPORT_DIR = path.join(SOP_DIR, 'reports');
const ARGS = process.argv.slice(2);
const QUICK = ARGS.includes('--quick');
const STDOUT_ONLY = ARGS.includes('--stdout');
const WEBHOOK_URL = process.env.MULTICA_WEBHOOK_URL || '';
const WEBHOOK_ON_WARN = process.env.MULTICA_WEBHOOK_ON_WARN === '1';

// ==========================================================================
// 配置区：改这里就行
// ==========================================================================
const CONFIG = {
  // 磁盘：要监控的盘符
  disks: ['C:', 'D:', 'E:'],
  // 磁盘告警阈值（剩余空间低于此值告警）
  diskWarnGB: 50,

  // OmniRoute 网关
  gateway: { port: 20128, db: path.join(HOME, '.omniroute', 'storage.sqlite') },

  // 要体检的 git 仓库（本地路径 -> 显示名）
  repos: [
    { path: 'E:/codex/niannianai/niannian-ai-main', name: '念念AI 主仓' },
    { path: 'E:/codex/niannianai/nianniannzhixuan', name: '念念智选' },
    { path: 'E:/codex/niannianai/niannianxuexi', name: '念念学习' },
    { path: 'E:/codex/ai-video-service-github', name: 'AI视频服务' },
  ],

  // 生产站点探活
  sites: [
    { url: 'https://ai.cauai.fun', name: '念念AI 生产站' },
  ],

  // roadmap 文件（自动化推进的工作清单）
  roadmap: 'E:/codex/niannianai/.workbuddy/memory/niannian-roadmap.md',

  // skill 预算（Codex 2% 上下文预算，实测约 2137 字符）
  skillRoots: [
    path.join(HOME, '.codex', 'skills'),
    path.join(HOME, '.workbuddy', 'skills'),
  ],
  skillBudgetChars: 2137,

  // 项目副本冗余：扫这些根目录，统计"疑似副本"目录
  dupScanRoots: ['E:/codex/niannianai'],
  dupPatterns: /^(release-candidate|candidate-|preview-data|deploy-main|release-stage|niannian-web-|niannianai-s\d|h3-|merge-|candidate-)/i,

  // 六条自动化的就绪度检查（只验前置条件，不启动、不烧 token）
  automations: [
    {
      name: '念念AI画布推进', id: 'automation-1787608361238', freq: '每小时',
      cwd: 'E:/codex/niannianai',
      needs: [
        'E:/codex/niannianai/.workbuddy/memory/niannian-roadmap.md',
        'E:/codex/niannianai/niannian-ai-main',
      ],
    },
    {
      name: '天宫漫剧每日巡检', id: 'automation-1787576792593', freq: '每天9:30',
      cwd: 'E:/codex/niannianai/zhuanhuiyuangong',
      needs: ['E:/codex/niannianai/zhuanhuiyuangong/output/洪荒之天庭天兵'],
    },
    {
      name: '天宫漫剧每周审计', id: 'automation-1787576792667', freq: '每周一10:00',
      cwd: 'E:/codex/niannianai/zhuanhuiyuangong',
      needs: ['E:/codex/niannianai/zhuanhuiyuangong/output/洪荒之天庭天兵'],
    },
    {
      name: '提示词自动蒸馏', id: 'automation-1787608606416', freq: '每小时',
      cwd: 'E:/codex/niannianai/zhuanhuiyuangong',
      needs: ['E:/codex/niannianai/zhuanhuiyuangong/tools/distiller/run.py'],
    },
    {
      name: 'AI-RPA控制台研发', id: 'automation-1787610048323', freq: '每小时',
      cwd: 'E:/codex/niannianai/zhuanhuiyuangong/ai-rpa-console',
      needs: ['E:/codex/niannianai/zhuanhuiyuangong/ai-rpa-console'],
    },
    {
      name: 'D_E盘迁移审计', id: 'automation-1787526938229', freq: '每天4:00',
      cwd: 'E:/WORKBUDDY/automation-2026-08-24-07-15-38',
      needs: ['E:/migrate_archive/scripts/audit_migrate.py'],
    },
  ],
};

// 系统 git（WorkBuddy 自带 PortableGit 缺 remote-https，网络操作必须用它）
const GIT = 'C:/Program Files/Git/cmd/git.exe';
const gitBin = fs.existsSync(GIT) ? GIT : 'git';

// ==========================================================================
// 工具函数
// ==========================================================================
const R = { ok: [], warn: [], bad: [], info: [] };
function ok(t) { R.ok.push(t); }
function warn(t) { R.warn.push(t); }
function bad(t) { R.bad.push(t); }
function info(t) { R.info.push(t); }

function gb(bytes) { return (bytes / 1024 ** 3).toFixed(1); }

function safe(fn, fallback = null) {
  try { return fn(); } catch (e) { return fallback; }
}

/** 递归统计目录大小（异步，带超时保护） */
function dirSize(dir, maxMs = 8000) {
  const start = Date.now();
  let total = 0;
  let files = 0;
  let timedOut = false;
  (function walk(d) {
    if (timedOut) return;
    if (Date.now() - start > maxMs) { timedOut = true; return; }
    let ents;
    try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (timedOut) return;
      const full = path.join(d, e.name);
      try {
        if (e.isDirectory()) {
          if (e.name === 'node_modules' || e.name === '.git') {
            // 大目录只记个估算，避免递归爆掉
            total += 50 * 1024 * 1024; files++;
            continue;
          }
          walk(full);
        } else {
          const st = fs.statSync(full);
          total += st.size; files++;
        }
      } catch { /* 无权限/已删除，跳过 */ }
    }
  })(dir);
  return { bytes: total, files, timedOut };
}

// ==========================================================================
// 检查项 1：磁盘
// ==========================================================================
function checkDisk() {
  const lines = [];
  for (const d of CONFIG.disks) {
    const root = d + path.sep;
    let st = safe(() => fs.statfsSync(root));
    if (!st) { lines.push(`  ${d}  无法读取`); continue; }
    const total = st.blocks * st.bsize;
    const free = st.bfree * st.bsize;
    const pct = ((total - free) / total * 100).toFixed(0);
    const freeGB = parseFloat(gb(free));
    const flag = freeGB < CONFIG.diskWarnGB ? '⚠' : '✓';
    lines.push(`  ${flag} ${d}  剩余 ${gb(free)} GB / 共 ${gb(total)} GB  (已用 ${pct}%)`);
    if (freeGB < CONFIG.diskWarnGB) {
      warn(`磁盘 ${d} 剩余不足（${gb(free)} GB），低于阈值 ${CONFIG.diskWarnGB} GB`);
    } else {
      ok(`磁盘 ${d} 剩余 ${gb(free)} GB`);
    }
  }
  return lines.join('\n');
}

// ==========================================================================
// 检查项 2：OmniRoute 网关（Codex + Multica 的生命线）
// ==========================================================================
function checkGateway() {
  const lines = [];
  // 2.1 端口是否在监听
  const listening = safe(() => {
    const out = execSync('netstat -ano', { encoding: 'utf8', timeout: 10000 });
    return out.split(/\r?\n/).some(l => l.includes(`:${CONFIG.gateway.port}`) && /listen/i.test(l));
  }, false);

  if (listening) {
    ok(`OmniRoute 网关在监听 :${CONFIG.gateway.port}`);
    lines.push(`  ✓ 网关 :${CONFIG.gateway.port} 正在监听`);
  } else {
    bad(`OmniRoute 网关未监听 :${CONFIG.gateway.port}（Codex 与 Multica 都会挂）`);
    lines.push(`  ✗ 网关 :${CONFIG.gateway.port} 未监听`);
    return lines.join('\n');
  }

  // 2.2 连接池状态（读 sqlite，不调模型）
  const dbPath = CONFIG.gateway.db;
  if (!fs.existsSync(dbPath)) {
    warn(`网关数据库不存在：${dbPath}`);
    lines.push('  ⚠ 未找到网关数据库');
    return lines.join('\n');
  }
  let db = null;
  try {
    const Database = require('C:/Users/lsb/AppData/Roaming/npm/node_modules/omniroute/node_modules/better-sqlite3');
    db = new Database(dbPath, { readonly: true });
    // 注意：字段名是 is_active 不是 active（表结构实测）
    const rows = db.prepare(`
      SELECT name, is_active, priority, test_status, provider
      FROM provider_connections
      ORDER BY provider, priority
    `).all();
    const psdRows = db.prepare(`
      SELECT name, provider_specific_data FROM provider_connections
    `).all();

    const urlOf = {};
    for (const r of psdRows) {
      const u = safe(() => JSON.parse(r.provider_specific_data || '{}').baseUrl, null);
      if (u) urlOf[r.name] = u;
    }

    const grouped = {};
    for (const r of rows) {
      (grouped[r.provider] ||= []).push(r);
    }
    const erring = [];   // 跨 provider 累加，循环外要用
    for (const [prov, list] of Object.entries(grouped)) {
      const live = list.filter(r => r.is_active === 1);
      erring.push(...live.filter(r => r.test_status && !/^(active|ok|healthy)$/i.test(String(r.test_status))));
      lines.push(`  · ${prov}: ${live.length}/${list.length} 条启用`);
      for (const r of list.slice(0, 8)) {
        const st = r.is_active === 1 ? '启' : '停';
        const url = urlOf[r.name] || '?';
        const bad2 = r.is_active === 1 && erring.includes(r);
        lines.push(`      ${bad2 ? '⚠' : ' '} [${st}] p${r.priority} ${r.name}  ${url}  ${r.test_status || ''}`);
      }
      if (list.length > 8) lines.push(`      … 另 ${list.length - 8} 条`);
    }
    if (erring.length) {
      warn(`网关有 ${erring.length} 条启用中的连接处于异常状态（可能拖慢每次调用）`);
    } else {
      ok('网关连接池无异常项');
    }
  } catch (e) {
    warn(`读取网关数据库失败：${String(e.message).slice(0, 80)}`);
    lines.push(`  ⚠ 数据库读取失败: ${String(e.message).slice(0, 80)}`);
  } finally {
    if (db) safe(() => db.close());
  }
  return lines.join('\n');
}

// ==========================================================================
// 检查项 3：Git 仓库状态
// ==========================================================================
function checkRepos() {
  const lines = [];
  for (const repo of CONFIG.repos) {
    if (!fs.existsSync(path.join(repo.path, '.git'))) {
      lines.push(`  ? ${repo.name}  非 git 仓库或路径不存在`);
      continue;
    }
    // stdio 里 stderr 设为 ignore：git 常输出 "fatal: no upstream" 之类噪音，会污染报告
    const sh = (args, t = 15000) =>
      safe(() => execFileSync(gitBin, ['-C', repo.path, ...args], {
        encoding: 'utf8', timeout: t,
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim(), '');

    const branch = sh(['rev-parse', '--abbrev-ref', 'HEAD']);
    const dirty = sh(['status', '--porcelain']);
    const dirtyN = dirty ? dirty.split(/\r?\n/).filter(Boolean).length : 0;
    const lastCommit = sh(['log', '-1', '--format=%h %ad %s', '--date=short']);
    // 未推送：需要远端，可能无网络，容错
    const unpushed = safe(() => {
      const up = sh(['rev-parse', '--abbrev-ref', '@{upstream}'], 8000);
      if (!up || /fatal/.test(up)) return null;
      return sh(['log', `${up}..HEAD`, '--oneline'], 8000);
    }, null);
    const unpushedN = unpushed && !/fatal/.test(unpushed)
      ? unpushed.split(/\r?\n/).filter(Boolean).length : 0;

    let flag = '✓';
    const notes = [];
    if (dirtyN > 0) { flag = '⚠'; notes.push(`${dirtyN} 个未提交改动`); }
    if (unpushedN > 0) notes.push(`${unpushedN} 个未推送提交`);
    lines.push(`  ${flag} ${repo.name}  [${branch}]  ${lastCommit.slice(0, 60)}`);
    if (notes.length) lines.push(`      ${notes.join(' / ')}`);

    if (dirtyN > 0) warn(`${repo.name} 有 ${dirtyN} 个未提交改动`);
    if (unpushedN > 0) info(`${repo.name} 有 ${unpushedN} 个提交未推送`);
  }
  return lines.join('\n');
}

// ==========================================================================
// 检查项 4：生产站点探活
// ==========================================================================
async function checkSites() {
  const lines = [];
  for (const s of CONFIG.sites) {
    const started = Date.now();
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 15000);
      const res = await fetch(s.url, { signal: ctl.signal, redirect: 'follow' });
      clearTimeout(timer);
      const ms = Date.now() - started;
      const okk = res.status < 500;
      lines.push(`  ${okk ? '✓' : '✗'} ${s.name}  HTTP ${res.status}  ${ms}ms`);
      if (okk) ok(`${s.name} 可访问（HTTP ${res.status}, ${ms}ms）`);
      else bad(`${s.name} 返回 HTTP ${res.status}`);
    } catch (e) {
      const ms = Date.now() - started;
      lines.push(`  ✗ ${s.name}  不可达：${String(e.message).slice(0, 50)} (${ms}ms)`);
      bad(`${s.name} 不可达：${String(e.message).slice(0, 60)}`);
    }
  }
  return lines.join('\n');
}

// ==========================================================================
// 检查项 5：Roadmap 进度（自动化推进的工作清单）
// ==========================================================================
function checkRoadmap() {
  const p = CONFIG.roadmap;
  if (!fs.existsSync(p)) {
    warn(`roadmap 文件不存在：${p}`);
    return `  ⚠ 未找到 roadmap`;
  }
  // 自动识别编码，避免 GBK 文件读成乱码
  let text = null;
  const raw = fs.readFileSync(p);
  for (const enc of ['utf-8', 'gbk', 'gb18030']) {
    try {
      const t = new TextDecoder(enc, { fatal: true }).decode(raw);
      text = t; break;
    } catch { /* 换下一种编码 */ }
  }
  if (!text) { warn('roadmap 解码失败'); return '  ⚠ 解码失败'; }

  const all = text.split(/\r?\n/).filter(l => /^\s*-\s*\[[ xX]\]/.test(l));
  const undone = all.filter(l => /^\s*-\s*\[\s\]/.test(l));
  const done = all.length - undone.length;

  const lines = [
    `  · 总项 ${all.length}｜已完成 ${done}｜待办 ${undone.length}`,
  ];
  undone.slice(0, 6).forEach(l => lines.push(`      ☐ ${l.replace(/^\s*-\s*\[\s\]\s*/, '').slice(0, 90)}`));
  if (undone.length > 6) lines.push(`      … 另 ${undone.length - 6} 项待办`);

  info(`念念 roadmap：${done}/${all.length} 已完成，${undone.length} 项待办`);
  if (undone.length > 0) {
    // 提示：有明确待办 = 开「念念AI画布推进」才有收益
    ok(`roadmap 有 ${undone.length} 项待办 → 开「念念画布推进」自动化有明确产出`);
  } else {
    warn('roadmap 全部完成 → 再跑「念念画布推进」属于空转烧钱');
  }

  // 检测已知硬卡点（避免自动化反复撞死路）
  const blocked = [];
  if (/api\.asxs\.top/.test(text) && /不可达|不可达|不可/.test(text)) blocked.push('asxs 上游不可达');
  if (/dola/.test(text) && /未部署/.test(text)) blocked.push('dola 服务未部署');
  if (/h3/.test(text) && /路由\s*bug/.test(text)) blocked.push('h3 路由 bug');
  if (blocked.length) {
    warn(`roadmap 存在 ${blocked.length} 个已知硬卡点：${blocked.join('、')}（自动化反复撞等于白烧钱）`);
    lines.push(`      ⚠ 已知硬卡点：${blocked.join('、')}`);
  }
  return lines.join('\n');
}

// ==========================================================================
// 检查项 6：Skill 预算
// ==========================================================================
function checkSkills() {
  const lines = [];
  let totalChars = 0;
  let totalSkills = 0;

  for (const root of CONFIG.skillRoots) {
    if (!fs.existsSync(root)) continue;
    let chars = 0, n = 0;
    // 只扫两层，避免把 plugins/marketplaces 那种超大目录全吃进来
    const walk = (dir, depth) => {
      if (depth > 3) return;
      let ents;
      try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const e of ents) {
        if (!e.isDirectory()) continue;
        const full = path.join(dir, e.name);
        const sm = path.join(full, 'SKILL.md');
        if (fs.existsSync(sm)) {
          const txt = safe(() => fs.readFileSync(sm, 'utf8'), '');
          const fm = txt.match(/^---\r?\n([\s\S]*?)\r?\n---/);
          const desc = fm ? (fm[1].match(/^\s*description:\s*(.+)$/m) || [])[1] || '' : '';
          const name = fm ? (fm[1].match(/^\s*name:\s*(.+)$/m) || [])[1] || e.name : e.name;
          chars += String(name).length + String(desc).length + 24; // 24 = 包裹开销估算
          n++;
          continue; // 找到就不再往下钻
        }
        walk(full, depth + 1);
      }
    };
    walk(root, 0);
    lines.push(`  · ${path.basename(root)}: ${n} 个 skill，约 ${chars} 字符`);
    totalChars += chars; totalSkills += n;
  }

  const budget = CONFIG.skillBudgetChars;
  const over = totalChars / budget;
  lines.push(`  · 合计 ${totalSkills} 个 / ${totalChars} 字符，预算 ${budget} 字符 → 超出 ${over.toFixed(1)} 倍`);
  if (over > 1) {
    warn(`Skill 预算超限 ${over.toFixed(1)} 倍：约 ${Math.max(0, totalSkills - Math.floor(totalSkills / over))} 个会被挤出模型可见列表`);
  } else {
    ok('Skill 在预算内');
  }
  return lines.join('\n');
}

// ==========================================================================
// 检查项 7：项目副本冗余（磁盘 + 认知负担）
// ==========================================================================
function checkDup() {
  if (QUICK) return '  (--quick 模式已跳过)';
  const lines = [];
  let dupCount = 0, dupBytes = 0;
  for (const root of CONFIG.dupScanRoots) {
    if (!fs.existsSync(root)) continue;
    let ents;
    try { ents = fs.readdirSync(root, { withFileTypes: true }); } catch { continue; }
    const dups = ents.filter(e => e.isDirectory() && CONFIG.dupPatterns.test(e.name));
    dupCount += dups.length;
    // 抽样统计前 12 个的体积，避免全量递归太慢
    let sampled = 0;
    for (const d of dups.slice(0, 12)) {
      const sz = dirSize(path.join(root, d.name), 3000);
      sampled += sz.bytes;
    }
    const avg = dups.length ? sampled / Math.min(dups.length, 12) : 0;
    const est = avg * dups.length;
    dupBytes += est;
    lines.push(`  · ${root}: ${dups.length} 个疑似副本目录，估算 ${gb(est)} GB`);
  }
  if (dupCount > 0) {
    lines.push(`  ⚠ 合计约 ${dupCount} 个副本目录 / 估算 ${gb(dupBytes)} GB`);
    info(`项目副本冗余：约 ${dupCount} 个目录占 ${gb(dupBytes)} GB（可归档腾空间）`);
  } else {
    lines.push('  ✓ 未发现明显副本堆积');
  }
  return lines.join('\n');
}

// ==========================================================================
// 检查项 8：六条自动化就绪度（只验前置条件，不启动、不烧 token）
// ==========================================================================
function checkAutomations() {
  const lines = [];
  let ready = 0, notReady = 0;
  for (const a of CONFIG.automations) {
    const cwdOk = fs.existsSync(a.cwd);
    const missing = a.needs.filter(p => !fs.existsSync(p));
    const ok = cwdOk && missing.length === 0;
    if (ok) ready++; else notReady++;

    lines.push(`  ${ok ? '✅' : '❌'} ${a.name}  [${a.freq}]`);
    if (!cwdOk) lines.push(`      工作目录缺失: ${a.cwd}`);
    for (const m of missing) lines.push(`      依赖缺失: ${m}`);
    if (ok) lines.push(`      就绪，可以开`);

    if (!ok) bad(`自动化「${a.name}」前置条件不满足：${(!cwdOk ? '工作目录缺失 ' : '')}${missing.join(', ')}`);
  }
  lines.push('');
  lines.push(`  就绪 ${ready} / ${CONFIG.automations.length}`);
  if (ready > 0) ok(`${ready} 条自动化前置条件就绪`);
  return lines.join('\n');
}

// ==========================================================================
// 主流程
// ==========================================================================
(async function main() {
  const started = Date.now();
  console.log('┌─ L0 零 Token 每日体检 ─────────────────────────────────────');
  console.log('│ 本步骤不调用任何模型，不消耗 token\n');

  const sections = [];

  console.log('│ [1/8] 磁盘…');
  sections.push({ title: '磁盘', body: checkDisk() });

  console.log('│ [2/8] OmniRoute 网关…');
  sections.push({ title: 'OmniRoute 网关（Codex + Multica 生命线）', body: checkGateway() });

  console.log('│ [3/8] Git 仓库…');
  sections.push({ title: 'Git 仓库', body: checkRepos() });

  console.log('│ [4/8] 生产站点…');
  sections.push({ title: '生产站点', body: await checkSites() });

  console.log('│ [5/8] 念念 Roadmap…');
  sections.push({ title: '念念 Roadmap 进度', body: checkRoadmap() });

  console.log('│ [6/8] Skill 预算…');
  sections.push({ title: 'Skill 预算', body: checkSkills() });

  console.log('│ [7/8] 项目副本冗余…');
  sections.push({ title: '项目副本冗余', body: checkDup() });

  console.log('│ [8/8] 自动化就绪度…');
  sections.push({ title: '六条自动化就绪度（未启动，零消耗）', body: checkAutomations() });

  const elapsed = ((Date.now() - started) / 1000).toFixed(1);

  // ---- 组装报告 ----
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  let md = `# 每日体检报告 — ${dateStr} ${timeStr}\n\n`;
  md += `> 由 L0 引擎生成，**零 token 消耗**，耗时 ${elapsed}s。\n\n`;

  // 决策卡放最前
  md += `## 🎯 今日决策卡\n\n`;
  md += `| 指标 | 数量 |\n|---|---|\n`;
  md += `| ✅ 正常 | ${R.ok.length} |\n`;
  md += `| ⚠️ 需留意 | ${R.warn.length} |\n`;
  md += `| ❌ 异常（优先处理） | ${R.bad.length} |\n\n`;

  if (R.bad.length) {
    md += `**必须处理：**\n`;
    R.bad.forEach(t => md += `- ❌ ${t}\n`);
    md += '\n';
  }
  if (R.warn.length) {
    md += `**需要留意：**\n`;
    R.warn.slice(0, 10).forEach(t => md += `- ⚠️ ${t}\n`);
    md += '\n';
  }
  if (!R.bad.length && !R.warn.length) {
    md += `**全部正常。** 今天没有必须烧 token 的理由——除非你想推进 roadmap 上的功能。\n\n`;
  }

  md += `---\n\n`;
  for (const s of sections) {
    md += `## ${s.title}\n\n\`\`\`\n${s.body}\n\`\`\`\n\n`;
  }

  md += `---\n\n## 💡 今天要不要开自动化？\n\n`;
  md += `判断依据（本引擎已替你把免费的查完了）：\n\n`;
  md += `1. **有 ❌ 异常** → 先修异常，别开自动化（自动化跑在坏环境上等于白烧钱）\n`;
  md += `2. **roadmap 有待办 + 无硬卡点** → 开「念念画布推进」，有明确产出\n`;
  md += `3. **磁盘紧张** → 开「D/E 盘迁移审计」，它只打包不删除，安全\n`;
  md += `4. **Skill 预算超限** → 今天别开重活，模型看不到多少技能，产出会打折\n`;
  md += `5. **以上都没有** → 不开。省下的钱留着\n\n`;
  md += `> 详见 \`../04-自动化开关手册.md\`\n`;

  // ---- 输出 ----
  console.log('\n└─────────────────────────────────────────────────────────────');
  console.log(`\n✅ 正常 ${R.ok.length}｜⚠️ 留意 ${R.warn.length}｜❌ 异常 ${R.bad.length}　耗时 ${elapsed}s\n`);
  if (R.bad.length) { console.log('❌ 必须处理：'); R.bad.forEach(t => console.log('   - ' + t)); console.log(''); }
  if (R.warn.length) { console.log('⚠️ 需要留意：'); R.warn.slice(0, 8).forEach(t => console.log('   - ' + t)); console.log(''); }

  if (!STDOUT_ONLY) {
    if (!fs.existsSync(REPORT_DIR)) fs.mkdirSync(REPORT_DIR, { recursive: true });
    const outFile = path.join(REPORT_DIR, `${dateStr}.md`);
    fs.writeFileSync(outFile, md, 'utf8');
    console.log(`📄 报告已写入：${outFile}\n`);
  }

  // 默认完全离线。只有显式配置 webhook，且发现异常/（可选）留意项时才通知 Multica。
  // 使用日期作为幂等键，避免同一天重复体检造成重复派单。
  const shouldNotify = WEBHOOK_URL && (R.bad.length > 0 || (WEBHOOK_ON_WARN && R.warn.length > 0));
  if (shouldNotify) {
    const payload = {
      event: 'daily_scan.completed',
      date: dateStr,
      time: timeStr,
      severity: R.bad.length ? 'bad' : 'warn',
      summary: { ok: R.ok.length, warn: R.warn.length, bad: R.bad.length, elapsed_seconds: Number(elapsed) },
      reportPath: path.join(REPORT_DIR, `${dateStr}.md`),
      decision: R.bad.length ? '先修异常，不开启自动化' : '存在留意项，请人工判断是否消耗 token',
      details: { bad: R.bad, warn: R.warn, info: R.info },
    };
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 10000);
      const res = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'Idempotency-Key': `daily-scan-${dateStr}` },
        body: JSON.stringify(payload),
        signal: ctl.signal,
      });
      clearTimeout(timer);
      console.log(`📬 Multica 通知：HTTP ${res.status}`);
    } catch (e) {
      console.log(`⚠️ Multica 通知失败（不影响本地报告）：${String(e.message).slice(0, 100)}`);
    }
  } else if (WEBHOOK_URL) {
    console.log('📬 Multica 通知：今日无需派单，保持静默');
  }
})();
