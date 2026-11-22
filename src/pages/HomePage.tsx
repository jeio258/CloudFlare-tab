// 首页：顶部锚定节奏（时钟 y62 / 搜索 y182 / 卡行 y260），间距口径 26 / 28·30 与玻璃设计稿一致
// 沉浸状态（immersive）：隐藏卡片网格与挂件，仅保留时间/日期/搜索框与右上菜单按钮；四方块按钮或时间/日期点击切换
import { lazy, Suspense, useState } from 'react';
import WallpaperLayer from '../components/home/WallpaperLayer';
import ClockAndDate from '../components/home/ClockAndDate';
import SearchBar from '../components/home/SearchBar';
import CardDeck from '../components/home/CardDeck';
import BottomLinks from '../components/home/BottomLinks';
import AvatarMenu from '../components/home/AvatarMenu';
import WeatherChip from '../components/home/WeatherChip';
import HistoryWidget from '../components/home/HistoryWidget';
import DisguiseLayer from '../components/home/DisguiseLayer';
import { HotEventsCard, ExchangeRateCard } from '../components/home/Widgets';
import type { SettingsTab } from '../components/settings/SettingsDrawer';
import { useSite } from '../store/site';

// 拆包：设置抽屉/卡片编辑弹窗含全量 antd，按需加载（首屏零 antd）
const SettingsDrawer = lazy(() => import('../components/settings/SettingsDrawer').then((m) => ({ default: m.SettingsDrawer })));
const CardEditModal = lazy(() => import('../components/settings/CardEditModal'));

// 右上四方块菜单按钮（沉浸状态切换入口之一）
function GridToggleButton({ immersive, onToggle }: { immersive: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-label={immersive ? '退出沉浸状态' : '进入沉浸状态'}
      onClick={onToggle}
      className="fixed right-[62px] top-[14px] z-50 grid h-8 w-8 place-items-center rounded-full glass-soft glass-hover fg-muted hover:text-[color:var(--fg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)]"
    >
      <svg viewBox="0 0 1024 1024" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
        <path d="M864 144H560c-8.8 0-16 7.2-16 16v304c0 8.8 7.2 16 16 16h304c8.8 0 16-7.2 16-16V160c0-8.8-7.2-16-16-16zm0 400H560c-8.8 0-16 7.2-16 16v304c0 8.8 7.2 16 16 16h304c8.8 0 16-7.2 16-16V560c0-8.8-7.2-16-16-16zM464 144H160c-8.8 0-16 7.2-16 16v304c0 8.8 7.2 16 16 16h304c8.8 0 16-7.2 16-16V160c0-8.8-7.2-16-16-16zm0 400H160c-8.8 0-16 7.2-16 16v304c0 8.8 7.2 16 16 16h304c8.8 0 16-7.2 16-16V560c0-8.8-7.2-16-16-16z" />
      </svg>
    </button>
  );
}

export default function HomePage() {
  const { cards, settings, updateSettings } = useSite();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // 懒加载挂载标记：首次打开才拉取含 antd 的 chunk（挂载即加载 vs open=false 的坑）
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<SettingsTab>('home');
  const [editTarget, setEditTarget] = useState<string | 'new' | null>(null);
  const [editMounted, setEditMounted] = useState(false);
  // 卡片管理初始化（右键批量编辑直达）：抽屉关闭即清空，避免残留影响下次打开
  const [cardsInit, setCardsInit] = useState<{ batch?: boolean; selectId?: string } | null>(null);

  const openTab = (tab: SettingsTab) => {
    setActiveTab(tab);
    setDrawerMounted(true);
    setDrawerOpen(true);
  };

  const immersive = settings.immersive;
  const toggleImmersive = () => updateSettings({ immersive: !immersive });

  // 简约模式：移除顶部（时间搜索均禁用），显示自定义文本
  const simpleHideHeader = settings.simpleMode && settings.simpleRemoveHeader;

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      <WallpaperLayer />
      <div className="fixed inset-0 z-0 flex h-full w-full flex-col">
        {/* 顶部锚定内容列：时钟与搜索固定（不随滚动）；对齐与原滚动列一致（items-center 居中、pt-[62px] 顶距不变） */}
        {simpleHideHeader ? (
          settings.simpleText ? (
            <div
              onClick={() => settings.simpleExitByText && updateSettings({ simpleMode: false })}
              className={`fg flex flex-none items-center justify-center px-4 pt-[62px] text-center ${settings.simpleExitByText ? 'cursor-pointer' : ''}`}
              style={{ minHeight: settings.simpleTextHeight, color: settings.simpleChangeColor ? settings.simpleTextColor : undefined }}
            >
              {settings.simpleText}
            </div>
          ) : (
            <div className="h-[62px] flex-none" />
          )
        ) : (
          <div className="flex w-full flex-none flex-col items-center px-4 pt-[62px]">
            {/* 时间/日期区域：点击切换沉浸状态 */}
            <div onClick={toggleImmersive} className="cursor-pointer">
              <ClockAndDate />
            </div>
            <div className="mt-8 w-full">
              <SearchBar />
            </div>
          </div>
        )}
        {/* 卡片+挂件区：唯一滚动容器（隐藏滚动条）；移动端固定显示 4 行（4×64 + 3×40），其余滚动查看 */}
        <div
          className={`scrollbar-none mx-auto flex w-full max-w-[1280px] min-h-0 flex-1 flex-col items-center overflow-y-auto max-md:h-[376px] max-md:flex-none ${immersive ? 'overflow-hidden' : ''}`}
        >
          {!immersive && (
            <>
              <div className="mt-[26px] w-full">
                <CardDeck
                  cards={cards}
                  groups={settings.cardGroups}
                  onAddCard={() => { setEditMounted(true); setEditTarget('new'); }}
                  onOpenCards={(selectId) => { setCardsInit(selectId ? { batch: true, selectId } : null); openTab('cards'); }}
                  onOpenSettings={() => openTab('home')}
                  onEditCard={(id) => { setEditMounted(true); setEditTarget(id); }}
                />
              </div>
              {(settings.showHotEvents || settings.showExchangeRate || settings.showHistoryWidget) && (
                <div className="mb-16 mt-6 flex flex-wrap justify-center gap-4">
                  {settings.showHistoryWidget && <HistoryWidget />}
                  {settings.showHotEvents && <HotEventsCard />}
                  {settings.showExchangeRate && <ExchangeRateCard />}
                </div>
              )}
            </>
          )}
        </div>
        {settings.showBottomLinks && <BottomLinks onOpenSettings={() => openTab('home')} showYiyan={settings.showYiyan} />}
      </div>
      <div className="fixed right-[14px] top-[14px] z-50">
        <AvatarMenu onOpenTab={openTab} />
      </div>
      <GridToggleButton immersive={immersive} onToggle={toggleImmersive} />
      {settings.showWeather && !immersive ? <WeatherChip /> : null}
      <DisguiseLayer />
      {(drawerMounted || editMounted) && (
        <Suspense fallback={null}>
          <SettingsDrawer
            open={drawerOpen}
            onClose={() => { setDrawerOpen(false); setCardsInit(null); }}
            active={activeTab}
            onChange={setActiveTab}
            cardsInit={cardsInit}
          />
          {(editMounted || editTarget !== null) && (
            <CardEditModal open={editTarget !== null} cardId={editTarget} onClose={() => setEditTarget(null)} />
          )}
        </Suspense>
      )}
    </div>
  );
}
