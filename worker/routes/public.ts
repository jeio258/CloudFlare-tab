import { fail, ok, parseJson, type Ctx } from '../lib/http';
import { websiteInfo } from '../lib/site';
import { publicSnapshot } from '../lib/share';

type Cfg = Record<string, unknown>;
const settingsOf = async (ctx: Ctx, key: string): Promise<Cfg> => {
  const row = await ctx.env.DB.prepare('select value from site_settings where key = ?').bind(key).first<{ value: string }>();
  return parseJson<Cfg>(row?.value, {});
};
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

export interface PublicLink { name: string; url: string; icon: string; sort: number }
export interface PublicPage { slug: string; title: string }

/** 站点公开配置：前端标题/SEO、页脚链接、自定义页面索引、功能开关 */
export async function getSiteConfig(ctx: Ctx) {
  const [info, linksCfg, pagesCfg, featuresCfg] = await Promise.all([
    settingsOf(ctx, 'info'), settingsOf(ctx, 'links'), settingsOf(ctx, 'pages'), settingsOf(ctx, 'features'),
  ]);
  const links = (Array.isArray(linksCfg.links) ? linksCfg.links : [])
    .map((item) => {
      const l = (item ?? {}) as Cfg;
      return { name: str(l.name), url: str(l.url), icon: str(l.icon), sort: Number(l.sort) || 0 };
    })
    .filter((l) => l.name && l.url)
    .sort((a, b) => a.sort - b.sort);
  const pages = (Array.isArray(pagesCfg.pages) ? pagesCfg.pages : [])
    .map((item) => {
      const page = (item ?? {}) as Cfg;
      const slug = str(page.slug).replace(/[^\w-]/g, '');
      return { slug, title: str(page.title) };
    })
    .filter((p) => p.slug && p.title);

  return ok({
    title: str(info['网站标题']),
    description: str(info['网站描述']),
    keywords: str(info['网站关键词']),
    links,
    pages,
    features: { registerEnabled: str(featuresCfg['用户注册服务']) !== '关闭' },
  });
}

/** 自定义页面正文（按 slug 取） */
export async function getPage(ctx: Ctx) {
  const slug = String(ctx.url.searchParams.get('slug') ?? '').trim();
  if (!slug) return fail(400, '缺少页面路径');
  const cfg = await settingsOf(ctx, 'pages');
  const list = Array.isArray(cfg.pages) ? cfg.pages : [];
  const found = list
    .map((item) => (item ?? {}) as Cfg)
    .find((page) => str(page.slug) === slug);
  if (!found) return ok(null);
  return ok({ slug, title: str(found.title), content: str(found.content) });
}

/** 壁纸库（公开）：只返回启用的壁纸源，图片均为第三方 URL */
export async function getWallpapers(ctx: Ctx) {
  const rows = await ctx.env.DB.prepare(
    "select id, title, url, type, description, sort from wallpaper_sources where status = 1 order by sort desc, updated_at desc limit 200"
  ).all<{ id: string; title: string; url: string; type: string; description: string; sort: number }>();
  return ok((rows.results ?? []).map((r) => ({
    id: r.id, title: r.title ?? '', url: r.url ?? '', type: r.type ?? 'api', description: r.description ?? '', sort: r.sort ?? 0,
  })));
}

export async function getNotice(ctx: Ctx) {
  const row = await ctx.env.DB.prepare('select title, content, created_at from notices where status = 1 order by created_at desc limit 1').first();
  return ok(row ?? null);
}

export async function getDefaultData(ctx: Ctx) {
  const row = await ctx.env.DB.prepare('select data, created_at from default_data where id = 1').first<{ data: string; created_at: string }>();
  if (!row) return ok({ data: null, created_at: '' });
  let data: unknown = null;
  try { data = JSON.parse(row.data); } catch { data = null; }
  return ok({ data, created_at: row.created_at });
}

export async function getShareData(ctx: Ctx) {
  const key = (ctx.url.searchParams.get('path') ?? '').trim();
  if (!key) return ok(null);
  const s = await ctx.env.DB.prepare('select * from shares where code = ?').bind(key).first<{
    user_id: string; enabled: number; title: string; description: string; keywords: string; say: string;
  }>();
  if (!s) return ok(null);
  if (Number(s.enabled) !== 1) return ok(2);
  const d = await ctx.env.DB.prepare('select data from user_data where user_id = ?').bind(s.user_id).first<{ data: string }>();
  // 对外一律走白名单投影：内网链接、私有卡片、分享码等不会出现在分享页
  const shareData = publicSnapshot(parseJson<unknown>(d?.data, null));
  return ok({ shareData, title: s.title, description: s.description, keywords: s.keywords, say: s.say });
}

export async function getWebsiteInfo(ctx: Ctx) {
  const target = String(ctx.body.url ?? ctx.url.searchParams.get('url') ?? '').trim();
  if (!target) return fail(400, '请提供 url');
  try { return ok(await websiteInfo(target)); } catch { return fail(400, '无法访问该网址'); }
}
