/**
 * 部署产物校验（补运行时测试的缺口）：
 *   node scripts/verify-artifacts.mjs
 * 1) Workers 产物：dist 必须不含 _redirects/_routes.json（否则 wrangler deploy 报无限循环）
 * 2) Pages 产物：dist 必须含 _routes.json（include /api/*）与 _redirects（/* /index.html 200）
 * 3) Workers dry-run 部署校验（能提前发现资产/配置问题）
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';

const run = (cmd, opts = {}) => {
  try { return { ok: true, out: execSync(cmd, { stdio: 'pipe', encoding: 'utf-8', ...opts }) }; }
  catch (e) { return { ok: false, out: `${e.stdout ?? ''}${e.stderr ?? ''}` }; }
};
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); };

// ---- 1) Workers 产物 ----
rmSync('dist', { recursive: true, force: true });
const build = run('npm run build');
check('Workers 构建', build.ok, build.ok ? '' : build.out.slice(-300));
check('Workers 产物无 _redirects', !existsSync('dist/_redirects'));
check('Workers 产物无 _routes.json', !existsSync('dist/_routes.json'));
const dry = run('npx wrangler deploy --dry-run --outdir /tmp/wrangler-dry');
check('Workers dry-run 通过', dry.ok, dry.ok ? '' : dry.out.slice(-400));

// ---- 2) Pages 产物 ----
const pagesBuild = run('npm run build:pages');
check('Pages 构建', pagesBuild.ok, pagesBuild.ok ? '' : pagesBuild.out.slice(-300));
const routesOk = existsSync('dist/_routes.json') && JSON.parse(readFileSync('dist/_routes.json', 'utf-8')).include?.includes('/api/*');
check('Pages 产物含 _routes.json(/api/*)', routesOk);
const redirectsOk = existsSync('dist/_redirects') && readFileSync('dist/_redirects', 'utf-8').includes('/index.html 200');
check('Pages 产物含 _redirects(SPA)', redirectsOk);

const failed = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? '✓' : '✗'} ${r.name}${r.detail ? '\n   ' + r.detail : ''}`);
console.log(failed.length ? `\n失败 ${failed.length} 项` : '\n产物校验全部通过');
process.exit(failed.length ? 1 : 0);
