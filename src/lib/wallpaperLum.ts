/** 壁纸亮度估算：返回 0（纯黑）~1（纯白），用于决定壁纸上的文字颜色 */
const clamp = (v: number) => Math.min(1, Math.max(0, v));

const parseHex = (hex: string): [number, number, number] | null => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(hex.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1].slice(0, 6);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};

/** 从 CSS 颜色/gradient 字符串里取出第一个颜色 */
const firstColor = (css: string): string | null => {
  const hex = css.match(/#[0-9a-f]{3,8}/i);
  if (hex) return hex[0];
  const rgb = css.match(/rgba?\([^)]*\)/i);
  return rgb ? rgb[0] : null;
};

const lumOf = (r: number, g: number, b: number) => clamp((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255);

const fromCss = (css: string): number | null => {
  const c = firstColor(css);
  if (!c) return null;
  if (c.startsWith('#')) {
    const rgb = parseHex(c);
    return rgb ? lumOf(...rgb) : null;
  }
  const m = c.match(/([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
  return m ? lumOf(Number(m[1]), Number(m[2]), Number(m[3])) : null;
};

/** 纯色/渐变直接算；图片缩小到 8×8 取平均亮度 */
export async function wallpaperLuminance(w: {
  type: string; src: string; color: string; gradient: string; brightness: number;
}): Promise<number | null> {
  const dim = (lum: number) => clamp(lum * (w.brightness ?? 1));
  if (w.type === 'color') {
    const l = fromCss(w.color);
    return l === null ? null : dim(l);
  }
  if (w.type === 'gradient') {
    const l = fromCss(w.gradient);
    return l === null ? null : dim(l);
  }
  if (!w.src) return null;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('load failed'));
      el.src = w.src;
    });
    const canvas = document.createElement('canvas');
    canvas.width = 8;
    canvas.height = 8;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, 8, 8);
    const { data } = ctx.getImageData(0, 0, 8, 8);
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) sum += lumOf(data[i], data[i + 1], data[i + 2]);
    return dim(sum / (data.length / 4));
  } catch {
    return null; // 跨域图片无法读取像素时由调用方回退
  }
}
