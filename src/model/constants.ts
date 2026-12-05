import type { OpenTarget, ShowType } from './types';

/** 卡片默认形态：defaults / CardModal / 批量应用 / 小组件面板共用这一份 */
export const DEFAULT_ICON = '/logo.svg';
export const DEFAULT_SHOW_TYPE: ShowType = 'icon-h';
export const DEFAULT_SIZE = '2x1';
export const DEFAULT_OPEN_TARGET: OpenTarget = 'global';
export const CARD_W = 2;
export const CARD_H = 1;

export const SHOW_TYPE_OPTIONS: Array<{ value: ShowType; label: string }> = [
  { value: 'icon-h', label: '图标 + 文字' },
  { value: 'icon', label: '纯图标' },
  { value: 'text', label: '纯文字' },
];

export const OPEN_TARGET_OPTIONS: Array<{ value: OpenTarget; label: string }> = [
  { value: 'global', label: '跟随全局' },
  { value: 'newTab', label: '新标签页' },
  { value: 'self', label: '当前页' },
  { value: 'popup', label: '弹窗' },
];

export const SIZE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '2x1', label: '一行两列' },
  { value: '1x1', label: '一行一列' },
];

/** 尺寸字符串 → 网格占位（唯一换算入口） */
export const sizeToWH = (size: string): { w: number; h: number } =>
  size === '1x1' ? { w: 1, h: 1 } : { w: CARD_W, h: CARD_H };

export const newId = () => Math.random().toString(36).slice(2, 10);
