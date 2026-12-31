import { useEffect, useState } from 'react';
import { WidgetShell, buttonStyle, rowStyle, subtleStyle } from './ui';

const WORK_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

interface PomodoroState { mode: 'work' | 'break'; left: number; running: boolean }

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export function Pomodoro() {
  const [state, setState] = useState<PomodoroState>({ mode: 'work', left: WORK_SECONDS, running: false });

  useEffect(() => {
    if (!state.running) return;
    const timer = window.setInterval(() => {
      setState((prev) => {
        if (prev.left > 1) return { ...prev, left: prev.left - 1 };
        const nextMode = prev.mode === 'work' ? 'break' : 'work';
        return { mode: nextMode, left: nextMode === 'work' ? WORK_SECONDS : BREAK_SECONDS, running: false };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [state.running]);

  const toggle = () => setState((prev) => ({ ...prev, running: !prev.running }));
  const reset = () => setState({ mode: 'work', left: WORK_SECONDS, running: false });
  const skip = () => setState((prev) => {
    const nextMode = prev.mode === 'work' ? 'break' : 'work';
    return { mode: nextMode, left: nextMode === 'work' ? WORK_SECONDS : BREAK_SECONDS, running: false };
  });

  return (
    <WidgetShell
      title="番茄钟"
      extra={<span style={subtleStyle}>{state.running ? (state.mode === 'work' ? '专注中' : '休息中') : (state.mode === 'work' ? '专注' : '休息')}</span>}
    >
      <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-.02em', fontVariantNumeric: 'tabular-nums', lineHeight: '26px' }}>
        {formatTime(state.left)}
      </div>
      <div style={{ height: 4, borderRadius: 999, background: '#e8eef7', overflow: 'hidden' }}>
        <div style={{
          height: '100%', borderRadius: 999, background: state.mode === 'work' ? 'var(--accent)' : '#34b37e',
          width: `${Math.min(100, (state.left / (state.mode === 'work' ? WORK_SECONDS : BREAK_SECONDS)) * 100)}%`,
          transition: 'width .3s linear',
        }} />
      </div>
      <div style={rowStyle}>
        <button type="button" style={buttonStyle} onClick={toggle}>{state.running ? '暂停' : '开始'}</button>
        <button type="button" style={buttonStyle} onClick={reset}>重置</button>
        <button type="button" style={buttonStyle} onClick={skip}>切换</button>
      </div>
    </WidgetShell>
  );
}
