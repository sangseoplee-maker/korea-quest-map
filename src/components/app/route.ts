// 앱 시안 공용: 담은 곳들로 걷기 동선 만들기 → 지도(QuestMap)에 kqm-route로 넘김
import type { AnyCourse } from "@/lib/courses";
import { PLACES, type Place } from "@/lib/places";
import type { PlanItem } from "@/lib/protoStore";

export function distM(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la = (a.lat * Math.PI) / 180;
  const lb = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la) * Math.cos(lb) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
/** 걸어서 몇 분 (직선거리 × 1.3, 시속 4.5km) */
export const walkMin = (m: number) => Math.max(1, Math.round((m * 1.3) / 75));

/** 가까운 곳부터 차례로 (첫 곳은 그대로) */
export function orderNearest<T extends { lat: number; lon: number }>(list: T[]): T[] {
  if (list.length < 3) return list;
  const left = [...list.slice(1)];
  const out = [list[0]];
  while (left.length) {
    const last = out[out.length - 1];
    let k = 0;
    for (let i = 1; i < left.length; i++) if (distM(last, left[i]) < distM(last, left[k])) k = i;
    out.push(left.splice(k, 1)[0]);
  }
  return out;
}

export function routeStats(list: { lat: number; lon: number }[], stay = 40) {
  let m = 0;
  for (let i = 1; i < list.length; i++) m += distM(list[i - 1], list[i]) * 1.3;
  const min = list.length * stay + Math.round(m / 75);
  return { km: m / 1000, min };
}
export const hoursText = (min: number) => (min < 60 ? `${min}분` : `${Math.floor(min / 60)}시간${min % 60 >= 15 ? ` ${Math.round((min % 60) / 10) * 10}분` : ""}`);

/** 가장 많이 담긴 지역 하나의 동선을 지도에 그림 */
export function showRoute(items: PlanItem[], o: { id: string; emoji: string; name: string; stay?: number }): { area: string; n: number } | null {
  if (!items.length) return null;
  const count = new Map<string, number>();
  for (const x of items) count.set(x.area, (count.get(x.area) ?? 0) + 1);
  const area = [...count.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const stops = items.filter((x) => x.area === area);
  const course: AnyCourse = {
    id: `${o.id}-${area}`,
    area,
    emoji: o.emoji,
    kind: "pick",
    name: { ko: o.name, en: o.name, zh: o.name, ja: o.name },
    stops: stops.map((x) => ({ id: x.id, lat: x.lat, lon: x.lon, name: { ko: x.name }, stay: o.stay ?? 40 })),
  };
  window.dispatchEvent(new CustomEvent("kqm-route", { detail: course }));
  return { area, n: stops.length };
}

/** 서울시 실시간 장소(예: '북촌한옥마을')가 우리 장소(예: '북촌 한옥마을')와 같으면 우리 장소로 합침 → 일정에 두 번 담기지 않게 */
const nk = (s: string) => s.replace(/[\s·()]/g, "");
export function snapPlace(name: string, lat: number, lon: number, area?: string): Place | undefined {
  const n = nk(name);
  return PLACES.find((p) => (!area || p.area === area) && distM(p, { lat, lon }) < 600 && (nk(p.name.ko) === n || nk(p.name.ko).includes(n) || n.includes(nk(p.name.ko))));
}
/** 관광과 상관없는 공지(모집·접수 등)는 빼기 */
export const isNotice = (title: string) => /모집|접수|신청 안내|공고|채용|선발|참가자/.test(title);
