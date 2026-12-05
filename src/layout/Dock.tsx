import { useApp } from '../model/store';

export function Dock() {
  const { dock } = useApp((s) => s.settings);
  const groups = useApp((s) => s.groups);
  if (!dock.show) return null;
  const items = groups.flatMap((g) => g.cards).slice(0, 8);
  if (!items.length) return null;
  return (
    <div className={`dock${dock.magnify ? ' magnify' : ''}`} style={{ bottom: dock.bottom, gap: dock.gap, background: dock.background ? undefined : 'transparent' }}>
      {items.map((c) => (
        <div key={c.id} className="item" title={c.label}
          style={{ width: dock.size, height: dock.size }}
          onClick={() => window.open(c.link, '_blank', 'noopener,noreferrer')}>
          <img src={c.icon || '/logo.svg'} alt={c.label} />
        </div>
      ))}
    </div>
  );
}
