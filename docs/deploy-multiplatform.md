# 多平台部署方案（Workers / Pages / Docker）

一份核心 + 三个运行时适配，业务代码与数据流不变。

## 1. 架构

```
worker/app.ts            纯 /api 路由（唯一实现）
worker/lib/*             D1 / 校验 / 邮件 / 站点信息
src/shared/*             表规格、路径常量（前后端共用）
worker/index.ts          Workers：/api → app，其余 → ASSETS
functions/api/[[path]].ts Pages Functions：/api → app，静态由 Pages 直出
docker/entrypoint.sh     Docker：workerd 本地 + 本地 D1（/data 卷）
```

## 2. 路径约定（三端一致）

| 路径 | 用途 | 说明 |
|---|---|---|
| `/api/*` | 接口 | 只有这一前缀走 Functions / Worker API |
| `/console` | 控制台 | SPA 路由 |
| `/user` | 用户中心 | SPA 路由（独立页面） |
| `/s/<code>` | 分享页 | SPA 路由 |
| `/p/<slug>` | 自定义页面 | SPA 路由 |
| `/assets/*` | 构建产物 | 静态直出 |

前端统一引用 `src/shared/paths.ts`；Pages 用 `public/_routes.json`（Functions 只接管 `/api/*`）与 `public/_redirects`（`/* /index.html 200`）保持同样的回落行为。

## 3. 三端需要的绑定与变量

| 平台 | D1 | 静态 | 密钥 | 部署方式 |
|---|---|---|---|---|
| Workers | `wrangler.toml` `[[d1_databases]]` → `DB` | `[assets] directory=./dist` | `wrangler secret put JWT_SECRET` | `npm run deploy`（或 Git 自动部署） |
| Pages | 项目 Settings → Functions → D1 绑定 `DB` → `cloudflare-tab` | Pages 直接发布 `dist` | `wrangler pages secret put JWT_SECRET --project-name cloudflare-tab`（或面板 Variables） | **CF Git 自动部署**（构建命令 `npm run build:pages`，输出目录 `dist`） |
| Docker | 本地 SQLite，卷 `/data` | 镜像内 `dist` | 环境变量 `JWT_SECRET`（必须固定） | `docker compose up -d --build` |

## 4. Pages（CF 自动部署）接入步骤

1. Cloudflare → Workers & Pages → Create → Pages → 连接 Git 仓库 `jeio258/CloudFlare-tab`，分支 `master`
2. Framework preset：`None`
3. Build command：`npm run build:pages`（构建后会生成 Pages 专用的 `_routes.json`/`_redirects`）；Build output directory：`dist`；Root：`/`
4. Settings → Functions → D1 database bindings：`DB` → `cloudflare-tab`
5. Settings → Environment variables：`JWT_SECRET`（Production 环境，加密）
6. 首次部署后访问 `https://<project>.pages.dev`，注册的第一个账号即管理员

说明：
- 仓库内已包含 `functions/api/[[path]].ts`，Pages 构建会自动打包 Functions；`dist/_routes.json`、`dist/_redirects` 由 `npm run build:pages` 生成（**不要放进 public/**，Workers 部署会因 `_redirects` 报无限循环）。
- Pages 没有 `ASSETS` 绑定，适配层只处理 `/api`，其余交给 Pages 静态服务。
- 同一个仓库的 `wrangler.toml` 仍用于 Workers 部署；Pages 构建不会使用它。

## 5. Docker

```bash
# 构建并启动
docker compose up -d --build
# 访问 http://localhost:8080

# 或手动
docker build -t cloudflare-tab:local .
docker run -d --name tab -p 8080:8080 \
  -e JWT_SECRET=<固定随机串> \
  -v tab-data:/data \
  cloudflare-tab:local
```

- 首次启动自动执行 `schema.sql`（幂等），D1 数据落在 `/data`。
- `JWT_SECRET` 不固定时容器每次重启会随机生成，登录态失效（entrypoint 会警告）。
- 健康检查：`GET /api/getNotice`。

数据卷备份 / 恢复：

```bash
# 备份（把卷打包到当前目录）
docker run --rm -v tab-data:/data -v "$PWD":/backup alpine \
  tar czf /backup/tab-data-$(date +%F).tar.gz -C /data .

# 恢复
docker run --rm -v tab-data:/data -v "$PWD":/backup alpine \
  sh -c 'rm -rf /data/* && tar xzf /backup/tab-data-YYYY-MM-DD.tar.gz -C /data'
```

## 6. 验证矩阵（实测）

| 项 | 结果 |
|---|---|
| Workers 生产（vab.994613.xyz） | 页面 200、接口 200、注册/登录 200 |
| Pages 本地（`npm run pages:dev`） | `/`、`/console`、`/p/about`、`/assets/*` 200；`getSiteConfig`/`getNotice`/注册/登录 200 |
| Docker 镜像构建 | 成功（bun 构建 + node 运行 + wrangler 预装 + CA 证书） |
| Docker 运行 | `/`、`/console`、`/p/about`、接口 200；注册/登录 200 |
| Docker 重启持久化 | 重启后接口 200、账号可登录（`/data` 卷生效） |

## 7. 已知限制与对策

1. **Pages 本地 D1 存储键**：`pages dev` 要用 `--d1 DB=<database_id>`（不是库名），否则 `no such table`；`pages:dev` 脚本已按 id 绑定。
2. **Pages Functions 体积**：API 代码估算 <100KB，远低于 1MB 限制。
3. **Docker 基础镜像代理**：本机 Docker 守护进程配置了失效代理时拉不到镜像；属于环境问题，与本仓库无关。
4. **Docker 镜像体积**：约 350MB（node:22-slim + wrangler）。
5. **secrets 不入库**：`JWT_SECRET` 只在 Worker secret / Pages 环境变量 / Docker 环境变量中设置，仓库里没有真值。

## 8. 回滚

多平台适配是**新增文件 + 抽取核心**，不改数据库结构与接口签名：

```bash
# 仅保留 Workers：删除多平台文件，恢复单入口
rm -rf functions docker Dockerfile docker-compose.yml .dockerignore public/_routes.json public/_redirects worker/app.ts
git checkout -- worker/index.ts
```

Workers 部署路径不受影响（`worker/index.ts` 仅委托 `apiFetch`，行为等价）。

## 9. 三端一致性验收（6 轮 × 3 服务 = 18 轮，实测）

脚本：`node scripts/verify-runtimes.mjs <baseUrl>`（第 1–5 轮 API，第 6 轮边界；每轮独立检查项）

| 轮次 | 覆盖内容 | Workers | Pages | Docker |
|---|---|---|---|---|
| 1 | 首页/SPA 回落（`/console`、`/p/*`、`/s/*`）、入口 JS、未知接口 404 | 6/6 | 6/6 | 6/6 |
| 2 | 公开接口：getSiteConfig / getNotice / getDefaultData / getWallpapers / getShareData / getPage / getWebsiteInfo | 8/8 | 8/8 | 8/8 |
| 3 | 账号：注册（首个管理员）、登录、me、重复名、非法 token、登出、参数校验 | 7/7 | 7/7 | 7/7 |
| 4 | 云快照：push/pull 结构、分享开启/关闭、分享页字段脱敏 | 7/7 | 7/7 | 7/7 |
| 5 | 控制台：stats、用户、公告增发、站点配置读写、壁纸源 CRUD、备份导出、邮件参数校验 | 13/13 | 13/13 | 13/13 |
| 6 | 边界与错误：超大快照、错误密码、未登录（401/403）、错误方法、注册开关 | 8/8 | 8/8 | 8/8 |
| UI | 首页卡片/时钟/引擎菜单/右键菜单、设置 16 节逐节展开、壁纸面板、控制台 12 页、分享页、自定义页 SPA | 10/10 | 10/10 | 10/10 |

合计：API 49 项 × 3 = 147 项、UI 10 项 × 3 = 30 项，**全部通过，0 失败**。

一致性对比（10 个代表端点 + 种子数据）：

| 比较项 | 结果 |
|---|---|
| HTTP 状态 / 业务 code / msg | 三端一致 |
| 响应 JSON 结构（递归键结构） | 三端一致 |
| 种子数据（公告标题、壁纸标题、站点标题） | 三端完全一致 |
| 不一致项 | **0** |

## 10. 本轮验证中发现并修掉的问题

1. Docker 运行期用 `npx wrangler@4` 现装会卡住 → 改为**镜像内预装 wrangler**。
2. `node:22-slim` 缺 CA 证书，workerd 报 `No CA certificates were loaded` → Dockerfile 安装 `ca-certificates`。
3. `wrangler dev` 不支持 `--binding` → 本地 Workers 用 `--var JWT_SECRET:...`（Pages dev 才用 `--binding`）。
4. `pages dev` 的本地 D1 必须用 `database_id` 绑定（用库名会 `no such table`）。
5. 本机 8080 被无关进程占用 → Docker 验收改用 8082（环境问题，与项目无关）。

## 11. 部署产物校验（补运行时测试的盲区）

**教训**：运行时验收（`wrangler dev` / `pages dev` / Docker）**不会校验部署管线**。`_redirects` 里的 `/* /index.html 200` 在 Workers 上传资产时才被判定为“无限循环”（code 100324），本地全绿、生产部署却失败。

因此新增产物级检查，可独立运行：

```bash
node scripts/verify-artifacts.mjs
```

覆盖：
1. Workers 构建产物**不得包含** `_redirects` / `_routes.json`（否则 `wrangler deploy` 报错）；
2. `wrangler deploy --dry-run` 能通过（提前暴露资产/配置问题）；
3. Pages 构建产物**必须包含** `_routes.json`（`include: /api/*`）与 `_redirects`（`/* /index.html 200`）。

当前结果：7 项全部通过。

生产对齐抽查（`https://vab.994613.xyz` vs 本地 Workers，11 个端点）：

| 端点 | 生产 | 本地 | code/结构 |
|---|---|---|---|
| `/`、`/console`、`/p/x`、`/s/x` | 200 | 200 | 一致 |
| `getSiteConfig` / `getNotice` / `getDefaultData` / `getWallpapers` | 200/200 | 200/200 | 一致 |
| `auth/me`（未登录） | 401 | 401 | 一致 |
| `console/stats`（未登录） | 403 | 403 | 一致 |
| 未知接口 | 404 | 404 | 一致 |
