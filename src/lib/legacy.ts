import { dataFetch } from "@/lib/offline";
import type { Locale } from "./i18n";

/**
 * '방문할 가치' 명가: 공공기관이 지정한 식당·카페 (public/legacy.json — scripts/build-legacy.mjs가 만듦)
 *  - h100: 백년가게 (중소벤처기업부 지정)
 *  - heri: 서울미래유산 (서울시 선정 노포)
 *  - t100: 서울미식 100선, d50: 서울 카페·디저트 50선 (서울시 발표)
 *  - a50: 아시아 50 베스트 레스토랑 (공식 발표 순위)
 *  - vj: 비짓제주 맛집 (제주관광공사 비짓제주 음식점 콘텐츠, 공공데이터포털 파일)
 *  - jmo: 제주 모범음식점, jhy: 제주 향토음식점 (제주특별자치도 지정 현황, 공공데이터포털 파일)
 * 좌표는 OpenStreetMap. 구글·카카오·네이버 평점은 쓰지 않음.
 */
export type LegacyKind = "h100" | "heri" | "t100" | "d50" | "a50" | "vj" | "jmo" | "jhy";
/** 제주 명단 (제주 지역에서만 칩을 보임) */
export const JEJU_KINDS: LegacyKind[] = ["vj", "jhy", "jmo"];
export interface LegacySpot {
  id: string;
  k: LegacyKind[];
  n: { ko: string; en: string };
  lat: number;
  lon: number;
  cat: "food" | "cafe";
  y?: number; // 개업 해
  cu?: [string, string]; // 음식 [한국어, 영어]
  d?: Partial<Record<LegacyKind, [string, string]>>; // 명단별 한 줄 [한국어, 영어]: 미식 100선 분야·디저트 대표 메뉴/갈래·아시아 50 순위
}
export interface LegacyData {
  ed: Partial<Record<LegacyKind, string>>; // 명단 판(해)
  items: LegacySpot[];
}

const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<LegacyData> | null = null;
export function loadLegacy(): Promise<LegacyData> {
  return (once ??= dataFetch(`/legacy.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : { items: [] }))
    .then((j: { ed?: LegacyData["ed"]; items?: LegacySpot[] }) => ({ ed: j.ed ?? {}, items: (j.items ?? []).filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lon) && v.k?.length) }))
    .catch(() => ({ ed: {}, items: [] })));
}

/** 핀 위 작은 배지 */
export const LEGACY_ICON: Record<LegacyKind, string> = { h100: "💯", heri: "🏛️", t100: "🍽️", d50: "🍰", a50: "🏆", vj: "🍊", jmo: "✅", jhy: "🥘" };
/** 배지 순서 (핀 위에 이 순서로) */
export const LEGACY_ORDER: LegacyKind[] = ["a50", "t100", "d50", "heri", "h100", "vj", "jhy", "jmo"];

export const LEGACY_NAME: Record<LegacyKind, Record<Locale, string>> = {
  h100: { ko: "백년가게", en: "Centennial Store", zh: "百年老店", ja: "百年店舗" },
  heri: { ko: "서울미래유산", en: "Seoul Future Heritage", zh: "首尔未来遗产", ja: "ソウル未来遺産" },
  t100: { ko: "서울미식 100선", en: "Taste of Seoul 100", zh: "首尔美食100选", ja: "ソウル美食100選" },
  d50: { ko: "서울 카페·디저트 50선", en: "Seoul Café & Dessert 50", zh: "首尔咖啡·甜品50选", ja: "ソウル カフェ・デザート50選" },
  a50: { ko: "아시아 50 베스트 레스토랑", en: "Asia's 50 Best Restaurants", zh: "亚洲50最佳餐厅", ja: "アジアのベストレストラン50" },
  vj: { ko: "비짓제주 맛집", en: "VISIT JEJU restaurant", zh: "VISIT JEJU 推荐餐厅", ja: "VISIT JEJU おすすめ店" },
  jmo: { ko: "제주 모범음식점", en: "Jeju Model Restaurant", zh: "济州模范餐厅", ja: "済州模範飲食店" },
  jhy: { ko: "제주 향토음식점", en: "Jeju Local Food Restaurant", zh: "济州乡土美食店", ja: "済州郷土料理店" },
};

const BY: Partial<Record<LegacyKind, Record<Locale, string>>> = {
  h100: { ko: "중소벤처기업부 지정", en: "designated by the Ministry of SMEs", zh: "韩国中小风险企业部认定", ja: "中小ベンチャー企業部指定" },
  heri: { ko: "서울시 선정 노포", en: "a long-running eatery chosen by Seoul", zh: "首尔市选定的老字号", ja: "ソウル市選定の老舗" },
  vj: { ko: "제주관광공사 소개", en: "featured by Jeju Tourism Organization", zh: "济州观光公社介绍", ja: "済州観光公社紹介" },
  jmo: { ko: "제주특별자치도 지정", en: "designated by Jeju Province", zh: "济州特别自治道指定", ja: "済州特別自治道指定" },
  jhy: { ko: "제주특별자치도 지정", en: "designated by Jeju Province", zh: "济州特别自治道指定", ja: "済州特別自治道指定" },
};

/** 카드 한 줄 (이름 뒤): "1904년 개업 · 설농탕" / "2026 · 한식" / "2026 · 4위" */
export function legacyLine(k: LegacyKind, m: Pick<LegacySpot, "y" | "cu" | "d">, l: Locale, ed?: string) {
  const parts: string[] = [];
  const d = m.d?.[k];
  if (k === "a50") {
    if (ed) parts.push(ed);
    if (d) parts.push({ ko: `${d[0]}위`, en: `No.${d[0]}`, zh: `第${d[0]}名`, ja: `${d[0]}位` }[l]);
    return parts.join(" · ");
  }
  if (k === "t100" || k === "d50") {
    if (ed) parts.push(ed);
    if (d) parts.push(l === "ko" ? d[0] : d[1]);
    return parts.join(" · ");
  }
  if (k === "heri" && m.y) parts.push({ ko: `${m.y}년 개업`, en: `since ${m.y}`, zh: `${m.y}年开业`, ja: `${m.y}年創業` }[l]);
  else if (BY[k]) parts.push(BY[k]![l]);
  if (m.cu) parts.push(l === "ko" ? m.cu[0] : m.cu[1]);
  return parts.join(" · ");
}
