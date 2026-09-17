# 03 · 技术栈速查与已知坑

> 出问题时查这里。每条都是真金白银踩出来的，不是抄文档。

---

## 一、Git（踩坑重灾区）

### 1.1 带斜杠的分支名会被静默删除 ⚠️ 最危险
```
现象：git checkout -b feature/xxx 成功
      → 随后 .git/refs/heads/feature/xxx 被清理机制删掉
      → HEAD 变无效引用
      → git status 把上千个已存在文件全显示为 A（新增）
      → 此时 commit 会把整个仓库重塞一遍
```
**对策**：分支名**一律用连字符**（`chore-vendor-xxx`），禁用 `feature/*`。
推送时再映射成远端 `feat/*` 名。

### 1.2 切分支会随机删工作区文件
```
现象：切一次分支，.github/workflows/ 下 4 个 yml 全没了
      2026-08-31 实测：niannian-ai-main 有 951 个文件处于删除状态
```
**切分支后必做**：
```bash
git status --short | grep '^ D'    # 查丢失文件
git checkout -- <file>             # 恢复
```
**发现成百上千个 D 时：先备份真改动，再恢复，别急着 commit。**
完整流程见 [`05-常见故障急救.md`](./05-常见故障急救.md)。

### 1.3 Bash 工具默认的 git 缺 remote-https
```
现象：git push/clone 报  git: 'remote-https' is not a git command
原因：默认用了 WorkBuddy 自带 PortableGit
```
**对策**：**凡涉及网络的 git 操作，必须用系统 Git**：
```bash
"C:/Program Files/Git/cmd/git.exe" -C <repo> push
```
本地只读/提交用默认 git 没问题。

### 1.4 中文文件乱码
bash 的 `head`/`cat` 会把 UTF-8 中文读成乱码（是终端问题，不是文件坏了）。
**对策**：用 Python 读，或明确指定编码：
```python
raw = open(p,'rb').read()
for enc in ['utf-8','gbk','gb18030']:
    try: t = raw.decode(enc); break
    except: pass
```

### 1.5 GitHub Actions 已废
老大的 GitHub 账号付款失败 → **所有项目的 CI 一律不可用、不修复、不等绿**。
- 失败特征：job 0 步骤、2~4 秒即 fail、runner_id=0
- 真实原因只在 annotations 里：`recent account payments have failed`
- 查法：`gh api repos/<owner>/<repo>/check-runs/<job_id>/annotations`
- **替代验收：真实环境端到端探针 + 人工确认**

`gh` CLI 已登录（token 含 repo/workflow 权限）；查账单接口需 `user` scope（当前无）。

---

## 二、LLM 通路（直连 McGrox）

**2026-09-17 变更**：OmniRoute 聚合网关（`127.0.0.1:20128`）已整体删除 ——
`.omniroute` 目录、npm 包、命令入口、开机启动项全部清除。
**LLM 一律直连 McGrox**（`https://mcgrox.top`），本机不再有任何聚合层。

**核心事实**：Codex Desktop 与 Multica **共用 `~/.codex/config.toml`**
（Multica 的 daemon 内部调本机 codex CLI）。一边挂通常是同一根因。

| 组件 | 位置 |
|---|---|
| LLM 上游 | `https://mcgrox.top/v1`（Key 只进环境变量，不进仓库） |
| 客户端配置 | `~/.codex/config.toml`（唯一） |
| 残留哨兵 | 不该再出现 `~/.omniroute/` 与端口 20128 / 20129 / 20140 |

### 排障

```bash
# 探活上游（401/403 也算链路活着，只是没带 key）
curl -s -o /dev/null -w "%{http_code}\n" --max-time 15 https://mcgrox.top/v1/models

# 端到端实测（比任何状态面板都确凿）
"C:/Users/lsb/AppData/Roaming/npm/codex.cmd" exec --sandbox read-only --skip-git-repo-check "只回复两个字：收到"
```

每天 `daily_scan.cjs` 会自动做这两件事，并额外检查 OmniRoute 有没有偷偷回来。

### 历史快照：五个必踩的坑（OmniRoute 专属，已作废）

> 下面是聚合网关时代（2026-08-28 实测）的记录。**网关已删，命令全部作废。**
> 保留只为看懂旧文档、旧脚本在说什么。

**坑 1：model 写裸名 → 404**
```
model = "gpt-5.6-sol"          ✗ 会被解析成不存在的 provider "codex"
model = "openai/gpt-5.6-terra" ✓
```
报错：`404 No active credentials for provider: codex`

**坑 2：改 `provider_nodes.base_url` 没用**
真正生效的是 `provider_connections.provider_specific_data` 里的 `baseUrl`（每连接一份）。
改节点不改连接 = 白改。

**坑 3：健康检查 5s 超时误杀健康渠道**
中转站普遍 10~12s 响应 → 被误标 `credits_exhausted` / `error`。
**网关状态不可全信，直连 curl 才是真相。**

**坑 4：`baseUrl` 必须带 `/v1`**
网关是 `baseUrl` + `/chat/completions` 硬拼。少了 `/v1` 会打到网页上，
上游返回 **200 + HTML** → 报 `Invalid JSON response from provider`，**看着像渠道死了**。
> mcgrox 曾被误判报废，就是这个原因。补上 `/v1` 后立刻 1.8s 可用。
> **判定渠道死活前，先拿解密的 key 对 `/chat/completions`、`/v1/chat/completions`、`/v1/responses` 逐个直连验一遍。**

**坑 5：池子里的死节点会拖慢每一次调用**
网关按 priority **串行重试**，一个 TCP 不可达节点 = 每次调用白等 5~10s。
判据：`curl -w 'connect=%{time_connect}s'`，`connect=0.000000s` + 退出码 28 = 网络层不可达。
> 实测清完后：qwen 10s→3s，deepseek 76s→8s。

### 判别真伪成功（别被 200 骗了）
额度紧张的渠道会在临界点交替返回 `200 + 空 content` 与 `429`。
**必须看 `finish_reason` 和 `usage.completion_tokens`**：
- `finish_reason=stop` 且 tokens>0 → 真成功
- `finish_reason=undefined` + `usage={}` → 没真生成内容

### 历史快照：本机油性事实（2026-08-28 实测，含已作废结论）

> 下表是 **OmniRoute 时代** 的渠道/模型快照。网关已删，**表内 provider 前缀与节点配置不再适用**；
> 只有「哪些上游可达 / 哪些 key 失效」这类上游事实仍有参考价值。以实时探测为准。

| 项 | 结论 |
|---|---|
| **推荐默认** | `openai/gpt-5.6-terra`（5/5 通过，文本 1.6–3.1s，视觉 2.9s 走桥） |
| 可用 | `qwen3.8-max`（视觉落点，2.6–4.5s） |
| 可用但注意 | `openai/deepseek-v4-flash`（**必须 openai/ 前缀**，走 RJK66，8s） |
| **别用** | `gpt-5.6-sol`（模型级不可用，经网关 60s 超时 2/2） |
| 网络不可达 | `api.asxs.top`、`api.krill-ai.com` |
| key 失效 | `api.krill-ai.net`（403） |
| 官方没钱 | `api.deepseek.com`（402） |
| 协议限制 | tokenrhythm / RJK66 **只支持 chat/completions，不支持 Responses API**，节点 `apiType` 必须设 `chat` |

### 历史快照：重启网关 / 排障脚本（已作废）

> 旧文档让你 `omniroute serve --port 20128 --daemon`、跑 `or_prov.cjs` / `or_check.cjs` 之类，
> 这些**全部作废**：网关和脚本都已删除。现在只有一件事要做 —— 直连探活 McGrox（见本节开头）。

---

## 三、模型视觉能力（tokenrhythm 渠道实测）

| 支持视觉 | 不支持视觉 |
|---|---|
| `qwen3.8-max` · `kimi-k2.6` · `seed-2.1-pro` | `deepseek-v4-flash` · `deepseek-v4-pro` · `glm-5.2` · `qwen3.7-max` · `minimax-m2.7` |

直连第三方渠道的纯文本模型**无法靠配置获得视觉能力**。
报 `capability: vision 400` 时：把该模型 `supportsImages` 改 false，换用真正支持视觉的模型。

---

## 四、Python

**坑**：WorkBuddy 托管 Python（3.13.12）**缺 gettext/random 等标准库**。

**对策**：跑业务脚本首选系统 Python：
```
C:\Users\lsb\AppData\Local\Programs\Python\Python312\python.exe   （3.12.10，完整标准库 + requests）
```
开工前先跑 `check_python.py --all` 探测。

---

## 五、资料库（Project Drive）上传三件套

```
1. file_upload            → 申请预签名 URL + confirm_key
2. curl PUT               → -T 必须 cd 进目录用相对文件名（中文绝对路径会失败）
3. file_upload_complete   → confirm_key + 原参数落库
```
- **PUT 成功 ≠ 入库**，必须走第 3 步
- 确认接口有限流（约 5 秒 1 次，并发会 `406450 rate_limit`），失败等 5~6 秒重试
- 交接 skill：`C:\Users\lsb\.workbuddy\skills\project-drive-archive\`

---

## 六、线程状态锚点（防跨线程搞错）

多线程推进同一项目时，**开工先读**：
- `project_state.yaml` / `asset_manifest.yaml`

确认当前阶段 + 上次进度，向用户复述「当前到哪、下一步是什么」再动手。
- 新批次建新目录，**不覆盖已验收资产**
- 作废批次标 `discarded` 留档，**不删**

---

## 七、Sandboxie + 豆包工作

- 沙盒：Sandboxie-Plus 便携版 `E:/Sandboxie-Plus`（主程序 `SandMan.exe`）
- 配置：`C:/Windows/Sandboxie.ini`（UTF-16LE，**需管理员**）
- 现有沙盒：DefaultBox / New_Box / New_Box_1 / New_Box_2
- 豆包工作 = `E:/DoubaoWork/DoubaoWork.exe`
- **豆包会忽略 `--user-data-dir`**（登录仍继承）→ 必须用 `SeparateUserFolders=y` 隔离整个用户目录
- 桌面启动器：豆包工作-沙盒1/2/3.cmd

---

## 八、Windows / 工具链杂项

| 坑 | 对策 |
|---|---|
| `taskkill` 把 `/PID` 转成 `//PID` | 前缀 `MSYS_NO_PATHCONV=1` |
| PowerShell `Add-Type` 被安全策略拦 | 用 Node 生成（如 `make_png.cjs`） |
| `.mjs` 引 better-sqlite3 报 `ERR_UNSUPPORTED_ESM_URL_SCHEME` | 改用 `.cjs` + `require()` |
| Bash heredoc 里 `${...}` 报 Bad substitution | 用 Write 工具建文件，别用 heredoc |
| 写含 Windows 反斜杠路径的文件 | **必须用 Write 工具**，bash 会把 `\` 转成 `/` |
| ~~直接跑 `dist/server-ws.mjs` 会占 3000 端口~~ | **作废**：OmniRoute 已于 2026-09-17 整体删除 |
