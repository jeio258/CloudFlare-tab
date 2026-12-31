import { createCard } from './defaults';
import { newId } from './constants';
import { faviconFallbackUrl } from '../shared/icons';
import type { CardItem, Engine, Group, Settings } from './types';

/** 导入解析后的卡片（书签 / 旧版 GoTab / 旧版 CloudFlare-tab 共用的中间结构） */
export interface ImportCard {
  type?: 'link' | 'folder';
  label: string;
  link: string;
  icon: string;
  description: string;
  internalLink?: string;
  openTarget?: 'global' | 'newTab' | 'self' | 'popup';
  network?: 'public' | 'private';
  x?: number;
  y?: number;
  children?: ImportCard[];
}

export interface ImportGroup {
  name: string;
  cards: ImportCard[];
}

/** JSON 备份解析结果 */
export interface BackupData {
  groups: Group[];
  activeGroup?: string;
  settings: Settings;
}

/** 旧版 GoTab 数据解析结果：分组卡片 + 可迁移的引擎与设置分片 */
export interface LegacyImport {
  groups: ImportGroup[];
  engines: Engine[];
  settings: Partial<Record<keyof Settings, Record<string, unknown>>>;
  modules: string[];
  groupCount: number;
  cardCount: number;
  folderCount: number;
}

/** 导入卡片 → 我方卡片（图标缺省按链接生成 faviconsnap 兜底；保留文件夹/内网/打开方式/自由坐标） */
export function importCardToCardItem(c: ImportCard): CardItem {
  if (c.type === 'folder') {
    const base = createCard({ label: c.label || '文件夹', link: '' });
    return {
      ...base,
      type: 'folder',
      label: c.label || '文件夹',
      description: c.description ?? '',
      link: '',
      icon: c.icon || '/logo.svg',
      openTarget: 'global',
      children: (c.children ?? []).map((child) => importCardToCardItem({ ...child, type: 'link' })),
    };
  }
  const link = (c.link ?? '').trim();
  const icon = c.icon && c.icon !== '/logo.svg'
    ? c.icon
    : (link ? faviconFallbackUrl(link.startsWith('http') ? link : `https://${link}`) : '');
  return createCard({
    label: c.label || link,
    link,
    description: c.description ?? '',
    icon,
    ...(c.internalLink ? { internalLink: c.internalLink } : {}),
    ...(c.network ? { network: c.network } : {}),
    ...(c.openTarget ? { openTarget: c.openTarget } : {}),
    ...(typeof c.x === 'number' ? { x: c.x } : {}),
    ...(typeof c.y === 'number' ? { y: c.y } : {}),
  });
}

/** 复制现有分组并收集已有链接（用于按链接去重） */
function cloneGroups(existing: Group[]): { groups: Group[]; used: Set<string> } {
  const groups = existing.map((g) => ({ ...g, cards: [...g.cards] }));
  const used = new Set(groups.flatMap((g) => g.cards.map((c) => c.link)).filter(Boolean));
  return { groups, used };
}

/** 按分组名追加卡片；没有同名分组则新建 */
function appendByGroupName(groups: Group[], name: string, cards: CardItem[]): void {
  if (!cards.length) return;
  const exist = groups.find((g) => g.name === name);
  if (exist) exist.cards.push(...cards);
  else groups.push({ id: newId(), name, cards });
}

/**
 * 分组导入合并（纯函数）：
 * - merge：按分组名合并、按链接去重；
 * - append：按分组名追加、保留重复链接（书签导入）。
 */
export function mergeImportGroups(
  existing: Group[],
  incoming: ImportGroup[],
  mode: 'merge' | 'append',
): { groups: Group[]; added: CardItem[] } {
  const { groups, used } = cloneGroups(existing);
  const added: CardItem[] = [];
  for (const inc of incoming) {
    const cards: CardItem[] = [];
    for (const raw of inc.cards) {
      const card = importCardToCardItem(raw);
      if (card.type === 'link') {
        if (!card.link) continue;
        if (mode === 'merge' && used.has(card.link)) continue;
        used.add(card.link);
      }
      cards.push(card);
      added.push(card);
    }
    appendByGroupName(groups, inc.name, cards);
  }
  return { groups, added };
}

/** JSON 备份合并（纯函数）：保留完整卡片配置，按分组名合并、按链接去重 */
export function mergeBackupGroups(
  existing: Group[],
  data: BackupData,
): { groups: Group[]; added: number } {
  const { groups, used } = cloneGroups(existing);
  let added = 0;
  for (const inc of data.groups) {
    const cards: CardItem[] = [];
    for (const c of inc.cards) {
      if (!c.link || used.has(c.link)) continue;
      used.add(c.link);
      added += 1;
      cards.push({ ...c, id: newId() });
    }
    appendByGroupName(groups, inc.name, cards);
  }
  return { groups, added };
}

/** JSON 备份覆盖导入：解析当前分组（空分组时 activeGroup 为空并交由归一化兜底） */
export function resolveOverwriteData(data: BackupData): { groups: Group[]; activeGroup: string; settings: Settings } {
  const activeGroup = data.activeGroup && data.groups.some((g) => g.id === data.activeGroup)
    ? data.activeGroup
    : (data.groups[0]?.id ?? '');
  return { groups: data.groups, activeGroup, settings: data.settings };
}

/** 旧版 GoTab 覆盖导入：整组重建 ID，卡片按统一转换函数生成 */
export function buildOverwriteGroups(incoming: ImportGroup[]): { groups: Group[]; activeGroup: string } {
  const groups = incoming.map((g) => ({
    id: newId(),
    name: g.name,
    cards: g.cards.map((c) => importCardToCardItem(c)),
  }));
  return { groups, activeGroup: groups[0]?.id ?? '' };
}

/** 搜索引擎列表合并：按去掉 %s 占位与末尾斜杠后的 URL 去重 */
export function mergeEngines(existing: Engine[], incoming: Engine[]): Engine[] {
  const norm = (url: string) => url.replace(/%s/g, '').replace(/\/+$/, '').toLowerCase();
  const merged = [...existing];
  for (const engine of incoming) {
    if (!merged.some((e) => norm(e.url) === norm(engine.url))) merged.push(engine);
  }
  return merged;
}
