/**
 * 청운문학도서관 자리의 땅 모양 (모형 좌표: 본채 남서쪽 처마 끝 = 원점, +z = 앞(정남에서 동쪽으로 15.4도), 마당 = 0)
 * 디오라마 창(cheongunLibrary.ts)과 지도의 실제 지형(terrainSites.ts)이 같이 씀
 */
export const CW_ORG: [number, number] = [37.5903191, 126.9657886];
export const CW_TURN = -15.4;
/** 마당의 바다 위 높이 (m) */
export const CW_YARD = 115.8;

const sm = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** 네모 밖까지의 거리 (안이면 0) */
export const out = (u: number, v: number, x0: number, z0: number, x1: number, z1: number) => Math.hypot(Math.max(x0 - u, 0, u - x1), Math.max(z0 - v, 0, v - z1));

/** 다시 깎은 땅 (마당 = 0). e = 고도 자료, room = 지하 열람실 자리를 파 둠 (안이 보이는 창에서만) */
export function land(u: number, v: number, e: number, room = false): number {
  // 지하 열람실 자리: 방바닥 밑으로 내려 안이 보이게
  if (room && u > 5.2 && u < 18.9 && v > 1.4 && v < 9.7) return -4.45;
  let y = e;
  // 앞마당과 그 앞길: -4.1, 남쪽으로는 자료 높이로
  const p = out(u, v, 5.4, 9.5, 20.2, 24);
  y += (-4.14 - y) * (1 - sm(0, 9, p));
  // 계단 옆 (오른쪽)
  if (u > 18.9 && u < 21.2 && v > 8.7 && v < 19) return Math.min(-0.3 - (v - 9.2) * 0.4, -0.4) - 0.3;
  // 왼쪽 옹벽 안 비탈: 담 꼭대기에 맞춤
  if (u < 5 && v > 8.7) {
    const w = -1.35 - Math.max(0, v - 9.4) * 0.27, k = 1 - sm(1, 9, 5 - u), q = out(u, v, -16.2, -9.7, 24.0, 8.7), t = 1 - sm(0.2, 9, q);
    y += (w - y) * k * (1 - sm(14, 22, v));
    y += (-0.4 - y) * t * (1 - k * 0.6);
    return u > -14 ? Math.min(y, -0.25) : y + (Math.min(y, -0.25) - y) * sm(-20, -14, u);
  }
  // 마당 단
  const q = out(u, v, -16.2, -9.7, 24.0, 8.7);
  if (v < 8.8) {
    const k = 1 - sm(0.4, 7, q);
    y += (-0.16 - y) * k;
    // 폭포 뒤 바위 언덕: 물머리(2.4m)까지
    const f = out(u, v, -23, -4.2, -18.4, -0.2);
    y += (2.25 - y) * (1 - sm(0, 4.5, f)) * sm(-16.3, -18.3, u);
  }
  return y;
}
