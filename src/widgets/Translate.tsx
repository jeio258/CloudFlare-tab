import { useState } from 'react';
import { WidgetShell, ErrorText, buttonStyle, inputStyle, subtleStyle, useFillAreaStyle } from './ui';

interface TranslateResponse {
  responseData?: { translatedText?: string };
  responseStatus?: number | string;
}

export function Translate() {
  const [text, setText] = useState('');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const fillAreaStyle = useFillAreaStyle(64);

  const translate = async () => {
    const source = text.trim();
    if (!source || loading) return;
    setLoading(true);
    setFailed(false);
    setResult('');
    try {
      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(source)}` +
          `&langpair=${encodeURIComponent('zh-CN|en')}`,
      );
      if (!res.ok) throw new Error('fetch failed');
      const json = (await res.json()) as TranslateResponse;
      const translated = json.responseData?.translatedText;
      if (typeof translated !== 'string' || translated.length === 0) throw new Error('empty');
      setResult(translated);
    } catch {
      // 失败只清结果，输入框内容（text）保留，方便直接重试
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <WidgetShell
      title="翻译"
      extra={<span style={subtleStyle}>中 → 英</span>}
    >
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="输入中文，翻译成英文"
        maxLength={500}
        spellCheck={false}
        style={{
          ...inputStyle,
          ...fillAreaStyle,
          lineHeight: 1.6,
          fontFamily: 'inherit',
        }}
      />
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          style={buttonStyle}
          onClick={() => void translate()}
          disabled={loading || !text.trim()}
        >
          {loading ? '翻译中…' : '翻译'}
        </button>
      </div>
      {loading ? (
        <span style={subtleStyle}>加载中…</span>
      ) : failed ? (
        <ErrorText>翻译失败，输入已保留，请稍后再试</ErrorText>
      ) : result ? (
        <div style={{ fontSize: 13, lineHeight: 1.7, color: 'inherit' }}>{result}</div>
      ) : null}
    </WidgetShell>
  );
}
