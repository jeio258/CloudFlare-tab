import { useContext, useEffect, useState } from 'react';
import { CompactWidgetContext, WidgetShell, rowStyle, subtleStyle } from './ui';

const CITIES = [
  { name: '北京', tz: 'Asia/Shanghai' },
  { name: '东京', tz: 'Asia/Tokyo' },
  { name: '伦敦', tz: 'Europe/London' },
  { name: '纽约', tz: 'America/New_York' },
  { name: '洛杉矶', tz: 'America/Los_Angeles' },
  { name: '悉尼', tz: 'Australia/Sydney' },
];

const timeOf = (date: Date, tz: string) => {
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }).format(date);
  } catch {
    return '--:--:--';
  }
};

export function WorldClock() {
  const compact = useContext(CompactWidgetContext);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const list = compact ? CITIES.slice(0, 3) : CITIES;
  return (
    <WidgetShell title="世界时钟" extra={<span style={subtleStyle}>{timeOf(now, 'Asia/Shanghai').slice(0, 5)}</span>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {list.map((city) => (
          <div key={city.name} style={{ ...rowStyle, justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12 }}>{city.name}</span>
            <span style={{ fontSize: 12, fontVariantNumeric: 'tabular-nums', opacity: 0.78 }}>{timeOf(now, city.tz)}</span>
          </div>
        ))}
      </div>
    </WidgetShell>
  );
}
