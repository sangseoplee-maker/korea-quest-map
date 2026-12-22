import { dataFetch } from "@/lib/offline";
import type { Locale } from "./i18n";

/**
 * 현지인 추천 '찐맛집' (scripts/build-localpicks.mjs 가 만든 public/localpicks.json)
 * 네이버·다음 공식 검색 API로 찾은 커뮤니티(디시·클리앙·뽐뿌·보배드림 …)·카페·블로그 글에서
 * 우리 지도 식당 이름이 '현지인·로컬·단골' 같은 말과 함께 나온 곳. 글 제목·주소·날짜만 있음(본문 없음).
 */
export interface LocalLink {
  t: string;
  u: string;
  d: string | null;
  s: string;
  k?: number; // 정리 글: 나온 식당 수
}
export interface LocalPick {
  id: string;
  area: string;
  n: { ko: string; en?: string };
  lat: number;
  lon: number;
  p: number; // 글 수
  c: number; // 커뮤니티 글 수
  loc: number; // '현지인·단골' 말이 나온 글 수
  li?: number; // 정리 글(리스트)에 나온 수
  src: Record<string, number>;
  l: LocalLink[];
}
export interface LocalPicks {
  updated?: string;
  items: LocalPick[];
  lists: Record<string, LocalLink[]>; // 지역 → 잘 정리된 맛집 리스트 글
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<LocalPicks> | null = null;
export function loadLocalPicks(): Promise<LocalPicks> {
  return (once ??= dataFetch(`/localpicks.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : {}))
    .then((j: Partial<LocalPicks>) => ({ updated: j.updated, items: (j.items ?? []).filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lon)), lists: j.lists ?? {} }))
    .catch(() => ({ items: [], lists: {} })));
}

const COMM = new Set(["디시", "클리앙", "뽐뿌", "보배드림", "에펨코리아", "더쿠", "루리웹", "인스티즈", "82쿡", "오늘의유머", "엠팍"]);
const SRC_EN: Record<string, string> = { 블로그: "blogs", 카페: "online cafés", 디시: "DCInside", 클리앙: "Clien", 뽐뿌: "Ppomppu", 보배드림: "Bobaedream", 에펨코리아: "FM Korea", 더쿠: "theqoo", 루리웹: "Ruliweb", 인스티즈: "Instiz", "82쿡": "82cook", 오늘의유머: "Today Humor", 엠팍: "MLBPark" };
export const srcName = (s: string, l: Locale) => (l === "ko" ? s : SRC_EN[s] ?? s);

/** 카드 한 줄: "클리앙·뽐뿌 등 글 7개 · 현지인 추천 3" */
export function localLine(m: Pick<LocalPick, "p" | "c" | "loc" | "src">, l: Locale) {
  const comm = Object.entries(m.src)
    .filter(([s]) => COMM.has(s))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([s]) => srcName(s, l));
  const where = comm.length ? comm.join("·") : srcName(m.src["카페"] ? "카페" : "블로그", l);
  return {
    ko: `${where} 등 글 ${m.p}개${m.loc ? ` · '현지인' 언급 ${m.loc}` : ""}`,
    en: `${m.p} posts on ${where}${m.loc ? ` · ${m.loc} say "locals' pick"` : ""}`,
    zh: `${where} 等 ${m.p} 篇帖子${m.loc ? ` · ${m.loc} 篇提到"本地人"` : ""}`,
    ja: `${where} など投稿 ${m.p} 件${m.loc ? ` · 「地元民」言及 ${m.loc}` : ""}`,
  }[l];
}
