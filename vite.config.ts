import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const escapeHtml = (value: string) => value
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const tabTitle = String(env.VITE_TAB_TITLE ?? '').trim() || '临渊羡鱼';
  const tabIcon = String(env.VITE_TAB_ICON ?? '').trim() || '/favicon.svg';
  return {
  plugins: [
    react(),
    {
      // 构建/开发时把 index.html 的默认标签页标题与图标替换为变量值
      name: 'tab-branding',
      transformIndexHtml(html) {
        return html
          .replaceAll('__TAB_TITLE__', escapeHtml(tabTitle))
          .replaceAll('__TAB_ICON__', escapeHtml(tabIcon));
      },
    },
  ],
  server: { host: '0.0.0.0', port: 5300, allowedHosts: true, proxy: { '/api': 'http://127.0.0.1:8788' } },
  build: {
    outDir: 'dist',
    sourcemap: false,
    // 动态 chunk 不做 modulepreload（首屏不需要 antd/控制台/设置面板）
    modulePreload: { polyfill: false, resolveDependencies: (_f, deps) => deps.filter((d) => !/antd|ConsolePage|Drawer|CardModal|UserCenter|WidgetPanel|SharePage/.test(d)) },
    rollupOptions: {
      output: {
        // 把 React 运行时拆成稳定 vendor chunk：应用代码更新时浏览器仍可复用缓存
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|scheduler|zustand)\//.test(id)) return 'vendor-react';
          return undefined;
        },
      },
    },
  },
  };
});
