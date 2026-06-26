export interface WeatherLocation {
  name: string;
  country: string;
  lat: number;
  lon: number;
}

export interface CurrentWeather {
  temperature: number;
  apparent_temperature: number;
  humidity: number;
  weather_code: number;
  emoji: string;
  description: string;
  wind_speed: number;
  wind_direction: number;
  wind_direction_label: string;
  precipitation: number;
  uv_index: number;
  uv_label: string;
  uv_color: string;
  is_day: boolean;
}

export interface HourlyWeather {
  times: string[];
  temperatures: number[];
  precipitation_probability: number[];
}

export interface DailyWeather {
  sunrise: string;
  sunset: string;
  uv_index_max: number;
}

export interface WeatherData {
  location: WeatherLocation;
  current: CurrentWeather;
  hourly: HourlyWeather;
  daily: DailyWeather;
  utc_offset_seconds: number;
  timezone: string;
}

export interface City {
  id: number;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  weather_cache: WeatherData | null;
  updated_at: string;
}

export interface SearchResult {
  name: string;
  country: string;
  lat: number;
  lon: number;
}

export type WeatherScene = 'clear-day' | 'clear-night' | 'rain' | 'snow' | 'storm' | 'cloudy' | 'fog';

export function getWeatherScene(code: number, isDay: boolean): WeatherScene {
  if (code === 0 || code === 1) return isDay ? 'clear-day' : 'clear-night';
  if (code === 2 || code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 95) return 'storm';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 51 && code <= 55) return 'rain';
  return 'cloudy';
}
