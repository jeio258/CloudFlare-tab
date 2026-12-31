/** 懒加载面板的占位：点击后立刻出反馈，避免“点了没反应” */
export function PanelSkeleton({ side = false }: { side?: boolean }) {
  return (
    <div className="panel-skeleton" style={{ width: side ? 860 : '100%' }}>
      <span className="panel-skeleton-spin" />
    </div>
  );
}
