// 壁纸层：设置驱动（壁纸/亮度/模糊/幻灯片轮播/纯色/双层渐变），双层交叉淡入 + 滤镜
// 同时把背景亮度写到 <html data-lum>，供 tokens.css 切换玻璃令牌（浅底深字 / 深底浅字）
import { useEffect, useState } from 'react';
import { useSite } from '../../store/site';
import { fromColor, fromImage, type Luminance } from '../../lib/luminance';

export default function WallpaperLayer() {
  const { settings } = useSite();
  const urls = settings.wallpaperUrls.split('\n').map((x) => x.trim()).filter(Boolean);
  const [slide, setSlide] = useState(0);
  const [lum, setLum] = useState<Luminance>('dark');

  // 幻灯片轮播（对齐参考「幻灯片轮播壁纸/壁纸轮播间隔」）
  useEffect(() => {
    if (!settings.wallpaperSlideshow || urls.length < 2) return;
    const ms = Math.max(5, settings.wallpaperInterval) * 1000;
    const t = setInterval(() => setSlide((i) => (i + 1) % urls.length), ms);
    return () => clearInterval(t);
  }, [settings.wallpaperSlideshow, settings.wallpaperInterval, urls.length]);

  const dim = settings.wallpaperDim ?? 0.8;
  const blur = settings.wallpaperBlur ?? 0;
  const filter = `brightness(${dim})${blur > 0 ? ` blur(${blur}px)` : ''}`;

  const url = settings.wallpaperSlideshow && urls.length > 0 ? urls[slide % urls.length] : settings.wallpaper || '/images/wallpaper.webp';

  // 背景亮度：纯色/渐变同步判定，壁纸异步采样（失败按深色）
  useEffect(() => {
    let alive = true;
    if (settings.colorMode === 'color') {
      setLum(fromColor(settings.color));
    } else if (settings.colorMode === 'gradient') {
      setLum(fromColor(settings.gradientFrom, settings.gradientTo));
    } else {
      void fromImage(url).then((v) => {
        if (alive) setLum(v);
      });
    }
    return () => {
      alive = false;
    };
  }, [settings.colorMode, settings.color, settings.gradientFrom, settings.gradientTo, url]);

  useEffect(() => {
    document.documentElement.dataset.lum = lum;
  }, [lum]);

  if (settings.colorMode === 'color') {
    return (
      <div className="fixed inset-0 z-0 h-screen w-screen scale-110 overflow-hidden">
        <div className="fixed inset-0 h-screen w-full" style={{ background: settings.color }} />
      </div>
    );
  }
  if (settings.colorMode === 'gradient') {
    return (
      <div className="fixed inset-0 z-0 h-screen w-screen overflow-hidden">
        <div
          className="fixed inset-0 h-screen w-full"
          style={{ background: `linear-gradient(135deg, ${settings.gradientFrom} 0%, ${settings.gradientTo} 100%)` }}
        />
      </div>
    );
  }
  return (
    <div className="fixed inset-0 z-0 h-screen w-screen scale-110 overflow-hidden">
      <div
        className="fixed inset-0 h-screen w-full bg-center bg-cover bg-no-repeat"
        style={{ backgroundImage: `url(${url})`, filter }}
      />
    </div>
  );
}
