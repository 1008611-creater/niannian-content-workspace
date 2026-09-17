# 凭据隔离记录

本文件记录**从工作区移出或就地约束**的凭据类文件。记录中不含任何密钥内容。

- 日期：2026-09-17
- 依据：`CONSTRAINTS.md` 第一节、`docs/adr/0002-credentials-out-of-workspace.md`
- 具名契约：S-010（密钥零落盘）

---

## 一、已移出工作区

隔离位置：`E:\codex\_quarantine\Claw-20260916\`

### 1. Multica 配置备份（含明文访问令牌）

| 原位置 | 现位置 | 影响评估 |
|---|---|---|
| `03_Multica\multica-config-backup-20260903.json` | `multica-config-backups\` | 陈旧令牌，与当前活动配置不同 |
| `03_Multica\multica-profile-config-backup-20260903.json` | `multica-config-backups\` | 同上 |

当前 Multica 实际读取的是 `C:\Users\lsb\.multica\config.json`，用的是另一套令牌。这两份是 2026-09-03 的历史备份，移走不影响任何运行中的引用。源目录已确认无残留。

### 2. 历史遗留凭据目录

`root-credentials\`、`stale-codex-home\` 等子目录下的文件，均为历史遗留，不属于当前生产链路。

### 3. 2026-09-17 追加：OmniRoute 残留

OmniRoute 聚合网关整体删除（见 `docs/adr/0006-llm-direct-to-mcgrox.md`），
残留文件按「归档不删除」的底线**移出**而非抹掉：

隔离位置：`E:\codex\_quarantine\Claw-20260917-omniroute\`

| 原位置 | 现位置 | 影响评估 |
|---|---|---|
| `C:\Users\lsb\.workbuddy\skills\omniroute-gateway-repair\` | `skills\` | 用户级 skill，网关已删故失效；保留作历史参考 |
| `C:\Users\lsb\.workbuddy\skills\omniroute-vision-bridge-repair\` | `skills\` | 同上 |
| `99_归档_临时\01_omniroute与模型排查\`（27 个文件） | `99_归档_临时\` | 含 1 个密钥文件；本目录被 `.gitignore` 排除，从未进入 Git |

移动后已核对：`.workbuddy\skills\` 下无 OmniRoute 残留；工作区 `99_归档_临时\` 下
该子目录已不存在。密钥仍以明文躺在隔离区，**未做销毁**，需要彻底清除时另行确认。

---

## 二、源码层：改为环境变量读取

以下文件原先硬编码了接口密钥，已统一改为从环境变量读取，缺失时直接报错退出（不使用默认值兜底）：

| 文件 | 环境变量 |
|---|---|
| `engine\apilio_img.py` | `APILIO_API_KEY` |
| `engine\apilio_img2.py` | `APILIO_API_KEY` |
| `engine\apilio_imgtest.py` | `APILIO_API_KEY` |

验证：三个文件通过 Python 语法解析；全仓扫描该密钥字符串 0 命中。

---

## 三、就地约束：仍在磁盘但被排除出仓库

以下文件含凭据，位于 `.gitignore` 排除目录内，**不会进入 Git**。它们仍可被本机脚本读取，因此状态是"未外泄"，不是"已解决"：

| 位置 | 文件数 | 内容类型 | 状态 |
|---|---|---|---|
| `outputs\diag\` | 27 | 多家服务密钥、备份的 config 与 manifest | 待清理 |
| `outputs\` 根 | 2 | `login.json`（JWT）、`setup_codex_switcher.py` | 待清理 |
| `SOP\multica-workspaces\ans-cf898fb70927\` | 5 | 五个 task 的 `codex-home\config.toml` 访问令牌 | 待清理 |
| `.workbuddy\memory\2026-09-11.md` | 1 | 模型密钥 | 待清理 |
| ~~`99_归档_临时\01_omniroute与模型排查\or_apply_five.cjs`~~ | 1 | 模型密钥 | **已移出**（2026-09-17）→ 见第四节 |
| `99_归档_临时\03_浏览器与网络探针\` 下扩展包 | 1 | 第三方浏览器扩展的打包文件，**疑似误报** | 待复核 |

合计 37 个文件（其中 1 个已于 2026-09-17 移出，见第四节）。这份清单由
`scripts/disk-credential-audit.mjs` 生成，可随时复跑核对：

```bash
npm run disk-audit
```

**已核实从未进入 Git**：`git ls-files` 与 `git log --all` 对上述四个目录的命中数均为 0，
即这些文件既不曾在仓库里，也不在任何历史提交中。

这些目录不属于当前生产链路。确认无引用后可整体归档到隔离区，届时本表更新。
`SOP\multica-workspaces\` 可能仍被 Multica 任务读取，**删除前必须由用户确认**。

---

## 四、常设机制

`scripts/secret-scan.mjs` 已作为闸门接入 `npm run verify` 与 CI：

- 任何新增的明文凭据都会被拦下，阻断提交
- 输出只显示前 6 位与长度，不回显完整密钥
- 测试夹具里的占位符（`configured-xxx-key-only-in-test` 等）被识别为假值，不产生噪声
- 扫描器自身被排除（它必须包含模式字面量），已在 ADR 0002 记录

跑法：`npm run verify`
