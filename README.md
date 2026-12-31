# 临渊羡鱼 tab（GoTab 复刻）

新标签页 / 起始页应用：时钟日历、搜索、卡片分组、小组件、壁纸、账号与云端快照、控制台。
技术栈：React 19 + Vite + zustand + antd（仅懒加载块使用）+ Cloudflare Workers + D1 + 静态资产。

## 功能

- **首页**：时钟/日期（含农历、可替换为图片/文本/HTML）、搜索栏（引擎切换、本地卡片搜索、多引擎在线联想词、搜索历史、附加搜索多引擎）、卡片网格（链接/文件夹/小组件；三套卡片风格 preset、自由拖拽、分组标签、空分组态、批量选择）、Dock 卡片坞、四角入口、公告、页脚一言/HTML、页脚底部链接与自定义页面入口
- **卡片**：图文卡片（style1）/ 竖排卡片（style2）/ 导航方标（style3，透明圆角原图+名称）；尺寸固定（图文/竖排跨 2 列=180px，方标 1 列=84px）；添加按钮卡片为 64×64 方形；不再提供每卡背景色/字体色或尺寸调整
- **移动端**：≤768px 触控适配（顶部玻璃按钮、横向分组标签、2/4 列自适应卡片、搜索浮层、底部 Action Sheet、全屏设置页、底部小组件面板、底部卡片编辑抽屉、独立用户中心等），桌面端布局与功能保持不变
- **小组件**：天气、热榜、一言、汇率、股票、便签、倒计时、日历、内嵌网页、翻译、待办清单、番茄钟、世界时钟、模拟时钟、时间进度、每日诗词、计算器、单位换算、日期计算、二维码、随机密码（共 21 个，左上角面板为 3 列紧凑卡片，点击整卡即可添加到首页）
- **设置（16 节）**：主界面、时间日期、搜索栏、壁纸主题（含从壁纸库选择）、排版布局、打开方式、简约模式、自由拖拽、Dock 卡片坞、更多配置、搜索引擎、分组管理、书签导入与备份、重置回退、个性分享、版本说明
- **账号**：注册 / 登录 / 资料 / 修改密码 / 忘记密码 / 绑定邮箱（邮件服务需在控制台配置 Resend 或 MailChannels）
- **云端快照**：全部分组与卡片、当前分组、全部设置、搜索引擎、小组件文本内容（便签/倒计时/内嵌页/搜索历史）；用户中心「概览」提供手动「推送至云端」「从云端拉取」，新设备首次登录自动拉取一次，重置回退可云端清空
- **导入与备份**：Chrome/Edge 书签 HTML（拖拽或点击，支持导入并补全/只导入）、JSON 备份（合并/覆盖）、旧版 GoTab 数据（模块化备份 JSON、persist:appData/当前站旧版缓存、旧版 groups/listData，可合并或覆盖，迁移卡片/文件夹/引擎/壁纸/布局/时钟等设置）、一键补全卡片信息、导出 JSON 备份
- **分享页**：`/s/:code`，服务端字段白名单脱敏（内网链接、私有卡片不对外），跟随分享者壁纸与分组
- **自定义页面**：`/p/:slug`
- **控制台**（12 页）：仪表盘、分享页审核、用户管理、壁纸库、默认主页数据、公告管理、基础信息、功能配置、自定义页面、底部链接、邮件服务、数据管理（全站 JSON 备份/恢复）

## 快速开始（本地生产形态）

```bash
bun install                      # 或 npm install
npm run db:init:local            # 建本地 D1 表（wrangler.toml）
npm run build                    # tsc + vite build，产出 dist
npm run dev:worker               # http://127.0.0.1:8788（Worker + 静态资产 + 本地 D1）
```

首次访问注册的第一个账号自动成为管理员。生产形态下前端改动需重新 `npm run build`，Worker 才会服务新产物。

前后端分离开发（热更新）：

```bash
npm run db:init:local
npm run dev:worker               # Worker 8788（不带静态资产）
npm run dev                      # 前端 5300，/api 代理到 8788
```

## 部署（三种方式）

| 方式 | 命令 / 入口 | 说明 |
|---|---|---|
| Workers（当前生产） | `npm run deploy` | Worker + 静态资产 + D1，含 Git 自动部署 |
| Pages（CF 自动部署） | Git 推送即构建 | 构建命令 `npm run build:pages`，输出 `dist`，D1 绑定 `DB` |
| Docker（本地） | `docker compose up -d --build` | 单容器，数据卷 `/data` |

详见 `docs/deploy-multiplatform.md`。

## 部署到 Cloudflare（Workers）

```bash
npx wrangler login
npx wrangler d1 create cloudflare-tab     # 把 database_id 填进 wrangler.toml
npm run db:init:remote
npx wrangler secret put JWT_SECRET     # ≥32 位随机串
npm run deploy
```

可选：`MAIL_API_KEY` / `MAIL_FROM`（或在控制台「邮件服务」配置）。
不依赖 KV / R2 / Queues；图片与壁纸均为第三方 URL。

## 目录

```
src/            前端（model 状态层、layout 首页、settings 设置、console 控制台、widgets 小组件、api 接口层、ui 原语）
worker/         Worker API（路由表 + lib 公共能力 + routes 业务）
src/shared/     前后端共享（CRUD 表规格）
schema.sql      D1 表结构
docs/           部署、性能预算、配色规则、结构说明
scripts/        对比度巡检脚本
```

## 文档

- `docs/deploy.md` — 部署与本地开发、绑定与变量清单、结构变更
- `docs/performance.md` — 首屏预算与实测口径
- `docs/contrast.md` — 配色规则与对比度巡检
- `docs/refactor.md` — 唯一真源、已删除清单、分享脱敏规则
- `docs/deploy-multiplatform.md` — Workers / Pages / Docker 三端部署与验收口径
- `public/design/mobile-ui.html` — 移动端 UI 设计稿（预览 `/design/mobile-ui`）
