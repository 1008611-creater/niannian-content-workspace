// 列出 Multica 智能体（输出脱敏）
const fs = require('fs');
const path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(process.env.USERPROFILE || 'C:/Users/lsb', '.multica', 'config.json'), 'utf8'));
const token = cfg.token || cfg.auth_token || cfg.api_token;
const ws = cfg.workspace_id || cfg.workspaceId;
const base = cfg.server_url || 'https://api.multica.ai';

(async () => {
  const res = await fetch(`${base}/api/agents?workspace_id=${encodeURIComponent(ws)}`, {
    headers: { Authorization: `Bearer ${token}`, 'X-Workspace-ID': ws, 'content-type': 'application/json' },
  });
  const text = await res.text();
  if (!res.ok) { console.log('HTTP', res.status, text.slice(0, 800)); return; }
  let data;
  try { data = JSON.parse(text); } catch { console.log('non-json:', text.slice(0, 800)); return; }
  const list = Array.isArray(data) ? data : (data.agents || data.items || data.data || []);
  console.log('workspace:', ws);
  for (const a of list) {
    console.log('---');
    console.log('name      :', a.name);
    console.log('id        :', a.id);
    console.log('runtime_id:', a.runtime_id || a.runtimeId);
    console.log('model     :', a.model);
    console.log('provider  :', a.provider || a.runtime_type || '');
    console.log('enabled   :', a.enabled ?? a.is_active ?? '');
    console.log('skills    :', Array.isArray(a.skill_ids) ? a.skill_ids.length : (Array.isArray(a.skills) ? a.skills.length : 0));
    console.log('maxConc   :', a.max_concurrent_tasks ?? '');
  }
})();
