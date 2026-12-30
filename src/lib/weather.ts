import { dataFetch } from "@/lib/offline";
import { kmaGrid } from "@/lib/kmaGrid.mjs";
import type { Weather } from "@/components/map/environment";

/** scripts/build-weather.mjs가 3시간마다 만든 예보 (기상청 단기예보·초단기예보 + 에어코리아 대기질 예보) */
export interface WeatherData {
  updated: string;
  hours: { t: string; sky: number; pty: number; tmp?: number }[]; // t = "YYYY-MM-DDTHH:00" (KST)
  dust: Record<string, number>; // 날짜별 미세먼지 등급 0~3
  cities?: Record<string, { hours: WeatherData["hours"]; dust: WeatherData["dust"] }>; // 서울 밖 도시 (부산)
  /** 지역마다(5km 칸 "nx,ny") 앞으로 6시간 초단기예보 [시각 "YYYY-MM-DDTHH", 하늘, 강수, 기온] */
  near?: Record<string, [string, number, number, number][]>;
}

const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";

export async function loadWeather(fresh = false): Promise<WeatherData | null> {
  try {
    const res = await dataFetch(`/weather.json?v=${VER}${fresh ? `&h=${Math.floor(Date.now() / 1800e3)}` : ""}`);
    if (!res.ok) return null;
    return (await res.json()) as WeatherData;
  } catch {
    return null;
  }
}

/** 지금(KST) 시각에 해당하는 예보 */
export function currentWeather(d: WeatherData | null, now = new Date(), city?: string, bbox?: readonly number[]): { weather: Weather; dust: number; tmp?: number } | null {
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
  const near = bbox && d.near?.[kmaGrid((bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2).join(",")]?.find((x) => x[0] === kst.slice(0, 13));
  if (near) h = { t: hourKey, sky: near[1], pty: near[2], tmp: near[3] };
  const stale = !h || h.t.slice(0, 10) < day; // 예보가 오늘을 못 덮으면 날씨는 기본값
  // 비/눈이 섞여 내리면 기온으로 가름
  const weather: Weather = stale
    ? "clear"
    : h.pty === 3 || h.pty === 7 || ((h.pty === 2 || h.pty === 6) && (h.tmp ?? 5) <= 1)
      ? "snow"
      : h.pty > 0
        ? "rain"
        : h.sky >= 3
          ? "cloudy"
          : "clear";
  const dust = d.dust[day] ?? 1;
  return { weather, dust, tmp: stale ? undefined : h.tmp };
}
