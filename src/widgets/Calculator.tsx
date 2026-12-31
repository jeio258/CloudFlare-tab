import { useState } from 'react';
import { WidgetShell, buttonStyle, inputStyle, rowStyle } from './ui';

/** 简单四则运算解析（不使用 eval；支持 + - * / ( ) 小数与百分号） */
function evaluate(expression: string): string {
  const expr = expression.replace(/\s+/g, '');
  if (!expr) return '';
  if (!/^[0-9+\-*/().%]+$/.test(expr)) throw new Error('invalid');
  let index = 0;
  const peek = () => expr[index] ?? '';
  const parseExpr = (): number => {
    let value = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = expr[index++];
      const rhs = parseTerm();
      value = op === '+' ? value + rhs : value - rhs;
    }
    return value;
  };
  const parseTerm = (): number => {
    let value = parseFactor();
    while (peek() === '*' || peek() === '/') {
      const op = expr[index++];
      const rhs = parseFactor();
      if (op === '/' && rhs === 0) throw new Error('divide by zero');
      value = op === '*' ? value * rhs : value / rhs;
    }
    return value;
  };
  const parseFactor = (): number => {
    if (peek() === '-') { index += 1; return -parseFactor(); }
    if (peek() === '+') { index += 1; return parseFactor(); }
    let value = parsePrimary();
    while (peek() === '%') { index += 1; value /= 100; }
    return value;
  };
  const parsePrimary = (): number => {
    if (peek() === '(') {
      index += 1;
      const value = parseExpr();
      if (peek() !== ')') throw new Error('unclosed');
      index += 1;
      return value;
    }
    const start = index;
    while (/[0-9.]/.test(peek())) index += 1;
    if (start === index) throw new Error('number expected');
    const value = Number(expr.slice(start, index));
    if (!Number.isFinite(value)) throw new Error('invalid number');
    return value;
  };
  const result = parseExpr();
  if (index !== expr.length || !Number.isFinite(result)) throw new Error('invalid');
  return String(Number(result.toFixed(10)));
}

export function Calculator() {
  const [expr, setExpr] = useState('');
  let result = '';
  let invalid = false;
  if (expr.trim()) {
    try { result = evaluate(expr); } catch { invalid = true; }
  }
  return (
    <WidgetShell
      title="计算器"
      extra={<button type="button" style={buttonStyle} onClick={() => setExpr('')}>清空</button>}
    >
      <div style={rowStyle}>
        <input
          style={inputStyle}
          value={expr}
          placeholder="如 (12+8)*3"
          inputMode="decimal"
          onChange={(e) => setExpr(e.target.value)}
        />
      </div>
      <div style={{ fontSize: 18, fontWeight: 700, lineHeight: '22px', fontVariantNumeric: 'tabular-nums' }}>
        {expr.trim() ? (invalid ? '表达式有误' : `= ${result}`) : <span style={{ fontSize: 12, fontWeight: 400, opacity: 0.55 }}>输入算式后自动计算</span>}
      </div>
    </WidgetShell>
  );
}
