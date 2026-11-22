// 批量操作分区：分组移动 / 删除 / 图标 / 字号与颜色
import { Input, InputNumber, Select } from 'antd';
import type { CardManagerApi } from './useCardManager';
import { focusRing, GlassBtn } from '../panels/ui';

const COLOR_INPUT =
  `h-8 w-10 shrink-0 cursor-pointer rounded-lg border border-[color:var(--glass-border-soft)] bg-transparent p-0.5 ${focusRing}`;

export function BatchToolbar({ m }: { m: CardManagerApi }) {
  return (
    <div className="glass space-y-2 rounded-2xl border-[color:var(--accent-weak)] p-4">
      <div className="flex min-h-[44px] items-center justify-between gap-2">
        <span className="text-xs fg-muted">已选 {m.selected.size} 张</span>
        <button
          type="button"
          onClick={m.selectAllOrNone}
          className={`rounded-md px-1.5 py-0.5 text-xs text-[color:var(--accent)] transition hover:bg-[color:var(--glass-bg-hover)] ${focusRing}`}
        >
          {m.selected.size === m.cards.length ? '全不选' : '全选'}
        </button>
      </div>
      <div className="flex min-h-[44px] flex-wrap items-center gap-2">
        <Select
          value={m.batchGroup}
          onChange={m.setBatchGroup}
          placeholder="移动到分组"
          size="small"
          className="min-w-32 flex-1"
          allowClear
          options={m.groups.map((g) => ({ value: g, label: g }))}
        />
        <GlassBtn className="shrink-0" onClick={m.batchMoveGroup}>
          移动
        </GlassBtn>
        <GlassBtn className="shrink-0" variant="danger" onClick={m.batchDelete}>
          删除
        </GlassBtn>
      </div>
      <div className="flex min-h-[44px] flex-wrap items-center gap-2">
        <Input size="small" value={m.batchIcon} onChange={(e) => m.setBatchIcon(e.target.value)} placeholder="批量设置图标 URL" className="min-w-32 flex-1" />
        <GlassBtn className="shrink-0" onClick={m.batchSetIcon}>
          应用
        </GlassBtn>
      </div>
      {/* 批量样式（对齐参考：批量调整字号/文字颜色/背景颜色） */}
      <div className="flex min-h-[44px] flex-wrap items-center gap-2 border-t border-[color:var(--glass-border-soft)] pt-2">
        <InputNumber
          size="small"
          min={9}
          max={28}
          value={m.batchFontSize}
          placeholder="字号"
          onChange={(v: number | null) => m.setBatchFontSize(v ?? null)}
          className="w-20"
          addonAfter="px"
        />
        <GlassBtn
          className="shrink-0"
          disabled={m.batchFontSize === null}
          onClick={() => m.batchApplyStyle({ fontSize: m.batchFontSize ?? undefined })}
        >
          应用字号
        </GlassBtn>
        <input
          type="color"
          aria-label="批量文字颜色"
          value={m.batchFontColor}
          onChange={(e) => m.setBatchFontColor(e.target.value)}
          className={COLOR_INPUT}
        />
        <GlassBtn className="shrink-0" onClick={() => m.batchApplyStyle({ fontColor: m.batchFontColor })}>
          文字色
        </GlassBtn>
        <input
          type="color"
          aria-label="批量背景颜色"
          value={m.batchBgColor}
          onChange={(e) => m.setBatchBgColor(e.target.value)}
          className={COLOR_INPUT}
        />
        <GlassBtn className="shrink-0" onClick={() => m.batchApplyStyle({ bgColor: m.batchBgColor })}>
          背景色
        </GlassBtn>
        <GlassBtn
          className="shrink-0"
          onClick={() => m.batchApplyStyle({ fontSize: undefined, fontColor: undefined, bgColor: undefined })}
        >
          清除样式
        </GlassBtn>
      </div>
    </div>
  );
}
