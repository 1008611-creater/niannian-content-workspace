# Multica 上手包

> 2026-09-03 整理。此刻状态：**可用**，502 与 shell 故障均已修复并实测通过。

> ⚠️ **2026-09-17 补注（后加，不改原文）**：本文写于 **OmniRoute 聚合网关时代**，
> 文中「模型在 OmniRoute 那边选」「组合1 / 组合名 `1`」「网关僵死 / 切 https / 502 劫持」
> 等内容**已全部作废** —— OmniRoute 已于 2026-09-17 整体删除，LLM 直连 McGrox。
> 阅读时请把文中所有 OmniRoute 相关段落当作**历史快照**；
> 当前的模型配置与排障方法见 [`../SOP/17-故障与运维一册.md`](../SOP/17-故障与运维一册.md) 第二节。

---

## 一、Multica 到底是什么（一句话）

**它是一个"任务调度台"：你把活儿丢给它，它派给后台的智能体去干，干完把结果回报给你。**

它自己不思考，思考的是它调度的智能体（你这儿是 Codex）。所以你不需要盯着它 —— 丢完任务可以去干别的。

三个关键认知：

1. **智能体 = 一个可复用的"员工"**。每个员工有固定的人设指令、固定的模型、固定的并发数。你建一次，之后反复用。
2. **会话 = 一次具体的活儿**。给某个员工开个会话，在里面说要干什么。
3. **模型在 OmniRoute 那边选，不在 Multica 里选**。Multica 里填的模型名，就是 OmniRoute 里的名字。你的组合1，名字就是 `1`。

### 为什么检测不到 WorkBuddy

Multica 只认它支持的几种运行时（Codex、Hermes 这类），WorkBuddy 不在名单里。这不是故障，是它压根不认识。**不影响使用** —— 你用 Codex 运行时就够了。

---

## 二、你的智能体现状

| 名字 | 运行时 | 模型 | 并发 | 说明 |
|---|---|---|---|---|
| **Mika** | Codex | `1`（组合1） | 3 | **主力**，已配完整工作指令 |
| 1 | Codex | `1`（组合1） | 1 | 测试用 |
| 7 | Codex | `1`（组合1） | 6 | 高并发批量 |
| 2 | Hermes | `1`（组合1） | 1 | 暂时不用 |
| Multica 首次使用探针 | Codex | `1`（组合1） | 1 | 建号时的，可删 |

**日常就用 Mika。** 它的指令已经写好，要点是：先看清再动手、小步快跑、只读任务绝不改文件、失败必须说实话、不确定就问。

> 五个智能体已全部设为 `1`（组合1），并回读校验通过 5/5。daemon 日志确认新任务确实是 `model=1` 在跑。

---

## 三、任务怎么拆（一个公式就够）

不会拆任务，是因为想一步到位。用这个三段式：

```
① 目标（一句话，要能验证）
② 范围（哪些文件/目录，明确列出）
③ 边界（不许做什么）
```

**拆不开的信号**：如果你描述任务时用了"然后"超过两次，就该拆成两个任务了。

### 例子

❌ 不会拆：
> 帮我把项目优化一下

✅ 会拆：
> **目标**：找出 `E:\codex\aisp\aidaihuo` 里所有超过 500 行的文件
> **范围**：只看 `src/` 下，排除 `node_modules` 和 `dist`
> **边界**：只读，不要改任何文件，列成表格给我

### 给 Multica 的任务，第一条永远加这句

> **如果信息不够，先问我，不要自己假设。**

这一句能省掉一半的返工。

### 拆任务这条规矩，今晚被实测验证过

把"配置一致性排查"当**一个**任务丢给 Mika，它只回了一句「开始只读检查，先完整读取关键文件和资源清单」就卡死了，
Multica 那边还标记 `status=completed`。

拆成三个小任务后，每个 2–6 分钟干净完成：

| 拆后的任务 | 耗时 | 结果 |
|---|---|---|
| 只看 `package.json`（scripts vs devDependencies） | 2m27s | ✅ |
| 只看 `.gitignore`/`.dockerignore`/`.gitattributes` | 5m25s | ✅ |
| 只看 `README.md` vs `Dockerfile` vs scripts | 6m26s | ✅ |

**结论：一个任务只碰一组文件。** 任务描述里出现"所有的配置文件"这种词，就已经超标了。

---

## 四、五个开箱即用的任务（直接复制）

前三个建议先跑，能立刻看到价值，且全部只读、零风险。

### 任务 1：陌生项目体检

> 扫描 `【填你的项目路径】`，输出：①技术栈和主要依赖 ②目录结构（三层以内）③入口文件在哪 ④你觉得最可能出问题的三个地方。**只读，不要修改任何文件。** 信息不够先问我。

### 任务 2：依赖健康检查

> 读取 `【项目路径】\package.json`，列出所有依赖，标出：①已废弃的 ②有已知安全风险的 ③版本明显落后最新的。给出升级建议和风险等级。**只分析，不要执行 npm install。**

### 任务 3：死代码猎手

> 在 `【项目路径】\src` 下，找出所有**没有被任何其他文件 import/require 的**文件，列出来并说明判断依据。注意排除入口文件和配置文件。**只读，不要删除任何文件。**

### 任务 4：一键生成 README

> 为 `【项目路径】` 写一份 README.md，包含：项目是干什么的、怎么装、怎么跑起来、目录结构说明、常见问题。先看代码再写，不要编造。**先写到 `【路径】\README.draft.md`，不要覆盖已有文件。**

### 任务 5：配置一致性排查（**拆成三条发**，合一条会卡死）

> **5a** 只看 `【项目路径】\package.json`：①scripts 里每个命令调用的工具是否真在 devDependencies 里 ②有没有引用不存在的文件或目录 ③main/files/engines 等字段和实际文件对不对得上。表格列 结论+证据（文件名:行号）。**只读。**

> **5b** 只看 `【项目路径】` 的 `.gitignore`、`.dockerignore`、`.gitattributes`（缺哪个说明哪个）：①该忽略却没忽略的 ②三者互相矛盾的 ③`.gitattributes` 规则与实际文件类型对不对得上。表格列 结论+证据。**只读。**

> **5c** 只看 `【项目路径】` 的 `README.md`、`Dockerfile` 和 `package.json` 的 scripts：①README 写的启动/部署命令是不是 scripts 里真实存在的（逐条比对）②README 说的部署方式和 Dockerfile 实际做的是不是一回事 ③README 里有没有根本不存在的命令/路径/文件。表格列 README原文 / 实际情况 / 是否一致。**只读。**

---

## 五、三个必须知道的坑（都是踩过的）

### 坑 1：本机服务必须绕过代理

环境里有 `HTTP_PROXY`，**访问 127.0.0.1 / localhost 的任何服务前必须设 `NO_PROXY`**，否则一律返回 502。

已经给所有智能体配好了，但如果你**新挂了代理软件**（Clash、VPN 等），这个毛病会复发。现象是：任务卡一分钟左右，报 `502 Bad Gateway`。

### 坑 2：别给智能体塞命令行参数

`custom_args` 里的参数会被直接拼到 `codex app-server` 命令上，而这个子命令**不接受 `-s` 之类的参数**，一加就 `codex initialize failed`，整个智能体直接废掉。

要改行为，改指令（instructions），不要改参数。

### 坑 3：模型名是 OmniRoute 里的名字

Multica 里填 `1` 就是你的组合1。填 `deepseek1/deepseek-v4-flash` 是单节点，**不是组合**。

不确定当前填的是什么，让我查一下就行。

### 坑 4：组合1 已升级为真"组合"（2026-09-03 15:40 完成）

组合1 现在挂了 **3 个节点**，主节点挂掉会自动切换：

```
① 主节点：deepseek-v4-flash（deepseek1 渠道）
② 备节点1：deepseek-v4-flash（codebuddy-cn 渠道，实测 6/6 最稳）
③ 备节点2：qwen3.8-max（zzzz 渠道）
strategy: priority   maxRetries: 2   retryDelayMs: 1000
```

备节点平时用不到、不消耗对应渠道额度，只有主节点限流/挂掉时才走。改动前的原配置备份在
`E:\WORKBUDDY\Claw\combo1-backup-2026-09-03.json`，想回退跟我说一声就行。

**要再加/换节点，跟我说，我改之前先实测候选节点能不能用**（列表里有 ≠ 能用，遇到过 402 付费的和返回空内容的）。

### 坑 5：任务显示"已完成"不等于真的干完了

Multica 会把只输出几十个字就断流的任务也标成 `completed`、`agent_error` 为空。
**看结果一定要看内容长度和实质，别看状态字段。**

我自己的轮询脚本就在这上面栽过：把只回了 24 个字「开始只读检查」的卡死会话判成"成功"。
后来把阈值改成"内容 ≥80 字且 30 秒不再增长"才算数，短内容还要额外判"疑似中断"。

### 坑 6：让智能体写文件，路径只能写任务工作目录

Multica 的沙箱是 `workspace-write`，**只允许往任务自己的目录里写**。
你让它写到 `E:\xxx\my-file.md`，它写不进去。

更要注意的是：它**不会干脆说失败**，而是回你一句
「沙箱策略拦截，内容已通过附件交付，你下载后放到目标路径即可」——听着像干成了，其实磁盘上没有。

两个靠谱做法：

1. 让它写到自己的 `workdir`，我再去拷出来（本次 README 就是这么拿到的）
2. 让它**把全文直接回在消息里**，我收到后落盘

**凡是让 Multica 产出文件的任务，收工后我都会 `ls` 确认文件真的在那儿。**

---

## 六、常用操作（跟我说就行，不用自己敲）

- 「查一下 Multica 现在有几个智能体、各自什么模型」
- 「把 Mika 的模型换成 XXX」
- 「发个任务给 Mika：……」
- 「看看上一个任务的结果」
- 「Multica 又报错了，帮我看日志」

---

## 附：本次修复记录

| 问题 | 根因 | 修法 |
|---|---|---|
| 所有任务 `502 Bad Gateway` | `HTTP_PROXY` 劫持，请求没到 OmniRoute | 给智能体注入 `NO_PROXY` |
| 命令全部执行不了（error 1920） | `pwsh.exe` 是 0 字节 App Store 别名存根，沙箱下启不来 | 把真实 `pwsh.exe` 放进 `C:\Users\lsb\bin`（PATH 中排在存根前） |
| OmniRoute 网关僵死 | 内存泄漏，堆满 CLOSE_WAIT | 杀进程，守卫自动拉起 |
| 改好的模型名被改回去 | `PUT /api/agents/{id}` 是整体替换，调试脚本只发一个字段把其余重置了 | 先 GET 全量再合并 PUT，改完隔几秒回读校验 |
| 切 https 时正在跑的任务集体断流 | 网关改成只接受 TLS，老任务手里的还是 http 配置 | 不用管，新任务自动用新配置；重发即可 |
| 网关"看起来僵死"但其实是好的 | 用 http 去探一个只接受 https 的网关，会得到和僵死一样的 `Empty reply` | 先 `curl -k https://…` 判活，200 就别动进程 |
| token 明文可被沙箱代码读取 | `.multica` 的 ACL 里有 CodexSandboxUsers 组 + 孤儿 SID | ACL 收紧到只剩 lsb/SYSTEM/Administrators + 换新 token |
| 换 token 后任务全部 401 | 桌面程序把旧 token 读进了内存（它一启动就缓存），改配置文件救不了运行中的它 | 整个重启 Multica（只杀守护进程没用，sidecar 会重传旧 token） |
| 助手这边起的守护进程秒死 | 命令行工具结束时会清掉整棵子进程树，`daemon start` 的自守护无效 | 用计划任务启动：`schtasks /run` 一个 bat（见下） |
| 计划任务起的守护进程连不上网 | 计划任务继承了用户级环境变量里的死代理 `127.0.0.1:7897` | bat 开头先把 `HTTP_PROXY/HTTPS_PROXY/ALL_PROXY` 清空再启动 |
| 智能体 model 被悄悄重置回具体模型名 | 与桌面程序退出/重启生命周期重合，组合名 `1` 被写成 `deepseek1/deepseek-v4-flash`，绕过三节点备份 | 桌面程序重启后跑一遍 `node multica_set_all_models.cjs`（幂等，先 GET 全量再合并 PUT） |

### token 会自动续期（tdc_ 前缀不是异常）

守护进程有 token-renewal 循环：到期前自动调 `POST /api/tokens/current/renew`，把续期后的新值（`tdc_` 前缀）**自动写回两个 config.json**。所以：
- 看到 config.json 里 token 从 `mul_` 变成 `tdc_` 是正常的，别当成被篡改
- 手写脚本永远从 config.json 动态读 token（现有 multica_*.cjs 都是这么做的），不要硬编码

### 换 token 的完整流程（2026-09-03 已实操，全程 API，不用碰界面）

1. `POST /api/tokens`，body `{"name":"名字"}`，Bearer 用当前 token → 返回新 token（**旧 PAT 能直接换新，不需要界面重登**）
2. 新 token `GET /api/agents` 验证 200
3. 更新**两个**文件：`~/.multica/config.json` 和 `~/.multica/profiles/desktop-api.multica.ai/config.json` 里的 token 字段
4. 重启 Multica 桌面程序（或用 bat 起守护进程）
5. `DELETE /api/tokens/{旧token的id}` 作废旧 token（id 从 `GET /api/tokens` 查）
6. 验证：旧 token 请求应返回 401；发个真实任务确认端到端正常

### 启动守护进程的 bat（`E:\WORKBUDDY\Claw\multica-daemon-start.bat`）

```bat
@echo off
set HTTP_PROXY=
set HTTPS_PROXY=
set ALL_PROXY=
"C:\...\resources\bin\multica.exe" daemon start
```

桌面程序没开时用计划任务跑它：`schtasks /create /tn MulticaDaemonStart /tr "bat路径" /sc once /st 时间 /f` + `schtasks /run /tn MulticaDaemonStart`，用完 `schtasks /delete` 删掉。
