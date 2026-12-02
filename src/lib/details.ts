import type { Locale } from "./i18n";

/**
 * 장소 상세 설명 (scripts/build-details.mjs가 TourAPI 공통정보에서 매일 조금씩 채움)
 * public/details/<관광공사 장소 id>.json = { o: { ko?, en?, zh?, ja? }, h?: 홈페이지 }
 */
export interface PlaceDetail {
  o: Partial<Record<Locale, string>>;
  h?: string;
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
const cache = new Map<string, Promise<PlaceDetail | null>>();

export function loadDetail(tourId: string): Promise<PlaceDetail | null> {
  if (!/^t[a-z]{0,2}\d+$/.test(tourId)) return Promise.resolve(null);
  let p = cache.get(tourId);
  if (!p) {
    p = fetch(`${BASE}/details/${tourId}.json?v=${VER}`)
      .then((r) => (r.ok ? (r.json() as Promise<PlaceDetail>) : null))
      .then((d) => (d && d.o && Object.values(d.o).some(Boolean) ? d : d?.h ? { o: {}, h: d.h } : null))
      .catch(() => null);
    cache.set(tourId, p);
  }
  return p;
}

export const translateUrl = (text: string, l: Locale) =>
  `https://translate.google.com/?sl=auto&tl=${l === "zh" ? "zh-CN" : l}&text=${encodeURIComponent(text.slice(0, 1500))}&op=translate`;
