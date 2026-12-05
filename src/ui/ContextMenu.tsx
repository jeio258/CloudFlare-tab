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

  const style: React.CSSProperties = {
    position: 'fixed',
    left: Math.min(x, window.innerWidth - 200),
    top: Math.min(y, window.innerHeight - 40),
    zIndex: 1000,
  };

  return (
    <div ref={ref} style={style}>
      <div style={{ background: 'var(--panel-bg)', color: 'var(--panel-fg)', borderRadius: 8, boxShadow: '0 6px 24px rgb(0 0 0 / 16%)', padding: 4, minWidth: 160 }}>
        {items.map((it) =>
          it.type === 'divider' ? (
            <div key={it.key} style={{ height: 1, background: 'rgba(0,0,0,.06)', margin: '4px 2px' }} />
          ) : (
            <div
              key={it.key}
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
              style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', borderRadius: 6,
                fontSize: 13, cursor: 'pointer', color: it.danger ? '#ff4d4f' : 'rgba(0,0,0,.8)', whiteSpace: 'nowrap',
              }}
              onMouseOver={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,.04)'; }}
              onMouseOut={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
            >
              <span>{it.label}</span>
              {it.children?.length ? <span style={{ marginLeft: 'auto', opacity: 0.4 }}>›</span> : null}
            </div>
          )
        )}
      </div>
      {sub && (
        <div style={{ position: 'fixed', left: style.left as number + 160, top: Math.min(sub.top, window.innerHeight - 40), zIndex: 1001 }}>
          <div style={{ background: 'var(--panel-bg)', color: 'var(--panel-fg)', borderRadius: 8, boxShadow: '0 6px 24px rgb(0 0 0 / 16%)', padding: 4, minWidth: 130 }}>
            {sub.items.map((it) => (
              <div key={it.key}
                onClick={() => { it.onClick?.(); onClose(); }}
                style={{ padding: '7px 10px', borderRadius: 6, fontSize: 13, cursor: 'pointer', color: 'rgba(0,0,0,.8)', whiteSpace: 'nowrap' }}
                onMouseOver={(e) => { (e.currentTarget as HTMLElement).style.background = 'rgba(0,0,0,.04)'; }}
                onMouseOut={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
              >{it.label}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
