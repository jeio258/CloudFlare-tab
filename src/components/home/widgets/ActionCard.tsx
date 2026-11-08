import { getWidgetCtx } from './ctx';

// 动作卡：图标 + 文案，整块可点
export function ActionCard({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="glass-hover flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[color:var(--accent)]">
      <img src={icon} alt="" className="h-6 w-6 object-contain" />
      <span className="fg text-[10px] font-medium">{label}</span>
    </button>
  );
}

export function BookmarksCard() {
  return <ActionCard icon="/favicon.ico" label="书签管理" onClick={() => getWidgetCtx().openCards()} />;
}

export function SettingsCard() {
  return <ActionCard icon="/favicon.ico" label="设置中心" onClick={() => getWidgetCtx().openSettings()} />;
}

export function DisguiseCard() {
  return <ActionCard icon="/favicon.ico" label="伪装助手" onClick={() => window.dispatchEvent(new CustomEvent('cftab:disguise-toggle'))} />;
}
