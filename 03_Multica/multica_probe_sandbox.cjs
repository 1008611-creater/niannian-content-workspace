// 试探 Multica runtime_config / custom_args 能否覆盖 Codex sandbox 设置
const fs = require('fs');
const path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(process.env.USERPROFILE || 'C:/Users/lsb', '.multica', 'config.json'), 'utf8'));
const token = cfg.token || cfg.auth_token || cfg.api_token;
const ws = cfg.workspace_id || cfg.workspaceId;
const base = cfg.server_url || 'https://api.multica.ai';
const H = { Authorization: `Bearer ${token}`, 'X-Workspace-ID': ws, 'content-type': 'application/json' };

const agentId = 'b50f0da0-5a55-4da1-9758-56170a4eef12';

const ATTEMPTS = [
  { label: 'runtime_config.sandbox_mode', patch: { runtime_config: { sandbox_mode: 'danger-full-access' } } },
  { label: 'runtime_config.sandbox', patch: { runtime_config: { sandbox: 'danger-full-access' } } },
  { label: 'custom_args -s', patch: { custom_args: ['-s', 'danger-full-access'] } },
  { label: 'custom_args bypass', patch: { custom_args: ['--dangerously-bypass-approvals-and-sandbox'] } },
];

(async () => {
  const get = await fetch(`${base}/api/agents?workspace_id=${encodeURIComponent(ws)}`, {
    headers: { Authorization: `Bearer ${token}`, 'X-Workspace-ID': ws },
  });
  const list = await get.json();
  const arr = Array.isArray(list) ? list : (list.agents || list.items || list.data || []);
  const agent = arr.find((a) => a.id === agentId);
  if (!agent) { console.log('not found'); return; }

  for (const a of ATTEMPTS) {
    const res = await fetch(`${base}/api/agents/${agentId}`, {
      method: 'PUT', headers: H, body: JSON.stringify({ ...agent, ...a.patch }),
    });
    const t = await res.text();
    let j = {}; try { j = JSON.parse(t); } catch {}
    console.log(`${a.label.padEnd(32)} HTTP=${res.status} runtime_config=${JSON.stringify(j.runtime_config)} custom_args=${JSON.stringify(j.custom_args)}`);
    if (!res.ok) console.log('   ', t.slice(0, 200));
  }
})();
