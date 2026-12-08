import type { CardItem, OpenSettings } from '../../model/types';

export const hostOf = (link: string) => {
  if (!link) return '';
  try { return new URL(link).hostname.replace(/^www\./, ''); } catch { return ''; }
};

// 标题只取卡片 label（由「获取信息」写入官方标题），不再用域名兜底
// 签名只要求最小结构：首页卡片与分享页卡片（字段均可选）共用同一套渲染规则
type TitleIconFields = { label?: string; icon?: string };
export const titleOf = (card: TitleIconFields) => (card.label ?? '').trim();
export const iconOf = (card: TitleIconFields) => (card.icon ?? '').trim() || '/logo.svg';

/** 内网优先时使用内部链接，公网优先时使用外链；缺一项则回退到另一项。 */
export const hrefOf = (card: CardItem, globalNetwork: OpenSettings['network']) => {
  const network = card.network ?? globalNetwork;
  const external = (card.link || '').trim();
  const internal = (card.internalLink || '').trim();
  return network === 'private' ? (internal || external) : (external || internal);
};

export const targetOf = (card: CardItem, globalTarget: OpenSettings['target']): '_self' | '_blank' =>
  card.openTarget === 'self' ? '_self'
    : card.openTarget === 'newTab' ? '_blank'
      : card.openTarget === 'popup' ? '_self'
        : (globalTarget === 'self' ? '_self' : '_blank');

export const isPopup = (card: CardItem) => card.openTarget === 'popup';
