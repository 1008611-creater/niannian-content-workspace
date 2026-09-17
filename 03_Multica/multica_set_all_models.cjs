// 把所有 Multica 智能体的模型统一设为目标值（默认组合1 = "1"），并回读校验
// 注意：PUT /api/agents/{id} 是整体替换，必须先 GET 原定义再合并，否则会抹掉 instructions 等字段
const fs = require('fs');
const path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(process.env.USERPROFILE || 'C:/Users/lsb', '.multica', 'config.json'), 'utf8'));
const token = cfg.token || cfg.auth_token || cfg.api_token;
const ws = cfg.workspace_id || cfg.workspaceId;
const base = cfg.server_url || 'https://api.multica.ai';
const H = { Authorization: `Bearer ${token}`, 'X-Workspace-ID': ws, 'content-type': 'application/json' };

const target = process.argv[2] || '1';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function listAgents() {
  const res = await fetch(`${base}/api/agents?workspace_id=${encodeURIComponent(ws)}`, { headers: H });
  const j = await res.json();
  return Array.isArray(j) ? j : (j.agents || j.items || j.data || []);
}

(async () => {
  const agents = await listAgents();
  console.log(`共 ${agents.length} 个智能体，目标模型 = "${target}"\n`);

  for (const a of agents) {
    const before = a.model;
    if (before === target) {
      console.log(`[跳过] ${a.name} 已经是 ${target}`);
      continue;
    }
    const body = { ...a, model: target };
    const res = await fetch(`${base}/api/agents/${a.id}`, { method: 'PUT', headers: H, body: JSON.stringify(body) });
    const txt = await res.text();
    let putModel = '?';
    try { putModel = JSON.parse(txt).model; } catch (_) {}
    console.log(`[写入] ${a.name.padEnd(24)} ${before} -> ${putModel}  HTTP=${res.status}`);
  }

  await sleep(3000);
  console.log('\n=== 3 秒后回读校验 ===');
  const after = await listAgents();
  let ok = 0;
  for (const a of after) {
    const good = a.model === target;
    if (good) ok++;
    console.log(`${good ? 'OK  ' : 'FAIL'} ${String(a.name).padEnd(24)} model=${a.model}  conc=${a.max_concurrent_tasks ?? '?'}`);
  }
  console.log(`\n结果：${ok}/${after.length} 个已是 "${target}"`);
})();
