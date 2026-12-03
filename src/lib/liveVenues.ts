/**
 * 공연장·라이브클럽·클럽 (scripts/build-venues.mjs 가 만든 public/venues-live.json)
 * 출처: 인디고 인디 공연장 목록, OpenStreetMap, 블로그·커뮤니티·나무위키에서 모은 목록
 */
import type { Locale } from "./i18n";
import { LIVE_KIND_ICON } from "@/data/liveVenues.mjs";

export type LiveKind = "live" | "club" | "jazz" | "theater" | "lp";
type L10n = Partial<Record<Locale, string>>;
export interface LiveVenue {
  id: string;
  area: string;
  k: LiveKind;
  n: L10n;
  d?: L10n;
  g?: string; // 장르
  lat: number;
  lon: number;
  addr?: string;
  ig?: string; // 인디고 공연장 번호 → 공연 일정
  web?: string;
  how?: string;
}

export const LIVE_ICON = LIVE_KIND_ICON as Record<LiveKind, string>;
export const indiegoUrl = (id: string) => `https://www.indiego.co.kr/venues/${id}`;

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<LiveVenue[]> | null = null;
export function loadLiveVenues(): Promise<LiveVenue[]> {
  return (once ??= fetch(`${BASE}/venues-live.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : { venues: [] }))
    .then((j: { venues?: LiveVenue[] }) => (j.venues ?? []).filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lon)))
    .catch(() => []));
}
