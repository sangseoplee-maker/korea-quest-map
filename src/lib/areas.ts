import areasJson from "@/data/areas.json";
import citiesJson from "@/data/cities.json";
import type { L10n } from "./i18n";

export type CityId = "seoul" | "busan";
export interface CityMeta {
  name: L10n;
  ldong: number; // 법정동 시도 코드 (서울 11, 부산 26)
  areaCode: number; // TourAPI 옛 지역 코드 (서울 1, 부산 6)
  sido: string;
  kma: [number, number]; // 기상청 격자
  air: string; // 에어코리아 예보 권역 이름
  center: [number, number];
  box: [number, number, number, number]; // 도시 전체 검색 범위 [남, 서, 북, 동]
}
export const CITIES = citiesJson as unknown as Record<CityId, CityMeta>;
export const CITY_IDS = Object.keys(CITIES) as CityId[];

export interface Hill {
  lat: number;
  lon: number;
  r: number; // 반경 (m)
  h: number; // 높이 (m)
}

export interface AreaMeta {
  id: string;
  bbox: [number, number, number, number]; // [남, 서, 북, 동]
  hills: Hill[];
  name: L10n;
  sigungu?: number[]; // TourAPI 시군구 코드 (외국어 관광지 수집용, city의 areaCode 아래)
  ldong?: number[]; // 법정동 시군구 코드 (국문 관광지 수집용, city의 ldong 아래)
  city?: CityId; // 없으면 서울
}

export const AREAS = areasJson as unknown as AreaMeta[];
export const DEFAULT_AREA = "gyeongbok";

/** 지역이 속한 도시 (없으면 서울) */
export const cityOf = (a: Pick<AreaMeta, "city"> | null | undefined): CityId => a?.city ?? "seoul";
export const areasOf = (city: CityId) => AREAS.filter((a) => cityOf(a) === city);

export function getArea(id: string | null | undefined): AreaMeta {
  return AREAS.find((a) => a.id === id) ?? AREAS.find((a) => a.id === DEFAULT_AREA)!;
}

/** 지역 중심(원점) 위도·경도 */
export function areaOrigin(a: AreaMeta): [number, number] {
  return [(a.bbox[0] + a.bbox[2]) / 2, (a.bbox[1] + a.bbox[3]) / 2];
}

const M_PER_DEG_LAT = 110540;
const M_PER_DEG_LON_EQ = 111320;

/** 위도·경도 → 지역 원점 기준 미터 좌표. x=동쪽, z=남쪽 (three.js 좌표계) */
export function toLocal(lat: number, lon: number, origin: [number, number]): [number, number] {
  const x = (lon - origin[1]) * M_PER_DEG_LON_EQ * Math.cos((origin[0] * Math.PI) / 180);
  const z = -(lat - origin[0]) * M_PER_DEG_LAT;
  return [x, z];
}

/** toLocal의 반대: 미터 좌표 → 위도·경도 */
export function fromLocal(x: number, z: number, origin: [number, number]): [number, number] {
  return [origin[0] - z / M_PER_DEG_LAT, origin[1] + x / (M_PER_DEG_LON_EQ * Math.cos((origin[0] * Math.PI) / 180))];
}

/** 지역의 절반 너비(동서)와 절반 깊이(남북), 미터 */
export function areaExtent(a: AreaMeta): { hw: number; hd: number } {
  const o = areaOrigin(a);
  const [x0] = toLocal(o[0], a.bbox[1], o);
  const [, z0] = toLocal(a.bbox[2], o[1], o);
  return { hw: Math.abs(x0), hd: Math.abs(z0) };
}
