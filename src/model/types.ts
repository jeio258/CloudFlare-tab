export type CardType = 'link' | 'folder' | 'widget';
export type OpenTarget = 'global' | 'newTab' | 'self' | 'popup';
/** 链接卡片风格预设（布局/图标/链接行由预设统一决定） */
export type CardStyle = 'style1' | 'style2' | 'style3';

export interface CardItem {
  id: string;
  type: CardType;
  label: string;
  description: string;
  link: string;
  icon: string;
  /** 旧网格占位字段：当前卡片尺寸由卡片风格决定（图文/竖排跨 2 列=180px，方标 1 列=84px，网格列宽 84px） */
  w: number;
  h: number;
  openTarget: OpenTarget;
  /** 自由拖拽模式下的坐标（px） */
  x?: number;
  y?: number;
  /** 内部链接（内网地址）：网络模式为 private 时优先使用 */
  internalLink?: string;
  /** 单卡网络模式，未设置时跟随全局 settings.open.network */
  network?: 'public' | 'private';
  /** 文件夹卡片的子卡片 */
  children?: CardItem[];
  /** 小组件类型（type==='widget' 时使用），见 src/widgets/index.ts 的 WIDGETS */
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
  radius: number;
  btnHeight: number;
  localSearch: boolean;
  /** 在线搜索联想词（请求搜索引擎建议，失败回退本地搜索） */
  suggest: boolean;
  history: boolean;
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
  scaleStrategy: 'shrink' | 'scale';
  scaleFollow: boolean;
  smallScreen: boolean;
  nameShadow: boolean;
  /** 壁纸上的文字颜色：auto 按壁纸亮度自动，light=白字，dark=深字 */
  fgMode: 'auto' | 'light' | 'dark';
  nameScroll: boolean;
  nameSize: number;
  folderAnim: boolean;
  startMode: 'standard' | 'simple';
  rememberGroup: boolean;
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
  /* 卡片风格预设：只作用于链接卡片的图文形态 */
  cardStyle: CardStyle;
  cardAnim: 'none' | 'radial' | 'slideUp' | 'fadeIn' | 'slideLeft' | 'slideRight' | 'convergeIn' | 'flipIn';
  /** 卡片背景透明度 0-100（1-99 时启用毛玻璃） */
  cardTransparency: number;
  cardShowDesc: boolean;
  cardDescSize: number;
  cardShowLinkRow: boolean;
  /** 标签页标题与图标（留空使用默认值 / 变量） */
  tabTitle: string;
  tabIcon: string;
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
}

export interface OpenSettings {
  target: 'self' | 'blank';
  embed: 'popup' | 'fullscreen' | 'mini';
  network: 'public' | 'private';
  showDesc: boolean;
  descScope: 'all' | 'share';
  panel: 'modal' | 'drawer';
}

export interface SimpleSettings {
  offset: number;
  hideTop: boolean;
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
  fetchInfoSource: 'server' | 'local';
  progress: boolean;
  tooltip: boolean;
  tooltipContent: 'title' | 'desc' | 'all';
  folderOpenAll: boolean;
  shareTo: boolean;
  moveTo: boolean;
  copyTo: boolean;
  switchTo: boolean;
  qrCode: boolean;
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
