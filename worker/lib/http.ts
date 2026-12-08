export interface Env {
  DB: D1Database;
  JWT_SECRET: string;
  /** 可选：PBKDF2 迭代次数（免费版默认 20000，付费版可调高） */
  PBKDF2_ITERATIONS?: string;
  MAIL_API_KEY?: string;
  MAIL_FROM?: string;
}

export const enc = new TextEncoder();
export const uid = () => crypto.randomUUID();

/** 响应封装：只有 ok/fail 两个出口，不向外暴露裸 json */
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json;charset=utf-8', 'cache-control': 'no-store' },
  });
export const ok = (data: unknown, msg = 'ok') => json(200, { code: 200, msg, data });
export const fail = (code: number, msg: string, http = 200) => json(http, { code, msg, data: null });

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const j = await req.json();
    return j && typeof j === 'object' ? (j as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** JSON 解析兜底：坏数据返回 fallback，调用方不再各自 try/catch */
export function parseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** 列表信封：所有 list 接口返回同一形状 */
export const listOf = <T>(results: T[] | undefined) => ok({ list: results ?? [], total: results?.length ?? 0 });

export interface Ctx {
  req: Request;
  env: Env;
  url: URL;
  path: string;
  body: Record<string, unknown>;
}
