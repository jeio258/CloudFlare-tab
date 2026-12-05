import { useCallback } from 'react';
import { WidgetShell, Loading, ErrorText, buttonStyle, rowStyle, subtleStyle } from './ui';
import { useRemote } from './useRemote';

const CURRENCIES: Array<{ code: string; name: string }> = [
  { code: 'USD', name: '美元' },
  { code: 'EUR', name: '欧元' },
  { code: 'GBP', name: '英镑' },
  { code: 'JPY', name: '日元' },
  { code: 'HKD', name: '港币' },
];

const FALLBACK_RATES: Record<string, number> = {
  USD: 0.1379,
  EUR: 0.1275,
  GBP: 0.1088,
  JPY: 20.68,
  HKD: 1.0757,
};

interface FxResponse {
  date?: string;
  rates?: Record<string, number>;
}

interface FxData {
  rates: Record<string, number>;
  date: string;
  savedAt: number;
}

const stampOf = (ms: number) => {
  const at = new Date(ms);
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${pad(at.getMonth() + 1)}-${pad(at.getDate())} ${pad(at.getHours())}:${pad(at.getMinutes())}`;
};

export function Fx() {
  const load = useCallback(async (): Promise<FxData> => {
    const res = await fetch('https://api.frankfurter.app/latest?from=CNY&to=USD,EUR,GBP,JPY,HKD');
    if (!res.ok) throw new Error('汇率请求失败');
    const json = (await res.json()) as FxResponse;
    const rates: Record<string, number> = {};
    for (const { code } of CURRENCIES) {
      const v = json.rates?.[code];
      if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('汇率数据异常');
      rates[code] = v;
    }
    return { rates, date: json.date ?? '', savedAt: Date.now() };
  }, []);

  const { data, loading, source, reload } = useRemote<FxData>('fx', load, {
    rates: FALLBACK_RATES, date: '', savedAt: 0,
  });

  return (
    <WidgetShell
      title="汇率"
      extra={
        <div style={rowStyle}>
          {source === 'cache' && data?.savedAt ? <span style={subtleStyle}>缓存 {stampOf(data.savedAt)}</span> : null}
          {source === 'fallback' && <span style={subtleStyle}>离线近似</span>}
          <button type="button" style={buttonStyle} onClick={reload} disabled={loading}>
            刷新
          </button>
        </div>
      }
    >
      <div style={subtleStyle}>
        1 CNY {data?.date ? `· ${data.date}` : ''}
        {source === 'cache' && data?.savedAt ? ` · 缓存 ${stampOf(data.savedAt)}` : ''}
        {source === 'fallback' ? ' · 离线近似' : ''}
      </div>
      {loading ? (
        <Loading />
      ) : Object.keys(data?.rates ?? {}).length === 0 ? (
        <ErrorText>汇率暂不可用</ErrorText>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {CURRENCIES.map(({ code, name }) => {
            const value = data?.rates[code];
            return (
              <div key={code} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={subtleStyle}>
                  {name} {code}
                </span>
                <span style={{ fontVariantNumeric: 'tabular-nums', fontSize: 13 }}>
                  {typeof value === 'number'
                    ? value.toFixed(value >= 10 ? 2 : 4)
                    : '--'}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </WidgetShell>
  );
}
