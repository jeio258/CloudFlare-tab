import type { LayoutSettings } from '../model/types';
import { DEFAULT_TAB_ICON, DEFAULT_TAB_TITLE } from '../shared/branding';

const ENV_TITLE = String(import.meta.env.VITE_TAB_TITLE ?? '').trim();
const ENV_ICON = String(import.meta.env.VITE_TAB_ICON ?? '').trim();

/** 生效的标签页标题：设置项 > VITE_TAB_TITLE > 默认「临渊羡鱼」 */
export function effectiveTabTitle(value?: string): string {
  return (value ?? '').trim() || ENV_TITLE || DEFAULT_TAB_TITLE;
}

/** 生效的标签页图标：设置项 > VITE_TAB_ICON > /logo.svg */
export function effectiveTabIcon(value?: string): string {
  return (value ?? '').trim() || ENV_ICON || DEFAULT_TAB_ICON;
}

export function applyTabBranding(layout?: Partial<LayoutSettings>): void {
  if (typeof document === 'undefined') return;
  const title = effectiveTabTitle(layout?.tabTitle);
  if (document.title !== title) document.title = title;
  const icon = effectiveTabIcon(layout?.tabIcon);
  let link = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  if (link.getAttribute('href') !== icon) link.setAttribute('href', icon);
  let apple = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
  if (!apple) {
    apple = document.createElement('link');
    apple.rel = 'apple-touch-icon';
    document.head.appendChild(apple);
  }
  if (apple.getAttribute('href') !== icon) apple.setAttribute('href', icon);
}
