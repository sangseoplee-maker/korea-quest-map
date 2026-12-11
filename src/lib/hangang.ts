import type { Locale } from "./i18n";

/**
 * 한강공원 11곳: 사람이 많이 모이는 곳 + 공원 안 편의점 (public/hangang.json, scripts/build-hangang.mjs)
 * 붐빔 정도는 저장하지 않고, 앱이 서울시 실시간 도시데이터(공원 code)로 그때그때 가져옴.
 */
export interface HgSpot {
  id: string;
  n: Partial<Record<Locale, string>>;
  d?: Partial<Record<Locale, string>>;
  lat: number;
  lon: number;
  area: string | null;
}
export interface HgStore {
  id: string;
  n: Partial<Record<Locale, string>>;
  brand?: string;
  hours?: string;
  lat: number;
  lon: number;
  area: string | null;
}
export interface HgPark {
  id: string;
  code: string;
  n: Partial<Record<Locale, string>>;
  hot: HgSpot[];
  cvs: HgStore[];
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<HgPark[]> | null = null;
export function loadHangang(): Promise<HgPark[]> {
  return (once ??= fetch(`${BASE}/hangang.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : { parks: [] }))
    .then((j: { parks?: HgPark[] }) => j.parks ?? [])
    .catch(() => []));
}
