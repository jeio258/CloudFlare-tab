import { useEffect, useRef } from 'react';
import type { CardItem, OpenSettings } from '../../model/types';
import { hrefOf, iconOf, isPopup, targetOf, titleOf } from './cardLink';
import './cards.css';
import { fallbackIconSrc } from './letterIcon';

interface Props {
  card: CardItem;
  position: { left: number; top: number };
  global: OpenSettings;
  onClose: () => void;
  onOpenPopup: (card: CardItem) => void;
  /** 更多配置：文件夹「打开所有」 */
  openAll?: boolean;
  /** 主界面：文件夹展开动画 */
  anim?: boolean;
}

/** 文件夹面板：锚定在文件夹卡片位置，网格排列子卡片；点面板外部关闭。 */
export function FolderPanel({ card, position, global, onClose, onOpenPopup, openAll = false, anim = true }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const children = card.children ?? [];

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (ref.current?.contains(target) || target.closest('.card.folder-card')) return;
      onClose();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className={`folder-panel${anim ? ' with-anim' : ''}`}
      style={{ left: position.left, top: position.top }}
      role="dialog"
      aria-label={titleOf(card)}
    >
      <div className="folder-panel-head">
        <span>{titleOf(card)}</span>
        <div className="folder-panel-actions">
          {openAll && children.length > 0 && (
            <button
              type="button"
              className="folder-panel-open-all"
              onClick={() => children.forEach((child) => window.open(hrefOf(child, global.network), '_blank', 'noopener,noreferrer'))}
            >
              打开全部
            </button>
          )}
          <button type="button" className="folder-panel-close" onClick={onClose} aria-label="关闭">×</button>
        </div>
      </div>
      <div className="folder-panel-grid">
        {children.length === 0 && <div className="folder-empty">暂无子卡片</div>}
        {children.map((child) => (
          <a
            key={child.id}
            className="folder-item"
            href={hrefOf(child, global.network) || undefined}
            target={targetOf(child, global.target)}
            rel="noopener noreferrer"
            onClick={(e) => {
              if (isPopup(child)) {
                e.preventDefault();
                onOpenPopup(child);
              }
            }}
          >
            <img
              src={iconOf(child)}
              alt={titleOf(child)}
              loading="lazy"
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.src.startsWith('data:')) img.src = fallbackIconSrc(img.src, hrefOf(child, global.network), titleOf(child));
              }}
            />
            <span>{titleOf(child)}</span>
          </a>
        ))}
      </div>
    </div>
  );
}
