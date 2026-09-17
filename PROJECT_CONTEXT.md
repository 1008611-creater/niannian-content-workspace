# PROJECT_CONTEXT —— 本工作区审计结论

> 本文件是 `docs/prompts/01-新项目启动.md` 要求的审计产出：技术栈、目录职责、
> 现有测试、构建方式、凭据位置、已有规范、质量门缺口。
> 每条结论都对应一个真实文件或命令，不写「看起来像」。

审计日期：2026-09-18

## 一、这个工作区是什么

念念的内容生产控制台。最终目的是建立一条可复制、可验收、可持续迭代的 AI 内容生产线，
路线顺序为：抖音短内容冷启动 → 天宫漫剧长期 IP → 服务化变现。

它**不是**生产资产的存放地。原始生产目录（`E:\codex\multica`、`E:\codex\niannianai`）
只读引用，不搬动、不复制进来。

## 二、技术栈

| 项 | 内容 | 证据 |
|---|---|---|
| 运行时 | Node.js ≥ 24 | `package.json` 的 `engines` |
| 模块制式 | CommonJS（`type: commonjs`） | `package.json` |
| 脚本语言 | `.mjs`（ESM 语法但由 Node 直接执行） | `scripts/*.mjs` |
| 测试 | Node 内置 `node:test`，不引入框架 | `tests/gates.test.mjs` |
| 运行时依赖 | 仅 `ssh2`（一次性工具用） | `package.json` 的 `dependencies` |
| Shell | PowerShell 5.1（Windows） | `画布Agent/*.ps1`、`.bat` |

## 三、目录职责（依赖方向单向）

| 目录 | 职责 |
|---|---|
| `00_项目控制台` | 规则与状态，只增不改历史。**禁止在此写脚本** |
| `02_MJ自动化` | 出图能力索引。真实实现在 `E:\codex\multica\mj-automation` |
| `03_Multica` | Multica 调度资料与脚本 |
| `SOP` | 作业方法论。**禁止在此写业务规则以外的东西** |
| `engine` | 一次性与复用脚本。**禁止在此写业务规则** |
| `画布Agent` | 画布桥接服务（`127.0.0.1:17371`） |
| `knowledge-base` | 知识库源文档（由 `engine/build_kb.py` 从 `SOP/` 同步） |
| `docs`、`scripts`、`tests`、`.github`、`templates` | 工程骨架与质量闸门 |

## 四、现有自动化检查

一条命令：`npm run verify`，串七道闸门（真实输出见 `docs/acceptance.md`）：

| 闸门 | 脚本 | 契约 |
|---|---|---|
| 密钥扫描 | `scripts/secret-scan.mjs` | S-010 |
| 工程骨架完整性 | `scripts/structure-check.mjs` | S-011 |
| 编码与换行完整性 | `scripts/encoding-check.mjs` | S-015 |
| 索引一致性 | `scripts/index-check.mjs` | S-013 |
| ADR 索引一致性 | `scripts/adr-check.mjs` | S-013 |
| 文档数字不漂移 | `scripts/doc-sync-check.mjs` | S-016 |
| 闸门自测 | `scripts/gate-selftest.mjs` | S-014 |

闸门只增不减。每道闸门都有反向用例，证明「喂违规样本时它会失败」（`tests/gates.test.mjs`）。

## 五、凭据位置（不写值）

| 凭据类型 | 存放位置 | 读取方式 |
|---|---|---|
| 上游 LLM Key | 工作区外（`~/.codex/`、环境变量） | 环境变量，缺失即明确退出 |
| MJ 平台登录态 | 浏览器 profile（工作区外） | Playwright 复用已登录 profile |
| 平台账号密码 | 用户本人持有 | 系统不接触，不代登录 |

红线 S-010：工作区内不得存在明文密钥。`scripts/secret-scan.mjs` 自动阻断。
磁盘上仍残留的历史凭据文件已登记在 `docs/credential-quarantine-log.md`，
从未进入 Git，状态是「未外泄」而非「已解决」。

## 六、构建与运行方式

| 动作 | 命令 |
|---|---|
| 全部质量门 | `npm run verify` |
| 单独跑测试 | `npm test` |
| 密钥扫描 | `npm run secret-scan` |
| 编码检查（可 `--fix`） | `node scripts/encoding-check.mjs --fix` |
| 磁盘凭据盘点 | `npm run disk-audit` |
| 生成新项目骨架 | `node scripts/new-project.mjs <目标目录> "<项目名>"` |
| MJ 桥健康 | `http://127.0.0.1:8765/health` |
| 画布 Agent | `http://127.0.0.1:17371` |

没有「构建产物」——本工作区交付的是规则、脚本与文档，产物在生产目录。

## 七、质量门缺口（审计发现，已补）

| 缺口 | 后果 | 处理 |
|---|---|---|
| 编码损坏无人检查 | 5 个文件的真实损坏长期存在（含一个无法双击运行的入口） | 已补 S-015 |
| 文档数字无人核对 | 闸门从 3 扩到 5 后四处文档仍写 3 | 已补 S-016 |
| 生成器未跟随骨架 | 新增闸门后，生成的新项目过不了自己的质量门 | 已修 `scripts/new-project.mjs` 并加自动化用例 |

## 八、仍然存在的已知风险

| 风险 | 状态 |
|---|---|
| 磁盘残留凭据文件 | 未解决。删除需用户确认，见 `docs/runbook.md` 第八节 |
| MJ 付费出图端到端未验证 | 需按批次授权，见 `docs/runbook.md` 第七节 |
| 代理不在线会让 MJ / Multica 任务集体卡住 | 开工前必查 `127.0.0.1:7897` |
| 提示词过长会触发平台翻译歧义判失败 | 已记录，尚未做成免费前置闸门 |

_审计：2026-09-18_
