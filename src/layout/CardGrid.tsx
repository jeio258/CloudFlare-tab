import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { MouseEvent, WheelEvent } from 'react';
import Sortable from 'sortablejs';
import { lazy, Suspense } from 'react';
import { ContextMenu } from '../ui/ContextMenu';
import type { MenuItem } from '../ui/ContextMenu';
import { Modal } from '../ui/Modal';
import { toast } from '../ui/toast';
import { useApp } from '../model/store';
import { OPEN_TARGET_OPTIONS } from '../model/constants';
import type { CardItem } from '../model/types';
import { FolderPanel } from './cards/FolderPanel';
import { WidgetCard } from '../widgets/WidgetCard';
const BatchEditModal = lazy(() => import('./cards/BatchEditModal').then((m) => ({ default: m.BatchEditModal })));
import { hrefOf, iconOf, isPopup, targetOf, titleOf } from './cards/cardLink';
import './cards/cards.css';
import { fallbackIconSrc } from './cards/letterIcon';
import { SHARE_PREFIX } from '../shared/paths';

interface Props {
  onEdit: (card: CardItem) => void;
  onAdd: () => void;
  /** 当前是否处于简约模式（决定自由拖拽 showInSimple 是否启用） */
  simple: boolean;
  /** 递增信号：顶部「批量」入口触发全选 */
  batchSignal: number;
}

/** --grid-col 的固定值（app.css :root），用于列数换算 */
const GRID_COL = 64;
/** 自由拖拽默认坐标的横向步长：2 列卡宽 160 + 列距 32 */
const DRAG_COL_STEP = 192;
/** 文件夹面板估算高度，用于决定向上还是向下展开 */
const FOLDER_PANEL_W = 340;
const FOLDER_PANEL_H = 360;

export function CardGrid({ onEdit, onAdd, simple, batchSignal }: Props) {
  const layout = useApp((s) => s.settings.layout);
  const dragSet = useApp((s) => s.settings.drag);
  const more = useApp((s) => s.settings.more);
  const groups = useApp((s) => s.groups);
  const activeGroup = useApp((s) => s.activeGroup);
  const openSet = useApp((s) => s.settings.open);
  const setActiveGroup = useApp((s) => s.setActiveGroup);
  const addGroup = useApp((s) => s.addGroup);
  const moveCard = useApp((s) => s.moveCard);
  const removeCard = useApp((s) => s.removeCard);
  const updateCards = useApp((s) => s.updateCards);
  const initCardPositions = useApp((s) => s.initCardPositions);
  const moveTo = useApp((s) => s.moveCardToGroup);
  const copyTo = useApp((s) => s.copyCardToGroup);
  const gridRef = useRef<HTMLDivElement>(null);
  const [qr, setQr] = useState<string>('');
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; items: MenuItem[] } | null>(null);
  const [popup, setPopup] = useState<{ title: string; link: string } | null>(null);
  const [popupLoading, setPopupLoading] = useState(false);
  const [descCard, setDescCard] = useState<CardItem | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [batchOpen, setBatchOpen] = useState(false);
  const [folderPanel, setFolderPanel] = useState<{ id: string; left: number; top: number } | null>(null);
  const [pageAnim, setPageAnim] = useState('');
  const touch = useRef<{ x: number; y: number } | null>(null);
  const wheelLock = useRef(0);
  const dragRef = useRef<{ id: string; startX: number; startY: number; ox: number; oy: number } | null>(null);
  // 拖拽中的坐标只存本地，松手时一次性落库（每帧写 store 会触发 persist + 压快照）
  const [dragPos, setDragPos] = useState<{ id: string; x: number; y: number } | null>(null);
  /** 与 dragPos 同步的最新坐标：pointercancel / 丢 pointerup 时也能落库，不依赖渲染时机 */
  const dragPosRef = useRef<{ id: string; x: number; y: number } | null>(null);
  const setDrag = (v: { id: string; x: number; y: number } | null) => {
    dragPosRef.current = v;
    setDragPos(v);
  };
  const movedRef = useRef(false);
  const longPressRef = useRef(0);
  const openedRef = useRef<Record<string, Window | null>>({});
  const prevGroupRef = useRef('');
  const batchMode = selected.size > 0;
  const group = groups.find((g) => g.id === activeGroup) ?? groups[0];
  // 自由拖拽由总开关控制；简约模式下还需 showInSimple
  const freeMode = dragSet.enabled && (!simple || dragSet.showInSimple);

  // 列数上限按 GoTab 占用反推：每行 n 张卡（每卡跨 2 列）＋末尾 1 列给「添加卡片」，
  // 行宽 = (2n+1)·64 + 2n·列距 = 192n + 64（192 = 2·(列宽 64 + 列距 32)），
  // 故 n = floor((可用宽 − 64) / 192)，可用宽 = 容器宽 − 2·--card-pad-x。
  // 容器变宽/内边距变化时实时重算，只改 grid-template-columns（不重建 DOM，保持 Sortable 索引）。
  const [maxCols, setMaxCols] = useState(9);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const padX = layout.cardPadX;
  const gap = layout.cardGap;

  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const recompute = () => {
      const usable = el.clientWidth - padX * 2;
      const perRow = Math.max(1, Math.floor((usable - GRID_COL) / (2 * (GRID_COL + gap))));
      setMaxCols(perRow * 2 + 1);
      setSize({ w: el.clientWidth, h: el.clientHeight });
    };
    recompute();
    const ro = new ResizeObserver(recompute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [padX, gap]);

  // 卡片少时收缩到实际占用列（方形卡 span 1，其余 span w），否则居中会左偏；
  // 默认 4 张卡（2 列宽）→ 9 列，与现网一致。
  const usedCols = group.cards.reduce((n, c) => n + (c.showType === 'icon' ? 1 : Math.max(1, c.w)), 0)
    + (layout.showAddButton ? 1 : 0)
    + (more.placeholder ? 1 : 0);
  const gridCols = Math.max(1, Math.min(maxCols, usedCols));

  useEffect(() => {
    if (!gridRef.current || layout.dragInView === false || freeMode) return;
    const inst = Sortable.create(gridRef.current, {
      animation: 160, draggable: '.card:not(.add):not(.placeholder)', ghostClass: 'dragging',
      onEnd: (evt) => {
        if (evt.oldIndex == null || evt.newIndex == null) return;
        moveCard(evt.oldIndex, evt.newIndex);
      },
    });
    return () => inst.destroy();
  }, [moveCard, activeGroup, layout.dragInView, freeMode]);

  // 点击卡片外部退出批量选择（编辑模式）
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (!layout.clickOutsideExit) return;
      const target = e.target as HTMLElement;
      if (target.closest('.cards') || target.closest('.tabs') || target.closest('.folder-panel')) return;
      setSelected((prev) => (prev.size ? new Set() : prev));
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [layout.clickOutsideExit]);

  // 顶部「批量」入口：选中当前分组全部卡片
  useEffect(() => {
    if (!batchSignal) return;
    setSelected(new Set(group.cards.map((c) => c.id)));
  }, [batchSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  // 翻页切换效果：分组切换时短暂挂载动画类
  useEffect(() => {
    if (!prevGroupRef.current) {
      prevGroupRef.current = group.id;
      return;
    }
    if (prevGroupRef.current === group.id) return;
    prevGroupRef.current = group.id;
    if (layout.pageEffect === 'none') return;
    setPageAnim(`page-${layout.pageEffect}-${layout.pageDir}`);
    const timer = window.setTimeout(() => setPageAnim(''), 340);
    return () => window.clearTimeout(timer);
  }, [group.id, layout.pageEffect, layout.pageDir]);

  /* ---------- 自由拖拽坐标 ---------- */

  const cardWidth = (c: CardItem) =>
    c.showType === 'icon' ? layout.cardHeight : Math.max(1, c.w) * GRID_COL + Math.max(0, Math.max(1, c.w) - 1) * gap;
  const cardHeightOf = (c: CardItem) =>
    c.showType === 'icon' ? layout.cardHeight : Math.max(1, c.h) * layout.cardHeight + Math.max(0, Math.max(1, c.h) - 1) * gap;

  /** 无坐标卡片按原点/跟随策略生成初始坐标；显式 x/y 始终优先。 */
  const positions = new Map<string, { x: number; y: number }>();
  /** 只有「单张缺坐标」视为新增卡片，才应用原点/跟随；批量缺坐标走默认网格。 */
  const missingCount = freeMode
    ? group.cards.filter((c) => typeof c.x !== 'number' || typeof c.y !== 'number').length
    : 0;
  const applyNewCardPolicy = missingCount === 1;
  if (freeMode) {
    const right = dragSet.origin === 'tr' || dragSet.origin === 'br';
    const bottom = dragSet.origin === 'bl' || dragSet.origin === 'br';
    const rowStep = layout.cardHeight + 40;
    let last: { x: number; y: number; w: number; h: number } | null = null;
    group.cards.forEach((c, idx) => {
      const cw = cardWidth(c);
      const ch = cardHeightOf(c);
      let fx = 0;
      let fy = 0;
      if (applyNewCardPolicy && dragSet.followNew === 'follow' && last) {
        fx = last.x + last.w + layout.cardGap;
        fy = last.y;
        if (size.w > 0 && fx + cw > size.w) {
          fx = right ? Math.max(0, size.w - cw) : 0;
          fy = last.y + last.h + rowStep;
        }
      } else if (applyNewCardPolicy && dragSet.followNew === 'origin') {
        fx = right ? Math.max(0, size.w - cw) : 0;
        fy = bottom ? Math.max(0, size.h - ch) : 0;
      } else {
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        fx = right ? Math.max(0, size.w - cw - col * DRAG_COL_STEP) : col * DRAG_COL_STEP;
        fy = bottom ? Math.max(0, size.h - ch - row * rowStep) : row * rowStep;
      }
      const p = { x: typeof c.x === 'number' ? c.x : fx, y: typeof c.y === 'number' ? c.y : fy };
      positions.set(c.id, p);
      last = { ...p, w: cw, h: ch };
    });
  }

  // 坐标一旦确定就落库，后续新增卡片才能稳定「跟随最后一个」；初始化不进入撤销历史。
  useEffect(() => {
    if (!freeMode || !size.w || !size.h) return;
    const missing: Record<string, { x: number; y: number }> = {};
    group.cards.forEach((c) => {
      if (typeof c.x === 'number' && typeof c.y === 'number') return;
      const p = positions.get(c.id);
      if (p) missing[c.id] = p;
    });
    if (Object.keys(missing).length) initCardPositions(missing);
  }, [freeMode, size.w, size.h, dragSet.origin, dragSet.followNew, layout.cardHeight, layout.cardGap, group.cards, initCardPositions]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  /** 拖拽收尾：一次性落库 → 清理本地拖拽态 → 延后复位 movedRef（保证这次 click 仍被抑制） */
  const endDrag = () => {
    const pos = dragPosRef.current;
    if (pos) updateCards([pos.id], { x: pos.x, y: pos.y });
    setDrag(null);
    dragRef.current = null;
    if (longPressRef.current) { window.clearTimeout(longPressRef.current); longPressRef.current = 0; }
    if (movedRef.current) window.setTimeout(() => { movedRef.current = false; }, 0);
  };

  const groupMenu = (onPick: (gid: string) => void): MenuItem[] =>
    groups.filter((g) => g.id !== group.id).map((g) => ({ key: g.id, label: g.name, onClick: () => onPick(g.id) }));

  const menu = (c: CardItem): MenuItem[] => {
    const items: MenuItem[] = [
      { key: 'edit', label: '编辑卡片', onClick: () => onEdit(c) },
    ];
    if (more.shareTo !== false) {
      items.push({
        key: 'open', label: '打开方式',
        children: OPEN_TARGET_OPTIONS.map((o) => ({ key: o.value, label: o.label, onClick: () => updateCards([c.id], { openTarget: o.value }) })),
      });
    }
    items.push({
      key: 'size', label: '卡片大小', children: [1, 2, 3, 4].map((n) => ({ key: `s${n}`, label: `${n} 列`, onClick: () => updateCards([c.id], { w: n }) })),
    });
    if (more.moveTo) items.push({ key: 'move', label: '移动到', children: groupMenu((gid) => { moveTo(c.id, gid); toast.success('已移动'); }) });
    if (more.copyTo) items.push({ key: 'copy', label: '复制到', children: groupMenu((gid) => { copyTo(c.id, gid); toast.success('已复制'); }) });
    if (more.switchTo) items.push({ key: 'switch', label: '切换至', children: groupMenu((gid) => setActiveGroup(gid)) });
    if (more.qrCode) items.push({ key: 'qr', label: '二维码', onClick: () => setQr(hrefOf(c, openSet.network)) });
    if (more.shareTo) items.push({ key: 'share', label: '分享至', onClick: () => { navigator.clipboard?.writeText(hrefOf(c, openSet.network)); toast.success('链接已复制'); } });
    items.push({ key: 'div', label: '', type: 'divider' }, { key: 'del', label: '删除卡片', danger: true, onClick: () => removeCard(c.id) });
    return items;
  };

  /* ---------- 文件夹与弹窗打开 ---------- */

  const openFolder = (c: CardItem, e: MouseEvent<HTMLAnchorElement>) => {
    if (folderPanel?.id === c.id) {
      setFolderPanel(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - FOLDER_PANEL_W - 8));
    const below = rect.bottom + 8;
    const top = below + FOLDER_PANEL_H > window.innerHeight ? Math.max(8, rect.top - FOLDER_PANEL_H - 8) : below;
    setFolderPanel({ id: c.id, left, top });
  };

  const openPopup = (c: CardItem) => {
    setPopupLoading(more.progress);
    setPopup({ title: titleOf(c), link: hrefOf(c, openSet.network) });
  };

  /** 新标签打开；avoidDuplicate=reuse 时复用已存在的窗口 */
  const openUrl = (c: CardItem) => {
    const url = hrefOf(c, openSet.network);
    if (!url) return;
    if (more.avoidDuplicate === 'reuse') {
      const exist = openedRef.current[url];
      if (exist && !exist.closed) {
        exist.focus();
        return;
      }
      openedRef.current[url] = window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  /** 打开前描述弹窗：all=所有卡片；share=仅分享链接（含 /s/） */
  const needsDesc = (c: CardItem) => {
    if (!openSet.showDesc || !c.description.trim()) return false;
    if (openSet.descScope === 'all') return true;
    return hrefOf(c, openSet.network).includes(SHARE_PREFIX);
  };

  const onCardClick = (c: CardItem, e: MouseEvent<HTMLAnchorElement>) => {
    if (movedRef.current) {
      movedRef.current = false;
      e.preventDefault();
      return;
    }
    if (batchMode) {
      e.preventDefault();
      toggle(c.id);
      return;
    }
    if (c.type === 'folder') {
      e.preventDefault();
      openFolder(c, e);
      return;
    }
    if (needsDesc(c)) {
      e.preventDefault();
      setDescCard(c);
      return;
    }
    if (isPopup(c)) {
      e.preventDefault();
      openPopup(c);
      return;
    }
    if (more.avoidDuplicate === 'reuse' && targetOf(c, openSet.target) === '_blank') {
      e.preventDefault();
      openUrl(c);
    }
  };

  const openDescCard = () => {
    const c = descCard;
    if (!c) return;
    if (isPopup(c)) openPopup(c);
    else if (targetOf(c, openSet.target) === '_self') window.location.href = hrefOf(c, openSet.network);
    else openUrl(c);
    setDescCard(null);
  };

  const switchGroup = (dir: number) => {
    const i = groups.findIndex((g) => g.id === group.id);
    const next = i + dir;
    const target = next >= groups.length ? (layout.loopPaging ? 0 : i) : next < 0 ? (layout.loopPaging ? groups.length - 1 : 0) : next;
    if (target !== i) setActiveGroup(groups[target].id);
  };

  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!layout.wheelPaging || groups.length < 2) return;
    const now = Date.now();
    if (now - wheelLock.current < 450) return;
    const raw = layout.pageDir === 'vertical' ? e.deltaY : (e.deltaX || e.deltaY);
    const dir = raw > 0 ? 1 : raw < 0 ? -1 : 0;
    if (!dir) return;
    if (layout.pageDir === 'vertical') {
      const scroller = e.currentTarget.parentElement;
      if (scroller) {
        const atTop = scroller.scrollTop <= 0;
        const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
        if (dir > 0 && !atBottom) return;
        if (dir < 0 && !atTop) return;
      }
    }
    wheelLock.current = now;
    switchGroup(dir);
    e.preventDefault();
  };

  const folderCard = folderPanel ? group.cards.find((c) => c.id === folderPanel.id) : undefined;
  const cardsClass = [
    'cards',
    freeMode ? 'free' : '',
    freeMode && !dragSet.showName ? 'free-no-name' : '',
    layout.nameScroll ? 'name-scroll' : '',
    !layout.centerWhenFew ? 'start-when-few' : '',
    pageAnim,
  ].filter(Boolean).join(' ');

  const tipOf = (c: CardItem) => {
    const title = titleOf(c);
    const desc = c.description.trim();
    if (more.tooltipContent === 'title') return title;
    if (more.tooltipContent === 'desc') return desc || title;
    return desc ? `${title} · ${desc}` : title;
  };

  return (
    <>
      {groups.length > 1 && (
        <div className="tabs">
          {groups.map((g) => (
            <div key={g.id} className={`tab ${g.id === group.id ? 'active' : ''}`} onClick={() => setActiveGroup(g.id)}>{g.name}</div>
          ))}
          <div className="tab" onClick={() => addGroup(`分组 ${groups.length + 1}`)}>＋</div>
        </div>
      )}

      {batchMode && (
        <div className="tabs" style={{ justifyContent: 'center' }}>
          <span className="tab" style={{ background: 'rgba(0,0,0,.35)' }}>已选 {selected.size}</span>
          <button className="tab" onClick={() => setBatchOpen(true)}>批量编辑</button>
          <button className="tab" onClick={() => {
            selected.forEach((id) => removeCard(id));
            setSelected(new Set()); toast.success(`已删除 ${selected.size} 张卡片`);
          }}>删除选中</button>
          <button className="tab" onClick={() => setSelected(new Set())}>退出</button>
        </div>
      )}

      <div
        className={cardsClass}
        ref={gridRef}
        style={freeMode ? undefined : { gridTemplateColumns: `repeat(${gridCols}, var(--grid-col))` }}
        onWheel={onWheel}
        onPointerMove={(e) => {
          const d = dragRef.current;
          if (!d || !freeMode) return;
          const dx = e.clientX - d.startX;
          const dy = e.clientY - d.startY;
          if (Math.abs(dx) + Math.abs(dy) > 3) {
            movedRef.current = true;
            if (longPressRef.current) { window.clearTimeout(longPressRef.current); longPressRef.current = 0; }
          }
          const nx = dragSet.free ? d.ox + dx : Math.round((d.ox + dx) / Math.max(1, dragSet.stepX)) * Math.max(1, dragSet.stepX);
          const ny = dragSet.free ? d.oy + dy : Math.round((d.oy + dy) / Math.max(1, dragSet.stepY)) * Math.max(1, dragSet.stepY);
          setDrag({ id: d.id, x: Math.max(0, nx), y: Math.max(0, ny) });
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onTouchStart={(e) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY }; }}
        onTouchEnd={(e) => {
          if (!touch.current || !layout.touchPaging) return;
          const t = e.changedTouches[0];
          const raw = layout.pageDir === 'vertical' ? t.clientY - touch.current.y : t.clientX - touch.current.x;
          touch.current = null;
          if (Math.abs(raw) < 60) return;
          switchGroup(raw < 0 ? 1 : -1);
        }}
      >
        {group.cards.map((c) => {
          const p = dragPos?.id === c.id ? dragPos : (positions.get(c.id) ?? { x: 0, y: 0 });
          const isFolder = c.type === 'folder';
          const bgColor = c.backgroundColor;
          const cardBg = isFolder
            ? `rgba(255,255,255,${more.folderBg / 100})`
            : bgColor
              ? (layout.linkFullBg ? bgColor : `color-mix(in srgb, ${bgColor} 35%, #fff)`)
              : (more.useDefault ? 'var(--card-bg,#fff)' : 'transparent');
          const folderBig = isFolder && (layout.folderIconSize === 'large' || (layout.folderIconSize === 'only2x4' && Math.max(1, c.w) >= 2 && Math.max(1, c.h) >= 2));
          const iconSize = layout.iconSize * (folderBig ? 1.35 : 1);
          const cardClass = [
            'card',
            c.showType === 'icon' ? 'icon-only' : '',
            isFolder ? 'folder-card' : '',
            c.showType === 'text' ? 'text-card' : '',
            layout.iconTrace !== 'off' ? `trace-${layout.iconTrace}` : '',
            layout.customIconFont ? 'custom-icon-font' : '',
            layout.linkFullBg && !isFolder ? 'full-bg' : '',
          ].filter(Boolean).join(' ');

          return (
            <a
              key={c.id}
              className={cardClass}
              // 卡片必须是 .cards 的直接子节点：Sortable 只按容器子节点匹配 draggable
              title={more.tooltip ? tipOf(c) : undefined}
              onContextMenu={(e) => {
                e.preventDefault();
                setCtxMenu({ x: e.clientX, y: e.clientY, items: menu(c) });
              }}
              href={isFolder ? undefined : hrefOf(c, openSet.network) || undefined}
              target={isFolder ? undefined : targetOf(c, openSet.target)}
              rel="noopener noreferrer"
              // 网格模式：Sortable 走浏览器原生拖放，卡片必须可拖；
              // 自由拖拽：原生拖放会抢走指针并触发 pointercancel，必须禁用
              draggable={!freeMode}
              onDragStart={(e) => { if (freeMode) e.preventDefault(); }}
              onClick={(e) => onCardClick(c, e)}
              onPointerDown={(e) => {
                // 长按进多选仅用于触屏：鼠标左键/右键都不应触发（右键要保持菜单常开）
                if (layout.longPressEdit && e.pointerType === 'touch') {
                  longPressRef.current = window.setTimeout(() => { movedRef.current = true; toggle(c.id); }, 650);
                }
                if (!freeMode) return;
                movedRef.current = false;
                dragRef.current = { id: c.id, startX: e.clientX, startY: e.clientY, ox: p.x, oy: p.y };
                // 捕获指针：松手在卡片/容器外时 pointerup 仍回到此元素
                e.currentTarget.setPointerCapture?.(e.pointerId);
              }}
              onPointerUp={() => {
                if (longPressRef.current) { window.clearTimeout(longPressRef.current); longPressRef.current = 0; }
              }}
              onPointerLeave={() => {
                if (longPressRef.current) { window.clearTimeout(longPressRef.current); longPressRef.current = 0; }
              }}
              style={{
                gridColumn: freeMode ? undefined : (c.showType === 'icon' ? 'span 1' : `span ${Math.max(1, c.w)}`),
                // 自由拖拽时阻止浏览器把拖动当滚动（触屏上会直接 pointercancel）
                touchAction: freeMode ? 'none' : undefined,
                position: freeMode ? 'absolute' : undefined,
                left: freeMode ? `${p.x}px` : undefined,
                top: freeMode ? `${p.y}px` : undefined,
                width: freeMode ? (c.showType === 'icon' ? 'var(--card-h)' : `calc((var(--grid-col) * ${Math.max(1, c.w)}) + (var(--card-gap) * ${Math.max(0, c.w - 1)}))`) : undefined,
                gridRow: freeMode ? undefined : (c.showType === 'icon' ? 'span 1' : `span ${Math.max(1, c.h)}`),
                background: cardBg,
                color: c.fontColor || 'var(--card-fg,#000)',
                height: freeMode
                  ? (c.showType === 'icon' ? 'var(--card-h)' : `calc((var(--card-h) * ${Math.max(1, c.h)}) + (var(--card-gap) * ${Math.max(0, c.h - 1)}))`)
                  : (c.showType === 'icon' ? undefined : `calc((var(--card-h) * ${Math.max(1, c.h)}) + (var(--grid-row-gap) * ${Math.max(0, c.h - 1)}))`),
                outline: selected.has(c.id) ? '2px solid #1677ff' : undefined,
                animation: layout.batchShake && selected.has(c.id) ? 'tab-shake .3s infinite' : undefined,
                ['--icon-size' as string]: `calc(${iconSize}px * var(--ui-scale, 1))`,
                ['--icon-padding' as string]: String(c.iconPadding ?? layout.iconPadding),
              }}
            >
              {c.type === 'widget' && c.widget && (
                <WidgetCard kind={c.widget} />
              )}
              {c.type !== 'widget' && c.showType !== 'text' && (
                <img
                  className="icon"
                  src={iconOf(c)}
                  alt={titleOf(c)}
                  loading="lazy"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (!img.src.startsWith('data:')) img.src = fallbackIconSrc(img.src, hrefOf(c, openSet.network), titleOf(c));
                  }}
                />
              )}
              {c.showType === 'icon' && layout.showCardName && <span className="card-label">{titleOf(c)}</span>}
              {c.showType !== 'icon' && layout.showCardName && (
                <div className="meta">
                  <div className="title"><span className="title-text">{titleOf(c)}</span></div>
                  {c.description && <div className="desc">{c.description}</div>}
                </div>
              )}
              {isFolder && <span className="folder-badge">{c.children?.length ?? 0}</span>}
            </a>
          );
        })}
        {layout.showAddButton && (
          <button
            className="card add"
            onClick={onAdd}
            aria-label="添加卡片"
            style={{ gridColumn: 'span 1', background: `rgba(255,255,255,${(more.bgFollow ? more.folderBg : more.addBg) / 100})` }}
          >＋</button>
        )}
        {more.placeholder && <div className="card placeholder" aria-hidden />}
      </div>

      {folderCard && folderPanel && (
        <FolderPanel
          card={folderCard}
          position={folderPanel}
          global={openSet}
          onClose={() => setFolderPanel(null)}
          onOpenPopup={openPopup}
          openAll={more.folderOpenAll}
          anim={layout.folderAnim}
        />
      )}

      <Suspense fallback={null}>
        {batchOpen && (
          <BatchEditModal
            open
            ids={[...selected]}
            onClose={() => setBatchOpen(false)}
            onApplied={() => { setBatchOpen(false); setSelected(new Set()); }}
          />
        )}
      </Suspense>

      {ctxMenu && <ContextMenu x={ctxMenu.x} y={ctxMenu.y} items={ctxMenu.items} onClose={() => setCtxMenu(null)} />}

      <Modal open={!!qr} onClose={() => setQr('')} title="二维码" width={340}>
        {qr && <img alt="qr" style={{ width: '100%' }} src={`https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(qr)}`} />}
      </Modal>

      <Modal
        open={!!descCard}
        title={descCard ? titleOf(descCard) : ''}
        onClose={() => setDescCard(null)}
        footer={[
          <button key="cancel" className="dialog-btn" onClick={() => setDescCard(null)}>取消</button>,
          <button key="open" className="dialog-btn primary" onClick={openDescCard}>打开</button>,
        ]}
      >
        <p className="desc-dialog-text">{descCard?.description}</p>
      </Modal>

      {more.progress && popupLoading && popup && (
        <div className="net-progress" role="progressbar" aria-label="加载中"><span /></div>
      )}
      <Modal
        open={!!popup}
        title={popup?.title}
        footer={null}
        onClose={() => { setPopup(null); setPopupLoading(false); }}
        width={openSet.embed === 'mini' ? 420 : openSet.embed === 'fullscreen' ? '100vw' : '80%'}
        className={`card-popup-modal embed-${openSet.embed}`}
      >
        {popup && (
          <iframe
            className={`card-popup-frame embed-${openSet.embed}`}
            src={popup.link}
            title={popup.title}
            onLoad={() => setPopupLoading(false)}
          />
        )}
      </Modal>
    </>
  );
}
