// 控制台共享元数据：页面能力从 menus 推导，表能力从 shared/tables 推导，均不重复声明
import { CONSOLE_PAGES } from './menus';
import { tableSpec, type TableSpec } from '../shared/tables';

const pageOf = (key: string) => CONSOLE_PAGES.find((p) => p.key === key);
export const tableOf = (key: string): TableSpec | undefined => tableSpec(pageOf(key)?.table);

export const isSettingsPage = (key: string) => pageOf(key)?.mode === 'settings';
/** 审核中心：行操作为 通过/驳回 */
export const isReviewPage = (key: string) => pageOf(key)?.group === '审核中心';

/** 新增/编辑弹窗字段：直接取表规格的业务列，列名从表规格的 labels 取（src/shared/tables.ts） */
export const formFieldsOf = (table?: string) => tableSpec(table)?.cols ?? [];

/** 行主键：按表规格的 keyCol 取，shares 为 user_id，其余为 id */
export const rowId = (table: string | undefined, row: Record<string, unknown>) => {
  const key = tableSpec(table)?.keyCol ?? 'id';
  return String(row[key] ?? row.id ?? '');
};
/** 状态值：shares 用 enabled，其余用 status */
export const statusOf = (row: Record<string, unknown>) => Number(row.status ?? row.enabled ?? 0);
