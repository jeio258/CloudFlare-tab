import { get } from './client';

export interface SiteLink { name: string; url: string; icon: string; sort: number }
export interface SitePageRef { slug: string; title: string }
export interface SiteConfig {
  title: string;
  description: string;
  keywords: string;
  links: SiteLink[];
  pages: SitePageRef[];
  features: { registerEnabled: boolean };
}

const FALLBACK: SiteConfig = {
  title: '', description: '', keywords: '', links: [], pages: [], features: { registerEnabled: true },
};

let cache: SiteConfig | null = null;
let inflight: Promise<SiteConfig> | null = null;

/** 站点公开配置：进程内缓存一次，避免每次路由都请求 */
export async function loadSiteConfig(force = false): Promise<SiteConfig> {
  if (!force && cache) return cache;
  if (!force && inflight) return inflight;
  inflight = get<SiteConfig>('/api/getSiteConfig')
    .then((r) => {
      cache = r.code === 200 && r.data ? r.data : FALLBACK;
      return cache;
    })
    .catch(() => FALLBACK)
    .finally(() => { inflight = null; });
  return inflight;
}

const setMeta = (attr: 'name' | 'property', key: string, value: string) => {
  if (!value) return;
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute('content', value);
};

/** 站点标题/描述/关键词写进文档：浏览器标题保持品牌，其余（og/SEO）取自控制台 */
export function applySiteMeta(cfg: SiteConfig) {
  if (cfg.title) {
    setMeta('property', 'og:title', cfg.title);
    setMeta('property', 'og:site_name', cfg.title);
    setMeta('name', 'apple-mobile-web-app-title', cfg.title);
  }
  if (cfg.description) {
    setMeta('property', 'og:description', cfg.description);
    let el = document.querySelector('meta[name="description"]');
    if (!el) { el = document.createElement('meta'); el.setAttribute('name', 'description'); document.head.appendChild(el); }
    el.setAttribute('content', cfg.description);
  }
  if (cfg.keywords) {
    let el = document.querySelector('meta[name="keywords"]');
    if (!el) { el = document.createElement('meta'); el.setAttribute('name', 'keywords'); document.head.appendChild(el); }
    el.setAttribute('content', cfg.keywords);
  }
}
