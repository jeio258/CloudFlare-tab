// 卡片区：统一方格网格布局（融合原 standard/squares 两形态，默认方格模式）
// 56px 格 + 列 gap 30 / 行 gap 28（对齐参考站实测）；size 六选项 → 网格占格（CARD_SIZE_SPAN）；拖拽换位/hover 编辑删除/右键/分组 tabs 全保留
import { cloneElement, useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, ReactElement } from 'react';
import { CARD_SIZE_SPAN, type CardSize } from '../../../shared/cardFields';
import { setWidgetCtx } from './WidgetCards';
import type { HomeCard } from '../../api/types';
import { useSite } from '../../store/site';
import { openUrl } from './SearchBar';
import CardBody, { isWidget } from './card/CardBody';
import HoverActions from './card/HoverActions';
import { useCardDrag } from './card/drag';
import { pushVisit } from './card/history';

interface Props {
  cards: HomeCard[];
  groups?: string[];
  onAddCard?: () => void;      // 网格「+」→ 直接弹出添加卡片弹窗（一步直达）
  onOpenCards?: (selectId?: string) => void; // 批量编辑（带卡片id直达批量模式）/书签挂件 → 卡片管理抽屉
  onEditCard?: (id: string) => void;
  onOpenSettings?: () => void;
}

const AddIcon = () => (
  <svg viewBox="0 0 24 24" className="fg-muted h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
    <path d="M12 5v14M5 12h14" strokeLinecap="round" />
  </svg>
);

// Tailwind JIT 只扫描源码里完整的字面量类名，运行时拼 `[grid-column:span_${n}]` 不会生成样式，
// 故占格类写死为静态映射；key 由 CardSize 约束，CARD_SIZE_SPAN 增减 size 时此处会类型报错
const SPAN_CLASS: Record<CardSize, string> = {
  '1x1': '',
  '2x1': '[grid-column:span_2]',
  '4x1': '[grid-column:span_4]',
  '1x2': '[grid-row:span_2]',
  '2x2': '[grid-column:span_2] [grid-row:span_2]',
  '4x2': '[grid-column:span_4] [grid-row:span_2]',
};

// 历史数据可能带库外 size：未知值统一按 1x1（占格与类名走同一判定，避免两处回退不一致）
const sizeOf = (c: HomeCard): CardSize => (c.size && c.size in CARD_SIZE_SPAN ? c.size : '1x1');

// 移动端长按 500ms 触发 contextmenu（触屏无右键，长按唤出卡片菜单）
// 定时器登记表置于模块级：若放在组件体内，每次渲染都会重建 WeakMap，
// 长按途中一旦发生重渲染，抬手时的 clear 将在新表里找不到句柄而漏清 → 误弹菜单
const lpTimers = new WeakMap<HTMLElement, number>();

function withLongPress(node: ReactElement): ReactElement {
  const clear = (el: EventTarget | null) => {
    if (!(el instanceof HTMLElement)) return;
    const h = lpTimers.get(el);
    if (h) {
      window.clearTimeout(h);
      lpTimers.delete(el);
    }
  };
  return cloneElement(node, {
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.touches[0];
      const el = e.currentTarget as HTMLElement;
      clear(el);
      lpTimers.set(
        el,
        window.setTimeout(() => {
          lpTimers.delete(el);
          el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: t.clientX, clientY: t.clientY }));
        }, 500)
      );
    },
    onTouchEnd: (e: React.TouchEvent) => clear(e.currentTarget),
    onTouchMove: (e: React.TouchEvent) => clear(e.currentTarget),
  });
}

export default function CardDeck({ cards, groups = [], onAddCard, onOpenCards, onEditCard, onOpenSettings }: Props) {
  // 动作卡上下文（书签管理/设置中心）
  useEffect(() => {
    setWidgetCtx({ openCards: () => onOpenCards?.(), openSettings: () => onOpenSettings?.() });
  }, [onOpenCards, onOpenSettings]);
  const { settings, setCards } = useSite();
  const [tab, setTab] = useState('默认');
  const tabList = ['默认', ...groups];
  const cur = tabList.includes(tab) ? tab : '默认';
  const shown =
    cur === '默认'
      ? cards.filter((c) => !c.group || !groups.includes(c.group))
      : cards.filter((c) => c.group === cur);
  const open = (url: string, title = '') => (e: { preventDefault: () => void }) => {
    e.preventDefault();
    pushVisit(url, title);
    openUrl(url, settings.openType);
  };

  const { rootRef, onDropOn } = useCardDrag(cards, setCards);

  const cardShell =
    'card-hover-hitbox relative flex overflow-hidden rounded-2xl glass-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)]';

  // 统一方格网格布局（融合 standard/squares；56px 格，列距 30 / 行距 28 → 对齐参考站实测）
  // 卡片大小 → 网格占格（列,行）：直接查 shared/cardFields.ts 的 CARD_SIZE_SPAN，不在此重复解析
  const gridSpan = (c: HomeCard): [number, number] => CARD_SIZE_SPAN[sizeOf(c)];

  // 右键/长按菜单（批量编辑/编辑/复制链接/换位/删除）：自绘菜单（不用 antd Dropdown），固定定位+视口内钳位
  interface CtxMenuState { x: number; y: number; card: HomeCard; idxShown: number }
  const [ctxMenu, setCtxMenu] = useState<CtxMenuState | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ctxMenu) return;
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setCtxMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCtxMenu(null);
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [ctxMenu]);

  const onCtxAction = (state: CtxMenuState, key: string) => {
    const { card, idxShown } = state;
    if (key === 'batch' && onOpenCards) onOpenCards(card.id);
    else if (key === 'edit' && onEditCard) onEditCard(card.id);
    else if (key === 'copy') navigator.clipboard?.writeText(card.url).catch(() => {});
    else if (key === 'swapPrev' || key === 'swapNext') {
      const j = key === 'swapPrev' ? idxShown - 1 : idxShown + 1;
      if (idxShown < 0 || j < 0 || j >= shown.length) return;
      const from = cards.findIndex((x) => x.id === card.id);
      const to = cards.findIndex((x) => x.id === shown[j].id);
      if (from < 0 || to < 0 || from === to) return;
      const next = [...cards];
      [next[from], next[to]] = [next[to], next[from]];
      setCards(next);
    } else if (key === 'delete' && confirm(`删除卡片「${card.title}」？`)) setCards(cards.filter((x) => x.id !== card.id));
    setCtxMenu(null);
  };

  const ctxWrap = (c: HomeCard, node: ReactElement) => {
    const idxShown = shown.findIndex((x) => x.id === c.id);
    return cloneElement(withLongPress(node), {
      onContextMenu: (e: ReactMouseEvent) => {
        e.preventDefault();
        // 视口内钳位：菜单约 176×232，右/下溢出时回推
        setCtxMenu({
          x: Math.min(e.clientX, window.innerWidth - 188),
          y: Math.min(e.clientY, window.innerHeight - 244),
          card: c,
          idxShown,
        });
      },
    });
  };

  // 单网格卡渲染：56px auto-fill（窄格纯图标、宽格横版）
  // 同一 DOM 单实例（挂件只挂载一次、fetch 只发一次）
  // size 跨格全端生效（SPAN_CLASS 静态映射，供 Tailwind JIT 扫描）：span4=整行、span2=半行
  const gridCard = (c: HomeCard) => {
    const [colSpan, rowSpan] = gridSpan(c);
    const wide = colSpan >= 2;
    // 单格 56×56；跨格填满占位（宽格内容自带标题）；1x2 只跨行，宽度仍是单列 56，须撑满高度才居中
    const shellBox = wide
      ? 'h-full w-full items-center justify-center'
      : rowSpan >= 2
        ? 'h-full w-14 items-center justify-center'
        : 'h-14 w-14 items-center justify-center';
    const title = `${c.title}${c.subTitle ? ' · ' + c.subTitle : ''}`;
    return ctxWrap(c, (
      <div
        key={c.id}
        data-card-id={c.id}
        className={`group relative ${SPAN_CLASS[sizeOf(c)]}`}
        draggable
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDropOn(c.id)}
      >
        {isWidget(c) ? (
          <div className={`${cardShell} glass ${shellBox}`} style={{ backgroundColor: c.bgColor || undefined }}>
            <CardBody card={c} wide={wide} />
          </div>
        ) : (
          <a
            href={c.url}
            target="_blank"
            rel="noreferrer"
            title={title}
            onClick={open(c.url, c.title)}
            className={`${cardShell} ${shellBox} cursor-grab active:cursor-grabbing`}
            style={{ backgroundColor: c.bgColor || undefined }}
          >
            <CardBody card={c} wide={wide} />
          </a>
        )}
        <HoverActions card={c} onEditCard={onEditCard} onDelete={(id) => setCards(cards.filter((x) => x.id !== id))} />
        {!wide && c.displayStyle !== 'image' && (
          <>
            {/* 卡下名称：绝对定位在格子下方 7px（top-full + mt-[7px]），不参与网格行高计算（否则跨行卡片会被名称撑高、行跨失效） */}
            <span
              className="fg absolute left-0 right-0 top-full mt-[7px] block truncate text-center text-[11px] font-medium leading-[14px]"
              style={{ fontFamily: 'Roboto, arial, sans-serif', color: (settings.simpleMode && settings.simpleFont) || c.fontColor || undefined, fontSize: c.fontSize ? `${c.fontSize}px` : undefined }}
            >
              {c.title}
            </span>
          </>
        )}
      </div>
    ));
  };

  return (
    <div ref={rootRef} className="w-full">
      {groups.length > 0 && (
        <div className="mb-5 flex flex-wrap justify-center gap-2">
          {tabList.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-full border px-[14px] py-[7px] text-[12.5px] leading-4 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)] ${
                t === cur
                  ? 'border-[color:var(--glass-border)] bg-[var(--glass-bg-hover)] fg font-semibold'
                  : 'fg-muted glass-hover border-transparent'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}
      {/* 统一方格网格（全端一致）：56px auto-fill，列距 30 / 行距 28；justify-center 使末行前空隙均分两侧（修复窄屏偏左） */}
      <div
        className="mx-auto grid max-w-[1248px] justify-center [grid-auto-rows:56px] [grid-template-columns:repeat(auto-fill,56px)] gap-x-[30px] gap-y-[28px]"
      >
        {shown.map((c) => gridCard(c))}
        {onAddCard && (
          <button
            type="button"
            onClick={onAddCard}
            aria-label="添加卡片"
            className="glass glass-hover fg-muted flex h-14 w-14 items-center justify-center rounded-2xl hover:text-[color:var(--fg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)]"
          >
            <AddIcon />
          </button>
        )}
      </div>
      {ctxMenu && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`卡片菜单：${ctxMenu.card.title}`}
          className="glass-strong fixed z-[1000] min-w-44 overflow-hidden rounded-2xl py-1.5"
          style={{ left: ctxMenu.x, top: ctxMenu.y }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {([
            { key: 'batch', label: '批量编辑', disabled: !onOpenCards },
            { key: 'edit', label: '编辑此卡片', disabled: !onEditCard },
            { key: 'copy', label: '复制链接', disabled: false },
            { key: 'sep1' },
            { key: 'swapPrev', label: '与上一张交换', disabled: ctxMenu.idxShown <= 0 },
            { key: 'swapNext', label: '与下一张交换', disabled: ctxMenu.idxShown < 0 || ctxMenu.idxShown >= shown.length - 1 },
            { key: 'sep2' },
            { key: 'delete', label: '删除此卡片', danger: true },
          ] as { key: string; label?: string; disabled?: boolean; danger?: boolean }[]).map((it) =>
            it.key.startsWith('sep') ? (
              <div key={it.key} className="my-1 h-px bg-[var(--glass-border-soft)]" />
            ) : (
              <button
                key={it.key}
                type="button"
                role="menuitem"
                disabled={it.disabled}
                onClick={() => onCtxAction(ctxMenu, it.key)}
                className={`glass-hover block w-full px-3 py-2 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[color:var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 ${it.danger ? 'text-[color:var(--danger)]' : 'fg'}`}
              >
                {it.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
