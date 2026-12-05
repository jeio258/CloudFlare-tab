// 控制台共享元数据：页面能力从 menus 推导，表能力从 shared/tables 推导，均不重复声明
import { CONSOLE_PAGES } from './menus';
import { tableSpec, type TableSpec } from '../shared/tables';

const pageOf = (key: string) => CONSOLE_PAGES.find((p) => p.key === key);
export const tableOf = (key: string): TableSpec | undefined => tableSpec(pageOf(key)?.table);

export const isSettingsPage = (key: string) => pageOf(key)?.mode === 'settings';
/** 审核中心：行操作为 通过/驳回 */
export const isReviewPage = (key: string) => pageOf(key)?.group === '审核中心';
/** 用户与资源下的业务表：行操作为 编辑/排序/状态/删除 */

/** 中文列名 → 数据字段；未列出的列在表格里按同名字段直取 */
const FIELD: Record<string, string> = {
  用户名: 'username', 昵称: 'nickname', 性别: 'sex', 邮箱: 'email', 手机号: 'phone', 申请称号: 'requested',
  用户类型: 'userType', 头像: 'avatar', 注册时间: 'registerTime',
  名称: 'title', 壁纸地址: 'url', 类型: 'type', 壁纸描述: 'description',
  分享码: 'code', 分享页标题: 'title', 分享页描述: 'description', 页面关键词: 'keywords', 分享有话: 'say',
  资源类型: 'kind', 文件类型: 'mime', 文件大小: 'size', 文件地址: 'url',
  创建人: 'created_by', 标题: 'title', 内容: 'content', 提交时间: 'created_at', 创建时间: 'created_at',
  更新时间: 'updated_at', 上传时间: 'created_at', 预览: 'icon', 状态: 'status',
};

const FIELD_LABEL: Record<string, string> = Object.fromEntries(
  Object.entries(FIELD).map(([cn, en]) => [en, cn])
);

/** 新增/编辑弹窗字段：直接取表规格的业务列，不再单独维护一份 */
export const formFieldsOf = (table?: string) => tableSpec(table)?.cols ?? [];

export const fieldOf = (cn: string) => FIELD[cn];
export const labelOf = (en: string) => FIELD_LABEL[en] ?? en;

/** 行主键：按表规格的 keyCol 取，shares 为 user_id，其余为 id */
export const rowId = (table: string | undefined, row: Record<string, unknown>) => {
  const key = tableSpec(table)?.keyCol ?? 'id';
  return String(row[key] ?? row.id ?? '');
};
/** 状态值：shares 用 enabled，其余用 status */
export const statusOf = (row: Record<string, unknown>) => Number(row.status ?? row.enabled ?? 0);
