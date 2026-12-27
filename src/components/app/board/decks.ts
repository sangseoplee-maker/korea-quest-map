// 넘겨 보는 이야기에 담을 것: 지역의 하루 코스, 주제별 장소 묶음, 여행기
import { getArea } from "@/lib/areas";
import type { AnyCourse } from "@/lib/courses";
import type { DayPlan } from "@/lib/dayPlans";
import type { Locale } from "@/lib/i18n";
import { photoOf } from "@/lib/photos";
import { PLACES } from "@/lib/places";
import type { ProtoPost, TripStop } from "@/lib/protoData";
import { areaNameL, pickL, placeNameL } from "../appText";
import { findPlace, placeFocus, type Focus } from "../shared";
import { areaHead } from "../uiText";
import type { DeckReq } from "./Deck";
import type { BoardText } from "./text";

/** 주제 → 장소 (모두 사진이 있는 곳) */
export const THEMES: [key: string, color: string, ids: string[]][] = [
  ["market", "#ffa48c", ["tongin-market", "gwangjang", "gukje-market", "jagalchi", "jumunjin-market", "dongmun-market"]],
  ["sea", "#8ecbff", ["haeundae-beach", "gwangalli-beach", "gyeongpo-beach", "hajodae", "hamdeok-beach", "woljeong-beach"]],
  ["night", "#cdb4ff", ["nseoultower", "cheonggyecheon", "ddp", "rainbow-fountain", "gwangan-bridge", "naksan"]],
  ["palace", "#a5dd85", ["gyeongbokgung", "changdeokgung", "changgyeonggung", "deoksugung", "jongmyo"]],
  ["temple", "#c9d3da", ["jogyesa", "bongeunsa", "naksansa", "sinheungsa", "beomeosa", "yonggungsa"]],
];

export function themeDeck([key, color, ids]: (typeof THEMES)[number], l: Locale, T: BoardText, goMap: (f: Focus) => void): DeckReq {
  const L = ids.flatMap((id) => PLACES.find((p) => p.id === id) ?? []);
  return {
    title: T.decks[key][0],
    sub: T.decks[key][1],
    img: photoOf(ids[0]),
    color,
    pages: L.map((p) => ({ img: photoOf(p.id), top: areaHead(areaNameL(p.area, l)), name: pickL(p.name, l), text: pickL(p.desc, l) })),
    end: { title: T.endPlaces[0], text: T.endPlaces[1], list: L.map((p) => ({ n: pickL(p.name, l), run: () => goMap(placeFocus(p)) })) },
  };
}

type Plans = typeof import("@/lib/dayPlans") & Pick<typeof import("@/lib/planClock"), "planClock">;
const hm = (m: number) => `${Math.floor(m / 60) % 24}:${String(Math.round((m % 60) / 10) * 10).padStart(2, "0")}`.replace(":60", ":50");
export function planDeck(p: DayPlan, lib: Plans, l: Locale, T: BoardText, goRoute: (c: AnyCourse) => void): DeckReq {
  const at = lib.planClock(p, new Date(Date.now() + 9 * 3600e3).getUTCMonth() + 1), a = areaHead(areaNameL(p.area, l));
  return {
    title: `${a}\n${pickL(lib.THEME[p.theme].name, l)}`,
    sub: lib.planSay(p, l),
    img: p.steps.map((s) => photoOf(s.id)).find(Boolean),
    color: "#ffcc33",
    pages: p.steps.map((s, k) => {
      const d = PLACES.find((x) => x.id === s.id)?.desc;
      return { img: photoOf(s.id), top: hm(at[k]), name: s.name[l], text: [...new Set(s.roles.map((r) => pickL(lib.ROLE[r].tag, l)))].join(", ") + (d ? `. ${pickL(d, l)}` : "") };
    }),
    end: { title: T.endPlan[0], text: T.endPlan[1], go: { n: T.endPlan[2], run: () => goRoute(lib.planCourse(p)) } },
  };
}

const spot = (d: TripStop) => findPlace(d.name, undefined, d.id);
export function tripDeck(p: ProtoPost, l: Locale, T: BoardText, who: string, img: string | undefined, end: DeckReq["end"]): DeckReq {
  const many = (p.days?.length ?? 0) > 1;
  return {
    title: p.title,
    sub: who,
    img,
    color: "#8ecbff",
    pages: (p.days ?? []).flatMap((day, i) => day.map((d) => ({ img: photoOf(spot(d)?.id), top: many ? T.day(i + 1) : undefined, name: placeNameL(d.name, l, spot(d)?.area, d.id), text: d.note }))),
    end,
  };
}

/** 여행기의 하루 → 지도에 그릴 코스 (첫 곳이 있는 지역 지도 안에 드는 곳만) */
export function tripCourse(p: ProtoPost, day: number): AnyCourse | null {
  const L = (p.days?.[day] ?? []).flatMap((d) => spot(d) ?? []);
  if (!L.length) return null;
  // 가장 많이 들른 지역의 지도에
  const n = new Map<string, number>();
  L.forEach((s) => n.set(s.area, (n.get(s.area) ?? 0) + 1));
  const area = [...n].sort((a, b) => b[1] - a[1])[0][0], b = getArea(area).bbox;
  const stops = L.filter((s) => s.area === area || (s.lat >= b[0] && s.lat <= b[2] && s.lon >= b[1] && s.lon <= b[3])).map((s) => ({ id: s.id, lat: s.lat, lon: s.lon, name: s.name, stay: 60 }));
  return stops.length < 2 ? null : { id: `trip-${p.id}-${day}`, area, emoji: "🧳", name: { ko: p.title, en: p.title, zh: p.title, ja: p.title }, kind: "pick", stops };
}
