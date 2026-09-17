// 更新 Multica 智能体：名字 / 指令 / 模型 / 并发
// 用法: node multica_agent_update.cjs <agent_id> <指令文本文件> [模型] [并发]
const fs = require('fs');
const path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(process.env.USERPROFILE || 'C:/Users/lsb', '.multica', 'config.json'), 'utf8'));
const token = cfg.token || cfg.auth_token || cfg.api_token;
const ws = cfg.workspace_id || cfg.workspaceId;
const base = cfg.server_url || 'https://api.multica.ai';
const H = { Authorization: `Bearer ${token}`, 'X-Workspace-ID': ws, 'content-type': 'application/json' };

const [, , agentId, instrFile, model, conc] = process.argv;

(async () => {
  const get = await fetch(`${base}/api/agents?workspace_id=${encodeURIComponent(ws)}`, {
    headers: { Authorization: `Bearer ${token}`, 'X-Workspace-ID': ws },
  });
  const list = await get.json();
  const arr = Array.isArray(list) ? list : (list.agents || list.items || list.data || []);
  const agent = arr.find((a) => a.id === agentId);
  if (!agent) { console.log('agent not found:', agentId); return; }

  const body = { ...agent };
  if (instrFile && fs.existsSync(instrFile)) {
    body.instructions = fs.readFileSync(instrFile, 'utf8');
  }
  if (model) body.model = model;
  if (conc) body.max_concurrent_tasks = Number(conc);

  const res = await fetch(`${base}/api/agents/${agentId}`, {
    method: 'PUT', headers: H, body: JSON.stringify(body),
  });
  const text = await res.text();
  console.log('HTTP', res.status);
  try {
    const j = JSON.parse(text);
    console.log('name    :', j.name);
    console.log('model   :', j.model);
    console.log('并发    :', j.max_concurrent_tasks);
    console.log('指令长度:', (j.instructions || '').length, '字符');
  } catch {
    console.log(text.slice(0, 400));
  }
})();
