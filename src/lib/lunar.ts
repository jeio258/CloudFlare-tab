// 农历：使用浏览器内置 ICU 中国历法，零依赖
const CN_DIGIT = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const toCnYear = (y: string) => y.split('').map((d) => CN_DIGIT[Number(d)] ?? d).join('');

const CN_DAY = ['', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];

export function lunarParts(d: Date): { year: string; monthDay: string } {
  try {
    const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      year: 'numeric', month: 'long', day: 'numeric',
    }).formatToParts(d);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
    const yearDigits = get('relatedYear') || (get('year').match(/^\d+/) || [''])[0];
    const month = get('month');
    const day = Number(get('day'));
    // 农历日：1→初一 … 26→廿六
    return { year: toCnYear(yearDigits), monthDay: `${month}${CN_DAY[day] ?? String(day)}` };
  } catch {
    return { year: '', monthDay: '' };
  }
}

export const WEEK = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
export const pad2 = (n: number) => String(n).padStart(2, '0');
