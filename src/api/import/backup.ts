import type { BackupData } from '../../model/transfer';
import type { Group, Settings } from '../../model/types';
import { decodeJson, isRecord } from './json';

/** 校验 JSON 备份必须包含 groups(可为空数组) 与 settings */
export function parseBackup(text: string): BackupData | null {
  const parsed = decodeJson(text);
  if (!isRecord(parsed) || !Array.isArray(parsed.groups) || !isRecord(parsed.settings)) return null;
  const groups = parsed.groups.filter(
    (g): g is Group => isRecord(g)
      && typeof g.id === 'string'
      && typeof g.name === 'string'
      && Array.isArray(g.cards),
  );
  return {
    groups,
    activeGroup: typeof parsed.activeGroup === 'string' ? parsed.activeGroup : undefined,
    settings: parsed.settings as unknown as Settings,
  };
}
