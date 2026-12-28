import { dataFetch } from "@/lib/offline";
import type { Locale } from "./i18n";

/** 술집·바 (public/bars.json — scripts/build-bars.mjs가 OpenStreetMap·상가정보로 만듦). 종류는 foodkinds.json의 BAR_GROUPS 갈래 */
export interface BarSpot {
  id: string;
  area: string;
  n: Partial<Record<Locale, string>>;
  lat: number;
  lon: number;
  addr?: string;
  web?: string;
  k: string; // "craft,pub"
}

const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<BarSpot[]> | null = null;
export function loadBars(): Promise<BarSpot[]> {
  return (once ??= dataFetch(`/bars.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : { bars: [] }))
    .then((j: { bars?: BarSpot[] }) => (j.bars ?? []).filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lon)))
    .catch(() => []));
}

/** 술을 파는 곳의 카드에 붙는 안내 (청소년 보호법: 만 19세가 되는 해의 1월 1일부터) */
export const AGE_NOTE: Record<Locale, string> = {
  ko: "술은 만 19세가 되는 해부터 살 수 있어요. 신분증을 챙기세요.",
  en: "To drink in Korea you must be turning 19 this year or older. Bring your passport.",
  zh: "在韩国，年满19岁的当年起才可饮酒，请随身携带护照。",
  ja: "韓国でお酒が飲めるのは、満19歳になる年からです。パスポートをお持ちください。",
};
