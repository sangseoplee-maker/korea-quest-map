/** 장소 사진: 한국관광공사 사진 주소 (src/data/spotPhotos.json — scripts/spot-photos.mjs가 짝지음). 사진 파일은 저장하지 않음 */
import paths from "@/data/spotPhotos.json";
import { PLACES } from "./places";

const P = paths as Record<string, string>;
export const photoOf = (id?: string): string | undefined => (id && P[id] ? `https://tong.visitkorea.or.kr/cms/${P[id]}` : undefined);

/** 장소를 적지 않은 글에 쓸 그 지역 대표 사진 */
export function areaPhoto(area: string): string | undefined {
  const p = PLACES.filter((x) => x.area === area && P[x.id]).sort((a, b) => (a.tier ?? 9) - (b.tier ?? 9))[0];
  return photoOf(p?.id);
}
