/**
 * 내 여행 일정 (내 정보 › 🧳 내 여행 일정) — 날짜·도시·묵는 곳·관심사를 넣으면 날마다 갈 곳을 골라 줌.
 * 저장은 이 기기 localStorage `kqm-trip` 뿐(서버로 안 보냄: 출시 전이라 표를 늘리지 않고, 여행 날짜·숙소는 개인 정보라).
 * 추천 재료는 이미 앱에 있는 것만: 큐레이션 장소(tier·분류), 큐레이션 코스, 공연·축제(events.json + 축제 일정), 유튜버 맛집.
 */
import { AREAS, type AreaMeta } from "./areas";
import { cityOf, type CityId } from "./cities";
import { COURSES, type Course } from "./courses";
import { isOn, VENUES, type CultureEvent } from "./events";
import { PLACES, type Category, type Place } from "./places";
import type { YtSpot } from "./youtubers";

export type { CityId };

export interface Trip {
  cities: CityId[]; // 고른 순서대로 날짜를 나눔 (예: 서울 → 부산)
  start: string; // YYYY-MM-DD (가는 날)
  end: string; // YYYY-MM-DD (오는 날)
  stay?: string; // 묵는 지역 id (첫날·가까운 곳 먼저)
  likes: Category[]; // 관심사 (장소 분류)
}

export const TRIP_KEY = "kqm-trip";
/** 하루 일정이 너무 길어지지 않게 (2주) */
export const MAX_DAYS = 14;

export function loadTrip(): Trip | null {
  try {
    const t = JSON.parse(localStorage.getItem(TRIP_KEY) || "null") as Trip | null;
    if (!t || !Array.isArray(t.cities) || !t.cities.length || !isDate(t.start) || !isDate(t.end)) return null;
    return { ...t, likes: Array.isArray(t.likes) ? t.likes : [] };
  } catch {
    return null;
  }
}
export function saveTrip(t: Trip | null) {
  try {
    if (t) localStorage.setItem(TRIP_KEY, JSON.stringify(t));
    else localStorage.removeItem(TRIP_KEY);
  } catch {}
  window.dispatchEvent(new Event(TRIP_KEY)); // '내 여행' 화면이 바로 따라 바뀌게
}

const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const dayMs = 864e5;
export const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * dayMs).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / dayMs);
/** 요일 (0 = 일요일) — 날짜 문자열 그대로 (시간대 영향 없게 UTC 기준) */
export const dow = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();

/** 정기 휴무 (요일). 근거: 각 궁궐·종묘 관람 안내 — 경복궁·종묘 화요일, 창덕궁·창경궁·덕수궁 월요일 */
export const CLOSED: Record<string, number[]> = {
  gyeongbokgung: [2],
  gyeonghoeru: [2],
  hyangwonjeong: [2],
  jongmyo: [2],
  changdeokgung: [1],
  buyongji: [1],
  changgyeonggung: [1],
  deoksugung: [1],
};
export const closedOn = (id: string, date: string) => !!CLOSED[id]?.includes(dow(date));
/** 지금 들어갈 수 없어 추천에서 빼는 곳. 청와대: 대통령실 복귀 준비로 2025-08-01부터 관람 중단(정부 발표·보도) */
export const NOT_OPEN = new Set(["cheongwadae"]);

export interface TripDay {
  n: number; // 1일차부터
  date: string;
  area: string; // 이날 둘러볼 지역 id
  city: CityId;
  places: Place[]; // 추천 순서 = 걷는 순서에 가깝게 정렬
  closed: Place[]; // 그 지역 꼭 가볼 곳(⭐) 중 이날 쉬는 곳
  course?: Course; // 그 지역 큐레이션 코스 (이날 쉬는 곳이 없는 것)
  events: CultureEvent[]; // 이날 그 지역에서 하는 공연·축제
  food?: YtSpot; // 유튜버 맛집 한 곳
}

export interface TripPlan {
  days: TripDay[];
  events: CultureEvent[]; // 여행 기간에 고른 도시에서 하는 행사 (축제 먼저)
  cut: boolean; // MAX_DAYS 넘어서 잘림
}

const areaById = new Map(AREAS.map((a) => [a.id, a]));
const center = (a: AreaMeta) => ({ lat: (a.bbox[0] + a.bbox[2]) / 2, lon: (a.bbox[1] + a.bbox[3]) / 2 });
const km = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => Math.hypot((a.lon - b.lon) * 88.3, (a.lat - b.lat) * 110.5);
const inBox = (p: { lat: number; lon: number }, b: AreaMeta["bbox"]) => p.lat >= b[0] && p.lat <= b[2] && p.lon >= b[1] && p.lon <= b[3];

/** 행사가 열리는 지도 지역 (공연장 → 행사 지역 → 좌표가 든 지역) */
export function eventArea(e: CultureEvent): string | undefined {
  if (e.venue) {
    const v = VENUES.find((x) => x.id === e.venue);
    if (v) return v.area;
  }
  if (e.area && areaById.has(e.area)) return e.area;
  if (e.lat && e.lon) return AREAS.find((a) => inBox({ lat: e.lat!, lon: e.lon! }, a.bbox))?.id;
  return undefined;
}

function placeScore(p: Place, likes: Category[]) {
  const base = p.tier === 1 ? 3 : p.tier === 2 ? 1.5 : 0.5;
  const like = likes.includes(p.cat) || p.also?.some((c) => likes.includes(c)) ? 2 : 0;
  return base + like;
}

/** 가까운 곳부터 차례로 (걷는 순서 어림) */
function walkOrder(list: Place[]): Place[] {
  if (list.length < 3) return list;
  const rest = [...list];
  const out = [rest.shift()!];
  while (rest.length) {
    const last = out[out.length - 1];
    let bi = 0;
    for (let i = 1; i < rest.length; i++) if (km(last, rest[i]) < km(last, rest[bi])) bi = i;
    out.push(rest.splice(bi, 1)[0]);
  }
  return out;
}

/** 날짜를 도시별로 나눔: 앞 도시부터 하루씩 더 */
function splitDays(n: number, k: number) {
  const base = Math.floor(n / k);
  return Array.from({ length: k }, (_, i) => base + (i < n % k ? 1 : 0));
}

export function planTrip(trip: Trip, allEvents: CultureEvent[], yt: YtSpot[]): TripPlan {
  const total = Math.max(1, daysBetween(trip.start, trip.end) + 1);
  const n = Math.min(total, MAX_DAYS);
  const dates = Array.from({ length: n }, (_, i) => addDays(trip.start, i));
  const likes = trip.likes;
  const cities = trip.cities.length ? trip.cities : (["seoul"] as CityId[]);

  // 행사: 여행 기간과 겹치고 고른 도시 지역에서 하는 것 (같은 id는 한 번)
  const seen = new Set<string>();
  const evs: { e: CultureEvent; area: string }[] = [];
  for (const e of allEvents) {
    if (seen.has(e.id) || e.e < trip.start || e.s > trip.end) continue;
    const a = eventArea(e);
    const ar = a ? areaById.get(a) : undefined;
    if (!ar || !cities.includes(cityOf(ar))) continue;
    seen.add(e.id);
    evs.push({ e, area: ar.id });
  }

  const days: TripDay[] = [];
  const split = splitDays(n, cities.length);
  let di = 0;
  cities.forEach((city, ci) => {
    const cnt = split[ci];
    if (!cnt) return;
    const stay = trip.stay && areaById.get(trip.stay) && cityOf(areaById.get(trip.stay)) === city ? areaById.get(trip.stay)! : undefined;
    // 지역 점수: 그 지역 장소 상위 4곳 + 여행 중 행사, 묵는 곳에서 멀수록 조금 깎음
    const ranked = AREAS.filter((a) => cityOf(a) === city)
      .map((a) => {
        const ps = PLACES.filter((p) => p.area === a.id && !NOT_OPEN.has(p.id))
          .map((p) => placeScore(p, likes))
          .sort((x, y) => y - x)
          .slice(0, 4);
        const ev = evs.filter((x) => x.area === a.id).length;
        const far = stay ? km(center(stay), center(a)) * 0.15 : 0;
        return { a, score: ps.reduce((s, v) => s + v, 0) + Math.min(ev, 3) * 0.8 - far, has: ps.length > 0 };
      })
      .filter((x) => x.has)
      .sort((x, y) => y.score - x.score);
    const order = ranked.map((x) => x.a.id);
    if (stay && order.includes(stay.id)) {
      order.splice(order.indexOf(stay.id), 1);
      order.unshift(stay.id);
    }
    if (!order.length) return;

    for (let k = 0; k < cnt; k++, di++) {
      const date = dates[di];
      const areaId = order[k % order.length];
      const first = di === 0;
      const last = di === n - 1 && n > 1;
      const want = first || last ? 3 : 4; // 도착·떠나는 날은 가볍게
      const all = PLACES.filter((p) => p.area === areaId && !NOT_OPEN.has(p.id)).sort((x, y) => placeScore(y, likes) - placeScore(x, likes));
      const closed = all.filter((p) => p.tier === 1 && closedOn(p.id, date));
      const open = all.filter((p) => !closedOn(p.id, date));
      const places = walkOrder(open.slice(0, want));
      const course = COURSES.filter((c) => c.area === areaId && !c.stops.some((s) => closedOn(s.id, date))).sort(
        (x, y) => y.stops.filter((s) => places.some((p) => p.id === s.id)).length - x.stops.filter((s) => places.some((p) => p.id === s.id)).length,
      )[0];
      const events = evs
        .filter((x) => x.area === areaId && isOn(x.e, date))
        .map((x) => x.e)
        .sort((x, y) => Number(y.type === "festival") - Number(x.type === "festival"))
        .slice(0, 3);
      const food = yt.filter((v) => v.area === areaId).sort((x, y) => y.v.length - x.v.length)[0];
      days.push({ n: di + 1, date, area: areaId, city, places, closed, course, events, food });
    }
  });

  const events = evs
    .map((x) => x.e)
    .sort((x, y) => Number(y.type === "festival") - Number(x.type === "festival") || x.s.localeCompare(y.s))
    .slice(0, 8);
  return { days, events, cut: total > MAX_DAYS };
}
