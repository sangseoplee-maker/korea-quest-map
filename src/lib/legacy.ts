import type { Locale } from "./i18n";

/**
 * '방문할 가치' 명가: 공공기관이 지정한 식당·카페 (public/legacy.json — scripts/build-legacy.mjs가 만듦)
 *  - h100: 백년가게 (중소벤처기업부 지정)
 *  - heri: 서울미래유산 (서울시 선정 노포)
 * 좌표는 OpenStreetMap. 구글·카카오·네이버 평점은 쓰지 않음.
 */
export type LegacyKind = "h100" | "heri";
export interface LegacySpot {
  id: string;
  k: LegacyKind[];
  n: { ko: string; en: string };
  lat: number;
  lon: number;
  cat: "food" | "cafe";
  y?: number; // 개업 해
  cu?: [string, string]; // 음식 [한국어, 영어]
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<LegacySpot[]> | null = null;
export function loadLegacy(): Promise<LegacySpot[]> {
  return (once ??= fetch(`${BASE}/legacy.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : { items: [] }))
    .then((j: { items?: LegacySpot[] }) => (j.items ?? []).filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lon) && v.k?.length))
    .catch(() => []));
}

/** 핀 위 작은 배지 */
export const LEGACY_ICON: Record<LegacyKind, string> = { h100: "💯", heri: "🏛️" };

export const LEGACY_NAME: Record<LegacyKind, Record<Locale, string>> = {
  h100: { ko: "백년가게", en: "Centennial Store", zh: "百年老店", ja: "百年店舗" },
  heri: { ko: "서울미래유산", en: "Seoul Future Heritage", zh: "首尔未来遗产", ja: "ソウル未来遺産" },
};

const BY: Record<LegacyKind, Record<Locale, string>> = {
  h100: { ko: "중소벤처기업부 지정", en: "designated by the Ministry of SMEs", zh: "韩国中小风险企业部认定", ja: "中小ベンチャー企業部指定" },
  heri: { ko: "서울시 선정 노포", en: "a long-running eatery chosen by Seoul", zh: "首尔市选定的老字号", ja: "ソウル市選定の老舗" },
};

/** 카드 한 줄: "서울미래유산 · 1904년 개업 · 설농탕" */
export function legacyLine(k: LegacyKind, m: Pick<LegacySpot, "y" | "cu">, l: Locale) {
  const parts = [LEGACY_NAME[k][l]];
  if (k === "heri" && m.y) parts.push({ ko: `${m.y}년 개업`, en: `since ${m.y}`, zh: `${m.y}年开业`, ja: `${m.y}年創業` }[l]);
  else parts.push(BY[k][l]);
  if (m.cu) parts.push(l === "ko" ? m.cu[0] : m.cu[1]);
  return parts.join(" · ");
}
