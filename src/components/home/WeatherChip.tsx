// 天气挂件（左下角小卡）：地址与响应契约来自 lib/weather，城市来自设置（对齐参考城市切换）
import { useFetch } from '../../lib/hooks';
import { useSite } from '../../store/site';
import { weatherIcon, weatherUrl, type WeatherPayload } from '../../lib/weather';

export default function WeatherChip() {
  const { settings } = useSite();
  const { data, err } = useFetch<WeatherPayload>(weatherUrl(settings.weatherCity));
  const w = err ? null : (data?.data?.weather ?? null);

  if (!w) return null;

  return (
    <div className="glass fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-2xl px-3 py-2 text-sm fg">
      <img src={weatherIcon(w.weather_icon_id)} alt="" className="h-8 w-8" />
      <div className="leading-tight">
        <div className="font-semibold">{w.city}</div>
        <div className="fg-muted text-xs">
          {w.current_temperature} {w.current_condition}
        </div>
      </div>
    </div>
  );
}
