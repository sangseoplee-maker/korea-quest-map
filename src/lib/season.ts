/** 계절: 오늘 날짜의 계절과 설정에서 고른 계절 (three.js 없이 어디서나 씀) */
export type Season = "spring" | "summer" | "autumn" | "winter";

/** 사용자가 고른 계절과 효과 (지도·걸어보기·디오라마가 같이 봄) */
const pick: { s: Season | null; fx: boolean } = { s: null, fx: false };
export function pickSeason(s: Season | null, fx: boolean) {
  pick.s = s;
  pick.fx = fx;
}
export const pickedSeason = () => pick.s;
export const seasonFxOn = () => pick.fx;
/** 오늘 날짜의 계절 */
export function realSeason(now = new Date()): Season {
  const m = new Date(now.getTime() + 9 * 3600e3).getUTCMonth() + 1;
  return m >= 3 && m <= 5 ? "spring" : m >= 6 && m <= 8 ? "summer" : m >= 9 && m <= 11 ? "autumn" : "winter";
}
/** 보여 줄 계절 (나무·잔디 색): 고른 계절이 있으면 그것 */
export const season = (now = new Date()): Season => pick.s ?? realSeason(now);
/** 쌓인 눈: 겨울을 고르면 눈이 그친 뒤의 모습(늘 쌓여 있음). '지금'이 겨울이면 '눈 내리기'를 켰을 때만 */
export const snowLying = () => pick.s === "winter" || snowFalling();
/** 내리는 눈: 겨울에 '눈 내리기'를 켰을 때 */
export const snowFalling = () => pick.fx && season() === "winter";
