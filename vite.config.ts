import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

export default defineConfig({
  plugins: [react()],
  server: { host: '0.0.0.0', port: 5300, allowedHosts: true, proxy: { '/api': 'http://127.0.0.1:8788' } },
  build: {
    outDir: 'dist',
    sourcemap: false,
    // 动态 chunk 不做 modulepreload（首屏不需要 antd/控制台/设置面板）
    modulePreload: { polyfill: false, resolveDependencies: (_f, deps) => deps.filter((d) => !/antd|ConsolePage|Drawer|CardModal|UserPanel|WidgetPanel|SharePage/.test(d)) },
  },
});
