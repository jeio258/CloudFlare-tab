import { useCallback, useState } from 'react';
import { WidgetShell, Loading, ErrorText, buttonStyle, inputStyle, rowStyle, subtleStyle } from './ui';
import { useRemote } from './useRemote';

const DEFAULT_URL = 'https://qt.gtimg.cn/q=sh000001';
const SINA_URL = 'https://hq.sinajs.cn/list=sh000001';

interface Quote {
  name: string;
  price: number;
  change: number;
  changePct: number;
}

/** gtimg 格式：字段用 ~ 分隔 */
function parseQuote(text: string): Quote {
  const match = /="([^"]+)"/.exec(text);
  if (!match) throw new Error('unexpected format');
  const parts = match[1].split('~');
  const name = parts[1]?.trim();
  const price = Number(parts[3]);
  const change = Number(parts[31]);
  const changePct = Number(parts[32]);
  if (!name || !Number.isFinite(price) || !Number.isFinite(changePct)) {
    throw new Error('unexpected fields');
  }
  return {
    name,
    price,
    change: Number.isFinite(change) ? change : 0,
    changePct,
  };
}

/** 新浪格式：名称,今开,昨收,现价,... —— 涨跌额需自己算；无 Referer 时 CORS 会直接抛错 */
function parseSinaQuote(text: string): Quote {
  const match = /="([^"]*)"/.exec(text);
  if (!match) throw new Error('unexpected format');
  const parts = match[1].split(',');
  const name = parts[0]?.trim();
  const prevClose = Number(parts[2]);
  const price = Number(parts[3]);
  if (!name || !Number.isFinite(price) || !Number.isFinite(prevClose) || prevClose === 0) {
    throw new Error('unexpected fields');
  }
  const change = price - prevClose;
  return { name, price, change, changePct: (change / prevClose) * 100 };
}

/** 行情接口（gtimg / 新浪）都是 GBK 编码，统一按 gbk 解码，避免中文乱码 */
async function fetchTextGbk(url: string): Promise<string> {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error('fetch failed');
  return new TextDecoder('gbk').decode(await res.arrayBuffer());
}

async function fetchGtimgQuote(url: string): Promise<Quote> {
  return parseQuote(await fetchTextGbk(url));
}

async function fetchSinaQuote(): Promise<Quote> {
  return parseSinaQuote(await fetchTextGbk(SINA_URL));
}

export function Stock() {
  const [customUrl, setCustomUrl] = useState('');
  const [target, setTarget] = useState(DEFAULT_URL);

  const load = useCallback(async (): Promise<Quote> => {
    try {
      return await fetchGtimgQuote(target);
    } catch (e) {
      // 默认源失败时再试新浪；自定义源保持单源行为
      if (target === DEFAULT_URL) return await fetchSinaQuote();
      throw e;
    }
  }, [target]);

  const { data: quote, loading, error, reload } = useRemote<Quote>(`stock-${target}`, load);

  const submit = () => {
    setTarget(customUrl.trim() || DEFAULT_URL);
    reload();
  };
  const failed = Boolean(error);

  return (
    <WidgetShell
      title="股票"
      extra={
        <button type="button" style={buttonStyle} onClick={reload} disabled={loading}>
          刷新
        </button>
      }
    >
      {loading ? (
        <Loading />
      ) : quote ? (
        <>
          <div style={rowStyle}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>{quote.name}</span>
            <span style={subtleStyle}>{quote.price.toFixed(2)}</span>
          </div>
          <div
            style={{
              fontSize: 12,
              color: quote.changePct >= 0 ? '#d4380d' : '#389e0d',
            }}
          >
            {quote.changePct >= 0 ? '+' : ''}
            {quote.change.toFixed(2)}（{quote.changePct >= 0 ? '+' : ''}
            {quote.changePct.toFixed(2)}%）
          </div>
        </>
      ) : (
        <ErrorText>行情源不可用</ErrorText>
      )}
      {failed && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={rowStyle}>
            <input
              style={inputStyle}
              value={customUrl}
              onChange={(event) => setCustomUrl(event.target.value)}
              placeholder="输入自定义行情地址（同 gtimg 格式）"
            />
            <button type="button" style={buttonStyle} onClick={submit}>
              查询
            </button>
          </div>
          <span style={subtleStyle}>默认行情源无法跨域访问时可换用代理地址</span>
        </div>
      )}
    </WidgetShell>
  );
}
