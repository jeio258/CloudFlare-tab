import { toUserInfo, hashPassword, type UserRow } from './auth';
import { emailError, passwordError, usernameError } from './validate';
import { normalizeEmail } from '../../src/shared/rules';

export async function emailTaken(db: D1Database, email: string, exceptUserId = '') {
  if (!email) return false;
  const row = await db.prepare('select id from users where lower(email) = ? and id <> ?').bind(email, exceptUserId).first();
  return Boolean(row);
}

/** 用户资料局部更新：coalesce 更新 + 回读，profile 与 account 共用 */
export async function updateUserFields(
  db: D1Database,
  id: string,
  fields: Record<string, unknown>
) {
  const cols = Object.keys(fields);
  if (!cols.length) return null;
  const set = cols.map((c) => `${c} = coalesce(?,${c})`).join(', ');
  await db.prepare(`update users set ${set} where id = ?`).bind(...cols.map((c) => fields[c] ?? null), id).run();
  const fresh = await db.prepare('select * from users where id = ?').bind(id).first<UserRow>();
  return fresh ? toUserInfo(fresh) : null;
}

export interface NewUser {
  username: string;
  password: string;
  email?: string;
  nickname?: string;
  phone?: string;
  sex?: number;
  /** 后台建号可指定角色；注册接口不传，首个用户自动成为管理员 */
  role?: 'admin' | 'user';
}

/** 建号唯一入口：校验、首用户提权、重名兜底都只写一遍 */
export async function createUser(db: D1Database, u: NewUser, env?: { PBKDF2_ITERATIONS?: string }): Promise<{ ok: true; id: string } | { ok: false; msg: string }> {
  const username = String(u.username ?? '').trim();
  const password = String(u.password ?? '');
  const email = normalizeEmail(u.email);
  const uErr = usernameError(username);
  if (uErr) return { ok: false, msg: uErr };
  const pErr = passwordError(password);
  if (pErr) return { ok: false, msg: pErr };
  const eErr = emailError(email, true);
  if (eErr) return { ok: false, msg: eErr };

  if (await db.prepare('select id from users where username = ?').bind(username).first()) {
    return { ok: false, msg: '用户名已存在' };
  }
  if (email && (await emailTaken(db, email))) return { ok: false, msg: '该邮箱已被使用' };
  const isFirst = !(await db.prepare('select id from users limit 1').first());
  const role = u.role ?? (isFirst ? 'admin' : 'user');
  const id = crypto.randomUUID();
  try {
    await db.prepare(
      'insert into users (id,username,password,nickname,email,phone,sex,role,status,created_at) values (?,?,?,?,?,?,?,?,1,?)'
    ).bind(
      id, username, await hashPassword(password, env), String(u.nickname ?? username), email,
      String(u.phone ?? ''), Number(u.sex ?? 0), role, new Date().toISOString()
    ).run();
  } catch (e) {
    if (/UNIQUE/i.test(String((e as Error)?.message))) return { ok: false, msg: '用户名已存在' };
    throw e;
  }
  return { ok: true, id };
}
