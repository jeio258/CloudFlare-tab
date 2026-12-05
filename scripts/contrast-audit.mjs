/**
 * 对比度巡检：逐个打开主要表面，量文字与其实际背景（逐层合成，含半透明）的对比度。
 * 用法：bun add -d playwright && node scripts/contrast-audit.mjs [baseUrl]
 * 判定：正文 ≥4.5:1，大字（≥18px 或 ≥14px 粗体）≥3:1。
 */
import { chromium } from 'playwright';

const BASE = process.argv[2] || 'http://127.0.0.1:8788';
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';

const b = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-gpu'] });
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });

const measure = (sels) => page.evaluate((selectors) => {
  const toRgba = (css) => {
    if (!css || css === 'transparent' || css === 'rgba(0, 0, 0, 0)') return null;
    const m = css.match(/[\d.]+/g);
    if (!m) return null;
    return { r: +m[0], g: +m[1], b: +m[2], a: m.length > 3 ? +m[3] : 1 };
  };
  const over = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1,
  });
  const lum = ({ r, g, b }) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, c) => {
    const hi = Math.max(lum(a), lum(c)); const lo = Math.min(lum(a), lum(c));
    return (hi + 0.05) / (lo + 0.05);
  };
  const effectiveBg = (el) => {
    let acc = null; let node = el;
    // 只向上找到 body 之前：body 自带底色，但首页真正可见的是 #wallpaper 层
    while (node && node !== document.documentElement && node !== document.body) {
      const bg = toRgba(getComputedStyle(node).backgroundColor);
      if (bg) acc = acc ? over(acc, bg) : bg;
      if (acc && acc.a >= 1) return acc;
      node = node.parentElement;
    }
    // 首页元素背后是壁纸层（#wallpaper），不是 body 的底色
    const wallEl = document.getElementById('wallpaper');
    const backdrop = (wallEl && toRgba(getComputedStyle(wallEl).backgroundColor)) ||
      toRgba(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
    return acc ? over(acc, backdrop) : backdrop;
  };
  return selectors.map((sel) => {
    const el = document.querySelector(sel);
    if (!el) return { sel, missing: true };
    const cs = getComputedStyle(el);
    // 跳过不可见控件（antd 的 tab 滚动按钮、隐藏占位等），它们的颜色不参与视觉
    if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0 ||
      el.closest('.ant-tabs-nav-operations')) return { sel, missing: true };
    const raw = toRgba(cs.color);
    if (!raw) return { sel, missing: true };
    const bg = effectiveBg(el);
    const fg = raw.a < 1 ? over(raw, bg) : raw;
    const size = parseFloat(cs.fontSize);
    // 纯图标控件按 WCAG 1.4.11 走 3:1（图形对象），文本按 4.5:1
    const iconOnly = !(el.innerText || '').trim();
    const large = !iconOnly && (size >= 18 || (size >= 14 && Number(cs.fontWeight) >= 600));
    return {
      sel,
      ratio: ratio(fg, bg),
      large,
      graphic: iconOnly,
      color: cs.color,
      bg: `rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)})`,
    };
  });
}, sels);

const openSettings = async () => {
  await page.locator('.corner.br .ctl').click({ force: true });
  await page.waitForTimeout(700);
  return page.evaluate(() => (document.querySelector('.ant-drawer-open') ? '.ant-drawer-open'
    : document.querySelector('.settings-modal') ? '.settings-modal' : ''));
};

const results = [];
const check = async (name, selectors) => {
  for (const r of await measure(selectors)) {
    if (r.missing) continue;
    const need = r.graphic || r.large ? 3 : 4.5;
    results.push({ name, ...r, need, ok: r.ratio >= need });
  }
};

const setWallpaper = async (color) => {
  await page.evaluate((c) => {
    const raw = JSON.parse(localStorage.getItem('gotab2:data') || 'null') || { state: {} };
    raw.state = raw.state || {}; raw.state.settings = raw.state.settings || {};
    raw.state.settings.wallpaper = { ...(raw.state.settings.wallpaper || {}), type: 'color', color: c, brightness: 1 };
    raw.version = raw.version ?? 3;
    localStorage.setItem('gotab2:data', JSON.stringify(raw));
  }, color);
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(1300);
};

await page.goto(BASE, { waitUntil: 'load', timeout: 60000 });
await page.waitForTimeout(1200);


for (const wall of ['#ffffff', '#0d0d0d']) {
  await setWallpaper(wall);
  await check(`${wall} 首页`, ['.clock', '.date', '.tab', '.ctl', '.avatar']);
  await page.locator('.engine').click(); await page.waitForTimeout(300);
  await check(`${wall} 引擎菜单`, ['div[style*="min-width: 132px"] div']);
  await page.mouse.click(20, 400); await page.waitForTimeout(200);
  await page.locator('.card').first().click({ button: 'right', force: true }); await page.waitForTimeout(300);
  await check(`${wall} 右键菜单`, ['div[style*="z-index: 1000"] div div']);
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  const pane = await openSettings();
  await check(`${wall} 设置抽屉`, ['.settings-pane .label', '.settings-pane .hint', '.settings-pane h4', '.settings-nav .item']
    .map((x) => (pane ? `${pane} ${x}` : x)));
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);

  // 用户中心（登录/注册表单）
  await page.locator('.corner.tr .avatar').click({ force: true }); await page.waitForTimeout(800);
  await check(`${wall} 用户中心`, ['.ant-modal .ant-tabs-tab', '.ant-modal label', '.ant-modal input', '.ant-modal button']);
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);

  // 卡片编辑弹窗
  await page.locator('.card').first().click({ button: 'right', force: true }); await page.waitForTimeout(300);
  await page.evaluate(() => {
    const m = [...document.querySelectorAll('div')].find((d) => d.style.zIndex === '1000');
    const it = m && [...m.querySelectorAll('div')].find((d) => d.innerText === '编辑卡片');
    if (it) it.click();
  });
  await page.waitForTimeout(900);
  await check(`${wall} 卡片编辑`, ['.ant-modal .ant-form-item-label label', '.ant-modal input', '.ant-modal .ant-select-selection-item']);
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);

  // 批量编辑
  await page.locator('.corner.bl .ctl').click({ force: true }); await page.waitForTimeout(600);
  const batchBtn = page.locator('button').filter({ hasText: /批量编辑/ }).first();
  if (await batchBtn.count()) { await batchBtn.click({ force: true }); await page.waitForTimeout(800); }
  await check(`${wall} 批量编辑`, ['.ant-modal .ant-form-item-label label', '.ant-modal input']);
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
}


/* ---------- 登录后：控制台全部页面 ---------- */
const login = async () => {
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForTimeout(1000);
  await page.locator('.corner.tr .avatar').click({ force: true });
  await page.waitForTimeout(1200);
  // 用户面板是 portal 弹层，登录输入必须限定在可见弹窗内
  const panel = page.locator('.ant-modal:visible').last();
  await panel.locator('input[type=text]').last().fill(process.env.CONSOLE_USER || 'admin');
  await panel.locator('input[type=password]').first().fill(process.env.CONSOLE_PASS || 'admin123');
  await panel.getByText('登 录', { exact: true }).last().click({ force: true });
  await page.waitForTimeout(1600);
  const ok = await page.evaluate(() => !!JSON.parse(localStorage.getItem('gotab2:data') || 'null')?.state?.token);
  if (!ok) { console.log('登录失败，跳过控制台巡检'); return false; }
  return true;
};

if (await login()) {
  await page.goto(`${BASE}/console`, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(1800);
  const labels = await page.evaluate(() => [...document.querySelectorAll('.ant-menu-item')].map((e) => e.textContent.trim()));
  for (const label of labels) {
    await page.evaluate((l) => {
      const el = [...document.querySelectorAll('.ant-menu-item')].find((e) => e.textContent.trim() === l);
      if (el) el.click();
    }, label);
    await page.waitForTimeout(700);
    await check(`控制台·${label}`, [
      '.ant-menu-item-selected', '.ant-table-thead th', '.ant-table-row td', '.ant-tag',
      '.ant-btn', '.ant-form-item-label label', '.ant-segmented-item-label',
    ]);
  }

  /* ---------- 公告浮层 ---------- */
  await page.evaluate(async () => {
    const token = JSON.parse(localStorage.getItem('gotab2:data')).state.token;
    const h = { 'content-type': 'application/json', authorization: `Bearer ${token}` };
    const add = await fetch('/api/console/notice', { method: 'POST', headers: h, body: JSON.stringify({ action: 'add', title: '对比度巡检公告', content: '这是一条用于巡检的公告内容。' }) }).then((r) => r.json());
    const list = await fetch('/api/console/notices', { headers: h }).then((r) => r.json());
    const id = list?.data?.list?.[0]?.id;
    if (id) await fetch('/api/console/notice', { method: 'POST', headers: h, body: JSON.stringify({ action: 'confirm', id }) });
    void add;
  });
  await page.goto(BASE, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  await check('公告浮层', ['.announcement .title', '.announcement .content', '.announcement .close']);

  /* ---------- 文件夹面板 ---------- */
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('gotab2:data'));
    const card = raw.state.groups[0].cards[0];
    raw.state.groups[0].cards.unshift({
      ...card, id: 'folder-probe', type: 'folder', label: '文件夹巡检',
      children: [
        { ...card, id: 'fc1', label: '子卡片一', type: 'link' },
        { ...card, id: 'fc2', label: '子卡片二', type: 'link' },
      ],
    });
    localStorage.setItem('gotab2:data', JSON.stringify(raw));
  });
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(1400);
  await page.locator('.card').first().click({ force: true });
  await page.waitForTimeout(700);
  await check('文件夹面板', ['.folder-panel .fp-title', '.folder-panel .fp-item', '.folder-panel .fp-close']);

  /* ---------- 提示与自动保存 ---------- */
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  await page.locator('.corner.br .ctl').click({ force: true });
  await page.waitForTimeout(600);
  try {
    await page.waitForSelector('.ant-drawer-open', { timeout: 6000 });
    await page.locator('.ant-drawer-open .settings-pane .ant-switch').first().click({ force: true, timeout: 5000 });
  } catch { /* 面板未开则跳过 */ }
  await page.waitForTimeout(400);
  await check('自动保存提示', ['.save-indicator']);
  await page.keyboard.press('Escape').catch(() => {});
}

await b.close();

for (const r of results.filter((x) => !x.ok)) {
  console.log(`✗ ${r.name} | ${r.sel} | ${r.ratio.toFixed(2)}:1 < ${r.need} | 字=${r.color} 底=${r.bg}`);
}
console.log(`\n共 ${results.length} 项，失败 ${results.filter((x) => !x.ok).length} 项`);
process.exit(results.some((x) => !x.ok) ? 1 : 0);
