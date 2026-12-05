import { enc, fail, type Ctx, type Env } from './http';
import { emailError, passwordError, usernameError } from './validate';

export interface UserRow {
  id: string; username: string; nickname: string; email: string; phone: string; avatar: string;
  sex: number; birthday: string; role: string; status: number; created_at: string;
}

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string) => new Uint8Array((s.match(/.{2}/g) ?? []).map((h) => parseInt(h, 16)));
const b64u = (buf: ArrayBuffer | Uint8Array) => {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const b64uDecode = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

const PBKDF2 = { name: 'PBKDF2', iterations: 150_000, hash: 'SHA-256' } as const;
const derive = async (pw: string, salt: Uint8Array) => {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ ...PBKDF2, salt }, key, 256);
};

export async function hashPassword(pw: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `${hex(salt.buffer)}:${hex(await derive(pw, salt))}`;
}

export async function verifyPassword(pw: string, stored: string) {
  const [saltHex, expect] = stored.split(':');
  if (!saltHex || !expect) return false;
  return hex(await derive(pw, unhex(saltHex))) === expect;
}

const hmacKey = (env: Env) =>
  crypto.subtle.importKey('raw', enc.encode(env.JWT_SECRET.padEnd(32, 'x')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

export async function signToken(env: Env, userId: string) {
  const h = b64u(enc.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const p = b64u(enc.encode(JSON.stringify({ uid: userId, exp: Math.floor(Date.now() / 1000) + 86400 * 30 })));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(`${h}.${p}`));
  return `${h}.${p}.${b64u(sig)}`;
}

async function verifyToken(env: Env, token: string) {
  const [h, p, s] = token.split('.');
  if (!h || !p || !s) return null;
  try {
    const header = JSON.parse(new TextDecoder().decode(b64uDecode(h))) as { alg?: string };
    if (header.alg !== 'HS256') return null;
    const valid = await crypto.subtle.verify('HMAC', await hmacKey(env), b64uDecode(s), enc.encode(`${h}.${p}`));
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(b64uDecode(p))) as { uid?: string; exp?: number };
    if (!payload.uid || (payload.exp ?? 0) < Date.now() / 1000) return null;
    return payload.uid;
  } catch {
    return null;
  }
}

export async function currentUser(ctx: Ctx): Promise<UserRow | null> {
  const token = (ctx.req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  const id = await verifyToken(ctx.env, token);
  if (!id) return null;
  return ctx.env.DB.prepare('select * from users where id = ?').bind(id).first<UserRow>();
}

export async function requireAdmin(ctx: Ctx): Promise<UserRow | null> {
  const u = await currentUser(ctx);
  return u && u.role === 'admin' ? u : null;
}

export const toUserInfo = (u: UserRow) => ({
  userId: u.id,
  username: u.username,
  nickname: u.nickname || '',
  sex: Number(u.sex) || 0,
  phone: u.phone || '',
  birthday: u.birthday || '',
  email: u.email || '',
  avatar: u.avatar || '',
  userType: u.role === 'admin' ? 1 : 0,
  registerTime: u.created_at,
});

/** 需要登录：返回用户或 401 响应 */
export async function withUser(ctx: Ctx, fn: (u: UserRow) => Promise<Response>) {
  const u = await currentUser(ctx);
  return u ? fn(u) : fail(401, '登录已失效');
}

/** 需要管理员：返回管理员或 403 响应 */