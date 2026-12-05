/**
 * 三运行时一致性验收（第 1–5 轮，纯 API）：
 *   node scripts/verify-runtimes.mjs <baseUrl> [--json]
 * 覆盖：静态/SPA、公开接口、账号、云快照与分享、控制台、边界与错误。
 */
const BASE = process.argv[2] || 'http://127.0.0.1:8788';
const JSON_OUT = process.argv.includes('--json');

let token = '';
let shareCode = '';

const results = [];
const check = (round, name, ok, detail = '') => results.push({ round, name, ok, detail });

const req = async (path, init = {}) => {
  const headers = { ...(init.headers || {}) };
  if (init.body) headers['content-type'] = 'application/json';
  if (token && !headers.authorization) headers.authorization = `Bearer ${token}`;
  const resp = await fetch(BASE + path, { ...init, headers });
  const text = await resp.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* 非 JSON */ }
  return { status: resp.status, text, json, type: resp.headers.get('content-type') || '' };
};

/* ---------- 第 1 轮：静态与 SPA 路由 ---------- */
async function round1() {
  const home = await req('/');
  check(1, '首页 200 且为 HTML', home.status === 200 && home.type.includes('text/html') && home.text.includes('<div id="root"'), `${home.status}`);
  for (const p of ['/console', '/p/round1', '/s/round1']) {
    const r = await req(p);
    check(1, `${p} SPA 回落`, r.status === 200 && r.text.includes('<div id="root"'), `${r.status}`);
  }
  const m = home.text.match(/\/assets\/index-[A-Za-z0-9_-]+\.js/);
  const asset = m ? await req(m[0]) : { status: 0, type: '' };
  check(1, '入口 JS 可加载', asset.status === 200 && asset.type.includes('javascript'), `${asset.status} ${asset.type}`);
  const miss = await req('/api/not-exist');
  check(1, '不存在接口返回 code 404', miss.json?.code === 404, `${miss.status}/${miss.json?.code}`);
}

/* ---------- 第 2 轮：公开接口 ---------- */
async function round2() {
  const site = await req('/api/getSiteConfig');
  check(2, 'getSiteConfig 结构', site.json?.code === 200 && 'links' in site.json.data && 'features' in site.json.data);
  const notice = await req('/api/getNotice');
  check(2, 'getNotice 200', notice.json?.code === 200);
  const def = await req('/api/getDefaultData');
  check(2, 'getDefaultData 结构', def.json?.code === 200 && 'data' in def.json.data && 'created_at' in def.json.data);
  const walls = await req('/api/getWallpapers');
  check(2, 'getWallpapers 数组', walls.json?.code === 200 && Array.isArray(walls.json.data));
  const share = await req('/api/getShareData?path=none');
  check(2, 'getShareData 不存在', share.json?.code === 200 && share.json.data === null);
  const page = await req('/api/getPage?slug=none');
  check(2, 'getPage 不存在', page.json?.code === 200 && page.json.data === null);
  const pageMiss = await req('/api/getPage');
  check(2, 'getPage 缺参数 400', pageMiss.json?.code === 400);
  const info = await req('/api/tools/getWebsiteInfo', { method: 'POST', body: JSON.stringify({ url: 'https://example.com' }) });
  check(2, 'getWebsiteInfo 结构', info.json?.code === 200 && typeof info.json.data?.title === 'string' && typeof info.json.data?.icon === 'string');
}

/* ---------- 第 3 轮：账号 ---------- */
async function round3() {
  const bad = await req('/api/auth/register', { method: 'POST', body: JSON.stringify({ username: '1', password: 'x' }) });
  check(3, '非法用户名 400', bad.json?.code === 400);
  const reg = await req('/api/auth/register', { method: 'POST', body: JSON.stringify({ username: 'admin', password: 'admin123' }) });
  check(3, '注册首个管理员', reg.json?.code === 200 || reg.json?.code === 400, `${reg.json?.code} ${reg.json?.msg}`);
  const login = await req('/api/auth/login', { method: 'POST', body: JSON.stringify({ username: 'admin', password: 'admin123' }) });
  check(3, '登录成功并返回 token', login.json?.code === 200 && typeof login.json.data?.token === 'string');
  token = login.json?.data?.token || '';
  const me = await req('/api/auth/me');
  check(3, 'me 返回管理员', me.json?.code === 200 && me.json.data?.userType === 1);
  const dup = await req('/api/auth/register', { method: 'POST', body: JSON.stringify({ username: 'admin', password: 'admin123' }) });
  check(3, '重复用户名 400', dup.json?.code === 400);
  const noAuth = await req('/api/auth/me', { headers: { authorization: 'Bearer bad' } });
  check(3, '非法 token 401', noAuth.json?.code === 401);
  const logout = await req('/api/auth/logout');
  check(3, 'logout 200', logout.json?.code === 200);
}

/* ---------- 第 4 轮：云快照与分享 ---------- */
async function round4() {
  const snapshot = {
    schemaVersion: 2,
    groups: [{ id: 'g1', name: '验收组', cards: [
      { id: 'c1', type: 'link', label: '验收卡', link: 'https://example.com', icon: 'https://example.com/favicon.ico', w: 2, h: 1, showType: 'text', openTarget: 'global', internalLink: 'http://10.0.0.1/x', network: 'public' },
      { id: 'c2', type: 'link', label: '私有卡', link: 'http://10.0.0.1/', network: 'private' },
    ] }],
    activeGroup: 'g1',
    settings: { layout: { cardHeight: 72 }, open: { network: 'private' }, share: { code: 'hidden' }, privateToken: 'x' },
    engines: [{ key: 'e1', name: '验收引擎', url: 'https://s.example.com/?q=', icon: '/logo.svg' }],
    widgets: { note: '验收便签', countdown: { title: '验收', date: '2026-12-31' }, iframe: 'https://example.com', searchHistory: ['验收'] },
  };
  const push = await req('/api/user/push', { method: 'POST', body: JSON.stringify({ data: snapshot, timestamp: Date.now() }) });
  check(4, '推送快照 200', push.json?.code === 200 && typeof push.json.data?.timestamp === 'number');
  const pull = await req('/api/user/pullWT');
  const data = pull.json?.data?.data;
  check(4, '拉取快照结构', pull.json?.code === 200 && data?.groups?.[0]?.name === '验收组' && data?.engines?.length === 1 && data?.widgets?.note === '验收便签');
  const enable = await req('/api/share/enable', { method: 'POST', body: JSON.stringify({ code: '', title: '验收分享' }) });
  shareCode = enable.json?.data?.shareCode || '';
  check(4, '开启分享返回 shareCode', enable.json?.code === 200 && typeof shareCode === 'string' && shareCode.length > 0);
  const pubShare = await req(`/api/getShareData?path=${encodeURIComponent(shareCode)}`);
  const cards = pubShare.json?.data?.shareData?.groups?.[0]?.cards || [];
  check(4, '分享页卡片脱敏', pubShare.json?.code === 200 && cards.length === 1 && !('internalLink' in cards[0]));
  check(4, '分享页设置脱敏', !('share' in (pubShare.json?.data?.shareData?.settings || {})) && pubShare.json?.data?.shareData?.settings?.open?.network === 'public');
  const disable = await req('/api/share/disable', { method: 'POST', body: JSON.stringify({}) });
  check(4, '关闭分享 200', disable.json?.code === 200);
  const stopped = await req(`/api/getShareData?path=${encodeURIComponent(shareCode)}`);
  check(4, '关闭后分享返回 2', stopped.json?.data === 2);
}

/* ---------- 第 5 轮：控制台 ---------- */
async function round5() {
  const stats = await req('/api/console/stats');
  check(5, 'stats 200', stats.json?.code === 200 && typeof stats.json.data?.total_users === 'number');
  const users = await req('/api/console/users');
  check(5, '用户列表含管理员', users.json?.code === 200 && users.json.data.list.some((u) => u.username === 'admin' && u.userType === 1));
  const addNotice = await req('/api/console/notice', { method: 'POST', body: JSON.stringify({ action: 'add', title: '验收公告', content: '内容' }) });
  check(5, '新增公告 200', addNotice.json?.code === 200);
  const listNotice = await req('/api/console/notices');
  const nid = listNotice.json?.data?.list?.[0]?.id;
  check(5, '公告列表含新记录', Boolean(nid));
  const confirm = await req('/api/console/notice', { method: 'POST', body: JSON.stringify({ action: 'confirm', id: nid }) });
  check(5, '发布公告 200', confirm.json?.code === 200);
  const publicNotice = await req('/api/getNotice');
  check(5, '前台公告可见', publicNotice.json?.data?.title === '验收公告');
  const saveInfo = await req('/api/console/settings', { method: 'POST', body: JSON.stringify({ key: 'info', value: { 网站标题: '验收站点', 网站描述: '描述', 网站关键词: 'k' } }) });
  check(5, '保存站点配置 200', saveInfo.json?.code === 200);
  const readInfo = await req('/api/console/settings?key=info');
  check(5, '回读站点配置', readInfo.json?.data?.['网站标题'] === '验收站点');
  const addWall = await req('/api/console/crud', { method: 'POST', body: JSON.stringify({ table: 'wallpaper_sources', action: 'add', title: '验收壁纸', url: 'https://example.com/a.jpg', type: 'url', sort: 1, status: 1 }) });
  check(5, '新增壁纸源 200', addWall.json?.code === 200);
  const walls = await req('/api/getWallpapers');
  check(5, '壁纸库对外可见', Array.isArray(walls.json?.data) && walls.json.data.some((w) => w.title === '验收壁纸'));
  const badTable = await req('/api/console/crud?table=not_a_table');
  check(5, '未知表 400', badTable.json?.code === 400);
  const backup = await req('/api/console/backup');
  check(5, '备份导出结构', backup.json?.code === 200 && Array.isArray(backup.json.data?.tables?.users));
  const mailBad = await req('/api/console/mail-test', { method: 'POST', body: JSON.stringify({ recipient: 'not-an-email' }) });
  check(5, '邮件测试参数校验 400', mailBad.json?.code === 400);
}

/* ---------- 第 6 轮：边界与错误 ---------- */
async function round6() {
  const big = 'x'.repeat(300 * 1024);
  const oversized = await req('/api/user/push', { method: 'POST', body: JSON.stringify({ data: { groups: [], settings: {}, blob: big }, timestamp: Date.now() }) });
  check(6, '超大快照 400', oversized.json?.code === 400);
  const wrongPwd = await req('/api/auth/login', { method: 'POST', body: JSON.stringify({ username: 'admin', password: 'wrong' }) });
  check(6, '错误密码 400', wrongPwd.json?.code === 400);
  const savedToken = token; token = '';
  const noAuthPush = await req('/api/user/push', { method: 'POST', body: JSON.stringify({ data: {}, timestamp: 1 }) });
  check(6, '未登录推送 401', noAuthPush.json?.code === 401);
  const noAuthShare = await req('/api/share/enable', { method: 'POST', body: JSON.stringify({ code: '' }) });
  check(6, '未登录分享 401', noAuthShare.json?.code === 401);
  const noAuthConsole = await req('/api/console/stats');
  check(6, '未登录控制台 403', noAuthConsole.json?.code === 403);
  token = savedToken;
  const wrongMethod = await req('/api/getNotice', { method: 'POST', body: '{}' });
  check(6, '错误方法 404', wrongMethod.json?.code === 404);
  const closeReg = await req('/api/console/settings', { method: 'POST', body: JSON.stringify({ key: 'features', value: { 用户注册服务: '关闭' } }) });
  const blocked = await req('/api/auth/register', { method: 'POST', body: JSON.stringify({ username: 'blockeduser', password: 'x12345678' }) });
  check(6, '关闭注册后拒绝 403', closeReg.json?.code === 200 && blocked.json?.code === 403);
  const reopen = await req('/api/console/settings', { method: 'POST', body: JSON.stringify({ key: 'features', value: { 用户注册服务: '开启' } }) });
  check(6, '恢复注册开关', reopen.json?.code === 200);
}

const rounds = { 1: round1, 2: round2, 3: round3, 4: round4, 5: round5, 6: round6 };
for (const n of [1, 2, 3, 4, 5, 6]) {
  try { await rounds[n](); }
  catch (e) { check(n, '轮次异常', false, String(e).slice(0, 120)); }
}

const failed = results.filter((r) => !r.ok);
if (JSON_OUT) {
  console.log(JSON.stringify({ base: BASE, results }, null, 2));
} else {
  for (const n of [1, 2, 3, 4, 5, 6]) {
    const rs = results.filter((r) => r.round === n);
    const bad = rs.filter((r) => !r.ok);
    console.log(`第 ${n} 轮: ${rs.length - bad.length}/${rs.length}${bad.length ? ' 失败: ' + bad.map((b) => b.name).join(', ') : ''}`);
  }
  console.log(failed.length ? `失败 ${failed.length} 项` : '全部通过');
}
process.exit(failed.length ? 1 : 0);
