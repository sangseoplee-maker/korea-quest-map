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

/** 카드 안 작은 Google 지도 (평점과 함께 보이게) */
export async function miniMap(el: HTMLElement, lat: number, lon: number, lang: string) {
  const g = await loadGmaps(lang);
  await g.importLibrary("maps");
  await g.importLibrary("marker");
  const map = new g.Map(el, { center: { lat, lng: lon }, zoom: 17, disableDefaultUI: true, gestureHandling: "none", clickableIcons: false, keyboardShortcuts: false });
  new g.Marker({ position: { lat, lng: lon }, map });
}
