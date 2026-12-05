# 部署到 Cloudflare（Workers + 静态资产 + D1）

## 一次性准备
1. 安装并登录：
   ```bash
   npx wrangler login
   ```
2. 创建 D1 数据库并把返回的 id 填进 `wrangler.toml` 的 `database_id`：
   ```bash
   npx wrangler d1 create cloudflare-tab
   ```
3. 建表（远程）：
   ```bash
   npm run db:init:remote
   ```
4. 设置密钥（不要写进仓库）：
   ```bash
   npx wrangler secret put JWT_SECRET        # ≥32 位随机串
   npx wrangler secret put MAIL_API_KEY      # 可选，Resend
   npx wrangler secret put MAIL_FROM         # 可选，发件人
   ```

## 部署
```bash
npm run deploy      # tsc 校验 + vite build + wrangler deploy
```

## 本地开发

两种方式，任选：

```bash
# A. 生产形态（Worker + 静态资产 + 本地 D1，单端口，推荐验收用）
npm run db:init:local     # 本地 D1 建表（wrangler.toml）
npm run dev:local         # http://127.0.0.1:8788，局域网可访问
npm run build             # 改了前端后重新构建，Worker 才会服务新产物

# B. 前后端分离（热更新快，用于日常写代码）
npm run db:init:local
npm run dev:api           # Worker（8787，wrangler.dev.toml，不带静态资产）
npm run dev               # 前端（5300，/api 代理到 8787）
```

## 运行期需要的东西（完整清单）

| 类别 | 名称 | 是否必须 | 说明 |
|---|---|---|---|
| 绑定 | `DB`（D1） | 必须 | `[[d1_databases]] binding="DB"`，`database_id` 填真实值 |
| 绑定 | `ASSETS`（静态资产） | 必须 | `[assets] directory="./dist"`、`binding="ASSETS"`、SPA 回落 |
| 变量/密钥 | `JWT_SECRET` | 必须 | ≥32 位随机串，用 `wrangler secret put`；不要把真值写进仓库 |
| 变量/密钥 | `MAIL_API_KEY` | 可选 | Resend 或控制台「邮件服务」里配置 |
| 变量/密钥 | `MAIL_FROM` | 可选 | 发件人；控制台配置优先于环境变量 |
| 运行时 | `compatibility_flags=["nodejs_compat"]` | 必须 | PBKDF2/JWT 加密依赖 |
| 运行时 | `compatibility_date` | 必须 | 当前 `2025-08-16` |
| 构建 | Node ≥18 或 bun + `vite` | 必须 | `npm run build` 出 `dist/` |
| 可选 | 自定义域名 / Workers 路由 | 可选 | 绑定后即可用自有域名访问 |

不依赖：KV、R2、Queues、Durable Objects、Cron、Analytics。

## 结构说明
- `wrangler.toml`：生产用，含 `[assets] directory=./dist`（SPA 回落到 index.html）与 D1 绑定
- `wrangler.dev.toml`：本地用，只有 D1（前端由 vite 提供）
- `worker/index.ts`：非 `/api` 请求交给 `ASSETS`，`/api` 走路由表
- 首次注册的账号自动成为管理员

## 校验
```bash
curl -s https://<你的域名>/api/getNotice        # {"code":200,...}
curl -s -o /dev/null -w "%{http_code}" https://<你的域名>/   # 200
```

## 结构变更（最近一次）

历史迁移（已完成，可忽略）：以下内容已从项目移除（用户称号、应用推荐、网站收录、收录分类、附件管理）。
已有环境执行：

```sql
DROP TABLE IF EXISTS appellations;
DROP TABLE IF EXISTS recommends;
DROP TABLE IF EXISTS website_categories;
DROP TABLE IF EXISTS websites;
DROP TABLE IF EXISTS uploads;
```

壁纸库（`wallpaper_sources`）保留，并在设置 → 壁纸主题里提供「从壁纸库选择」（公开接口 `GET /api/getWallpapers`，只返回启用的，图片为第三方 URL）。

## 密码哈希迭代次数（重要）

默认 `PBKDF2_ITERATIONS = 20000`（约 3.4ms CPU），因为 **Workers 免费版 CPU 上限 10ms**；150000 次约 32ms 会直接超限返回 500。

付费版可在 `wrangler.toml` 的 `[vars]` 里设：

```toml
[vars]
PBKDF2_ITERATIONS = "100000"
```

哈希存储格式为 `pbkdf2$<iterations>$<salt>:<hash>`，旧格式（纯 `salt:hash`，150k）仍可校验。
