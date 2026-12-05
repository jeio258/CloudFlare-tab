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

/** 把站点标题/描述/关键词写进文档（品牌保持“临渊羡鱼”优先级） */
export function applySiteMeta(cfg: SiteConfig) {
  if (cfg.description) {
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
