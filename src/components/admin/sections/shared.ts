// admin 分区共用：console 请求头、列表响应形状与表格内状态/操作样式
export const authHdr = (token: string): RequestInit => ({ headers: { authorization: token } });

export interface ApiList<T> {
  list: T[];
  total: number;
}

const tagBase = 'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] leading-4';
export const tagAccent = `${tagBase} border-[color:var(--accent-weak)] bg-[color:var(--accent-weak)] text-[color:var(--fg)]`;
export const tagDanger = `${tagBase} border-[color:var(--danger)] text-[color:var(--danger)]`;
export const tagMuted = `${tagBase} border-[color:var(--glass-border-soft)] text-[color:var(--fg-muted)]`;

const rowActBase =
  'rounded-md px-1.5 py-0.5 text-xs transition hover:bg-[color:var(--glass-bg-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)]';
export const rowActMuted = `${rowActBase} text-[color:var(--fg-muted)] hover:text-[color:var(--fg)]`;
export const rowActAccent = `${rowActBase} text-[color:var(--accent)]`;
export const rowActDanger = `${rowActBase} text-[color:var(--danger)]`;
