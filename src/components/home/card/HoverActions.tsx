// hover 编辑/删除（对齐截图：编辑左上/删除右上，36px 玻璃圆钮，骑跨卡顶）
import type { HomeCard } from '../../../api/types';

interface Props {
  card: HomeCard;
  onEditCard?: (id: string) => void;
  onDelete: (id: string) => void;
}

const BTN =
  'absolute -top-4 z-20 hidden h-9 w-9 items-center justify-center rounded-full glass-strong text-base group-hover:flex focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)]';

export default function HoverActions({ card, onEditCard, onDelete }: Props) {
  return (
    <>
      {onEditCard && (
        <button
          type="button"
          aria-label={`编辑 ${card.title}`}
          onClick={() => onEditCard(card.id)}
          className={`${BTN} -left-1.5 fg-muted hover:text-[color:var(--fg)]`}
        >
          ✎
        </button>
      )}
      <button
        type="button"
        aria-label={`删除 ${card.title}`}
        onClick={() => {
          if (confirm(`删除卡片「${card.title}」？`)) onDelete(card.id);
        }}
        className={`${BTN} -right-1.5 fg-muted hover:text-[color:var(--danger)]`}
      >
        ×
      </button>
    </>
  );
}
