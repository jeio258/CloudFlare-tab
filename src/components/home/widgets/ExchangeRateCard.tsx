import { useFetch } from '../../../lib/hooks';

// 紧凑前 3 币种
export function ExchangeRateCard() {
  const { data, err } = useFetch<{ rates: Record<string, number> }>('/api/exchange-rate');
  const rates = data?.rates || {};
  const top = ['USD', 'EUR', 'JPY'].filter((c) => rates[c] > 0);
  if (err) return <div className="fg-faint text-center text-[10px]">汇率失败</div>;
  if (top.length === 0) return <div className="fg-faint text-center text-[10px]">加载中…</div>;
  return (
    <div className="flex h-full w-full items-center justify-around px-1">
      {top.map((c) => (
        <div key={c} className="flex items-center gap-1">
          <img src={`/images/${c}.png`} alt="" className="h-4 w-4 rounded-full" />
          <div className="leading-tight">
            <div className="fg-muted text-[8px]">{c}</div>
            <div className="fg text-[10px] font-semibold">{rates[c]}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
