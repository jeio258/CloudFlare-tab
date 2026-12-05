import { enc, fail, ok, parseJson, type Ctx } from '../lib/http';
import { toUserInfo, withUser } from '../lib/auth';

const MAX_SNAPSHOT = 262144;

export const push = (ctx: Ctx) =>
  withUser(ctx, async (u) => {
    const { data } = ctx.body;
    if (data === undefined || data === null) return fail(400, '参数错误');
    const payload = JSON.stringify(data);
    if (enc.encode(payload).length > MAX_SNAPSHOT) return fail(400, '数据过大，无法保存');

    const ts = Number(ctx.body.timestamp) || Date.now();
    const row = await ctx.env.DB.prepare('select timestamp from user_data where user_id = ?').bind(u.id).first<{ timestamp: number }>();
    const next = Math.max(ts, Number(row?.timestamp ?? 0) + 1);
    await ctx.env.DB.prepare(
      'insert into user_data (user_id,data,timestamp) values (?,?,?) on conflict(user_id) do update set data=excluded.data, timestamp=excluded.timestamp'
    ).bind(u.id, payload, next).run();
    return ok({ timestamp: next });
  });

export const pullWT = (ctx: Ctx) =>
  withUser(ctx, async (u) => {
    const row = await ctx.env.DB.prepare('select data, timestamp from user_data where user_id = ?').bind(u.id).first<{ data: string; timestamp: number }>();
    if (!row) return ok({ timestamp: 0, data: null });
    return ok({ timestamp: Number(row.timestamp), data: parseJson<unknown>(row.data, null) });
  });

export const enableShare = (ctx: Ctx) =>
  withUser(ctx, async (u) => {
    const b = ctx.body;
    let code = String(b.code ?? '').trim() || crypto.randomUUID().slice(0, 8);
    for (let i = 0; i < 5; i += 1) {
      const taken = await ctx.env.DB.prepare('select user_id from shares where code = ? and user_id <> ?').bind(code, u.id).first();
      if (!taken) break;
      code = crypto.randomUUID().slice(0, 8);
    }
    await ctx.env.DB.prepare(
      `insert into shares (user_id,code,title,description,keywords,say,enabled,created_at) values (?,?,?,?,?,?,1,?)
       on conflict(user_id) do update set enabled=1, code=excluded.code, title=excluded.title,
       description=excluded.description, keywords=excluded.keywords, say=excluded.say`
    ).bind(u.id, code, String(b.title ?? ''), String(b.description ?? ''), String(b.keywords ?? ''), String(b.say ?? ''), new Date().toISOString()).run();
    return ok({ shareCode: code });
  });

export const disableShare = (ctx: Ctx) =>
  withUser(ctx, async (u) => {
    await ctx.env.DB.prepare('update shares set enabled = 0 where user_id = ?').bind(u.id).run();
    return ok(null);
  });
