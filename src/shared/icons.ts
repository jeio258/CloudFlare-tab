/** 图标兜底源的唯一实现：Worker 服务端校验与前端 onError 兜底共用同一 URL 规则 */
export const FAVICON_FALLBACK_HOST = 'https://faviconsnap.com/';

export const faviconFallbackUrl = (site: string) =>
  `${FAVICON_FALLBACK_HOST}api/favicon?url=${encodeURIComponent(site)}`;
