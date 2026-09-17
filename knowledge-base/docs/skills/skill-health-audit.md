# 技能：skill-health-audit

> 源：C:/Users/lsb/.workbuddy/skills/skill-health-audit/SKILL.md


# Skill 库与分工审计

两件事：**① skill 库本身脏不脏** ② **项目分工表里引用的 skill 对不对**。

这两类问题都不报错、不崩，但会**静默带偏执行**：读到废描述 → 凭名字选 skill → 选错 → 整个阶段白做。

---

## 一、触发条件

- 用户要求"审计 / 体检 / 检查 skill"
- 用户问"每一步该用的 skill 都确定好了吗"
- 用户提"上下文不能被污染"
- 开工一个多阶段项目前，想确认工具链可靠
- 怀疑某个 skill 名不副实

---

## 二、第一步：体检 skill 库

```bash
cd "C:/Users/lsb/.workbuddy/skills/skill-health-audit"
python scripts/fix_frontmatter.py --dry-run
python scripts/fix_frontmatter.py --apply
```

脚本会报告扫描数、待修数、跳过数、错误数；`--apply` 会先备份到 `~/.workbuddy/skills_backup_<时间戳>`。

### frontmatter 重复污染

**征兆**：文件开头叠了 2~3 段 `---` 块，第一段描述变成 `name: xxx`、`title: xxx` 或 `description: name: xxx`。

**为什么危险**：解析器读第一段，拿到废描述；于是根据 description 选 skill 的流程失效，只能凭名字猜。

**脚本策略（保守）**：只删除明确的坏块，且删除后必须仍剩至少一个完好块，否则跳过。脚本只检查文件开头连续的 frontmatter 候选区，**不会把正文代码示例里的 YAML `---` 当成 frontmatter**。

### 复检（修复后必做）

```bash
cd "C:/Users/lsb/.workbuddy/skills"
python -c "import glob,os,sys; sys.path.insert(0,'skill-health-audit/scripts'); from fix_frontmatter import top_frontmatter_blocks,is_named,is_bad; dup=bad=0; tot=0; [None for p in sorted(glob.glob('*/SKILL.md')) if not (lambda lines: (globals().update(tot=tot+1), None))(open(p,encoding='utf-8').read().replace('\\r\\n','\\n').split('\\n'))]; print('使用脚本输出作为正式复检结果')"
```

> 由于 Windows shell 的多行转义容易污染命令，正式复检直接看脚本 `--apply` 末尾的“校验：剩余异常”；必要时在 Python 里导入 `top_frontmatter_blocks`，不要用 `split_blocks` 扫正文。

---

## 三、第二步：审计分工表里的 skill

逐条核，不要凭名字想当然：

1. **存在吗**：找对应 `SKILL.md`，不存在就是虚构的。
2. **在哪**：插件缓存里的 skill 不一定在 `~/.workbuddy/skills`；例如 `agent-browser` 和 `playwright-cli`。
3. **管什么**：必须读 frontmatter 的 description 原文。
4. **有没有更对症的**：同领域可能有多个，挑最贴的。
5. **能否验收**：写清调用时机、输入、输出和停止条件。

### 真实教训：名字骗人

| skill | 实际职责 | 本项目结论 |
|---|---|---|
| `prototype-fast` | 游戏原型（"is it fun?"、greybox） | 不用于网页门户 |
| `frontend-design` | 生产级前端界面 | 可做组件实现 |
| `taste-skill` | 反模板 landing/portfolio/改版 | 门户视觉更对症 |
| `web-miniapp-product-router` | 网站+小程序总路由 | 需要项目档案时才用 |

分工表每写进一个 skill，必须能给出 description 依据。

### 补"没有 skill"的环节

核心环节没有专用 skill 时必须如实写明，不要留空：

| 环节 | 依据 / 做法 |
|---|---|
| Passport 后端（FastAPI+JWT） | 照既有 `goods-delivery/app.py` 同栈风格 |
| 用户库 | 并入已有 `license-server`，不另起 |
| 幂等 / 卡密 | 照 `billing.py` 的 `request_id` 唯一键 |
| systemd 部署 | 照现有 unit 写，先备份 |
| nginx 接入 | 三档方案写进项目 SOP |
| 跨子域 cookie | `domain=.cauai.fun` + SameSite 说明 |

---

## 四、第三步：清过时文档

决策变更后，旧文档不会自动更新。审计时扫描：

```bash
grep -n "待定\\|待确认\\|TODO" docs/*.md
grep -n "7 个站\\|等老大\\|不许进" docs/*.md
```

发现旧内容时不要无痕删除，应明确标注“作废”并写明新结论。

---

## 五、坑

| 坑 | 后果 | 怎么避 |
|---|---|---|
| 批量改 skill 不备份 | 改坏了没法回退 | `--apply` 自动备份，别跳过 |
| 坏块判定写得太宽 | 把好块也删了 | 只认明确坏形态，删后必须剩好块 |
| 多行 description 误判 | 合法 `|` / `>` 被误判 | 拼接续行再判断 |
| 正文 YAML 示例误判 | 代码示例被删除 | 只扫描文件开头 frontmatter 候选区 |
| CRLF 变 LF | diff 爆炸 | 读取并保持原换行符 |
| 分工表留空 | 执行时临时发挥 | 无 skill 就写依据来源 |

---

## 六、验收

- [ ] 全量报告：skill 总数 / 重复块数 / 坏块数
- [ ] 修复后：重复 = 0、坏 = 0
- [ ] 抽样对比：正文无误伤
- [ ] 分工表每条 skill 有 description 依据
- [ ] 无 skill 环节有替代依据
- [ ] 过时文档已标注作废并写新结论

---

## 七、已知历史结果

2026-09-05 首次审计：扫描 201 个 skill，166 个 frontmatter 重复污染；备份后修复 166 个，0 失败，复检 0 重复 0 坏块。另揪出 `prototype-fast` 错配、插件 skill 路径误写、后端环节留空、项目文档过时等问题。
