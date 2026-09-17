# AI Video Service

## 项目定位

一句话：AI Video Service 是 CAUAI Studio 的 AI 视频服务展示站（线上地址 https://video.cauai.fun），一个纯静态的 HTML/CSS/JS 单页站点，用于集中展示 AI 商业视频、产品广告和交付型内容作品，无后端、无数据库。

## 技术栈

信息来源于 `package.json` 与 `Dockerfile`：

- 前端：原生 HTML / CSS / JavaScript，无框架、无构建工具、无后端依赖
- 本地开发（Node.js + npm，devDependencies）：
  - `serve` `^14.2.4`：本地静态文件服务器（`npm start` 使用）
  - `wrangler` `^4.107.1`：Cloudflare Pages 部署工具（`npm run deploy:cloudflare` 使用）
- 生产部署镜像：`nginx:1.27-alpine`（Dockerfile 将站点文件复制到 `/usr/share/nginx/html`，暴露 80 端口）
- 媒体资源：`assets/` 为 WebP 封面图，`videos/` 为 MP4 样片

## 本地启动

需要 Node.js（含 npm）。以下命令均来自 `package.json` 中真实存在的 scripts：

```bash
npm install
npm start
```

- `npm start` 实际执行的是 `serve .`，启动本地静态服务器，访问终端打印的地址即可。
- 也可以直接用浏览器打开 `index.html`，但使用本地静态服务器更接近生产环境。

## 部署方式

- **Docker（一条命令）**：构建镜像并后台启动，映射到本机 8080 端口：

  ```bash
  docker build -t ai-video-service . && docker run -d --name ai-video-service -p 8080:80 ai-video-service
  ```

  启动后访问 http://localhost:8080。

- **Cloudflare Pages（一条命令）**：直接部署当前目录：

  ```bash
  npm run deploy:cloudflare
  ```

  该命令实际执行 `wrangler pages deploy . --project-name ai-video-service`。如果是全新的 Pages 项目且项目名不同，需先在 `package.json` 中修改 `--project-name` 再执行。

## 目录结构

```
ai-video-service-github/
├── index.html          # 页面骨架：首屏、作品、服务、报价、流程、联系等区块
├── content.js          # 站点内容数据（SITE_DATA，中英双语：作品案例/服务/报价/流程/联系文案）
├── script.js           # 交互逻辑（语言切换、视频播放、复制按钮）
├── styles.css          # 全站样式
├── assets/             # WebP 封面图（case_01.webp ~ case_11.webp，共 11 张）
├── videos/             # MP4 样片（case_01.mp4 ~ case_11.mp4，共 11 支）
├── package.json        # npm 配置与 scripts（start / deploy:cloudflare）
├── package-lock.json   # 依赖锁文件
├── Dockerfile          # nginx:1.27-alpine 静态站点镜像
├── .dockerignore       # Docker 构建忽略项
├── .gitignore          # Git 忽略项
└── .gitattributes      # Git 属性配置
```

## 已知问题

以下为已核实的问题：

1. **死资源**：`content.js` 只用到 6 个 case（case_01/02/03/04/06/10），但 `assets/` 与 `videos/` 下各有 11 个文件，case_05/07/08/09/11 为死资源（封面与视频均未被内容数据引用），建议清理或补全。
2. **视频未压缩**：11 个 MP4 合计约 57.1MB，未做压缩处理；其中最大的是 `case_03.mp4`（约 9.1MB），建议压缩或转码后再上线，以优化首屏加载速度。
3. **缓存版本号口径不一**：缓存版本号为手动修改且不统一——`index.html` 中 CSS/JS 使用 `?v=24`，assets 封面使用 `?v=13`，`case_10.mp4` 使用 `?v=14`，后续更新时容易漏改或错改。
