/**
 * 콤포트 서울이 앉은 비탈: 서쪽 두텁바위로60길(0m)에서 동쪽 소월로(15m)까지. 건축가 단면도에서 잰 땅선 (scripts/blender/comfort_seoul.py 와 같은 좌표).
 * 디오라마 창의 땅(comfortSeoul.ts)과 지도·걸어보기의 언덕(SceneController)이 같은 식을 씀.
 */

/** 모형 원점(대지 북서쪽 모서리)과 방향: x 축이 정동에서 북쪽으로 13.5도 */
export const COMFORT_AT: [number, number] = [37.549416, 126.983172];
export const COMFORT_TURN = -13.5;

const line = (p: number[][], v: number) => {
  if (v <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) if (v <= p[i][0]) return p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * (v - p[i - 1][0])) / (p[i][0] - p[i - 1][0]);
  return p[p.length - 1][1];
};
const WEST = [[-60, -13], [-36, -7.4], [-20, -3.6], [-7.6, -0.12], [0.1, -0.12]];
const NORTH = [[0.1, -0.12], [0.5, 0.0], [2.6, 2.25], [5.6, 3.9], [20.7, 4.1], [21, 4.8], [22.4, 5.9], [23.8, 7.9], [25.3, 9.8], [27.3, 12.4], [30, 14.2], [33, 14.85], [60, 15.4]];
const SOUTH = [[0.1, -0.12], [0.35, 2.8], [19.5, 2.95], [21.1, 5.5], [22.1, 8.5], [23.8, 10.9], [24.8, 12.4], [28, 13.6], [29.8, 14.4], [33, 14.85], [60, 15.4]];
/** 골목의 오르내림: 남쪽으로 내려가고 북쪽으로 조금 오름 */
export const alley = (v: number) => -Math.max(0, v - 14) * 0.028 + Math.max(0, -2 - v) * 0.02;

/**
 * 땅 높이 (골목 = 0). 창은 건물이 덮는 자리를 모형의 바닥판 밑으로 내림.
 * map(지도·걸어보기): 땅이 1.5m 격자라 옹벽 앞뒤로 번지므로, 터를 양옆으로 넓혀 평평히 두고(그 틈은 모형의 Bank가 메움) 골목 가장자리도 비탈에서 띄움
 */
export function comfortLand(u: number, v: number, map = false) {
  const m = map ? 1.7 : 0;
  if (u > -m && u < 27.2 && v > 0.62 - m && v < 13.62 + m) return map ? 0 : -0.4;
  const a = alley(v) * Math.max(0, Math.min(1, 1 - (u - 2) / 26));
  if (u <= 0.1) return line(WEST, u) + a;
  const w = map && u < 2.9 ? 0.1 + Math.max(0, u - 1.3) * 1.75 : u, k = Math.max(0, Math.min(1, v / 13.6));
  const under = u > 27 && u < 33.4 && v > 4.8 && v < 9.2 ? 0.5 : 0; // 소월로로 오르는 계단 밑
  return line(NORTH, w) * (1 - k) + line(SOUTH, w) * k + a - under;
}
