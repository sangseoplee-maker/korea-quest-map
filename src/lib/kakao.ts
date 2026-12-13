import type { Category } from "./places";

/**
 * 카카오 장소 검색 (실시간) — 관광공사 데이터에 없는 장소를 그때그때 지도에 더함
 *
 * 카카오 로컬 API 정책: 결과(좌표·주소 등)를 저장해 다시 쓰거나 파일로 공개하면 안 되고 실시간 호출로만 이용.
 * 장소 ID와 카카오맵 URL만 저장 가능 → 그래서 수집기(파일)가 아니라 브라우저에서 바로 부르고,
 * 결과는 화면에 보여 주는 동안만 메모리에 둠 (localStorage 등에 저장하지 않음).
 * 키: 카카오 개발자 콘솔의 JavaScript 키 (사이트 도메인 등록 필수) → NEXT_PUBLIC_KAKAO_JS_KEY
 */
const KEY = process.env.NEXT_PUBLIC_KAKAO_JS_KEY || "";
export const kakaoOn = () => !!KEY;

export interface KPlace {
  id: string; // "k-<카카오 장소 id>"
  name: string;
  kcat: string; // 카카오 분류 마지막 단계 (예: 고궁, 한식, 전통시장)
  cat: Category;
  lat: number;
  lon: number;
  addr: string;
  phone: string;
  url: string; // 카카오맵 장소 페이지
}

type KakaoDoc = {
  id: string;
  place_name: string;
  category_name: string;
  category_group_code: string;
  x: string;
  y: string;
  road_address_name: string;
  address_name: string;
  phone: string;
  place_url: string;
};
type PlacesSvc = {
  keywordSearch: (q: string, cb: (d: KakaoDoc[], st: string, pg: { hasNextPage: boolean }) => void, o?: Record<string, unknown>) => void;
  categorySearch: (c: string, cb: (d: KakaoDoc[], st: string, pg: { hasNextPage: boolean }) => void, o?: Record<string, unknown>) => void;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 카카오 SDK는 타입이 없음
export type KakaoMaps = any;
let sdk: Promise<KakaoMaps | null> | null = null;
/** 카카오 지도 SDK (지도 표시·주소 변환·장소 검색 공용, 한 번만 불러옴) */
export function kakaoMaps(): Promise<KakaoMaps | null> {
  if (!KEY || typeof window === "undefined") return Promise.resolve(null);
  sdk ??= new Promise((resolve) => {
    const done = () => {
      const k = (window as unknown as { kakao?: { maps?: KakaoMaps } }).kakao;
      if (!k?.maps) return resolve(null);
      k.maps.load(() => resolve(k.maps));
    };
    const s = document.createElement("script");
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(KEY)}&libraries=services&autoload=false`;
    s.async = true;
    s.onload = done;
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
    window.setTimeout(() => resolve(null), 10000);
  });
  return sdk;
}
function places(): Promise<PlacesSvc | null> {
  return kakaoMaps().then((m) => (m?.services ? (new m.services.Places() as PlacesSvc) : null));
}

/**
 * 도로명·지번 주소 → 좌표 (실시간, 저장 안 함: 지도를 그 자리로 옮기고 참고 점으로만 씀).
 * 최종 저장 좌표는 사장님·관리자가 지도에서 직접 찍은 핀.
 */
export async function kakaoAddress(q: string): Promise<{ lat: number; lon: number; label: string; exact: boolean }[]> {
  const m = await kakaoMaps();
  if (!m?.services || !q.trim()) return [];
  return new Promise((resolve) => {
    const t = window.setTimeout(() => resolve([]), 8000);
    new m.services.Geocoder().addressSearch(q, (d: { x: string; y: string; address_name: string; road_address?: { address_name: string; building_name?: string } | null }[], st: string) => {
      window.clearTimeout(t);
      if (st !== "OK") return resolve([]);
      resolve(
        d.slice(0, 5).map((x) => ({
          lat: +x.y,
          lon: +x.x,
          label: x.road_address ? `${x.road_address.address_name}${x.road_address.building_name ? ` (${x.road_address.building_name})` : ""}` : x.address_name,
          exact: !!x.road_address,
        })),
      );
    });
  });
}

/** 카카오 분류 → 우리 지도 분류 */
function toCat(d: KakaoDoc): Category {
  const c = d.category_name;
  // 클럽·라이브 바는 카카오에서 '음식점 > 술집' 아래에 있음 → 공연·전시로
  if (/(술집|유흥)\s*>.*(클럽|나이트)|라이브\s?(클럽|카페|바|홀|하우스)|재즈\s?바|공연장|극장|콘서트/.test(c) && !/영화/.test(c)) return "show";
  if (d.category_group_code === "CE7" || /음식점\s*>\s*카페/.test(c)) return "cafe";
  if (d.category_group_code === "FD6" || /음식점|카페|먹자골목|음식거리/.test(c)) return "food";
  if (/기념품|선물|공예품/.test(c)) return "souvenir";
  if (/전통시장|쇼핑|시장/.test(c)) return "shop";
  if (/공연장|극장|콘서트/.test(c)) return "show";
  if (/고궁|궁|문화유적|사찰|성당|교회|박물관|미술관|기념관|한옥|유적/.test(c) || d.category_group_code === "CT1") return "culture";
  if (/공원|산|숲|하천|호수|정원|수목원|해수욕장|해변/.test(c)) return "nature";
  if (/전망대|타워/.test(c)) return "view";
  return "fun";
}

function toPlace(d: KakaoDoc): KPlace {
  return {
    id: `k-${d.id}`,
    name: d.place_name,
    kcat: d.category_name.split(">").pop()?.trim() ?? "",
    cat: toCat(d),
    lat: Number(d.y),
    lon: Number(d.x),
    addr: d.road_address_name || d.address_name,
    phone: d.phone,
    url: d.place_url.replace(/^http:/, "https:"),
  };
}

/** [남, 서, 북, 동] → 카카오 rect "서,남,동,북" */
const rect = ([s, w, n, e]: number[]) => `${w},${s},${e},${n}`;

function run(fn: (cb: (d: KakaoDoc[], st: string, pg: { hasNextPage: boolean }) => void) => void): Promise<{ docs: KakaoDoc[]; more: boolean }> {
  return new Promise((resolve) => {
    let settled = false;
    const t = window.setTimeout(() => !settled && ((settled = true), resolve({ docs: [], more: false })), 8000);
    fn((d, st, pg) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(t);
      resolve({ docs: st === "OK" ? d : [], more: !!pg?.hasNextPage });
    });
  });
}

/** 분류 검색: AT4 관광명소 · CT1 문화시설 · FD6 음식점 · CE7 카페 */
export async function kakaoCategory(code: string, bbox: number[], pages = 1): Promise<KPlace[]> {
  const p = await places();
  if (!p) return [];
  const out: KPlace[] = [];
  for (let page = 1; page <= pages; page++) {
    const r = await run((cb) => p.categorySearch(code, cb, { rect: rect(bbox), page, size: 15 }));
    out.push(...r.docs.map(toPlace));
    if (!r.more) break;
  }
  return out;
}

/** 키워드 검색 (bbox가 있으면 그 안에서만) */
export async function kakaoKeyword(q: string, bbox?: number[], pages = 1): Promise<KPlace[]> {
  const p = await places();
  if (!p || !q.trim()) return [];
  const out: KPlace[] = [];
  for (let page = 1; page <= pages; page++) {
    const r = await run((cb) => p.keywordSearch(q, cb, { ...(bbox ? { rect: rect(bbox) } : {}), page, size: 15 }));
    out.push(...r.docs.map(toPlace));
    if (!r.more) break;
  }
  return out;
}

/** 카카오 검색은 한 검색어에 15곳씩 3쪽(45곳)까지 줌 */
const MAX = 3;
type KQuery = { code?: string; q?: string; pages: number; only?: Category };

/** 부산 지역에서만 더 찾는 검색어 (해수욕장·부산 대표 먹거리) */
function busanQueries(cat: string): KQuery[] {
  const beach: KQuery = { q: "해수욕장", pages: MAX, only: "nature" };
  const food: KQuery[] = ["횟집", "돼지국밥", "밀면"].map((q) => ({ q, pages: MAX, only: "food" as Category }));
  switch (cat) {
    case "all":
    case "must":
      return [beach, ...food];
    case "food":
    case "market":
      return food;
    case "view":
    case "fun":
    case "nature":
    case "outdoor":
      return [beach];
    default:
      return [];
  }
}

/** 지도 칩별로 무엇을 찾을지 (호출 수를 아끼려고 칩을 고를 때만). 결과는 저장하지 않고 화면에 띄우는 동안만 씀 */
export function kakaoQueriesFor(cat: string, city: string = "seoul"): KQuery[] {
  return [...baseQueries(cat), ...(city === "busan" ? busanQueries(cat) : [])].map((q) => ({ ...q, pages: MAX }));
}

function baseQueries(cat: string): KQuery[] {
  switch (cat) {
    case "all":
    case "must":
      return [{ code: "AT4", pages: 1 }, { q: "먹자골목", pages: 1 }, { q: "음식문화거리", pages: 1 }];
    case "culture":
      return [{ code: "AT4", pages: 2 }, { code: "CT1", pages: 1 }];
    case "food":
      return [{ q: "먹자골목", pages: 1 }, { q: "음식문화거리", pages: 1 }, { code: "FD6", pages: 2 }];
    case "cafe":
      return [{ code: "CE7", pages: 2 }];
    case "souvenir":
      return [{ q: "기념품", pages: 2, only: "souvenir" }, { q: "공예품", pages: 1, only: "souvenir" }];
    case "market":
      return [{ q: "전통시장", pages: 2 }, { q: "먹자골목", pages: 1 }, { q: "음식문화거리", pages: 1 }];
    case "show":
      return [{ code: "CT1", pages: 2 }, { q: "라이브클럽", pages: 2, only: "show" }, { q: "클럽", pages: 2, only: "show" }, { q: "공연장", pages: 1, only: "show" }, { q: "재즈바", pages: 1, only: "show" }];
    case "view":
    case "fun":
    case "nature":
    case "outdoor":
      return [{ code: "AT4", pages: 2 }];
    default:
      return [];
  }
}
