import type { Locale } from "./i18n";

/**
 * 미쉐린 가이드 서울 & 부산 스타·빕 구르망 식당 (public/michelin.json — scripts/build-michelin.mjs가 만듦).
 * 명단은 공식 발표를 옮겨 적은 이름·등급·요리 종류뿐, 좌표는 OpenStreetMap.
 * 미쉐린 로고·별 그림은 쓰지 않고 글자로만 표시.
 */
export interface MichelinSpot {
  id: string;
  g: 0 | 1 | 2 | 3; // 스타 수, 0 = 빕 구르망
  n: { ko: string; en: string };
  cu: [string, string]; // 요리 종류 [한국어, 영어]
  lat: number;
  lon: number;
  city?: "busan"; // 미쉐린 가이드 서울 & 부산의 부산 편
}
export interface MichelinData {
  edition: string;
  items: MichelinSpot[];
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<MichelinData> | null = null;
export function loadMichelin(): Promise<MichelinData> {
  return (once ??= fetch(`${BASE}/michelin.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : { edition: "", items: [] }))
    .then((j: MichelinData) => ({ edition: j.edition ?? "", items: (j.items ?? []).filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lon)) }))
    .catch(() => ({ edition: "", items: [] })));
}

/** 핀 위 작은 표시: ★ 수 또는 Bib */
export const michBadge = (g: number) => (g ? "★".repeat(g) : "Bib");

/** 카드 한 줄: "미쉐린 가이드 2026 · 1스타 · 한식" */
export function michLine(m: Pick<MichelinSpot, "g" | "cu" | "city">, edition: string, l: Locale) {
  const grade = {
    ko: m.g ? `${m.g}스타` : "빕 구르망",
    en: m.g ? `${m.g} Star${m.g > 1 ? "s" : ""}` : "Bib Gourmand",
    zh: m.g ? `${m.g}星` : "必比登推介",
    ja: m.g ? `${m.g}つ星` : "ビブグルマン",
  }[l];
  const guide = m.city === "busan" ? { ko: "미쉐린 가이드 부산", en: "MICHELIN Guide Busan", zh: "米其林指南釜山", ja: "ミシュランガイド・釜山" }[l] : { ko: "미쉐린 가이드 서울", en: "MICHELIN Guide Seoul", zh: "米其林指南首尔", ja: "ミシュランガイド・ソウル" }[l];
  return `${guide} ${edition} · ${grade} · ${l === "ko" ? m.cu[0] : m.cu[1]}`;
}
