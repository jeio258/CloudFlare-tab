/** 标签页默认标题与图标（项目默认使用「临渊羡鱼」，可在设置或用同名的 VITE_TAB_* 变量覆盖） */
export const DEFAULT_TAB_TITLE = '临渊羡鱼';
export const DEFAULT_TAB_ICON = '/favicon.svg';

export const resolveTabTitle = (value?: string): string => (value ?? '').trim() || DEFAULT_TAB_TITLE;
export const resolveTabIcon = (value?: string): string => (value ?? '').trim() || DEFAULT_TAB_ICON;
