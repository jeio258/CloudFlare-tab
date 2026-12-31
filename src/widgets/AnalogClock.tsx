import { useContext, useEffect, useState } from 'react';
import { CompactWidgetContext, WidgetShell, subtleStyle } from './ui';

export function AnalogClock() {
  const compact = useContext(CompactWidgetContext);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const seconds = now.getSeconds();
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;
  const size = compact ? 68 : 112;
  const digital = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return (
    <WidgetShell title="模拟时钟" extra={<span style={subtleStyle}>{digital}</span>}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, minHeight: 0 }}>
        <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={`模拟时钟 ${digital}`}>
          <circle cx="60" cy="60" r="56" fill="#fff" stroke="#e5ebf3" strokeWidth="2" />
          {Array.from({ length: 12 }, (_, i) => (
            <line
              key={i}
              x1="60" y1="10" x2="60" y2={i % 3 === 0 ? '17' : '14'}
              stroke={i % 3 === 0 ? '#7b8ba3' : '#c6d0de'}
              strokeWidth={i % 3 === 0 ? 2 : 1}
              transform={`rotate(${i * 30} 60 60)`}
            />
          ))}
          <line x1="60" y1="60" x2="60" y2="34" stroke="#1f2937" strokeWidth="4" strokeLinecap="round" transform={`rotate(${hours * 30} 60 60)`} />
          <line x1="60" y1="60" x2="60" y2="24" stroke="#1f2937" strokeWidth="2.6" strokeLinecap="round" transform={`rotate(${minutes * 6} 60 60)`} />
          <line x1="60" y1="68" x2="60" y2="18" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="round" transform={`rotate(${seconds * 6} 60 60)`} />
          <circle cx="60" cy="60" r="3.5" fill="#1f2937" />
        </svg>
      </div>
    </WidgetShell>
  );
}
