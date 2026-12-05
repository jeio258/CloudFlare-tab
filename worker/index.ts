// GoTab v2 API：路由表 + 分发（业务逻辑见 worker/routes/*）
import { fail, readBody, type Ctx, type Env } from './lib/http';
import * as auth from './routes/auth';
import * as user from './routes/user';
import * as pub from './routes/public';
import * as consoleRoutes from './routes/console';
import * as crud from './routes/crud';
import * as account from './routes/account';

type Handler = (ctx: Ctx) => Promise<Response> | Response;

/** 精确路由：`METHOD /path` */
const ROUTES: Record<string, Handler> = {
  'POST /api/auth/register': auth.register,
  'POST /api/auth/login': auth.login,
  'GET /api/auth/me': auth.me,
  'GET /api/auth/logout': auth.logout,

  'POST /api/account/send-email-code': account.sendEmailCode,
  'POST /api/account/reset-password': account.resetPassword,
  'POST /api/account/change-password': account.changePassword,
  'POST /api/account/profile': account.updateProfile,
  'POST /api/account/bind-email': account.bindEmail,

  'POST /api/user/push': user.push,
  'GET /api/user/pullWT': user.pullWT,
  'POST /api/share/enable': user.enableShare,
  'POST /api/share/disable': user.disableShare,

  'GET /api/getSiteConfig': pub.getSiteConfig,
  'GET /api/getPage': pub.getPage,
  'GET /api/getWallpapers': pub.getWallpapers,
  'GET /api/getNotice': pub.getNotice,
  'GET /api/getDefaultData': pub.getDefaultData,
  'GET /api/getShareData': pub.getShareData,
  'POST /api/tools/getWebsiteInfo': pub.getWebsiteInfo,

  'GET /api/console/stats': consoleRoutes.stats,
  'GET /api/console/users': consoleRoutes.users,
  'POST /api/console/user': consoleRoutes.userAction,
  'GET /api/console/notices': consoleRoutes.notices,
  'POST /api/console/notice': consoleRoutes.noticeAction,
  'GET /api/console/default-data': consoleRoutes.defaultDataList,
  'POST /api/console/default-data': consoleRoutes.defaultDataAction,
  'GET /api/console/settings': consoleRoutes.getSettings,
  'POST /api/console/settings': consoleRoutes.saveSettings,
  'GET /api/console/backup': consoleRoutes.backupExport,
  'POST /api/console/backup': consoleRoutes.backupRestore,
  'GET /api/console/crud': crud.crudList,
  'POST /api/console/crud': crud.crudAction,
  'GET /api/console/wallpaper-test': consoleRoutes.wallpaperTest,
  'POST /api/console/mail-test': consoleRoutes.mailTest,
};

export default {
  async fetch(req: Request, env: Env & { ASSETS?: { fetch(r: Request): Promise<Response> } }): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = req.method;

    // 生产部署：非 API 请求交给静态资产（SPA 回落到 index.html）；本地 dev 无 ASSETS 时返回 404
    if (!path.startsWith('/api')) {
      if (env.ASSETS) return env.ASSETS.fetch(req);
      return new Response('Not Found', { status: 404 });
    }

    // 严格按 METHOD + PATH 匹配：避免误把 GET 请求落到写接口上
    const handler = ROUTES[`${method} ${path}`];
    if (!handler) return fail(404, '接口不存在');
    return run(handler, req, env, url, path, method);
  },
};

async function run(handler: Handler, req: Request, env: Env, url: URL, path: string, method: string) {
  const ctx: Ctx = { req, env, url, path, method, body: method === 'GET' ? {} : await readBody(req) };
  try {
    return await handler(ctx);
  } catch (e) {
    console.error('[api]', path, e);
    return fail(500, '服务器内部错误');
  }
}
