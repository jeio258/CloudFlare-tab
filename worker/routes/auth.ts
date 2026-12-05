import { fail, ok, parseJson, type Ctx } from '../lib/http';
import { signToken, toUserInfo, verifyPassword, withUser, type UserRow } from '../lib/auth';
import { createUser } from '../lib/users';

export async function register(ctx: Ctx) {
  // 控制台「功能配置 → 用户注册服务」为关闭时禁止注册
  const row = await ctx.env.DB.prepare("select value from site_settings where key = 'features'").first<{ value: string }>();
  const features = parseJson<Record<string, unknown>>(row?.value, {});
  if (String(features['用户注册服务'] ?? '').trim() === '关闭') return fail(403, '管理员已关闭注册');
  const b = ctx.body;
  const r = await createUser(ctx.env.DB, {
    username: String(b.username ?? ''), password: String(b.password ?? ''), email: String(b.email ?? ''),
  }, ctx.env);
  if (!r.ok) return fail(400, r.msg);
  return ok({ userId: r.id }, '注册成功');
}

export async function login(ctx: Ctx) {
  const username = String(ctx.body.username ?? '').trim();
  const password = String(ctx.body.password ?? '');
  if (!username || !password) return fail(400, '用户名和密码不能为空');
  const u = await ctx.env.DB.prepare('select * from users where username = ? or email = ?').bind(username, username).first<UserRow & { password: string }>();
  if (!u || !(await verifyPassword(password, u.password, ctx.env))) return fail(400, '用户名或密码错误');
  if (Number(u.status) === 0) return fail(403, '账号已被禁用', 403);
  return ok({ token: await signToken(ctx.env, u.id), userInfo: toUserInfo(u) });
}

export const me = (ctx: Ctx) => withUser(ctx, async (u) => ok(toUserInfo(u)));
export const logout = async () => ok(null);
