import { useCallback, useEffect, useRef, useState } from 'react';
import { readJson, writeJson } from '../lib/storage';

export type RemoteSource = 'remote' | 'cache' | 'fallback';

export interface RemoteState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  source: RemoteSource;
  reload: () => void;
}

/**
 * 小组件取数统一状态机：
 * 1) 先用本地缓存即时渲染（有缓存则 source=cache）；
 * 2) 后台请求成功 → 更新并写缓存（source=remote）；
 * 3) 请求失败 → 保留缓存；无缓存则用 fallback（source=fallback），并记录 error。
 * 卸载后不再写状态；reload 可手动重试。
 */
export function useRemote<T>(
  key: string,
  load: () => Promise<T>,
  fallback?: T | (() => T)
): RemoteState<T> {
  const cacheRef = useRef<T | null>(null);
  if (cacheRef.current === null) cacheRef.current = readJson<T | null>(key, null);

  const resolveFallback = () => (typeof fallback === 'function' ? (fallback as () => T)() : fallback ?? null);
  const initial = cacheRef.current ?? resolveFallback();

  const [data, setData] = useState<T | null>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<RemoteSource>(cacheRef.current ? 'cache' : 'fallback');
  const [tick, setTick] = useState(0);

  const loadRef = useRef(load);
  loadRef.current = load;
  const fallbackRef = useRef(fallback);
  fallbackRef.current = fallback;

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    loadRef.current()
      .then((next) => {
        if (!alive) return;
        setData(next);
        setSource('remote');
        writeJson(key, next);
      })
      .catch((e: unknown) => {
        if (!alive) return;
        setError((e as Error)?.message ?? '加载失败');
        const cached = readJson<T | null>(key, null);
        if (cached) {
          setData(cached);
          setSource('cache');
        } else {
          const fb = fallbackRef.current;
          setData(typeof fb === 'function' ? (fb as () => T)() : fb ?? null);
          setSource('fallback');
        }
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [key, tick]);

  const reload = useCallback(() => setTick((n) => n + 1), []);
  return { data, loading, error, source, reload };
}
