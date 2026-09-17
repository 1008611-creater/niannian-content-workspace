# 05 · 常见故障急救

> 挂了的时候看这里。**先诊断，再动手。别急着 commit，别急着删。**

---

## 故障 1：工作区大量文件消失 ⚠️ 最危险

### 症状
```
git status 出现成百上千个 D（删除）
磁盘上文件真的没了，但 git 里还在
```

**2026-08-31 实例**：`niannian-ai-main` 有 **951 个文件被删**（`studio/` 少 456 个），
包括 `PROJECT_MANIFEST.json`、`assets/brand/` 下品牌图等。

### 成因
环境的分支/清理机制的已知问题：
- 带斜杠的分支名被静默删除 → HEAD 失效 → 文件被判为「已删」
- 切换分支会随机删工作区文件

### 恢复流程（严格按顺序）

**第 1 步：确认损失范围**
```bash
G="C:/Program Files/Git/cmd/git.exe"
REPO="E:/codex/niannianai/niannian-ai-main"
"$G" -C "$REPO" status --porcelain | cut -c1-2 | sort | uniq -c | sort -rn
```

**第 2 步：先保住真实改动**（⚠️ 不做这步，恢复会把你的活儿冲掉）
```bash
BAK="E:/WORKBUDDY/Claw/SOP/recovery-$(date +%Y%m%d)-modified-backup"
mkdir -p "$BAK"
"$G" -C "$REPO" status --porcelain | grep "^ M" | cut -c4- | while read f; do
  mkdir -p "$BAK/$(dirname "$f")"; cp "$REPO/$f" "$BAK/$f"
done
```
> 2026-08-31 已做过，10 个改动文件在 `SOP/recovery-20260831-modified-backup/`

**第 3 步：确认 git 里有完整备份**
```bash
"$G" -C "$REPO" rev-parse HEAD          # 有输出 = HEAD 有效
"$G" -C "$REPO" ls-files | wc -l        # git 里应有完整文件清单
```

**第 4 步：恢复删除的文件**（只恢复 D，不动 M）
```bash
"$G" -C "$REPO" status --porcelain | grep "^ D" | cut -c4- | while read f; do
  "$G" -C "$REPO" checkout HEAD -- "$f"
done
```

**第 5 步：验证**
```bash
"$G" -C "$REPO" status --porcelain | cut -c1-2 | sort | uniq -c
# 期望：D 归零，只剩原来的 M
```

### 绝对禁止
- ❌ 在几百个 D 的状态下 `git add -A && git commit` → 会把这些文件**从 git 里永久删掉**
- ❌ `git checkout -- .` 一把梭 → 会同时冲掉那 10 个真改动

### 预防
- 分支名一律用连字符，**禁用 `feature/*`**
- 切分支后立刻 `git status --short | grep '^ D'` 检查
- 每天跑 `daily_scan.cjs`，它会自动盯住各仓库的异常改动数

---

## 故障 2：Codex 和 Multica 同时挂

### 症状
```
404 No active credentials for provider: codex
```
两边同时挂 → **几乎必然是同一个根因**（Multica 内部调本机 codex CLI，共用一份配置）。

### 诊断顺序
1. **网关在不在**：`netstat -ano | grep ":20128" | grep -i listen`
   - 没有 → 看故障 3
2. **model 是不是裸名**：查 `~/.codex/config.toml` 的 `model =`
   - 写成 `gpt-5.6-sol` → 会被解析成不存在的 provider `codex`
   - 必须写成 `openai/gpt-5.6-terra` 这种带前缀的
3. **连接池有没有死节点**：`node E:/WORKBUDDY/Claw/or_prov.cjs`
4. **验通**：`node E:/WORKBUDDY/Claw/or_check.cjs`

### 一键自检（官方工具）
```bash
"C:/Users/lsb/AppData/Roaming/npm/codex.cmd" doctor
```
看 Connectivity 段是否全绿。

### 端到端实测（比 doctor 更确凿）
```bash
cd E:/WORKBUDDY/Claw
"C:/Users/lsb/AppData/Roaming/npm/codex.cmd" exec --sandbox read-only --skip-git-repo-check "只回复两个字：收到"
```
输出会显示 `model: xxx / provider: omniroute`。Multica 走的是同一条路径，
**这条通了 = Multica 也通了**，不用再单独验。

---

## 故障 3：OmniRoute 网关没监听

### 症状
`netstat` 查不到 `:20128`，Codex / Multica 全挂。

### 恢复
```bash
# 1. 找占用进程（若有）
netstat -ano | grep ":20128" | grep -i listen

# 2. 杀掉（Git Bash 必须加前缀，否则 /PID 变 //PID）
MSYS_NO_PATHCONV=1 taskkill /PID <pid> /F

# 3. 重启（通常有看门狗自动拉起；没有就手动）
omniroute serve --port 20128 --daemon
```

### 若反复挂
检查有没有跑错入口：直接 `node dist/server-ws.mjs` 会**不加载 `.env`** → 默认占 3000 端口，
且 `EADDRINUSE` 会让它起来就死。必须用官方 CLI `bin/omniroute.mjs serve`。

### 连接池坏了
```bash
cd E:/WORKBUDDY/Claw
node or_psd.cjs     # 看每条连接的真实上游 URL（坑：provider_nodes.base_url 无效）
node or_final.cjs   # 多路径直连探测，判断渠道真假死活
node or_optimize.cjs # 停用死节点 + 降级不可达节点
```
完整手册：`C:\Users\lsb\.workbuddy\skills\omniroute-gateway-repair\SKILL.md`

---

## 故障 4：磁盘告急

当前状态（2026-08-31）：C 盘剩余 91G（已用 80%）· D 盘 220G · E 盘 401G

### 快速定位大目录
```bash
cd E:/WORKBUDDY/Claw/SOP/engine && node daily_scan.cjs --quick
```

### 已知的大头
`E:\codex\niannianai\` 下有大量**疑似副本目录**（`release-candidate-*`、`candidate-*`、`preview-data*`、`deploy-main*` 等），
体检引擎估算约 200+ 个目录、几十 GB。

### 安全清理路径
```bash
py -3.12 E:/migrate_archive/scripts/audit_migrate.py
```
- **只打包 + 索引 + 列待确认清单，绝不删源文件**
- 要真删：手动把 `PENDING_DELETE.md` 里的 `[ ]` 改成 `[x]`，再跑 `apply_deletions.py`

---

## 故障 5：Skill 预算超限（技能全部失效）

### 症状
```
314 additional skills were not included in the model-visible list
```
**含义**：你装的技能超出 2% 上下文预算，全部被移出模型可见列表 = **技能一个都没生效**。

### 关键事实
- 预算 ≈ **2137 字符**（按模型上下文窗口 2% 算，硬编码无配置项）
- 被挤出的技能**不是不能用**，用 `$skill-name` 显式调用仍然有效，只是失去自动匹配

### 处理（2026-08-31 已做过一轮）
| 阶段 | 结果 |
|---|---|
| 初始 | 314 个未纳入 |
| 移走 `skill_route_snapshots`（38 快照 / 184 SKILL.md / 17.2MB） | → 112 个 |
| 禁用 28 个长 description 的 | → 87 个 |

**剩余**：仍需再处理约 87 个才能完全进预算。
清单在 `E:/WORKBUDDY/Claw/codex_skills_清单.csv`（可在 Excel 筛选）。

### 相关文件
- 快照已移到 `~/.codex/skill_snapshots_archive/`（+ 完整副本 `.bak`）
- 禁用配置在 `~/.codex/config.toml` 末尾的 `[[skills.config]]` 段
- 备份：`~/.codex/config.toml.bak-before-skill-disable-20260828`
- 分析脚本：`E:/WORKBUDDY/Claw/skill_*.cjs`

---

## 故障 6：模型返回空内容但 HTTP 200

### 症状
探针返回 200，但 `content` 是空的。

### 真相
**别只看状态码。** 额度紧张的渠道在临界点会交替返回 `200 + 空 content` 与 `429`。
必须看 `finish_reason` + `usage.completion_tokens`：
- `finish_reason=stop` 且 tokens>0 → 真成功
- `finish_reason=undefined` + `usage={}` → 没真生成内容（下一秒可能就 429 了）

推理模型的主回复在 `content`，思考过程在 `reasoning_content`，两个都要看。

---

## 通用原则

```
1. 先确认数据还在不在（git / 备份），再动手
2. 破坏性操作前，先把"真改动"备份出来
3. 批量操作先 dry-run，看清楚再执行
4. 拿不准就问，别赌
5. 每天跑一次 daily_scan.cjs —— 大部分故障它能在变严重前就报出来
```
