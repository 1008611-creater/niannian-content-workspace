// 读取 Multica 最近会话的最终消息内容（验收用）
const fs = require('fs');
const path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(process.env.USERPROFILE || 'C:/Users/lsb', '.multica', 'config.json'), 'utf8'));
const token = cfg.token || cfg.auth_token || cfg.api_token;
const ws = cfg.workspace_id || cfg.workspaceId;
const base = cfg.server_url || 'https://api.multica.ai';
const H = { Authorization: `Bearer ${token}`, 'X-Workspace-ID': ws, 'content-type': 'application/json' };

(async () => {
  const r = await fetch(`${base}/api/chat/sessions?workspace_id=${encodeURIComponent(ws)}&limit=8`, { headers: H });
  const t = await r.text();
  let j; try { j = JSON.parse(t); } catch { console.log('sessions non-json:', t.slice(0, 300)); return; }
  const sessions = Array.isArray(j) ? j : (j.sessions || j.items || j.data || []);
  console.log('sessions:', sessions.length);
  for (const s of sessions.slice(0, 6)) {
    const mr = await fetch(`${base}/api/chat/sessions/${s.id}/messages`, { headers: H });
    const mt = await mr.text();
    let mj; try { mj = JSON.parse(mt); } catch { continue; }
    const msgs = Array.isArray(mj) ? mj : (mj.messages || mj.items || mj.data || []);
    const assistant = msgs.filter((m) => m.role === 'assistant' || m.sender === 'assistant');
    const lastA = assistant[assistant.length - 1];
    const content = lastA ? (typeof lastA.content === 'string' ? lastA.content : JSON.stringify(lastA.content)) : '(无助手消息)';
    console.log('---');
    console.log('title :', s.title);
    console.log('id    :', s.id);
    console.log('status:', s.status, '| msgs:', msgs.length);
    console.log('助手  :', content.slice(0, 300).replace(/\s+/g, ' '));
  }
})();
