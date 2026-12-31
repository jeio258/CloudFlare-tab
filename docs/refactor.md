# 结构与唯一真源（重构后）

改动任何一处前，先确认它是否属于下表；如果是，改唯一来源，不要在其他地方再写一份。

## 前端

| 事实 | 唯一来源 | 谁在用 |
|---|---|---|
| 卡片默认值 / 固定尺寸常量 / 展示与打开方式选项 | `src/model/constants.ts` | defaults、CardModal、CardGrid 菜单、小组件面板、设置 schema |
| 卡片 ID 生成 | `src/model/constants.ts` 的 `newId` | store、导入合并（transfer）、引擎、分享码 |
| 全部卡片写操作 | `src/model/store.ts` 的 `updateCards` + `patchCards` | 单卡编辑、右键菜单、拖拽、批量、迁移 |
| 设置字段与文案 | `src/settings/schema.ts`（helper 的 field 参数受 `keyof Settings[sec]` 约束） | 设置抽屉 |
| 设置抽屉自定义面板 | `src/settings/customs/index.ts` 的 `CUSTOMS`（`Record<CustomKind, …>`） | Drawer（Version 面板在 `customs/Version.tsx`） |
| 消息提示 | `src/ui/toast.ts` 的 `toast` | 全站（antd message 已移除） |
| 弹窗 / 右键菜单 | `src/ui/Modal.tsx`、`src/ui/ContextMenu.tsx` | 首页路径（antd 只在懒加载块中使用） |
| 本地存储 | `src/lib/storage.ts`（统一 `gotab2:` 前缀与 try/catch） | 汇率缓存、便签、倒计时、内嵌页、搜索历史 |
| 云端快照 | `src/api/cloud.ts`（pushCloud / pullCloud / clearCloud） | 用户中心（手动推送/拉取）、重置回退（云端重置） |
| 导入解析（纯函数） | `src/api/import/legacy.ts`、`bookmarks.ts`、`backup.ts`、`json.ts` | 迁移备份面板（旧版 GoTab / 书签 HTML / JSON 备份） |
| 导入转换与合并（纯函数） | `src/model/transfer.ts`（`importCardToCardItem` / `mergeImportGroups` / `mergeBackupGroups` / `buildOverwriteGroups` / `mergeEngines`） | 迁移备份面板 |
| 站点信息抓取 API 封装 | `src/api/siteInfo.ts`（`requestWebsiteInfo` / `fetchWebsiteInfo`） | CardModal「获取信息」、迁移备份「一键补全」 |
| 搜索联想词代理 | `worker/lib/suggest.ts`（引擎适配/Baidu 回退/缓存/限流）+ `worker/routes/suggest.ts` | SearchBar、`worker/app.ts` |
| 小组件面板设计稿 | `public/design/widgets-panel.html` | `src/widgets/WidgetPanel.css` / `WidgetPanel.tsx` 实现参照 |
| 并发任务池 | `src/lib/runPool.ts` | 迁移备份批量补全 |
| 颜色工具（hex→rgb / alpha） | `src/lib/color.ts` | Home 卡片透明度、壁纸亮度估算 |
| 农历与日期格式化 | `src/lib/lunar.ts` | ClockBlock、Calendar 小组件 |
| 控制台页面声明（含表格列 key/label） | `src/console/menus.ts` 的 `CONSOLE_PAGES` | 菜单、分发、表格列 |
| 控制台页面能力推导 | `src/console/meta.ts`（从 menus + tables 推导，不再单独声明集合） | RowActions、views |
| 卡片/分享页的标题与图标取值 | `src/layout/cards/cardLink.ts` 的 `titleOf`、`iconOf`（只要求最小结构） | CardGrid、FolderPanel、SharePage |
| 图标兜底源 URL | `src/shared/icons.ts` | `worker/lib/site.ts`、`layout/cards/letterIcon.ts` |
| 控制台接口路径 | `src/console/api.ts` | useConsoleData、ConsolePage、RowActions、views |
| 账号校验规则与文案（用户名/密码/邮箱/验证码） | `src/shared/rules.ts` | `worker/lib/validate.ts`、`pages/UserCenter.tsx` 表单 |
| 用户中心独立页面 | `src/pages/UserCenter.tsx`（路由 `/user`）；设置 → 主界面顶部 `customs/AccountEntry.tsx` 入口；右上角头像打开设置 | `main.tsx`、`Corners.tsx`、`schema.ts` |

## 后端

| 事实 | 唯一来源 |
|---|---|
| CRUD 表规格（列/列名/排序/状态/主键） | `src/shared/tables.ts`（前端与 Worker 共用，列名不再有反查表） |
| 用户名/密码/邮箱/验证码校验 | `worker/lib/validate.ts` |
| 需登录 / 需管理员 | `worker/lib/auth.ts` 的 `withUser`、`withAdmin` |
| 邮箱占用检查 | `worker/lib/users.ts` 的 `emailTaken` |
| 建号 | `worker/lib/users.ts` 的 `createUser`（注册与后台建号共用） |
| 用户资料更新 | `worker/lib/users.ts` 的 `updateUserFields` |
| 邮件发送（Resend / MailChannels，读控制台配置并回退环境变量） | `worker/lib/mail.ts` |
| JSON 解析兜底、列表信封 | `worker/lib/http.ts` 的 `parseJson`、`listOf` |

## 已删除（不要再加回来）

- 无调用者的接口：`/api/user/profile`、`/api/user/isAdmin`、`/api/getDefaultDataTime`、`/api/account/verify-email-code`（保留 `/api/tools/getWebsiteInfo` 的 GET/POST 两种调用，保留 `getDefaultData`，首页首次访问会用它套用默认主页）。
- 12 个无渲染/无消费者的设置项：9 个入口开关（showResource / showSimpleToggle / showCornerAvatar / showSideAvatar / showNetwork / showSort / showBatch / showDonate / showSettingsCenter）、`layout.gridCols`、`more.batchEdit`、`more.tooltipDelay`。
- 死文件：`src/ui/QrOverlay.tsx`（二维码已并入 ui/Modal 用法）、`src/layout/cards/CardColorField.tsx`。
- 死配置：控制台「基础信息」的「后台服务地址」（无任何读取点）、`src/console/meta.ts` 中属于已删除模块的列映射（申请称号、资源类型、文件类型、文件大小、文件地址、上传时间、预览）。
- 死字段：`Ctx.method`（仅构造不使用）；持久化里的 `history`（rehydrate 本来就会重置为空数组，写进去只是放大每次写入的序列化量）。
- 被卡片风格预设接管的旧设置项：`layout.cardBlur`（由卡片透明度毛玻璃替代）、`layout.hoverEffect`（由 style1/2/3 悬停行为替代）、`layout.iconTrace`（图标印迹）；`layout.nameShadow` 在「主界面/排版布局」重复出现，只保留主界面一处。
- 重复入口：设置→书签导入与备份 里的「推送云端/拉取云端」只保留在用户中心「概览」；「重置为默认」只保留在「重置回退」。
- 卡片风格统一由 `layout.cardStyle`（style1/2/3，单一全局选项）定形：删除每卡 `showType`（含纯图标/纯文字旧形态）、`batch` 批量调整面板与 BatchApply、`more.defaultShow/defaultSize`、`more.useDefault/folderBg/addBg/bgFollow/placeholder`、`more.avoidDuplicate`、`more.fetchInfoSource` 的 network 档、`layout.cardBorder/linkFullBg/customIconFont/cardBg/cardFg/folderIconSize/detachAlign/pageEffect/pageDir`；卡片尺寸固定（图文/竖排跨 2 列=180px，方标按 iori 紧凑瓦片跨 1 列=84px，网格列 84px + 间距 12px；添加按钮卡片沿用原版 CF 的 64×64 单列方形），只保留 `layout.cardStyle` 三风格（style1 横排图文 / style2 竖排居中 / style3 透明原生图标（10px 圆角）+名称），不再提供 `cardHeight/iconSize/iconPadding/mobileCardStyle` 与每卡 `w/h` 调整；上传书签走「书签导入与备份」拖拽区（导入并补全 / 只导入）、`search.alpha/openInNewTab`（`search.suggest` 后在「搜索联想」需求中重新加入）、`open.resultTarget`、`simple.dragArea/borderColor/fontColor`、`dock.hideBottom`、`drag.showName`，以及每卡自定义 `backgroundColor/fontColor`（背景色/字体色，卡片统一跟随风格）；`batch.showDesc` 与 `cardShowDesc` 合并为后者。
- 默认不预置任何分组（空就是空，手动新建分组才出现分组与标签栏）；默认搜索引擎对齐 iori（Google / Baidu / Bing / Github，图标在 `public/engines/`）。HTML 响应通过 `public/_headers` 设为 no-store，刷新即取新构建。
- 旧版 GoTab 导入（`src/api/import/` + `src/model/transfer.ts`）兼容模块化备份（`appData.listData/freeDragListData`、`wallpaperTheme`、`searchEngineData`、`card`、`clockAndDate`、`openType` 等）、`persist:appData`/当前站旧版缓存及旧版 `groups/listData`，支持合并或覆盖导入；书签 HTML 用 DOMParser 解析。
- 云端手动推送/拉取入口位于「用户中心 → 概览」（`推送至云端` / `从云端拉取`），迁移面板不再重复提供。
- 设计稿蓝图：`public/design/ui-redesign.html`，预览地址 `/design/ui-redesign`。
- 控制台不可达分支：recommendManage / websiteManage / shareManage；`meta.ts` 里与 menus 重复的 6 个集合。
- `console/meta.ts` 的中文列名 → 字段反查表：列名与字段 key 现在直接声明在 `menus.ts` 的 `columns` 与 `shared/tables.ts` 的 `labels`。
- `menus.ts` 的 `PAGES` 别名（与 `CONSOLE_PAGES` 同一数组）；`worker/lib/http.ts` 对外的裸 `json` 导出（只保留 `ok`/`fail` 两个出口）。

## 判定口径

- 新增一个设置项时：先在 `types.ts` 定义字段，再在 `schema.ts` 里用 helper 声明（写错字段名会编译失败），最后必须有真实读取点，否则算死项。
- 新增一个控制台页面时：只改 `menus.ts`；能力（审核/管理/排序/状态）由 group 与 `src/shared/tables.ts` 推导，不再新增集合。
- 新增一个接口时：路径写进 `src/console/api.ts` 或 `src/api/*`，不要在组件里硬编码字符串。

## 分享页脱敏（安全边界）

- 唯一实现：`worker/lib/share.ts` 的 `publicSnapshot()`，在 `getShareData` 出口处强制投影。
- 规则：默认拒绝。卡片只保留 `CARD_FIELDS` 白名单；`network === 'private'` 的卡片整张丢弃；`internalLink` 不在白名单内，天然不泄露；子卡片递归同样处理（深度上限 3）。
- 设置按「分区 → 字段」双层白名单投影（字段表来自 `DEFAULT_SETTINGS`），`share` 分区不对外，`open.network` 强制 `public`。
- 新增卡片字段或设置项时：**默认不会进入分享页**；若要公开，必须显式加入 `CARD_FIELDS` 或对应分区的默认字段表。

## 翻译挂件

- 明确不做自动缓存：`Translate` 是用户手动触发的一次性请求，不写本地缓存、不在挂载时预取（与 Fx/天气/热榜/股票/一言的 `useRemote` 自动取数语义不同）。

## 云端快照范围（v3）

只存**文本与链接**数据，图标/图片一律第三方 URL，不做本地文件或对象存储（无需 R2）。

| 字段 | 内容 |
|---|---|
| `groups` | 分组 + 卡片全部字段（`label/description/link/icon(URL)/internalLink/w/h/openTarget/network/children/widget/x/y`） |
| `activeGroup` | 当前分组 |
| `settings` | 12 个分区全部设置项 |
| `engines` | 搜索引擎（name/url/icon 均为文本/URL） |
| `widgets` | 便签文本、倒计时（标题+日期）、内嵌页 URL、搜索历史、待办清单（`todo`，旧快照缺失时不覆盖本地） |

不存：登录态、撤销历史、由第三方 API 生成的缓存（汇率/行情/天气）。

## 为什么不存文件

图标、壁纸、图片都是第三方 URL；项目不接收文件上传，因此**不绑定 R2、不落本地磁盘**。
原先的控制台「附件管理」只登记元数据（`pending://` 占位 URL）却存不了文件本体，属于半残功能，已整体移除（菜单、接口、表定义一并删除）。

## 图标与站点信息（国内网络）

- **图标取站点自带的**：`POST/GET /api/tools/getWebsiteInfo` 解析 `<link rel*=icon>`（含 apple-touch-icon，绝对化；https 页面自动升级 http 图标），无声明用 `${origin}/favicon.ico`。
- **并行校验 + 备用源**：服务端对最多 4 个候选图标并行校验（content-type 为 image 且体积 ≥100 字节），按声明顺序取第一个可用；全部不可用或 faviconsnap 校验失败时回退 `https://faviconsnap.com/api/favicon?url=<站点>`，交给前端兜底。
- **前端三级兜底**：`<img onError>` → 备用图标源 → 本地字母 SVG（data URI），不会出现碎图。
- **站点信息**：桌面 UA 与移动 UA 并行抓取（桌面可用优先，被拦截/无标题时用移动端结果）；标题按 `og:title → twitter:title → name=title → <title>` 提取，取不到留空（不用域名兜底），支持 GBK/GB2312/GB18030 解码。
- **书签导入 / 一键补全**：补全只覆盖描述与图标；标题仅在为空时补（避免站点长标题覆盖用户维护的名称）；抓取失败且图标为空/默认时回退 faviconsnap。
