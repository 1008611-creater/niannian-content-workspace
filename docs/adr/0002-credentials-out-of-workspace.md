# ADR 0002：凭据一律移出工作区

- 状态：已接受
- 日期：2026-09-17
- 风险级别：L3

## 背景

本轮审计发现工作区内存在多处明文凭据，范围比此前认知更大：

1. `engine/apilio_img.py`、`engine/apilio_img2.py`、`engine/apilio_imgtest.py`
   三个文件硬编码了同一个第三方出图 API Key，其中 `apilio_imgtest.py`
   完全没有环境变量回退，是纯硬编码。
2. `03_Multica/` 下两份 Multica 配置备份含明文 `mul_` 开头的访问令牌。
3. `SOP/multica-workspaces/` 下若干任务目录的 `config.toml` 含 bearer token。
4. `outputs/` 与 `99_归档_临时/` 下存在多个含密钥的文件（含 JWT、refresh token、
   三十余个模型 provider apiKey）。
5. `.workbuddy/memory/` 的历史记忆文件含明文密钥。

工作区此前不在版本管理下，一旦按原样建仓推送，这些凭据会全部进入 Git 历史，
**且历史中的密钥即使后续删除也会永久留存**。

## 决策

1. **源码层**：三个 apilio 脚本改为从环境变量 `APILIO_API_KEY` 读取；
   缺失时明确报错退出，不使用默认值兜底。
2. **文件层**：含明文令牌的 Multica 备份文件移出工作区，放入
   `E:\codex\_quarantine\Claw-20260916\multica-config-backups\`。
   经核对，本机活动配置 `C:\Users\lsb\.multica\config.json` 使用的是**另一个**
   令牌，两份备份属于陈旧凭据，移走不影响任何运行中的引用。
3. **仓库层**：`outputs/`、`99_归档_临时/`、`08_其他项目/`、
   `SOP/multica-workspaces/`、`.workbuddy/` 全部写入 `.gitignore`，
   **不移动文件**，避免破坏运行中的引用。
4. **自动化**：新增 `scripts/secret-scan.mjs`，纳入 `npm run verify`，
   作为推送前的强制闸门。
5. **记录**：隔离动作登记到 `99_归档_临时/凭据隔离记录.md`，
   **密钥内容不写入任何文档、聊天或提交记录**。

## 理由

- 密钥一旦进入 Git 历史，删除工作区文件也无法清除，必须在上云**之前**处理。
- 移动而非删除：保留可追溯性，且部分文件可能仍被运行中的进程引用。
- 用忽略而非移动：忽略是零风险的，移动可能打断正在运行的服务。
- 把检查自动化：靠人记必然遗漏，靠脚本才能持续生效。

## 后果

**正面**

- 上云内容不含凭据
- 密钥来源统一为环境变量，符合 `CONSTRAINTS.md` 第一节
- 后续任何提交都会被自动扫描

**负面与代价**

- 三个 apilio 脚本的调用方必须在运行前设置环境变量，否则会明确失败
- 被忽略的目录不在版本管理内，需要单独的备份策略

**缓解**

- 脚本报错信息里写清设置方法
- 在 `00_项目控制台/关键路径.md` 记录这些目录的真实位置

## 遗留事项

- `outputs/`、`99_归档_临时/`、`.workbuddy/` 内的历史密钥文件**仍在磁盘上**，
  只是不进仓库。是否清理由用户决定。
- 隔离区中的陈旧令牌是否需要在平台侧吊销，由用户决定。

## 相关

- `AGENTS.md` 第三节
- `CONSTRAINTS.md` 第一节
- `docs/acceptance.md` A12、N2
- `scripts/secret-scan.mjs`
