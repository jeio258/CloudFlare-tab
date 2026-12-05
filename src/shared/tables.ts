/**
 * 通用 CRUD 表规格：前端（列/操作能力）与 Worker（SQL）共用这一份，
 * 避免"表有哪些列、能否排序/审核、主键是谁"在两边各写一次。
 */
export interface TableSpec {
  /** 业务列（新增/编辑/搜索都以此为准） */
  cols: string[];
  order: string;
  /** 状态列：有值即支持 启用/停用（review 页为 通过/驳回） */
  statusCol?: string;
  /** 行主键，默认 id；shares 以 user_id 为主键 */
  keyCol?: string;
  /** 排序列：有值即支持上下移动 */
  sortCol?: string;
  /** 更新时自动刷新时间列 */
  updatedCol?: string;
}

export const TABLES: Record<string, TableSpec> = {
  wallpaper_sources: { cols: ['title', 'url', 'type', 'sort', 'description'], order: 'sort desc, updated_at desc', statusCol: 'status', sortCol: 'sort', updatedCol: 'updated_at' },
  shares: { cols: ['code', 'title', 'description', 'keywords', 'say'], order: 'created_at desc', statusCol: 'enabled', keyCol: 'user_id', sortCol: 'created_at' },
};

export const tableSpec = (table?: string) => (table ? TABLES[table] : undefined);
