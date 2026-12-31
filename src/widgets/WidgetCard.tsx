import type { CSSProperties } from 'react';
import { WIDGETS } from './index';
import { CompactWidgetContext } from './ui';

const cardShellStyle: CSSProperties = {
  width: '100%',
  height: '100%',
  boxSizing: 'border-box',
  background: 'var(--card-bg)',
  color: 'var(--card-fg)',
  borderRadius: 18,
  padding: 10,
  overflow: 'hidden',
  fontSize: 12,
  lineHeight: 1.45,
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  minHeight: 0,
};

/** 把小组件当作首页卡片挂件渲染：铺满卡片容器，超出部分裁掉，不出现滚动条 */
export function WidgetCard({ kind }: { kind: string }) {
  const entry = WIDGETS.find((item) => item.key === kind);
  return (
    <div style={cardShellStyle} data-widget-card={kind}>
      {entry ? (
        <CompactWidgetContext.Provider value={true}>
          <entry.component />
        </CompactWidgetContext.Provider>
      ) : (
        <span style={{ fontSize: 12, color: 'inherit', opacity: 0.62 }}>未知挂件：{kind}</span>
      )}
    </div>
  );
}
