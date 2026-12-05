/**
 * Pages 专用产物准备：在 dist 里生成 _routes.json 与 _redirects。
 * Workers 部署不使用这两个文件（SPA 回落由 wrangler.toml 的 not_found_handling 负责），
 * 混在一起会导致 Workers 部署报 “Infinite loop detected in _redirects”。
 */
import { existsSync, writeFileSync } from 'node:fs';

if (!existsSync('dist/index.html')) {
  console.error('dist 不存在，请先 npm run build');
  process.exit(1);
}
writeFileSync('dist/_routes.json', JSON.stringify({ version: 1, include: ['/api/*'], exclude: [] }, null, 2) + '\n');
writeFileSync('dist/_redirects', '/* /index.html 200\n');
console.log('Pages 产物已生成：dist/_routes.json、dist/_redirects');
