// 向 Multica 智能体发一条真实任务并轮询结果（端到端验收）
// 用法: node multica_send.cjs <agent_id> "<prompt>" [最大轮询秒数]
const fs = require('fs');
const path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(process.env.USERPROFILE || 'C:/Users/lsb', '.multica', 'config.json'), 'utf8'));
const token = cfg.token || cfg.auth_token || cfg.api_token;
const ws = cfg.workspace_id || cfg.workspaceId;
const base = cfg.server_url || 'https://api.multica.ai';
const H = { Authorization: `Bearer ${token}`, 'X-Workspace-ID': ws, 'content-type': 'application/json' };

const agentId = process.argv[2];
const prompt = process.argv[3] || '只回复两个字：收到。不要调用任何工具。';
const maxSeconds = Number(process.argv[4] || 300);
// 最短内容阈值：默认 80 字。
// 来历：曾把只输出 24 字"开始只读检查"就卡死的会话误判成成功，故加了下限。
// 但默认 80 会把合法短回答（如"收到"）误判成中断 —— 发 ping 类任务时必须显式调小。
const minLen = Number(process.argv[5] || 80);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const textOf = (m) => (typeof m.content === 'string' ? m.content : JSON.stringify(m.content || ''));

(async () => {
  const r = await fetch(`${base}/api/chat/sessions`, {
    method: 'POST', headers: H,
    body: JSON.stringify({ agent_id: agentId, workspace_id: ws, title: prompt.slice(0, 30) }),
  });
  const j = await r.json();
  const sid = j.id || j.session_id || j.sessionId;
  if (!sid) { console.log('session 创建失败:', JSON.stringify(j).slice(0, 300)); return; }
  console.log('session:', sid);

  await fetch(`${base}/api/chat/sessions/${sid}/messages`, {
    method: 'POST', headers: H, body: JSON.stringify({ content: prompt }),
  });
  console.log('已发送任务，开始轮询...\n');

  let lastLen = -1;
  let stableCount = 0;
  for (let i = 0; i * 5 < maxSeconds; i++) {
    await sleep(5000);
    const r2 = await fetch(`${base}/api/chat/sessions/${sid}/messages`, { headers: H });
    const j2 = await r2.json();
    const msgs = Array.isArray(j2) ? j2 : (j2.messages || j2.items || j2.data || []);
    const assistant = msgs.filter((m) => m.role === 'assistant' || m.sender === 'assistant');
    const lastA = assistant[assistant.length - 1];
    if (!lastA) { console.log(`[${i * 5}s] 等待首条助手消息...`); continue; }
    const content = textOf(lastA);
    const status = lastA.status || lastA.state || '';

    if (content.length !== lastLen) {
      lastLen = content.length;
      stableCount = 0;
      console.log(`[${i * 5}s] 输出中 len=${content.length} status=${status}`);
    } else {
      stableCount++;
    }

    // 失败：出现 502 / provider 错误
    if (/502 Bad Gateway|unexpected status|provider_server_error/i.test(content)) {
      console.log('\n=== 失败 ===');
      console.log(content.slice(0, 1200));
      return;
    }
    // 成功判定要保守：status 明确完成，或内容够长且连续 6 次(30s)不再变化
    // 教训：曾把只输出 24 字"开始只读检查"的卡死会话判成"成功"，属误报
    const done = ['completed', 'done', 'succeeded', 'finished'].includes(String(status).toLowerCase());
    if (content.length >= minLen && (done || stableCount >= 6)) {
      console.log('\n=== 成功 ===');
      console.log(content.slice(0, 3000));
      return;
    }
    // 内容停住但明显过短 -> 判定为中断，不算成功
    if (content.length > 0 && content.length < minLen && stableCount >= 12) {
      console.log(`\n=== 疑似中断（输出停在 ${content.length} 字，60s 无进展）===`);
      console.log(content.slice(0, 1000));
      process.exitCode = 2;
      return;
    }
  }
  console.log(`\n=== 超时 ${maxSeconds}s，最后内容 ===`);
  const r3 = await fetch(`${base}/api/chat/sessions/${sid}/messages`, { headers: H });
  const j3 = await r3.json();
  const m3 = Array.isArray(j3) ? j3 : (j3.messages || j3.items || j3.data || []);
  const a3 = m3.filter((m) => m.role === 'assistant' || m.sender === 'assistant').pop();
  console.log(a3 ? textOf(a3).slice(0, 3000) : '(无助手输出)');
  process.exitCode = 3;
})();
