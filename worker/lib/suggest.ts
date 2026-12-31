/**
 * 搜索联想词服务端：按当前搜索引擎选择上游适配器，统一归一化为 string[]。
 * 上游均为公开 GET 接口（无浏览器 CORS 头），只允许本 Worker 作为同源代理访问，
 * 不接受调用方传入任意 URL（防 SSRF）；失败时优雅降级为空数组，由前端回退本地卡片联想。
 */

type SuggestProvider = 'baidu' | 'google' | 'bing' | 'sogou' | 'duckduckgo';

interface EngineHint {
  /** 前端搜索引擎 key */
  engine: string;
  /** 前端搜索引擎显示名 */
  name: string;
  /** 前端搜索引擎 URL 模板（仅用于识别 provider，不会被直接请求） */
  url: string;
}

const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const FETCH_TIMEOUT_MS = 3000;
/** 非百度引擎与百度回退并行：主引擎 0.9s 内无结果就使用已返回的百度回退，避免国内网络等 Google 超时 */
const FALLBACK_GRACE_MS = 900;
const CACHE_TTL_MS = 45_000;
const CACHE_LIMIT = 400;
const RATE_LIMIT = 120;
const RATE_WINDOW_MS = 60_000;
const RATE_TABLE_LIMIT = 4000;
const MAX_SUGGESTIONS = 8;

/** 识别上游 provider：只按已知搜索引擎名/域名匹配，未知自定义引擎回退百度 */
function providerOf(hint: EngineHint): SuggestProvider {
  const text = `${hint.engine} ${hint.name} ${hint.url}`.toLowerCase();
  if (text.includes('google') || text.includes('谷歌')) return 'google';
  if (text.includes('bing') || text.includes('必应')) return 'bing';
  if (text.includes('sogou') || text.includes('搜狗')) return 'sogou';
  if (text.includes('duckduckgo') || text.includes('ddg') || text.includes('duck')) return 'duckduckgo';
  if (text.includes('baidu') || text.includes('百度')) return 'baidu';
  return 'baidu';
}

/** 防止把上游返回的异常长/重复/空词塞进前端 */
function normalize(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const text = (typeof item === 'string' ? item : '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length >= MAX_SUGGESTIONS) break;
  }
  return out;
}

async function fetchText(url: string, headers: Record<string, string>): Promise<string | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: { 'user-agent': BROWSER_UA, accept: '*/*', ...headers },
    });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    if (!buf.byteLength) return null;
    try {
      return new TextDecoder('utf-8', { fatal: false }).decode(buf);
    } catch {
      return null;
    }
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function parseJson(text: string | null): unknown {
  if (!text) return null;
  try { return JSON.parse(text); } catch { return null; }
}

/** 从数组响应里取第二项（Google/Bing 格式：["query", ["s1", ...], ...]） */
function arraySlot(raw: unknown, index: number): unknown[] {
  if (!Array.isArray(raw)) return [];
  const slot = raw[index];
  return Array.isArray(slot) ? slot : [];
}

async function queryBaidu(q: string): Promise<string[]> {
  const text = await fetchText(
    `https://www.baidu.com/sugrec?prod=pc&from=pc_web&wd=${encodeURIComponent(q)}`,
    { referer: 'https://www.baidu.com/' },
  );
  const json = parseJson(text) as { g?: Array<{ q?: unknown }> } | null;
  return normalize((json?.g ?? []).map((item) => item?.q));
}

async function queryGoogle(q: string): Promise<string[]> {
  const text = await fetchText(
    `https://suggestqueries.google.com/complete/search?client=firefox&hl=zh-CN&q=${encodeURIComponent(q)}`,
    { accept: 'application/json' },
  );
  return normalize(arraySlot(parseJson(text), 1));
}

async function queryBing(q: string): Promise<string[]> {
  const text = await fetchText(
    `https://api.bing.com/osjson.aspx?query=${encodeURIComponent(q)}&market=zh-CN`,
    { accept: 'application/json' },
  );
  return normalize(arraySlot(parseJson(text), 1));
}

async function querySogou(q: string): Promise<string[]> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(
      `https://sor.html5.qq.com/api/getsug?key=${encodeURIComponent(q)}&type=web`,
      { signal: ctrl.signal, redirect: 'follow', headers: { 'user-agent': BROWSER_UA, referer: 'https://www.sogou.com/', accept: '*/*' } },
    );
    if (!res.ok) return [];
    const buf = await res.arrayBuffer();
    if (!buf.byteLength) return [];
    let text: string;
    try {
      // 腾讯/搜狗接口返回 GBK 文本，Workers 支持 gbk 解码
      text = new TextDecoder('gbk', { fatal: false }).decode(buf);
    } catch {
      text = new TextDecoder('utf-8', { fatal: false }).decode(buf);
    }
    // 返回 window.sogou.sug(["query", ["s1", ...], ...])
    const match = /window\.sogou\.sug\(\s*(\[[\s\S]*\])\s*\)/.exec(text);
    const json = match ? parseJson(match[1]) : null;
    return normalize(arraySlot(json, 1));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function queryDuckDuckGo(q: string): Promise<string[]> {
  const text = await fetchText(
    `https://duckduckgo.com/ac/?q=${encodeURIComponent(q)}&type=list`,
    { accept: 'application/json' },
  );
  const json = parseJson(text);
  if (Array.isArray(json)) {
    return normalize(json.map((item) => (typeof item === 'string' ? item : (item as { phrase?: unknown })?.phrase)));
  }
  return normalize(json);
}

const PROVIDERS: Record<SuggestProvider, (q: string) => Promise<string[]>> = {
  baidu: queryBaidu,
  google: queryGoogle,
  bing: queryBing,
  sogou: querySogou,
  duckduckgo: queryDuckDuckGo,
};

interface CacheEntry { at: number; items: string[] }
const cache = new Map<string, CacheEntry>();
const rateHits = new Map<string, number[]>();

function cached(key: string): string[] | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return hit.items;
}

function remember(key: string, items: string[]): void {
  // 简单容量控制：超出上限时删除最早插入的键
  if (cache.size >= CACHE_LIMIT) {
    const first = cache.keys().next().value;
    if (typeof first === 'string') cache.delete(first);
  }
  cache.set(key, { at: Date.now(), items });
}

/** 同 isolate 内的固定窗口限流：超限直接降级为空联想（不报错打断输入） */
function allowRequest(ip: string): boolean {
  if (!ip) return true;
  const now = Date.now();
  const recent = (rateHits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    rateHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  rateHits.set(ip, recent);
  if (rateHits.size > RATE_TABLE_LIMIT) {
    const first = rateHits.keys().next().value;
    if (typeof first === 'string') rateHits.delete(first);
  }
  return true;
}

/**
 * 获取联想词：先查当前引擎对应 provider，非百度引擎失败/为空时回退百度；
 * 所有上游都不通时返回空数组，由前端静默降级为本地卡片联想。
 */
export async function searchSuggestions(q: string, hint: EngineHint, ip: string): Promise<string[]> {
  const query = q.trim();
  if (!query) return [];
  if (!allowRequest(ip)) return [];

  const primary = providerOf(hint);
  const key = `${primary}:${query.toLowerCase()}`;
  const hit = cached(key);
  if (hit) return hit;

  let items: string[] = [];
  if (primary === 'baidu') {
    try {
      items = await queryBaidu(query);
    } catch {
      items = [];
    }
    if (items.length) remember(key, items);
    return items;
  }

  const fallbackKey = `baidu:${query.toLowerCase()}`;
  const cachedFallback = cached(fallbackKey);
  const fallbackPromise = cachedFallback
    ? Promise.resolve(cachedFallback)
    : queryBaidu(query)
      .then((list) => { if (list.length) remember(fallbackKey, list); return list; })
      .catch(() => [] as string[]);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const grace = new Promise<string[]>((resolve) => {
    timer = setTimeout(() => resolve([]), FALLBACK_GRACE_MS);
  });
  let primaryItems: string[] = [];
  try {
    primaryItems = await Promise.race([
      PROVIDERS[primary](query).catch(() => [] as string[]),
      grace,
    ]);
  } catch {
    primaryItems = [];
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
  items = primaryItems.length ? primaryItems : await fallbackPromise;
  if (items.length) remember(key, items);
  return items;
}
