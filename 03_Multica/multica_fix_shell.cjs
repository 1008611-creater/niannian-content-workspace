// 修复 Codex shell error 1920：
// 1) 把含真实 pwsh.exe 的目录顶到 PATH 最前（盖掉 WindowsApps 零字节存根）
// 2) 继续保留 NO_PROXY 直连本地网关
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const cfg = JSON.parse(fs.readFileSync(path.join(process.env.USERPROFILE || 'C:/Users/lsb', '.multica', 'config.json'), 'utf8'));
const token = cfg.token || cfg.auth_token || cfg.api_token;
const ws = cfg.workspace_id || cfg.workspaceId;
const base = cfg.server_url || 'https://api.multica.ai';
const H = { Authorization: `Bearer ${token}`, 'X-Workspace-ID': ws, 'content-type': 'application/json' };

const SHIM_DIR = 'E:\\WORKBUDDY\\Claw\\bin';
const NO_PROXY_VALUE = '127.0.0.1,localhost,::1,0.0.0.0,[::1],10.*,172.16.*,192.168.*';

function regRead(key, valueName) {
  try {
    const out = execSync(`reg query "${key}" /v "${valueName}"`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const m = out.match(/REG_(?:EXPAND_)?SZ\s+(.*)$/m);
    return m ? m[1].trim() : '';
  } catch { return ''; }
}

const sysRoot = process.env.SystemRoot || 'C:\\Windows';
const rawPath = [
  regRead('HKCU\\Environment', 'Path'),
  regRead('HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment', 'Path'),
].filter(Boolean).join(';');

// 展开 %SystemRoot% / %SYSTEMROOT% 之类，避免子进程拿到未展开的字面量
const expanded = rawPath
  .replace(/%SystemRoot%/gi, sysRoot)
  .replace(/%SYSTEMROOT%/gi, sysRoot)
  .replace(/%ProgramFiles%/gi, process.env['ProgramFiles'] || 'C:\\Program Files')
  .replace(/%USERPROFILE%/gi, process.env.USERPROFILE || '');

const newPath = `${SHIM_DIR};${expanded}`;
console.log('shim 目录:', SHIM_DIR);
console.log('新 PATH 长度:', newPath.length);
console.log('前 60 字符:', newPath.slice(0, 60));

(async () => {
  const get = await fetch(`${base}/api/agents?workspace_id=${encodeURIComponent(ws)}`, {
    headers: { Authorization: `Bearer ${token}`, 'X-Workspace-ID': ws },
  });
  const list = await get.json();
  const arr = Array.isArray(list) ? list : (list.agents || list.items || list.data || []);

  for (const agent of arr) {
    // Hermes runtime 不依赖 pwsh，跳过，避免不必要的环境改动
    const isHermes = String(agent.runtime_id) === '39cec838-11ba-454a-8b02-993e994f0dd1';
    if (isHermes) { console.log(`skip ${agent.name} (Hermes)`); continue; }

    const res = await fetch(`${base}/api/agents/${agent.id}/env`, {
      method: 'PUT', headers: H,
      body: JSON.stringify({
        custom_env: {
          PATH: newPath,
          Path: newPath,
          NO_PROXY: NO_PROXY_VALUE,
          no_proxy: NO_PROXY_VALUE,
        },
      }),
    });
    const text = await res.text();
    let keys = '';
    try { keys = Object.keys(JSON.parse(text).custom_env || {}).join(','); } catch {}
    console.log(`${agent.name.padEnd(22)} HTTP=${res.status} keys=[${keys}]`);
    if (!res.ok) console.log('   ', text.slice(0, 200));
  }
})();
