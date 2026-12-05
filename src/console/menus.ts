/**
 * 控制台页面声明：菜单、分发、表格列、新增/表单字段都以此为准。
 * 页面能力（审核/管理/排序/状态）由 group 与 src/shared/tables.ts 推导，不在这里重复声明。
 */
export type ConsoleMode = 'stats' | 'users' | 'notice' | 'defaultData' | 'settings' | 'crud' | 'backup';

export interface ConsolePage {
  key: string;
  mode: ConsoleMode;
  label: string;
  group: string;
  /** 数据表（crud 页必填，其他页可选） */
  table?: string;
  /** 表格列（stats/settings/backup 不渲染表格，无需声明） */
  columns?: string[];
  /** 搜索框占位（支持搜索的页面才有） */
  filters?: string[];
  /** 新增按钮文案；缺省表示该页不支持新增 */
  addLabel?: string;
  /** 设置页表单字段（仅 settings 页使用） */
  form?: string[];
}

export const CONSOLE_PAGES: ConsolePage[] = [
  { key: 'dashboard', mode: 'stats', label: '仪表盘', group: '概览' },

  { key: 'sharePending', mode: 'crud', table: 'shares', label: '分享页', group: '审核中心',
    columns: ['用户名', '状态', '分享码', '分享页标题', '分享页描述', '页面关键词', '分享有话', '创建时间', '操作'] },

  { key: 'users', mode: 'users', label: '用户管理', group: '用户与资源',
    columns: ['用户名', '用户类型', '头像', '昵称', '性别', '邮箱', '手机号', '注册时间'],
    filters: ['用户名', '邮箱', '手机号'], addLabel: '新增用户',
    form: ['用户名', '密码', '昵称', '性别', '邮箱', '手机号', '用户类型'] },
  { key: 'wallpaper', mode: 'crud', table: 'wallpaper_sources', label: '壁纸库', group: '用户与资源',
    columns: ['预览', '名称', '壁纸地址', '类型', '排序', '壁纸描述', '更新时间', '操作'], filters: ['壁纸标题 / 描述'], addLabel: '新增壁纸' },

  { key: 'defaultData', mode: 'defaultData', label: '默认主页数据', group: '数据与公告',
    columns: ['创建人', '状态', '创建时间', '操作'] },
  { key: 'notice', mode: 'notice', label: '公告管理', group: '数据与公告',
    columns: ['创建人', '状态', '标题', '内容', '创建时间', '操作'], addLabel: '新增公告', form: ['标题', '内容'] },

  { key: 'info', mode: 'settings', label: '基础信息', group: '配置',
    form: ['网站标题', '网站描述', '网站关键词', '后台服务地址'] },
  { key: 'features', mode: 'settings', label: '功能配置', group: '配置' },
  { key: 'pages', mode: 'settings', label: '自定义页面', group: '配置' },
  { key: 'links', mode: 'settings', label: '底部链接', group: '配置', form: ['链接名称', '链接地址', '图标', '排序'] },
  { key: 'mail', mode: 'settings', label: '邮件服务', group: '配置', form: ['供应商', 'API Key', '发件人'] },

  { key: 'backup', mode: 'backup', label: '数据管理', group: '其它' },
];

/** 所有页面均已接入接口：CONSOLE_PAGES 即最终菜单 */
export const PAGES = CONSOLE_PAGES;

export const CONSOLE_GROUPS = ['概览', '审核中心', '用户与资源', '数据与公告', '配置', '其它'];
