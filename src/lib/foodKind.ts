import { BAR_GROUPS, CAFE_GROUPS, DISHES, GROUPS, KINDS } from "@/data/foodDishes.mjs";
import { AREAS } from "./areas";
import { CITIES, cityOf, type CityId } from "./cities";
import type { Locale } from "./i18n";
import { dataFetch } from "./offline";

/**
 * 요리 종류: 나라(한식·일식·이탈리아…) → 음식 묶음(고기구이·국밥…) → 주요리(돼지국밥·냉면…), 카페는 커피·찻집·베이커리·디저트, 술집은 맥주·막걸리·포차·와인바….
 * 갈래표는 src/data/foodDishes.mjs, 장소마다의 답은 public/foodkinds.json (scripts/build-foodkinds.mjs가 공공자료·가게 이름·메뉴로 만듦).
 * 갈래 하나는 어느 층이든 id 하나로 부름 ("korean" · "bbq" · "samgyeop")
 */
export type FoodKinds = Record<string, string[]>;

const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<FoodKinds> | null = null;
export function loadFoodKinds(): Promise<FoodKinds> {
  return (once ??= dataFetch(`/foodkinds.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : {}))
    .then((j: Record<string, string>) => Object.fromEntries(Object.entries(j).filter(([, v]) => v).map(([k, v]) => [k, v.split(",").filter(known)])))
    .catch(() => ({})));
}

type Names = [ko: string, en: string, zh: string, ja: string];
const NTH: Record<Locale, number> = { ko: 0, en: 1, zh: 2, ja: 3 };
const TOP: Record<string, string[]> = { ...GROUPS, ...CAFE_GROUPS, ...BAR_GROUPS };
const known = (id: string) => id in TOP || id in KINDS || id in DISHES;

/** 한 층 위 (나라면 없음) */
export const parentKind = (id: string): string | null => (DISHES[id]?.[0] ?? KINDS[id]?.[0] ?? null) as string | null;
/** 맨 위부터 자기까지: samgyeop → [korean, bbq, samgyeop] */
export function kindPath(id: string): string[] {
  const out = [id];
  for (let p = parentKind(id); p; p = parentKind(p)) out.unshift(p);
  return out;
}
export const topKind = (id: string) => kindPath(id)[0];
/** 어느 칩의 갈래인지: 먹거리 · 카페 · 술집 */
export type EatCat = "food" | "cafe" | "bar";
const CHIP: Record<EatCat, object> = { food: GROUPS, cafe: CAFE_GROUPS, bar: BAR_GROUPS };
export const catOfKind = (id: string): EatCat => (topKind(id) in CAFE_GROUPS ? "cafe" : topKind(id) in BAR_GROUPS ? "bar" : "food");
/** id가 sel 갈래 안에 드는가 (같은 것도) */
export const underKind = (id: string, sel: string) => kindPath(id).includes(sel);
export const hasKind = (ids: string[] | undefined, sel: string) => !!ids?.some((k) => underKind(k, sel));

const namesOf = (id: string): Names => ((TOP[id]?.slice(1) ?? KINDS[id]?.slice(2) ?? DISHES[id]?.slice(1) ?? [id, id, id, id]) as Names);
export const kindName = (id: string, L: Locale) => namesOf(id)[NTH[L]];
export function kindIcon(id: string): string {
  for (const k of kindPath(id).reverse()) {
    const i = KINDS[k]?.[1] ?? TOP[k]?.[0];
    if (i) return i;
  }
  return "🍽️";
}
/** 카드·목록 한 줄: [나라, 주요리들] — 한식 · 돼지국밥, 수육 */
export function kindSay(ids: string[] | undefined, L: Locale): { top: string; name: string; dishes: { id: string; name: string }[] } | null {
  if (!ids?.length) return null;
  const top = topKind(ids[0]);
  return { top, name: kindName(top, L), dishes: ids.filter((k) => k !== top).map((k) => ({ id: k, name: kindName(k, L) })) };
}
const JOIN: Record<Locale, string> = { ko: ", ", en: ", ", zh: "、", ja: "、" };
export function kindText(ids: string[] | undefined, L: Locale): string {
  const s = kindSay(ids, L);
  return s ? [s.name, s.dishes.map((d) => d.name).join(JOIN[L])].filter(Boolean).join(" · ") : "";
}

/** 칩 줄에 놓을 바로 아래 갈래와 곳 수 (한 곳도 없는 갈래는 뺌). 나라·묶음은 표 차례, 주요리는 많은 차례 */
export function subKinds(list: string[][], sel: string | null, chip: EatCat): { id: string; n: number }[] {
  const n = new Map<string, number>();
  for (const ids of list) {
    const hit = new Set<string>();
    for (const id of ids) {
      const p = kindPath(id);
      const at = sel ? p.indexOf(sel) + 1 : 0;
      if ((sel && !at) || at >= p.length) continue;
      hit.add(p[at]);
    }
    for (const id of hit) n.set(id, (n.get(id) ?? 0) + 1);
  }
  if (!sel) return Object.keys(CHIP[chip]).filter((k) => n.has(k)).map((id) => ({ id, n: n.get(id)! }));
  const kinds = Object.keys(KINDS).filter((k) => n.has(k));
  const dishes = Object.keys(DISHES).filter((k) => n.has(k)).sort((a, b) => n.get(b)! - n.get(a)!);
  return [...kinds, ...dishes].map((id) => ({ id, n: n.get(id)! }));
}

// ───────── 검색: "돼지국밥", "서면 돼지국밥", "제주 흑돼지", "일식 맛집" …
const flat = (s: string) => s.normalize("NFC").toLowerCase().replace(/[\s·・,.'’&()（）\-/]/g, "");
/** 이름에 없는 흔한 말 → 갈래 */
const ALIAS: Record<string, string> = {
  한국음식: "korean", koreanfood: "korean", 일본: "japanese", 일본음식: "japanese", 중국: "chinese", 중국집: "chinese", 중화요리: "chinese", 이태리: "italian", 이탈리안: "italian", 이탈리아: "italian",
  프렌치: "french", 프랑스: "french", 스페인: "spanish", 양식: "western", 경양식: "western", 멕시칸: "mexican", 인도: "indian", 네팔: "indian", 터키: "mideast", 튀르키예: "mideast", 중동: "mideast", 할랄: "mideast", halal: "mideast",
  고기: "bbq", 고기집: "bbq", 고깃집: "bbq", 구이: "bbq", 바베큐: "bbq", koreanbbq: "bbq", 갈비: "galbi", 삼겹살: "samgyeop", 목살: "samgyeop", 흑돼지: "heukdwaeji", 돼지고기: "porkbbq", 한우: "hanwoo", 소고기: "beefbbq", 대창: "gopchang", 양대창: "gopchang",
  해산물: "seafood", 해물: "seafood", 회: "hoe", 횟집: "hoe", 활어회: "hoe", 대게: "crab", 장어: "eel", 곰장어: "kkomjang", 낙지: "nakji", 주꾸미: "jukkumi", 쭈꾸미: "jukkumi", 오징어: "squid", 문어: "octopus", 갈치: "galchi", 갈치조림: "galchi", 고등어: "godeungeo", 전복: "abalone", 전복죽: "abalone", 아구찜: "agu", 복국: "bok", 복집: "bok", 해물탕: "haemul", 생선탕: "maeun", 굴: "oyster", 성게: "seongge",
  국수: "noodle", 면요리: "noodle", 메밀: "memil", 냉면집: "naengmyeon", 국밥: "soup", 탕: "soup", 찌개: "soup", 순대국: "sundaeguk", 뼈해장국: "gamjatang", 갈비탕: "galbitang", 한정식: "hanjeongsik", 백반: "baekban", 가정식: "baekban", 청국장: "doenjang", 두부: "dubu", 채식: "temple", 비건: "temple", vegan: "temple", vegetarian: "temple", 제육: "jeyuk",
  닭: "poultry", 통닭: "chicken", 닭도리탕: "dakbokkeum", 백숙: "baeksuk", 오리: "duck", 오리고기: "duck", 수육: "bossam", 전: "jeon", 파전: "jeon", 빈대떡: "jeon", 분식집: "snack", 분식: "snack", 붕어빵: "hotteok",
  스시: "jsushi", 초밥: "jsushi", 오마카세: "omakase", 참치: "tuna", 돈가스: "tonkatsu", 돈카츠: "tonkatsu", 덮밥: "donburi", 돈부리: "donburi", 텐동: "tendon", 타코야키: "okonomi",
  짜장면: "jjajang", 자장면: "jjajang", 짬뽕: "jjamppong", 마라: "mala", 햄버거: "burger", 수제버거: "burger", 바비큐: "usbbq", 타파스: "paella", 쌀국수: "pho", 반미: "bunbo", 카레: "curry", 케밥: "kebab",
  맥주: "beer", 맥주집: "beer", 맥줏집: "beer", 호프: "hof", 호프집: "hof", 생맥주: "hof", 수제맥주: "craft", 브루어리: "craft", 양조장: "craft", 탭룸: "craft", 막걸리: "makgeolli", 막걸리집: "makgeolli", 전통주: "tradliquor", 전통주점: "tradliquor", 우리술: "tradliquor", 포장마차: "pocha", 실내포차: "pocha", 포차거리: "pocha", 사케: "sake", 와인: "wine", 와인바: "wine", 칵테일: "cocktailbar", 위스키: "whisky", 바텐더: "cocktail", 스피크이지: "cocktailbar", 재즈: "jazz", 재즈바: "jazz", 라이브바: "jazz", 엘피바: "lp", 뮤직바: "tunes", 음악바: "tunes", 루프탑: "rooftop", 루프탑바: "rooftop",
  beer: "beer", craftbeer: "craft", brewery: "craft", taproom: "craft", wine: "wine", whiskey: "whisky", whisky: "whisky", cocktail: "cocktailbar", speakeasy: "cocktailbar", jazz: "jazz", livemusicbar: "jazz", vinylbar: "lp", rooftop: "rooftop", ricewine: "makgeolli", 啤酒: "beer", 精酿: "craft", 红酒: "wine", 葡萄酒: "wine", 威士忌: "whisky", 鸡尾酒: "cocktailbar", 米酒: "makgeolli", 爵士: "jazz", ビール: "beer", 地ビール: "craft", ワイン: "wine", ウイスキー: "whisky", カクテル: "cocktailbar", マッコリ: "makgeolli", ジャズバー: "jazz",
  커피: "coffee", 찻집: "tea", 전통찻집: "tea", 티룸: "tea", 빵집: "bakery", 빵: "bakery", 제과점: "bakery", 디저트: "dessert", 아이스크림: "gelato", 젤라또: "gelato", 팥빙수: "bingsu", 떡집: "tteok", 약과: "hangwa", 파이: "tart",
  friedchicken: "chicken", porkbelly: "samgyeop", blackpork: "heukdwaeji", koreanbeef: "hanwoo", beef: "beefbbq", pork: "porkbbq", ribs: "galbi", porksoup: "dwaejigukbap", porkricesoup: "dwaejigukbap", dwaejigukbap: "dwaejigukbap", ginsengchicken: "samgyetang", soup: "soup", stew: "soup", pancake: "jeon", hamburger: "burger", icecream: "gelato", bread: "bakery", sweets: "dessert",
  黑猪: "heukdwaeji", 黑猪肉: "heukdwaeji", 五花肉: "samgyeop", 海鲜: "seafood", 面包: "bakery", 蛋糕: "cake", 黒豚: "heukdwaeji", 海鮮: "seafood", パン: "bakery", 韓国焼肉: "bbq",
};
const WORDS = (() => {
  const m = new Map<string, string>();
  const put = (w: string, id: string) => {
    const f = flat(w);
    if (f && !m.has(f)) m.set(f, id);
  };
  for (const [w, id] of Object.entries(ALIAS)) put(w, id);
  // 이름 통째 → 나눈 조각(곱창·막창, Grilled ribs (galbi)) 차례로, 주요리를 먼저
  const all = [DISHES, KINDS, TOP].flatMap((t) => Object.keys(t).map((id) => [id, namesOf(id)] as const));
  const words = all.filter(([id]) => id !== "tavern"); // '주점·바'는 종류가 아니라 술집 칩 전체 (searchCmds)
  for (const [id, ns] of words) for (const n of ns) put(n, id);
  for (const [id, ns] of words) for (const n of ns) for (const w of n.split(/[·・(（)）]|\s&\s|、/)) if (flat(w).length > 1) put(w, id);
  return m;
})();
const TAIL = /(맛집|식당|음식점|음식|요리|전문점|가게|집|restaurants?|eats|food|cuisine|places?|shops?|餐厅|餐馆|美食|料理|のお店|の店|レストラン|グルメ)$/;
function wordKind(q: string): string | null {
  const f = flat(q);
  if (!f) return null;
  const s = f.replace(TAIL, "");
  const e = f.replace(/s$/, "");
  return WORDS.get(f) ?? (s ? WORDS.get(s) : undefined) ?? WORDS.get(e) ?? null;
}
const WHERE = (() => {
  const m = new Map<string, { area?: string; city: CityId }>();
  for (const c of CITIES) for (const n of Object.values(c.name)) m.set(flat(n), { city: c.id });
  for (const [w, c] of [["강원", "gangwon"], ["강원도", "gangwon"], ["제주도", "jeju"], ["gangwon", "gangwon"]] as [string, CityId][]) m.set(w, { city: c });
  for (const a of AREAS)
    for (const n of Object.values(a.name))
      for (const w of [n, ...n.split(/[·・,(（)）&/]/)]) {
        const f = flat(w);
        if (f.length > 1 && !m.has(f)) m.set(f, { area: a.id, city: cityOf(a) });
      }
  return m;
})();
export interface KindQuery {
  id: string;
  area?: string; // 검색어에 든 지역
  city?: CityId; // 또는 도시
}
/** 검색어가 요리 이름(+ 지역 이름)이면 그 갈래. 아니면 null */
export function matchKind(q: string): KindQuery | null {
  const all = wordKind(q);
  if (all) return { id: all };
  const t = q.trim().split(/\s+/);
  for (let i = 1; i < t.length; i++) {
    const a = t.slice(0, i).join(" "), b = t.slice(i).join(" ");
    for (const [w, k] of [[a, b], [b, a]]) {
      const at = WHERE.get(flat(w)), id = at && wordKind(k);
      if (id) return { id, ...at };
    }
  }
  return null;
}
/** 치는 중에 이어 붙여 보여 줄 요리 이름 */
export const kindLabels = (L: Locale): string[] => [GROUPS, CAFE_GROUPS, DISHES].flatMap((t) => Object.keys(t).map((id) => kindName(id, L).split(/[·・(（]/)[0].trim()));

export const KIND_TEXT: Record<Locale, { go: (where: string, what: string, n: number) => string; list: string; close: string; same: string; eat: string }> = {
  ko: { go: (w, k, n) => `${w} ${k} ${n}곳 지도에 보기`, list: "이 요리를 하는 곳", close: "가까운 다른 지역", same: "비슷한 곳 지도에 보기", eat: "맛집" },
  en: { go: (w, k, n) => `Show ${n} on the map: ${k}, ${w}`, list: "Places for this", close: "Nearby areas", same: "Show similar places on the map", eat: "Food" },
  zh: { go: (w, k, n) => `在地图上看${w}的${k} ${n}家`, list: "做这道菜的店", close: "其他地区", same: "在地图上看类似的店", eat: "美食" },
  ja: { go: (w, k, n) => `${w}の${k} ${n}軒を地図に表示`, list: "この料理の店", close: "ほかのエリア", same: "似た店を地図に表示", eat: "グルメ" },
};
