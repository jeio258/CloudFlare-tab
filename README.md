# StartTab

StartTab 是一个自托管的个人新标签页应用，提供时钟日期、搜索、链接卡片与分组、小组件、壁纸、账号同步、分享页和管理控制台。支持桌面端与移动端。

## 功能

- **首页**：时钟与日期（含农历）、搜索栏（多引擎切换、本地卡片搜索、在线联想词、搜索历史、多引擎搜索）、卡片网格、分组标签、Dock、公告、页脚与自定义页面入口。
- **卡片**：链接、文件夹与小组件；提供图文、竖排、导航方标三种样式；支持拖拽排序、批量编辑、右键菜单、文件夹面板、打开方式与网络环境设置。
- **小组件（21 个）**：天气、热榜、一言、汇率、股票、便签、倒计时、日历、内嵌网页、翻译、待办清单、番茄钟、世界时钟、模拟时钟、时间进度、每日诗词、计算器、单位换算、日期计算、二维码、随机密码。
- **设置**：主界面、时间日期、搜索栏、壁纸主题（含壁纸库）、排版布局、打开方式、简约模式、自由拖拽、Dock 卡片坞、更多配置、搜索引擎、分组管理、书签导入与备份、重置回退、个性分享、关于 16 个分区；主界面顶部包含用户中心紧凑区块（登录、注册、资料、安全、云同步）。
- **账号与云同步**：设置 → 主界面 → 用户中心提供注册、登录、资料、修改密码、找回密码、邮箱绑定与云同步；支持手动推送 / 拉取云端快照，新设备登录后自动拉取一次。
- **导入与备份**：浏览器书签 HTML、JSON 备份、旧版备份数据导入；支持一键补全卡片信息与导出 JSON 备份。
- **分享与自定义页面**：`/s/<code>` 只读分享页；`/p/<slug>` 自定义页面。
- **控制台（12 页）**：仪表盘、分享页审核、用户管理、壁纸库、默认主页数据、公告管理、基础信息、功能配置、自定义页面、底部链接、邮件服务、数据管理。
- **移动端**：≤768px 响应式布局，包含移动端卡片列数、底部面板、操作列表、全屏设置页与安全区适配。
- **浏览器扩展**：Chrome / Edge MV3 新标签页扩展，支持快速打开与自定义站点地址，见 `extension/README.md`。

## 技术栈

- 前端：React 19、Vite、TypeScript、zustand；antd 仅用于按需加载的设置、表单与控制台。
- 服务端：Cloudflare Workers / Pages Functions，数据库使用 D1。
- 部署：支持 Cloudflare Workers、Cloudflare Pages 与 Docker 单容器。

## 标签页名称与图标

默认标签页标题为「临渊羡鱼」，图标为 `/favicon.svg`（Microsoft Fluent Emoji 3D，MIT 许可）。

- 在「设置 → 排版布局 → 标签页」中修改「标签页名称」和「标签页图标」，即时生效并保存在本地设置。
- 也可通过构建环境变量设置默认值：`VITE_TAB_TITLE`、`VITE_TAB_ICON`（见 `.env.example`）。

## 本地运行

```bash
npm install                      # 或 bun install
npm run db:init:local            # 初始化本地 D1 表
npm run build                    # TypeScript 检查 + 构建 dist
npm run dev:worker               # http://127.0.0.1:8788
```

首次访问时注册的第一个账号为管理员。修改前端代码后需要重新执行 `npm run build`，由 Worker 提供最新 `dist`。

前后端分离开发：

```bash
npm run db:init:local
npm run dev:worker               # API 与 D1：http://127.0.0.1:8788
npm run dev                      # Vite 开发服务器：http://127.0.0.1:5300，/api 代理到 8788
```

## 部署

| 方式 | 入口 | 说明 |
|---|---|---|
| Cloudflare Workers | `npm run deploy` | 构建并部署 Worker、静态资产与 D1 |
| Cloudflare Pages | Git 推送自动构建 | 构建命令 `npm run build:pages`，输出目录 `dist` |
| Docker | `docker compose up -d --build` | 单容器，数据卷 `/data` |

环境变量与绑定：

- `DB`：D1 数据库绑定（必须）
- `JWT_SECRET`：登录令牌签名密钥，至少 32 位（必须）
- `MAIL_API_KEY` / `MAIL_FROM`：邮件发送配置（可选，也可在控制台「邮件服务」配置）

部署步骤与三端说明见 `docs/deploy.md` 与 `docs/deploy-multiplatform.md`。以下命令中的 `cloudflare-tab` 为当前部署使用的资源名，按实际环境替换即可。

## 目录

```
src/            前端源码（model、layout、settings、console、widgets、api、ui）
worker/         API 路由与公共模块
functions/      Cloudflare Pages Functions 入口
extension/      Chrome / Edge 新标签页扩展
public/         静态资源、移动端设计稿与扩展下载包
scripts/        构建、检查与巡检脚本
docs/           部署、架构、性能与配色文档
schema.sql      D1 表结构
```

## 浏览器扩展

加载与打包说明见 `extension/README.md`。项目根目录执行 `npm run build:extension` 生成 `public/downloads/starttab-chrome.zip`。

## 文档

- `docs/deploy.md`：Cloudflare Workers 部署与本地开发
- `docs/deploy-multiplatform.md`：Workers / Pages / Docker 多平台部署
- `docs/architecture.md`：项目结构与模块说明
- `docs/performance.md`：性能指标与实现
- `docs/contrast.md`：配色与对比度规则
- `public/design/mobile-ui.html`：移动端界面设计稿（预览 `/design/mobile-ui`）
- `extension/README.md`：浏览器扩展安装与打包
