// 分享页 /s/:shareId：getShareData 四态（null 无效 / 2 已停止 / 3 不可见 / shareData 渲染）
import { useEffect, useState } from 'react';
import { get } from '../api/request';
import { normalizeCards } from '../lib/normalize';
import { iconSrc } from '../lib/iconSrc';
import type { HomeCard } from '../api/types';

type State =
  | { code: 'loading' }
  | { code: 'invalid' }
  | { code: 'stopped' }
  | { code: 'denied' }
  | { code: 'ok'; bg: string; cards: HomeCard[] };

const MSG: Record<'invalid' | 'stopped' | 'denied', string> = {
  invalid: '分享链接无效或暂无数据',
  stopped: '该用户已停止分享',
  denied: '主页暂不可见',
};

// 非 ok 态没有分享者背景色，用站点默认壁纸垫底，玻璃面板才有可模糊的底
const WALL = { backgroundImage: 'url(/images/wallpaper.webp)' };
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)]';

export default function SharePage({ shareId }: { shareId: string }) {
  const [st, setSt] = useState<State>({ code: 'loading' });

  useEffect(() => {
    let alive = true;
    (async () => {
      const resp = await get<unknown>(`/api/getShareData?path=${encodeURIComponent(shareId || '')}`);
      if (!alive) return;
      if (resp.code !== 200) {
        setSt({ code: 'invalid' });
        return;
      }
      const d = resp.data as number | { shareData?: { settings?: { color?: string }; cards?: HomeCard[] } } | null;
      if (d === 2) setSt({ code: 'stopped' });
      else if (d === 3) setSt({ code: 'denied' });
      else if (d && typeof d === 'object' && 'shareData' in d && d.shareData) {
        const s = d.shareData as { settings?: { color?: string }; cards?: unknown };
        // 分享数据属外部输入：卡片过信任边界；背景色仅接受 hex，防 CSS 注入
        const bg = typeof s.settings?.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(s.settings.color) ? s.settings.color : '#12151a';
        setSt({
          code: 'ok',
          bg,
          cards: normalizeCards(s.cards),
        });
      } else setSt({ code: 'invalid' });
    })();
    return () => {
      alive = false;
    };
  }, [shareId]);

  if (st.code === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-center bg-cover px-4" style={WALL}>
        <div className="glass fg-muted rounded-2xl px-5 py-3 text-sm">加载中…</div>
      </div>
    );
  }
  if (st.code !== 'ok') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-center bg-cover px-4 py-10" style={WALL}>
        <div className="glass flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl px-6 py-10">
          <img src="/images/empty.svg" alt="" className="h-24 w-24 opacity-60" />
          <div className="fg-muted text-sm">{MSG[st.code]}</div>
          <a href="/" className={`btn-primary ${FOCUS}`}>
            去逛逛 CloudFlare-tab
          </a>
        </div>
      </div>
    );
  }
  return (
    <div className="min-h-screen" style={{ background: st.bg }}>
      <div className="flex min-h-screen flex-col items-center px-4 pt-24">
        {st.cards.length > 0 ? (
          <div className="flex flex-wrap justify-center gap-8">
            {st.cards.map((c) => (
              <a
                key={c.id}
                href={c.url}
                target="_blank"
                rel="noreferrer"
                className={`glass glass-hover relative flex h-16 w-40 items-center overflow-hidden rounded-2xl hover:-translate-y-0.5 ${FOCUS}`}
              >
                <img
                  src={iconSrc(c.icon, c.url)}
                  alt=""
                  aria-hidden
                  className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 object-contain opacity-10"
                />
                <div className="relative z-10 flex items-center gap-2 px-4">
                  <img src={iconSrc(c.icon, c.url)} alt="" className="h-10 w-10 shrink-0 object-contain" />
                  <div className="min-w-0">
                    <div className="line-clamp-1 fg text-sm font-semibold">{c.title}</div>
                    <div className="line-clamp-1 fg-muted text-sm font-medium">{c.subTitle}</div>
                  </div>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div className="fg-muted">TA 还没有分享任何卡片</div>
        )}
        <div className="fg-faint fixed bottom-3 text-xs">来自 CloudFlare-tab 的分享主页</div>
      </div>
    </div>
  );
}
