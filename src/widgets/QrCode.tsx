import { useContext, useState } from 'react';
import { CompactWidgetContext, WidgetShell, inputStyle, subtleStyle } from './ui';

export function QrCode() {
  const compact = useContext(CompactWidgetContext);
  const [text, setText] = useState('');
  const value = text.trim();
  const size = compact ? 64 : 120;
  const src = value ? `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(value)}` : '';
  return (
    <WidgetShell title="二维码" extra={<span style={subtleStyle}>输入内容生成</span>}>
      <input
        style={inputStyle}
        value={text}
        placeholder="输入链接或文本"
        onChange={(e) => setText(e.target.value)}
      />
      {src ? (
        <img
          src={src}
          alt="二维码"
          width={size}
          height={size}
          style={{ alignSelf: 'center', borderRadius: 8, background: '#fff', padding: 4, maxWidth: '100%', objectFit: 'contain' }}
        />
      ) : (
        <span style={subtleStyle}>输入内容后自动生成二维码</span>
      )}
    </WidgetShell>
  );
}
