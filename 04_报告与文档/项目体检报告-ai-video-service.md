# 项目体检报告：ai-video-service

> 由 Multica 主力智能体 **Mika**（Codex + OmniRoute 组合1）执行，2026-09-03
> 全程只读，未修改任何文件。耗时 4 分 18 秒。
> 路径：`E:\codex\ai-video-service-github`

---

## ① 技术栈与依赖

纯静态站：原生 HTML + CSS + Vanilla JS，**无框架、无构建步骤**。
数据集中在 `content.js` 的 `window.SITE_DATA`（中英双语），图片/视频均为本地静态资源。

运行时零依赖；`devDependencies` 只有两个：

| 包 | 版本 | 用途 |
|---|---|---|
| `serve` | ^14.2.4 | 本地预览服务器 |
| `wrangler` | ^4.107.1 | Cloudflare Pages 部署 |

部署方式二选一：Nginx 容器（`Dockerfile` 基于 `nginx:1.27-alpine`）或 Cloudflare Pages。

## ② 目录结构

```
ai-video-service-github/
├── index.html          ← 入口
├── styles.css
├── content.js          ← 站点数据（中英双语）
├── script.js           ← 渲染与交互
├── package.json / package-lock.json
├── README.md
├── Dockerfile
├── .gitignore / .gitattributes / .dockerignore
├── assets/             ← 11 个 .webp 封面
└── videos/             ← 11 个 .mp4 样片
```

## ③ 入口文件

`index.html`。加载顺序：`content.js`（数据）→ `script.js`（渲染），`script.js` 末尾调用 `renderPage()` 完成整页渲染；`styles.css` 在 head 中引用。

---

## ④ 三个风险点

### 风险 1：页面数字与实际内容不符（客户可见）

页面 hero 和 stats **硬编码写死"11 条视频样片"**，但 `content.js` 里中英文 `cases` 各只有 **6 条**，实际只引用了：

```
case_01  case_02  case_03  case_04  case_06  case_10
```

`videos/` 里的 **case_05 / 07 / 08 / 09 / 11 共 5 个视频完全没被用到**。

数字是硬编码而非从数据算出的，后续增删样片很容易出现"页面写 11 条、实际只显示 6 条"的错位 —— 而且这是客户一眼能看出来的那种。

**建议**：把统计数字改成从 `SITE_DATA.cases.length` 动态计算；顺带决定那 5 个未使用视频是补进内容还是删掉。

### 风险 2：视频体积大且静态直出

11 个 MP4 合计 **57.1 MB**，最大的 `case_03.mp4` 有 9.1 MB。
仓库无压缩 / 转码 / 流式切片，Nginx 和 Cloudflare Pages 都是整文件下发，点开才加载 —— 移动端会很慢、流量成本高，Docker 镜像也会因此膨胀。

**建议**：转 HLS 切片或至少压一版 720p 预览 + 原片按需加载。

### 风险 3：手动缓存版本号，漏改就出事

| 资源 | 版本号 |
|---|---|
| `styles.css` / `content.js` / `script.js` | `?v=24` |
| 封面图 | `?v=13` |
| 个别视频 | `?v=14` |

版本号全部手改，且**口径不统一**。更新内容后只要漏改任意一处，浏览器或 CDN 会继续给用户展示缓存里的旧版本，这类问题极难排查。

**建议**：改成构建时统一注入，或统一用一个常量集中管理。

---

## 已排除的疑点

PowerShell 默认编码读文件时中文显示为乱码 —— 用 UTF-8 显式读取验证过，`content.js` 和 `README.md` 本身都是合法 UTF-8，**仓库不存在编码问题**。

---

## 核实记录

智能体给出的结论已由我逐条独立复核：

| 结论 | 复核方式 | 结果 |
|---|---|---|
| 只用 6 个 case | `grep -oE "case_[0-9]+" content.js \| sort -u` | ✅ 确认为 6 个 |
| 页面写死 11 条 | `grep index.html` | ✅ 命中"11 条视频样片" |
| videos 有 11 个 | `ls videos/*.mp4 \| wc -l` | ✅ 11 个 |
| 合计约 57MB | `awk` 累加 | ✅ 57.1 MB |

**四条全部属实，未发现编造。**
