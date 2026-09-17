# 生产资产（索引）

这里**只做索引**。真正的生产目录因为路径已被脚本和 Multica 配置硬编码引用，**原地保留在工作区根目录，不搬动**——搬动会断链。

| 根目录下的实际位置 | 是什么 | 谁在用 |
|---|---|---|
| `SOP\` | 方法论、决策卡、落地计划、Multica 执行现场 | Multica 配置直接指向 `SOP\multica-workspaces` |
| `outputs\` | 各类产出物（电商、转绘、诊断、网页等） | 多个 Python 脚本按绝对路径读写 |
| `engine\` | 生产脚本引擎（出图、分镜、视频、知识库构建） | 手动与半自动调用 |
| `knowledge-base\` | 知识库站点源码与构建产物 | `engine\build_kb.py` 构建，发布到 hb.cauai.fun/kb/ |
| `收件箱\` | 用户随手丢资料的地方 | `engine\intake_scan.py` 扫描 |
| `bin\` | Multica 用的 pwsh 启动器 | Multica 智能体环境变量里的 PATH 指向它 |

## 为什么不全搬进来

`SOP\multica-workspaces` 是 Multica 守护进程的执行现场，路径写在 `C:\Users\lsb\.multica\config.json` 里。那个文件含密钥，属于只读区，不能为了整理目录去改它。

所以这里的规则是：**新增资产进本目录，已有资产原地保留并在上表登记。**

## 相关知识库

知识库站点：https://hb.cauai.fun/kb/
重建命令（在 `engine` 下）：`python build_kb.py`

_更新：2026-09-16_
