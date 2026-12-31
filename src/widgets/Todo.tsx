import { useState } from 'react';
import { WidgetShell, buttonStyle, inputStyle, rowStyle, subtleStyle } from './ui';
import { readJson, writeJson } from '../lib/storage';

const STORAGE_KEY = 'todo';
const MAX_ITEMS = 100;

interface TodoItem { id: string; text: string; done: boolean }

function readTodo(): TodoItem[] {
  const raw = readJson<unknown>(STORAGE_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => ({
      id: String(item.id ?? ''),
      text: String(item.text ?? ''),
      done: Boolean(item.done),
    }))
    .filter((item) => item.id && item.text)
    .slice(0, MAX_ITEMS);
}

export function Todo() {
  const [items, setItems] = useState<TodoItem[]>(readTodo);
  const [text, setText] = useState('');

  const save = (next: TodoItem[]) => {
    setItems(next);
    writeJson(STORAGE_KEY, next);
  };

  const add = () => {
    const value = text.trim();
    if (!value) return;
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    save([{ id, text: value.slice(0, 80), done: false }, ...items].slice(0, MAX_ITEMS));
    setText('');
  };

  const toggle = (id: string) => save(items.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));
  const remove = (id: string) => save(items.filter((item) => item.id !== id));
  const pending = items.filter((item) => !item.done).length;

  return (
    <WidgetShell title="待办清单" extra={<span style={subtleStyle}>{pending} 项未完成</span>}>
      <div style={rowStyle}>
        <input
          style={inputStyle}
          value={text}
          maxLength={80}
          placeholder="添加待办…"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') add(); }}
        />
        <button type="button" style={buttonStyle} onClick={add}>添加</button>
      </div>
      {items.length === 0 ? (
        <span style={subtleStyle}>还没有待办事项</span>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minHeight: 0 }}>
          {items.map((item) => (
            <div key={item.id} style={rowStyle}>
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => toggle(item.id)}
                aria-label={`标记待办：${item.text}`}
                style={{ flex: 'none', accentColor: 'var(--accent)', cursor: 'pointer' }}
              />
              <span style={{
                flex: 1, minWidth: 0, fontSize: 12,
                textDecoration: item.done ? 'line-through' : 'none',
                opacity: item.done ? 0.55 : 1,
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
              }}>{item.text}</span>
              <button
                type="button"
                aria-label="删除待办"
                onClick={() => remove(item.id)}
                style={{ ...buttonStyle, padding: '1px 6px', fontSize: 11, lineHeight: '16px' }}
              >×</button>
            </div>
          ))}
        </div>
      )}
    </WidgetShell>
  );
}
