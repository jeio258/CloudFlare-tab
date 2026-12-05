import type { CSSProperties } from 'react';
import { WIDGETS } from './index';
import { CompactWidgetContext } from './ui';

export interface WidgetCardProps {
  /** WIDGETS 里的 key */
  kind: string;
  /** 卡片宽度（px），缺省铺满父容器；首页网格里跨 2 列 = 160 */
  width?: number;
  /** 卡片高度（px），缺省铺满父容器；首页网格 1 行 = 64 */
  height?: number;
}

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

/** 把小组件当作首页卡片挂件渲染：内容超出卡片的部分裁掉，不出现滚动条 */
export function WidgetCard({ kind, width, height }: WidgetCardProps) {
  const entry = WIDGETS.find((item) => item.key === kind);
  return (
    <div
      style={{ ...cardShellStyle, width: width ?? '100%', height: height ?? '100%' }}
      data-widget-card={kind}
    >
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

