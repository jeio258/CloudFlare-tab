import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { Home } from './pages/Home';
import { ErrorBoundary } from './ui/ErrorBoundary';
import './styles/app.css';
import { CONSOLE_PATH, PAGE_PREFIX, SHARE_PREFIX, USER_PATH } from './shared/paths';

// antd 只在需要它的页面（控制台 / 分享页 / 设置面板）加载；
// 首屏（首页）用原生 UI 原语，不引入 antd，避免 290KB(gzip) 阻塞首屏。
const ConsolePage = lazy(() => import('./console/ConsolePage').then((m) => ({ default: m.ConsolePage })));
const SharePage = lazy(() => import('./share/SharePage').then((m) => ({ default: m.SharePage })));
const CustomPage = lazy(() => import('./pages/CustomPage').then((m) => ({ default: m.CustomPage })));
const UserCenter = lazy(() => import('./pages/UserCenter').then((m) => ({ default: m.UserCenter })));

const isConsole = location.pathname.startsWith(CONSOLE_PATH);
const isShare = location.pathname.startsWith(SHARE_PREFIX);
const isUser = location.pathname.startsWith(USER_PATH);
const customSlug = location.pathname.startsWith(PAGE_PREFIX) ? decodeURIComponent(location.pathname.slice(PAGE_PREFIX.length)) : '';

// antd 主题提供者按需加载（仅控制台/设置等 antd 面板会引入 antd 包）
const AntdTheme = lazy(() => import('./ui/antdTheme').then((m) => ({ default: m.AntdTheme })));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
    <Suspense fallback={null}>
      {isConsole ? (
        <AntdTheme><ConsolePage /></AntdTheme>
      ) : isShare ? (
        <SharePage />
      ) : isUser ? (
        <AntdTheme><UserCenter /></AntdTheme>
      ) : customSlug ? (
        <CustomPage slug={customSlug} />
      ) : (
        <Home />
      )}
    </Suspense>
    </ErrorBoundary>
  </StrictMode>
);
