export type CardType = 'link' | 'folder' | 'widget';
export type ShowType = 'icon-h' | 'icon' | 'text';
export type OpenTarget = 'global' | 'newTab' | 'self' | 'popup';

export interface CardItem {
  id: string;
  type: CardType;
  label: string;
  description: string;
  link: string;
  icon: string;
  /** 网格占位：w=横向跨列数（1 列 = 64px）, h=纵向跨行数 */
  w: number;
  h: number;
  showType: ShowType;
  backgroundColor?: string;
  fontColor?: string;
  openTarget: OpenTarget;
  /** 图标内边距 0-4 */
  iconPadding?: number;
  /** 自由拖拽模式下的坐标（px） */
  x?: number;
  y?: number;
  /** 内部链接（内网地址）：网络模式为 private 时优先使用 */
  internalLink?: string;
  /** 单卡网络模式，未设置时跟随全局 settings.open.network */
  network?: 'public' | 'private';
  /** 文件夹卡片的子卡片 */
  children?: CardItem[];
  /** 小组件类型（type==='widget' 时使用），见 src/widgets/index.ts 的 WIDGET_META */
  widget?: string;
}

export interface Group {
  id: string;
  name: string;
  cards: CardItem[];
}

export interface ClockSettings {
  show: boolean;
  showSeconds: boolean;
  hour12: boolean;
  size: number;
  opacity: number;
  shadow: boolean;
  align: 'left' | 'center' | 'right';
  /** 时钟位置替换显示：clock=原生时钟，image/text/html 三选一 */
  mode: 'clock' | 'image' | 'text' | 'html';
  logo: string;
  text: string;
  html: string;
}

export interface DateSettings {
  show: boolean;
  showYear: boolean;
  showMonth: boolean;
  showDay: boolean;
  showWeek: boolean;
  showLunar: boolean;
  size: number;
}

export interface SearchSettings {
  show: boolean;
  engine: string;
  placeholder: string;
  alpha: number;
  radius: number;
  btnHeight: number;
  localSearch: boolean;
  suggest: boolean;
  history: boolean;
  openInNewTab: boolean;
  /** 附加搜索：一次向所有已配置引擎提交当前关键词 */
  multi: boolean;
}

export interface WallpaperSettings {
  type: 'static' | 'color' | 'gradient';
  src: string;
  color: string;
  gradient: string;
  brightness: number;
  blur: number;
  /** 静态壁纸轮播：list 以换行或逗号分隔多个图片地址 */
  carousel: boolean;
  carouselList: string;
  carouselInterval: number;
}

export interface LayoutSettings {
  cardHeight: number;
  cardRadius: number;
  cardGap: number;
  cardPadX: number;
  gridBottom: number;
  showCardName: boolean;
  showAddButton: boolean;
  topHeight: number;
  topGap: number;
  loopPaging: boolean;
  /* 主界面（全量项） */
  detachAlign: boolean;
  scaleStrategy: 'shrink' | 'scale';
  scaleFollow: boolean;
  smallScreen: boolean;
  nameShadow: boolean;
  /** 壁纸上的文字颜色：auto 按壁纸亮度自动，light=白字，dark=深字 */
  fgMode: 'auto' | 'light' | 'dark';
  nameScroll: boolean;
  nameSize: number;
  cardBorder: boolean;
  iconTrace: 'auto' | 'h' | 'v' | 'off';
  cardBlur: boolean;
  customIconFont: boolean;
  folderIconSize: 'default' | 'large' | 'only2x4';
  folderAnim: boolean;
  startMode: 'standard' | 'simple';
  rememberGroup: boolean;
  linkFullBg: boolean;
  centerWhenFew: boolean;
  wheelPaging: boolean;
  touchPaging: boolean;
  dragInView: boolean;
  batchShake: boolean;
  longPressEdit: boolean;
  clickOutsideExit: boolean;
  keepEmpty: boolean;
  clickFeedback: boolean;
  sortMode: 'swap' | 'insert';
  pageEffect: 'slide' | 'flip' | 'none';
  pageDir: 'vertical' | 'horizontal';
  hoverEffect: 'shadow' | 'lift' | 'zoom' | 'none';
  iconSize: number;
  iconPadding: number;
  /** 全局卡片背景色/字体色（十六进制），空则用默认白底黑字 */
  cardBg: string;
  cardFg: string;
  /* 底部内容 */
  bottomContent: 'none' | 'html' | 'hitokoto';
  bottomHtml: string;
  /* 入口显示 */
}

export interface DockSettings {
  show: boolean;
  size: number;
  gap: number;
  bottom: number;
  background: boolean;
  /** 悬停放大动画 */
  magnify: boolean;
  /** 隐藏原底部区域（底部内容） */
  hideBottom: boolean;
}

export interface OpenSettings {
  target: 'self' | 'blank';
  embed: 'popup' | 'fullscreen' | 'mini';
  network: 'public' | 'private';
  showDesc: boolean;
  descScope: 'all' | 'share';
  resultTarget: 'self' | 'blank';
  panel: 'modal' | 'drawer';
}

export interface SimpleSettings {
  offset: number;
  dragArea: boolean;
  hideTop: boolean;
  borderColor: boolean;
  fontColor: boolean;
}

export interface DragSettings {
  enabled: boolean;
  showInSimple: boolean;
  showName: boolean;
  origin: 'tl' | 'tr' | 'bl' | 'br';
  followNew: 'origin' | 'follow' | 'off';
  free: boolean;
  stepX: number;
  stepY: number;
}

export interface MoreSettings {
  fetchInfoSource: 'server' | 'local' | 'network';
  progress: boolean;
  avoidDuplicate: 'keep' | 'reuse';
  defaultShow: ShowType;
  defaultSize: string;
  useDefault: boolean;
  tooltip: boolean;
  tooltipContent: 'title' | 'desc' | 'all';
  folderOpenAll: boolean;
  shareTo: boolean;
  moveTo: boolean;
  copyTo: boolean;
  switchTo: boolean;
  placeholder: boolean;
  qrCode: boolean;
  folderBg: number;
  addBg: number;
  bgFollow: boolean;
}

export interface BatchSettings {
  showType: ShowType;
  size: string;
  showDesc: boolean;
  iconGap: number;
}

export interface ResetSettings {
  showUndo: boolean;
  undoPos: 'bl' | 'br';
}

export interface ShareSettings {
  enabled: boolean;
  code: string;
  title: string;
  description: string;
  keywords: string;
  say: string;
}

export interface Settings {
  clock: ClockSettings;
  date: DateSettings;
  search: SearchSettings;
  wallpaper: WallpaperSettings;
  layout: LayoutSettings;
  dock: DockSettings;
  open: OpenSettings;
  simple: SimpleSettings;
  drag: DragSettings;
  more: MoreSettings;
  batch: BatchSettings;
  reset: ResetSettings;
  share: ShareSettings;
}

export interface Engine {
  key: string;
  name: string;
  url: string;
  icon: string;
}

export interface AppData {
  groups: Group[];
  activeGroup: string;
  settings: Settings;
}

export interface UserInfo {
  userId: string;
  username: string;
  nickname: string;
  email: string;
  phone: string;
  avatar: string;
  sex: number;
  birthday: string;
  userType: number;
  registerTime: string;
}
