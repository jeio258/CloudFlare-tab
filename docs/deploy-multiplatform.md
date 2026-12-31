# 多平台部署（Workers / Pages / Docker）

同一套 API 与前端构建产物，可运行在 Cloudflare Workers、Cloudflare Pages Functions 或 Docker 单容器中。

## 架构

```
worker/app.ts             /api 路由统一入口
worker/lib/*              D1、校验、邮件、站点信息等公共模块
worker/index.ts           Workers 入口：API + 静态资产
functions/api/[[path]].ts Pages Functions 入口
docker/entrypoint.sh      Docker 入口：workerd + 本地 D1（/data 卷）
src/shared/*              前后端共用的表规格与路径常量
```

## 路由约定

| 路径 | 用途 |
|---|---|
| `/api/*` | API 接口 |
| `/console` | 管理控制台 |
| `/user` | 用户中心 |
| `/s/<code>` | 分享页 |
| `/p/<slug>` | 自定义页面 |
| `/assets/*` | 构建产物 |

Pages 构建时由 `npm run build:pages` 生成 `dist/_routes.json`（仅 `/api/*` 走 Functions）与 `dist/_redirects`（SPA 回落），两个文件不要放入 `public/`。

## 平台配置

| 平台 | 数据库 | 静态资源 | 密钥 | 部署命令 / 方式 |
|---|---|---|---|---|
| Workers | `wrangler.toml` 中 `[[d1_databases]]` 绑定 `DB` | `[assets]` 指向 `./dist` | `wrangler secret put JWT_SECRET` | `npm run deploy` |
| Pages | 项目 Settings → Functions → D1 绑定 `DB` | Pages 托管 `dist` | `wrangler pages secret put JWT_SECRET --project-name <project>` | Git 自动部署：`npm run build:pages`，输出目录 `dist` |
| Docker | 本地 SQLite，持久化到 `/data` | 镜像内置 `dist` | 环境变量 `JWT_SECRET`（需固定） | `docker compose up -d --build` |

## Cloudflare Pages

1. 在 Cloudflare 控制台创建 Pages 项目并连接 Git 仓库（当前仓库 `jeio258/CloudFlare-tab`，生产分支 `master`）。
2. 构建设置：Framework preset 选 `None`，构建命令 `npm run build:pages`，输出目录 `dist`，根目录 `/`。
3. 在 Settings → Functions → D1 database bindings 中绑定变量 `DB` 到对应 D1 数据库。
4. 在 Settings → Environment variables 中添加 `JWT_SECRET`。
5. 首次部署后访问站点，注册的第一个账号成为管理员。

## Docker

```bash
docker compose up -d --build
# 访问 http://localhost:8080
```

也可以手动构建运行：

```bash
docker build -t starttab:local .
docker run -d --name starttab -p 8080:8080 \
  -e JWT_SECRET=<至少32位随机串> \
  -v tab-data:/data \
  starttab:local
```

- 容器启动时自动执行 `schema.sql`（幂等），数据保存在 `/data`。
- `JWT_SECRET` 需要固定，否则容器重启后登录态失效。
- 健康检查：`GET /api/getNotice`。

## 验证脚本

```bash
node scripts/verify-runtimes.mjs http://127.0.0.1:8788   # API 与页面检查
node scripts/verify-artifacts.mjs                        # 构建产物检查
node scripts/contrast-audit.mjs http://127.0.0.1:8788    # 对比度巡检
```

## 注意事项

- `pages dev` 绑定本地 D1 时使用 `database_id`，不是数据库名称。
- `wrangler.toml` 仅用于 Workers 与本地开发；Pages 通过面板配置构建与绑定。
- `JWT_SECRET`、`MAIL_API_KEY` 等密钥只通过平台环境变量或控制台配置，不写入仓库。
