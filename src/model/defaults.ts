import type { AppData, CardItem, Engine, Group, Settings } from './types';
import { CARD_H, CARD_W, DEFAULT_ICON, DEFAULT_OPEN_TARGET, newId } from './constants';

export const DEFAULT_SETTINGS: Settings = {
  clock: {
    show: true, showSeconds: true, hour12: false, size: 62, opacity: 1, shadow: true, align: 'center',
    mode: 'clock', logo: '', text: '', html: '',
  },
  date: { show: true, showYear: true, showMonth: true, showDay: true, showWeek: true, showLunar: true, size: 13 },
  search: {
    show: true, engine: 'google', placeholder: '搜一搜，看一看', radius: 16,
    btnHeight: 36, localSearch: true, suggest: true, history: true, multi: false,
  },
  wallpaper: { type: 'static', src: '/wallpaper.webp', color: '#12151a', gradient: 'linear-gradient(135deg,#1f2937,#111827)', brightness: 0.8, blur: 0, carousel: false, carouselList: '', carouselInterval: 30 },
  layout: {
    cardRadius: 14, cardGap: 12, cardPadX: 24, gridBottom: 88,
    showCardName: true, showAddButton: true, topHeight: 22, topGap: 18, loopPaging: true,
    scaleStrategy: 'shrink', scaleFollow: true, smallScreen: true,
    nameShadow: true, nameScroll: false, nameSize: 13, fgMode: 'auto', folderAnim: true,
    startMode: 'standard', rememberGroup: true, centerWhenFew: true,
    wheelPaging: true, touchPaging: true, dragInView: true, batchShake: true, longPressEdit: true,
    clickOutsideExit: true, keepEmpty: false, clickFeedback: true, sortMode: 'swap',
    cardStyle: 'style1', cardAnim: 'none', cardTransparency: 0,
    cardShowDesc: true, cardDescSize: 12, cardShowLinkRow: true,
    tabTitle: '', tabIcon: '',
    bottomContent: 'none', bottomHtml: '',
  },
  dock: { show: false, size: 52, gap: 16, bottom: 0, background: true, magnify: true },
  open: { target: 'blank', embed: 'popup', network: 'public', showDesc: false, descScope: 'all', panel: 'drawer' },
  simple: { offset: 30, hideTop: false },
  drag: { enabled: false, showInSimple: false, showName: true, origin: 'tl', followNew: 'follow', free: false, stepX: 25, stepY: 25 },
  more: {
    fetchInfoSource: 'server', progress: true, tooltip: true, tooltipContent: 'all', folderOpenAll: false,
    shareTo: true, moveTo: true, copyTo: true, switchTo: true, qrCode: true,
  },
  reset: { showUndo: true, undoPos: 'bl' },
  share: { enabled: false, code: '', title: '', description: '', keywords: '', say: '' },
};

/** 卡片工厂：所有“新建卡片/空白占位”都经此生成默认字段 */
export const createCard = (p: Partial<CardItem> & { label: string; link: string }): CardItem => ({
  id: newId(),
  type: 'link',
  description: '',
  icon: DEFAULT_ICON,
  w: CARD_W,
  h: CARD_H,
  openTarget: DEFAULT_OPEN_TARGET,
  ...p,
});


/** 默认不预置任何分组：空就是空，手动新建分组或导入数据后才有分组 */
const DEFAULT_GROUPS: Group[] = [];

export const DEFAULT_DATA: AppData = {
  groups: DEFAULT_GROUPS,
  activeGroup: '',
  settings: DEFAULT_SETTINGS,
};

/** 默认搜索引擎：Google / Baidu / Bing / Github */
export const DEFAULT_ENGINES: Engine[] = [
  { key: 'google', name: 'Google', icon: '/engines/google.svg', url: 'https://www.google.com/search?q=' },
  { key: 'baidu', name: 'Baidu', icon: '/engines/baidu.svg', url: 'https://www.baidu.com/s?wd=' },
  { key: 'bing', name: 'Bing', icon: '/engines/bing.svg', url: 'https://www.bing.com/search?q=' },
  { key: 'github', name: 'Github', icon: '/engines/github.svg', url: 'https://github.com/search?q=' },
];
