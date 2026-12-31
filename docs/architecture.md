# 项目结构

## 前端

- `src/main.tsx`：应用入口与路由分发（`/`、`/console`、`/s/:code`、`/p/:slug`）。
- `src/model/`：数据类型、默认值、状态管理、导入转换与持久化。
- `src/layout/`：首页时钟、搜索、卡片网格、文件夹、Dock、四角入口与公告。
- `src/settings/`：设置 schema、抽屉/全屏设置页、卡片编辑弹窗与自定义面板；主界面顶部包含用户中心紧凑区块。
- `src/widgets/`：21 个小组件及小组件面板。
- `src/pages/`：首页、自定义页面、用户中心组件（嵌入设置主界面的用户中心弹窗）。
- `src/share/`：只读分享页。
- `src/console/`：管理控制台页面、菜单与数据访问。
- `src/api/`：请求封装、账号会话、云快照、站点配置与导入解析。
- `src/ui/`：原生 Modal、ContextMenu、toast 等基础组件与主题。
- `src/styles/`：全局样式、桌面布局与 ≤768px 移动端适配。

### 主要数据与规则位置

| 内容 | 位置 |
|---|---|
| 卡片默认值、固定尺寸常量与选项 | `src/model/constants.ts` |
| 全部卡片写操作 | `src/model/store.ts` 的 `updateCards` / `patchCards` |
| 设置字段、标签与分组 | `src/settings/schema.ts` |
| 设置自定义面板注册 | `src/settings/customs/index.ts` |
| 卡片与分享页的标题、图标取值 | `src/layout/cards/cardLink.ts` |
| 本地存储封装 | `src/lib/storage.ts` |
| 云端快照 | `src/api/cloud.ts`（`pushCloud` / `pullCloud` / `clearCloud`） |
| 书签 HTML、旧版备份与 JSON 导入 | `src/api/import/{bookmarks,legacy,backup,json}.ts`、`src/model/transfer.ts` |
| 站点信息抓取与图标校验 | `src/api/siteInfo.ts`、`worker/lib/site.ts` |
| 搜索联想词代理 | `worker/lib/suggest.ts`、`worker/routes/suggest.ts` |
| 并发任务池 | `src/lib/runPool.ts` |
| 日期与农历格式化 | `src/lib/lunar.ts` |
| 颜色工具 | `src/lib/color.ts` |
| 标签页标题与图标 | `src/shared/branding.ts`、`src/lib/branding.ts` |

### 移动端

移动端断点为 `≤768px`，实现在 `src/styles/app.css`、`src/layout/cards/cards.css`、`src/widgets/WidgetPanel.css`、`src/share/SharePage.tsx` 以及相关组件的响应式逻辑中。设计说明见 `public/design/mobile-ui.html`。

主要变化：

- 首页四角入口在移动端改为顶部两个玻璃按钮，批量编辑入口移入分组标签行。
- 卡片网格：图文/竖排为 2 列，导航方标为 4 列；添加按钮保持 64×64。
- 功能面板、卡片编辑、批量编辑与原生弹窗使用底部面板；右键菜单在移动端显示为底部操作列表。
- 设置页在移动端为全屏页面，提供 2 列分区入口与二级详情返回。
- 触控目标不小于 44px；移动端输入框使用 16px 字号；各页面适配 `safe-area-inset-*`。

## 后端

| 内容 | 位置 |
|---|---|
| API 路由注册 | `worker/app.ts` |
| 认证与权限 | `worker/lib/auth.ts`（`withUser`、`withAdmin`） |
| 用户名、密码、邮箱与验证码校验 | `worker/lib/validate.ts`、`src/shared/rules.ts` |
| 用户创建与资料更新 | `worker/lib/users.ts` |
| 邮件发送 | `worker/lib/mail.ts`（控制台配置优先，回退环境变量） |
| 请求/响应工具 | `worker/lib/http.ts` |
| 前后端共用表规格 | `src/shared/tables.ts` |
| 分享页字段脱敏 | `worker/lib/share.ts` 的 `publicSnapshot()` |

### 分享页脱敏

`getShareData` 在出口通过 `publicSnapshot()` 做字段投影：

- 卡片只保留 `CARD_FIELDS` 白名单字段，`network === 'private'` 的卡片不进入分享页。
- `internalLink` 不在白名单中；子卡片递归处理，深度上限 3。
- 设置按分区与字段白名单投影，`share` 分区不对外，`open.network` 固定为 `public`。

### 云端快照

快照结构版本为 3，保存 `groups`、`activeGroup`、`settings`、`engines`，以及便签、倒计时、内嵌页 URL、搜索历史与待办清单。图标、壁纸与图片均使用第三方 URL，不上传文件。

### 站点信息抓取

`POST /api/tools/getWebsiteInfo` 与 `GET /api/tools/getWebsiteInfo` 使用桌面与移动 UA 并行请求页面，提取标题、描述与图标候选；候选图标经可用性校验后返回，失败时使用备用图标源。前端图片加载失败时回退到本地字母图标。

## 脚本

| 脚本 | 用途 |
|---|---|
| `scripts/build-extension.mjs` | 打包 `extension/` 为扩展 ZIP 与元数据 JSON |
| `scripts/pages-prepare.mjs` | 生成 Pages 专用的 `_routes.json` 与 `_redirects` |
| `scripts/verify-runtimes.mjs` | API 与页面运行检查 |
| `scripts/verify-artifacts.mjs` | 构建产物检查 |
| `scripts/contrast-audit.mjs` | 界面配色对比度巡检 |
