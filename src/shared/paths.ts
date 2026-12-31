/** 全站路径前缀：三种运行时（Workers / Pages / Docker）共用这一份 */
export const API_PREFIX = '/api';
export const CONSOLE_PATH = '/console';
export const USER_PATH = '/user';
export const SHARE_PREFIX = '/s/';
export const PAGE_PREFIX = '/p/';

export const shareUrl = (code: string) => `${SHARE_PREFIX}${code}`;
export const pageUrl = (slug: string) => `${PAGE_PREFIX}${slug}`;
