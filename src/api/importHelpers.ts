import { post as apiPost } from './client';
import type { Group, Settings } from '../model/types';

/** /api/tools/getWebsiteInfo 返回的站点信息 */
export interface SiteInfo {
  title?: string;
  description?: string;
  icon?: string;
}

/** 导入解析后的卡片（书签/旧版数据共用的最小字段） */
export interface ImportCard {
  label: string;
  link: string;
  icon: string;
  description: string;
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

export async function fetchWebsiteInfo(link: string): Promise<SiteInfo | null> {
  if (!link.trim()) return null;
  const r = await apiPost<SiteInfo>('/api/tools/getWebsiteInfo', { url: link });
  return r.code === 200 && r.data ? r.data : null;
}

/**
 * 并发受限的任务池，供批量补全复用。
 * isCancelled 在每张卡片开始前检查，取消后不再调度新任务，已在途任务自然收尾。
 */
export async function runPool<T>(
  items: T[],
  limit: number,
  task: (item: T) => Promise<boolean>,
  onProgress: (done: number, failed: T[]) => void,
  isCancelled: () => boolean,
): Promise<{ done: number; ok: number; failed: T[] }> {
  let next = 0;
  let done = 0;
  let ok = 0;
  const failed: T[] = [];
  const worker = async () => {
    while (!isCancelled()) {
      const i = next++;
      if (i >= items.length) return;
      let success = false;
      try { success = await task(items[i]); } catch { success = false; }
      done += 1;
      if (success) ok += 1;
      else failed.push(items[i]);
      onProgress(done, [...failed]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return { done, ok, failed };
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** 逐层解开被字符串化的 JSON（旧版 localStorage 常见多层编码） */
function decodeJson(value: unknown): unknown {
  let cur = value;
  for (let i = 0; i < 4 && typeof cur === 'string'; i++) {
    try { cur = JSON.parse(cur); } catch { return cur; }
  }
  return cur;
}

function toImportCard(value: unknown): ImportCard | null {
  if (!isRecord(value)) return null;
  const link = String(value.link ?? value.url ?? '').trim();
  if (!link) return null;
  return {
    label: String(value.label ?? value.title ?? value.name ?? '').trim() || link,
    link,
    icon: String(value.icon ?? '').trim() || '/logo.svg',
    description: String(value.description ?? value.desc ?? '').trim(),
  };
}

function toImportGroups(value: unknown): ImportGroup[] {
  if (!Array.isArray(value)) return [];
  const groups: ImportGroup[] = [];
  for (const raw of value) {
    if (!isRecord(raw)) continue;
    const name = String(raw.name ?? raw.label ?? '').trim() || '分组';
    const rawCards = Array.isArray(raw.cards) ? raw.cards : Array.isArray(raw.children) ? raw.children : [];
    const cards = rawCards.map(toImportCard).filter((c): c is ImportCard => c !== null);
    if (cards.length) groups.push({ name, cards });
  }
  return groups;
}

/**
 * 兼容三种旧版数据形态：
 * 1. { listData: [{ label, children: [{ label, link, icon, description }] }] }
 * 2. { groups: [{ name, cards: [...] }] }
 * 3. persist:appData 原文 { listData: "<json string>" }
 */
export function parseLegacyGroups(text: string): ImportGroup[] {
  const root = decodeJson(text);
  if (!isRecord(root)) return [];
  const listData = decodeJson(root.listData);
  if (Array.isArray(listData)) return toImportGroups(listData);
  return toImportGroups(root.groups);
}

/** 校验 JSON 备份必须包含 groups 与 settings */
export function parseBackup(text: string): BackupData | null {
  const parsed = decodeJson(text);
  if (!isRecord(parsed) || !Array.isArray(parsed.groups) || !isRecord(parsed.settings)) return null;
  const groups = parsed.groups.filter(
    (g): g is Group => isRecord(g)
      && typeof g.id === 'string'
      && typeof g.name === 'string'
      && Array.isArray(g.cards),
  );
  if (!groups.length) return null;
  return {
    groups,
    activeGroup: typeof parsed.activeGroup === 'string' ? parsed.activeGroup : undefined,
    settings: parsed.settings as unknown as Settings,
  };
}
