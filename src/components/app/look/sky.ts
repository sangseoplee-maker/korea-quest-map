// 하루의 하늘빛: 시각(분) → 땅·하늘 색과 경복궁 앞 그림 여섯 장(public/looks/sky)의 섞는 정도.
// 그림은 겨울 해 시각으로 뽑아 두었으므로, 이 달의 해 뜨고 지는 때에 맞춰 늘였다 줄임
import { RISE, SET } from "@/lib/planClock";

const W_RISE = 465, W_SET = 1040;
export const SCENES = ["0740", "1000", "1300", "1640", "1725", "2030"] as const;
const AT = [460, 600, 780, 1000, 1045, 1230];
const GROUND: [number, string][] = [[440, "#46568f"], [600, "#2069ab"], [780, "#186fb2"], [1000, "#85587c"], [1045, "#3f4f8c"], [1230, "#10294a"]];
const GLOW: [number, string][] = [[440, "#e5b7a5"], [600, "#a9d0ec"], [780, "#a3d0f0"], [1000, "#f3bb9e"], [1045, "#aba3c8"], [1230, "#33547f"]];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export interface Sun {
  rise: number;
  set: number;
  /** 끌 수 있는 처음·끝 */
  from: number;
  to: number;
}
export const sunOf = (month: number): Sun => {
  const rise = RISE[month - 1], set = SET[month - 1];
  return { rise, set, from: rise - 25, to: Math.min(1410, set + 200) };
};
/** 이 달의 시각 → 그림을 뽑은 겨울날의 시각 */
const winter = (t: number, s: Sun) => (t < s.rise ? W_RISE + (t - s.rise) : t > s.set ? W_SET + (t - s.set) : W_RISE + ((t - s.rise) / (s.set - s.rise)) * (W_SET - W_RISE));
const mix = (T: [number, string][], t: number) => {
  let i = 0;
  while (i < T.length - 2 && t > T[i + 1][0]) i++;
  const k = clamp((t - T[i][0]) / (T[i + 1][0] - T[i][0])), a = rgb(T[i][1]), b = rgb(T[i + 1][1]);
  return `rgb(${a.map((v, n) => Math.round(v + (b[n] - v) * k)).join(" ")})`;
};
export const ground = (t: number, s: Sun) => mix(GROUND, winter(t, s));
export const glow = (t: number, s: Sun) => mix(GLOW, winter(t, s));
/** 밤 정도 0~1 (해가 달로 바뀜) */
export const nightOf = (t: number, s: Sun) => clamp((winter(t, s) - 1035) / 25);
/** 그림마다의 옅기: 앞 그림 위에 뒤 그림을 겹침 */
export function weights(t: number, s: Sun): number[] {
  const w = winter(t, s);
  let i = 0;
  while (i < AT.length - 2 && w > AT[i + 1]) i++;
  const k = clamp((w - AT[i]) / (AT[i + 1] - AT[i]));
  return AT.map((_, n) => (n === i ? 1 : n === i + 1 ? k : 0));
}
/** 해 자리 (0~1, 0~1) */
export const orb = (t: number, s: Sun) => {
  const x = clamp((t - s.from) / (s.to - s.from));
  return { x, y: Math.sin(Math.PI * x) };
};
/** 지금 한국 시각 */
export const seoulNow = () => {
  const d = new Date(Date.now() + 9 * 3600e3);
  return { min: d.getUTCHours() * 60 + d.getUTCMinutes(), month: d.getUTCMonth() + 1, dow: d.getUTCDay() };
};
export const inDay = (t: number, s: Sun) => clamp(t < 240 ? t + 1440 : t, s.from, s.to);

export type Moment = "rise" | "morning" | "tue" | "noon" | "low" | "dusk" | "night";
/** 때마다 권하는 곳 (장소 id) */
export const MOMENT_PLACE: Record<Moment, string> = { rise: "jogyesa", morning: "gyeongbokgung", tue: "changdeokgung", noon: "seochon", low: "seosulla-gil", dusk: "gwanghwamun-square", night: "cheonggye-plaza" };
export function momentAt(t: number, s: Sun, dow: number): Moment {
  const L: [Moment, number][] = [["rise", s.rise + 15], [dow === 2 ? "tue" : "morning", 610], ["noon", 780], ["low", s.set - 45], ["dusk", s.set + 20], ["night", s.set + 165]];
  return L.reduce((a, b) => (Math.abs(b[1] - t) < Math.abs(a[1] - t) ? b : a))[0];
}
