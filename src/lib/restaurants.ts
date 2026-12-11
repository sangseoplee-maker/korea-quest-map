import type { Locale } from "./i18n";

/** OpenStreetMap에서 모은 식당 (public/restaurants.json — scripts/build-restaurants.mjs가 만듦, 외국어 이름은 번역) */
export interface OsmRestaurant {
  id: string;
  area: string;
  n: Partial<Record<Locale, string>>;
  lat: number;
  lon: number;
  addr?: string;
  cu?: string; // OSM cuisine (korean, japanese …)
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<OsmRestaurant[]> | null = null;
export function loadRestaurants(): Promise<OsmRestaurant[]> {
  return (once ??= fetch(`${BASE}/restaurants.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : { restaurants: [] }))
    .then((j: { restaurants?: OsmRestaurant[] }) => (j.restaurants ?? []).filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lon)))
    .catch(() => []));
}
