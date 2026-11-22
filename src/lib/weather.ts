// 天气数据契约与地址构造：左下角 chip 与挂件卡共用，禁止各自拼 URL / 重定义响应形状
export interface WeatherInfo {
  city: string;
  current_temperature: string;
  current_condition: string;
  weather_icon_id: string;
}

export interface WeatherPayload {
  data: { city: string; weather: WeatherInfo };
}

export const weatherUrl = (city?: string) => `/api/getWeather?city=${encodeURIComponent(city || 'beijing')}`;

export const weatherIcon = (id: string) => `/images/w${id}.png`;
