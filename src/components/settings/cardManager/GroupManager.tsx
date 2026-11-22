// 分组管理分区：改名 / 删除 / 新增
import { Input } from 'antd';
import { PlusOutlined, DeleteOutlined, CheckOutlined } from '@ant-design/icons';
import type { CardManagerApi } from './useCardManager';
import { focusRing, GlassBtn } from '../panels/ui';

const ICON_BTN =
  `flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[color:var(--fg-muted)] transition hover:bg-[color:var(--glass-bg-hover)] hover:text-[color:var(--fg)] ${focusRing}`;

export function GroupManager({ m }: { m: CardManagerApi }) {
  return (
    <div className="glass rounded-2xl p-4">
      <div className="mb-2 text-[13px] font-semibold fg">分组管理</div>
      <div className="space-y-2">
        {m.groups.length === 0 && (
          <div className="rounded-xl border border-[color:var(--glass-border-soft)] px-4 py-3 text-xs fg-faint">暂无分组，卡片默认未分组</div>
        )}
        {m.groups.map((g) => (
          <div key={g} className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[color:var(--glass-border-soft)] bg-[color:var(--glass-bg)] p-2">
            <Input
              size="small"
              value={m.renameMap[g] ?? g}
              onChange={(e) => m.setRenameMap((map) => ({ ...map, [g]: e.target.value }))}
              className="min-w-0 flex-1"
            />
            <button type="button" aria-label="确认改名" onClick={() => m.renameGroup(g)} className={ICON_BTN}>
              <CheckOutlined />
            </button>
            <button type="button" aria-label="删除分组" onClick={() => m.deleteGroup(g)} className={`${ICON_BTN} hover:!text-[color:var(--danger)]`}>
              <DeleteOutlined />
            </button>
          </div>
        ))}
        <div className="flex min-h-[44px] items-center gap-2 pt-1">
          <Input size="small" value={m.newGroup} onChange={(e) => m.setNewGroup(e.target.value)} placeholder="新分组名" className="min-w-0 flex-1" />
          <GlassBtn variant="primary" className="shrink-0" onClick={m.addGroup}>
            <PlusOutlined /> 添加分组
          </GlassBtn>
        </div>
      </div>
    </div>
  );
}
