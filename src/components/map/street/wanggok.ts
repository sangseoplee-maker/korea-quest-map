/**
 * 고성 왕곡마을 집터: OpenStreetMap 에 마을 집이 하나도 없어, 마을 가운데를 흐르는 개울(실제 지형에서 뽑은 물길) 양옆에
 * 북방식 ㄱ자 겹집을 어림으로 놓음. 걸어보기와 디오라마 창이 같이 씀 (지도 자료에는 넣지 않음).
 */
import { hash } from "./field";

/** 마을 가운데 [위도, 경도] */
export const WANGGOK: [number, number] = [38.3405, 128.4995];
/** 개울 [동, 남] m */
export const WANGGOK_STREAM: [number, number][] = [[-268, -132], [-220, -84], [-172, -68], [-124, -61], [-76, -58], [-28, -20], [20, -10], [68, 18], [116, 22], [164, 58], [212, 60], [250, 100]];

/** 집 하나: 가운데 [동, 남], 돌린 각, 몸채 반너비·반깊이, 앞으로 꺾인 마구간 길이 (0이면 네모 집) */
export interface Home {
  x: number;
  z: number;
  a: number;
  w: number;
  d: number;
  wing: number;
  side: 1 | -1;
}
export const HOMES: Home[] = (() => {
  const out: Home[] = [];
  const S = WANGGOK_STREAM;
  let n = 0;
  for (let i = 2; i + 2 < S.length; i++) {
    const [ax, az] = S[i], [bx, bz] = S[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let s = 6; s < L; s += 21)
      for (const sd of [-1, 1] as const)
        for (const row of [0, 1, 2]) {
          const h = (k: number) => hash(n * 61 + k);
          n++;
          if (h(1) < (row === 2 ? 0.45 : 0.14)) continue;
          const q = 17 + row * 23 + h(2) * 5, x = ax + ux * s - uz * q * sd + (h(3) - 0.5) * 6, z = az + uz * s + ux * q * sd + (h(4) - 0.5) * 5;
          if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 18)) continue;
          out.push({ x, z, a: 0.45 + (h(5) - 0.5) * 0.7, w: 5 + h(6) * 1.3, d: 3 + h(7) * 0.5, wing: h(8) < 0.68 ? 3.6 + h(9) * 1.4 : 0, side: h(10) < 0.5 ? 1 : -1 });
        }
  }
  return out;
})();

/** 집 바닥 다각형들 (지역 좌표). 앞(남쪽)이 마당 */
export function wanggokHomes(ox: number, oz: number): number[][] {
  return HOMES.map((h) => {
    const c = Math.cos(h.a), s = Math.sin(h.a), { w, d, wing: g, side: k } = h;
    const P: [number, number][] = g ? [[-w, -d], [w, -d], [w, d + g], [w - 4.2, d + g], [w - 4.2, d], [-w, d]] : [[-w, -d], [w, -d], [w, d], [-w, d]];
    const Q = P.map(([x, z]) => [x * k, z] as [number, number]);
    if (k < 0) Q.reverse();
    return [3.3, 0, ...Q.flatMap(([x, z]) => [+(ox + h.x + x * c + z * s).toFixed(2), +(oz + h.z - x * s + z * c).toFixed(2)])];
  });
}
