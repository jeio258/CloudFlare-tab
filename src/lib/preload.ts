/** 面板模块预取：首屏空闲时把懒加载块提前拉进缓存，避免首次点击时现场下载 */
const PANELS = [
  () => import('../settings/Drawer'),
  () => import('../settings/CardModal'),
  () => import('../settings/UserPanel'),
  () => import('../widgets/WidgetPanel'),
  () => import('../layout/cards/BatchEditModal'),
];

let started = false;

export function preloadPanels() {
  if (started) return;
  started = true;
  const idle = window.requestIdleCallback?.bind(window) ?? ((fn: () => void) => window.setTimeout(fn, 600));
  idle(() => {
    for (const load of PANELS) void load().catch(() => { /* 预取失败不影响按需加载 */ });
  });
}
