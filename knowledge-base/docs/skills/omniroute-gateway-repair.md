> **⚠️ 2026-09-17：OmniRoute 已整体删除。**
> 本文件是**历史快照**，保留仅用于理解旧记录。
> `.omniroute` 目录、npm 包、命令入口、开机启动项、看门狗、视觉桥全部已清除，
> **文中所有命令（`omniroute serve`、`or_*.cjs`、`curl 127.0.0.1:20128`）一律作废。**
> 当前 LLM 通路是**直连 McGrox**，排障见 `SOP/17-故障与运维一册.md` 第二节。

# 技能：omniroute-gateway-repair

> 源：`C:/Users/lsb/.workbuddy/skills/omniroute-gateway-repair/SKILL.md`
> **该目录已于 2026-09-17 移出**，现存放于
> `E:\codex\_quarantine\Claw-20260917-omniroute\skills\omniroute-gateway-repair\SKILL.md`。


# OmniRoute 网关排障与修复

本机 OmniRoute 是所有 AI 客户端的统一入口，它一挂，Codex、Multica 会**同时**全挂。

## 0. 先记住三个支点（能省 80% 时间）

1. **Multica 内部调用的是本机 codex CLI**，和 Codex Desktop **共用 `~/.codex/config.toml`**。
   排查 Multica 报错时先看它的日志：`~/.multica/profiles/*/daemon.log`。
   改一份配置，两边同时恢复。
   **通常不需要重启客户端**：daemon 每个任务都 spawn 一个新的 codex 进程（日志里能看到
   `codex finished ... pid=NNNN`），新进程会重新读 config.toml。开个**新会话**就生效；
   只有正在跑的旧会话还持有旧配置，那些才需要重开。
   验证有没有真的恢复：`grep -n "No active credentials" daemon.log | tail -3` 看最后一条错误的时间戳，
   以及 `awk '$0>="<时间>"' daemon.log | grep codex` 看之后有没有成功任务。**没有新任务记录
   不等于修好了**，只是没人调用。
2. **网关状态不可全信**。健康检查超时默认只有 **5 秒**，而中转站普遍要 10-12 秒响应，
   于是好渠道被误标成 `credits_exhausted` / `error`。**直连 curl 才是真相**。
3. **改 `provider_nodes.base_url` 没用**。真正生效的是
   `provider_connections.provider_specific_data` 里的 `baseUrl`，每条连接各存一份。
4. **`baseUrl` 必须带 `/v1`**。"渠道坏了"多数时候只是少了它，上游返回 HTML 被当成 JSON 解析失败（见第 9 节）。
5. **池子里的死节点会拖慢每一次调用**。网关串行重试，不可达节点每次白等 5-10 秒（见第 8 节）。

## 1. 快速定位

```bash
# 网关活着吗（PID 是谁）
netstat -ano | grep ":20128" | grep -i listen
# 网关自报的错误（最关键，直接给根因）
curl -s -m 30 -X POST http://127.0.0.1:20128/v1/responses \
  -H "Authorization: Bearer <网关key>" -H "Content-Type: application/json" \
  -d '{"model":"<模型>","input":"hi","max_output_tokens":16}'
```

常见错误 → 含义：

| 错误 | 真实含义 |
|---|---|
| `No active credentials for provider: codex` | 模型写成**裸名**（如 `gpt-5.6-sol`），被解析成不存在的 provider `codex`。要写 `openai/gpt-5.6-sol` 或用已配别名的名字 |
| `No active credentials for provider: X` | X 池里所有连接都被禁用/标记失败 |
| `Invalid JSON response from provider` + `<!doctype` | **URL 拼错**，打到网页上了。base_url 少了 `/v1` |
| `reset after 24s` | 上游太慢，超过网关 24 秒容忍；或 apiType 用错协议 |
| `400 model_not_allowed` | 该渠道令牌不支持这个模型（渠道没坏，是模型不匹配） |
| `402 余额不足` | 上游账号真没钱 |

## 2. 查数据库（唯一真相源）

```bash
DB=C:/Users/lsb/.omniroute/storage.sqlite
DRV=C:/Users/lsb/AppData/Roaming/npm/node_modules/omniroute/node_modules/better-sqlite3
```
用 `node`（托管版 `C:/Users/lsb/.workbuddy/binaries/node/versions/22.22.2-2/node.exe`）+ `require` 读（**用 .cjs，ESM 会报 URL scheme 错**）。

关键表：
- `provider_connections` — 每条渠道的 `is_active` / `test_status` / `priority` / `default_model`，以及 `provider_specific_data`（含真实 `baseUrl`）
- `provider_nodes` — 自定义节点（**仅作元信息，改它不生效**）
- `key_value` — `modelAliases::*` 模型别名指向、`settings::visionBridge*`
- `model_capability_overrides` — 能力覆盖（可用来强制走视觉桥）
- `call_logs` — 每次请求的真实错误摘要，排查必看

**先备份再改**：`cp storage.sqlite storage.sqlite.bak-$(date +%Y%m%d)`

## 3. 直连验证上游（判定渠道到底死没死）

网关说渠道死了，要自己验。key 通常在 `~/.omniroute/.env`（`VISION_BRIDGE_API_KEY` 等）。

优先测 `/v1/chat/completions`——**多数中转站不支持 Responses API**：
```bash
curl -s -m 30 https://<上游>/v1/chat/completions -H "Authorization: Bearer <key>" \
  -H "Content-Type: application/json" \
  -d '{"model":"<m>","messages":[{"role":"user","content":"hi"}],"max_tokens":16}'
```
若返回 `RESPONSES_MODEL_NOT_SUPPORTED` → 该渠道只能用 `apiType: chat`。

## 4. 改配置

写回 `provider_specific_data`（注意是 JSON 字符串，要整体解析再改再写回）：
```js
psd.baseUrl = 'https://xxx/v1';
psd.apiType = 'chat';    // 多数中转站不支持 responses
psd.autoSync = false;    // 防止自动同步覆盖回去
```

复活被误杀的连接：
```sql
UPDATE provider_connections SET
  is_active=1, test_status='active', error_code=NULL, last_error=NULL,
  last_error_at=NULL, backoff_level=0, rate_limited_until=NULL, priority=N
WHERE provider='...' AND name='...';
```

写入 API Key 需要按 OmniRoute 格式加密（AES-256-GCM）：
```
key = scryptSync(STORAGE_ENCRYPTION_KEY, "omniroute-field-encryption-v1", 32)
存储格式 = enc:v1:<iv_hex>:<ciphertext_hex>:<authTag_hex>
```
STORAGE_ENCRYPTION_KEY 在 `~/.omniroute/.env`。**写前先加密→解密自检**，不过就别写。

## 5. 重启网关

```bash
# 找 PID 并 kill（守护进程会自动拉起新的）
PID=$(netstat -ano | grep ":20128" | grep -i listen | head -1 | awk '{print $NF}')
MSYS_NO_PATHCONV=1 taskkill /PID $PID /F
# 等自动重启（约 30-60s）
```
- **Git Bash 里 `taskkill` 必须加 `MSYS_NO_PATHCONV=1`**，否则 `/PID` 被转成 `//PID` 报参数错。
- 若没有守护进程自动拉起，用 `run_in_background` 跑官方 CLI：
  `cd ~/.omniroute && node <npm>/omniroute/bin/omniroute.mjs serve`
  （直接跑 `dist/server-ws.mjs` 会默认 3000 端口，因为它不加载 `.env`）
- 启动耗时约 **60 秒**，别急着判定失败。

## 6. 验收（必须做，别只改不测）

纯文本 + 视觉各测一遍，视觉图要 **≥10x10**（1x1 会被 qwen 拒：`height:1 must be larger than 10`）。
生成测试图用纯 node 写 PNG（`E:\WORKBUDDY\Claw\make_png.cjs` 可复用，PowerShell 的 `Add-Type` 被安全策略拦）。

现成脚本（在 `E:\WORKBUDDY\Claw\`）：
- `or_prov.cjs` — 列出所有连接及状态
- `or_psd.cjs` — 列出每条连接的**真实上游地址**
- `or_verify.cjs` — 端到端验收（纯文本 + 视觉 + deepseek）
- `or_final.cjs` — 网关重测 + 多路径直连探测（含 DNS 解析），判定渠道到底死没死
- `or_stable.cjs` — 某模型稳定性压测（5 次文本 + 视觉），决定能否设为默认
- `or_optimize.cjs` — 停用死节点 + 降级不可达节点 + 置顶可用节点
- `or_check.cjs` — 改完后的一键验收（terra/qwen/deepseek 文本+视觉）
- `make_png.cjs` — 纯 node 生成测试用 PNG

## 7. 视觉模型配置

- 视觉桥配置在 `~/.omniroute/.env`：`VISION_BRIDGE_BASE_URL` / `_API_KEY` / `_MODEL`；
  开关在数据库 `settings::visionBridgeEnabled`、`visionBridgeTimeout`（默认 60000，够用）。
- 视觉桥**只在目标模型被判定为不支持视觉时才接管**。若某模型目录里标了 `vision=true`
  但上游令牌其实不支持图片，请求会直发上游然后 400。此时加覆盖强制走视觉桥：
  ```sql
  INSERT OR REPLACE INTO model_capability_overrides
    (provider, model_id, override_key, override_value, refreshed_at)
  VALUES ('openai','gpt-5.6-sol','vision','false',<now>);
  ```
- 最终配置写进 `~/.codex/config.toml` 的 `model =`，改前先备份。

## 8. 提速：死节点是隐形杀手（2026-08-28 实测，效果最大的一步）

网关按 `priority` 从小到大**串行**尝试连接，遇到不可达节点要等满超时才换下一个。
池子里藏着一个 TCP 都连不上的节点，就会给**每一次**调用加上 5-10 秒。

**判据**：`curl -w` 看 `time_connect`。
- `connect=0.000000s` + 退出码 28 → **网络层不可达**（连 SYN 都没完成），不是 key、不是 TLS 问题
- `connect` 有值但 http=000 → TLS/协议问题
- 对照一个已知可用的域名一起测，排除本机网络整体故障

**处理**：不可达/失效节点**降 priority 到 8-9**（保留兜底，不删除；渠道可能哪天恢复），
死域名节点直接 `is_active=0`。改完重启网关。

实测收益（清掉 `zzzzz.dpdns.org` 死节点 + 降级不可达节点后）：

| 项目 | 优化前 | 优化后 |
|---|---|---|
| qwen3.8-max 文本 | 7.8-10.1s | **2.6-4.5s** |
| qwen3.8-max 视觉 | 11.6s | **7.9s** |
| deepseek-v4-flash | ~76s | **8.0s** |

## 9. 另一个大坑："渠道坏了" 常常只是 URL 少了个 `/v1`

网关是 `baseUrl` + `/chat/completions` 直接拼接。`baseUrl = https://mcgrox.top`（无 `/v1`）
会请求 `https://mcgrox.top/chat/completions`，**上游返回 200 但内容是 HTML 首页**，
于是报 `Invalid JSON response from provider ... <!doctype html>`，看起来就像渠道死了。

**排查**：拿到连接里解密后的 key，对同一个域名**逐个路径直连**：
```bash
for p in /chat/completions /v1/chat/completions /v1/responses; do
  curl -s -m 20 -w "  %{http_code} %{time_total}s\n" https://<域名>$p -d '{...}'
done
```
哪个路径返回真 JSON 就用哪个。mcgrox 实测：`/v1/chat/completions` 返回 200 正常 JSON，
而 `/chat/completions` 返回 200 + HTML —— 正是网关一直在吃的那坨。

**修复**：`psd.baseUrl` 统一补 `/v1`（先 `replace(/\/+$/,'')` 去尾斜杠再判断）。

## 9.5 别把「HTTP 200 但 content 为空」当成功

探针脚本若只看 `res.status`，会被假阳性骗到。额度紧张的渠道（402 余额不足 / 429 限流）
在临界点会交替返回 `200 + 空 content` 和 `429`。**必须打完整响应看 `usage` 和 `finish_reason`**：

```js
const ch = (j.choices && j.choices[0]) || {};
console.log(ch.finish_reason, JSON.stringify((ch.message||{}).content), JSON.stringify(j.usage||{}));
```
- `finish_reason=stop` + `usage.completion_tokens > 0` → 真的成功
- `finish_reason=undefined` + `usage={}` → 没真正生成内容，再测几次大概率暴露 402/429
- 另：推理模型会把思考过程放 `reasoning_content`，主回复仍在 `content`，两者都要看

## 10. 本机油性事实（2026-08-28 实测）

> ⚠️ **本节是 2026-08-28 的快照，多已过时**。`openai/*` 前缀依赖的池子后来失效了，
> 别照抄本节。最新可用线路见 **第 11 节（2026-09-03 实测）**。

- ~~**推荐默认：`openai/gpt-5.6-terra`**~~ — 2026-09-03 实测 `openai/*` 前缀已 404，改用 `deepseek1/*`，见第 11 节
- 可用：`qwen3.8-max` — 文本 2.6-4.5s，视觉 7.9s，识别正确（视觉桥落点）
- 可用：`openai/deepseek-v4-flash` — 8.0s
- 不可用：`gpt-5.6-sol` — 经网关 60s 超时 2/2，但直连 mcgrox `/v1/chat/completions` 2.6s 成功 → 属模型级问题，别在 Codex 里用它
- **DeepSeek 只能用 `openai/deepseek-v4-flash` 前缀，别用 `deepseek/`**：deepseek 池里 TokenRhythm 402、官方 402，该前缀已全废。走 openai 池由 RJK66 承接。
  - `RJK66-国产模型`（ai.rjk66.cn，prio 6）：**稳定**，3.3-13.7s，2/2 返回正确内容
  - `RJK66-用户Key`（prio 7）：偶发 `502 连接被重置`，1/2 成功，作备用
  - tokenrhythm 上的 deepseek 系列 402/429 反复跳（额度紧张），**不依赖它**
- tokenrhythm 的 `qwen3.8-max` **健康**（200 / `content="OK"` / usage 正常），视觉桥落点可靠
- 网络不可达（已降至 prio 8-9）：`api.asxs.top`、`api.krill-ai.com`
- key 失效（403 token not authorized）：`api.krill-ai.net`
- 余额不足（402，已停用）：`api.deepseek.com` 官方
- 死域名（已停用）：`zzzzz.dpdns.org`
- mcgrox.top：`/v1` 路径正常，**不是坏渠道**（曾误判，见第 9 节）
- tokenrhythm / RJK66 只支持 chat/completions，不支持 Responses API
- Codex 默认模型写在 `~/.codex/config.toml` 的 `model =`，**Multica 直接复用这个文件**
  （`~/.multica/profiles/*/config.json` 里没有 model 字段），改一处两边同时生效；改完需重启两个客户端

## 11. Codex 桌面 502 专项：「CLI 明明通、桌面偏偏挂」四层排查（2026-09-03 实测）

这组症状极难定位：curl 直连全 200、`codex exec` 也成功，**只有 Codex Desktop 一直 502**。
根因是 CLI 和你测的往往不是同一条链路。按下面四层从上往下查，每层都能独立造成 502。

### 第 0 层（先于一切，2026-09-03 终极根因）：网关到底有没有在 20128 监听

上面四层全是白扯，**如果网关压根没在 20128 跑起来**。这是 2026-09-03 反复 502 的真正主因，
且非常隐蔽——它能骗过前面所有"修复成功"的验收。

**陷阱 A：curl 不加 `--noproxy '*'` 会拿到代理伪造的 502**

本机有 `http_proxy=http://127.0.0.1:51518`（WorkBuddy 服务代理）且 `NO_PROXY` 为空，
连 `127.0.0.1` 也会走代理。代理连不上时返回：

```
HTTP/1.1 502 Bad Gateway
Retry-After: 1
upstream connect failed: 由于目标计算机积极拒绝，无法连接。 (os error 10061)
```

**这不是网关的错，是代理的错。** 必须双验证：

```bash
curl -s -o /dev/null -w "%{http_code}\n" --noproxy '*' --max-time 25 http://127.0.0.1:20128/v1/models
netstat -ano | grep 20128 | grep -i listening
```

判定：`--noproxy` 返回 `000` + netstat 无 LISTENING = **网关真的没在跑**；
返回 502 而 netstat 有 LISTENING = 大概率是代理假象。

**陷阱 B：开机自启脚本没指定端口 → 网关启动即失败**

`shell:startup\OmniRoute.vbs` 曾经跑的是：

```vbs
WshShell.Run "...omniroute.mjs serve --no-open --tray", 0, False   ' ← 没有 --port
```

OmniRoute 默认端口 **3000**，而本机的 3000 被「无限画布」Vite 应用长期占用 →
网关一开机就 `EADDRINUSE` 直接退出 → **20128 永远空** → 每次开机后必然 502。

```bash
cat "C:/Users/lsb/AppData/Roaming/Microsoft/Windows/Start Menu/Programs/Startup/OmniRoute.vbs"
curl -sL --noproxy '*' --max-time 10 http://127.0.0.1:3000/ | head -c 300   # 看 3000 到底是谁
```

**铁律：常驻服务的自启脚本必须显式写死端口**（`--port 20128`），绝不依赖默认值。
现存正确写法：自启脚本启动 `watchdog-daemon.mjs`，由它固定带 `--port 20128` 拉起网关。

**陷阱 C：别重复造守护了，`watchdog-daemon.mjs` 早就在跑**

`C:\Users\lsb\.omniroute\watchdog-daemon.mjs` 是唯一在用的看门狗（启动即检测一次，之后每 20s 探 20128，
日志 `C:\Users\lsb\.omniroute\watchdog.log`）。**先读日志时间戳**就能区分两种故障：

```bash
tail -20 C:/Users/lsb/.omniroute/watchdog.log
# DOWN -> relaunch / LAUNCHED pid=xxx  → 网关崩过但被救回（自愈正常）
# 日志长时间无新记录 + 端口无监听     → 守护自己没在跑，需要先拉起守护
```

曾经另建过 `omniroute-watchdog.js`、`watchdog.mjs` 等重复守护，会造成两个守护同时拉起网关，**不要再新增**。

**注意**：守护进程必须是孤儿进程（不能挂在 agent 终端会话的进程树下），
否则会话一结束就被回收，表现为"刚配好能用、过一会儿就 502"。详见 MEMORY.md 的 Windows 常驻服务铁律。

### 第 1 层（最致命）：`base_url` 是不是被指到了一个死掉的调试代理

`~/.codex/config.toml` 里 `[model_providers.omniroute]` 的 `base_url` 必须指向真网关
`http://127.0.0.1:20128/v1`。排查时为抓包常临时改成调试代理（如 `http://127.0.0.1:20130/v1`）。
**代理进程一退出、端口没人监听 → Codex 每个请求都 502**，而 curl 打 20128 依然全 200，
于是产生"CLI 通、桌面挂"的完美假象，能卡死几个小时。

```bash
grep -n 'base_url' ~/.codex/config.toml                  # 指向哪个端口
netstat -ano | grep -E ":20128|:20130" | grep -i listen  # 那个端口真有人听吗
tasklist /FI "PID eq <PID>"                              # 监听者必须是 node.exe(OmniRoute)
```

**判定**：`base_url` 里的端口必须出现在 LISTENING 中且 PID 为 node.exe。调试完**务必改回 20128**。

### 第 2 层：界面显示名 ≠ 调用前缀

OmniRoute 测试面板 / 提供者拓扑显示的名字（`ds1`、`codebuddy`、`zzz`、`main`、`dota`、`rjk66`）
**不能直接当模型前缀**，直连全是 404。
拓扑颜色：🟢 绿=启用且有活凭据、🔴 红=节点已死、⚪ 灰=未启用。**别碰红节点。**
唯一标准：**curl 实测返回 HTTP 200 的名字才可用。**

### 第 3 层：裸模型名会被别名悄悄引到死节点

Codex 可能发裸名（如 `deepseek-v4-flash`）。此时 OmniRoute 用 `key_value` 表
`namespace='modelAliases'` 的别名解析，**别名完全可能指向已废节点**。
这层不查，光改 catalog 是白改。

```sql
SELECT key, value FROM key_value WHERE namespace='modelAliases';
```
value 里含已废节点 id（如 `32906756-...`）就改指向活节点，改完**必须验证裸名也能通**。

### 第 4 层：桌面模型菜单（catalog）本身挂着死 slug

`~/.codex/cockpit-provider-model-catalog.json` 是 **Codex Desktop 的模型下拉菜单**，
与 OmniRoute 的提供者拓扑**不是同一份表、不一一对应**。里面的 `slug` 才是桌面选中后真正发出的名字。

```bash
grep -n '"slug"' ~/.codex/cockpit-provider-model-catalog.json
```

### 2026-09-03 实测结论（覆盖第 10 节）

| 调用名 | 结果 |
|---|---|
| `deepseek1/deepseek-v4-flash` | ✅ 200 — **文本主力** |
| `zzzz/qwen3.8-max` | ✅ 200 — **视觉主力**（4 个 z） |
| `zzzz/glm-5.2` | ✅ 200 — 备用 |
| `trpool/*` | ❌ 404 `No active credentials for provider: 32906756-71ac-4898-84ad-49c8fdb58099`（TokenRhythm 5-Key Pool 全废） |
| `1` / `combo/1` | ❌ 502（组合成员指向已废弃连接） |
| `ds1/*`、`codebuddy/*`、`zzz/*`（3 个 z）、`openai/*` | ❌ 404 |

节点 id 对照：
- `openai-compatible-chat-ce8b26cc-f0e2-41fb-ab7b-787829c01c7f` = **deepseek1**（活，文本主力）
- `openai-compatible-responses-211ed0a2-f0aa-4d75-9c0e-3db369a1d554` = **zzzz**（活，视觉/备用）
- `32906756-71ac-4898-84ad-49c8fdb58099` = TokenRhythm 5-Key Pool（**已废**，5 个 `sk_tr_*` key 全无响应）

### 验收要点：测 `/v1/responses`，不是 `/v1/chat/completions`

Codex Desktop 走 `wire_api = "responses"`，**必须测 `/v1/responses`** 才算验到桌面链路
（第 3 节"优先测 chat/completions"是针对**上游渠道**的，别混用）。
三种名字都要过：裸名（走别名）、带前缀名、旧名（走别名兜底）。

```bash
curl -s -m 90 -X POST http://127.0.0.1:20128/v1/responses \
  -H "Authorization: Bearer <网关key>" -H "Content-Type: application/json" \
  -d '{"model":"deepseek1/deepseek-v4-flash","input":"say OK","stream":false}' \
  -w "\nHTTP=%{http_code}"
```

### 判读性能：别把"输出长"误判成"网关卡了"

看到耗时从 8 秒涨到 40 秒先别慌，**算吞吐再说**。call_logs 里每个 JSON 的
`summary.tokens.out` / `summary.duration` 就是判据：

```bash
cd ~/.omniroute/call_logs && python -c "
import json,glob,os
allf=[]
for d in sorted(os.listdir('.')):
    if os.path.isdir(d):
        allf += [os.path.join(d,f) for f in os.listdir(d) if f.endswith('.json')]
allf.sort(key=os.path.getmtime)
for f in allf[-10:]:
    s=json.load(open(f,encoding='utf-8')).get('summary',{})
    t=s.get('tokens') or {}
    dur=(s.get('duration') or 0)/1000
    print(f\"{s.get('timestamp','?')[11:19]} status={s.get('status')} {dur:6.1f}s in={t.get('in')} out={t.get('out')} {(t.get('out') or 0)/dur if dur else 0:5.1f} tok/s {s.get('account')}\")
"
```

**判据：吞吐（tok/s）稳定 = 正常；吞吐掉下来 = 真劣化。** 总耗时变长往往只是回复更长
（实测：8.4s 那次仅输出 125 tok，42.7s 那次输出 3338 tok，吞吐都是 74-78 tok/s）。

`status=499` + `error: Client disconnected / request_signal_aborted` + tokens 全 0
= **用户主动点了停止**，不是故障，别去排查。

### 改完必须做

**完全退出 Codex Desktop 再重开**——配置启动时加载，关窗口只是缩到托盘不算退出。
从托盘图标退出，或任务管理器结束所有 Codex 进程。

### 第 5 层（2026-09-03 实测）：Codex Desktop 强制把 loopback http 升级为 https

症状：上面 4 层都过、curl / Codex CLI 全 200，但**只有 Codex Desktop GUI 一直 502**。
关键线索：错误信息里 URL 是 `https://127.0.0.1:20128/v1/responses`，**比 config.toml 里的 `base_url = "http://..."` 多了一个 s**。

根因：Codex Desktop（Electron）的安全策略会把 loopback 请求强制升级为 https，
但 **Codex CLI 不会**。所以 CLI 验通 ≠ 桌面验通。

```bash
# 探测用 curl 同时验 http 和 https
curl -s -o /dev/null -w "http=%{http_code}\n"  --noproxy '*' --max-time 15 http://127.0.0.1:20128/v1/models
curl -s -o /dev/null -w "https=%{http_code}\n" -k --noproxy '*' --max-time 15 https://127.0.0.1:20128/v1/models
```

判定：`http=200` + `https=000 SEC_E_INVALID_TOKEN` = **触发了第 5 层**。

修复（5 步，全部本地、无须外部 CA）：

1. 生成自签证书（CN=127.0.0.1 + SAN IP:127.0.0.1, DNS:localhost）：
   ```bash
   mkdir -p ~/.omniroute/tls && cd ~/.omniroute/tls
   openssl req -x509 -newkey rsa:2048 -nodes -keyout key.pem -out cert.pem -days 3650 \
     -subj "/CN=127.0.0.1" -addext "subjectAltName=IP:127.0.0.1,DNS:localhost"
   ```
2. 导入用户级根证书（`certutil -addstore Root` 要管理员，用 PowerShell 走 CurrentUser 即可）：
   ```powershell
   $cert = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2(
     "C:\Users\lsb\.omniroute\tls\cert.pem")
   $store = New-Object System.Security.Cryptography.X509Certificates.X509Store("Root","CurrentUser")
   $store.Open("ReadWrite"); $store.Add($cert); $store.Close()
   ```
3. **关键陷阱**：在 `~/.omniroute/.env` 加（**不是 `serve --tls-cert` CLI 参数**，
   CLI 参数被 fork 出去的 `dist/server-ws.mjs` 忽略）：
   ```
   OMNIROUTE_TLS_CERT=C:\Users\lsb\.omniroute\tls\cert.pem
   OMNIROUTE_TLS_KEY=C:\Users\lsb\.omniroute\tls\key.pem
   ```
4. 重启 OmniRoute（启用 TLS 后**只 listen https，http 端口失效**——别再期望两个都通）。
5. `~/.codex/config.toml` 改 `base_url = "https://127.0.0.1:20128/v1"`，**完全退出 Codex Desktop 再重开**。

验收：Codex CLI（带新 base_url）`exec` 应返回 200 的真实内容（如 `HTTPS_FIX_OK`）。
之后 Codex Desktop 也会用 https，证书在 CurrentUser\Root 中故被信任。

### 备份习惯（改前各留一份）

- `~/.codex/config.toml` → `config.toml.bak-<用途>-<日期>`
- `~/.codex/cockpit-provider-model-catalog.json` → 同名加 `.bak-<用途>-<日期>`
- `~/.omniroute/storage.sqlite` → `storage.sqlite.bak-<用途>-<日期>`（**改库必备份**）

## 12. WorkBuddy 自定义模型连不上 OmniRoute 网关（2026-09-05 实测，极易复现）

> **★ 首选解法（2026-09-05 第 6 次排查定论，一把梭）**：在网关前加**本机明文 HTTP 反向代理**
> （`C:\Users\lsb\.omniroute\workbuddy-proxy.js` 监听 `127.0.0.1:20140`，转发到 `https://127.0.0.1:20128`，
> `rejectUnauthorized:false`）；把 `models.json` 里 8 个 omniroute 模型的 url 改成
> `http://127.0.0.1:20140/v1/chat/completions`；代理由启动文件夹
> `omniroute-workbuddy-proxy.vbs` 登录自启。WorkBuddy 走明文 HTTP，**彻底绕开**证书/代理变量/启动参数所有坑。
> 下文「根因」与 env/启动参数方案是历史排查记录，仅供理解，实际修法用上面的代理方案。

**症状**：WorkBuddy 的自定义模型（vendor=omniroute，url=`https://127.0.0.1:20128/...`）
报错 `Error Code: 3002 / 502 安全连接建立失败（self signed certificate）(proxy: http_proxy=http://127.0.0.1:7897 -> https://127.0.0.1:20128)`。
视觉桥、OR-DS / OR-DS-Pro / OR-Qwen / OR-Fast 全挂。

**根因（两段连锁，任一段都能让模型用不了——删代理只是修了一半）**：
- **第一段：代理拦截（报 502）**。本机 Clash（Mihomo，7897）被写入 `HKCU\Environment` 的
  `HTTP_PROXY/HTTPS_PROXY`，WorkBuddy（Electron）把本机网关请求 `https://127.0.0.1:20128`
  发往代理 → Clash 因 loopback 保护 + 上游自签证书报错 → 502。WorkBuddy **无视 `NO_PROXY`**，
  `NO_PROXY` 救不了；本机明文隧道也救不了（代理同样拦 127.0.0.1）。**删掉这两个 env 变量即去 502。**
- **第二段（最终真凶，2026-09-05 第 4 次排查定论）：发起模型请求的其实是 Node 进程，而它没拿到
  `NODE_EXTRA_CA_CERTS`**。证据链：
  - 进程列表里真正发请求的是 `codebuddy --serve --session-id ... --model custom-local:deepseek1/...`
    （**Node 进程**，不是 Chromium）→ 它靠 `NODE_EXTRA_CA_CERTS` 信任网关自签证书。
  - 该变量**确实在注册表** `HKCU\Environment`（值 `C:/Users/lsb/.omniroute/tls/cert.pem`），
    但 **WorkBuddy 及其子进程的运行环境里是空的**——Windows 改用户环境变量后 **Explorer 不刷新**，
    从快捷方式/开始菜单启动的进程继承到的仍是**旧环境快照**。
    实测佐证：作为 WorkBuddy 子进程的沙箱 shell 里 `echo $NODE_EXTRA_CA_CERTS` 为空。
  - 实测：`NODE_EXTRA_CA_CERTS=<该路径] node -e https请求` → **STATUS 200**（证明路径有效、证书能信）。
  → 所以"证书在不在 Windows 信任根"**根本不是问题**，`certutil` 导入是白费功夫；
    问题是 **Node 进程的环境里缺这个变量**。

**关键判定**：直连一切正常——
- `curl --noproxy '*' https://127.0.0.1:20128/v1/chat/completions` → 200（网关活、还能真实对话）；
- Node 带 `NODE_EXTRA_CA_CERTS=C:/Users/lsb/.omniroute/tls/cert.pem` 直连也 200 且能对话。
即网关与 `models.json` 都没问题，纯粹是 **WorkBuddy 进程环境** 的问题（代理 + 证书变量）。

**修法（.bat 启动器已内置全部三步，双击即用）** —— `C:\Users\lsb\Desktop\WorkBuddy-无代理启动.bat`：
- **1. 清代理（去 502）**：`set HTTP_PROXY=` / `set HTTPS_PROXY=`（大小写各来一遍）。
  ⚠️ 若改的是全局用户变量，终端需在 `~/.bashrc` / `$PROFILE` 补回 `HTTP_PROXY/HTTPS_PROXY=http://127.0.0.1:7897`。
- **2. 显式设证书变量（去 Node 的 self signed certificate，本次真凶、必做）**：
  `set NODE_EXTRA_CA_CERTS=C:/Users/lsb/.omniroute/tls/cert.pem`
  ⚠️ **必须在启动 WorkBuddy 之前 set**，子进程才会继承。
  光靠注册表里的用户变量不够（Explorer 环境陈旧，进程继承不到）。
  ⚠️ **启动器里不能用 `start "" "WorkBuddy.exe"` 直接启动**！`start` 走 ShellExecute，
  会用 **Explorer 旧环境** 启动 WorkBuddy，把 .bat 里 set 的变量全部丢光（只保留命令行参数，
  所以 `--ignore-certificate-errors` 生效、但 `NODE_EXTRA_CA_CERTS` 照样丢失 → 模型仍证书错）。
  **正确写法**：`start "" cmd /c "set NODE_EXTRA_CA_CERTS=...&&set HTTPS_PROXY=&&WorkBuddy.exe --ignore-certificate-errors"`，
  让 WorkBuddy 由 cmd **内部 CreateProcess** 启动，100% 继承 .bat 的变量。
  这是 2026-09-05 第 5 次排查定位到的「最后一块拼图」（之前 .bat 用了却仍丢变量，根因在此）。
- **3. Chromium 侧兜底**：启动参数加 `--ignore-certificate-errors`（仅 localhost，不影响其他站点/Multica）。
- **4. 彻底退出 WorkBuddy（托盘退出，不是关窗口）→ 用 .bat 重新启动**。

**验收**：新会话里 `echo $NODE_EXTRA_CA_CERTS` 应能打印出证书路径（说明变量已传下来）；
再选 OR-DS-Pro 对话应正常返回。`models.json` 网关条目保持
`https://127.0.0.1:20128/v1/chat/completions`，**不要**改成 http 隧道（Multica 写死 https base_url，关 TLS 会让 Multica 崩）。

**踩坑提醒（按踩坑次数排序）**：
- **`NODE_EXTRA_CA_CERTS` 在注册表里有 ≠ 进程里有**。Windows 用户环境变量改完 Explorer 不刷新，
  从快捷方式启动的进程拿旧环境。→ 必须在启动器里显式 `set`，这是本案真凶。
- **`certutil -addstore -user Root` 导入证书对 WorkBuddy 无效**：证书本就有 `CA:TRUE` 且已在信任根，
  请求照样失败。别再走导入信任根这条路。
- `NO_PROXY` 对 WorkBuddy 无效；本机 HTTP 隧道也无效（代理拦本机）。
- 别被"502 / proxy"字样误导：代理清掉后仍报 `self signed certificate` 时，是**证书变量**问题，不是代理。
- Clash 重启可能把 `HTTP_PROXY` 写回 env → .bat 每启动都清一次，双保险。

### 现成脚本（`E:\WORKBUDDY\Claw\`）

- `audit_omniroute.py` — **只读**审计：列 modelAliases（自动标出死引用）、combos、provider_nodes、最近 call_logs
- `fix_omniroute_aliases.py` — 把指向死节点的别名改指向活节点（自动先备份数据库）
- `fix_codex_catalog.py` — 修 catalog 的 slug（删死组合、换死前缀）
