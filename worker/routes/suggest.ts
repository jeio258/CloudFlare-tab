import { ok, type Ctx } from '../lib/http';
import { searchSuggestions } from '../lib/suggest';

/** 搜索联想词同源代理：GET /api/tools/searchSuggest?q=&engine=&name=&url= */
export async function searchSuggest(ctx: Ctx) {
  const q = (ctx.url.searchParams.get('q') ?? '').trim().slice(0, 80);
  if (!q) return ok({ suggestions: [] });
  const hint = {
    engine: ctx.url.searchParams.get('engine') ?? '',
    name: ctx.url.searchParams.get('name') ?? '',
    url: ctx.url.searchParams.get('url') ?? '',
  };
  const ip = (ctx.req.headers.get('cf-connecting-ip') ?? '').trim();
  const suggestions = await searchSuggestions(q, hint, ip);
  return ok({ suggestions });
}
