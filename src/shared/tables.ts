/**
 * 通用 CRUD 表规格：前端（列/操作能力/列名）与 Worker（SQL）共用这一份，
 * 避免"表有哪些列、列叫什么、能否排序/审核、主键是谁"在两边各写一次。
 */
export interface TableSpec {
  /** 业务列（新增/编辑/搜索都以此为准） */
  cols: string[];
  /** 列的中文名：控制台表格与表单统一在这里取，不再维护「中文名 → 字段」反查表 */
  labels: Record<string, string>;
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

/** 控制台表格列：key 即行字段名（或 UI 计算列：actions/preview/userType/status/sex） */
export interface TableColumn {
  key: string;
  label: string;
}

export const TABLES: Record<string, TableSpec> = {
  wallpaper_sources: {
    cols: ['title', 'url', 'type', 'sort', 'description'],
    labels: { title: '名称', url: '壁纸地址', type: '类型', sort: '排序', description: '壁纸描述' },
    order: 'sort desc, updated_at desc', statusCol: 'status', sortCol: 'sort', updatedCol: 'updated_at',
  },
  shares: {
    cols: ['code', 'title', 'description', 'keywords', 'say'],
    labels: { code: '分享码', title: '分享页标题', description: '分享页描述', keywords: '页面关键词', say: '分享有话' },
    order: 'created_at desc', statusCol: 'enabled', keyCol: 'user_id', sortCol: 'created_at',
  },
};

export const tableSpec = (table?: string) => (table ? TABLES[table] : undefined);

/** 列的中文名：表内声明的优先，未声明时回退字段名 */
export const columnLabel = (table: string | undefined, key: string) => tableSpec(table)?.labels[key] ?? key;
