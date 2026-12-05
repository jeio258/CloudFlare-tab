/** 抓取站点标题/描述/图标（服务端，规避浏览器跨域） */
export async function websiteInfo(raw: string) {
  const u = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const resp = await fetch(u.toString(), {
      signal: ctrl.signal,
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; GoTabBot/2.0)' },
      redirect: 'follow',
    });
    const html = (await resp.text()).slice(0, 200_000);
    const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
    const description = (html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i)?.[1] ?? '').trim().slice(0, 200);
    const iconHref = html.match(/<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']+)/i)?.[1] ?? '';
    const icon = iconHref
      ? new URL(iconHref, u).toString()
      : `https://www.google.com/s2/favicons?domain=${u.hostname}&sz=64`;
    return { title: title || u.hostname, description, icon };
  } finally {
    clearTimeout(timer);
  }
}
