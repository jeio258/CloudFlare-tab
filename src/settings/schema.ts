import type { Settings } from '../model/types';
import { SHOW_TYPE_OPTIONS, SIZE_OPTIONS } from '../model/constants';

type Sec = keyof Settings;
type Opt = { value: string; label: string };

export type Item =
  | { t: 'switch'; sec: Sec; field: string; label: string; hint?: string }
  | { t: 'number'; sec: Sec; field: string; label: string; hint?: string; min?: number; max?: number; step?: number; unit?: string }
  | { t: 'slider'; sec: Sec; field: string; label: string; hint?: string; min: number; max: number; step?: number }
  | { t: 'select'; sec: Sec; field: string; label: string; hint?: string; options: Opt[] }
  | { t: 'input'; sec: Sec; field: string; label: string; hint?: string }
  | { t: 'custom'; kind: CustomKind; label: string };

export type CustomKind = 'engines' | 'groups' | 'migrate' | 'share' | 'version' | 'batchApply' | 'reset' | 'wallpapers';

export interface Section { key: string; label: string; groups: { title?: string; items: Item[] }[] }

/** 分区键 → 该分区允许的设置字段（写错字段名会在编译期报错） */
type FieldOf<S extends Sec> = Extract<keyof Settings[S], string>;

const sw = <S extends Sec>(sec: S, field: FieldOf<S>, label: string, hint?: string): Item => ({ t: 'switch', sec, field, label, hint });
const num = <S extends Sec>(sec: S, field: FieldOf<S>, label: string, min = 0, max = 200, unit = 'px', hint?: string): Item =>
  ({ t: 'number', sec, field, label, min, max, unit, hint });
const sl = <S extends Sec>(sec: S, field: FieldOf<S>, label: string, min: number, max: number, step = 1, hint?: string): Item =>
  ({ t: 'slider', sec, field, label, min, max, step, hint });
const sel = <S extends Sec>(sec: S, field: FieldOf<S>, label: string, options: Opt[], hint?: string): Item =>
  ({ t: 'select', sec, field, label, options, hint });

export const SECTIONS: Section[] = [
  {
    key: 'main', label: '主界面',
    groups: [
      { title: '网格与卡片', items: [
        sw('layout', 'detachAlign', '联动分离', '时钟与搜索框可分别对齐'),
        num('layout', 'cardHeight', '卡片宽高', 40, 200),
        num('layout', 'cardRadius', '圆角', 0, 40),
        num('layout', 'cardGap', '间距', 0, 80),
        num('layout', 'cardPadX', '横向内间距', 0, 200),
        num('layout', 'gridBottom', 'Swiper 底部内间距', 0, 400),
        sel('layout', 'scaleStrategy', '缩放策略', [{ value: 'shrink', label: '优先缩减两侧留白' }, { value: 'scale', label: '保持等比放大' }]),
        sw('layout', 'scaleFollow', '其余区域等比缩放', '时间/搜索/Dock 跟随图标比例'),
        sw('layout', 'smallScreen', '小屏适配', '宽度不足四列时适配'),
        sw('layout', 'centerWhenFew', '少量卡片居中'),
        sw('layout', 'showAddButton', '添加卡片按钮显示'),
      ]},
      { title: '卡片样式', items: [
        sw('layout', 'showCardName', '卡片名称显示'),
        sw('layout', 'nameShadow', '卡片名称阴影'),
        sw('layout', 'nameScroll', '名称字幕滚动', '高资源消耗'),
        num('layout', 'nameSize', '卡片名称大小', 10, 28),
        num('layout', 'iconSize', '图标大小', 16, 72),
        num('layout', 'iconPadding', '图标内边距（0-4）', 0, 4, ''),
        { t: 'input', sec: 'layout', field: 'cardBg', label: '卡片背景色', hint: '留空为默认白底；十六进制如 #ffffff' },
        { t: 'input', sec: 'layout', field: 'cardFg', label: '卡片字体色', hint: '留空为默认黑字；十六进制如 #000000' },
        sw('layout', 'cardBorder', '卡片边框'),
        sel('layout', 'iconTrace', '图标印迹', [{ value: 'auto', label: '自动' }, { value: 'h', label: '横版' }, { value: 'v', label: '竖版' }, { value: 'off', label: '禁用' }]),
        sw('layout', 'cardBlur', '高斯模糊', '更多性能消耗'),
        sw('layout', 'customIconFont', '文字图标自定义字号'),
        sel('layout', 'folderIconSize', '文件夹图标大小', [{ value: 'default', label: '默认' }, { value: 'large', label: '大' }, { value: 'only2x4', label: '仅 2×4 变大' }]),
        sw('layout', 'folderAnim', '文件夹展开动画'),
        sw('layout', 'linkFullBg', '链接卡片全背景色'),
        sel('layout', 'hoverEffect', '鼠标悬停效果', [{ value: 'shadow', label: '阴影' }, { value: 'lift', label: '跳起' }, { value: 'zoom', label: '放大' }, { value: 'none', label: '静态' }]),
        sw('layout', 'clickFeedback', '卡片点击反馈'),
      ]},
      { title: '交互', items: [
        sel('layout', 'startMode', '主页启动模式', [{ value: 'standard', label: '标准' }, { value: 'simple', label: '简约' }]),
        sw('layout', 'rememberGroup', '记住上一次分组'),
        sw('layout', 'wheelPaging', '鼠标滚轮翻页'),
        sw('layout', 'touchPaging', '触屏滑动翻页'),
        sw('layout', 'loopPaging', '循环翻页'),
        sw('layout', 'dragInView', '非编辑模式拖拽卡片'),
        sw('layout', 'batchShake', '批量编辑时卡片抖动'),
        sw('layout', 'longPressEdit', '长按进入编辑模式'),
        sw('layout', 'clickOutsideExit', '点击卡片外部退出编辑'),
        sw('layout', 'keepEmpty', '卡片删除后替换为空白卡片'),
        sel('layout', 'sortMode', '排序方式', [{ value: 'swap', label: '常规' }, { value: 'insert', label: '位置交换' }]),
        sel('layout', 'pageEffect', '翻页切换效果', [{ value: 'slide', label: '滑动' }, { value: 'flip', label: '翻转' }, { value: 'none', label: '关闭动画' }]),
        sel('layout', 'pageDir', '翻页切换方向', [{ value: 'vertical', label: '竖向' }, { value: 'horizontal', label: '横向' }]),
      ]},
    ],
  },
  {
    key: 'clock', label: '时间日期',
    groups: [
      { title: '时钟', items: [
        sw('clock', 'show', '时钟'),
        sw('clock', 'showSeconds', '秒钟显示'),
        sw('clock', 'hour12', '12 小时制'),
        num('clock', 'size', '时间高度', 24, 120),
        sl('clock', 'opacity', '透明度', 0.2, 1, 0.05),
        sw('clock', 'shadow', '时间日期阴影'),
        sel('clock', 'align', '区域对齐方式', [{ value: 'left', label: '居左' }, { value: 'center', label: '居中' }, { value: 'right', label: '居右' }]),
      ]},
      { title: '替换显示（三选一）', items: [
        sel('clock', 'mode', '时钟位置显示', [
          { value: 'clock', label: '时钟' },
          { value: 'image', label: '图片 Logo' },
          { value: 'text', label: '自定义文本' },
          { value: 'html', label: '自定义 HTML' },
        ], '选择非「时钟」后，该内容会替换时钟，并可通过点击切换简约模式'),
        { t: 'input', sec: 'clock', field: 'logo', label: '图片地址', hint: '仅在「图片 Logo」时使用' },
        { t: 'input', sec: 'clock', field: 'text', label: '自定义文本', hint: '仅在「自定义文本」时使用' },
        { t: 'input', sec: 'clock', field: 'html', label: '自定义 HTML', hint: '仅在「自定义 HTML」时使用，支持标签' },
      ]},
      { title: '日期', items: [
        sw('date', 'show', '日期'),
        sw('date', 'showYear', '阳历年显示'),
        sw('date', 'showMonth', '阳历月显示'),
        sw('date', 'showDay', '阳历日显示'),
        sw('date', 'showWeek', '星期/周显示'),
        sw('date', 'showLunar', '农历显示'),
        num('date', 'size', '日期高度', 10, 28),
      ]},
    ],
  },
  {
    key: 'search', label: '搜索栏',
    groups: [
      { title: '行为', items: [
        sw('search', 'show', '搜索栏'),
        sw('search', 'localSearch', '本地搜索'),
        sw('search', 'suggest', '搜索联想词'),
        sw('search', 'history', '本地历史记录'),
        sw('search', 'multi', '附加搜索', '提交时同时向全部引擎搜索'),
        sw('search', 'openInNewTab', '搜索结果新标签打开'),
      ]},
      { title: '外观', items: [
        num('search', 'radius', '搜索栏圆角', 0, 32),
        num('search', 'btnHeight', '搜索栏按钮高度', 24, 64),
        sl('search', 'alpha', '初始透明度', 0.2, 1, 0.05),
        { t: 'input', sec: 'search', field: 'placeholder', label: '搜索栏提示词' },
      ]},
    ],
  },
  {
    key: 'wallpaper', label: '壁纸主题',
    groups: [
      { title: '壁纸', items: [
        sel('wallpaper', 'type', '壁纸类型', [{ value: 'static', label: '静态' }, { value: 'color', label: '纯色' }, { value: 'gradient', label: '渐变' }]),
        { t: 'input', sec: 'wallpaper', field: 'src', label: '图片地址' },
        { t: 'input', sec: 'wallpaper', field: 'gradient', label: '渐变值' },
        { t: 'input', sec: 'wallpaper', field: 'color', label: '纯色值' },
        { t: 'custom', kind: 'wallpapers', label: '从壁纸库选择' },
        sl('wallpaper', 'brightness', '壁纸亮度', 0.2, 1, 0.02),
        sl('wallpaper', 'blur', '模糊遮罩', 0, 20, 1),
      ]},
      { title: '轮播', items: [
        sw('wallpaper', 'carousel', '静态壁纸轮播', '仅壁纸类型为「静态」时生效'),
        { t: 'input', sec: 'wallpaper', field: 'carouselList', label: '轮播图列表', hint: '多个图片地址用换行或逗号分隔' },
        num('wallpaper', 'carouselInterval', '切换间隔', 3, 600, 's'),
      ]},
    ],
  },
  {
    key: 'layout', label: '排版布局',
    groups: [
      { title: '顶部区域', items: [
        num('layout', 'topHeight', '顶部高度', 0, 120),
        num('layout', 'topGap', '时间与搜索上下间距', 0, 120),
      ]},
      { title: '文字与对比度', items: [
        sel('layout', 'fgMode', '壁纸上的文字颜色', [
          { value: 'auto', label: '跟随壁纸自动' },
          { value: 'light', label: '白色文字' },
          { value: 'dark', label: '深色文字' },
        ], '面板与输入框始终为白底深字，不随壁纸变化'),
        sw('layout', 'nameShadow', '名称阴影'),
      ]},
      { title: '底部内容', items: [
        sel('layout', 'bottomContent', '底部内容', [
          { value: 'none', label: '不显示' },
          { value: 'html', label: '自定义 HTML' },
          { value: 'hitokoto', label: '一言' },
        ]),
        { t: 'input', sec: 'layout', field: 'bottomHtml', label: '自定义 HTML', hint: '仅在「自定义 HTML」时使用' },
      ]},
    ],
  },
  {
    key: 'open', label: '打开方式',
    groups: [
      { title: '链接', items: [
        sel('open', 'target', '打开页', [{ value: 'self', label: '当前页' }, { value: 'blank', label: '新页面' }]),
        sel('open', 'embed', '内嵌弹窗', [{ value: 'popup', label: '弹窗' }, { value: 'fullscreen', label: '全屏' }, { value: 'mini', label: '迷你' }]),
        sel('open', 'network', '网络模式', [{ value: 'public', label: '公网优先' }, { value: 'private', label: '内网优先' }]),
        sw('open', 'showDesc', '打开前弹窗展示描述'),
        sel('open', 'descScope', '描述弹窗使用控制', [{ value: 'all', label: '全部使用' }, { value: 'share', label: '仅分享使用' }]),
        sel('open', 'resultTarget', '搜索结果', [{ value: 'self', label: '当前页' }, { value: 'blank', label: '新页面' }]),
        sel('open', 'panel', '设置中心', [{ value: 'modal', label: '弹窗' }, { value: 'drawer', label: '抽屉' }]),
      ]},
    ],
  },
  {
    key: 'simple', label: '简约模式',
    groups: [
      { items: [
        num('simple', 'offset', '动画纵向偏移', 0, 100, '%'),
        sw('simple', 'dragArea', '自由拖拽区域显示'),
        sw('simple', 'hideTop', '移除顶部', '时间与搜索均禁用'),
        sw('simple', 'borderColor', '更新边框颜色'),
        sw('simple', 'fontColor', '更新字体颜色'),
      ]},
    ],
  },
  {
    key: 'drag', label: '自由拖拽',
    groups: [
      { items: [
        sw('drag', 'enabled', '显示控制', '启用自由拖拽'),
        sw('drag', 'showInSimple', '简约模式下显示'),
        sw('drag', 'showName', '卡片名称显示'),
        sel('drag', 'origin', '坐标原点位置', [{ value: 'tl', label: '左上' }, { value: 'tr', label: '右上' }, { value: 'bl', label: '左下' }, { value: 'br', label: '右下' }]),
        sel('drag', 'followNew', '新增卡片跟随', [{ value: 'origin', label: '原点' }, { value: 'follow', label: '跟随' }, { value: 'off', label: '关闭' }]),
        sw('drag', 'free', '任意位置'),
        num('drag', 'stepX', '横向步长', 1, 100),
        num('drag', 'stepY', '纵向步长', 1, 100),
      ]},
    ],
  },
  {
    key: 'dock', label: 'Dock 卡片坞',
    groups: [
      { items: [
        sw('dock', 'show', '总开关'),
        sw('dock', 'background', 'Dock 栏背景'),
        num('dock', 'size', '卡片尺寸', 32, 96),
        num('dock', 'gap', '卡片间距', 0, 40),
        num('dock', 'bottom', '底部距离', 0, 120),
        sw('dock', 'magnify', '悬停放大动画'),
        sw('dock', 'hideBottom', '隐藏原底部区域'),
      ]},
    ],
  },
  {
    key: 'more', label: '更多配置',
    groups: [
      { title: '获取与打开', items: [
        sel('more', 'fetchInfoSource', '获取网站信息使用', [{ value: 'server', label: '云服务' }, { value: 'local', label: '本地' }, { value: 'network', label: '网络' }]),
        sw('more', 'progress', '网络请求进度条'),
        sel('more', 'avoidDuplicate', '避免重复打开模式', [{ value: 'keep', label: '保留新页面' }, { value: 'reuse', label: '回到旧页面' }]),
        sw('more', 'useDefault', '启用默认背景'),
        sel('more', 'defaultShow', '添加卡片时默认样式', SHOW_TYPE_OPTIONS),
        sel('more', 'defaultSize', '添加卡片时默认大小', SIZE_OPTIONS),
      ]},
      { title: '提示与菜单', items: [
        sw('more', 'tooltip', '文字提示'),
        sel('more', 'tooltipContent', '提示内容', [{ value: 'title', label: '标题' }, { value: 'desc', label: '描述' }, { value: 'all', label: '全部' }]),
        sw('more', 'folderOpenAll', '文件夹：打开所有'),
        sw('more', 'shareTo', '网址：分享至'),
        sw('more', 'moveTo', '移动到'),
        sw('more', 'copyTo', '复制到'),
        sw('more', 'switchTo', '切换至'),
        sw('more', 'placeholder', '占位卡片'),
        sw('more', 'qrCode', '二维码'),
        num('more', 'folderBg', '文件夹背景', 0, 100, '%'),
        num('more', 'addBg', '添加卡片背景', 0, 100, '%'),
        sw('more', 'bgFollow', '背景及透明度默认跟随文件夹设置'),
      ]},
    ],
  },
  {
    key: 'batch', label: '批量调整',
    groups: [
      { items: [
        sel('batch', 'showType', '展示样式', SHOW_TYPE_OPTIONS),
        sel('batch', 'size', '卡片大小', SIZE_OPTIONS),
        sw('batch', 'showDesc', '显示描述'),
        num('batch', 'iconGap', '图标间距', 0, 40),
        { t: 'custom', kind: 'batchApply', label: '应用到全部卡片' },
      ]},
    ],
  },
  { key: 'engines', label: '搜索引擎', groups: [{ items: [{ t: 'custom', kind: 'engines', label: '引擎列表' }] }] },
  { key: 'groups', label: '分组管理', groups: [{ items: [{ t: 'custom', kind: 'groups', label: '分组' }] }] },
  { key: 'migrate', label: '迁移备份', groups: [{ items: [{ t: 'custom', kind: 'migrate', label: '迁移与备份' }] }] },
  { key: 'reset', label: '重置回退', groups: [{ items: [
        sw('reset', 'showUndo', '修改后显示撤销'),
        sel('reset', 'undoPos', '撤销位置', [{ value: 'bl', label: '左下角' }, { value: 'br', label: '右下角' }]),
        { t: 'custom', kind: 'reset', label: '重置' },
      ] }] },
  { key: 'share', label: '个性分享', groups: [{ items: [{ t: 'custom', kind: 'share', label: '分享设置' }] }] },
  { key: 'version', label: '版本说明', groups: [{ items: [{ t: 'custom', kind: 'version', label: '更新日志' }] }] },
];
