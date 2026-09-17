// 透明抓包代理：Multica/Codex -> 本机 20130 -> OmniRoute 20128
// 原样转发，把真实请求体与上游响应写盘，用来定位空 502 到底死在哪。
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const listenPort = Number(process.env.SNIFF_PORT || 20130);
const upstream = process.env.OMNIROUTE_URL || 'http://127.0.0.1:20128';
const upstreamUrl = new URL(upstream);
const outDir = process.env.SNIFF_OUT || path.join(__dirname, 'sniff');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const log = (msg) => {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  fs.appendFileSync(path.join(outDir, 'traffic.log'), line);
  process.stdout.write(line);
};

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const stamp = Date.now();
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', mode: 'sniffer', upstream }));
    return;
  }

  const raw = await readBody(req).catch(() => Buffer.alloc(0));
  let parsed = null;
  try { parsed = JSON.parse(raw.toString('utf8')); } catch {}

  const summary = {
    stamp,
    url: req.url,
    method: req.method,
    bytes: raw.length,
    model: parsed?.model ?? null,
    stream: parsed?.stream ?? null,
    tools: Array.isArray(parsed?.tools) ? parsed.tools.length : 0,
    instructionsLen: typeof parsed?.instructions === 'string' ? parsed.instructions.length : 0,
    inputItems: Array.isArray(parsed?.input) ? parsed.input.length : (Array.isArray(parsed?.messages) ? parsed.messages.length : 0),
    headers: Object.fromEntries(Object.entries(req.headers).map(([k, v]) => [k, k.toLowerCase() === 'authorization' ? 'Bearer [REDACTED]' : v])),
  };
  fs.writeFileSync(path.join(outDir, `${stamp}-request.json`), JSON.stringify({ summary, body: parsed ?? raw.toString('utf8').slice(0, 200000) }, null, 2));
  log(`REQ ${req.method} ${req.url} bytes=${raw.length} model=${summary.model} stream=${summary.stream} tools=${summary.tools} instrLen=${summary.instructionsLen} items=${summary.inputItems}`);

  const outHeaders = { ...req.headers, host: upstreamUrl.host, 'content-length': raw.length, connection: 'close' };
  delete outHeaders['transfer-encoding'];
  delete outHeaders['Transfer-Encoding'];
  delete outHeaders.expect;
  delete outHeaders.Expect;

  const started = Date.now();
  const proxy = http.request(
    {
      protocol: upstreamUrl.protocol,
      hostname: upstreamUrl.hostname,
      port: Number(upstreamUrl.port || 80),
      path: req.url,
      method: req.method,
      headers: outHeaders,
    },
    (upstreamRes) => {
      log(`UPSTREAM HEADERS status=${upstreamRes.statusCode} ct=${upstreamRes.headers['content-type']} after=${Date.now() - started}ms`);
      const chunks = [];
      upstreamRes.on('data', (c) => chunks.push(c));
      upstreamRes.on('end', () => {
        const buf = Buffer.concat(chunks);
        const text = buf.toString('utf8');
        log(`UPSTREAM DONE status=${upstreamRes.statusCode} bytes=${buf.length} total=${Date.now() - started}ms bodyHead=${JSON.stringify(text.slice(0, 300))}`);
        fs.writeFileSync(path.join(outDir, `${stamp}-response.txt`), `HTTP ${upstreamRes.statusCode}\n${JSON.stringify(upstreamRes.headers, null, 2)}\n\n${text.slice(0, 200000)}`);
        res.writeHead(upstreamRes.statusCode || 502, {
          'content-type': upstreamRes.headers['content-type'] || 'application/json',
          connection: 'close',
        });
        res.end(buf);
      });
      upstreamRes.on('error', (err) => {
        log(`UPSTREAM STREAM ERROR ${err.message} after=${Date.now() - started}ms`);
        if (!res.headersSent) res.writeHead(502, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: { message: `sniffer upstream stream error: ${err.message}` } }));
      });
    }
  );

  proxy.on('error', (err) => {
    log(`UPSTREAM CONNECT ERROR ${err.code || ''} ${err.message} after=${Date.now() - started}ms`);
    if (!res.headersSent) res.writeHead(502, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: { message: `sniffer upstream error: ${err.message}` } }));
  });

  proxy.setTimeout(600000, () => {
    log(`UPSTREAM TIMEOUT after=${Date.now() - started}ms`);
    proxy.destroy(new Error('upstream timeout 600s'));
  });

  proxy.end(raw);
});

server.listen(listenPort, '127.0.0.1', () => {
  log(`sniffer listening on http://127.0.0.1:${listenPort} -> ${upstream} ; out=${outDir}`);
});
