import { useFetch } from '../../../lib/hooks';
import { useSite } from '../../../store/site';
import { weatherIcon, weatherUrl, type WeatherPayload } from '../../../lib/weather';

export function WeatherCard() {
  const { settings } = useSite();
  const { data, err } = useFetch<WeatherPayload>(weatherUrl(settings.weatherCity));
  const w = data?.data?.weather;
  if (err) return <div className="fg-faint text-center text-[10px]">天气失败</div>;
  if (!w) return <div className="fg-faint text-center text-[10px]">加载中…</div>;
  return (
    <div className="flex h-full w-full items-center justify-center gap-2 px-2">
      <img src={weatherIcon(w.weather_icon_id)} alt="" className="h-8 w-8 object-contain" />
      <div className="min-w-0 leading-tight">
        <div className="fg-muted truncate text-[10px]">{w.city}</div>
        <div className="fg text-xs font-semibold">
          {w.current_temperature} {w.current_condition}
        </div>
      </div>
    </div>
  );
}
