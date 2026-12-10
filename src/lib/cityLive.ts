// 서울시 실시간 도시데이터 (Supabase 서버 함수 citylive 경유, 5분 캐시)
import type { Locale } from "./i18n";
import { SUPABASE_URL } from "./supabaseConfig";

const FN = `${SUPABASE_URL}/functions/v1/citylive`;

export type CityItem = {
  code: string; name: string; area: string; lat: number; lon: number;
  cg?: string; pMin?: number; pMax?: number; road?: string; acc: number; u: string;
};
export type CityDetail = {
  code: string; name: string; area: string; lat: number; lon: number;
  cg?: string; cgMsg?: string; pMin?: number; pMax?: number; pt?: string;
  fc: { t?: string; lv?: string; min?: number; max?: number }[];
  road: { idx?: string; spd?: number; msg?: string; t?: string };
  subs: { nm?: string; line?: string; arr: { line?: string; dir?: string; msg?: string }[] }[];
  buses: { nm?: string; ars?: string }[];
  prk: { nm?: string; cap?: number; pay?: string }[];
  bike: { nm?: string; cnt?: number; rack?: number }[];
  acc: { type?: string; d?: string; info?: string; end?: string }[];
  w: { temp?: number; pcp?: string; pm10?: string; pm25?: string; air?: string };
  cm?: string; u: string;
};

export async function fetchCityLive(): Promise<CityItem[]> {
  const r = await fetch(FN);
  if (!r.ok) throw new Error(String(r.status));
  const j = await r.json();
  return (j.items || []) as CityItem[];
}
export async function fetchCityDetail(code: string): Promise<CityDetail> {
  const r = await fetch(`${FN}?code=${encodeURIComponent(code)}`);
  if (!r.ok) throw new Error(String(r.status));
  return (await r.json()) as CityDetail;
}

/** 혼잡도 단계 0~3 (여유·보통·약간 붐빔·붐빔) */
export function cgLevel(cg?: string): number {
  if (!cg) return -1;
  if (cg.includes("약간")) return 2;
  if (cg.includes("붐빔")) return 3;
  if (cg.includes("보통")) return 1;
  if (cg.includes("여유")) return 0;
  return -1;
}
export const CG_COLOR = ["#2fb36b", "#f2b705", "#ff8a3d", "#e8414e"];
export function roadLevel(idx?: string) {
  return idx === "원활" ? 0 : idx === "서행" ? 1 : idx === "정체" ? 2 : -1;
}

export const CL: Record<Locale, {
  toggle: string; title: string; cg: string[]; road: string[]; people: string; roadT: string; kmh: string;
  forecast: string; subway: string; bus: string; parking: string; bike: string; bikes: string; acc: string;
  weather: string; src: string; at: string; loading: string; fail: string; spaces: string; paid: string; free: string;
  legend: string; cm: string; dust: string; until: string; dirSuffix: string; noArr: string;
}> = {
  ko: {
    toggle: "실시간 혼잡·교통", title: "실시간 현황", cg: ["여유", "보통", "약간 붐빔", "붐빔"], road: ["원활", "서행", "정체"],
    people: "명", roadT: "주변 도로", kmh: "km/h", forecast: "앞으로 12시간 혼잡 예측", subway: "지하철 도착", bus: "버스 정류소",
    parking: "공영·주요 주차장", bike: "따릉이 대여소", bikes: "대", acc: "사고·통제", weather: "날씨", src: "출처: 서울시 실시간 도시데이터",
    at: "기준", loading: "불러오는 중…", fail: "실시간 정보를 불러오지 못했어요", spaces: "면", paid: "유료", free: "무료",
    legend: "인파", cm: "상권 분위기", dust: "미세먼지", until: "해제 예정", dirSuffix: "행", noArr: "도착 정보 없음",
  },
  en: {
    toggle: "Live crowds & traffic", title: "Live status", cg: ["Relaxed", "Normal", "Busy", "Crowded"], road: ["Smooth", "Slow", "Jammed"],
    people: " people", roadT: "Nearby roads", kmh: "km/h", forecast: "Crowd forecast, next 12 h", subway: "Subway arrivals", bus: "Bus stops",
    parking: "Public parking", bike: "Ttareungyi bike stations", bikes: " bikes", acc: "Accidents & closures", weather: "Weather",
    src: "Source: Seoul Real-time City Data", at: "as of", loading: "Loading…", fail: "Couldn't load live data", spaces: " spaces",
    paid: "Paid", free: "Free", legend: "Crowds", cm: "Shopping street mood", dust: "Fine dust", until: "expected to clear",
    dirSuffix: "-bound", noArr: "No arrival info",
  },
  zh: {
    toggle: "实时人流·交通", title: "实时状况", cg: ["宽松", "一般", "稍拥挤", "拥挤"], road: ["畅通", "缓行", "拥堵"],
    people: "人", roadT: "周边道路", kmh: "km/h", forecast: "未来12小时人流预测", subway: "地铁到站", bus: "公交车站",
    parking: "公共停车场", bike: "首尔公共自行车", bikes: "辆", acc: "事故·管制", weather: "天气", src: "来源：首尔市实时城市数据",
    at: "更新", loading: "加载中…", fail: "无法加载实时信息", spaces: "个车位", paid: "收费", free: "免费",
    legend: "人流", cm: "商圈氛围", dust: "微尘", until: "预计解除", dirSuffix: "方向", noArr: "暂无到站信息",
  },
  ja: {
    toggle: "リアルタイム混雑・交通", title: "リアルタイム状況", cg: ["ゆったり", "普通", "やや混雑", "混雑"], road: ["順調", "徐行", "渋滞"],
    people: "人", roadT: "周辺道路", kmh: "km/h", forecast: "今後12時間の混雑予測", subway: "地下鉄の到着", bus: "バス停",
    parking: "公営駐車場", bike: "タルンイ(公共自転車)", bikes: "台", acc: "事故・規制", weather: "天気", src: "出典：ソウル市リアルタイム都市データ",
    at: "時点", loading: "読み込み中…", fail: "リアルタイム情報を読み込めませんでした", spaces: "台分", paid: "有料", free: "無料",
    legend: "人出", cm: "商店街の賑わい", dust: "PM", until: "解除予定", dirSuffix: "行き", noArr: "到着情報なし",
  },
};
