import { dataFetch } from "@/lib/offline";
import venuesJson from "@/data/venues.json";
import type { L10n, Locale } from "./i18n";
import { eventPhoto } from "./photos";
import type { LandmarkKind } from "./places";

export type VenueKind = "museum" | "gallery" | "concert" | "theater";

/** 미술관·박물관·공연장 (src/data/venues.json) */
export interface Venue {
  id: string;
  area: string;
  kind: VenueKind;
  lat: number;
  lon: number;
  name: L10n;
  keywords: string[];
  landmark?: LandmarkKind;
  tier?: 1 | 2;
}

/** 공연·전시·축제 (scripts/build-events.mjs가 매일 만든 public/events.json) */
export interface CultureEvent {
  id: string;
  src: "culture" | "tour" | "seoul";
  type: "show" | "festival";
  t: Partial<L10n>;
  s: string; // 시작일 YYYY-MM-DD
  e: string; // 종료일
  place: string;
  pl?: Partial<L10n>; // 장소 이름 번역 (공연장에 연결 안 된 곳)
  realm: string;
  lat?: number;
  lon?: number;
  img?: string;
  /** 포스터가 없어 장소 사진을 넣은 것 */
  pic?: boolean;
  url?: string;
  price?: string;
  venue?: string;
  area?: string;
}

export const VENUES = venuesJson as Venue[];

export const VENUE_ICON: Record<VenueKind, string> = {
  museum: "🏛️",
  gallery: "🖼️",
  concert: "🎤",
  theater: "🎭",
};

/** 포스터가 없는 행사에는 장소 사진 */
export const withPhoto = (e: CultureEvent): CultureEvent => (e.img ? e : { ...e, img: eventPhoto(e).img, pic: true });

const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";

export async function loadEvents(): Promise<CultureEvent[]> {
  try {
    const res = await dataFetch(`/events.json?v=${VER}`);
    if (!res.ok) return [];
    return (((await res.json()) as { events?: CultureEvent[] }).events ?? []).map(withPhoto);
  } catch {
    return [];
  }
}

/** 한국 날짜 YYYY-MM-DD */
export function todayKST() {
  return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
}

export const isOn = (e: CultureEvent, today: string) => e.s <= today && e.e >= today;

export function eventTitle(e: CultureEvent, l: Locale) {
  return e.t[l] || e.t.en || e.t.ko || "";
}

/** 분류명(국문)을 언어별로 */
const REALM: Record<string, L10n> = {
  전시: { ko: "전시", en: "Exhibition", zh: "展览", ja: "展示" },
  미술: { ko: "전시", en: "Exhibition", zh: "展览", ja: "展示" },
  음악: { ko: "음악·콘서트", en: "Concert", zh: "音乐会", ja: "コンサート" },
  콘서트: { ko: "음악·콘서트", en: "Concert", zh: "音乐会", ja: "コンサート" },
  연극: { ko: "연극", en: "Theater", zh: "话剧", ja: "演劇" },
  뮤지컬: { ko: "뮤지컬", en: "Musical", zh: "音乐剧", ja: "ミュージカル" },
  무용: { ko: "무용", en: "Dance", zh: "舞蹈", ja: "舞踊" },
  국악: { ko: "국악", en: "Korean traditional music", zh: "国乐", ja: "国楽" },
  축제: { ko: "축제", en: "Festival", zh: "庆典", ja: "祭り" },
  행사: { ko: "행사", en: "Event", zh: "活动", ja: "イベント" },
};

/** 행사 장소: 공연장 이름 → 번역된 장소 → 원문 */
export function eventPlace(e: CultureEvent, l: Locale) {
  const v = e.venue ? VENUES.find((x) => x.id === e.venue) : undefined;
  if (v) return v.name[l];
  if (l === "ko") return e.place;
  return e.pl?.[l] || e.pl?.en || e.place;
}

export function realmLabel(e: CultureEvent, l: Locale) {
  const key = Object.keys(REALM).find((k) => e.realm.includes(k)) ?? (e.type === "festival" ? "축제" : "");
  return key ? REALM[key][l] : e.realm;
}

/** 날짜 표시: 12.1 – 12.31 */
export function period(e: CultureEvent) {
  const f = (d: string) => `${Number(d.slice(5, 7))}.${Number(d.slice(8, 10))}`;
  return e.s === e.e ? f(e.s) : `${f(e.s)} – ${f(e.e)}`;
}
