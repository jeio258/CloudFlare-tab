import type { ImportCard, ImportGroup } from '../../model/transfer';

/**
 * 解析书签 HTML（Chrome/Edge 导出，以及 GoTab 的「迁出为书签格式」）。
 * 用 DOMParser 递归按 DL 归属分组，兼容属性顺序、大小写、实体转义与嵌套目录。
 */
export function parseBookmarkHtml(html: string): ImportGroup[] {
  if (typeof DOMParser === 'undefined') return [];
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const rootDl = doc.querySelector('dl');
  if (!rootDl) return [];
  const out: ImportGroup[] = [];
  const dls = [rootDl, ...Array.from(rootDl.querySelectorAll('dl'))];
  for (const dl of dls) {
    let heading = '';
    if (dl.parentElement?.tagName === 'DT') {
      const h = Array.from(dl.parentElement.children).find((n) => n.tagName === 'H3' || n.tagName === 'H4');
      heading = (h?.textContent ?? '').trim();
    } else {
      let prev = dl.previousElementSibling;
      while (prev?.tagName === 'P' && !(prev.textContent ?? '').trim()) prev = prev.previousElementSibling;
      if (prev?.tagName === 'DT') {
        const h = prev.querySelector('h3, h4');
        heading = (h?.textContent ?? '').trim();
      }
    }
    const links = Array.from(dl.querySelectorAll('dt > a')).filter((a) => a.closest('dl') === dl);
    const cards: ImportCard[] = [];
    for (const a of links) {
      const href = (a.getAttribute('href') ?? '').trim();
      if (!/^https?:\/\//i.test(href)) continue;
      const label = (a.textContent ?? '').trim() || href;
      cards.push({
        type: 'link',
        label,
        link: href,
        icon: (a.getAttribute('icon') ?? '').trim(),
        description: '',
      });
    }
    if (!cards.length) continue;
    out.push({ name: heading || (dl === rootDl ? '导入的书签' : '未命名'), cards });
  }
  return out;
}
