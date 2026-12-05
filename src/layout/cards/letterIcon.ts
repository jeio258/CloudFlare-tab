/** 图标兜底链：站点自带 → faviconsnap 备用源 → 本地字母 SVG（data URI） */
export function letterIcon(label: string): string {
  const name = (label || '?').trim() || '?';
  const ch = name[0].toUpperCase();
  let hash = 0;
  for (const c of name) hash = (hash * 31 + c.charCodeAt(0)) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
<rect width="64" height="64" rx="12" fill="hsl(${hash} 45% 45%)"/>
<text x="32" y="42" font-family="-apple-system,Segoe UI,sans-serif" font-size="30" font-weight="600" fill="#fff" text-anchor="middle">${ch}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** 备用图标源（与 worker/lib/site.ts 保持一致） */
export const iconFallback = (link: string) => `https://faviconsnap.com/api/favicon?url=${encodeURIComponent(link)}`;

/**
 * img.onError 的统一处理：
 * 第一次失败 → 换备用图标源；再失败 → 本地字母图。
 */
export function fallbackIconSrc(current: string, link: string, label: string): string {
  if (!current.startsWith('https://faviconsnap.com/')) return iconFallback(link || label);
  return letterIcon(label);
}
