// 重置回退：分类重置（设置 / 卡片 / 全部）
import { useState } from 'react';
import { Button, message } from 'antd';
import { useSite, DEFAULT_CARDS } from '../../../store/site';
import { DEFAULT_SETTINGS } from '../../../store/settings';
import { STORAGE_KEYS, keysWithPrefix, removeKey } from '../../../lib/storage';
import { Pane, Hint } from './ui';

// 危险区配色由 --danger 派生，避免在组件内写死红色
const dangerZone = {
  borderColor: 'color-mix(in srgb, var(--danger) 45%, transparent)',
  background: 'color-mix(in srgb, var(--danger) 10%, transparent)',
} as const;

export function ResetPanel() {
  const { updateSettings, cards, setCards, resetSettings } = useSite();
  const [all, setAll] = useState(false);

  const resetSettingsOnly = () => {
    if (!confirm('重置全部设置为默认值？（卡片保留）')) return;
    updateSettings({ ...DEFAULT_SETTINGS });
    message.success('设置已重置');
  };
  const resetCards = () => {
    if (!confirm('恢复默认卡片？（当前自定义卡片将被清除）')) return;
    setCards(DEFAULT_CARDS);
    setAll(false);
    message.success('卡片已重置');
  };
  const resetAllFn = () => {
    if (!confirm('重置全部设置与卡片？此操作不可恢复，确认继续？')) return;
    resetSettings();
    setAll(true);
    message.success('已全部重置');
  };

  return (
    <Pane>
      <Hint>重置仅影响本设备数据；云端数据不受影响，可在「数据同步」面板拉取恢复。</Hint>
      <div className="glass-soft flex items-center justify-between gap-3 rounded-xl px-4 py-3">
        <div>
          <div className="text-[13px] font-medium fg">重置设置</div>
          <div className="mt-0.5 text-xs fg-faint">全部设置恢复默认，卡片保留</div>
        </div>
        <Button size="small" onClick={resetSettingsOnly}>
          重置
        </Button>
      </div>
      <div className="glass-soft flex items-center justify-between gap-3 rounded-xl px-4 py-3">
        <div>
          <div className="text-[13px] font-medium fg">重置卡片</div>
          <div className="mt-0.5 text-xs fg-faint">恢复默认 {DEFAULT_CARDS.length} 张卡片（当前 {cards.length} 张）</div>
        </div>
        <Button size="small" onClick={resetCards}>
          重置
        </Button>
      </div>
      <div className="glass-soft flex items-center justify-between gap-3 rounded-xl px-4 py-3" style={dangerZone}>
        <div>
          <div className="text-[13px] font-medium text-[color:var(--danger)]">全部重置</div>
          <div className="mt-0.5 text-xs text-[color:var(--danger)] opacity-75">设置与卡片全部恢复默认，不可恢复</div>
        </div>
        <Button size="small" danger onClick={resetAllFn}>
          重置
        </Button>
      </div>
      {all && <div className="text-xs fg-muted">已全部重置完成。</div>}
      {/* 数据清理（对齐参考「找回数据/数据丢失/清理」族，本地子集） */}
      <div className="pt-1 text-[13px] font-semibold fg">数据清理</div>
      <div className="glass-soft flex items-center justify-between gap-3 rounded-xl px-4 py-3">
        <div>
          <div className="text-[13px] font-medium fg">清除搜索历史</div>
          <div className="mt-0.5 text-xs fg-faint">删除本设备记录的搜索历史</div>
        </div>
        <Button
          size="small"
          onClick={() => {
            removeKey(STORAGE_KEYS.searchHistory);
            message.success('搜索历史已清除');
          }}
        >
          清除
        </Button>
      </div>
      <div className="glass-soft flex items-center justify-between gap-3 rounded-xl px-4 py-3" style={dangerZone}>
        <div>
          <div className="text-[13px] font-medium text-[color:var(--danger)]">清除全部本地数据</div>
          <div className="mt-0.5 text-xs text-[color:var(--danger)] opacity-75">删除本设备全部 localStorage（设置/卡片/缓存），不可恢复</div>
        </div>
        <Button
          size="small"
          danger
          onClick={() => {
            if (!confirm('将清除本设备全部本地数据并刷新页面，确认继续？')) return;
            // 本应用数据全在 persist: 前缀下（见 STORAGE_KEYS），按前缀清除等价于清空本地数据
            keysWithPrefix('persist:').forEach(removeKey);
            location.reload();
          }}
        >
          清除
        </Button>
      </div>
    </Pane>
  );
}
