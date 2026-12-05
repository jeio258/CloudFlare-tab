/** 控制台接口路径与动作名：唯一来源，避免各文件各自拼字符串 */
export const API = {
  stats: '/api/console/stats',
  users: '/api/console/users',
  user: '/api/console/user',
  notices: '/api/console/notices',
  notice: '/api/console/notice',
  defaultData: '/api/console/default-data',
  settings: '/api/console/settings',
  backup: '/api/console/backup',
  crud: '/api/console/crud',
  wallpaperTest: '/api/console/wallpaper-test',
  mailTest: '/api/console/mail-test',
} as const;
