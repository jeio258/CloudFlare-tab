/** 抓取站点标题/描述（服务端）：多 UA 重试 + 反爬页识别，取不到标题就留空 */
const DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const MOBILE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const TIMEOUT_MS = 4000;

/** 明显的反爬/拦截页标题：命中则换 UA 重试 */
const BLOCKED = /出错啦|access denied|forbidden|just a moment|验证码|安全验证|请稍候|防火墙|人机验证|robot|captcha/i;

const decodeEntities = (s: string) => s
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ');

const clean = (s: string, max: number) =>
  decodeEntities(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim().slice(0, max);

const metaContent = (html: string, patterns: RegExp[]) => {
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) return m[1];
  }
  return '';
};

interface Info { title: string; description: string; icon: string; blocked: boolean }

/** 备用图标源：站点自带图标不可用时使用 */
export const iconFallback = (site: string) => `https://faviconsnap.com/api/favicon?url=${encodeURIComponent(site)}`;

/** 校验图标地址真的是一张图（部分站点对 /favicon.ico 返回 404 页或 HTML） */
async function usableIcon(url: string): Promise<boolean> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2500);
  try {
    const resp = await fetch(url, { signal: ctrl.signal, redirect: 'follow', headers: { accept: 'image/*' } });
    if (!resp.ok) return false;
    if (!(resp.headers.get('content-type') ?? '').startsWith('image/')) return false;
    const buf = await resp.arrayBuffer();
    return buf.byteLength >= 100;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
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
    const html = (await resp.text()).slice(0, 200_000);
    const rawTitle = metaContent(html, [
      /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i,
      /<meta[^>]+name=["']twitter:title["'][^>]+content=["']([^"']*)["']/i,
      /<meta[^>]+name=["']title["'][^>]+content=["']([^"']*)["']/i,
      /<title[^>]*>([\s\S]*?)<\/title>/i,
    ]);
    const rawDesc = metaContent(html, [
      /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']*)["']/i,
      /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i,
    ]);
    const iconHref = html.match(/<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']+)["']/i)?.[1] ?? '';
    const title = clean(rawTitle, 120);
    return {
      title,
      description: clean(rawDesc, 200),
      icon: iconHref,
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
  let info = await fetchInfo(u.toString(), DESKTOP_UA);
  // 被拦截/标题为空时换移动端 UA 再试一次
  if (!info || info.blocked) {
    const retry = await fetchInfo(u.toString(), MOBILE_UA);
    if (retry && !retry.blocked) info = retry;
    else if (!info && retry) info = retry;
  }

  // 图标：优先站点自带（页面声明 → /favicon.ico），校验不通过则用备用图标源
  let own = '';
  try { own = info?.icon ? new URL(info.icon, u).toString() : ''; } catch { own = ''; }
  if (!own) own = `${u.origin}/favicon.ico`;
  // 并行校验：站点自带图标优先，同时请求备用源；自带不可用则用备用源
  const snap = iconFallback(u.origin);
  const [ownOk, snapOk] = await Promise.all([usableIcon(own), usableIcon(snap)]);
  const icon = ownOk ? own : snapOk ? snap : own;

  return {
    title: info?.blocked ? '' : (info?.title ?? ''),
    description: info?.description ?? '',
    icon,
  };
}
