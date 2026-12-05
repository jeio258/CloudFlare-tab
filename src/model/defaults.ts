import type { AppData, CardItem, Engine, Settings } from './types';
import { CARD_H, CARD_W, DEFAULT_ICON, DEFAULT_OPEN_TARGET, DEFAULT_SHOW_TYPE, DEFAULT_SIZE, newId } from './constants';

export const DEFAULT_SETTINGS: Settings = {
  clock: {
    show: true, showSeconds: true, hour12: false, size: 56, opacity: 1, shadow: true, align: 'center',
    mode: 'clock', logo: '', text: '', html: '',
  },
  date: { show: true, showYear: true, showMonth: true, showDay: true, showWeek: true, showLunar: true, size: 16 },
  search: {
    show: true, engine: 'baidu', placeholder: '搜一搜，看一看', alpha: 0.7, radius: 12,
    btnHeight: 40, localSearch: true, suggest: true, history: true, openInNewTab: false, multi: false,
  },
  wallpaper: { type: 'static', src: '/wallpaper.webp', color: '#12151a', gradient: 'linear-gradient(135deg,#1f2937,#111827)', brightness: 0.8, blur: 0, carousel: false, carouselList: '', carouselInterval: 30 },
  layout: {
    cardHeight: 64, cardRadius: 18, cardGap: 32, cardPadX: 24, gridBottom: 144,
    showCardName: true, showAddButton: true, topHeight: 30, topGap: 32, loopPaging: true,
    detachAlign: false, scaleStrategy: 'shrink', scaleFollow: true, smallScreen: true,
    nameShadow: true, nameScroll: false, nameSize: 14, fgMode: 'auto', cardBorder: false, iconTrace: 'auto',
    cardBlur: false, customIconFont: false, folderIconSize: 'default', folderAnim: true,
    startMode: 'standard', rememberGroup: true, linkFullBg: false, centerWhenFew: true,
    wheelPaging: true, touchPaging: true, dragInView: true, batchShake: true, longPressEdit: true,
    clickOutsideExit: true, keepEmpty: false, clickFeedback: true, sortMode: 'swap',
    pageEffect: 'slide', pageDir: 'vertical', hoverEffect: 'lift', iconSize: 40, iconPadding: 1, cardBg: '', cardFg: '',
    bottomContent: 'none', bottomHtml: '',
  },
  dock: { show: false, size: 52, gap: 16, bottom: 0, background: true, magnify: true, hideBottom: false },
  open: { target: 'blank', embed: 'popup', network: 'public', showDesc: false, descScope: 'all', resultTarget: 'blank', panel: 'drawer' },
  simple: { offset: 30, dragArea: true, hideTop: false, borderColor: true, fontColor: true },
  drag: { enabled: false, showInSimple: false, showName: true, origin: 'tl', followNew: 'follow', free: false, stepX: 25, stepY: 25 },
  more: {
    fetchInfoSource: 'server', progress: true, avoidDuplicate: 'keep', defaultShow: DEFAULT_SHOW_TYPE, defaultSize: DEFAULT_SIZE,
    useDefault: true, tooltip: true, tooltipContent: 'all', folderOpenAll: false,
    shareTo: true, moveTo: true, copyTo: true, switchTo: true, placeholder: false,
    qrCode: true, folderBg: 90, addBg: 90, bgFollow: true,
  },
  batch: { showType: DEFAULT_SHOW_TYPE, size: DEFAULT_SIZE, showDesc: true, iconGap: 0 },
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
  showType: DEFAULT_SHOW_TYPE,
  openTarget: DEFAULT_OPEN_TARGET,
  ...p,
});

const card = createCard;

const DEFAULT_GROUPS = [
  {
    id: 'default',
    name: '默认',
    cards: [
      card({ label: '欢迎使用', description: '官方网站', link: 'https://www.gotab.cn' }),
      card({ label: '版本日志', description: '功能迭代记录', link: 'https://www.gotab.cn/changelog/gotab.html' }),
      card({ label: '雨云服务器', description: '稳定、高性价比', link: 'https://www.rainyun.com/gotab_' }),
    ],
  },
];

export const DEFAULT_DATA: AppData = {
  groups: DEFAULT_GROUPS,
  activeGroup: 'default',
  settings: DEFAULT_SETTINGS,
};

export const DEFAULT_ENGINES: Engine[] = [
  { key: 'baidu', name: '百度', icon: '/baidu2.svg', url: 'https://www.baidu.com/s?wd=' },
  { key: 'bing', name: '必应', icon: '/bing2.svg', url: 'https://cn.bing.com/search?q=' },
  { key: 'google', name: 'Google', icon: '/logo.svg', url: 'https://www.google.com/search?q=' },
];
