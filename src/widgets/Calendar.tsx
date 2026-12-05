import { WidgetShell, subtleStyle } from './ui';
import { lunarParts } from '../features/lunar';

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];

export function Calendar() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();

  const firstWeekday = new Date(year, month, 1).getDay();
  const leading = (firstWeekday + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<number | null> = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <WidgetShell title="日历" extra={<span style={subtleStyle}>{year} 年 {month + 1} 月</span>}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 2 }}>
        {WEEKDAYS.map((day) => (
          <div key={day} style={{ ...subtleStyle, textAlign: 'center', fontSize: 12 }}>
            {day}
          </div>
        ))}
        {cells.map((day, index) => {
          if (day === null) return <div key={`blank-${index}`} />;
          const isToday = day === today;
          return (
            <div
              key={day}
              title={lunarParts(new Date(year, month, day)).monthDay}
              style={{
                textAlign: 'center',
                fontSize: 12,
                lineHeight: '22px',
                borderRadius: 6,
                background: isToday ? '#2f5bd8' : 'transparent',
                color: isToday ? '#fff' : 'inherit',
                fontWeight: isToday ? 600 : 400,
              }}
            >
              {day}
            </div>
          );
        })}
      </div>
    </WidgetShell>
  );
}
