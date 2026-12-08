// 账号相关接口：邮箱验证码、找回密码、修改密码、资料编辑、绑定邮箱
// 处理函数只导出，路由表由 worker/index.ts 统一接入。
import { fail, ok, type Ctx } from '../lib/http';
import { currentUser, hashPassword, toUserInfo, verifyPassword, withUser, type UserRow } from '../lib/auth';
import { updateUserFields, emailTaken } from '../lib/users';
import { codeError, isEmail, passwordError } from '../lib/validate';
import { sendMail } from '../lib/mail';
import { normalizeEmail } from '../../src/shared/rules';

const CODE_TTL = 10 * 60 * 1000; // 验证码 10 分钟有效
const COOLDOWN = 60_000;

// UserRow 结构不含 password；需要密码哈希的接口单独按主键读取（不在登录态里 populate）

function sixDigitCode() {
  return String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
}

async function findValidCode(ctx: Ctx, email: string, purpose: string, code: string) {
  return ctx.env.DB.prepare(
    'select user_id, email, purpose, code, expires_at from email_verifications where email = ? and purpose = ? and code = ? and expires_at > ? order by expires_at desc limit 1'
  ).bind(email, purpose, code, Date.now()).first<{ user_id: string; email: string; purpose: string; code: string; expires_at: number }>();
}

async function clearCodes(ctx: Ctx, email: string, purpose: string) {
  await ctx.env.DB.prepare('delete from email_verifications where email = ? and purpose = ?').bind(email, purpose).run();
}



/** 发送邮箱验证码：不泄露邮箱是否已注册 */
export async function sendEmailCode(ctx: Ctx) {
  const email = normalizeEmail(ctx.body.email);
  const purpose = String(ctx.body.purpose ?? '').trim();
  if (!isEmail(email)) return fail(400, '邮箱格式不正确');
  if (!purpose) return fail(400, '缺少验证用途');

  const recent = await ctx.env.DB.prepare(
    'select expires_at from email_verifications where email = ? and purpose = ? order by expires_at desc limit 1'
  ).bind(email, purpose).first<{ expires_at: number }>();
  if (recent && Number(recent.expires_at) - CODE_TTL > Date.now() - COOLDOWN) {
    return fail(429, '发送过于频繁，请稍后再试');
  }

  // 已登录（绑定邮箱）或邮箱已注册时关联 user_id；未注册也照常发码，避免泄露
  const me = await currentUser(ctx);
  let userId = me?.id ?? '';
  if (!userId) {
    const row = await ctx.env.DB.prepare('select id from users where lower(email) = ?').bind(email).first<{ id: string }>();
    userId = row?.id ?? '';
  }

  const code = sixDigitCode();
  const expiresAt = Date.now() + CODE_TTL;
  await clearCodes(ctx, email, purpose);
  await ctx.env.DB.prepare(
    'insert into email_verifications (user_id,email,purpose,code,expires_at) values (?,?,?,?,?)'
  ).bind(userId, email, purpose, code, expiresAt).run();

  const sent = await sendMail(ctx.env, {
    to: email,
    subject: 'GoTab 邮箱验证码',
    text: `你的验证码是 ${code}，${CODE_TTL / 60000} 分钟内有效。如非本人操作请忽略。`,
  });
  // 邮件未配置属于配置问题而非服务器故障，返回业务错误并提示
  if (!sent.ok) return fail(503, sent.reason ?? '邮件服务不可用');
  return ok({ sent: true });
}

/** 校验邮箱验证码：只校验，不消费 */
/** 忘记密码：邮箱验证码 + 新密码重置 */
export async function resetPassword(ctx: Ctx) {
  const email = normalizeEmail(ctx.body.email);
  const code = String(ctx.body.code ?? '').trim();
  const newPassword = String(ctx.body.newPassword ?? '');
  if (!isEmail(email)) return fail(400, '邮箱格式不正确');
  const cErr = codeError(code);
  if (cErr) return fail(400, cErr);
  const pwErr = passwordError(newPassword);
  if (pwErr) return fail(400, pwErr);

  const row = await findValidCode(ctx, email, 'reset', code);
  if (!row) return fail(400, '验证码错误或已过期');
  if (!row.user_id) return fail(400, '该邮箱未注册');

  await ctx.env.DB.prepare('update users set password = ? where id = ?')
    .bind(await hashPassword(newPassword, ctx.env), row.user_id).run();
  await clearCodes(ctx, email, 'reset');
  return ok(null);
}

/** 修改密码：登录后校验原密码 */
export const changePassword = (ctx: Ctx) =>
  withUser(ctx, async (u) => {
    const oldPassword = String(ctx.body.oldPassword ?? '');
    const newPassword = String(ctx.body.newPassword ?? '');
    if (!oldPassword) return fail(400, '请输入原密码');
    const pwErr = passwordError(newPassword);
    if (pwErr) return fail(400, pwErr);
    // 密码哈希不随登录态返回：需要时单独按主键读取
    const row = await ctx.env.DB.prepare('select password from users where id = ?').bind(u.id).first<{ password: string }>();
    if (!row || !(await verifyPassword(oldPassword, row.password, ctx.env))) return fail(400, '原密码错误');

    await ctx.env.DB.prepare('update users set password = ? where id = ?')
      .bind(await hashPassword(newPassword, ctx.env), u.id).run();
    return ok(null);
  });

/** 资料编辑：昵称/性别/手机/生日/头像 */
export const updateProfile = (ctx: Ctx) =>
  withUser(ctx, async (u) => {
    const b = ctx.body;
    const updated = await updateUserFields(ctx.env.DB, u.id, {
      nickname: b.nickname,
      sex: b.sex === undefined || b.sex === null ? null : Number(b.sex),
      phone: b.phone,
      birthday: b.birthday,
      avatar: b.avatar,
    });
    return ok(updated ?? toUserInfo(u));
  });

/** 绑定邮箱：验证码校验后写入 users.email */
export const bindEmail = (ctx: Ctx) =>
  withUser(ctx, async (u) => {
    const email = normalizeEmail(ctx.body.email);
    const code = String(ctx.body.code ?? '').trim();
    if (!isEmail(email)) return fail(400, '邮箱格式不正确');
    const cErr = codeError(code);
  if (cErr) return fail(400, cErr);

      const row = await findValidCode(ctx, email, 'bind', code);
    if (!row) return fail(400, '验证码错误或已过期');

    const taken = await emailTaken(ctx.env.DB, email, u.id);
    if (taken) return fail(400, '该邮箱已被其他账号绑定');

    await ctx.env.DB.prepare('update users set email = ? where id = ?').bind(email, u.id).run();
    await clearCodes(ctx, email, 'bind');

    const fresh = await ctx.env.DB.prepare('select * from users where id = ?').bind(u.id).first<UserRow>();
    return ok(toUserInfo(fresh ?? { ...u, email }));
  });
