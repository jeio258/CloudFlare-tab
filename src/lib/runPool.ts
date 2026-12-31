/**
 * 并发受限的任务池，供批量补全复用。
 * isCancelled 在每张任务开始前检查，取消后不再调度新任务，已在途任务自然收尾。
 */
export async function runPool<T>(
  items: T[],
  limit: number,
  task: (item: T) => Promise<boolean>,
  onProgress: (done: number, failed: T[]) => void,
  isCancelled: () => boolean,
): Promise<{ done: number; ok: number; failed: T[] }> {
  let next = 0;
  let done = 0;
  let ok = 0;
  const failed: T[] = [];
  const worker = async () => {
    while (!isCancelled()) {
      const i = next++;
      if (i >= items.length) return;
      let success = false;
      try { success = await task(items[i]); } catch { success = false; }
      done += 1;
      if (success) ok += 1;
      else failed.push(items[i]);
      onProgress(done, [...failed]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return { done, ok, failed };
}
