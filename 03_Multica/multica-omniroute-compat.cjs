const http = require('http');
const { URL } = require('url');

const listenPort = Number(process.env.COMPAT_PORT || 20130);
const upstream = process.env.OMNIROUTE_URL || 'http://127.0.0.1:20128';
const pinnedModel = process.env.PINNED_MODEL || 'deepseek1/deepseek-v4-flash';
const upstreamUrl = new URL(upstream);

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function textFromContent(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.map((part) => {
    if (typeof part === 'string') return part;
    if (part && typeof part.text === 'string') return part.text;
    if (part && typeof part.input_text === 'string') return part.input_text;
    return '';
  }).filter(Boolean).join('');
}

function responsesToChat(value) {
  const messages = [];
  if (value.instructions) messages.push({ role: 'system', content: value.instructions });
  for (const item of Array.isArray(value.input) ? value.input : []) {
    if (!item || typeof item !== 'object') continue;
    if (item.type === 'function_call_output') {
      messages.push({ role: 'tool', tool_call_id: item.call_id || item.id || '', content: textFromContent(item.output) });
      continue;
    }
    if (item.type === 'function_call') {
      messages.push({
        role: 'assistant',
        content: null,
        tool_calls: [{
          id: item.call_id || item.id || '',
          type: 'function',
          function: { name: item.name || '', arguments: item.arguments || '{}' },
        }],
      });
      continue;
    }
    const role = ['system', 'developer', 'user', 'assistant'].includes(item.role) ? item.role : 'user';
    messages.push({ role, content: textFromContent(item.content) });
  }
  if (!messages.length) messages.push({ role: 'user', content: '' });

  const out = {
    model: pinnedModel,
    messages,
    stream: Boolean(value.stream),
  };
  if (value.max_output_tokens != null) out.max_tokens = value.max_output_tokens;
  if (value.temperature != null) out.temperature = value.temperature;
  if (Array.isArray(value.tools) && value.tools.length) {
    out.tools = value.tools.filter((tool) => tool && tool.type === 'function').map((tool) => ({
      type: 'function',
      function: {
        name: tool.name || tool.function?.name || '',
        description: tool.description || tool.function?.description || '',
        parameters: tool.parameters || tool.function?.parameters || { type: 'object', properties: {} },
      },
    }));
  }
  if (value.tool_choice != null) out.tool_choice = value.tool_choice === 'auto' ? 'auto' : value.tool_choice;
  return out;
}

function responseJsonFromChat(chat) {
  const choice = chat?.choices?.[0] || {};
  const message = choice.message || {};
  const output = [];
  if (message.content) {
    output.push({
      id: `msg_${chat.id || 'compat'}`,
      type: 'message',
      role: 'assistant',
      content: [{ type: 'output_text', text: message.content, annotations: [] }],
      status: 'completed',
    });
  }
  for (const call of message.tool_calls || []) {
    output.push({
      id: call.id || `fc_${chat.id || 'compat'}`,
      type: 'function_call',
      call_id: call.id || `call_${chat.id || 'compat'}`,
      name: call.function?.name || '',
      arguments: call.function?.arguments || '{}',
      status: 'completed',
    });
  }
  return {
    id: `resp_${chat.id || 'compat'}`,
    object: 'response',
    created_at: Math.floor(Date.now() / 1000),
    model: chat.model || pinnedModel,
    status: 'completed',
    background: false,
    error: null,
    output,
    output_text: message.content || '',
    usage: chat.usage || null,
  };
}

function sse(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function streamChatAsResponses(upstreamRes, res) {
  res.writeHead(upstreamRes.statusCode || 502, {
    'content-type': 'text/event-stream',
    'cache-control': 'no-cache',
    connection: 'close',
  });
  const responseId = `resp_compat_${Date.now()}`;
  sse(res, 'response.created', {
    type: 'response.created',
    response: { id: responseId, object: 'response', status: 'in_progress', model: pinnedModel, output: [] },
  });
  sse(res, 'response.output_item.added', {
    type: 'response.output_item.added',
    output_index: 0,
    item: { id: `msg_${responseId}`, type: 'message', role: 'assistant', content: [] },
  });

  let buffer = '';
  let outputText = '';
  let toolCalls = [];
  function consumeLine(line) {
    if (!line.startsWith('data:')) return;
    const raw = line.slice(5).trim();
    if (!raw || raw === '[DONE]') return;
    let packet;
    try { packet = JSON.parse(raw); } catch { return; }
    const delta = packet.choices?.[0]?.delta || {};
    if (delta.content) {
      outputText += delta.content;
      sse(res, 'response.output_text.delta', { type: 'response.output_text.delta', output_index: 0, content_index: 0, delta: delta.content });
    }
    for (const call of delta.tool_calls || []) {
      const index = call.index || 0;
      toolCalls[index] ||= { id: '', name: '', arguments: '' };
      if (call.id) toolCalls[index].id = call.id;
      if (call.function?.name) toolCalls[index].name += call.function.name;
      if (call.function?.arguments) toolCalls[index].arguments += call.function.arguments;
    }
  }
  upstreamRes.on('data', (chunk) => {
    buffer += chunk.toString('utf8');
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || '';
    for (const line of lines) consumeLine(line);
  });
  upstreamRes.on('end', () => {
    if (buffer) consumeLine(buffer);
    for (const call of toolCalls) {
      if (!call) continue;
      sse(res, 'response.output_item.done', {
        type: 'response.output_item.done',
        output_index: 0,
        item: { id: call.id || `call_${responseId}`, type: 'function_call', call_id: call.id || `call_${responseId}`, name: call.name, arguments: call.arguments, status: 'completed' },
      });
    }
    sse(res, 'response.completed', {
      type: 'response.completed',
      response: { id: responseId, object: 'response', status: 'completed', model: pinnedModel, output_text: outputText, output: outputText ? [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: outputText, annotations: [] }] }] : [] },
    });
    res.end();
  });
  upstreamRes.on('error', (err) => {
    if (!res.writableEnded) {
      sse(res, 'error', { type: 'error', error: { message: err.message } });
      res.end();
    }
  });
}

function callUpstream(path, method, headers, body, res, originalValue) {
  const outHeaders = { ...headers, host: upstreamUrl.host, 'content-length': body.length, connection: 'close' };
  delete outHeaders['transfer-encoding'];
  delete outHeaders['Transfer-Encoding'];
  delete outHeaders.expect;
  delete outHeaders.Expect;
  const request = http.request({
    protocol: upstreamUrl.protocol,
    hostname: upstreamUrl.hostname,
    port: Number(upstreamUrl.port || 80),
    path,
    method,
    headers: outHeaders,
  }, (upstreamRes) => {
    const isStream = Boolean(originalValue?.stream);
    if (isStream && path === '/v1/chat/completions') return streamChatAsResponses(upstreamRes, res);
    let data = '';
    upstreamRes.setEncoding('utf8');
    upstreamRes.on('data', (chunk) => { data += chunk; });
    upstreamRes.on('end', () => {
      if (path === '/v1/chat/completions' && originalValue) {
        try {
          const chat = JSON.parse(data);
          const response = responseJsonFromChat(chat);
          res.writeHead(upstreamRes.statusCode || 502, { 'content-type': 'application/json', connection: 'close' });
          res.end(JSON.stringify(response));
          return;
        } catch {}
      }
      res.writeHead(upstreamRes.statusCode || 502, { 'content-type': upstreamRes.headers['content-type'] || 'application/json', connection: 'close' });
      res.end(data);
    });
  });
  request.on('error', (err) => {
    if (!res.headersSent) res.writeHead(502, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: { message: `compat upstream error: ${err.message}` } }));
  });
  request.end(body);
}

const server = http.createServer(async (req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', mode: 'responses-to-chat', pinnedModel, upstream }));
    return;
  }
  if (req.url === '/v1/models') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ object: 'list', data: [{ id: '1', object: 'model', owned_by: 'omniroute-compat' }] }));
    return;
  }
  if (req.method !== 'POST' || req.url !== '/v1/responses') {
    res.writeHead(404, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: { message: 'Only POST /v1/responses is supported' } }));
    return;
  }
  try {
    const raw = await readBody(req);
    const value = JSON.parse(raw.toString('utf8'));
    const chatBody = Buffer.from(JSON.stringify(responsesToChat(value)));
    const headers = { ...req.headers, 'content-type': 'application/json' };
    delete headers['content-length'];
    delete headers['transfer-encoding'];
    callUpstream('/v1/chat/completions', 'POST', headers, chatBody, res, value);
  } catch (err) {
    res.writeHead(400, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: { message: err.message } }));
  }
});

server.listen(listenPort, '127.0.0.1', () => {
  console.log(`Responses compatibility proxy listening on http://127.0.0.1:${listenPort}/v1`);
  console.log(`Pinned upstream model: ${pinnedModel}; upstream: ${upstream}`);
});
