import { enc, fail, ok, parseJson, type Ctx } from '../lib/http';
import { withUser } from '../lib/auth';

const MAX_SNAPSHOT = 262144;
/** 分享码：出现在 /s/:code 路径里，必须是可做路径段的字符集 */
const SHARE_CODE_RE = /^[\w-]{4,32}$/;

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
    const requested = String(b.code ?? '').trim();
    if (requested && !SHARE_CODE_RE.test(requested)) {
      return fail(400, '分享码需 4-32 位字母、数字、下划线或短横线');
    }
    const taken = (code: string) =>
      ctx.env.DB.prepare('select user_id from shares where code = ? and user_id <> ?').bind(code, u.id).first();
    // 用户指定的分享码：冲突就拒绝，不静默替换；自动生成才允许重试
    let code = requested;
    if (code) {
      if (await taken(code)) return fail(400, '分享码已被占用，请换一个');
    } else {
      code = crypto.randomUUID().slice(0, 8);
      for (let i = 0; i < 5 && (await taken(code)); i += 1) code = crypto.randomUUID().slice(0, 8);
      if (await taken(code)) return fail(400, '分享码生成失败，请重试');
    }

    try {
      await ctx.env.DB.prepare(
        `insert into shares (user_id,code,title,description,keywords,say,enabled,created_at) values (?,?,?,?,?,?,1,?)
         on conflict(user_id) do update set enabled=1, code=excluded.code, title=excluded.title,
         description=excluded.description, keywords=excluded.keywords, say=excluded.say`
      ).bind(u.id, code, String(b.title ?? ''), String(b.description ?? ''), String(b.keywords ?? ''), String(b.say ?? ''), new Date().toISOString()).run();
    } catch (e) {
      // 校验与写入之间被其他用户抢走同一分享码时，返回业务错误而不是 500
      if (/UNIQUE/i.test(String((e as Error)?.message))) return fail(400, '分享码已被占用，请换一个');
      throw e;
    }
    return ok({ shareCode: code });
  });

export const disableShare = (ctx: Ctx) =>
  withUser(ctx, async (u) => {
    await ctx.env.DB.prepare('update shares set enabled = 0 where user_id = ?').bind(u.id).run();
    return ok(null);
  });
