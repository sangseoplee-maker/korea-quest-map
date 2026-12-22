/** 도시 묶음 (지역 고르기·작은 위치 지도·날아들기 연출에서 씀). 지역의 도시 = areas.json의 city (없으면 서울) */
import type { AreaMeta } from "./areas";
import type { L10n } from "./i18n";
import { HAN_PTS, SEOUL_H, SEOUL_PTS, SEOUL_W, seoulPx } from "./seoulShape";
import { BUSAN_LAND, BUSAN_FRAME } from "./busanShape";
import { GANGWON_LAND, GANGWON_FRAME } from "./gangwonShape";
import { JEJU_LAND, JEJU_FRAME } from "./jejuShape";

export type CityId = "seoul" | "busan" | "gangwon" | "jeju";

export interface CityShape {
  id: CityId;
  name: L10n;
  W: number;
  H: number;
  px: (lat: number, lon: number) => [number, number];
  land: string[]; // SVG polygon points
  river?: string; // SVG polyline points (서울 한강)
  sea?: boolean; // 바다를 둘레에 그림 (부산)
}

export const cityOf = (a: Pick<AreaMeta, "city"> | null | undefined): CityId => a?.city ?? "seoul";

function frame(lat0: number, lat1: number, lon0: number, lon1: number, W: number) {
  const H = Math.round((W * ((lat1 - lat0) * 110540)) / ((lon1 - lon0) * 111320 * Math.cos((((lat0 + lat1) / 2) * Math.PI) / 180)));
  const px = (lat: number, lon: number): [number, number] => [((lon - lon0) / (lon1 - lon0)) * W, ((lat1 - lat) / (lat1 - lat0)) * H];
  return { W, H, px };
}

function shape(fr: [number, number, number, number], polys: [number, number][][], W: number) {
  const f = frame(fr[0], fr[1], fr[2], fr[3], W);
  const land = polys.map((poly) => poly.map(([la, lo]) => f.px(la, lo).map((v) => v.toFixed(1)).join(",")).join(" "));
  return { ...f, land };
}
const busan = shape(BUSAN_FRAME, BUSAN_LAND, 400);
const gangwon = shape(GANGWON_FRAME, GANGWON_LAND, 300);
const jeju = shape(JEJU_FRAME, JEJU_LAND, 400);

export const CITIES: CityShape[] = [
  { id: "seoul", name: { ko: "서울", en: "Seoul", zh: "首尔", ja: "ソウル" }, W: SEOUL_W, H: SEOUL_H, px: seoulPx, land: [SEOUL_PTS], river: HAN_PTS },
  { id: "busan", name: { ko: "부산", en: "Busan", zh: "釜山", ja: "釜山" }, W: busan.W, H: busan.H, px: busan.px, land: busan.land, sea: true },
  { id: "gangwon", name: { ko: "강원 동해안", en: "Gangwon East Coast", zh: "江原东海岸", ja: "江原東海岸" }, W: gangwon.W, H: gangwon.H, px: gangwon.px, land: gangwon.land, sea: true },
  { id: "jeju", name: { ko: "제주", en: "Jeju", zh: "济州", ja: "済州" }, W: jeju.W, H: jeju.H, px: jeju.px, land: jeju.land, sea: true },
];

export const cityShape = (id: CityId): CityShape => CITIES.find((c) => c.id === id) ?? CITIES[0];
