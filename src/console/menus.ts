/**
 * 控制台页面声明：菜单、分发、表格列、新增/表单字段都以此为准。
 * 页面能力（审核/管理/排序/状态）由 group 与 src/shared/tables.ts 推导，不在这里重复声明。
 */
import type { TableColumn } from '../shared/tables';

export type ConsoleMode = 'stats' | 'users' | 'notice' | 'defaultData' | 'settings' | 'crud' | 'backup';

export interface ConsolePage {
  key: string;
  mode: ConsoleMode;
  label: string;
  group: string;
  /** 数据表（crud 页必填，其他页可选） */
  table?: string;
  /** 表格列（stats/settings/backup 不渲染表格，无需声明）；key 即行字段名 */
  columns?: TableColumn[];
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
    columns: [
      { key: 'username', label: '用户名' },
      { key: 'status', label: '状态' },
      { key: 'code', label: '分享码' },
      { key: 'title', label: '分享页标题' },
      { key: 'description', label: '分享页描述' },
      { key: 'keywords', label: '页面关键词' },
      { key: 'say', label: '分享有话' },
      { key: 'created_at', label: '创建时间' },
      { key: 'actions', label: '操作' },
    ] },

  { key: 'users', mode: 'users', label: '用户管理', group: '用户与资源',
    columns: [
      { key: 'username', label: '用户名' },
      { key: 'userType', label: '用户类型' },
      { key: 'avatar', label: '头像' },
      { key: 'nickname', label: '昵称' },
      { key: 'sex', label: '性别' },
      { key: 'email', label: '邮箱' },
      { key: 'phone', label: '手机号' },
      { key: 'registerTime', label: '注册时间' },
      { key: 'actions', label: '操作' },
    ],
    filters: ['用户名', '邮箱', '手机号'], addLabel: '新增用户',
    form: ['用户名', '密码', '昵称', '性别', '邮箱', '手机号', '用户类型'] },
  { key: 'wallpaper', mode: 'crud', table: 'wallpaper_sources', label: '壁纸库', group: '用户与资源',
    columns: [
      { key: 'preview', label: '预览' },
      { key: 'title', label: '名称' },
      { key: 'url', label: '壁纸地址' },
      { key: 'type', label: '类型' },
      { key: 'sort', label: '排序' },
      { key: 'description', label: '壁纸描述' },
      { key: 'updated_at', label: '更新时间' },
      { key: 'actions', label: '操作' },
    ],
    filters: ['壁纸标题 / 描述'], addLabel: '新增壁纸' },

  { key: 'defaultData', mode: 'defaultData', label: '默认主页数据', group: '数据与公告',
    columns: [
      { key: 'created_by', label: '创建人' },
      { key: 'enabled', label: '状态' },
      { key: 'created_at', label: '创建时间' },
      { key: 'actions', label: '操作' },
    ] },
  { key: 'notice', mode: 'notice', label: '公告管理', group: '数据与公告',
    columns: [
      { key: 'created_by', label: '创建人' },
      { key: 'status', label: '状态' },
      { key: 'title', label: '标题' },
      { key: 'content', label: '内容' },
      { key: 'created_at', label: '创建时间' },
      { key: 'actions', label: '操作' },
    ],
    addLabel: '新增公告', form: ['标题', '内容'] },

  { key: 'info', mode: 'settings', label: '基础信息', group: '配置',
    form: ['网站标题', '网站描述', '网站关键词'] },
  { key: 'features', mode: 'settings', label: '功能配置', group: '配置' },
  { key: 'pages', mode: 'settings', label: '自定义页面', group: '配置' },
  { key: 'links', mode: 'settings', label: '底部链接', group: '配置', form: ['链接名称', '链接地址', '图标', '排序'] },
  { key: 'mail', mode: 'settings', label: '邮件服务', group: '配置', form: ['供应商', 'API Key', '发件人'] },

  { key: 'backup', mode: 'backup', label: '数据管理', group: '其它' },
];

export const CONSOLE_GROUPS = ['概览', '审核中心', '用户与资源', '数据与公告', '配置', '其它'];
