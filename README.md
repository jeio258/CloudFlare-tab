# 临渊羡鱼 tab（GoTab 复刻）

新标签页 / 起始页应用：时钟日历、搜索、卡片分组、小组件、壁纸、账号与云端快照、控制台。
技术栈：React 19 + Vite + zustand + antd（仅懒加载块使用）+ Cloudflare Workers + D1 + 静态资产。

## 功能

- **首页**：时钟/日期（含农历）、搜索引擎切换与搜索历史、卡片网格（链接/文件夹/小组件、跨列跨行、自由拖拽）、分组标签、Dock、四角入口、公告、页脚链接与自定义页面入口
- **小组件**：天气、热榜、一言、汇率、股票、便签、倒计时、日历、内嵌页、翻译（手动触发，不缓存）
- **设置**（17 节）：主界面、时间日期、搜索栏、壁纸主题（含从壁纸库选择）、排版布局、打开方式、简约模式、自由拖拽、Dock、更多配置、批量调整、搜索引擎、分组管理、迁移备份、重置回退、个性分享、版本说明
- **账号**：注册 / 登录 / 资料 / 改密 / 忘记密码 / 绑定邮箱（HTTP 邮件 API，可选）
- **云端快照**：卡片、分组、全部设置、搜索引擎、小组件文本与链接数据；支持推送/拉取，新设备首次登录自动拉取
- **分享页**：`/s/:code`，服务端字段白名单脱敏（内网链接、私有卡片、分享码不对外）
- **自定义页面**：`/p/:slug`
- **控制台**（12 页）：仪表盘、分享审核、用户管理、壁纸库、默认主页数据、公告、基础信息、功能配置、自定义页面、底部链接、邮件服务、数据管理（JSON 备份/恢复）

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
