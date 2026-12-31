// 首页四角控件：左上 功能面板（小组件）、右上 头像（打开设置）、左下 批量编辑；右下不再保留设置齿轮
import { preloadPanels } from '../lib/preload';

interface Props {
  onPanel: () => void;
  onSettings: () => void;
  onBatch: () => void;
}

const S = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={d} /></svg>
);

export function Corners({ onPanel, onSettings, onBatch }: Props) {
  return (
    <>
      <div className="corner tl" onPointerEnter={preloadPanels}>
        <button className="ctl" aria-label="功能面板" title="功能面板（小组件）" onClick={onPanel}>
          {S('M4 7h16M4 12h16M4 17h10')}
        </button>
      </div>

      <div className="corner tr" onPointerEnter={preloadPanels}>
        <div className="avatar" title="设置" aria-label="设置" role="button" tabIndex={0} onClick={onSettings} onKeyDown={(e) => e.key === 'Enter' && onSettings()}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="8.5" r="3.6" />
            <path d="M4.8 20c0-3.6 3.2-5.6 7.2-5.6s7.2 2 7.2 5.6" />
          </svg>
        </div>
      </div>

      <div className="corner bl" onPointerEnter={preloadPanels}>
        <button className="ctl" aria-label="批量编辑" title="批量编辑" onClick={onBatch}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" />
          </svg>
        </button>
      </div>
    </>
  );
}
