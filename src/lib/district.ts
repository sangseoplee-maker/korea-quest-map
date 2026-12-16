/**
 * 구역 디오라마: 랜드마크 하나가 아니라 동네 전체(지형·건물·길·나무)를 담은 큰 디오라마.
 * 자료: public/districts/<id>.json (scripts/build-district.mjs 로 만듦), 장면: components/district/
 */
export interface DistrictInfo {
  id: string;
  /** [남, 서, 북, 동] — 이 안에 있는 장소 카드에 '동네 디오라마' 버튼이 뜸 */
  bbox: [number, number, number, number];
  name: Record<"ko" | "en" | "zh" | "ja", string>;
}

export const DISTRICTS: DistrictInfo[] = [
  {
    id: "gyeongbok",
    bbox: [37.57, 126.97, 37.5875, 126.985],
    name: { ko: "경복궁·광화문", en: "Gyeongbokgung & Gwanghwamun", zh: "景福宫·光化门", ja: "景福宮・光化門" },
  },
];

/** 장소 카드 버튼 글자 (지도 묶음에 DistrictView 를 끌어오지 않으려고 여기 둠) */
export const DISTRICT_OPEN = { ko: "동네 디오라마", en: "Neighborhood diorama", zh: "街区微缩模型", ja: "街のジオラマ" } as const;

export function districtAt(lat: number, lon: number): DistrictInfo | undefined {
  return DISTRICTS.find(({ bbox: [s, w, n, e] }) => lat >= s && lat <= n && lon >= w && lon <= e);
}
