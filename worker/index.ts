// Workers 入口：/api 交给 app.ts，其余交给静态资产（SPA 回落到 index.html）
import { apiFetch } from './app';
import type { Env } from './lib/http';
import { API_PREFIX } from '../src/shared/paths';

interface AssetsBinding { fetch(req: Request): Promise<Response> }

export default {
  async fetch(req: Request, env: Env & { ASSETS?: AssetsBinding }): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith(API_PREFIX)) {
      if (!env.ASSETS) return new Response('Not Found', { status: 404 });
      const res = await env.ASSETS.fetch(req);
      // HTML 禁止缓存：构建产物 hash 变化后刷新即可拿到新资源，避免旧壳加载旧 JS
      if ((res.headers.get('content-type') ?? '').includes('text/html')) {
        const headers = new Headers(res.headers);
        headers.set('cache-control', 'no-cache, no-store, must-revalidate');
        headers.set('pragma', 'no-cache');
        return new Response(res.body, { status: res.status, headers });
      }
      return res;
    }
    return apiFetch(req, env);
  },
};
