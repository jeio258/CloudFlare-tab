// 原生弹窗：替代 antd Modal，供首页路径使用（避免首屏加载 antd）
import type { ReactNode } from 'react';

interface Props {
  open: boolean;
  title?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  width?: number | string;
  className?: string;
}

export function Modal({ open, title, children, footer, onClose, width = 520, className = '' }: Props) {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 1050, background: 'rgb(0 0 0 / 45%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div
        className={className}
        onClick={(e) => e.stopPropagation()}
        style={{ background: 'var(--panel-bg)', color: 'var(--panel-fg)', borderRadius: 12, width, maxWidth: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 12px 40px rgb(0 0 0 / 24%)' }}
      >
        {title != null && (
          <div style={{ padding: '14px 16px', borderBottom: '1px solid rgba(0,0,0,.06)', fontSize: 15, fontWeight: 600, color: 'rgba(0,0,0,.88)' }}>
            {title}
          </div>
        )}
        <div style={{ padding: 16, overflow: 'auto' }}>{children}</div>
        {footer != null && (
          <div style={{ padding: '10px 16px', borderTop: '1px solid rgba(0,0,0,.06)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
