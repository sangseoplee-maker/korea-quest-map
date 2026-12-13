import type { Weather } from "@/components/map/environment";

/** scripts/build-weather.mjs가 매일 만든 서울 예보 (기상청 단기예보 + 에어코리아 대기질 예보) */
export interface WeatherData {
  updated: string;
  hours: { t: string; sky: number; pty: number; tmp?: number }[]; // t = "YYYY-MM-DDTHH:00" (KST)
  dust: Record<string, number>; // 날짜별 미세먼지 등급 0~3
  cities?: Record<string, { hours: WeatherData["hours"]; dust: WeatherData["dust"] }>; // 서울 밖 도시 (부산)
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";

export async function loadWeather(): Promise<WeatherData | null> {
  try {
    const res = await fetch(`${BASE}/weather.json?v=${VER}`);
    if (!res.ok) return null;
    return (await res.json()) as WeatherData;
  } catch {
    return null;
  }
}

/** 지금(KST) 시각에 해당하는 예보 */
export function currentWeather(d: WeatherData | null, now = new Date(), city?: string): { weather: Weather; dust: number; tmp?: number } | null {
  if (!d) return null;
  const c = city && city !== "seoul" ? d.cities?.[city] : null;
  if (city && city !== "seoul") {
    if (!c?.hours.length) return null;
    d = { ...d, ...c };
  }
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
