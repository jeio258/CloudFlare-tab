// Cloudflare Pages Functions 适配：/api/* 全部交给同一套路由（与 Workers 共用 worker/app.ts）
import { apiFetch } from '../../worker/app';
import type { Env } from '../../worker/lib/http';

interface PagesContext { request: Request; env: Env }

export const onRequest = (ctx: PagesContext) => apiFetch(ctx.request, ctx.env);
