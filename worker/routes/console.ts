import { fail, listOf, ok, parseJson, uid, type Ctx } from '../lib/http';
import { withAdmin, toUserInfo, type UserRow } from '../lib/auth';
import { createUser, updateUserFields, emailTaken } from '../lib/users';
import { sendMail } from '../lib/mail';
import { isEmail } from '../lib/validate';
import { normalizeEmail } from '../../src/shared/rules';

export const stats = (ctx: Ctx) =>
  withAdmin(ctx, async () => {
    const [u, t, s] = await ctx.env.DB.batch<{ n: number }>([
      ctx.env.DB.prepare('select count(*) as n from users'),
      ctx.env.DB.prepare("select count(*) as n from users where date(created_at) = date('now')"),
      ctx.env.DB.prepare('select count(*) as n from shares where enabled = 1'),
    ]);
    const n = (r: D1Result<{ n: number }>) => Number(r.results?.[0]?.n ?? 0);
    return ok({ total_users: n(u), new_users_today: n(t), total_user_shares: n(s) });
  });

export const users = (ctx: Ctx) =>
  withAdmin(ctx, async () => {
    const kw = (ctx.url.searchParams.get('keyword') ?? '').trim();
    const where = kw ? ' where username like ? or email like ? or phone like ?' : '';
    const stmt = kw
      ? ctx.env.DB.prepare(`select * from users${where} order by created_at desc limit 100`).bind(`%${kw}%`, `%${kw}%`, `%${kw}%`)
      : ctx.env.DB.prepare('select * from users order by created_at desc limit 100');
    const rows = await stmt.all<UserRow>();
    return listOf((rows.results ?? []).map(toUserInfo));
  });

export const userAction = (ctx: Ctx) =>
  withAdmin(ctx, async (adminUser) => {
    const id = String(ctx.body.userId ?? '');
    const act = String(ctx.body.action ?? '');
    if (!id && act !== 'add') return fail(400, '参数错误');
    if (id === adminUser.id && ['delete', 'disable', 'setRole'].includes(act)) return fail(400, '不能操作自己的账号');
    const db = ctx.env.DB;
    switch (act) {
      case 'add': {
        const r = await createUser(db, {
          username: String(ctx.body.username ?? ''), password: String(ctx.body.password ?? ''),
          email: String(ctx.body.email ?? ''), nickname: String(ctx.body.nickname ?? ''),
          phone: String(ctx.body.phone ?? ''), sex: Number(ctx.body.sex ?? 0),
          role: ctx.body.role === 'admin' ? 'admin' : ctx.body.role === 'user' ? 'user' : undefined,
        }, ctx.env);
        if (!r.ok) return fail(400, r.msg);
        break;
      }
      case 'update': {
        const role = ctx.body.role === 'admin' ? 'admin' : ctx.body.role === 'user' ? 'user' : null;
        if (id === adminUser.id && role && role !== adminUser.role) return fail(400, '不能修改自己的角色');
        const email = normalizeEmail(ctx.body.email);
        if (email && (await emailTaken(db, email, id))) return fail(400, '该邮箱已被其他账号使用');
        await updateUserFields(db, id, {
          nickname: ctx.body.nickname, sex: ctx.body.sex, email, phone: ctx.body.phone, role,
        });
        break;
      }
      case 'enable': await db.prepare('update users set status = 1 where id = ?').bind(id).run(); break;
      case 'disable': await db.prepare('update users set status = 0 where id = ?').bind(id).run(); break;
      case 'delete':
        await db.batch([
          db.prepare('delete from user_data where user_id = ?').bind(id),
          db.prepare('delete from shares where user_id = ?').bind(id),
          db.prepare('delete from email_verifications where user_id = ?').bind(id),
          db.prepare('delete from users where id = ?').bind(id),
        ]);
        break;
      case 'setRole':
        await db.prepare('update users set role = ? where id = ?').bind(Number(ctx.body.type) === 1 ? 'admin' : 'user', id).run();
        break;
      default: return fail(400, '未知操作');
    }
    return ok(null);
  });

export const notices = (ctx: Ctx) =>
  withAdmin(ctx, async () => {
    const rows = await ctx.env.DB.prepare('select * from notices order by created_at desc limit 100').all();
    const list = rows.results ?? [];
    return listOf(list);
  });

export const noticeAction = (ctx: Ctx) =>
  withAdmin(ctx, async (adminUser) => {
    const b = ctx.body;
    const act = String(b.action ?? '');
    const db = ctx.env.DB;
    const id = String(b.id ?? '');
    switch (act) {
      case 'add': {
        const title = String(b.title ?? '').trim();
        if (!title) return fail(400, '标题不能为空');
        await db.prepare('insert into notices (id,title,content,status,created_by,created_at) values (?,?,?,0,?,?)')
          .bind(uid(), title, String(b.content ?? ''), adminUser.username, new Date().toISOString()).run();
        break;
      }
      case 'confirm':
        await db.batch([db.prepare('update notices set status = 0'), db.prepare('update notices set status = 1 where id = ?').bind(id)]);
        break;
      case 'delete': await db.prepare('delete from notices where id = ?').bind(id).run(); break;
      case 'edit':
        await db.prepare('update notices set title = ?, content = ? where id = ?').bind(String(b.title ?? ''), String(b.content ?? ''), id).run();
        break;
      default: return fail(400, '未知操作');
    }
    return ok(null);
  });

export const defaultDataList = (ctx: Ctx) =>
  withAdmin(ctx, async () => {
    const rows = await ctx.env.DB.prepare(
      'select id, enabled, created_by, created_at from default_data_history order by created_at desc limit 50'
    ).all();
    const list = rows.results ?? [];
    return listOf(list);
  });

export const defaultDataAction = (ctx: Ctx) =>
  withAdmin(ctx, async (adminUser) => {
    const b = ctx.body;
    const act = String(b.action ?? 'save');
    const id = String(b.id ?? '');
    const db = ctx.env.DB;
    switch (act) {
      case 'save': {
        if (b.data === undefined) return fail(400, '参数错误');
        const dataJson = JSON.stringify(b.data);
        const now = new Date().toISOString();
        await db.batch([
          db.prepare('insert into default_data (id,data,created_at) values (1,?,?) on conflict(id) do update set data=excluded.data, created_at=excluded.created_at').bind(dataJson, now),
          db.prepare('update default_data_history set enabled = 0'),
          db.prepare('insert into default_data_history (id,data,enabled,created_by,created_at) values (?,?,1,?,?)').bind(uid(), dataJson, adminUser.username, now),
        ]);
        break;
      }
      case 'enable': {
        const row = await db.prepare('select data, created_at from default_data_history where id = ?').bind(id).first<{ data: string; created_at: string }>();
        if (!row) return fail(400, '快照不存在');
        await db.batch([
          db.prepare('update default_data_history set enabled = 0'),
          db.prepare('update default_data_history set enabled = 1 where id = ?').bind(id),
          db.prepare('insert into default_data (id,data,created_at) values (1,?,?) on conflict(id) do update set data=excluded.data, created_at=excluded.created_at').bind(row.data, row.created_at),
        ]);
        break;
      }
      case 'disable': await db.prepare('update default_data_history set enabled = 0 where id = ?').bind(id).run(); break;
      case 'delete': await db.prepare('delete from default_data_history where id = ?').bind(id).run(); break;
      case 'clear': await db.prepare('delete from default_data_history where id not in (select id from default_data_history order by created_at desc limit 10)').run(); break;
      default: return fail(400, '未知操作');
    }
    return ok(null);
  });

export const getSettings = (ctx: Ctx) =>
  withAdmin(ctx, async () => {
    const key = String(ctx.url.searchParams.get('key') ?? '');
    const row = await ctx.env.DB.prepare('select value from site_settings where key = ?').bind(key).first<{ value: string }>();
    return ok(parseJson<unknown>(row?.value, {}));
  });

export const saveSettings = (ctx: Ctx) =>
  withAdmin(ctx, async () => {
    const key = String(ctx.body.key ?? '');
    if (!key) return fail(400, '参数错误');
    await ctx.env.DB.prepare('insert into site_settings (key,value) values (?,?) on conflict(key) do update set value=excluded.value')
      .bind(key, JSON.stringify(ctx.body.value ?? {})).run();
    return ok(null);
  });

/** 可备份/恢复的表（唯一清单） */
const BACKUP_TABLES = [
  'users', 'user_data', 'notices', 'default_data', 'default_data_history',
  'shares', 'site_settings', 'wallpaper_sources', 'email_verifications',
] as const;

export const backupExport = (ctx: Ctx) =>
  withAdmin(ctx, async () => {
    const dump: Record<string, unknown[]> = {};
    for (const t of BACKUP_TABLES) {
      const r = await ctx.env.DB.prepare(`select * from ${t}`).all();
      dump[t] = r.results ?? [];
    }
    return ok({ version: 2, exportedAt: new Date().toISOString(), tables: dump });
  });

export const backupRestore = (ctx: Ctx) =>
  withAdmin(ctx, async () => {
    const tables = (ctx.body.tables ?? {}) as Record<string, Array<Record<string, unknown>>>;
    let restored = 0;
    for (const [table, rows] of Object.entries(tables)) {
      if (!Array.isArray(rows)) continue;
      // 只接受清单内的表：旧备份里的已删除表直接跳过，避免误建/误写
      if (!(BACKUP_TABLES as readonly string[]).includes(table)) continue;
      for (const row of rows.slice(0, 5000)) {
        const cols = Object.keys(row);
        if (!cols.length) continue;
        try {
          await ctx.env.DB.prepare(`insert or replace into ${table} (${cols.join(',')}) values (${cols.map(() => '?').join(',')})`)
            .bind(...cols.map((c) => row[c] ?? null)).run();
          restored++;
        } catch { /* 跳过不兼容行 */ }
      }
    }
    return ok({ restored });
  });

/** 邮件测试：按已保存配置选择 Resend / MailChannels 发送一封测试信 */
export const mailTest = (ctx: Ctx) =>
  withAdmin(ctx, async () => {
    const recipient = String(ctx.body.recipient ?? '').trim();
    if (!isEmail(recipient)) return fail(400, '收件邮箱格式不正确');
    const r = await sendMail(ctx.env, { to: recipient, subject: 'StartTab 测试邮件', text: '这是一封来自控制台的测试邮件。' });
    return r.ok ? ok(null, '测试邮件已发送') : fail(400, r.reason);
  });

/** 壁纸源拉取测试：服务端代理 GET，8s 超时 */
export const wallpaperTest = (ctx: Ctx) =>
  withAdmin(ctx, async () => {
    const target = String(ctx.url.searchParams.get('url') ?? '').trim();
    if (!target) return fail(400, '请提供壁纸地址');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const resp = await fetch(target, {
        signal: ctrl.signal,
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; StartTabBot/2.0)' },
      });
      return ok({ ok: resp.ok, status: resp.status, contentType: resp.headers.get('content-type') ?? '' });
    } catch (e) {
      return fail(400, (e as Error)?.name === 'AbortError' ? '拉取超时（8s）' : '无法访问该壁纸地址');
    } finally {
      clearTimeout(timer);
    }
  });

