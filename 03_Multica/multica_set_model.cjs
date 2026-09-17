// 把指定 Multica 智能体的模型改成目标值（默认组合1 = "1"）
const fs = require('fs');
const path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(process.env.USERPROFILE || 'C:/Users/lsb', '.multica', 'config.json'), 'utf8'));
const token = cfg.token || cfg.auth_token || cfg.api_token;
const ws = cfg.workspace_id || cfg.workspaceId;
const base = cfg.server_url || 'https://api.multica.ai';

const agentId = process.argv[2];
const model = process.argv[3] || '1';

(async () => {
  // 先读取现有定义，避免 PUT 覆盖掉其他字段
  const get = await fetch(`${base}/api/agents?workspace_id=${encodeURIComponent(ws)}`, {
    headers: { Authorization: `Bearer ${token}`, 'X-Workspace-ID': ws },
  });
  const list = await get.json();
  const arr = Array.isArray(list) ? list : (list.agents || list.items || list.data || []);
  const agent = arr.find((a) => a.id === agentId);
  if (!agent) { console.log('agent not found:', agentId); return; }

  const body = { ...agent, model };
  const res = await fetch(`${base}/api/agents/${agentId}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Workspace-ID': ws,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  console.log('HTTP', res.status);
  console.log(text.slice(0, 1200));
})();
