import { useCallback } from 'react';
import { WidgetShell, Loading, ErrorText, buttonStyle, rowStyle, subtleStyle } from './ui';
import { useRemote } from './useRemote';

const WEATHER_TEXT: Record<number, string> = {
  0: '晴',
  1: '大部晴朗',
  2: '多云',
  3: '阴',
  45: '雾',
  48: '雾凇',
  51: '小毛毛雨',
  53: '毛毛雨',
  55: '大毛毛雨',
  56: '冻毛毛雨',
  57: '强冻毛毛雨',
  61: '小雨',
  63: '中雨',
  65: '大雨',
  66: '冻雨',
  67: '强冻雨',
  71: '小雪',
  73: '中雪',
  75: '大雪',
  77: '雪粒',
  80: '小阵雨',
  81: '阵雨',
  82: '强阵雨',
  85: '小阵雪',
  86: '大阵雪',
  95: '雷阵雨',
  96: '雷阵雨伴冰雹',
  99: '强雷阵雨伴冰雹',
};

interface WeatherData {
  city: string;
  temp: number;
  code: number;
  max: number | null;
  min: number | null;
}

interface GeoResponse {
  results?: Array<{ name?: string; latitude?: number; longitude?: number }>;
}

interface ForecastResponse {
  current?: { temperature_2m?: number; weather_code?: number };
  daily?: { temperature_2m_max?: number[]; temperature_2m_min?: number[] };
}

export function Weather() {
  const load = useCallback(async (): Promise<WeatherData> => {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent('北京')}&count=1&language=zh`,
    );
    if (!geoRes.ok) throw new Error('定位服务不可用');
    const geo = (await geoRes.json()) as GeoResponse;
    const place = geo.results?.[0];
    if (!place || typeof place.latitude !== 'number' || typeof place.longitude !== 'number') {
      throw new Error('未找到城市');
    }

    const forecastRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
        '&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto',
    );
    if (!forecastRes.ok) throw new Error('天气服务不可用');
    const forecast = (await forecastRes.json()) as ForecastResponse;
    const temp = forecast.current?.temperature_2m;
    const code = forecast.current?.weather_code;
    if (typeof temp !== 'number' || typeof code !== 'number') throw new Error('天气数据异常');
    return {
      city: place.name ?? '北京',
      temp,
      code,
      max: forecast.daily?.temperature_2m_max?.[0] ?? null,
      min: forecast.daily?.temperature_2m_min?.[0] ?? null,
    };
  }, []);

  const { data, loading, reload } = useRemote<WeatherData>('weather', load);

  return (
    <WidgetShell
      title="天气"
      extra={
        <button type="button" style={buttonStyle} onClick={reload} disabled={loading}>
          刷新
        </button>
      }
    >
      {loading ? (
        <Loading />
      ) : data ? (
        <>
          <div style={{ ...rowStyle, alignItems: 'baseline' }}>
            <span style={{ fontSize: 14, fontWeight: 600, lineHeight: '20px' }}>
              {Math.round(data.temp)}°C
            </span>
            <span style={subtleStyle}>{WEATHER_TEXT[data.code] ?? '未知天气'}</span>
          </div>
          <div style={subtleStyle}>
            {data.city} · 最高 {data.max === null ? '--' : `${Math.round(data.max)}°`} · 最低{' '}
            {data.min === null ? '--' : `${Math.round(data.min)}°`}
          </div>
        </>
      ) : (
        <div style={rowStyle}>
          <ErrorText>天气暂不可用</ErrorText>
          <button type="button" style={buttonStyle} onClick={reload}>
            重试
          </button>
        </div>
      )}
    </WidgetShell>
  );
}
