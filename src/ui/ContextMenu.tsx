import { useEffect, useRef, useState } from 'react';

export interface MenuItem {
  key: string;
  label: string;
  danger?: boolean;
  children?: MenuItem[];
  type?: 'divider';
  onClick?: () => void;
}

interface Props {
  x: number;
  y: number;
  items: MenuItem[];
  onClose: () => void;
}

// 原生右键菜单（支持一级子菜单）：替代 antd Dropdown，避免首屏加载 antd
export function ContextMenu({ x, y, items, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [sub, setSub] = useState<{ items: MenuItem[]; top: number } | null>(null);

  useEffect(() => {
    const close = (e: Event) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('pointerdown', close, true);
    document.addEventListener('keydown', esc);
    window.addEventListener('scroll', onClose, true);
    return () => {
      document.removeEventListener('pointerdown', close, true);
      document.removeEventListener('keydown', esc);
      window.removeEventListener('scroll', onClose, true);
    };
  }, [onClose]);

  const left = Math.min(x, window.innerWidth - 200);
  const top = Math.min(y, window.innerHeight - 40);

  return (
    <div ref={ref} style={{ position: 'fixed', left, top, zIndex: 1000 }}>
      <div className="ui-menu">
        {items.map((it) =>
          it.type === 'divider' ? (
            <div key={it.key} className="ui-menu-sep" />
          ) : (
            <div
              key={it.key}
              className={`ui-menu-item${it.danger ? ' danger' : ''}`}
              onClick={() => {
                if (it.children?.length) return;
                it.onClick?.();
                onClose();
              }}
              onMouseEnter={(e) => {
                if (it.children?.length) {
                  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  setSub({ items: it.children, top: r.top });
                } else setSub(null);
              }}
            >
              <span>{it.label}</span>
              {it.children?.length ? <span className="ui-menu-arrow">›</span> : null}
            </div>
          )
        )}
      </div>
      {sub && (
        <div className="ui-submenu" style={{ left: left + 168, top: Math.min(sub.top, window.innerHeight - 40) }}>
          <div className="ui-menu">
            {sub.items.map((it) => (
              <div
                key={it.key}
                className="ui-menu-item"
                onClick={() => { it.onClick?.(); onClose(); }}
              >{it.label}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
