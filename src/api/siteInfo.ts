import { post as apiPost } from './client';

/** /api/tools/getWebsiteInfo 返回的站点信息 */
export interface SiteInfo {
  title?: string;
  description?: string;
  icon?: string;
}

/** 调用站点抓取接口并保留原始业务错误（卡片编辑表单需要展示错误消息） */
export const requestWebsiteInfo = (url: string) =>
  apiPost<SiteInfo>('/api/tools/getWebsiteInfo', { url });

/** 站点抓取：无链接或请求失败返回 null（批量补全流程使用） */
export async function fetchWebsiteInfo(link: string): Promise<SiteInfo | null> {
  if (!link.trim()) return null;
  const r = await requestWebsiteInfo(link);
  return r.code === 200 && r.data ? r.data : null;
}
