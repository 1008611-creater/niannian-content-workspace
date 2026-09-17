// 用 PUT /api/agents/{id}/env + custom_env 字段，注入本地直连环境变量
// 根因：HTTP_PROXY=127.0.0.1:62941 且 NO_PROXY 为空，Codex(Rust/reqwest) 把发往
// 127.0.0.1:20128/20130 的请求也送进代理，代理转不出去返回 502 Bad Gateway。
const fs = require('fs');
const path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(process.env.USERPROFILE || 'C:/Users/lsb', '.multica', 'config.json'), 'utf8'));
const token = cfg.token || cfg.auth_token || cfg.api_token;
const ws = cfg.workspace_id || cfg.workspaceId;
const base = cfg.server_url || 'https://api.multica.ai';
const H = { Authorization: `Bearer ${token}`, 'X-Workspace-ID': ws, 'content-type': 'application/json' };

const NO_PROXY_VALUE = '127.0.0.1,localhost,::1,0.0.0.0,[::1],10.*,172.16.*,192.168.*';
const CUSTOM_ENV = {
  NO_PROXY: NO_PROXY_VALUE,
  no_proxy: NO_PROXY_VALUE,
};

(async () => {
  const get = await fetch(`${base}/api/agents?workspace_id=${encodeURIComponent(ws)}`, {
    headers: { Authorization: `Bearer ${token}`, 'X-Workspace-ID': ws },
  });
  const list = await get.json();
  const arr = Array.isArray(list) ? list : (list.agents || list.items || list.data || []);

  for (const agent of arr) {
    const res = await fetch(`${base}/api/agents/${agent.id}/env`, {
      method: 'PUT', headers: H, body: JSON.stringify({ custom_env: CUSTOM_ENV }),
    });
    const text = await res.text();
    let stored = '';
    try { stored = JSON.stringify(JSON.parse(text).custom_env || {}); } catch {}
    console.log(`${agent.name.padEnd(22)} HTTP=${res.status} env=${stored}`);
  }
})();
