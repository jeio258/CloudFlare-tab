import type { OpenTarget } from './types';

/** 卡片默认形态：defaults / CardModal / 批量应用 / 小组件面板共用这一份 */
export const DEFAULT_ICON = '/logo.svg';
export const DEFAULT_OPEN_TARGET: OpenTarget = 'global';
export const CARD_W = 2;
export const CARD_H = 1;

export const OPEN_TARGET_OPTIONS: Array<{ value: OpenTarget; label: string }> = [
  { value: 'global', label: '跟随全局' },
  { value: 'newTab', label: '新标签页' },
  { value: 'self', label: '当前页' },
  { value: 'popup', label: '弹窗' },
];

export const newId = () => Math.random().toString(36).slice(2, 10);
