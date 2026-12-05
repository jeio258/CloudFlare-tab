import { getToken, notifyExpired } from './session';

export interface ApiResult<T = unknown> {
  code: number;
  msg?: string;
  data: T;
}

// 统一请求入口：注入 token、统一 JSON/错误/401 处理；外部 API 仍可直接 fetch
/** 默认超时：隧道/弱网下避免请求无限挂起，超时给出明确提示 */
const TIMEOUT_MS = 10_000;

export async function request<T = unknown>(path: string, init: RequestInit = {}): Promise<ApiResult<T>> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string> | undefined) };
  if (init.body) headers['content-type'] = 'application/json';
  const token = getToken();
  if (token) headers.authorization = token;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  let resp: Response;
  try {
    resp = await fetch(path, { ...init, headers, signal: init.signal ?? ctrl.signal });
  } catch (e) {
    return {
      code: -1,
      msg: (e as Error)?.name === 'AbortError' ? '请求超时，请稍后重试' : '网络异常，请稍后再试',
      data: null as T,
    };
  } finally {
    clearTimeout(timer);
  }

  const payload = (await resp.json().catch(() => null)) as ApiResult<T> | null;
  if (!payload) return { code: resp.status || -1, msg: `响应异常（${resp.status}）`, data: null as T };
  if (payload.code === 401) notifyExpired();
  return payload;
}

export const get = <T = unknown>(path: string) => request<T>(path, { method: 'GET' });
export const post = <T = unknown>(path: string, body?: unknown, method: 'POST' | 'PUT' = 'POST') =>
  request<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });

