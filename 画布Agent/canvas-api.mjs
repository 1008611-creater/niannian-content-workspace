// 画布 Agent 直连工具（绕过 MCP，直接调本机 Agent 的 /api/tools）
//
// 用法：
//   node canvas-api.mjs --health            健康检查
//   node canvas-api.mjs --config            查看 Agent 协议版本
//   node canvas-api.mjs canvas_get_state    读取当前画布
//   node canvas-api.mjs canvas_list_projects '{"pageSize":20}'
//   node canvas-api.mjs <工具名> '{"参数":...}'
//
// 令牌从 %USERPROFILE%\.infinite-canvas\canvas-agent.json 读取，不会打印。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const cfgPath = path.join(os.homedir(), ".infinite-canvas", "canvas-agent.json");
const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
const base = cfg.url.replace(/\/+$/, "");
const headers = { "content-type": "application/json", "x-canvas-agent-token": cfg.token };

async function get(p) {
  const r = await fetch(base + p, { headers });
  return { status: r.status, body: await r.text() };
}
async function call(name, input) {
  const r = await fetch(base + "/api/tools", { method: "POST", headers, body: JSON.stringify({ name, input }) });
  return { status: r.status, body: await r.text() };
}

const [cmd, arg] = process.argv.slice(2);
if (!cmd || cmd === "--help" || cmd === "-h") {
  console.log(fs.readFileSync(new URL(import.meta.url).pathname.replace(/^\//, "").replace(/\/$/, ""), "utf8").split("\n").slice(0, 12).join("\n"));
} else if (cmd === "--health") {
  const r = await get("/health");
  console.log("HTTP " + r.status);
  try { console.log(JSON.stringify(JSON.parse(r.body), null, 2)); } catch { console.log(r.body); }
} else if (cmd === "--config") {
  const r = await get("/config");
  console.log("HTTP " + r.status + " " + r.body.slice(0, 500));
} else {
  let input = {};
  if (arg) { try { input = JSON.parse(arg); } catch (e) { console.error("参数不是合法 JSON: " + e.message); process.exit(2); } }
  const r = await call(cmd, input);
  let out = r.body;
  try { out = JSON.stringify(JSON.parse(r.body), null, 2); } catch {}
  console.log("HTTP " + r.status);
  console.log(out.length > 24000 ? out.slice(0, 24000) + "\n...[已截断]" : out);
}
