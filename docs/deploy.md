# 部署（Cloudflare Workers + D1）

以下命令以 `cloudflare-tab` 作为资源名示例，实际部署时可替换为自定义名称，并同步修改 `wrangler.toml`。

## 前置准备

1. 安装依赖并登录 Wrangler：

   ```bash
   npm install
   npx wrangler login
   ```

2. 创建 D1 数据库，将返回的 `database_id` 写入 `wrangler.toml`：

   ```bash
   npx wrangler d1 create cloudflare-tab
   ```

3. 初始化远程数据表：

   ```bash
   npm run db:init:remote
   ```

4. 配置密钥（不要提交到仓库）：

   ```bash
   npx wrangler secret put JWT_SECRET     # 必需，至少 32 位随机字符
   npx wrangler secret put MAIL_API_KEY   # 可选，Resend 或控制台配置
   npx wrangler secret put MAIL_FROM      # 可选，发件人地址
   ```

## 部署

```bash
npm run deploy      # TypeScript 检查 + Vite 构建 + wrangler deploy
```

首次访问时注册的第一个账号自动成为管理员。

## 本地开发

```bash
# 生产形态：Worker + 静态资产 + 本地 D1，单端口
npm run db:init:local
npm run build
npm run dev:worker        # http://127.0.0.1:8788

# 前后端分离：前端热更新
npm run db:init:local
npm run dev:worker        # Worker：http://127.0.0.1:8788
npm run dev               # Vite：http://127.0.0.1:5300，/api 代理到 8788
```

## 运行要求

| 类别 | 名称 | 必需 | 说明 |
|---|---|---|---|
| 绑定 | `DB`（D1） | 是 | `wrangler.toml` 中 `[[d1_databases]]` 的 `binding` 与 `database_id` |
| 绑定 | `ASSETS` | 是 | `[assets] directory="./dist"`，SPA 回落到 `index.html` |
| 密钥 | `JWT_SECRET` | 是 | 至少 32 位随机字符，通过 `wrangler secret put` 设置 |
| 密钥 | `MAIL_API_KEY` | 否 | Resend API Key，或在控制台「邮件服务」配置 |
| 密钥 | `MAIL_FROM` | 否 | 发件人地址 |
| 运行时 | `compatibility_date` | 是 | 见 `wrangler.toml`（当前 `2025-08-16`） |
| 运行时 | `nodejs_compat` | 是 | 密码哈希与 JWT 依赖 |
| 构建 | Node ≥ 18 或 bun | 是 | `npm run build` 生成 `dist/` |

项目不依赖 KV、R2、Queues、Durable Objects 或 Cron。

## 结构说明

- `wrangler.toml`：Workers 部署配置，包含静态资产目录与 D1 绑定。
- `worker/index.ts`：非 `/api` 请求交给 `ASSETS`，`/api` 由路由表处理。
- `worker/app.ts`：API 路由统一入口，Workers、Pages Functions 与 Docker 共用。

## 密码哈希

默认 `PBKDF2_ITERATIONS = 20000`，用于适配 Workers 免费版 CPU 限制。付费方案可在 `wrangler.toml` 的 `[vars]` 中调整：

```toml
[vars]
PBKDF2_ITERATIONS = "100000"
```

存储格式为 `pbkdf2$<iterations>$<salt>:<hash>`，旧格式 `salt:hash` 仍可校验。

## 校验

```bash
curl -s https://<your-domain>/api/getNotice
curl -s -o /dev/null -w "%{http_code}\n" https://<your-domain>/
```
