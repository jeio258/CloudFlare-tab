import { createContext, useContext } from 'react';
import type { CSSProperties, ReactNode } from 'react';

const panelStyle: CSSProperties = {
  width: '100%',
  minWidth: 0,
  boxSizing: 'border-box',
  background: 'var(--card-bg)',
  color: 'var(--card-fg)',
  borderRadius: 14,
  padding: '12px 14px',
  boxShadow: '0 1px 2px rgb(0 0 0 / 8%)',
  fontSize: 13,
  lineHeight: 1.6,
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
};

const headerStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  minHeight: 20,
};

const titleStyle: CSSProperties = {
  fontSize: 14,
  fontWeight: 600,
  color: 'inherit',
};

export const subtleStyle: CSSProperties = {
  fontSize: 12,
  color: 'inherit',
  opacity: 0.62,
};

export const rowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  minWidth: 0,
};

export const inputStyle: CSSProperties = {
  width: '100%',
  minWidth: 0,
  boxSizing: 'border-box',
  border: '1px solid #e3e6eb',
  borderRadius: 8,
  padding: '4px 8px',
  fontSize: 12,
  lineHeight: '20px',
  color: 'var(--panel-fg)',
  background: 'var(--panel-bg)',
  outline: 'none',
};

export const buttonStyle: CSSProperties = {
  flex: 'none',
  border: '1px solid #e3e6eb',
  borderRadius: 8,
  background: '#f7f8fa',
  color: 'inherit',
  fontSize: 12,
  lineHeight: '20px',
  padding: '4px 10px',
  cursor: 'pointer',
};

/** 挂件形态：由 WidgetCard 置为 true，去掉面板留白与标题行，只把内容铺满小卡片 */
export const CompactWidgetContext = createContext(false);

/** textarea / iframe 的高度策略：挂件里铺满剩余高度，面板里给固定初始高度 */
export function useFillAreaStyle(panelMinHeight: number): CSSProperties {
  const compact = useContext(CompactWidgetContext);
  return compact
    ? { flex: '1 1 0', minHeight: 0, resize: 'none' }
    : { minHeight: panelMinHeight, resize: 'vertical' };
}

const compactCardStyle: CSSProperties = {
  ...panelStyle,
  height: '100%',
  minHeight: 0,
  padding: 0,
  borderRadius: 0,
  boxShadow: 'none',
  background: 'transparent',
  fontSize: 12,
  lineHeight: 1.45,
  gap: 4,
  overflow: 'hidden',
};

/** 组件面板外壳（面板/抽屉里的完整形态）；挂件形态请用 WidgetCard */
export function WidgetShell({
  title,
  extra,
  children,
}: {
  title: string;
  extra?: ReactNode;
  children: ReactNode;
}) {
  const compact = useContext(CompactWidgetContext);
  return (
    <div style={compact ? compactCardStyle : panelStyle}>
      {!compact && (
        <div style={headerStyle}>
          <span style={titleStyle}>{title}</span>
          {extra}
        </div>
      )}
      {compact && extra != null && <div className="widget-compact-extra">{extra}</div>}
      {children}
    </div>
  );
}

export function Loading() {
  return <span style={subtleStyle}>加载中…</span>;
}

export function ErrorText({ children }: { children: ReactNode }) {
  return <span style={{ fontSize: 12, color: '#b26a00' }}>{children}</span>;
}
