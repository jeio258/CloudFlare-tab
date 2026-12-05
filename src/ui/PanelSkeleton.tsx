/** 懒加载面板的占位：点击后立刻出反馈，避免“点了没反应” */
export function PanelSkeleton({ side = false }: { side?: boolean }) {
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        width: side ? 760 : '100%',
        maxWidth: '100%',
        background: '#fff',
        boxShadow: side ? '-8px 0 24px rgb(0 0 0 / 12%)' : 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
        pointerEvents: 'none',
        animation: 'panelSkelIn .12s ease',
      }}
    >
      <span
        style={{
          width: 20, height: 20, borderRadius: '50%',
          border: '2px solid rgb(0 0 0 / 12%)', borderTopColor: '#1677ff',
          animation: 'panelSkelSpin .7s linear infinite',
        }}
      />
      <style>{'@keyframes panelSkelSpin{to{transform:rotate(360deg)}}@keyframes panelSkelIn{from{opacity:0}to{opacity:1}}'}</style>
    </div>
  );
}
