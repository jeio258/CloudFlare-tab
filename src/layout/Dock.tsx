import { useApp } from '../model/store';
import { hrefOf, iconOf, titleOf } from './cards/cardLink';

export function Dock() {
  const { dock, open } = useApp((s) => s.settings);
  const groups = useApp((s) => s.groups);
  if (!dock.show) return null;
  const items = groups
    .flatMap((g) => g.cards)
    .filter((c) => c.type === 'link' && hrefOf(c, open.network))
    .slice(0, 8);
  if (!items.length) return null;
  return (
    <div className={`dock${dock.magnify ? ' magnify' : ''}`} style={{ bottom: dock.bottom, gap: dock.gap, background: dock.background ? undefined : 'transparent' }}>
      {items.map((c) => {
        const href = hrefOf(c, open.network);
        return (
          <div key={c.id} className="item" title={titleOf(c)}
            style={{ width: dock.size, height: dock.size }}
            onClick={() => window.open(href, '_blank', 'noopener,noreferrer')}>
            <img src={iconOf(c)} alt={titleOf(c)} />
          </div>
        );
      })}
    </div>
  );
}
