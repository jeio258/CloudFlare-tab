import { useState } from 'react';
import { WidgetShell, inputStyle, rowStyle, subtleStyle } from './ui';

type Category = 'length' | 'weight' | 'data' | 'temp';
const UNITS: Record<Category, { label: string; units: Record<string, number> }> = {
  length: { label: '长度', units: { m: 1, km: 1000, cm: 0.01, mi: 1609.344, ft: 0.3048 } },
  weight: { label: '重量', units: { kg: 1, g: 0.001, lb: 0.45359237, oz: 0.0283495 } },
  data: { label: '数据', units: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824 } },
  temp: { label: '温度', units: { '°C': 1, '°F': 1, K: 1 } },
};

function convert(category: Category, value: number, from: string, to: string): number {
  if (category === 'temp') {
    const c = from === '°C' ? value : from === '°F' ? (value - 32) * 5 / 9 : value - 273.15;
    return to === '°C' ? c : to === '°F' ? c * 9 / 5 + 32 : c + 273.15;
  }
  const units = UNITS[category].units;
  return (value * units[from]) / units[to];
}

export function UnitConvert() {
  const [category, setCategory] = useState<Category>('length');
  const [value, setValue] = useState('1');
  const [from, setFrom] = useState('m');
  const [to, setTo] = useState('km');
  const keys = Object.keys(UNITS[category].units);
  const input = Number(value);
  const result = value.trim() && Number.isFinite(input) ? convert(category, input, from, to) : null;

  const changeCategory = (next: Category) => {
    const list = Object.keys(UNITS[next].units);
    setCategory(next);
    setFrom(list[0]);
    setTo(list[1] ?? list[0]);
  };

  return (
    <WidgetShell title="单位换算" extra={<span style={subtleStyle}>{UNITS[category].label}</span>}>
      <div style={rowStyle}>
        <select style={inputStyle} value={category} onChange={(e) => changeCategory(e.target.value as Category)} aria-label="换算类别">
          {(Object.keys(UNITS) as Category[]).map((key) => <option key={key} value={key}>{UNITS[key].label}</option>)}
        </select>
        <input style={inputStyle} value={value} inputMode="decimal" onChange={(e) => setValue(e.target.value)} placeholder="数值" />
      </div>
      <div style={rowStyle}>
        <select style={inputStyle} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="源单位">
          {keys.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
        </select>
        <span style={subtleStyle}>→</span>
        <select style={inputStyle} value={to} onChange={(e) => setTo(e.target.value)} aria-label="目标单位">
          {keys.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
        </select>
      </div>
      <div style={{ fontSize: 13, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
        {result === null ? <span style={subtleStyle}>输入数值开始换算</span> : `${Number(result.toFixed(6))} ${to}`}
      </div>
    </WidgetShell>
  );
}
