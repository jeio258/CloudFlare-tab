# 首屏性能预算与实测

首页（未登录、首次冷访问）的硬约束，改代码后必须复核。

| 指标 | 预算 | 当前实测（本地 preview） |
|---|---|---|
| 入口 JS（gzip） | ≤ 120 KB | 105 KB |
| 首屏模块数（JS） | 1 | 1 |
| 首屏是否加载 antd | 否 | 否 |
| FCP（本地） | ≤ 100 ms | 64 ms |
| 可交互（本地） | ≤ 250 ms | 135 ms |

## 为什么这样切

- 首页只用原生 UI 原语：`src/ui/{Modal,ContextMenu,toast}.tsx` 替代 antd 的 Modal/Dropdown/message。
- antd 只出现在懒加载块：设置抽屉、卡片弹窗、用户面板、小组件面板、控制台、分享页。
- `main.tsx` 不再顶层 `import 'antd'`；控制台/分享页的 `ConfigProvider` 在需要时动态引入。
- `index.html` 内联骨架（背景 + 走动的时钟），HTML 到达即出画面，不等 JS。
- `vite.config.ts` 的 `build.modulePreload.resolveDependencies` 过滤掉懒加载块，避免被提前预载。

## 判定口径

- dev 服务器（`vite dev`，5300）有 70+ 个未打包请求，不能用于性能判断；一律用 `vite preview` 或线上构建。
- 通过临时隧道（trycloudflare）访问时，TTFB 本身 1–2 s，属于隧道成本，不代表产品性能。
