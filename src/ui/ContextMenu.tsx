import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useIsMobile } from '../lib/useMediaQuery';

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

interface Box { left: number; top: number; width: number; height: number }

const VIEWPORT_MARGIN = 8;
const SUBMENU_GAP = 4;

/** 视口内定位：优先贴合鼠标，超出右/下边界时翻转，仍溢出则夹在视口内 */
function placeBox(anchorX: number, anchorY: number, width: number, height: number): { left: number; top: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = anchorX;
  if (left + width + VIEWPORT_MARGIN > vw) left = vw - width - VIEWPORT_MARGIN;
  left = Math.max(VIEWPORT_MARGIN, left);
  let top = anchorY;
  if (top + height + VIEWPORT_MARGIN > vh) {
    // 下方放不下：翻转到触发点上方
    top = anchorY - height;
  }
  top = Math.max(VIEWPORT_MARGIN, Math.min(top, Math.max(VIEWPORT_MARGIN, vh - height - VIEWPORT_MARGIN)));
  return { left, top };
}

// 原生右键菜单（支持一级子菜单）：替代 antd Dropdown，避免首屏加载 antd
export function ContextMenu({ x, y, items, onClose }: Props) {
  const mobile = useIsMobile();
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const subRef = useRef<HTMLDivElement>(null);
  const [menuPos, setMenuPos] = useState<Box | null>(null);
  const [sub, setSub] = useState<{ items: MenuItem[]; anchorTop: number } | null>(null);
  const [subPos, setSubPos] = useState<{ left: number; top: number } | null>(null);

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

  // 主菜单渲染后按实际尺寸定位（在绘制前完成，避免闪动）
  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = rect.width || 158;
    const height = rect.height;
    const placed = placeBox(x, y, width, height);
    setMenuPos({ ...placed, width, height });
  }, [x, y, items]);

  // 子菜单按实际尺寸在父菜单左右/上下翻转，始终留在视口内
  useLayoutEffect(() => {
    const el = subRef.current;
    if (!sub || !el || !menuPos) {
      setSubPos(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    const width = rect.width || 130;
    const height = rect.height;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = menuPos.left + menuPos.width + SUBMENU_GAP;
    if (left + width + VIEWPORT_MARGIN > vw) left = menuPos.left - width - SUBMENU_GAP;
    left = Math.max(VIEWPORT_MARGIN, Math.min(left, Math.max(VIEWPORT_MARGIN, vw - width - VIEWPORT_MARGIN)));
    let top = sub.anchorTop;
    if (top + height + VIEWPORT_MARGIN > vh) top = vh - height - VIEWPORT_MARGIN;
    top = Math.max(VIEWPORT_MARGIN, top);
    setSubPos({ left, top });
  }, [sub, menuPos]);

  if (mobile) {
    return (
      <div ref={ref} className="ctx-sheet-layer">
        <div className="ctx-sheet-mask" onClick={onClose} />
        <div className="ctx-sheet" role="menu" aria-label="卡片操作">
          <div className="ctx-sheet-handle" />
          <div className="ctx-sheet-body">
            {items.map((it) => {
              if (it.type === 'divider') return <div key={it.key} className="ctx-sheet-sep" />;
              if (it.children?.length) {
                return (
                  <div key={it.key} className="ctx-sheet-group">
                    <div className="ctx-sheet-group-title">{it.label}</div>
                    <div className="ctx-sheet-children">
                      {it.children.map((child) => (
                        <button
                          key={child.key}
                          type="button"
                          className={`ctx-sheet-chip${child.danger ? ' danger' : ''}`}
                          onClick={() => { child.onClick?.(); onClose(); }}
                        >{child.label}</button>
                      ))}
                    </div>
                  </div>
                );
              }
              return (
                <button
                  key={it.key}
                  type="button"
                  className={`ctx-sheet-row${it.danger ? ' danger' : ''}`}
                  onClick={() => { it.onClick?.(); onClose(); }}
                >{it.label}</button>
              );
            })}
          </div>
          <button type="button" className="ctx-sheet-cancel" onClick={onClose}>取消</button>
        </div>
      </div>
    );
  }

  const left = menuPos?.left ?? x;
  const top = menuPos?.top ?? y;

  return (
    <div ref={ref} style={{ position: 'fixed', left, top, zIndex: 1000 }}>
      <div ref={menuRef} className="ui-menu" style={{ visibility: menuPos ? 'visible' : 'hidden' }}>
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
                  setSub({ items: it.children, anchorTop: r.top });
                  setSubPos(null);
                } else {
                  setSub(null);
                  setSubPos(null);
                }
              }}
            >
              <span>{it.label}</span>
              {it.children?.length ? <span className="ui-menu-arrow">›</span> : null}
            </div>
          )
        )}
      </div>
      {sub && (
        <div
          ref={subRef}
          className="ui-submenu"
          style={{ left: subPos?.left ?? left, top: subPos?.top ?? sub.anchorTop, visibility: subPos ? 'visible' : 'hidden' }}
        >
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
