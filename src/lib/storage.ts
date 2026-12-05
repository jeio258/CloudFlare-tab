/** 本地存储统一入口：统一前缀、统一 try/catch（隐私模式降级为内存/默认值） */
const PREFIX = 'gotab2:';

export const readRaw = (key: string): string | null => {
  try { return localStorage.getItem(PREFIX + key); } catch { return null; }
};
export const writeRaw = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, value);
  } catch { /* 隐私模式忽略 */ }
};
export const readJson = <T>(key: string, fallback: T): T => {
  const raw = readRaw(key);
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
};
export const writeJson = (key: string, value: unknown) => writeRaw(key, JSON.stringify(value));
