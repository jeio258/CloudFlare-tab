import { fail, listOf, ok, type Ctx } from '../lib/http';
import { requireAdmin } from '../lib/auth';

import { TABLES, type TableSpec } from '../../src/shared/tables';

const CRUD: Record<string, TableSpec> = TABLES;

export async function crudList(ctx: Ctx) {
  const admin = await requireAdmin(ctx);
  if (!admin) return fail(403, '无权限');
  const table = String(ctx.url.searchParams.get('table') ?? '');
  const spec = CRUD[table];
  if (!spec) return fail(400, '未知表');
  const kw = (ctx.url.searchParams.get('keyword') ?? '').trim();
  const statusRaw = ctx.url.searchParams.get('status');
  const where: string[] = [];
  const binds: unknown[] = [];
  if (kw) {
    where.push(`(${spec.cols.slice(0, 3).map((c) => `${c} like ?`).join(' or ')})`);
    binds.push(...spec.cols.slice(0, 3).map(() => `%${kw}%`));
  }
  if (spec.statusCol && statusRaw !== null && statusRaw !== '') {
    where.push(`${spec.statusCol} = ?`);
    binds.push(Number(statusRaw));
  }
  const clause = where.length ? ` where ${where.join(' and ')}` : '';
  const rows = await ctx.env.DB.prepare(`select * from ${table}${clause} order by ${spec.order} limit 200`).bind(...binds).all();
  return listOf(rows.results);
}

export async function crudAction(ctx: Ctx) {
  const admin = await requireAdmin(ctx);
  if (!admin) return fail(403, '无权限');
  const b = ctx.body;
  const table = String(b.table ?? '');
  const spec = CRUD[table];
  if (!spec) return fail(400, '未知表');
  const keyCol = spec.keyCol ?? 'id';
  const id = String(b.id ?? '');
  const act = String(b.action ?? '');

  if (act === 'add') {
    if (keyCol !== 'id') return fail(400, '该表不支持新增');
    const now = new Date().toISOString();
    const cols = [...spec.cols, 'id', spec.updatedCol ?? 'created_at'];
    const vals = [
      ...spec.cols.map((c) => (c === 'sort' ? Number(b[c] ?? 0) || 0 : b[c] ?? '')),
      crypto.randomUUID(),
      now,
    ];
    if (spec.statusCol) {
      cols.push(spec.statusCol);
      vals.push(Number(b[spec.statusCol] ?? 0));
    }
    await ctx.env.DB.prepare(`insert into ${table} (${cols.join(',')}) values (${cols.map(() => '?').join(',')})`).bind(...vals).run();
    return ok(null);
  }
  if (!id) return fail(400, '参数错误');

  if (act === 'update') {
    const present = spec.cols.filter((c) => c in b);
    if (!present.length) return fail(400, '没有可更新的字段');
    const now = new Date().toISOString();
    const set = [...present.map((c) => `${c} = ?`), ...(spec.updatedCol ? [`${spec.updatedCol} = ?`] : [])].join(', ');
    const vals = [...present.map((c) => b[c] ?? ''), ...(spec.updatedCol ? [now] : [])];
    await ctx.env.DB.prepare(`update ${table} set ${set} where ${keyCol} = ?`).bind(...vals, id).run();
    return ok(null);
  }
  if (act === 'delete') {
    await ctx.env.DB.prepare(`delete from ${table} where ${keyCol} = ?`).bind(id).run();
    return ok(null);
  }
  if (act === 'setStatus' || act === 'review') {
    if (!spec.statusCol) return fail(400, '该表无状态字段');
    const value = Number(b.value ?? 0);
    if (act === 'review' ? ![1, 2].includes(value) : ![0, 1, 2].includes(value)) return fail(400, '状态值无效');
    const tail = spec.updatedCol ? `, ${spec.updatedCol} = ?` : '';
    const binds = spec.updatedCol ? [value, new Date().toISOString(), id] : [value, id];
    await ctx.env.DB.prepare(`update ${table} set ${spec.statusCol} = ?${tail} where ${keyCol} = ?`).bind(...binds).run();
    return ok(null);
  }
  if (act === 'sort') {
    const sortCol = spec.sortCol ?? 'sort';
    const direction = String(b.direction ?? '');
    if (!['up', 'down'].includes(direction)) return fail(400, '排序方向无效');
    const rows = await ctx.env.DB.prepare(
      `select ${keyCol} as key, ${sortCol} as sort from ${table} order by ${spec.order} limit 500`
    ).all<{ key: string; sort: unknown }>();
    const list = rows.results ?? [];
    const index = list.findIndex((r) => String(r.key) === id);
    if (index < 0) return fail(400, '记录不存在');
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= list.length) return fail(400, direction === 'up' ? '已经是第一条' : '已经是最后一条');

    const current = list[index];
    const neighbor = list[target];
    let currentSort: unknown = neighbor.sort;
    let neighborSort: unknown = current.sort;
    if (String(current.sort) === String(neighbor.sort)) {
      if (sortCol === 'sort') {
        if (direction === 'up') currentSort = Number(neighbor.sort ?? 0) + 1;
        else neighborSort = Number(current.sort ?? 0) + 1;
      } else {
        const bump = (v: unknown) => new Date((Date.parse(String(v)) || Date.now()) + 1000).toISOString();
        if (direction === 'up') currentSort = bump(neighbor.sort);
        else neighborSort = bump(current.sort);
      }
    }
    await ctx.env.DB.batch([
      ctx.env.DB.prepare(`update ${table} set ${sortCol} = ? where ${keyCol} = ?`).bind(currentSort, String(current.key)),
      ctx.env.DB.prepare(`update ${table} set ${sortCol} = ? where ${keyCol} = ?`).bind(neighborSort, String(neighbor.key)),
    ]);
    return ok(null);
  }
  return fail(400, '未知操作');
}
