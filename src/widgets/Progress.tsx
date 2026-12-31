import { useEffect, useState } from 'react';
import { WidgetShell, subtleStyle } from './ui';

const clampPct = (v: number) => Math.min(100, Math.max(0, v));

export function Progress() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const year = now.getFullYear();
  const month = now.getMonth();
  const startOfYear = new Date(year, 0, 1).getTime();
  const endOfYear = new Date(year + 1, 0, 1).getTime();
  const yearPct = clampPct(((now.getTime() - startOfYear) / (endOfYear - startOfYear)) * 100);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthPct = clampPct(((now.getDate() - 1 + now.getHours() / 24) / daysInMonth) * 100);
  const weekDay = (now.getDay() + 6) % 7;
  const weekPct = clampPct(((weekDay + now.getHours() / 24 + now.getMinutes() / 1440) / 7) * 100);
  const bars = [
    { label: `${year} 年`, value: yearPct },
    { label: `${month + 1} 月`, value: monthPct },
    { label: '本周', value: weekPct },
  ];

  return (
    <WidgetShell title="时间进度" extra={<span style={subtleStyle}>{yearPct.toFixed(1)}%</span>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {bars.map((bar) => (
          <div key={bar.label}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, lineHeight: '14px' }}>
              <span>{bar.label}</span>
              <span style={{ opacity: 0.65, fontVariantNumeric: 'tabular-nums' }}>{bar.value.toFixed(1)}%</span>
            </div>
            <div style={{ height: 5, borderRadius: 999, background: '#e8eef7', overflow: 'hidden', marginTop: 2 }}>
              <div style={{ height: '100%', width: `${bar.value}%`, borderRadius: 999, background: 'var(--accent)' }} />
            </div>
          </div>
        ))}
      </div>
    </WidgetShell>
  );
}
