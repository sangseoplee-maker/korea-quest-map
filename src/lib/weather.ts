import { dataFetch } from "@/lib/offline";
import type { Weather } from "@/components/map/environment";

/** 한 도시의 예보 */
export interface CityWeather {
  hours: { t: string; sky: number; pty: number; tmp?: number }[]; // t = "YYYY-MM-DDTHH:00" (KST)
  dust: Record<string, number>; // 날짜별 미세먼지 등급 0~3
}

/** scripts/build-weather.mjs가 매일 만든 예보 (기상청 단기예보 + 에어코리아 대기질 예보). 서울은 맨 위, 다른 도시는 cities */
export interface WeatherData extends CityWeather {
  updated: string;
  cities?: Record<string, CityWeather>;
}

const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";

export async function loadWeather(): Promise<WeatherData | null> {
  try {
    const res = await dataFetch(`/weather.json?v=${VER}`);
    if (!res.ok) return null;
    return (await res.json()) as WeatherData;
  } catch {
    return null;
  }
}

/** 지금(KST) 시각에 해당하는 예보 */
export function currentWeather(src: WeatherData | null, now = new Date(), city = "seoul"): { weather: Weather; dust: number; tmp?: number } | null {
  // 서울 밖 도시는 그 도시 예보만 씀 (아직 없으면 기본값)
  const d: CityWeather | null | undefined = !src ? null : city === "seoul" ? src : src.cities?.[city];
  if (!d) return null;
  const kst = new Date(now.getTime() + 9 * 3600e3).toISOString();
  const hourKey = kst.slice(0, 13) + ":00";
  const day = kst.slice(0, 10);
  let h = d.hours.filter((x) => x.t <= hourKey).pop();
  if (!h) h = d.hours[0];
  const stale = !h || h.t.slice(0, 10) < day; // 예보가 오늘을 못 덮으면 날씨는 기본값
  const weather: Weather = stale
    ? "clear"
    : h.pty === 3 || h.pty === 7
      ? "snow"
      : h.pty > 0
        ? "rain"
        : h.sky >= 3
          ? "cloudy"
          : "clear";
  const dust = d.dust[day] ?? 1;
  return { weather, dust, tmp: stale ? undefined : h.tmp };
}
