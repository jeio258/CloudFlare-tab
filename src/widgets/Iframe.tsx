import { useEffect, useState } from 'react';
import { WidgetShell, ErrorText, buttonStyle, inputStyle, rowStyle, useFillAreaStyle } from './ui';
import { readRaw, writeRaw } from '../lib/storage';

const STORAGE_KEY = 'iframe';

const readUrl = () => readRaw(STORAGE_KEY) ?? '';

function normalize(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function Iframe() {
  const [url, setUrl] = useState<string>(readUrl);
  const [draft, setDraft] = useState<string>(readUrl);
  const [invalid, setInvalid] = useState(false);
  const fillAreaStyle = useFillAreaStyle(220);

  useEffect(() => {
    try {
      writeRaw(STORAGE_KEY, url || null);
    } catch {
      // 存储不可用时忽略
    }
  }, [url]);

  const load = () => {
    const next = normalize(draft);
    if (!next) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setUrl(next);
  };

  const clear = () => {
    setInvalid(false);
    setDraft('');
    setUrl('');
  };

  return (
    <WidgetShell
      title="网页"
      extra={
        url ? (
          <button type="button" style={buttonStyle} onClick={clear}>
            清除
          </button>
        ) : null
      }
    >
      <div style={rowStyle}>
        <input
          style={inputStyle}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="输入网址，如 example.com"
          onKeyDown={(event) => {
            if (event.key === 'Enter') load();
          }}
        />
        <button type="button" style={buttonStyle} onClick={load}>
          打开
        </button>
      </div>
      {invalid && <ErrorText>请输入有效的网址</ErrorText>}
      {url && (
        <iframe
          key={url}
          src={url}
          title="嵌入网页"
          style={{
            width: '100%',
            ...fillAreaStyle,
            border: 0,
            borderRadius: 8,
            background: '#f7f8fa',
          }}
        />
      )}
    </WidgetShell>
  );
}
