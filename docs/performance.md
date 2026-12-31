# 首屏性能预算与实测

首页（未登录、首次冷访问）的硬约束，改代码后必须复核。

| 指标 | 预算 | 当前实测（本地 preview） |
|---|---|---|
| 首屏关键 JS（gzip） | ≤ 100 KB | 91.6 KB（entry 21.0 + react-vendor 70.6） |
| 首屏模块数（JS） | ≤ 2 | 2 |
| 首屏是否加载 antd | 否 | 否 |
| 首屏是否加载 Sortable / 小组件代码 | 否 | 否（首屏渲染后按需动态加载） |
| TTFB / DOMContentLoaded（本地） | ≤ 100 ms | 7 ms / 48 ms |
| FCP（本地） | ≤ 100 ms | 44 ms |
| 可交互（本地） | ≤ 250 ms | ≤ 100 ms（.search 渲染完成） |

## 为什么这样切

- 首页只用原生 UI 原语：`src/ui/{Modal,ContextMenu,toast}.tsx` 替代 antd 的 Modal/Dropdown/message。
- antd 只出现在懒加载块：设置抽屉、卡片弹窗、用户中心页面、小组件面板、控制台、分享页。
- `main.tsx` 不再顶层 `import 'antd'`；控制台/分享页的 `ConfigProvider` 在需要时动态引入。
- `index.html` 内联骨架：读取已保存的壁纸/纯色/渐变作为首帧背景 + 走动的时钟，HTML 到达即出画面，不再黑屏等 JS；React 接管后自动清理骨架计时器。
- `vite.config.ts` 的 `manualChunks` 把 React 运行时拆为稳定的 `vendor-react` chunk：应用更新时浏览器仍复用旧缓存，首屏需下载的应用入口仅约 21 KB gzip。
- 拖拽库 `sortablejs` 在首屏渲染后动态 `import()`；小组件渲染组件 `WidgetCard` 也改为懒加载，小组件代码不再进入首屏入口包。
- `body` 背景改为透明，交由 `html` 的首帧壁纸背景/运行时 `#wallpaper` 层控制；`/wallpaper.webp` 增加 1 天缓存头。
- `vite.config.ts` 的 `build.modulePreload.resolveDependencies` 过滤掉懒加载块，避免被提前预载。

## 判定口径

- dev 服务器（`vite dev`，5300）有 70+ 个未打包请求，不能用于性能判断；一律用 `vite preview` 或线上构建。
- 通过临时隧道（trycloudflare）访问时，TTFB 本身 1–2 s，属于隧道成本，不代表产品性能。
