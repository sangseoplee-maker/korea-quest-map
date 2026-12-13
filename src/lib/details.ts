import { dataFetch } from "@/lib/offline";
import type { Locale } from "./i18n";

/**
 * 장소 상세 설명 (scripts/build-details.mjs가 TourAPI 공통정보에서 매일 조금씩 채움)
 * public/details/<관광공사 장소 id>.json = { o: { ko?, en?, zh?, ja? }, h?: 홈페이지 }
 * 비짓부산 장소(vb<번호>)는 scripts/build-busan.mjs가 같은 모양으로 만들고 src: "vb"를 붙임
 */
export interface PlaceDetail {
  o: Partial<Record<Locale, string>>;
  h?: string;
  src?: "vb"; // 설명 출처: 없으면 한국관광공사, vb면 부산광역시(비짓부산)
}

/** 상세 설명 파일이 있을 수 있는 장소 id (관광공사 t…, 비짓부산 vb…) */
export const DETAIL_ID = /^(t[a-z]{0,2}|vb)\d+$/;

const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
const cache = new Map<string, Promise<PlaceDetail | null>>();

export function loadDetail(tourId: string): Promise<PlaceDetail | null> {
  if (!DETAIL_ID.test(tourId)) return Promise.resolve(null);
  let p = cache.get(tourId);
  if (!p) {
    p = dataFetch(`/details/${tourId}.json?v=${VER}`)
      .then((r) => (r.ok ? (r.json() as Promise<PlaceDetail>) : null))
      .then((d) => (d && d.o && Object.values(d.o).some(Boolean) ? d : d?.h ? { o: {}, h: d.h, src: d.src } : null))
      .catch(() => null);
    cache.set(tourId, p);
  }
  return p;
}

export const translateUrl = (text: string, l: Locale) =>
  `https://translate.google.com/?sl=auto&tl=${l === "zh" ? "zh-CN" : l}&text=${encodeURIComponent(text.slice(0, 1500))}&op=translate`;
