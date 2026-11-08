// 列表分区：顶部统计/操作栏 + 按分组分区的卡片列表
import { Checkbox } from 'antd';
import {
  PlusOutlined, DeleteOutlined, EditOutlined, ArrowUpOutlined, ArrowDownOutlined, CheckOutlined,
} from '@ant-design/icons';
import { iconSrc } from '../../../lib/iconSrc';
import type { HomeCard } from '../../../api/types';
import type { CardManagerApi } from './useCardManager';
import { focusRing } from '../panels/ui';

const ICON_BTN =
  `flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[color:var(--fg-muted)] transition hover:bg-[color:var(--glass-bg-hover)] hover:text-[color:var(--fg)] disabled:pointer-events-none disabled:opacity-25 ${focusRing}`;

export function CardListHeader({ m }: { m: CardManagerApi }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs fg-muted">共 {m.cards.length} 张卡片</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={m.toggleBatch}
          className={`btn-ghost ${focusRing} ${m.batch ? '!border-[color:var(--accent)] !bg-[color:var(--accent-weak)]' : ''}`}
        >
          <CheckOutlined /> {m.batch ? '完成' : '批量管理'}
        </button>
        <button type="button" onClick={() => m.setEditTarget('new')} className={`btn-primary ${focusRing}`}>
          <PlusOutlined /> 添加卡片
        </button>
      </div>
    </div>
  );
}

export function CardListSection({ m }: { m: CardManagerApi }) {
  const { cards, groups, batch, selected } = m;

  // 分组分区渲染：未分组 + 各分组
  const renderRow = (c: HomeCard, globalIdx: number) => (
    <div key={c.id} className="flex items-center gap-2.5 px-3 py-2 transition hover:bg-[color:var(--glass-bg-hover)]">
      {batch && <Checkbox checked={selected.has(c.id)} onChange={() => m.toggleSelect(c.id)} />}
      <img src={iconSrc(c.icon, c.url) || '/icons/website.svg'} alt="" className="h-8 w-8 shrink-0 rounded-lg object-contain" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-medium fg">{c.title}</div>
        <div className="truncate text-[11px] fg-faint">{c.url}</div>
      </div>
      {!batch && (
        <div className="flex shrink-0 items-center gap-0.5">
          <button type="button" aria-label="上移" disabled={globalIdx === 0} onClick={() => m.move(globalIdx, -1)} className={ICON_BTN}>
            <ArrowUpOutlined />
          </button>
          <button type="button" aria-label="下移" disabled={globalIdx === cards.length - 1} onClick={() => m.move(globalIdx, 1)} className={ICON_BTN}>
            <ArrowDownOutlined />
          </button>
          <button type="button" aria-label="编辑" onClick={() => m.setEditTarget(c.id)} className={ICON_BTN}>
            <EditOutlined />
          </button>
          <button type="button" aria-label="删除" onClick={() => m.remove(c.id)} className={`${ICON_BTN} hover:!text-[color:var(--danger)]`}>
            <DeleteOutlined />
          </button>
        </div>
      )}
    </div>
  );

  const ungrouped = cards.filter((c) => !c.group || !groups.includes(c.group));

  return (
    <div className="space-y-4">
      {ungrouped.length > 0 && (
        <div className="glass-soft divide-y divide-[color:var(--glass-border-soft)] overflow-hidden rounded-2xl">
          {ungrouped.map((c) => renderRow(c, cards.indexOf(c)))}
        </div>
      )}
      {groups.map((g) => {
        const list = cards.filter((c) => c.group === g);
        if (list.length === 0) return null;
        return (
          <div key={g}>
            <div className="mb-2 text-[11px] font-semibold tracking-wide fg-muted">{g}（{list.length}）</div>
            <div className="glass-soft divide-y divide-[color:var(--glass-border-soft)] overflow-hidden rounded-2xl">
              {list.map((c) => renderRow(c, cards.indexOf(c)))}
            </div>
          </div>
        );
      })}
      {cards.length === 0 && (
        <div className="glass-soft rounded-2xl px-4 py-6 text-center text-xs fg-faint">暂无卡片，点击「添加卡片」或导入书签</div>
      )}
    </div>
  );
}
