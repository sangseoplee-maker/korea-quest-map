import { dataFetch } from "@/lib/offline";
import type { Locale } from "./i18n";

/**
 * 미쉐린 가이드 서울 & 부산 스타·빕 구르망 식당 (public/michelin.json — scripts/build-michelin.mjs가 만듦).
 * 명단은 공식 발표를 옮겨 적은 이름·등급·요리 종류뿐, 좌표는 OpenStreetMap.
 * 미쉐린 로고·별 그림은 쓰지 않고 글자로만 표시.
 * 연도별 선정 기록(h)은 src/data/michelinHistory.json에서 — 판이 바뀔 때마다 쌓임.
 */
export interface MichelinSpot {
  id: string;
  g: 0 | 1 | 2 | 3; // 스타 수, 0 = 빕 구르망
  n: { ko: string; en: string };
  cu: [string, string]; // 요리 종류 [한국어, 영어]
  lat: number;
  lon: number;
  city?: "busan"; // 미쉐린 가이드 서울 & 부산의 부산 편
  h?: string; // 해마다 한 글자 (years 차례): 3·2·1 스타, b 빕 구르망, - 별·빕 없음, ? 확인 못 함
}
/** 예전에 별·빕 구르망이었지만 지금 명단에는 없는 곳 */
export type MichelinPast = Omit<MichelinSpot, "g" | "cu"> & { cu?: [string, string]; h: string };
export interface MichelinData {
  edition: string;
  years: { seoul: string[]; busan: string[] };
  items: MichelinSpot[];
  past: MichelinPast[];
}
export const NO_MICHELIN: MichelinData = { edition: "", years: { seoul: [], busan: [] }, items: [], past: [] };

const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
let once: Promise<MichelinData> | null = null;
export function loadMichelin(): Promise<MichelinData> {
  return (once ??= dataFetch(`/michelin.json?v=${VER}`)
    .then((r) => (r.ok ? r.json() : NO_MICHELIN))
    .then((j: Partial<MichelinData>) => {
      const ok = (v: { lat: number; lon: number }) => Number.isFinite(v.lat) && Number.isFinite(v.lon);
      return { edition: j.edition ?? "", years: j.years ?? NO_MICHELIN.years, items: (j.items ?? []).filter(ok), past: (j.past ?? []).filter(ok) };
    })
    .catch(() => NO_MICHELIN));
}

/** 핀 위 작은 표시: ★ 수 또는 Bib */
export const michBadge = (g: number) => (g ? "★".repeat(g) : "Bib");

/** 카드 한 줄: "미쉐린 가이드 2026 · 1스타 · 한식" */
export function michLine(m: Pick<MichelinSpot, "g" | "cu" | "city">, edition: string, l: Locale) {
  return `${michGuide(m.city, l)} ${edition} · ${gradeName(m.g, l)} · ${l === "ko" ? m.cu[0] : m.cu[1]}`;
}
export const michGuide = (city: "busan" | undefined, l: Locale) =>
  city === "busan" ? { ko: "미쉐린 가이드 부산", en: "MICHELIN Guide Busan", zh: "米其林指南釜山", ja: "ミシュランガイド・釜山" }[l] : { ko: "미쉐린 가이드 서울", en: "MICHELIN Guide Seoul", zh: "米其林指南首尔", ja: "ミシュランガイド・ソウル" }[l];
export const gradeName = (g: number, l: Locale) =>
  ({
    ko: g ? `${g}스타` : "빕 구르망",
    en: g ? `${g} Star${g > 1 ? "s" : ""}` : "Bib Gourmand",
    zh: g ? `${g}星` : "必比登推介",
    ja: g ? `${g}つ星` : "ビブグルマン",
  })[l];

/** 해마다의 등급: 0~3, null = 별·빕 구르망 없음, undefined = 확인 못 함 */
export interface CareerYear {
  y: string;
  g?: number | null;
}
export function careerYears(h: string | undefined, years: string[]): CareerYear[] {
  if (!h || h.length !== years.length) return [];
  return years.map((y, i) => ({ y, g: h[i] === "b" ? 0 : h[i] === "-" ? null : h[i] === "?" ? undefined : +h[i] }));
}

/** 경력 한 줄: "2017년 첫 판부터 10년 연속, 2025년부터 3스타" · 지금 명단에 없으면 "2018~2024년에 7번, 지금 명단에는 없음" */
export function careerSay(list: CareerYear[], l: Locale): string {
  const won = list.filter((x) => typeof x.g === "number") as { y: string; g: number }[];
  if (!won.length) return "";
  const n = won.length, a = won[0].y, z = won[n - 1].y, end = list[list.length - 1], best = Math.max(...won.map((x) => x.g));
  const span = (from: string, to: string) => (from === to ? from : `${from}–${to}`);
  const top = won.filter((x) => x.g === best), peak = { ko: `최고 ${gradeName(best, l)}(${span(top[0].y, top[top.length - 1].y)})`, en: `best: ${gradeName(best, l)} (${span(top[0].y, top[top.length - 1].y)})`, zh: `最高${gradeName(best, l)}（${span(top[0].y, top[top.length - 1].y)}）`, ja: `最高${gradeName(best, l)}（${span(top[0].y, top[top.length - 1].y)}）` }[l];
  const join = (...p: string[]) => p.filter(Boolean).join(l === "zh" ? "，" : l === "ja" ? "、" : ", ");
  if (typeof end.g !== "number") {
    const sure = !list.some((x) => x.g === undefined);
    const what = won.every((x) => x.g === best) ? gradeName(best, l) : { ko: "별·빕 구르망", en: "Star or Bib Gourmand", zh: "星级或必比登", ja: "星・ビブ" }[l];
    return join(
      {
        ko: `${span(a, z)}년에 ${what} ${n}번${sure ? "" : "(확인된 해만)"}`,
        en: `${what} ${n === 1 ? "once" : `${n} times`}, ${span(a, z)}${sure ? "" : " (confirmed years only)"}`,
        zh: `${span(a, z)}年共${n}次${what}${sure ? "" : "（仅计已确认年份）"}`,
        ja: `${span(a, z)}年に${what}${n}回${sure ? "" : "（確認できた年のみ）"}`,
      }[l],
      won.every((x) => x.g === best) ? "" : peak,
      { ko: `${end.y}년 명단에는 없음`, en: `not in the ${end.y} list`, zh: `${end.y}年名单中没有`, ja: `${end.y}年のリストにはなし` }[l],
    );
  }
  let from = list.length - 1; // 지금 등급이 이어진 첫 해
  while (from > 0 && list[from - 1].g === end.g) from--;
  const row = list.slice(list.findIndex((x) => x.y === a)).every((x) => typeof x.g === "number"); // 한 해도 안 빠짐
  const head =
    n === 1
      ? { ko: `${a}년에 처음 선정`, en: `First listed in ${a}`, zh: `${a}年首次入选`, ja: `${a}年に初選出` }
      : row && a === list[0].y
        ? { ko: `${a}년 첫 판부터 ${n}년 연속`, en: `In all ${n} editions since ${a}`, zh: `自${a}年首版起连续${n}年`, ja: `${a}年の初版から${n}年連続` }
        : row
          ? { ko: `${a}년부터 ${n}년 연속`, en: `${n} years in a row since ${a}`, zh: `自${a}年起连续${n}年`, ja: `${a}年から${n}年連続` }
          : { ko: `${a}년부터 모두 ${n}번`, en: `${n} times since ${a}`, zh: `自${a}年起共${n}次`, ja: `${a}年から計${n}回` };
  const since = { ko: `${list[from].y}년부터 ${gradeName(end.g, l)}`, en: `${gradeName(end.g, l)} since ${list[from].y}`, zh: `${list[from].y}年起${gradeName(end.g, l)}`, ja: `${list[from].y}年から${gradeName(end.g, l)}` }[l];
  return join(head[l], best > end.g ? peak : won.some((x) => x.g !== end.g) ? since : "");
}
