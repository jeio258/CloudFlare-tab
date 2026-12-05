import { DEFAULT_DATA, DEFAULT_SETTINGS, createCard } from './defaults';
import type { AppData, CardItem, Engine, Group, Settings } from './types';
import { DEFAULT_ENGINES } from './defaults';

type Dict = Record<string, unknown>;
const isDict = (v: unknown): v is Dict => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * 设置归一化：以默认值为骨架逐分区逐字段合并。
 * 1) 缺失分区/字段 → 补默认值（旧快照、云端旧版本都能安全导入）；
 * 2) 类型不符 → 保留默认值（防止 string 写进 number 字段导致渲染异常）。
 */
function normalizeSettings(raw: unknown): Settings {
  const source = isDict(raw) ? raw : {};
  const out: Dict = {};
  for (const section of Object.keys(DEFAULT_SETTINGS) as Array<keyof Settings>) {
    const defaults = DEFAULT_SETTINGS[section] as unknown as Dict;
    const incoming = isDict(source[section]) ? (source[section] as Dict) : {};
    const merged: Dict = { ...defaults };
    for (const key of Object.keys(defaults)) {
      const value = incoming[key];
      if (value === undefined) continue;
      if (typeof value === typeof defaults[key]) merged[key] = value;
    }
    out[section] = merged;
  }
  return out as unknown as Settings;
}

const CARD_TYPES = new Set(['link', 'folder', 'widget']);
const SHOW_TYPES = new Set(['icon-h', 'icon', 'text']);
const OPEN_TARGETS = new Set(['global', 'newTab', 'self', 'popup']);

/** 卡片归一化：必填字段补齐、非法值回退默认；子卡片递归（深度上限 3） */
function normalizeCard(raw: unknown, depth = 0): CardItem | null {
  if (!isDict(raw) || depth > 3) return null;
  const base = createCard({
    label: typeof raw.label === 'string' ? raw.label : '',
    link: typeof raw.link === 'string' ? raw.link : '',
  });
  const pickString = (key: keyof CardItem, fallback: string) => (typeof raw[key] === 'string' ? (raw[key] as string) : fallback);
  const pickNumber = (key: keyof CardItem, fallback: number) => (typeof raw[key] === 'number' && Number.isFinite(raw[key]) ? (raw[key] as number) : fallback);

  const card: CardItem = {
    ...base,
    id: typeof raw.id === 'string' && raw.id ? raw.id : base.id,
    type: CARD_TYPES.has(String(raw.type)) ? (raw.type as CardItem['type']) : 'link',
    label: base.label,
    description: pickString('description', ''),
    link: base.link,
    icon: pickString('icon', base.icon),
    w: Math.max(1, Math.round(pickNumber('w', base.w))),
    h: Math.max(1, Math.round(pickNumber('h', base.h))),
    showType: SHOW_TYPES.has(String(raw.showType)) ? (raw.showType as CardItem['showType']) : base.showType,
    openTarget: OPEN_TARGETS.has(String(raw.openTarget)) ? (raw.openTarget as CardItem['openTarget']) : base.openTarget,
  };
  for (const key of ['backgroundColor', 'fontColor', 'internalLink', 'widget'] as const) {
    if (typeof raw[key] === 'string') card[key] = raw[key] as string;
  }
  for (const key of ['iconPadding', 'x', 'y'] as const) {
    if (typeof raw[key] === 'number' && Number.isFinite(raw[key])) card[key] = raw[key] as number;
  }
  if (raw.network === 'public' || raw.network === 'private') card.network = raw.network;
  if (Array.isArray(raw.children)) {
    card.children = raw.children
      .map((child) => normalizeCard(child, depth + 1))
      .filter((child): child is CardItem => child !== null);
  }
  return card;
}

function normalizeGroup(raw: unknown, index: number): Group | null {
  if (!isDict(raw)) return null;
  const cards = Array.isArray(raw.cards)
    ? raw.cards.map((c) => normalizeCard(c)).filter((c): c is CardItem => c !== null)
    : [];
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `group-${index}`,
    name: typeof raw.name === 'string' ? raw.name : `分组 ${index + 1}`,
    cards,
  };
}

/** 应用数据归一化：groups 非法时回退默认，activeGroup 不存在时取第一个分组 */
export function normalizeAppData(raw: unknown): AppData {
  const source = isDict(raw) ? raw : {};
  const groups = Array.isArray(source.groups)
    ? source.groups.map((g, i) => normalizeGroup(g, i)).filter((g): g is Group => g !== null)
    : [];
  // 空数组是合法的“用户清空”状态：保留为空分组而不是塞回默认卡片；
  // 只有 groups 缺失/非法时才回退默认数据。
  const safeGroups = Array.isArray(source.groups)
    ? (groups.length ? groups : [{ id: 'default', name: '默认', cards: [] }])
    : DEFAULT_DATA.groups;
  const activeGroup = typeof source.activeGroup === 'string' && safeGroups.some((g) => g.id === source.activeGroup)
    ? source.activeGroup
    : safeGroups[0].id;
  return { groups: safeGroups, activeGroup, settings: normalizeSettings(source.settings) };
}

/** 搜索引擎归一化：非法条目丢弃、key 去重；为空则回退默认引擎 */
export function normalizeEngines(raw: unknown): Engine[] {
  if (!Array.isArray(raw)) return DEFAULT_ENGINES;
  const seen = new Set<string>();
  const list: Engine[] = [];
  for (const item of raw) {
    if (!isDict(item)) continue;
    const key = typeof item.key === 'string' ? item.key.trim() : '';
    const url = typeof item.url === 'string' ? item.url.trim() : '';
    if (!key || !url || seen.has(key)) continue;
    seen.add(key);
    list.push({
      key,
      name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : key,
      url,
      icon: typeof item.icon === 'string' && item.icon ? item.icon : '/logo.svg',
    });
  }
  return list.length ? list : DEFAULT_ENGINES;
}
