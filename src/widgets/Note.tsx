import { useEffect, useState } from 'react';
import { WidgetShell, subtleStyle, inputStyle, useFillAreaStyle } from './ui';
import { readRaw, writeRaw } from '../lib/storage';

const STORAGE_KEY = 'note';

const readNote = () => readRaw(STORAGE_KEY) ?? '';

export function Note() {
  const [text, setText] = useState(readNote);
  const [saved, setSaved] = useState(true);
  const fillAreaStyle = useFillAreaStyle(96);

  useEffect(() => {
    writeRaw(STORAGE_KEY, text);
    setSaved(true);
  }, [text]);

  return (
    <WidgetShell title="便签" extra={<span style={subtleStyle}>{saved ? '已自动保存' : '保存失败'}</span>}>
      <textarea
        value={text}
        onChange={(event) => {
          setSaved(false);
          setText(event.target.value);
        }}
        placeholder="随手记点什么…"
        spellCheck={false}
        style={{
          ...inputStyle,
          ...fillAreaStyle,
          lineHeight: 1.6,
          fontFamily: 'inherit',
        }}
      />
    </WidgetShell>
  );
}
