import { DEFAULT_SETTINGS } from '../../src/model/defaults';

/**
 * 分享页数据脱敏：默认拒绝（字段不在白名单就丢弃），
 * 避免以后新增的私有字段通过分享页泄露。
 */
const CARD_FIELDS = [
  'id', 'type', 'label', 'description', 'link', 'icon',
  'w', 'h', 'showType', 'openTarget', 'iconPadding',
  'backgroundColor', 'fontColor', 'widget', 'x', 'y',
] as const;

const MAX_DEPTH = 3;


type Dict = Record<string, unknown>;
const isDict = (v: unknown): v is Dict => typeof v === 'object' && v !== null && !Array.isArray(v);

/** 内网地址/私有网络卡片不进入分享；其余字段按白名单重建 */
function publicCard(raw: unknown, depth: number): Dict | null {
  if (!isDict(raw) || depth > MAX_DEPTH) return null;
  if (raw.network === 'private') return null;
  const card: Dict = {};
  for (const key of CARD_FIELDS) {
    const value = raw[key];
    if (value === undefined || value === null) continue;
    if (typeof value === 'number' || typeof value === 'string') card[key] = value;
  }
  if (Array.isArray(raw.children)) {
    card.children = raw.children
      .map((child) => publicCard(child, depth + 1))
      .filter((child): child is Dict => child !== null);
  }
  return typeof card.link === 'string' || typeof card.id === 'string' ? card : null;
}

/**
 * 设置按「分区 → 字段」双层白名单投影：
 * 只保留 DEFAULT_SETTINGS 里存在的字段，未知分区/未知字段一律丢弃；
 * 分享自身的 share 分区（含分享码）不对外，open.network 强制公网。
 */
function publicSettings(raw: unknown): Dict {
  const out: Dict = {};
  if (!isDict(raw)) return out;
  for (const section of Object.keys(DEFAULT_SETTINGS) as Array<keyof typeof DEFAULT_SETTINGS>) {
    if (section === 'share') continue;
    const source = raw[section];
    if (!isDict(source)) continue;
    const clean: Dict = {};
    for (const field of Object.keys(DEFAULT_SETTINGS[section])) {
      const value = source[field];
      if (value !== undefined) clean[field] = value;
    }
    out[section] = clean;
  }
  if (isDict(out.open)) out.open = { ...out.open, network: 'public' };
  return out;
}

export function publicSnapshot(raw: unknown): unknown {
  if (!isDict(raw) || !Array.isArray(raw.groups)) return null;
  const groups = raw.groups
    .map((g) => {
      if (!isDict(g) || !Array.isArray(g.cards)) return null;
      return {
        id: typeof g.id === 'string' ? g.id : '',
        name: typeof g.name === 'string' ? g.name : '',
        cards: g.cards.map((c) => publicCard(c, 0)).filter((c): c is Dict => c !== null),
      };
    })
    .filter((g): g is { id: string; name: string; cards: Dict[] } => g !== null);

  return {
    groups,
    activeGroup: typeof raw.activeGroup === 'string' ? raw.activeGroup : (groups[0]?.id ?? ''),
    settings: publicSettings(raw.settings),
  };
}
