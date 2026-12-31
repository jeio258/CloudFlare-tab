// 云端快照同步：推送/拉取/清空只在这里实现（用户中心与重置回退共用）
import { get, post } from './client';
import { useApp } from '../model/store';
import { DEFAULT_ENGINES, DEFAULT_SETTINGS } from '../model/defaults';
import { readJson, readRaw, writeJson, writeRaw } from '../lib/storage';
import type { Engine, Group, Settings } from '../model/types';

/** 快照结构版本：结构变化时递增，pull 侧按版本做兼容 */
const SNAPSHOT_VERSION = 3;

/** 小组件本地内容（便签/倒计时/内嵌页）随快照一起备份 */
interface WidgetSnapshot {
  note: string;
  countdown: unknown;
  iframe: string;
  /** 搜索历史（纯文本） */
  searchHistory: string[];
  /** 待办清单（可选：旧快照缺失时不覆盖本地） */
  todo?: unknown;
}

interface CloudSnapshot {
  schemaVersion: number;
  groups: Group[];
  activeGroup: string;
  settings: Settings;
  engines: Engine[];
  widgets: WidgetSnapshot;
}

const WIDGET_KEYS = { note: 'note', countdown: 'countdown', iframe: 'iframe', searchHistory: 'search-history', todo: 'todo' } as const;

const collectWidgets = (): WidgetSnapshot => ({
  note: readRaw(WIDGET_KEYS.note) ?? '',
  countdown: readJson<unknown>(WIDGET_KEYS.countdown, null),
  iframe: readRaw(WIDGET_KEYS.iframe) ?? '',
  searchHistory: readJson<string[]>(WIDGET_KEYS.searchHistory, []),
  todo: readJson<unknown>(WIDGET_KEYS.todo, []),
});

const applyWidgets = (widgets: WidgetSnapshot | undefined) => {
  if (!widgets) return;
  writeRaw(WIDGET_KEYS.note, typeof widgets.note === 'string' ? widgets.note : '');
  writeJson(WIDGET_KEYS.countdown, widgets.countdown ?? null);
  writeRaw(WIDGET_KEYS.iframe, typeof widgets.iframe === 'string' ? widgets.iframe : '');
  writeJson(WIDGET_KEYS.searchHistory, Array.isArray(widgets.searchHistory) ? widgets.searchHistory.slice(0, 10) : []);
  // 新字段待办清单：旧快照没有该字段时保留本地数据
  if (widgets.todo !== undefined) {
    writeJson(WIDGET_KEYS.todo, Array.isArray(widgets.todo) ? widgets.todo.slice(0, 200) : []);
  }
};

/** 当前本地状态 → 云端快照（卡片/分组/当前分组/全部设置/搜索引擎/小组件内容） */
function currentSnapshot(): CloudSnapshot {
  const st = useApp.getState();
  return {
    schemaVersion: SNAPSHOT_VERSION,
    groups: st.groups,
    activeGroup: st.activeGroup,
    settings: st.settings,
    engines: st.engines,
    widgets: collectWidgets(),
  };
}

/** 推送当前快照（可覆盖部分字段） */
export const pushCloud = (patch?: Partial<CloudSnapshot>) => {
  const snapshot = { ...currentSnapshot(), ...patch };
  return post('/api/user/push', { data: snapshot, timestamp: Date.now() }).then((r) => {
    if (r.code === 200) useApp.getState().markCloudSynced();
    return r;
  });
};

/** 云端重置：清空卡片与设置，引擎恢复默认，小组件内容清空 */
export const clearCloud = () =>
  pushCloud({
    groups: [],
    activeGroup: '',
    settings: DEFAULT_SETTINGS,
    engines: DEFAULT_ENGINES,
    widgets: { note: '', countdown: null, iframe: '', searchHistory: [], todo: [] },
  });

/** 拉取云端快照并写入本地；缺字段由归一化兜底，无数据时返回原因且不改本地 */
export async function pullCloud(): Promise<{ ok: boolean; msg?: string; changedWidgets?: boolean }> {
  const r = await get<{ data?: Partial<CloudSnapshot> }>('/api/user/pullWT');
  const remote = r.code === 200 ? r.data.data : null;
  if (!remote || !Array.isArray(remote.groups)) {
    return { ok: false, msg: r.code === 200 ? '云端暂无数据' : r.msg ?? '拉取失败' };
  }
  const st = useApp.getState();
  // 分组/设置/当前分组：importData 内部会归一化（缺字段补默认、非法值回退）
  st.importData({
    groups: remote.groups,
    activeGroup: remote.activeGroup ?? remote.groups[0]?.id ?? '',
    settings: remote.settings ?? st.settings,
  });
  // 搜索引擎：非法条目会被过滤，空列表回退默认
  if (Array.isArray(remote.engines)) st.setEngines(remote.engines);
  // 小组件内容：写入本地存储，刷新后由小组件读取
  const before = collectWidgets();
  applyWidgets(remote.widgets as WidgetSnapshot | undefined);
  const after = collectWidgets();
  const changedWidgets = JSON.stringify(before) !== JSON.stringify(after);
  st.markCloudSynced();
  return { ok: true, changedWidgets };
}
