import { useCallback, useState } from 'react';

/** 单次异步动作的挂起态：同一时刻只允许一个动作，按钮据此显示 loading/禁用 */
export function usePending() {
  const [pending, setPending] = useState('');
  const run = useCallback(<T,>(key: string, task: () => Promise<T>): Promise<T> => {
    setPending(key);
    return task().finally(() => setPending(''));
  }, []);
  return { pending, run, busy: pending !== '' };
}
