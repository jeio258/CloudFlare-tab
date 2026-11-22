// 重置回退：分类重置（设置 / 卡片 / 全部）
import { useState } from 'react';
import { message } from 'antd';
import { useSite, DEFAULT_CARDS } from '../../../store/site';
import { DEFAULT_SETTINGS } from '../../../store/settings';
import { STORAGE_KEYS, keysWithPrefix, removeKey } from '../../../lib/storage';
import { Pane, Section, Group, Row, Hint, GlassBtn } from './ui';

// 危险行只染底色不加外框：行位于 Group 内，单独描边会切断分段观感
const dangerTint = 'bg-[color:var(--danger)]/10';
const dangerLabel = 'text-[color:var(--danger)]';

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
      <Section title="重置">
        <Group>
          <Row label="重置设置" desc="全部设置恢复默认，卡片保留">
            <GlassBtn onClick={resetSettingsOnly}>重置</GlassBtn>
          </Row>
          <Row label="重置卡片" desc={`恢复默认 ${DEFAULT_CARDS.length} 张卡片（当前 ${cards.length} 张）`}>
            <GlassBtn onClick={resetCards}>重置</GlassBtn>
          </Row>
          <Row
            className={dangerTint}
            label={<span className={dangerLabel}>全部重置</span>}
            desc={<span className={`${dangerLabel} opacity-75`}>设置与卡片全部恢复默认，不可恢复</span>}
          >
            <GlassBtn variant="danger" onClick={resetAllFn}>
              重置
            </GlassBtn>
          </Row>
        </Group>
        {all && <Hint>已全部重置完成。</Hint>}
      </Section>
      {/* 数据清理只覆盖本设备可清除项，云端数据走「数据同步」面板 */}
      <Section title="数据清理">
        <Group>
          <Row label="清除搜索历史" desc="删除本设备记录的搜索历史">
            <GlassBtn
              onClick={() => {
                removeKey(STORAGE_KEYS.searchHistory);
                message.success('搜索历史已清除');
              }}
            >
              清除
            </GlassBtn>
          </Row>
          <Row
            className={dangerTint}
            label={<span className={dangerLabel}>清除全部本地数据</span>}
            desc={
              <span className={`${dangerLabel} opacity-75`}>删除本设备全部 localStorage（设置/卡片/缓存），不可恢复</span>
            }
          >
            <GlassBtn
              variant="danger"
              onClick={() => {
                if (!confirm('将清除本设备全部本地数据并刷新页面，确认继续？')) return;
                // 本应用数据全在 persist: 前缀下（见 STORAGE_KEYS），按前缀清除等价于清空本地数据
                keysWithPrefix('persist:').forEach(removeKey);
                location.reload();
              }}
            >
              清除
            </GlassBtn>
          </Row>
        </Group>
      </Section>
    </Pane>
  );
}
