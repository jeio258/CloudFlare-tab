import { useCallback, useEffect, useRef, useState } from 'react';
import type { ConsolePage } from './menus';
import { isSettingsPage, isReviewPage } from './meta';
import { API } from './api';
import { get } from '../api/client';
import { toast } from '../ui/toast';

type Row = Record<string, unknown>;

export interface ConsoleData {
  stats: Record<string, number> | null;
  rows: Row[];
  cfg: Record<string, unknown>;
  loading: boolean;
}

const EMPTY: ConsoleData = { stats: null, rows: [], cfg: {}, loading: false };

/** 按页面模式统一取数：统计 / 列表 / 通用 CRUD / 配置 */
export function useConsoleData(page: ConsolePage, keyword: string, reviewStatus: string) {
  const [data, setData] = useState<ConsoleData>(EMPTY);
  const setCfg = useCallback((cfg: Record<string, unknown>) => setData((d) => ({ ...d, cfg })), []);

  const reload = useCallback(async () => {
    setData((d) => ({ ...d, loading: true }));
    const finish = (patch: Partial<ConsoleData>) => setData((d) => ({ ...d, ...patch, loading: false }));

    /** 统一列表取数：失败提示 + 空列表兜底只写一次 */
    const list = async (path: string, fail: string) => {
      const r = await get<{ list: Row[] }>(path);
      if (r.code !== 200) toast.error(r.msg ?? fail);
      finish({ rows: r.code === 200 ? r.data.list : [] });
    };

    try {
      switch (page.mode) {
        case 'stats': {
          const r = await get<Record<string, number>>(API.stats);
          if (r.code !== 200) toast.error(r.msg ?? '统计加载失败');
          finish({ stats: r.code === 200 ? r.data : null });
          return;
        }
        case 'users': return void await list(`${API.users}${keyword ? `?keyword=${encodeURIComponent(keyword)}` : ''}`, '用户列表加载失败');
        case 'notice': return void await list(API.notices, '公告列表加载失败');
        case 'defaultData': return void await list(API.defaultData, '默认数据加载失败');
        case 'crud': {
          const q = new URLSearchParams({ table: page.table ?? '' });
          if (keyword) q.set('keyword', keyword);
          if (isReviewPage(page.key) && reviewStatus) q.set('status', reviewStatus);
          return void await list(`${API.crud}?${q.toString()}`, '列表加载失败');
        }
        default: {
          if (!isSettingsPage(page.key)) return finish({});
          const r = await get<Record<string, unknown>>(`${API.settings}?key=${page.key}`);
          if (r.code !== 200) toast.error(r.msg ?? '配置加载失败');
          finish({ cfg: r.code === 200 ? (r.data ?? {}) : {} });
        }
      }
    } catch {
      toast.error('网络异常，加载失败');
      finish({ rows: [], stats: null });
    }
  }, [page.mode, page.table, page.key, keyword, reviewStatus]);

  // 同一页面刷新时保留旧行（只叠加 loading）；切到别的页面则清空，避免错列显示
  const lastKey = useRef('');
  useEffect(() => {
    const same = lastKey.current === page.key;
    lastKey.current = page.key;
    setData((d) => ({ ...d, loading: true, rows: same ? d.rows : [] }));
    void reload();
  }, [reload, page.key]);

  return { ...data, setCfg, reload };
}
