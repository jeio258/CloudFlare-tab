# 性能指标与实现

首页首次冷访问（未登录）的指标与当前本地构建实测：

| 指标 | 目标 | 当前实测（本地） |
|---|---|---|
| 首屏关键 JS（gzip） | ≤ 100 KB | 91.6 KB（入口 21.0 KB + React 运行时 70.6 KB） |
| 首屏 JS 模块数 | ≤ 2 | 2 |
| 首屏加载 antd | 否 | 否 |
| 首屏加载 Sortable / 小组件代码 | 否 | 否 |
| TTFB / DOMContentLoaded | ≤ 100 ms | 7 ms / 48 ms |
| FCP | ≤ 100 ms | 44 ms |
| 可交互（搜索栏渲染完成） | ≤ 250 ms | ≤ 100 ms |

## 实现方式

- 首页基础弹层使用 `src/ui/{Modal,ContextMenu,toast}.tsx` 原生实现；antd 仅在懒加载的设置、卡片弹窗、用户中心、小组件面板、控制台与分享页中使用。
- `index.html` 内联骨架在 HTML 到达时读取本地壁纸设置并显示背景与时钟，React 挂载后清理骨架计时器。
- `vite.config.ts` 将 React、ReactDOM、scheduler、zustand 拆分为独立的 `vendor-react` 包，应用代码更新时可复用浏览器缓存。
- `sortablejs` 在首屏渲染后动态加载；小组件渲染组件 `WidgetCard` 按需加载。
- `build.modulePreload.resolveDependencies` 过滤懒加载块，避免提前预载。
- `/wallpaper.webp` 通过 `public/_headers` 设置 1 天缓存。

## 测量方式

- 使用 `npm run build` 产物或线上构建测量；Vite 开发服务器有大量未打包请求，不代表生产性能。
- 通过临时隧道访问时，TTFB 受隧道影响，不作为项目性能数据。
