import { newId } from '../../model/constants';
import type { Engine, Settings } from '../../model/types';
import type { ImportCard, ImportGroup, LegacyImport } from '../../model/transfer';
import { decodeJson, isRecord } from './json';

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * GoTab 备份/云快照的模块键（见 orig GoTab persistedDataValidation）。
 * 导出 JSON 与旧版 persist:* 缓存都是这些模块的集合。
 */
const GO_TAB_MODULES = [
  'home', 'openType', 'wallpaperTheme', 'swiper', 'clockAndDate', 'searchBar',
  'searchEngineData', 'card', 'appData', 'bottomArea', 'simpleMode', 'dock',
] as const;
const MODULE_KEY_SET = new Set<string>(GO_TAB_MODULES);

/** 在任意包装层（state/data/snapshot/payload）里找出所有可识别的 GoTab 模块 */
function collectModules(value: unknown, depth = 0, out: Record<string, unknown> = {}): Record<string, unknown> {
  if (depth > 5) return out;
  const cur = decodeJson(value);
  if (!isRecord(cur)) return out;
  for (const key of GO_TAB_MODULES) {
    if (key in cur && !(key in out)) {
      const decoded = decodeJson(cur[key]);
      if (decoded !== null && decoded !== undefined) out[key] = decoded;
    }
  }
  for (const [key, raw] of Object.entries(cur)) {
    if (MODULE_KEY_SET.has(key) || key === '_persist' || key === 'version') continue;
    const child = decodeJson(raw);
    if (isRecord(child)) collectModules(child, depth + 1, out);
  }
  return out;
}

/** 找出带 listData/freeDragListData/dockListData 的 appData 对象（兼容 state/data 包装） */
function findAppData(value: unknown, depth = 0): Record<string, unknown> | null {
  if (depth > 5) return null;
  const cur = decodeJson(value);
  if (Array.isArray(cur)) return null;
  if (!isRecord(cur)) return null;
  if (Array.isArray(cur.listData) || Array.isArray(cur.freeDragListData) || Array.isArray(cur.dockListData)) return cur;
  for (const key of ['state', 'data', 'appData', 'payload']) {
    if (!(key in cur)) continue;
    const found = findAppData(cur[key], depth + 1);
    if (found) return found;
  }
  return null;
}

function openTargetOf(raw: unknown): ImportCard['openTarget'] {
  const s = str(raw);
  if (s === 'iframe' || s === 'popup' || s === '弹窗内嵌') return 'popup';
  if (s === 'newTab' || s === '_blank') return 'newTab';
  if (s === 'self' || s === '_self' || s === 'currentPage') return 'self';
  return undefined;
}

/** GoTab 卡片对象 → 通用 ImportCard（支持文件夹、内网/打开方式/自由坐标） */
function cardFromGoTab(raw: unknown, depth = 0): ImportCard | null {
  if (!isRecord(raw) || depth > 4) return null;
  const type = str(raw.type);
  const icon = str(raw.icon);
  const description = str(raw.description) || str(raw.desc);
  if (type === 'folder') {
    // 我方文件夹子项只有链接卡；嵌套文件夹拍平其链接
    const flat: ImportCard[] = [];
    const walk = (value: unknown) => {
      const child = cardFromGoTab(value, depth + 1);
      if (!child) return;
      if (child.type === 'folder') (child.children ?? []).forEach((c) => flat.push(c));
      else flat.push(child);
    };
    if (Array.isArray(raw.children)) raw.children.forEach(walk);
    return {
      type: 'folder',
      label: str(raw.title) || str(raw.label) || '文件夹',
      link: '',
      icon,
      description,
      children: flat,
    };
  }
  if (type && type !== 'link') return null; // 小组件/时钟/空白等非链接卡跳过
  const link = str(raw.link) || str(raw.url);
  if (!link) return null;
  const internalLink = str(raw.internalLink);
  const card: ImportCard = {
    type: 'link',
    label: str(raw.label) || str(raw.title) || link,
    link,
    icon,
    description,
    internalLink: internalLink || undefined,
    openTarget: openTargetOf(raw.openTarget),
    network: raw.useInternalLink === true || str(raw.network) === 'private' ? 'private' : undefined,
  };
  const x = num(raw.x);
  const y = num(raw.y);
  if (x !== null) card.x = x;
  if (y !== null) card.y = y;
  return card;
}

/** 分组转换：GoTab { label, children } 与旧版 { name, cards } 都能解析 */
function groupFromRaw(raw: unknown, index: number): ImportGroup | null {
  if (!isRecord(raw)) return null;
  const name = str(raw.label) || str(raw.title) || str(raw.name) || `分组 ${index + 1}`;
  const rawList = Array.isArray(raw.cards)
    ? raw.cards
    : (Array.isArray(raw.children) ? raw.children : []);
  const cards = rawList.map((c) => cardFromGoTab(c)).filter((c): c is ImportCard => c !== null);
  return { name, cards };
}

function engineIcon(label: string, url: string, rawIcon: string): string {
  if (/^https?:\/\//i.test(rawIcon)) return rawIcon;
  if (rawIcon.startsWith('/') && rawIcon.startsWith('/engines/')) return rawIcon;
  const text = `${label} ${url}`.toLowerCase();
  if (text.includes('google')) return '/engines/google.svg';
  if (text.includes('baidu') || text.includes('百度')) return '/engines/baidu.svg';
  if (text.includes('bing') || text.includes('必应')) return '/engines/bing.svg';
  if (text.includes('github')) return '/engines/github.svg';
  return '/engines/local.svg';
}

function enginesFrom(modules: Record<string, unknown>): Engine[] {
  const data = modules.searchEngineData;
  if (!isRecord(data) || !Array.isArray(data.searchEngineList)) return [];
  const seen = new Set<string>();
  const out: Engine[] = [];
  for (const raw of data.searchEngineList) {
    if (!isRecord(raw)) continue;
    if (raw.enable === false) continue;
    const label = str(raw.label) || str(raw.name) || '搜索引擎';
    const url = str(raw.urlFormat) || str(raw.url) || str(raw.link);
    if (!url) continue;
    const fullUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    if (seen.has(fullUrl)) continue;
    seen.add(fullUrl);
    out.push({ key: newId(), name: label, url: fullUrl, icon: engineIcon(label, fullUrl, str(raw.icon)) });
  }
  return out;
}

/** GoTab 备份模块 → 我方设置分片（只映射确定语义的字段，缺省不动当前设置） */
function settingsFrom(modules: Record<string, unknown>): Partial<Record<keyof Settings, Record<string, unknown>>> {
  const out: Partial<Record<keyof Settings, Record<string, unknown>>> = {};

  const wallpaper = modules.wallpaperTheme;
  if (isRecord(wallpaper)) {
    const patch: Record<string, unknown> = {};
    const type = str(wallpaper.standardType);
    const color = str(wallpaper.standardColor);
    const staticSrc = str(wallpaper.standardStaticSrc) || str(wallpaper.standardDynamicSrc);
    if (type === 'color' && color) {
      patch.type = 'color';
      patch.color = color;
    } else if (staticSrc) {
      patch.type = 'static';
      patch.src = staticSrc;
    }
    const brightness = num(wallpaper.standardBrightness);
    if (brightness !== null) patch.brightness = clamp(brightness > 1 ? brightness / 100 : brightness, 0.2, 1);
    const blur = num(wallpaper.standardBlur);
    if (blur !== null) patch.blur = clamp(blur, 0, 20);
    if (Object.keys(patch).length) out.wallpaper = patch;
  }

  const card = modules.card;
  if (isRecord(card)) {
    const patch: Record<string, unknown> = {};
    const radius = num(card.radius);
    if (radius !== null) patch.cardRadius = clamp(radius, 0, 40);
    const gap = num(card.columnGap) ?? num(card.rowGap);
    if (gap !== null) patch.cardGap = clamp(gap, 0, 80);
    if (typeof card.showCardLabel === 'boolean') patch.showCardName = card.showCardLabel;
    if (typeof card.showAddCard === 'boolean') patch.showAddButton = card.showAddCard;
    if (Object.keys(patch).length) out.layout = patch;
  }

  const home = modules.home;
  if (isRecord(home)) {
    const patch: Record<string, unknown> = out.layout ? { ...out.layout } : {};
    const topSpace = num(home.topSpace);
    if (topSpace !== null) patch.topGap = clamp(topSpace, 0, 120);
    const paddingX = num(home.paddingX);
    if (paddingX !== null) patch.cardPadX = clamp(paddingX, 0, 200);
    if (Object.keys(patch).length) out.layout = patch;
  }

  const openType = modules.openType;
  if (isRecord(openType)) {
    const mode = str(openType.linkAppOpenMode);
    if (mode === '_self' || mode === 'self') out.open = { target: 'self' };
    else if (mode === '_blank' || mode === 'blank') out.open = { target: 'blank' };
  }

  const clockAndDate = modules.clockAndDate;
  if (isRecord(clockAndDate)) {
    const clock: Record<string, unknown> = {};
    const date: Record<string, unknown> = {};
    if (typeof clockAndDate.showClock === 'boolean') clock.show = clockAndDate.showClock;
    if (typeof clockAndDate.showDate === 'boolean') date.show = clockAndDate.showDate;
    if (typeof clockAndDate.showSeconds === 'boolean') clock.showSeconds = clockAndDate.showSeconds;
    if (str(clockAndDate.hourType) === '12') clock.hour12 = true;
    else if (str(clockAndDate.hourType) === '24') clock.hour12 = false;
    const clockH = num(clockAndDate.clockHeight);
    if (clockH !== null) clock.size = clamp(Math.round(clockH), 24, 120);
    const dateH = num(clockAndDate.dateHeight);
    if (dateH !== null) date.size = clamp(Math.round(dateH), 10, 28);
    for (const [from, to] of [
      ['showSolarYear', 'showYear'], ['showSolarMonth', 'showMonth'], ['showSolarDay', 'showDay'], ['showWeek', 'showWeek'],
    ] as const) {
      if (typeof clockAndDate[from] === 'boolean') date[to] = clockAndDate[from];
    }
    if (typeof clockAndDate.showLunarYear === 'boolean' || typeof clockAndDate.showLunarMonth === 'boolean' || typeof clockAndDate.showLunarDay === 'boolean') {
      date.showLunar = Boolean(clockAndDate.showLunarYear || clockAndDate.showLunarMonth || clockAndDate.showLunarDay);
    }
    if (Object.keys(clock).length) out.clock = clock;
    if (Object.keys(date).length) out.date = date;
  }

  const searchBar = modules.searchBar;
  if (isRecord(searchBar)) {
    const radius = num(searchBar.searchBarRadius);
    if (radius !== null) out.search = { radius: clamp(radius, 0, 32) };
  }

  return out;
}

function countTree(cards: ImportCard[]): { cards: number; folders: number } {
  let total = 0;
  let folders = 0;
  for (const card of cards) {
    total += 1;
    if (card.type === 'folder') {
      folders += 1;
      const sub = countTree(card.children ?? []);
      total += sub.cards;
      folders += sub.folders;
    }
  }
  return { cards: total, folders };
}

/**
 * 解析旧版 GoTab 数据（备份 JSON / 云快照 / persist:appData 缓存）与旧版分组数据。
 * 支持：
 * - GoTab 模块化备份：{ appData: { listData, freeDragListData, ... }, wallpaperTheme, searchEngineData, card, clockAndDate, ... }
 * - 云快照包装：{ data: { ...modules }, timestamp }
 * - persist:appData / Redux 状态包装：{ appData: "<json string>", _persist: "..." } / { state: { listData } }
 * - 旧版分组：{ groups: [{ name, cards }] } 或直接 listData 数组
 */
export function parseLegacyImport(rawText: string): LegacyImport | null {
  const root = decodeJson(rawText);
  if (root === null || root === undefined) return null;
  const modules = collectModules(root);
  let appData: Record<string, unknown> | null = isRecord(modules.appData) ? modules.appData : findAppData(root);

  // 旧版 CloudFlare-tab 分支曾在 card.listData 下存卡片（兼容读取）
  if (!appData && isRecord(modules.card) && Array.isArray(modules.card.listData)) {
    appData = { listData: modules.card.listData };
  }

  let groups: ImportGroup[] = [];
  if (appData) {
    const list = Array.isArray(appData.listData) ? appData.listData : [];
    groups.push(...list.map((raw, i) => groupFromRaw(raw, i)).filter((g): g is ImportGroup => g !== null));
    const free = Array.isArray(appData.freeDragListData) ? appData.freeDragListData : [];
    const freeCards = free
      .map((raw) => {
        if (!isRecord(raw)) return null;
        // 自由拖拽区既可能是扁平卡片，也可能是带 children 的分组
        if (!str(raw.type) && Array.isArray(raw.children)) return null;
        return cardFromGoTab(raw);
      })
      .filter((c): c is ImportCard => c !== null);
    if (freeCards.length) groups.push({ name: '自由拖拽', cards: freeCards });
  }

  if (!groups.length) {
    if (Array.isArray(root)) {
      groups = root.map((raw, i) => groupFromRaw(raw, i)).filter((g): g is ImportGroup => g !== null);
    } else if (isRecord(root)) {
      const rawList = Array.isArray(root.listData)
        ? root.listData
        : (Array.isArray(root.groups) ? root.groups : []);
      if (rawList.length) {
        groups = rawList.map((raw, i) => groupFromRaw(raw, i)).filter((g): g is ImportGroup => g !== null);
      } else if (Array.isArray(root.cards)) {
        const cards = root.cards.map((raw) => cardFromGoTab(raw)).filter((c): c is ImportCard => c !== null);
        if (cards.length) groups = [{ name: str(root.name) || '导入的书签', cards }];
      }
    }
  }

  groups = groups
    .map((g) => ({ name: g.name, cards: g.cards }))
    .filter((g) => g.cards.length > 0);

  const engines = enginesFrom(modules);
  const settings = settingsFrom(modules);
  const moduleNames = Object.keys(modules).filter((k) => MODULE_KEY_SET.has(k));

  if (!groups.length && !engines.length && !Object.keys(settings).length) return null;

  let cardCount = 0;
  let folderCount = 0;
  for (const g of groups) {
    const c = countTree(g.cards);
    cardCount += c.cards;
    folderCount += c.folders;
  }
  return { groups, engines, settings, modules: moduleNames, groupCount: groups.length, cardCount, folderCount };
}

/**
 * 读取当前站旧版 GoTab 缓存（localStorage 的 persist:appData / persist:* 模块或直接 appData）。
 * 旧版以 persist:<模块名> 分片存储；同时兼容 IndexedDB 迁移后的普通 key。
 */
export function collectLegacyStorageRaw(): string | null {
  if (typeof localStorage === 'undefined') return null;
  const gathered: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (!key) continue;
    const base = key.replace(/^persist:/, '');
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    if (base === 'appData' || /appdata/i.test(base)) {
      const parsed = decodeJson(raw);
      let app = parsed;
      if (isRecord(parsed) && 'appData' in parsed) app = decodeJson(parsed.appData);
      if (isRecord(app) && (Array.isArray(app.listData) || Array.isArray(app.freeDragListData) || Array.isArray(app.dockListData))) {
        gathered.appData = app;
        continue;
      }
    }
    if (base === 'root') {
      Object.assign(gathered, collectModules(decodeJson(raw)));
      continue;
    }
    if (!MODULE_KEY_SET.has(base)) continue;
    let value = decodeJson(raw);
    // redux-persist 分片格式：{ "<模块名>": "<json string>", "_persist": "..." }
    if (isRecord(value) && base in value) value = decodeJson(value[base]);
    gathered[base] = value;
  }
  return Object.keys(gathered).length ? JSON.stringify(gathered) : null;
}
