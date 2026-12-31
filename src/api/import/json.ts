/** 旧版/外部数据解析共用的 JSON 工具 */

export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** 逐层解开被字符串化的 JSON（旧版 localStorage / persist 快照常见多层编码） */
export function decodeJson(value: unknown): unknown {
  let cur = value;
  for (let i = 0; i < 6 && typeof cur === 'string'; i += 1) {
    const t = cur.trim();
    if (!t.startsWith('{') && !t.startsWith('[') && !t.startsWith('"')) break;
    try { cur = JSON.parse(t); } catch { return cur; }
  }
  return cur;
}
