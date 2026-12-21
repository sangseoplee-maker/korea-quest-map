/**
 * Google 평점 (식당) — Google Maps JavaScript API + Places API (New)
 *
 * Google 약관에 맞추는 방법:
 * - 평점은 저장하지 않고, 사람이 '구글 평점 보기'를 누를 때만 그 자리에서 불러옴 (요금도 누른 만큼만)
 * - 지도와 함께 보이는 Places 결과는 Google 지도 위에 보여야 하므로, 장소 카드 안의 작은 Google 지도에 함께 표시
 * - Google 로고(지도에 들어 있음)·리뷰 정책 안내를 함께 둠
 * 키(NEXT_PUBLIC_GOOGLE_MAPS_KEY, 사이트 주소로 제한한 브라우저 키)가 없으면 Google 지도 링크만 보여 줌.
 */

const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY || "";
export const gmapsOn = () => !!KEY;

export interface GRating {
  name: string;
  rating?: number;
  count?: number;
  url?: string;
  lat: number;
  lon: number;
}

/* 필요한 만큼만 타입을 적음 (@types/google.maps 없이) */
type LatLng = { lat: () => number; lng: () => number };
interface GPlace {
  displayName?: string;
  rating?: number | null;
  userRatingCount?: number | null;
  googleMapsURI?: string | null;
  location?: LatLng | null;
}
interface GMaps {
  importLibrary: (n: string) => Promise<unknown>;
  Map: new (el: HTMLElement, opt: object) => unknown;
  Marker: new (opt: object) => unknown;
}
type W = Window & { google?: { maps: GMaps }; __kqmGmapsReady?: () => void };

let loading: Promise<GMaps> | null = null;
export function loadGmaps(lang: string): Promise<GMaps> {
  if (loading) return loading;
  loading = new Promise<GMaps>((res, rej) => {
    const w = window as W;
    if (w.google?.maps?.importLibrary) return res(w.google.maps);
    w.__kqmGmapsReady = () => (w.google?.maps ? res(w.google.maps) : rej(new Error("no maps")));
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(KEY)}&v=weekly&loading=async&language=${lang}&region=KR&callback=__kqmGmapsReady`;
    s.async = true;
    s.onerror = () => {
      loading = null;
      rej(new Error("load failed"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

const dist = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => Math.hypot((a.lon - b.lon) * 88300, (a.lat - b.lat) * 110540);

/** 이름 + 위치로 가장 가까운 Google 장소의 평점 (400m 안) */
export async function googleRating(name: string, lat: number, lon: number, lang: string): Promise<GRating | null> {
  const g = await loadGmaps(lang);
  const { Place } = (await g.importLibrary("places")) as {
    Place: { searchByText: (req: object) => Promise<{ places: GPlace[] }> };
  };
  const { places } = await Place.searchByText({
    textQuery: name,
    fields: ["displayName", "rating", "userRatingCount", "googleMapsURI", "location"],
    locationBias: { center: { lat, lng: lon }, radius: 300 },
    maxResultCount: 3,
    language: lang,
    region: "kr",
  });
  const best = places
    .filter((p) => p.location)
    .map((p) => ({ p, d: dist({ lat, lon }, { lat: p.location!.lat(), lon: p.location!.lng() }) }))
    .filter((x) => x.d < 400)
    .sort((a, b) => a.d - b.d)[0]?.p;
  if (!best) return null;
  return {
    name: best.displayName ?? name,
    rating: best.rating ?? undefined,
    count: best.userRatingCount ?? undefined,
    url: best.googleMapsURI ?? undefined,
    lat: best.location!.lat(),
    lon: best.location!.lng(),
  };
}

/* ───────── 외국인 리뷰: 영어로 받은 Google 리뷰 (누를 때만, 저장 안 함, 작성자·Google 표시와 함께) */
export interface GReview {
  rating?: number;
  text: string;
  lang?: string; // 보여 주는 글의 언어
  origLang?: string; // 원문 언어
  author: string;
  authorUri?: string;
  when?: string;
}
interface GRev {
  rating?: number | null;
  text?: string | null;
  textLanguageCode?: string | null;
  originalText?: string | null;
  originalTextLanguageCode?: string | null;
  relativePublishTimeDescription?: string | null;
  authorAttribution?: { displayName?: string | null; uri?: string | null } | null;
}
export async function googleReviews(name: string, lat: number, lon: number, lang = "en"): Promise<{ url?: string; reviews: GReview[] } | null> {
  const g = await loadGmaps(lang);
  const { Place } = (await g.importLibrary("places")) as {
    Place: { searchByText: (req: object) => Promise<{ places: (GPlace & { reviews?: GRev[] | null })[] }> };
  };
  const { places } = await Place.searchByText({
    textQuery: name,
    fields: ["displayName", "location", "googleMapsURI", "reviews"],
    locationBias: { center: { lat, lng: lon }, radius: 300 },
    maxResultCount: 3,
    language: lang,
    region: "kr",
  });
  const best = places
    .filter((p) => p.location)
    .map((p) => ({ p, d: dist({ lat, lon }, { lat: p.location!.lat(), lon: p.location!.lng() }) }))
    .filter((x) => x.d < 400)
    .sort((a, b) => a.d - b.d)[0]?.p;
  if (!best) return null;
  const reviews = (best.reviews ?? [])
    .filter((r) => r.text || r.originalText)
    .map((r) => ({
      rating: r.rating ?? undefined,
      text: (r.text || r.originalText || "").trim(),
      lang: r.textLanguageCode ?? undefined,
      origLang: r.originalTextLanguageCode ?? r.textLanguageCode ?? undefined,
      author: r.authorAttribution?.displayName || "Google user",
      authorUri: r.authorAttribution?.uri ?? undefined,
      when: r.relativePublishTimeDescription ?? undefined,
    }))
    // 한국어가 원문이 아닌 리뷰(외국인)를 먼저
    .sort((a, b) => Number(a.origLang?.startsWith("ko") ?? false) - Number(b.origLang?.startsWith("ko") ?? false));
  return { url: best.googleMapsURI ?? undefined, reviews };
}

/** 카드 안 작은 Google 지도 (평점과 함께 보이게) */
export async function miniMap(el: HTMLElement, lat: number, lon: number, lang: string) {
  const g = await loadGmaps(lang);
  await g.importLibrary("maps");
  await g.importLibrary("marker");
  const map = new g.Map(el, { center: { lat, lng: lon }, zoom: 17, disableDefaultUI: true, gestureHandling: "none", clickableIcons: false, keyboardShortcuts: false });
  new g.Marker({ position: { lat, lng: lon }, map });
}

/* ───────── 구글 평점 맛집 (평점 4.3↑ · 리뷰 100↑) — 볼 때만 불러오고 저장하지 않음, Google 지도 위에만 표시 */

export const TOP_MIN_RATING = 4.3;
export const TOP_MIN_REVIEWS = 100;
/** 구글 TOP 10 탭: 리뷰 30개 이상 중 평점순 (Places minRating은 0.5 단위로 올림이라 4.3 → 실제로 4.5↑만 옴) */
export const TOP10_MIN_REVIEWS = 30;

export interface TopSpot {
  id: string;
  name: string;
  rating: number;
  count: number;
  type?: string;
  url?: string;
  lat: number;
  lon: number;
}
interface GPlaceX extends GPlace {
  id?: string;
  primaryTypeDisplayName?: string | null;
}

/**
 * 한 번 검색 (Text Search, 최대 20곳): area = [남, 서, 북, 동] 안으로 제한하거나, near 반경 안을 우선.
 * 평점 조건과 리뷰 30개 이상(TOP 10 탭 기준)에 맞고 지역 상자 안에 있는 곳만 돌려줌 — 리뷰 100개 기준은 패널에서 거름.
 */
export async function googleTopFood(q: string, lang: string, box: number[], near?: { lat: number; lon: number; r: number }): Promise<TopSpot[]> {
  const g = await loadGmaps(lang);
  const { Place } = (await g.importLibrary("places")) as {
    Place: { searchByText: (req: object) => Promise<{ places: GPlaceX[] }> };
  };
  const [s, w, n, e] = box;
  const { places } = await Place.searchByText({
    textQuery: q,
    fields: ["id", "displayName", "rating", "userRatingCount", "googleMapsURI", "location", "primaryTypeDisplayName"],
    includedType: "restaurant",
    minRating: TOP_MIN_RATING,
    maxResultCount: 20,
    language: lang,
    region: "kr",
    ...(near ? { locationBias: { center: { lat: near.lat, lng: near.lon }, radius: near.r } } : { locationRestriction: { south: s, west: w, north: n, east: e } }),
  });
  return places
    .filter((p) => p.id && p.location && (p.rating ?? 0) >= TOP_MIN_RATING && (p.userRatingCount ?? 0) >= TOP10_MIN_REVIEWS)
    .map((p) => ({
      id: p.id!,
      name: p.displayName ?? "",
      rating: p.rating!,
      count: p.userRatingCount!,
      type: p.primaryTypeDisplayName ?? undefined,
      url: p.googleMapsURI ?? undefined,
      lat: p.location!.lat(),
      lon: p.location!.lng(),
    }))
    .filter((p) => p.lat >= s && p.lat <= n && p.lon >= w && p.lon <= e);
}

/** 구글 평점 맛집 패널용 Google 지도 + 번호 표시 */
export interface TopMap {
  show: (spots: TopSpot[], onPick: (id: string) => void) => void;
  focus: (spot: TopSpot) => void;
}
export async function topMap(el: HTMLElement, box: number[], lang: string): Promise<TopMap> {
  const g = await loadGmaps(lang);
  await g.importLibrary("maps");
  type M = { fitBounds: (b: object, pad?: number) => void; panTo: (p: object) => void; setZoom: (z: number) => void };
  type Mk = { setMap: (m: M | null) => void; addListener: (ev: string, f: () => void) => void };
  const [s, w, n, e] = box;
  const map = new g.Map(el, {
    center: { lat: (s + n) / 2, lng: (w + e) / 2 },
    zoom: 15,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: false,
    clickableIcons: false,
  }) as M;
  map.fitBounds({ south: s, west: w, north: n, east: e }, 0);
  let marks: Mk[] = [];
  return {
    show(spots, onPick) {
      marks.forEach((m) => m.setMap(null));
      marks = spots.map((p, i) => {
        const mk = new g.Marker({ position: { lat: p.lat, lng: p.lon }, map, label: { text: String(i + 1), color: "#fff", fontSize: "11px", fontWeight: "700" }, title: p.name }) as Mk;
        mk.addListener("click", () => onPick(p.id));
        return mk;
      });
    },
    focus(p) {
      map.panTo({ lat: p.lat, lng: p.lon });
      map.setZoom(17);
    },
  };
}
