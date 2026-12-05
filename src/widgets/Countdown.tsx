import { useEffect, useState } from 'react';
import { WidgetShell, ErrorText, buttonStyle, inputStyle, rowStyle, subtleStyle } from './ui';
import { readJson, writeJson } from '../lib/storage';

const STORAGE_KEY = 'countdown';

interface CountdownData {
  title: string;
  date: string;
}

function readCountdown(): CountdownData | null {
  const parsed = readJson<Record<string, unknown> | null>(STORAGE_KEY, null);
  if (!parsed || typeof parsed !== 'object') return null;
  const { title, date } = parsed;
  if (typeof title !== 'string' || typeof date !== 'string' || !date) return null;
  return { title, date };
}

function daysUntil(dateText: string): number | null {
  const [year, month, day] = dateText.split('-').map(Number);
  if (!year || !month || !day) return null;
  const target = new Date(year, month - 1, day);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function Countdown() {
  const saved = readCountdown();
  const [data, setData] = useState<CountdownData | null>(saved);
  const [editing, setEditing] = useState(saved === null);
  const [title, setTitle] = useState(saved?.title ?? '');
  const [date, setDate] = useState(saved?.date ?? '');

  useEffect(() => {
    // 存储不可用时静默降级为内存状态
    writeJson(STORAGE_KEY, data);
  }, [data]);

  const save = () => {
    if (!title.trim() || !date) return;
    setData({ title: title.trim(), date });
    setEditing(false);
  };

  const days = data ? daysUntil(data.date) : null;

  return (
    <WidgetShell
      title="倒计时"
      extra={
        !editing && data ? (
          <button type="button" style={buttonStyle} onClick={() => setEditing(true)}>
            编辑
          </button>
        ) : null
      }
    >
      {editing ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <input
            style={inputStyle}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="事件标题"
          />
          <div style={rowStyle}>
            <input
              type="date"
              style={inputStyle}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
            <button
              type="button"
              style={buttonStyle}
              onClick={save}
              disabled={!title.trim() || !date}
            >
              保存
            </button>
          </div>
        </div>
      ) : data ? (
        <>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{data.title}</div>
          {days === null ? (
            <ErrorText>日期格式有误</ErrorText>
          ) : (
            <>
              <div style={{ fontSize: 14, fontWeight: 600, lineHeight: '20px' }}>
                {days >= 0 ? days : Math.abs(days)}
                <span style={{ fontSize: 13, fontWeight: 400, marginLeft: 4 }}>天</span>
              </div>
              <div style={subtleStyle}>
                {days > 0
                  ? `距离 ${data.date} 还有 ${days} 天`
                  : days === 0
                    ? `就是今天 · ${data.date}`
                    : `已过去 ${Math.abs(days)} 天 · ${data.date}`}
              </div>
            </>
          )}
        </>
      ) : (
        <span style={subtleStyle}>还没有设置倒计时</span>
      )}
    </WidgetShell>
  );
}
