import { useEffect, useState } from 'react';
import { get as apiGet } from '../api/client';
import type { CSSProperties } from 'react';
import type { WallpaperSettings } from '../model/types';
import { iconOf, titleOf } from '../layout/cards/cardLink';

/* 分享页只读渲染：不读写主应用 store，避免影响其它页面状态。 */

interface ShareCard {
  id?: string;
  label?: string;
  description?: string;
  link?: string;
  icon?: string;
}

interface ShareGroup {
  id?: string;
  name?: string;
  cards?: ShareCard[];
}

interface ShareSettings {
  wallpaper?: Partial<WallpaperSettings>;
}

interface ShareData {
  groups?: ShareGroup[];
  settings?: ShareSettings;
}

interface SharePayload {
  shareData?: ShareData | null;
  title?: string;
  description?: string;
  say?: string;
}

type ShareState =
  | { kind: 'loading' }
  | { kind: 'ready'; payload: SharePayload }
  | { kind: 'notice'; text: string };

const SHARE_CSS = `
.share-page{position:relative;height:100%;overflow-y:auto;overflow-x:hidden}
.share-page .share-stage{min-height:100%;height:auto;padding:38px 16px 74px}
.share-home{position:fixed;left:16px;top:16px;z-index:30;display:inline-flex;align-items:center;gap:6px;
  padding:5px 12px;border-radius:999px;font-size:12px;color:rgb(255 255 255 / 92%);text-decoration:none;
  background:rgb(255 255 255 / 14%);backdrop-filter:blur(6px);transition:background .16s ease}
.share-home:hover{background:rgb(255 255 255 / 26%)}
.share-head{display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;margin-bottom:14px;
  max-width:600px;text-shadow:0 2px 4px rgb(0 0 0 / 28%)}
.share-head .share-title{font-size:22px;line-height:1.3;font-weight:700;letter-spacing:-.02em;word-break:break-word}
.share-head .share-say{font-size:12.5px;line-height:19px;opacity:.9;white-space:pre-wrap;word-break:break-word}
.share-head .share-desc{font-size:12px;line-height:18px;opacity:.7;white-space:pre-wrap;word-break:break-word}
.share-status{margin-top:56px;font-size:13px;line-height:20px;color:rgb(255 255 255 / 88%);
  text-shadow:0 2px 4px rgb(0 0 0 / 28%);text-align:center}
@media (max-width:768px){
  .share-page .share-stage{padding:calc(52px + env(safe-area-inset-top)) 14px calc(40px + env(safe-area-inset-bottom))}
  .share-home{left:12px;top:calc(12px + env(safe-area-inset-top));min-height:36px;padding:8px 12px}
  .share-head .share-title{font-size:19px}
  .share-head .share-say,.share-head .share-desc{font-size:12px}
  .share-page .tabs{padding:0 2px;justify-content:flex-start;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
  .share-page .tab{flex:none;white-space:nowrap;min-height:32px;display:flex;align-items:center}
  .share-page .cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:14px 0 calc(40px + env(safe-area-inset-bottom))}
  .share-page .cards .card{min-height:64px;padding:9px;gap:7px}
  .share-page .cards .card .icon{width:28px;height:28px}
  .share-page .cards .card .title{font-size:12px}
  .share-page .cards .card .desc{font-size:10.5px}
}
`;

function readShareCode(): string {
  const segments = location.pathname.split('/').filter(Boolean);
  const last = segments[segments.length - 1] ?? '';
  if (last === 's') return '';
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

function wallpaperOf(wallpaper?: Partial<WallpaperSettings>): { background: string; brightness: number } {
  const brightness = typeof wallpaper?.brightness === 'number' ? wallpaper.brightness : 0.8;
  if (!wallpaper) return { background: 'url("/wallpaper.webp") center/cover no-repeat', brightness };
  if (wallpaper.type === 'color' && wallpaper.color) return { background: wallpaper.color, brightness };
  if (wallpaper.type === 'gradient' && wallpaper.gradient) return { background: wallpaper.gradient, brightness };
  if (wallpaper.src) return { background: `url("${wallpaper.src}") center/cover no-repeat`, brightness };
  return { background: 'url("/wallpaper.webp") center/cover no-repeat', brightness };
}

function useShareData(): ShareState {
  const [state, setState] = useState<ShareState>({ kind: 'loading' });

  useEffect(() => {
    const code = readShareCode();
    if (!code) {
      setState({ kind: 'notice', text: '分享页不存在' });
      return;
    }
    let alive = true;
    const load = async () => {
      try {
        const json = await apiGet<unknown>(`/api/getShareData?path=${encodeURIComponent(code)}`);
        if (json.code !== 200) throw new Error(json.msg || '请求失败');
        const data = json.data;
        if (data === null || data === undefined) {
          if (alive) setState({ kind: 'notice', text: '分享页不存在' });
          return;
        }
        if (data === 2) {
          if (alive) setState({ kind: 'notice', text: '分享已停止' });
          return;
        }
        if (typeof data !== 'object') {
          if (alive) setState({ kind: 'notice', text: '分享页不存在' });
          return;
        }
        if (alive) setState({ kind: 'ready', payload: data as SharePayload });
      } catch {
        if (alive) setState({ kind: 'notice', text: '加载失败，请稍后重试' });
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, []);

  return state;
}

function ShareCardItem({ card }: { card: ShareCard }) {
  const title = titleOf(card);
  const open = () => {
    if (!card.link) return;
    window.open(card.link, '_blank', 'noopener,noreferrer');
  };

  return (
    <a
      className="card"
      href={card.link || undefined}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => {
        e.preventDefault();
        open();
      }}
    >
      <img
        className="icon"
        src={iconOf(card)}
        alt={title}
        loading="lazy"
        onError={(e) => {
          const img = e.currentTarget;
          if (!img.src.endsWith('/logo.svg')) img.src = '/logo.svg';
        }}
      />
      <div className="meta">
        <div className="title">{title}</div>
        {card.description && <div className="desc">{card.description}</div>}
      </div>
    </a>
  );
}

function ShareBody({ payload }: { payload: SharePayload }) {
  const groups = payload.shareData?.groups ?? [];
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const group = groups.find((g) => g.id === activeGroup) ?? groups[0];
  const cards = group?.cards ?? [];
  const title = (payload.title ?? '').trim();
  const say = (payload.say ?? '').trim();
  const description = (payload.description ?? '').trim();

  return (
    <>
      {(title || say || description) && (
        <header className="share-head">
          {title && <h1 className="share-title">{title}</h1>}
          {say && <p className="share-say">{say}</p>}
          {description && <p className="share-desc">{description}</p>}
        </header>
      )}

      {groups.length > 1 && (
        <div className="tabs">
          {groups.map((g, i) => (
            <div
              key={g.id ?? `${g.name ?? 'group'}-${i}`}
              className={`tab ${g === group ? 'active' : ''}`}
              onClick={() => setActiveGroup(g.id ?? null)}
            >
              {g.name || `分组 ${i + 1}`}
            </div>
          ))}
        </div>
      )}

      {cards.length > 0 ? (
        <div className="cards">
          {cards.map((c, i) => (
            <ShareCardItem key={c.id ?? `${c.link ?? 'card'}-${i}`} card={c} />
          ))}
        </div>
      ) : (
        <div className="share-status">暂无分享内容</div>
      )}
    </>
  );
}

export function SharePage() {
  const state = useShareData();
  const wallpaper = state.kind === 'ready' ? wallpaperOf(state.payload.shareData?.settings?.wallpaper) : wallpaperOf();

  return (
    <div className="share-page">
      <style>{SHARE_CSS}</style>
      <div
        id="wallpaper"
        style={{
          background: wallpaper.background,
          filter: `brightness(${wallpaper.brightness})`,
        } as CSSProperties}
      />
      <div className="stage share-stage">
        <a className="share-home" href="/">← 返回首页</a>
        {state.kind === 'loading' && <div className="share-status">加载中…</div>}
        {state.kind === 'notice' && <div className="share-status">{state.text}</div>}
        {state.kind === 'ready' && <ShareBody payload={state.payload} />}
      </div>
    </div>
  );
}

export default SharePage;
