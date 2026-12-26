// 탭 화면 공용: 지도로 보내는 자리(Focus), 장소 찾기
import { AREAS, getArea } from "@/lib/areas";
import { PLACES, type Place } from "@/lib/places";
import type { ProtoPost } from "@/lib/protoData";

export type Tab = "map" | "community" | "info" | "me";
export interface Focus {
  id: string;
  area: string;
  lat: number;
  lon: number;
  name?: string;
  kind?: "area" | "place";
  /** 지도로 간 다음 그 앞에서 걸어보기 */
  walk?: boolean;
}

export const areaName = (id: string) => getArea(id).name.ko;
export const AREA_OPTS = AREAS.map((x) => ({ id: x.id, name: x.name.ko }));

export function areaCenter(id: string): Focus {
  const b = getArea(id).bbox;
  return { id: `area-${id}`, area: id, lat: (b[0] + b[2]) / 2, lon: (b[1] + b[3]) / 2, name: areaName(id), kind: "area" };
}
const norm = (s: string) => s.replace(/[\s·()]/g, "");
export function findPlace(name?: string, area?: string, id?: string): Place | undefined {
  if (id) {
    const p = PLACES.find((x) => x.id === id);
    if (p) return p;
  }
  if (!name) return undefined;
  const n = norm(name);
  const list = area ? PLACES.filter((x) => x.area === area) : PLACES;
  return list.find((x) => norm(x.name.ko) === n) ?? list.find((x) => norm(x.name.ko).includes(n) || n.includes(norm(x.name.ko)));
}
export function placeFocus(p: Place): Focus {
  return { id: p.id, area: p.area, lat: p.lat, lon: p.lon, name: p.name.ko };
}
export function postFocus(p: ProtoPost): Focus {
  const pl = findPlace(p.placeName, p.area, p.placeId);
  return pl ? placeFocus(pl) : areaCenter(p.area);
}
