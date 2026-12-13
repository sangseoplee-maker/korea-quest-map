import featured from "@/data/featuredEvents.json";
import { isOn, type CultureEvent } from "./events";
import type { L10n } from "./i18n";

/**
 * 도시 전체 대형 축제 (예: 서울윈터페스티벌). 일정은 featuredEvents.json(서울시 발표)에서,
 * 행사장·지도 연출은 여기서 정함. 기간이 지나면 자동으로 사라짐.
 */
export interface FestSpot {
  id: string;
  area: string; // 지도에서 볼 지역
  icon: string;
  name: L10n;
  lat: number;
  lon: number;
  events: string[]; // featuredEvents id
  pin?: string; // 같은 자리의 큐레이션 핀 id (반짝이게)
}
export interface FestLight {
  lat: number;
  lon: number;
  kind: "media" | "lantern" | "bell" | "rink" | "tree";
  ev: string; // 이 행사가 하는 동안만
}
export interface Festival {
  id: string;
  /** 서울 밖 도시 축제 (예: "busan"). 없으면 서울 */
  city?: string;
  /** 일정 출처 문구 (없으면 "서울시 발표") */
  src?: L10n;
  emoji: string;
  name: L10n;
  s: string;
  e: string;
  url: string;
  spots: FestSpot[];
  /** 물길 따라 등불 (시작·끝, 지도에서 가장 가까운 물 위로 맞춤) */
  lanterns?: { ev: string; from: [number, number]; to: [number, number] };
  lights: FestLight[];
}

/** 서울시 발표 일정에 없는 곳 (예: 백화점 외벽 미디어 쇼) — 날짜는 시즌 기준 */
const EXTRA_EVENTS = [
  {
    id: "ssg-facade", s: "2026-12-11", e: "2027-01-31", place: "신세계백화점 본점", lat: 37.5609, lon: 126.981,
    t: { ko: "신세계백화점 본점 외벽 미디어 쇼 (연말 시즌·저녁마다)", en: "Shinsegae Main Store façade light show (holiday season, evenings)", zh: "新世界百货总店外墙媒体秀（年末季·每晚）", ja: "新世界百貨店本店 外壁メディアショー（年末シーズン・毎晩）" },
  },
];

export const FEST_EVENTS = [...featured.events, ...EXTRA_EVENTS].map((e) => ({ ...({ src: "seoul", type: "festival", realm: "축제" } as const), ...(e as object) }) as CultureEvent);

export const FESTIVALS: Festival[] = [
  {
    id: "swf26",
    emoji: "❄️",
    name: { ko: "서울윈터페스티벌", en: "Seoul Winter Festival", zh: "首尔冬季庆典", ja: "ソウル・ウィンター・フェスティバル" },
    s: "2026-12-11",
    e: "2027-02-09",
    url: "https://winta.co.kr",
    spots: [
      {
        id: "gwanghwamun", area: "gyeongbok", icon: "✨", lat: 37.5729, lon: 126.9769, pin: "gwanghwamun-square",
        name: { ko: "광화문광장", en: "Gwanghwamun Square", zh: "光化门广场", ja: "光化門広場" },
        events: ["swf26-open", "swf26-light-gwh", "swf26-market", "swf26-onki", "swf26-newyear-play"],
      },
      {
        id: "cheonggye", area: "jongno", icon: "🏮", lat: 37.56921, lon: 126.97798, pin: "cheonggye-plaza",
        name: { ko: "청계천 (청계광장~삼일교)", en: "Cheonggyecheon (Cheonggye Plaza–Samilgyo)", zh: "清溪川（清溪广场～三一桥）", ja: "清渓川（清渓広場〜三一橋）" },
        events: ["swf26-lantern"],
      },
      {
        id: "bosingak", area: "jongno", icon: "🔔", lat: 37.56979, lon: 126.98344, pin: "bosingak",
        name: { ko: "보신각", en: "Bosingak Belfry", zh: "普信阁", ja: "普信閣" },
        events: ["swf26-bell"],
      },
      {
        id: "seoulplaza", area: "myeongdong", icon: "⛸️", lat: 37.5657, lon: 126.978, pin: "seoul-plaza",
        name: { ko: "서울광장·서울시청", en: "Seoul Plaza & City Hall", zh: "首尔广场·首尔市厅", ja: "ソウル広場・ソウル市庁" },
        events: ["swf26-skate", "swf26-skyview"],
      },
      {
        id: "shinsegae", area: "myeongdong", icon: "🎆", lat: 37.5609, lon: 126.981,
        name: { ko: "신세계백화점 본점 외벽", en: "Shinsegae Main Store façade", zh: "新世界百货总店外墙", ja: "新世界百貨店本店の外壁" },
        events: ["ssg-facade"],
      },
      {
        id: "ddp", area: "dongdaemun", icon: "🌈", lat: 37.5669, lon: 127.0094, pin: "ddp",
        name: { ko: "동대문디자인플라자 (DDP)", en: "Dongdaemun Design Plaza (DDP)", zh: "东大门设计广场 (DDP)", ja: "東大門デザインプラザ (DDP)" },
        events: ["swf26-light-ddp", "swf26-seoulcon"],
      },
      {
        id: "songhyeon", area: "gyeongbok", icon: "🎨", lat: 37.5768, lon: 126.9817,
        name: { ko: "열린송현녹지광장", en: "Songhyeon Green Plaza", zh: "松岘绿地广场", ja: "松峴緑地広場" },
        events: ["swf26-sculpture"],
      },
      {
        id: "ttukseom", area: "ttukseom", icon: "🎄", lat: 37.5298, lon: 127.0695, pin: "ttukseom-park",
        name: { ko: "뚝섬한강공원", en: "Ttukseom Hangang Park", zh: "纛岛汉江公园", ja: "トゥクソム漢江公園" },
        events: ["swf26-xmas-hangang", "swf26-sauna"],
      },
    ],
    lanterns: { ev: "swf26-lantern", from: [37.56921, 126.97798], to: [37.5683, 126.9878] },
    lights: [
      { kind: "media", lat: 37.5735, lon: 126.9768, ev: "swf26-light-gwh" },
      { kind: "media", lat: 37.5669, lon: 127.0094, ev: "swf26-light-ddp" },
      { kind: "media", lat: 37.5609, lon: 126.981, ev: "ssg-facade" },
      { kind: "rink", lat: 37.5657, lon: 126.978, ev: "swf26-skate" },
      { kind: "bell", lat: 37.56979, lon: 126.98344, ev: "swf26-bell" },
      { kind: "tree", lat: 37.5298, lon: 127.0695, ev: "swf26-xmas-hangang" },
    ],
  },
  {
    id: "hlf26",
    city: "busan",
    emoji: "✨",
    name: { ko: "해운대 빛축제", en: "Haeundae Light Festival", zh: "海云台灯光节", ja: "海雲台光祭り" },
    s: "2026-11-28",
    e: "2027-01-10",
    url: "https://www.haeundae.go.kr",
    src: { ko: "일정: 부산시 발표 · 날씨·현장 사정으로 바뀔 수 있어요", en: "Schedule: Busan Metropolitan City · may change with weather", zh: "日程：釜山市公布 · 可能因天气调整", ja: "日程：釜山市発表・天候などで変更あり" },
    spots: [
      {
        id: "haeundae", area: "haeundae", icon: "✨", lat: 35.1587, lon: 129.1604, pin: "haeundae-beach",
        name: { ko: "해운대해수욕장·구남로 해운대광장", en: "Haeundae Beach & Gunam-ro Square", zh: "海云台海水浴场·九南路广场", ja: "海雲台海水浴場・九南路広場" },
        events: ["hlf26"],
      },
    ],
    lights: [
      { kind: "media", lat: 35.1587, lon: 129.1604, ev: "hlf26" },
      { kind: "tree", lat: 35.1598, lon: 129.1606, ev: "hlf26" },
    ],
  },
];

const day = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);

/** 오늘 보여 줄 축제: 시작 2주 전부터 끝날 때까지 */
export function festivalNow(today: string, city = "seoul"): Festival | null {
  return FESTIVALS.find((f) => (f.city ?? "seoul") === city && day(f.s, -14) <= today && today <= f.e) ?? null;
}

export const festEvent = (id: string) => FEST_EVENTS.find((e) => e.id === id);

/** 행사장의 오늘 상태: 진행 중 행사들 · 곧 시작(가장 가까운 시작일) · 모두 끝남 */
export function spotState(sp: FestSpot, today: string) {
  const evs = sp.events.map(festEvent).filter((e): e is CultureEvent => !!e);
  const on = evs.filter((e) => isOn(e, today));
  const next = evs.filter((e) => e.s > today).sort((a, b) => a.s.localeCompare(b.s))[0];
  const done = evs.length > 0 && evs.every((e) => e.e < today);
  return { evs, on, next, done };
}

/** 지금 그 행사가 하는 중인지 (지도 연출용) */
export const festOn = (ev: string, today: string) => {
  const e = festEvent(ev);
  return !!e && isOn(e, today);
};

/** 며칠 남았는지 (D-n) */
export const daysUntil = (d: string, today: string) => Math.round((Date.parse(d) - Date.parse(today)) / 864e5);
