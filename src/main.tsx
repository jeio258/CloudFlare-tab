import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { Home } from './pages/Home';
import { ErrorBoundary } from './ui/ErrorBoundary';
import './styles/app.css';
import { CONSOLE_PATH, PAGE_PREFIX, SHARE_PREFIX } from './shared/paths';

// antd 只在需要它的页面（控制台 / 分享页 / 设置面板）加载；
// 首屏（首页）用原生 UI 原语，不引入 antd，避免 290KB(gzip) 阻塞首屏。
const ConsolePage = lazy(() => import('./console/ConsolePage').then((m) => ({ default: m.ConsolePage })));
const SharePage = lazy(() => import('./share/SharePage').then((m) => ({ default: m.SharePage })));
const CustomPage = lazy(() => import('./pages/CustomPage').then((m) => ({ default: m.CustomPage })));

const isConsole = location.pathname.startsWith(CONSOLE_PATH);
const isShare = location.pathname.startsWith(SHARE_PREFIX);
const customSlug = location.pathname.startsWith(PAGE_PREFIX) ? decodeURIComponent(location.pathname.slice(PAGE_PREFIX.length)) : '';

/** 控制台/分享页才需要 antd 的 ConfigProvider（中文语言包） */
const WithAntd = lazy(async () => {
  const [{ ConfigProvider }, zhCN] = await Promise.all([import('antd'), import('antd/locale/zh_CN')]);
  return {
    default: ({ children }: { children: React.ReactNode }) => (
      <ConfigProvider
        locale={zhCN.default}
        theme={{
          token: {
            colorPrimary: '#0958d9',
            colorWarning: '#ad6800',
            colorSuccess: '#237804',
            colorError: '#cf1322',
          },
        }}
      >
        {children}
      </ConfigProvider>
    ),
  };
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
    <Suspense fallback={null}>
      {isConsole ? (
        <WithAntd><ConsolePage /></WithAntd>
      ) : isShare ? (
        <SharePage />
      ) : customSlug ? (
        <CustomPage slug={customSlug} />
      ) : (
        <Home />
      )}
    </Suspense>
    </ErrorBoundary>
  </StrictMode>
);
