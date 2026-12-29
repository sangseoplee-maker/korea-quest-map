import type { Locale } from "./i18n";
import { LEGACY_NAME, type LegacyKind } from "./legacy";

/**
 * 지역 맛집 TOP 10 (👑)과 자체 종합평점 우수식당 (💎): 우리 지도에 이미 있는 공개 자료만으로 매긴 점수.
 * 미쉐린·방문할 가치(백년가게·서울미래유산·서울미식 100선·디저트 50선·아시아 50 베스트)·유튜버 영상·
 * 현지인 추천 글·위키보야주 소개·지도 추천·한국관광공사 소개. 미쉐린은 여러 해 이어서 뽑힌 만큼 조금 더함.
 * Google 평점·리뷰 수는 쓰지 않음 (약관: 그 기준으로 우리 핀을 고르거나 저장하지 않음 — 구글 순위는 구글 패널 안에서만).
 */
export type TopWhy = "star" | "bib" | "was" | LegacyKind | "yt" | "local" | "wv" | "pick" | "kto";
export interface TopMark {
  r: number; // 순위 1~10
  why: TopWhy[];
}
/** 자체 종합평점: BEST_FROM(70)점이 우수식당 문턱, 100점 만점 */
export interface BestMark {
  v: number;
  why: TopWhy[];
}
export interface TopIn {
  id: string;
  cat: string;
  lat: number;
  lon: number;
  name: string;
  nameKo: string;
  curated: boolean;
  tier?: number;
  tourId?: string;
  img?: string;
  street?: boolean;
  sub?: string;
  event?: unknown;
  biz?: unknown;
  hall?: unknown;
  mich?: { g: number; run?: { g?: number | null }[] };
  michPast?: { run: { g?: number | null }[] }; // 예전 명단에만 있던 곳
  legacy?: { k: LegacyKind[] };
  local?: { p: number; c: number; loc: number };
  yt?: { v: unknown[] };
  fk?: string[]; // 요리 종류를 알면 이름으로 짐작하지 않음
}
export interface WvLite {
  n: string;
  alt?: string;
  ko?: string;
  k: string;
  lat: number;
  lon: number;
}

const LEG_W: Record<LegacyKind, number> = { a50: 10, t100: 8, d50: 6, heri: 6, h100: 6, vj: 6, jhy: 5, jmo: 4 };
const listed = (run?: { g?: number | null }[]) => (run ?? []).filter((y) => typeof y.g === "number").length; // 명단에 든 해의 수
const BEST_MIN = 6; // 우수식당 문턱: 공공기관·미쉐린이 뽑았거나, 두 곳 넘는 자료에 실린 만큼의 점수
export const BEST_FROM = 70;
const MAX = 10;
const MAX_CAFE = 3; // 맛집 순위라 카페·디저트는 10곳 중 3곳까지
// 가게가 아닌 곳(먹자골목·커피거리·공원·시장)은 빼고, 이름이 카페·빵집이면 카페 몫으로 셈
const NOT_SHOP = /(거리|골목|공원|시장|타운|광장|해변|마을)$|먹자|음식문화|street|alley|park$|market$/i;
const CAFE_LIKE = /카페|커피|coffee|cafe|café|베이커리|bakery|제과|명과|빵|디저트|dessert/i;

const nk = (x: string) => x.replace(/\s|\(.*?\)|[·.,'’-]/g, "").toLowerCase();
const same = (a?: string, b?: string) => {
  if (!a || !b) return false;
  const x = nk(a), y = nk(b);
  return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 3 && (x.includes(y) || y.includes(x))));
};
/** 한 가게가 이름만 조금 다르게 두 번 실린 것 ('미진'과 '광화문미진', '○○ 본점'): 가까이 있고 짧은 이름이 긴 이름의 앞이나 뒤에 그대로 있으면 같은 곳 */
const bare = (x: string) => nk(x.replace(/\s*(본점|본관|\S+점)\s*$/, "")) || nk(x);
const twin = (a: TopIn, b: TopIn) => {
  const d = dist(a, b);
  if (d > 120) return false;
  if (d < 60 && same(a.nameKo, b.nameKo)) return true;
  const [x, y] = [bare(a.nameKo), bare(b.nameKo)].sort((m, n) => m.length - n.length);
  return x.length >= 2 && (y.endsWith(x) || y.startsWith(x));
};
const dist = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);

function score(p: TopIn, wv: WvLite[]): [number, TopWhy[]] {
  const why: TopWhy[] = [];
  let s = 0;
  if (p.mich) {
    s += p.mich.g > 0 ? 12 + 4 * (p.mich.g - 1) : 9;
    s += Math.min(3, Math.max(0, listed(p.mich.run) - 1) * 0.5);
    why.push(p.mich.g > 0 ? "star" : "bib");
  } else if (p.michPast && listed(p.michPast.run)) {
    s += 2 + Math.min(2, listed(p.michPast.run) * 0.5);
    why.push("was");
  }
  for (const k of p.legacy?.k ?? []) {
    s += LEG_W[k];
    why.push(k);
  }
  if (p.local) {
    s += 3 + Math.min(9, p.local.c * 2 + p.local.loc + Math.max(0, p.local.p - p.local.c) * 0.5);
    why.push("local");
  }
  if (p.yt?.v.length) {
    s += 5 + Math.min(2, p.yt.v.length - 1);
    why.push("yt");
  }
  // 한글 이름으로만 짝지음 (화면 말에 따라 순위가 달라지지 않게)
  if (wv.some((w) => dist(w, p) < 200 && (same(w.ko, p.nameKo) || same(w.alt, p.nameKo)))) {
    s += 4;
    why.push("wv");
  }
  if (p.curated) {
    s += p.tier === 1 ? 6 : 4;
    why.push("pick");
  }
  if (p.tourId) {
    s += 2;
    why.push("kto");
  }
  return [s, why];
}

/** 이름만으로도 카페·빵집인 곳 (요리 종류를 알면 그것이 먼저) */
const isCafe = (p: TopIn) => p.cat === "cafe" || (!p.fk && CAFE_LIKE.test(p.nameKo));

/** 지도 안 먹거리·카페 핀에 점수를 매겨 지역 TOP 10과 자체 종합평점 우수식당(식당만)을 고름 */
export function rankTop(pins: TopIn[], wv: WvLite[]): { top: Map<string, TopMark>; best: Map<string, BestMark> } {
  const eats = wv.filter((w) => w.k === "eat" || w.k === "drink");
  const cand = pins
    .filter((p) => (p.cat === "food" || p.cat === "cafe") && !p.street && p.sub !== "market" && !p.event && !p.biz && !p.hall && !NOT_SHOP.test(p.nameKo.trim()))
    .map((p) => {
      const [s, why] = score(p, eats);
      return { p, s, why };
    })
    .filter((x) => x.s >= 2)
    // 점수 → 이유가 많은 곳 → 사진 있는 곳 → id (매번 같은 순서)
    .sort((a, b) => b.s - a.s || b.why.length - a.why.length || Number(!!b.p.img) - Number(!!a.p.img) || (a.p.id < b.p.id ? -1 : 1));
  const top = new Map<string, TopMark>(), best = new Map<string, BestMark>();
  const seen: TopIn[] = [];
  let cafes = 0;
  for (const x of cand) {
    if (top.size >= MAX && x.s < BEST_MIN) break;
    // 같은 가게가 두 핀으로 있으면 한 번만
    if (seen.some((q) => twin(q, x.p))) continue;
    seen.push(x.p);
    const cafe = isCafe(x.p);
    if (!cafe && x.s >= BEST_MIN) best.set(x.p.id, { v: points(x.s), why: x.why });
    if (top.size >= MAX || (cafe && cafes >= MAX_CAFE)) continue;
    if (cafe) cafes++;
    top.set(x.p.id, { r: top.size + 1, why: x.why });
  }
  return { top, best };
}

/** 모은 점수 → 100점 만점 (문턱이 70점, 자료가 겹칠수록 100점에 가까워짐) */
const points = (s: number) => Math.min(99, Math.round(BEST_FROM + (100 - BEST_FROM) * (1 - Math.exp(-(s - BEST_MIN) / 9))));

const WHY: Record<Exclude<TopWhy, LegacyKind>, Record<Locale, string>> = {
  star: { ko: "미쉐린 스타", en: "MICHELIN Star", zh: "米其林星级", ja: "ミシュランの星" },
  bib: { ko: "빕 구르망", en: "Bib Gourmand", zh: "必比登推介", ja: "ビブグルマン" },
  was: { ko: "예전 미쉐린 선정", en: "formerly in the MICHELIN Guide", zh: "曾入选米其林指南", ja: "過去にミシュラン掲載" },
  yt: { ko: "유튜버 영상", en: "YouTuber video", zh: "博主视频", ja: "YouTuber動画" },
  local: { ko: "현지인 추천 글", en: "locals' posts", zh: "本地人推荐帖", ja: "地元民のおすすめ投稿" },
  wv: { ko: "위키보야주 소개", en: "Wikivoyage listing", zh: "Wikivoyage介绍", ja: "Wikivoyage掲載" },
  pick: { ko: "지도 추천", en: "our pick", zh: "本地图推荐", ja: "マップのおすすめ" },
  kto: { ko: "한국관광공사 소개", en: "Korea Tourism Org. listing", zh: "韩国观光公社介绍", ja: "韓国観光公社の紹介" },
};
export const whyName = (w: TopWhy, l: Locale) => (w in WHY ? WHY[w as keyof typeof WHY][l] : LEGACY_NAME[w as LegacyKind][l]);

/** 카드 한 줄: "경복궁·북촌 맛집 TOP 10 · 3위" */
export function topLine(area: string, r: number, l: Locale) {
  return {
    ko: `${area} 맛집 TOP 10 · ${r}위`,
    en: `#${r} of ${area}'s top 10 eats`,
    zh: `${area}美食 TOP 10 · 第${r}名`,
    ja: `${area}グルメ TOP 10・${r}位`,
  }[l];
}

/** 카드 한 줄: "자체 종합평점 88점" */
export const bestLine = (v: number, l: Locale) => ({ ko: `자체 종합평점 ${v}점`, en: `Our score ${v}/100`, zh: `本站综合评分 ${v}分`, ja: `独自の総合評価 ${v}点` })[l];
