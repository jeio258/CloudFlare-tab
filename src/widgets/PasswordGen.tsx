import { useState } from 'react';
import { WidgetShell, buttonStyle, rowStyle, subtleStyle } from './ui';

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_=+';

const randomPassword = (length = 16) => {
  const values = new Uint32Array(length);
  crypto.getRandomValues(values);
  return Array.from(values, (n) => CHARS[n % CHARS.length]).join('');
};

export function PasswordGen() {
  const [value, setValue] = useState(() => randomPassword());
  const [copied, setCopied] = useState(false);

  const copy = () => {
    if (!value) return;
    void navigator.clipboard?.writeText(value).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    }).catch(() => {});
  };

  return (
    <WidgetShell title="随机密码" extra={<span style={subtleStyle}>16 位强密码</span>}>
      <div style={{
        fontFamily: 'ui-monospace,SFMono-Regular,Menlo,monospace', fontSize: 12, lineHeight: 1.5,
        wordBreak: 'break-all', padding: '6px 8px', borderRadius: 8, background: 'rgb(17 24 39 / 5%)',
        minHeight: 32,
      }}>
        {value}
      </div>
      <div style={rowStyle}>
        <button type="button" style={buttonStyle} onClick={() => { setValue(randomPassword()); setCopied(false); }}>生成</button>
        <button type="button" style={buttonStyle} onClick={copy}>{copied ? '已复制' : '复制'}</button>
      </div>
    </WidgetShell>
  );
}
