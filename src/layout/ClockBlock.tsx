import { useEffect, useState } from 'react';
import { useApp } from '../model/store';
import { WEEK, lunarParts, pad2 } from '../features/lunar';

interface Props {
  /** 点击时钟区域切换简约模式 */
  onToggleSimple?: () => void;
  /** 悬浮时把当前替换内容传给搜索栏展示 */
  onHoverHint?: (text: string | null) => void;
}

export function ClockBlock({ onToggleSimple, onHoverHint }: Props) {
  const { clock, date } = useApp((s) => s.settings);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    let t = 0;
    const tick = () => {
      setNow(new Date());
      t = window.setTimeout(tick, 1000 - (Date.now() % 1000));
    };
    tick();
    return () => clearTimeout(t);
  }, []);

  if (!clock.show && !date.show) return null;

  const h = clock.hour12 ? now.getHours() % 12 || 12 : now.getHours();
  const time = `${pad2(h)}:${pad2(now.getMinutes())}${clock.showSeconds ? `:${pad2(now.getSeconds())}` : ''}`;
  const lunar = date.showLunar ? lunarParts(now) : { year: '', monthDay: '' };

  const customText = clock.html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const hint =
    clock.mode === 'image'
      ? clock.text.trim() || clock.logo.trim() || '图片 Logo'
      : clock.mode === 'text'
        ? clock.text.trim()
        : clock.mode === 'html'
          ? customText
          : time;

  const replacement = (() => {
    if (clock.mode === 'image') {
      return clock.logo.trim() ? <img className="clock-logo" src={clock.logo} alt={clock.text || '时钟 Logo'} /> : <div className="clock-text">{clock.text || '图片 Logo'}</div>;
    }
    if (clock.mode === 'text') return <div className="clock-text">{clock.text || '自定义文本'}</div>;
    if (clock.mode === 'html') return <div className="clock-html" dangerouslySetInnerHTML={{ __html: clock.html }} />;
    return null;
  })();

  return (
    <div
      className="clock-block"
      onMouseEnter={() => onHoverHint?.(hint || null)}
      onMouseLeave={() => onHoverHint?.(null)}
    >
      {clock.show && (
        replacement ? (
          <div
            className="clock clock-replacement"
            role="button"
            tabIndex={0}
            title="点击切换简约模式"
            onClick={() => onToggleSimple?.()}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onToggleSimple?.(); }}
          >
            {replacement}
          </div>
        ) : (
          <div
            className="clock"
            role="button"
            tabIndex={0}
            title="点击切换简约模式"
            onClick={() => onToggleSimple?.()}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onToggleSimple?.(); }}
          >
            {time}
          </div>
        )
      )}
      {date.show && (
        <div className="date">
          <span className="ymd">
            {date.showYear && `${now.getFullYear()}年`}
            {date.showMonth && `${now.getMonth() + 1}月`}
            {date.showDay && `${now.getDate()}日`}
          </span>
          {date.showWeek && <span className="week">{WEEK[now.getDay()]}</span>}
          {date.showLunar && (
            <span className="lunar">
              {lunar.year && `${lunar.year}年`}
              {lunar.monthDay}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
