import { AREAS } from "./areas";
import { VENUES, VENUE_ICON, type CultureEvent } from "./events";
import { CAFE_NAME, CAT_ICON, PLACES, type Category } from "./places";
import type { Locale } from "./i18n";
import { ALSO_CALLED } from "@/data/alsoCalled.mjs";
import { FOOD_STREET } from "@/data/foodStreet.mjs";
import { FOOD_STREETS, streetArea } from "./foodStreets";
import { LIVE_ICON, type LiveVenue } from "./liveVenues";
import { catOfKind, kindIcon, type FoodKinds } from "./foodKind";
import { sameName } from "./sameName";

/**
 * 통합 검색: 지역 · 꼭 가볼 곳 · 공연장·미술관 · 공연·전시·축제 · 관광공사 장소 · 가맹점
 * 4개 언어 이름을 모두 보고, 한글 초성(ㄱㅂㄱ → 경복궁)도 찾음. 모두 기기 안에서 검색 (서버 호출 없음).
 */
export type HitKind = "area" | "place" | "venue" | "event" | "tour" | "shop" | "eat";
type Names = Partial<Record<Locale, string>>;

export interface Entry {
  key: string;
  kind: HitKind;
  id: string; // 지도 핀 id (area면 지역 id)
  area: string;
  lat: number;
  lon: number;
  names: Names;
  alt?: string[]; // 찾기에만 쓰는 다른 이름 (합쳐진 자료의 이름)
  sub?: Names; // 주소·장소 등 한 줄
  icon: string;
  cat?: Category;
  boost: number;
  fk?: string[]; // 요리 종류
  norm: string; // 검색용으로 다듬은 이름들
  cho: string; // 한글 초성
}

export interface TourLite {
  id: string;
  c: Category;
  lat: number;
  lon: number;
  n: Names;
  a: Names;
}

export interface ShopLite {
  id: string;
  area: string;
  lat: number;
  lon: number;
  name: Names;
  icon: string;
  cat: Category;
}

/** 관광공사 밖의 식당·카페·술집 (OSM·상가정보·미쉐린·방문할 가치·유튜버) */
export interface EatLite {
  id: string; // 지도 핀 id
  area: string;
  lat: number;
  lon: number;
  n: Names;
  a?: string;
  cat: "food" | "cafe" | "bar";
}

export const norm = (s: string) =>
  s
    .normalize("NFC") // NFKC는 초성(ㄱ)을 다른 글자로 바꿔 버려서 NFC
    .toLowerCase()
    .replace(/[\s·・,.'’"()\-_/&!?~:]/g, "");

const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
export function chosung(s: string) {
  let out = "";
  for (const ch of s) {
    const c = ch.charCodeAt(0);
    if (c >= 0xac00 && c <= 0xd7a3) out += CHO[Math.floor((c - 0xac00) / 588)];
    else if (/[a-z0-9ㄱ-ㅎ]/i.test(ch)) out += ch.toLowerCase();
  }
  return out;
}

function entry(e: Omit<Entry, "norm" | "cho">): Entry {
  const all = [...Object.values(e.names), ...(e.alt ?? []), ...(ALSO_CALLED[e.id] ?? [])].filter(Boolean) as string[];
  return { ...e, norm: all.map(norm).join("|"), cho: chosung(e.names.ko ?? "") };
}

/** 검색 대상 만들기 (관광공사 장소는 지역별 파일을 다 읽은 뒤 넘김) */
export function buildIndex(tour: Record<string, TourLite[]>, events: CultureEvent[], shops: ShopLite[], today: string, live: LiveVenue[] = [], eats: EatLite[] = [], kinds: FoodKinds = {}): Entry[] {
  const out: Entry[] = [];
  const areaName = new Map(AREAS.map((a) => [a.id, a.name as Names]));
  for (const a of AREAS) {
    const [la0, lo0, la1, lo1] = a.bbox;
    out.push(entry({ key: `a-${a.id}`, kind: "area", id: a.id, area: a.id, lat: (la0 + la1) / 2, lon: (lo0 + lo1) / 2, names: a.name, icon: "🗺️", boost: 25 }));
  }
  const curated = new Set<string>();
  for (const p of PLACES) {
    curated.add(p.id);
    out.push(entry({ key: `p-${p.id}`, kind: "place", id: p.id, area: p.area, lat: p.lat, lon: p.lon, names: p.name, sub: areaName.get(p.area), icon: p.tier === 1 ? "⭐" : kinds[p.id] ? kindIcon(kinds[p.id][0]) : CAT_ICON[p.cat], cat: p.cat, fk: kinds[p.id], boost: p.tier === 1 ? 30 : p.tier === 2 ? 20 : 12 }));
  }
  for (const f of FOOD_STREETS) {
    const a = streetArea(f) ?? "";
    out.push(entry({ key: `f-${f.id}`, kind: "place", id: f.id, area: a, lat: f.lat, lon: f.lon, names: f.name, sub: a ? areaName.get(a) : { ko: "카카오맵에서 보기", en: "Open in Kakao Map", zh: "在Kakao地图中查看", ja: "カカオマップで見る" }, icon: CAT_ICON.food, cat: "food", boost: 18 }));
  }
  for (const v of VENUES) {
    out.push(entry({ key: `v-${v.id}`, kind: "venue", id: `v-${v.id}`, area: v.area, lat: v.lat, lon: v.lon, names: v.name, sub: areaName.get(v.area), icon: VENUE_ICON[v.kind], cat: "show", boost: 15 }));
  }
  for (const e of events) {
    if (e.e < today || !e.area) continue;
    const v = e.venue ? VENUES.find((x) => x.id === e.venue) : undefined;
    const lat = e.lat ?? v?.lat;
    const lon = e.lon ?? v?.lon;
    if (lat == null || lon == null) continue;
    out.push(entry({
      key: `e-${e.id}`, kind: "event", id: v ? `v-${v.id}` : `e-${e.id}`, area: e.area, lat, lon, names: e.t as Names,
      sub: { ko: `${e.s} ~ ${e.e} · ${e.place}`, en: `${e.s} ~ ${e.e} · ${e.pl?.en || e.place}`, zh: `${e.s} ~ ${e.e} · ${e.pl?.zh || e.pl?.en || e.place}`, ja: `${e.s} ~ ${e.e} · ${e.pl?.ja || e.pl?.en || e.place}` },
      icon: e.type === "festival" ? "🎉" : "🎫", cat: "show", boost: 8,
    }));
  }
  // 큐레이션 명소와 이름이 같은 관광공사 장소(같은 지역)는 하나로
  const curatedNames = new Set(PLACES.map((p) => `${norm(p.name.ko)}@${p.area}`));
  const streetTour = new Set(FOOD_STREETS.map((f) => f.tour).filter(Boolean));
  for (const [area, list] of Object.entries(tour)) {
    for (const t of list) {
      if ((t.n.ko && curatedNames.has(`${norm(t.n.ko)}@${area}`)) || streetTour.has(t.id)) continue;
      const nm = `${t.n.ko ?? ""} ${t.n.en ?? ""}`;
      const street = FOOD_STREET.test(nm);
      const fk = t.c === "food" || t.c === "cafe" ? kinds[t.id] : undefined;
      const c: Category = street ? "food" : fk ? catOfKind(fk[0]) : t.c === "food" && CAFE_NAME.test(nm) ? "cafe" : t.c;
      out.push(entry({ key: `t-${t.id}`, kind: "tour", id: t.id, area, lat: t.lat, lon: t.lon, names: t.n, sub: t.a, icon: fk && !street ? kindIcon(fk[0]) : CAT_ICON[c], cat: c, fk, boost: street && c !== t.c ? 10 : 0 }));
    }
  }
  // 식당·카페: 같은 이름이 80m 안에 이미 있으면(관광공사·큐레이션·앞의 명단) 하나로.
  // 카페는 이름이 조금 달라도 지도가 관광공사·큐레이션 핀 하나로 합치는 곳('콤포트'와 '까페 콤포트')이면 목록에서도 한 줄로
  const spots = new Map<string, Entry[]>();
  const mark = (e: Entry) => {
    for (const k of new Set([norm(e.names.ko ?? ""), norm(e.names.en ?? "")])) if (k) spots.set(k, [...(spots.get(k) ?? []), e]);
  };
  const cells = new Map<string, Entry[]>(); // 0.001도(약 100m) 칸마다 관광공사·큐레이션의 카페
  const cell = (p: { lat: number; lon: number }, dy = 0, dx = 0) => `${Math.floor(p.lat * 1000) + dy},${Math.floor(p.lon * 1000) + dx}`;
  const distM = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);
  if (eats.length)
    for (const e of out) {
      if (e.kind !== "place" && e.kind !== "tour") continue;
      mark(e);
      if (e.cat === "cafe") cells.set(cell(e), [...(cells.get(cell(e)) ?? []), e]);
    }
  const near = (t: EatLite) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].flatMap((x) => cells.get(cell(t, y, x)) ?? [])).filter((e) => distM(e, t) < 60);
  for (const t of eats) {
    const twin =
      (spots.get(norm(t.n.ko ?? "")) ?? spots.get(norm(t.n.en ?? "")))?.find((e) => distM(e, t) < 80) ??
      (t.cat === "cafe" ? near(t) : []).find((e) => sameName(e.names.ko ?? "", t.n.ko ?? "") || sameName(e.names.en ?? "", t.n.en ?? ""));
    if (twin) {
      // 합쳐도 어느 이름으로든 찾아지게: 빠진 말의 이름·번지 있는 주소를 이어받고, 나머지는 찾기에만
      const names = { ...twin.names };
      for (const l of ["ko", "en", "zh", "ja"] as const) if (!names[l] && t.n[l]) names[l] = t.n[l];
      const sub = t.a && !/\d/.test(twin.sub?.ko ?? "") && twin.kind !== "place" ? { ...twin.sub, ko: t.a } : twin.sub;
      Object.assign(twin, entry({ ...twin, names, sub, alt: [...(twin.alt ?? []), ...(Object.values(t.n) as string[])] }));
      continue;
    }
    const fk = kinds[t.id] ?? kinds[t.id.replace(/^lp-/, "")];
    const e = entry({ key: `k-${t.id}`, kind: "eat", id: t.id, area: t.area, lat: t.lat, lon: t.lon, names: t.n, sub: t.a ? { ko: t.a } : undefined, icon: fk ? kindIcon(fk[0]) : CAT_ICON[t.cat], cat: t.cat, fk, boost: 0 });
    mark(e);
    out.push(e);
  }
  // 공연장·라이브클럽·클럽 (관광공사에 같은 이름이 있으면 그쪽으로)
  const tourNames = new Set(Object.entries(tour).flatMap(([area, l]) => l.map((t) => `${norm(t.n.ko ?? "")}@${area}`)));
  for (const v of live) {
    if (v.n.ko && tourNames.has(`${norm(v.n.ko)}@${v.area}`)) continue;
    out.push(entry({ key: `l-${v.id}`, kind: "venue", id: v.id, area: v.area, lat: v.lat, lon: v.lon, names: v.n as Names, sub: areaName.get(v.area), icon: LIVE_ICON[v.k], cat: "show", boost: v.d ? 14 : 9 }));
  }
  for (const m of shops) {
    out.push(entry({ key: `m-${m.id}`, kind: "shop", id: `m-${m.id}`, area: m.area, lat: m.lat, lon: m.lon, names: m.name, sub: areaName.get(m.area), icon: m.icon, cat: m.cat, boost: 5 }));
  }
  return out;
}

/** 점수: 똑같음 > 앞부분 일치 > 포함 > 초성. 꼭 가볼 곳·지금 지역은 조금 위로 */
export function search(index: Entry[], q: string, area: string, limit = 40): Entry[] {
  const nq = norm(q);
  if (!nq) return [];
  const onlyCho = /^[ㄱ-ㅎ]+$/.test(nq);
  const scored: [Entry, number][] = [];
  const seen = new Set<string>();
  for (const e of index) {
    let s = 0;
    if (onlyCho) {
      if (e.cho.startsWith(nq)) s = 45;
      else if (e.cho.includes(nq)) s = 30;
    } else {
      const parts = e.norm.split("|");
      if (parts.some((p) => p === nq)) s = 100;
      else if (parts.some((p) => p.startsWith(nq))) s = 70;
      else if (e.norm.includes(nq)) s = 45;
      else if (nq.length >= 2 && e.sub && Object.values(e.sub).some((x) => x && norm(x).includes(nq))) s = 15;
    }
    if (!s) continue;
    // 같은 이름·같은 자리(관광공사와 큐레이션이 겹침)는 하나만
    const dupKey = `${(e.names.ko ?? e.names.en ?? "").replace(/\s/g, "")}@${e.lat.toFixed(3)},${e.lon.toFixed(3)}`;
    if ((e.kind === "tour" || e.kind === "eat") && seen.has(dupKey)) continue;
    seen.add(dupKey);
    scored.push([e, s + e.boost + (e.area === area ? 8 : 0)]);
  }
  return scored.sort((a, b) => b[1] - a[1]).slice(0, limit).map((x) => x[0]);
}

export const pickName = (n: Names | undefined, l: Locale) => (n ? n[l] || n.en || n.ko || n.zh || n.ja || "" : "");
