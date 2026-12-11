import type { Locale } from "./i18n";

/** OpenStreetMap에서 모은 카페 (public/cafes.json — scripts/build-cafes.mjs가 만듦, 외국어 이름은 번역) */
export interface OsmCafe {
  id: string;
  area: string;
  n: Partial<Record<Locale, string>>;
  lat: number;
  lon: number;
  addr?: string;
  web?: string;
  bakery?: boolean;
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<OsmCafe[]> | null = null;
export function loadCafes(): Promise<OsmCafe[]> {
  return (once ??= fetch(`${BASE}/cafes.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : { cafes: [] }))
    .then((j: { cafes?: OsmCafe[] }) => (j.cafes ?? []).filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lon)))
    .catch(() => []));
}
