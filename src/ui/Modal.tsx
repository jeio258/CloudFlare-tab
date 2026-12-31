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
    <div className="ui-modal-mask" onClick={onClose}>
      <div className={`ui-modal-panel ${className}`} onClick={(e) => e.stopPropagation()} style={{ width }}>
        {title != null && <div className="ui-modal-head">{title}</div>}
        <div className="ui-modal-body">{children}</div>
        {footer != null && <div className="ui-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}
