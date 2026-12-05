// Workers 入口：/api 交给 app.ts，其余交给静态资产（SPA 回落到 index.html）
import { apiFetch } from './app';
import type { Env } from './lib/http';
import { API_PREFIX } from '../src/shared/paths';

interface AssetsBinding { fetch(req: Request): Promise<Response> }

export default {
  async fetch(req: Request, env: Env & { ASSETS?: AssetsBinding }): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith(API_PREFIX)) {
      if (env.ASSETS) return env.ASSETS.fetch(req);
      return new Response('Not Found', { status: 404 });
    }
    return apiFetch(req, env);
  },
};
