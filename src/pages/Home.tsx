import { useEffect, useState } from 'react';
import { useApp } from '../model/store';
import { ClockBlock } from '../layout/ClockBlock';
import { SearchBar } from '../layout/SearchBar';
import { CardGrid } from '../layout/CardGrid';
import { Dock } from '../layout/Dock';
import { Corners } from '../layout/Corners';
import { lazy, Suspense } from 'react';
const SettingsDrawer = lazy(() => import('../settings/Drawer').then((m) => ({ default: m.SettingsDrawer })));
const CardModal = lazy(() => import('../settings/CardModal').then((m) => ({ default: m.CardModal })));
const UserPanel = lazy(() => import('../settings/UserPanel').then((m) => ({ default: m.UserPanel })));
const WidgetPanel = lazy(() => import('../widgets/WidgetPanel').then((m) => ({ default: m.WidgetPanel })));
const StylePrimer = lazy(() => import('../ui/StylePrimer'));
import { Announcement } from '../layout/Announcement';
import type { CardItem } from '../model/types';
import { preloadPanels } from '../lib/preload';
import { PanelSkeleton } from '../ui/PanelSkeleton';
import { wallpaperLuminance } from '../lib/wallpaperLum';
import { get } from '../api/client';
import { pullCloud } from '../api/cloud';
import { applySiteMeta, loadSiteConfig, type SiteLink } from '../api/site';
import { pageUrl } from '../shared/paths';

const HITOKOTO_FALLBACK = '须知少年凌云志，曾许人间第一流。';
const SPLIT_CAROUSEL = (value: string) => value.split(/[\n,，]+/).map((s) => s.trim()).filter(Boolean);
/** 渐变值支持两层：使用 | 分隔后合并为 CSS 多重背景 */
const gradientLayers = (value: string) => value.split('|').map((s) => s.trim()).filter(Boolean).join(', ');

function useSaveIndicator(): string {
  const [at, setAt] = useState('');
  useEffect(() => {
    let timer = 0;
    const unsub = useApp.subscribe((s, prev) => {
      // 只关心数据变化，不关心 UI 状态
      if (s.groups === prev.groups && s.settings === prev.settings) return;
      const t = new Date().toTimeString().slice(0, 8);
      setAt(t);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setAt(''), 1800);
    });
    return () => { unsub(); window.clearTimeout(timer); };
  }, []);
  return at;
}

export function Home() {
  const settings = useApp((s) => s.settings);
  const history = useApp((s) => s.history);
  const undo = useApp((s) => s.undo);
  // 保存可见化：任何数据变化都由 zustand persist 即时写入本地存储，这里只负责提示
  const savedAt = useSaveIndicator();

  // 壁纸亮度 → 文字颜色（auto 自动；light/dark 为手动锁定）
  const [wallLoum, setWallLoum] = useState<number | null>(null);
  useEffect(() => {
    if (settings.layout.fgMode !== 'auto') return;
    let alive = true;
    void wallpaperLuminance(settings.wallpaper).then((l) => { if (alive) setWallLoum(l); });
    return () => { alive = false; };
  }, [settings.layout.fgMode, settings.wallpaper]);
  const fg = settings.layout.fgMode === 'auto'
    ? (wallLoum === null ? 'light' : wallLoum > 0.55 ? 'dark' : 'light')
    : settings.layout.fgMode;
  useEffect(() => {
    document.documentElement.dataset.wallpaper = fg === 'light' ? 'dark' : 'light';
  }, [fg]);

  // 首屏渲染完再预取面板模块（不占用首屏带宽），随后预热 antd 样式
  const [warm, setWarm] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(preloadPanels, 800);
    const w = window.setTimeout(() => setWarm(true), 1500);
    return () => { window.clearTimeout(t); window.clearTimeout(w); };
  }, []);
  const setActiveGroup = useApp((s) => s.setActiveGroup);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);
  const [editing, setEditing] = useState<CardItem | null>(null);
  const [simpleMode, setSimpleMode] = useState(settings.layout.startMode === 'simple');
  const [clockHint, setClockHint] = useState<string | null>(null);
  const [batchSignal, setBatchSignal] = useState(0);
  const [notice, setNotice] = useState<{ title: string; content: string } | null>(null);
  const [noticeClosed, setNoticeClosed] = useState(false);
  const [viewportW, setViewportW] = useState(() => window.innerWidth);
  const [wallIndex, setWallIndex] = useState(0);
  const [hitokoto, setHitokoto] = useState(HITOKOTO_FALLBACK);

  useEffect(() => {
    const onResize = () => setViewportW(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // 首页启动模式：standard 不改变；simple 进入简约模式
  useEffect(() => {
    if (settings.layout.startMode === 'simple') setSimpleMode(true);
  }, [settings.layout.startMode]);

  // 关闭「记住上一次分组」时，每次进入首页回到第一个分组
  useEffect(() => {
    if (!settings.layout.rememberGroup) {
      const first = useApp.getState().groups[0];
      if (first) setActiveGroup(first.id);
    }
  }, [settings.layout.rememberGroup, setActiveGroup]);

  const carouselSrcs = SPLIT_CAROUSEL(settings.wallpaper.carouselList);
  useEffect(() => {
    if (!settings.wallpaper.carousel || carouselSrcs.length < 2) {
      setWallIndex(0);
      return;
    }
    const timer = window.setInterval(
      () => setWallIndex((i) => (i + 1) % carouselSrcs.length),
      Math.max(3, settings.wallpaper.carouselInterval) * 1000,
    );
    return () => window.clearInterval(timer);
  }, [settings.wallpaper.carousel, settings.wallpaper.carouselInterval, carouselSrcs.length]);

  useEffect(() => {
    if (settings.layout.bottomContent !== 'hitokoto') return;
    let alive = true;
    fetch('https://v1.hitokoto.cn/?encode=text')
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error('hitokoto failed'))))
      .then((text) => { if (alive && text.trim()) setHitokoto(text.trim()); })
      .catch(() => { if (alive) setHitokoto(HITOKOTO_FALLBACK); });
    return () => { alive = false; };
  }, [settings.layout.bottomContent]);

  // 首次访问（本地没有任何持久化数据）：已登录则先拉云端，否则套用后台默认主页
  useEffect(() => {
    if (localStorage.getItem('gotab2:data')) return;
    let alive = true;
    void (async () => {
      if (useApp.getState().token) {
        const pulled = await pullCloud();
        if (pulled.ok) return;
      }
      const r = await get<{ data?: unknown }>('/api/getDefaultData');
      if (alive && r.code === 200 && r.data?.data) useApp.getState().importData(r.data.data as never);
    })();
    return () => { alive = false; };
  }, []);

  // 站点公开配置：写入 SEO，并用于页脚链接
  const [siteLinks, setSiteLinks] = useState<SiteLink[]>([]);
  const [sitePages, setSitePages] = useState<{ slug: string; title: string }[]>([]);
  useEffect(() => {
    void loadSiteConfig().then((cfg) => {
      setSiteLinks(cfg.links);
      setSitePages(cfg.pages);
      applySiteMeta(cfg);
      if (cfg.title) document.title = '临渊羡鱼';
    });
  }, []);

  useEffect(() => {
    let alive = true;
    void get<{ title?: string; content?: string }>('/api/getNotice')
      .then((r) => { if (alive && r.code === 200 && r.data?.title) setNotice({ title: r.data.title, content: r.data.content ?? '' }); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  // 缩放策略：shrink=保持卡片尺寸、只减少列；scale=按视口等比缩小，scaleFollow 让其余区域跟随
  const uiScale = settings.layout.scaleStrategy === 'scale'
    ? Math.min(1, Math.max(0.7, (viewportW - 48) / 1180))
    : 1;
  const followScale = settings.layout.scaleStrategy === 'scale' && settings.layout.scaleFollow ? uiScale : 1;
  const smallScreen = settings.layout.smallScreen && viewportW < 760;

  // 设置 → CSS 变量
  useEffect(() => {
    const r = document.documentElement.style;
    const { layout, clock, date, search, wallpaper, dock, simple } = settings;
    r.setProperty('--card-h', `${layout.cardHeight * uiScale}px`);
    r.setProperty('--card-radius', `${layout.cardRadius}px`);
    r.setProperty('--card-gap', `${layout.cardGap}px`);
    r.setProperty('--card-pad-x', `${layout.cardPadX}px`);
    r.setProperty('--grid-bottom', `${layout.gridBottom}px`);
    r.setProperty('--top-h', `${layout.topHeight}px`);
    r.setProperty('--top-gap', `${layout.topGap}px`);
    r.setProperty('--clock-align', clock.align);
    r.setProperty('--search-align', layout.detachAlign ? 'center' : clock.align);
    r.setProperty('--clock-size', `${clock.size * followScale}px`);
    r.setProperty('--clock-opacity', String(clock.opacity));
    r.setProperty('--date-size', `${date.size * followScale}px`);
    r.setProperty('--text-shadow', clock.shadow ? (fg === 'light' ? '0 2px 4px rgb(0 0 0 / 38%)' : '0 2px 4px rgb(255 255 255 / 60%)') : 'none');
    r.setProperty('--search-radius', `${search.radius}px`);
    r.setProperty('--search-alpha', String(search.alpha));
    r.setProperty('--search-btn-h', `${search.btnHeight * followScale}px`);
    r.setProperty('--wall-brightness', String(wallpaper.brightness));
    r.setProperty('--wall-blur', `${wallpaper.blur}px`);
    r.setProperty('--dock-size', `${dock.size * followScale}px`);
    r.setProperty('--dock-gap', `${dock.gap}px`);
    r.setProperty('--dock-bottom', `${dock.bottom}px`);
    r.setProperty('--card-bg', layout.cardBg?.trim() || '#fff');
    r.setProperty('--card-fg', layout.cardFg?.trim() || '#000');
    r.setProperty('--name-size', `${layout.nameSize}px`);
    r.setProperty('--name-shadow', layout.nameShadow ? (fg === 'light' ? '0 1px 3px rgb(0 0 0 / 45%)' : '0 1px 3px rgb(255 255 255 / 70%)') : 'none');
    r.setProperty('--card-border', layout.cardBorder ? '1px solid rgb(0 0 0 / 10%)' : 'none');
    r.setProperty('--card-blur', layout.cardBlur ? 'blur(6px)' : 'none');
    r.setProperty('--ui-scale', String(uiScale));
    r.setProperty('--click-feedback', layout.clickFeedback ? '0.96' : '1');
    r.setProperty('--hover-lift',
      layout.hoverEffect === 'lift' ? 'translateY(-2px)' : layout.hoverEffect === 'zoom' ? 'scale(1.03)' : 'none');
    r.setProperty('--hover-shadow',
      layout.hoverEffect === 'none' ? 'none' : '0 6px 16px rgb(0 0 0 / 14%)');
    r.setProperty('--simple-offset', `${simple.offset}%`);
    r.setProperty('--simple-border', '#f59e0b');
    r.setProperty('--simple-font', '#f59e0b');
  }, [settings, uiScale, followScale, fg]);

  const wallpaperSrc = settings.wallpaper.carousel && carouselSrcs.length > 0
    ? carouselSrcs[wallIndex % carouselSrcs.length]
    : settings.wallpaper.src;
  const bg =
    settings.wallpaper.type === 'color'
      ? settings.wallpaper.color
      : settings.wallpaper.type === 'gradient'
        ? gradientLayers(settings.wallpaper.gradient)
        : `url("${wallpaperSrc}") center/cover no-repeat`;

  const simple = simpleMode;
  const toggleSimple = () => setSimpleMode((v) => !v);


  return (
    <>
      <div id="wallpaper" style={{ background: bg }} />
      <div className={`stage${simple ? ' simple-mode' : ''}${simple && settings.simple.hideTop ? ' hide-top' : ''}${simple && settings.simple.borderColor ? ' update-border' : ''}${simple && settings.simple.fontColor ? ' update-font' : ''}${smallScreen ? ' small-screen' : ''}`}>
        <ClockBlock onToggleSimple={toggleSimple} onHoverHint={setClockHint} />
        <SearchBar hint={clockHint} />
        <div className="cards-viewport">
          <CardGrid
            simple={simple}
            batchSignal={batchSignal}
            onAdd={() => { setEditing(null); setCardOpen(true); }}
            onEdit={(c) => { setEditing(c); setCardOpen(true); }}
          />
        </div>
        {simple && settings.simple.dragArea && settings.drag.enabled && <div className="drag-area-hint" aria-hidden />}
        {(settings.layout.bottomContent !== 'none' || siteLinks.length > 0 || sitePages.length > 0) && !settings.dock.hideBottom && (
          <div className="footer">
            {settings.layout.bottomContent === 'html'
              ? <div dangerouslySetInnerHTML={{ __html: settings.layout.bottomHtml }} />
              : <div className="footer-hitokoto">{hitokoto}</div>}
            {(siteLinks.length > 0 || sitePages.length > 0) && (
              <div className="footer-links">
                {siteLinks.map((l) => (
                  <a key={l.url} href={l.url} target="_blank" rel="noreferrer">
                    {l.icon ? <img src={l.icon} alt="" /> : null}
                    <span>{l.name}</span>
                  </a>
                ))}
                {sitePages.map((p) => (
                  <a key={p.slug} href={pageUrl(p.slug)}>
                    <span>{p.title}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <Dock />
      <Corners
        onPanel={() => setWidgetOpen(true)}
        onUser={() => setUserOpen(true)}
        onBatch={() => setBatchSignal((n) => n + 1)}
        onSettings={() => setSettingsOpen(true)}
      />
      {warm && <Suspense fallback={null}><StylePrimer /></Suspense>}
      <Suspense fallback={settingsOpen ? <PanelSkeleton side /> : null}>
        {/* 空闲后预挂载（关闭态在屏幕外、不渲染骨架）；点击即刻打开 */}
        {(warm || settingsOpen) && <SettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />}
        {cardOpen && <CardModal open card={editing} onClose={() => setCardOpen(false)} />}
        {userOpen && <UserPanel open onClose={() => setUserOpen(false)} />}
        {widgetOpen && <WidgetPanel open onClose={() => setWidgetOpen(false)} />}
      </Suspense>
      <Announcement
        open={Boolean(notice) && !noticeClosed}
        title={notice?.title ?? ''}
        content={notice?.content ?? ''}
        onClose={() => setNoticeClosed(true)}
      />
      {settings.reset.showUndo && history.length > 0 && (
        <button
          className={`undo-btn ${settings.reset.undoPos}`}
          title={`撤销上一次修改（已自动保存，可撤销 ${history.length} 步）`}
          onClick={undo}
          style={{ bottom: 60 }}
        >
          ↺
        </button>
      )}
      {savedAt && <div className="save-indicator">已自动保存 · {savedAt}</div>}
    </>
  );
}
