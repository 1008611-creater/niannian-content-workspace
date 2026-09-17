// 创建业务线子智能体（从 Mika 的 runtime 派生）
// 用法：node multica_create_agents.cjs
const fs = require('fs');
const path = require('path');

const HOME = process.env.USERPROFILE || 'C:/Users/lsb';
const cfg = JSON.parse(fs.readFileSync(path.join(HOME, '.multica', 'config.json'), 'utf8'));
const token = cfg.token || cfg.auth_token || cfg.api_token;
const ws = cfg.workspace_id || cfg.workspaceId;
const base = cfg.server_url;

const RUNTIME_ID = '03cbbd39-43d5-47c2-b2f1-76e02e453afe'; // Mika 的 runtime
const MODEL = 'omni-safe'; // 已实测 /v1/responses 返回 200

const PLAN = [
  {
    name: '电商',
    file: 'E:/WORKBUDDY/Claw/SOP/agents/instructions-电商.md',
    description: '电商变现线专项：虚拟资料、橱窗上架、自动发货。产出落盘文件，结果回报总控。',
  },
  {
    name: '转绘',
    file: 'E:/WORKBUDDY/Claw/SOP/agents/instructions-转绘.md',
    description: '短剧漫剧转绘复刻线专项：选品、结构、资产、分镜。产出落盘文件，结果回报总控。',
  },
];

(async () => {
  let firstOk = true;
  for (const item of PLAN) {
    const instructions = fs.readFileSync(item.file, 'utf8');
    const body = {
      workspace_id: ws,
      name: item.name,
      description: item.description,
      instructions,
      runtime_id: RUNTIME_ID,
      runtime_bound: true,
      model: MODEL,
      max_concurrent_tasks: 2,
    };
    const res = await fetch(`${base}/api/agents`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Workspace-ID': ws,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    console.log(`\n=== ${item.name} -> HTTP ${res.status} ===`);
    console.log(text.slice(0, 900));
    if (!res.ok) { firstOk = false; break; }
  }
  if (!firstOk) console.log('\n已中止：第一个创建失败，未继续创建后续智能体。');
})();
