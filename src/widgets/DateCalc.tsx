import { useState } from 'react';
import { WidgetShell, inputStyle, rowStyle, subtleStyle } from './ui';

const toDateText = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const startOfDay = (text: string) => {
  const [y, m, d] = text.split('-').map(Number);
  return y && m && d ? Date.UTC(y, m - 1, d) : null;
};

export function DateCalc() {
  const today = toDateText(new Date());
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const a = startOfDay(start);
  const b = startOfDay(end);
  const diff = a !== null && b !== null ? Math.round((b - a) / 86_400_000) : null;

  return (
    <WidgetShell title="日期计算" extra={<span style={subtleStyle}>{diff === null ? '—' : `${Math.abs(diff)} 天`}</span>}>
      <div style={rowStyle}>
        <input type="date" style={inputStyle} value={start} onChange={(e) => setStart(e.target.value)} aria-label="开始日期" />
      </div>
      <div style={rowStyle}>
        <input type="date" style={inputStyle} value={end} onChange={(e) => setEnd(e.target.value)} aria-label="结束日期" />
      </div>
      <div style={{ fontSize: 13, fontWeight: 600 }}>
        {diff === null ? <span style={subtleStyle}>请选择两个日期</span> : diff === 0 ? '同一天' : `相差 ${Math.abs(diff)} 天${diff < 0 ? '（结束早于开始）' : ''}`}
      </div>
    </WidgetShell>
  );
}
