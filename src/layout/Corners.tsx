// 首页四角控件：与 GoTab 一致，每个动作只有一个入口
//   左上 功能面板（小组件）  右上 用户中心
//   左下 批量编辑            右下 设置
import { preloadPanels } from '../lib/preload';

interface Props {
  onPanel: () => void;
  onUser: () => void;
  onBatch: () => void;
  onSettings: () => void;
}

const S = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={d} /></svg>
);

export function Corners({ onPanel, onUser, onBatch, onSettings }: Props) {
  return (
    <>
      <div className="corner tl" onPointerEnter={preloadPanels}>
        <button className="ctl" aria-label="功能面板" title="功能面板（小组件）" onClick={onPanel}>
          {S('M4 7h16M4 12h16M4 17h10')}
        </button>
      </div>

      <div className="corner tr" onPointerEnter={preloadPanels}>
        <div className="avatar" title="用户中心" role="button" tabIndex={0} onClick={onUser} onKeyDown={(e) => e.key === 'Enter' && onUser()}>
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

      <div className="corner br" onPointerEnter={preloadPanels}>
        <button className="ctl" aria-label="设置" title="设置" onClick={onSettings}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3.2" />
            <path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" />
          </svg>
        </button>
      </div>
    </>
  );
}
