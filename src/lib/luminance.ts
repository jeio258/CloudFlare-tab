// 背景亮度判定：所有玻璃令牌在浅色背景上必须切到深字浅面，否则白字压在浅底上不可读。
// 纯色/渐变可解析；壁纸图经 canvas 采样，跨域或失败时按深色处理（绝大多数壁纸偏暗）。
export type Luminance = 'light' | 'dark';

const hexToRgb = (hex: string): [number, number, number] | null => {
  const h = hex.trim().replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
};

// WCAG 相对亮度，阈值 0.55 偏保守：中灰以下都按深色处理
const relativeLuminance = ([r, g, b]: [number, number, number]) => {
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

export function fromColor(...colors: string[]): Luminance {
  const rgbs = colors.map(hexToRgb).filter((x): x is [number, number, number] => x !== null);
  if (!rgbs.length) return 'dark';
  const avg = rgbs.reduce((s, c) => s + relativeLuminance(c), 0) / rgbs.length;
  return avg > 0.55 ? 'light' : 'dark';
}

export function fromImage(url: string): Promise<Luminance> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const done = (v: Luminance) => resolve(v);
    img.onerror = () => done('dark');
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 32;
        c.height = 32;
        const ctx = c.getContext('2d');
        if (!ctx) return done('dark');
        ctx.drawImage(img, 0, 0, 32, 32);
        const { data } = ctx.getImageData(0, 0, 32, 32);
        let sum = 0;
        for (let i = 0; i < data.length; i += 4) {
          sum += relativeLuminance([data[i], data[i + 1], data[i + 2]]);
        }
        done(sum / (data.length / 4) > 0.55 ? 'light' : 'dark');
      } catch {
        done('dark');
      }
    };
    img.src = url;
  });
}
