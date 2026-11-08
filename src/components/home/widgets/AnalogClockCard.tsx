import { useEffect, useRef } from 'react';

export function AnalogClockCard() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const draw = () => {
      const cv = ref.current;
      if (!cv) return;
      const ctx = cv.getContext('2d');
      if (!ctx) return;
      // 画布不解析 CSS 变量：颜色取自挂件自身的计算样式（color 跟随 .fg，--accent 跟随令牌）
      const cs = getComputedStyle(cv);
      const fg = cs.color;
      const accent = cs.getPropertyValue('--accent').trim() || fg;
      const s = cv.width;
      const c = s / 2;
      ctx.clearRect(0, 0, s, s);
      ctx.strokeStyle = fg;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(c, c, c - 2, 0, Math.PI * 2);
      ctx.stroke();
      const now = new Date();
      const hand = (angle: number, len: number, width: number, color: string, alpha = 1) => {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(c, c);
        ctx.lineTo(c + len * Math.sin(angle), c - len * Math.cos(angle));
        ctx.stroke();
      };
      const h = ((now.getHours() % 12) + now.getMinutes() / 60) * ((Math.PI * 2) / 12);
      const m = (now.getMinutes() + now.getSeconds() / 60) * ((Math.PI * 2) / 60);
      const sec = now.getSeconds() * ((Math.PI * 2) / 60);
      hand(h, c * 0.45, 2, fg);
      hand(m, c * 0.65, 1.5, fg, 0.6);
      hand(sec, c * 0.75, 0.8, accent);
      ctx.globalAlpha = 1;
    };
    draw();
    const t = setInterval(draw, 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="fg flex h-full w-full items-center justify-center">
      <canvas ref={ref} width={56} height={56} />
    </div>
  );
}
