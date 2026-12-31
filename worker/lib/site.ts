/** 抓取站点标题/描述/图标（服务端）：编码识别 + 多 UA 重试 + 反爬页识别 + 图标可用性校验 */
import { faviconFallbackUrl } from '../../src/shared/icons';

const DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const MOBILE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const TIMEOUT_MS = 4500;
const ICON_TIMEOUT_MS = 2500;

/** 明显的反爬/拦截页标题：命中则换 UA 重试 */
const BLOCKED = /出错啦|access denied|forbidden|just a moment|验证码|安全验证|请稍候|防火墙|人机验证|robot|captcha|404 not found|页面不存在/i;

const decodeEntities = (s: string) => s
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ');

const clean = (s: string, max: number) =>
  decodeEntities(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim().slice(0, max);

/** 解析页面里所有 meta 标签（不依赖属性顺序），返回 key → content */
function metaMap(html: string): Map<string, string> {
  const map = new Map<string, string>();
  const re = /<meta\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const tag = m[0];
    const attr = (name: string) => {
      const r = new RegExp(`${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
      return r ? (r[1] ?? r[2] ?? r[3] ?? '') : '';
    };
    const key = (attr('property') || attr('name') || '').toLowerCase();
    const content = attr('content');
    if (key && content && !map.has(key)) map.set(key, content);
  }
  return map;
}

const pickMeta = (map: Map<string, string>, keys: string[]) => {
  for (const k of keys) {
    const v = map.get(k);
    if (v && v.trim()) return v;
  }
  return '';
};

/** 从 content-type 或页面头部 meta 里识别字符集（中文站常见 gbk/gb2312） */
function detectCharset(header: string, bytes: Uint8Array): string | null {
  const fromHeader = /charset\s*=\s*["']?([\w-]+)/i.exec(header);
  if (fromHeader) return fromHeader[1].toLowerCase();
  const head = new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 4096));
  const meta = /<meta[^>]+charset\s*=\s*["']?\s*([\w-]+)/i.exec(head);
  if (meta) return meta[1].toLowerCase();
  const httpEquiv = /<meta[^>]+content\s*=\s*["'][^"']*charset\s*=\s*([\w-]+)/i.exec(head);
  if (httpEquiv) return httpEquiv[1].toLowerCase();
  return null;
}

function decodeHtml(bytes: Uint8Array, contentType: string): string {
  const charset = detectCharset(contentType, bytes);
  const labels = [charset, 'utf-8', 'gbk'].filter(Boolean) as string[];
  for (const label of labels) {
    try {
      // 规范化 gb2312/gbk 到 gbk，避免个别运行时不识别旧标签
      const normalized = label === 'gb2312' || label === 'gb18030' ? 'gbk' : label;
      return new TextDecoder(normalized, { fatal: false }).decode(bytes);
    } catch { /* 尝试下一个编码 */ }
  }
  return new TextDecoder('utf-8').decode(bytes);
}

interface Info { title: string; description: string; icons: string[]; blocked: boolean }

/** 校验图标地址真的是一张图（部分站点对 /favicon.ico 返回 404 页或 HTML） */
async function usableIcon(url: string): Promise<boolean> {
  if (!/^https?:\/\//i.test(url)) return false;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ICON_TIMEOUT_MS);
  try {
    const resp = await fetch(url, { signal: ctrl.signal, redirect: 'follow', headers: { accept: 'image/*,*/*;q=0.5' } });
    if (!resp.ok) return false;
    if (!(resp.headers.get('content-type') ?? '').toLowerCase().startsWith('image/')) return false;
    const buf = await resp.arrayBuffer();
    return buf.byteLength >= 100;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** 解析页面声明的图标地址（rel 含 icon，含 apple-touch-icon，保持出现顺序） */
function parseIconLinks(html: string): string[] {
  const out: string[] = [];
  const re = /<link\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) && out.length < 6) {
    const tag = m[0];
    const rel = /rel\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1]?.toLowerCase() ?? '';
    if (!rel.includes('icon')) continue;
    const href = /href\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1] ?? '';
    if (href && !href.startsWith('data:')) out.push(href);
  }
  return out;
}

async function fetchInfo(url: string, ua: string): Promise<Info | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const resp = await fetch(url, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: { 'user-agent': ua, accept: 'text/html,application/xhtml+xml', 'accept-language': 'zh-CN,zh;q=0.9' },
    });
    if (!resp.ok) return null;
    const bytes = new Uint8Array(await resp.arrayBuffer());
    const html = decodeHtml(bytes, resp.headers.get('content-type') ?? '').slice(0, 250_000);
    const metas = metaMap(html);
    const rawTitle = pickMeta(metas, ['og:title', 'twitter:title', 'title'])
      || /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] || '';
    const rawDesc = pickMeta(metas, ['og:description', 'description', 'twitter:description']);
    const title = clean(rawTitle, 120);
    return {
      title,
      description: clean(rawDesc, 200),
      icons: parseIconLinks(html),
      blocked: !title || BLOCKED.test(title),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function websiteInfo(raw: string) {
  const u = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
  // 桌面 UA 与移动 UA 并行抓取（谁可用取谁：桌面优先，被拦截/为空时用移动端），
  // 最坏耗时从两次串行 9s 降到一次 4.5s，避免贴近客户端 10s 超时
  const [desktop, mobile] = await Promise.all([
    fetchInfo(u.toString(), DESKTOP_UA),
    fetchInfo(u.toString(), MOBILE_UA),
  ]);
  let info = desktop && !desktop.blocked ? desktop : (mobile && !mobile.blocked ? mobile : (desktop ?? mobile));

  // 图标候选：页面声明的 icon / apple-touch-icon → /favicon.ico → faviconsnap 备用源
  const candidates: string[] = [];
  const push = (href: string) => {
    try {
      const abs = new URL(href, u);
      // 页面是 https 时把 http 图标升级为 https，避免浏览器混合内容拦截
      if (u.protocol === 'https:' && abs.protocol === 'http:') abs.protocol = 'https:';
      const s = abs.toString();
      if (!candidates.includes(s)) candidates.push(s);
    } catch { /* 忽略非法地址 */ }
  };
  for (const href of info?.icons ?? []) push(href);
  push(`${u.origin}/favicon.ico`);
  const snap = faviconFallbackUrl(u.origin);

  // 并行校验所有候选（最多 4 个），按声明顺序取第一个可用；都不可用用 faviconsnap
  const head = candidates.slice(0, 4);
  const checks = await Promise.all(head.map((c) => usableIcon(c)));
  let icon = snap;
  const okIdx = checks.findIndex(Boolean);
  if (okIdx >= 0) icon = head[okIdx];
  else if (!(await usableIcon(snap))) {
    // faviconsnap 也校验不通过时仍返回它（前端 onError 还有字母图兜底）
    icon = snap;
  }

  return {
    title: info?.blocked ? '' : (info?.title ?? ''),
    description: info?.description ?? '',
    icon,
  };
}
