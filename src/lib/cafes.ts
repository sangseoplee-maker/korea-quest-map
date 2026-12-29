import { dataFetch } from "@/lib/offline";
import type { Locale } from "./i18n";

/** OpenStreetMap에서 모은 카페 (public/cafes.json — scripts/build-cafes.mjs가 만듦, 외국어 이름은 번역). id가 sh- 면 상가정보에서 채운 곳, at- 면 주소로 놓은 새 가게 */
export interface OsmCafe {
  id: string;
  area: string;
  n: Partial<Record<Locale, string>>;
  lat: number;
  lon: number;
  addr?: string;
  web?: string;
  cu?: string; // OSM shop·cuisine 또는 상가 업종 (요리 종류는 foodkinds.json)
}

const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<OsmCafe[]> | null = null;
export function loadCafes(): Promise<OsmCafe[]> {
  return (once ??= dataFetch(`/cafes.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : { cafes: [] }))
    .then((j: { cafes?: OsmCafe[] }) => (j.cafes ?? []).filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lon)))
    .catch(() => []));
}
