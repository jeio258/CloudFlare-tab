// 仪表盘分区（A12：总用户/今日新增/分享开启数）
import { useEffect, useState } from 'react';
import { useAuth } from '../../../store/auth';
import { get } from '../../../api/request';
import { authHdr } from './shared';

export function DashboardSection() {
  const { token } = useAuth();
  const [d, setD] = useState<{ totalUsers: number; todayUsers: number; shareUsers: number } | null>(null);

  useEffect(() => {
    (async () => {
      const resp = await get<typeof d>('/api/console/dashboard', authHdr(token));
      if (resp.code === 200 && resp.data) setD(resp.data);
    })();
  }, [token]);

  const items = [
    { label: '总用户数', value: d?.totalUsers },
    { label: '今日新增', value: d?.todayUsers },
    { label: '分享开启', value: d?.shareUsers },
  ];
  return (
    <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
      {items.map((it) => (
        <div key={it.label} className="glass rounded-2xl px-3 py-3 sm:px-4">
          <div className="text-[11px] fg-faint">{it.label}</div>
          <div className="mt-1 text-xl font-semibold fg sm:text-2xl">{it.value ?? '-'}</div>
        </div>
      ))}
    </div>
  );
}
