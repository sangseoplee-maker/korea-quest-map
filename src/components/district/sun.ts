/**
 * 해의 방향 (NOAA 간이식). 서울 시각(UTC+9) 기준, 계절별 대표일.
 * 결과는 장면 좌표: x = 동쪽, y = 위, z = 남쪽.
 */
export type Season = "spring" | "summer" | "autumn" | "winter";

/** 계절 대표일 (1월 1일 = 1) */
export const SEASON_DAY: Record<Season, number> = { spring: 102, summer: 196, autumn: 298, winter: 20 };

export function sunDir(day: number, hour: number, lat = 37.578, lon = 126.977) {
  const g = ((2 * Math.PI) / 365) * (day - 1 + (hour - 12) / 24);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const tst = hour * 60 + eq + 4 * lon - 60 * 9;
  const ha = ((tst / 4 - 180) * Math.PI) / 180;
  const phi = (lat * Math.PI) / 180;
  const east = -Math.cos(decl) * Math.sin(ha);
  const north = Math.sin(decl) * Math.cos(phi) - Math.cos(decl) * Math.cos(ha) * Math.sin(phi);
  const up = Math.sin(decl) * Math.sin(phi) + Math.cos(decl) * Math.cos(ha) * Math.cos(phi);
  return { x: east, y: up, z: -north, elev: (Math.asin(Math.max(-1, Math.min(1, up))) * 180) / Math.PI };
}

/** 해 뜨고 지는 시각 (시, 소수) — 1분 간격으로 찾음 */
export function sunTimes(day: number) {
  let rise = 6, set = 18, prev = sunDir(day, 0).elev;
  for (let m = 1; m <= 24 * 60; m++) {
    const e = sunDir(day, m / 60).elev;
    if (prev < -0.83 && e >= -0.83) rise = m / 60;
    if (prev >= -0.83 && e < -0.83) set = m / 60;
    prev = e;
  }
  return { rise, set };
}

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
