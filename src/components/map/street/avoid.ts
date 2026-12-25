/** 사람끼리 비켜 가기: 2~3초 앞을 내다보고 부딪힐 것 같으면 방향·빠르기를 조금 바꿈 (서로 반씩, 되도록 오른쪽으로).
 *  갈 수 있는 여러 걸음을 견주어 '덜 돌아가고, 덜 늦고, 안 부딪히는' 것을 고름 */

export interface Mover {
  x: number;
  z: number;
  vx: number;
  vz: number;
}
/** 어깨 반폭(m) */
export const BODY = 0.23;
/** 내다보는 시간(초) */
const LOOK = 2.6;
const ANG = [0, 0.2, -0.2, 0.42, -0.42, 0.75, -0.75, 1.2, -1.2], SPD = [1, 0.62, 0.28];
const CA = ANG.map(Math.cos), SA = ANG.map(Math.sin);

/** (ex, ez)만큼 떨어진 상대에게 (vx, vz)로 다가갈 때 거리 R이 되기까지 (초). 안 만나면 1e9, 이미 겹쳤으면 다가갈 때만 0 */
export function meetAt(ex: number, ez: number, vx: number, vz: number, R: number) {
  const c = ex * ex + ez * ez - R * R, b = ex * vx + ez * vz;
  if (b <= 0) return 1e9;
  if (c <= 0) return 0;
  const a = vx * vx + vz * vz, d = b * b - a * c;
  return d <= 0 ? 1e9 : (b - Math.sqrt(d)) / a;
}
const cost = (t: number) => (t >= LOOK ? 0 : 1.9 * (1 / (t + 0.25) - 1 / (LOOK + 0.25)));

/** 지금 빠르기 p.v*와 가고 싶은 빠르기 (gx, gz)에서 고른 걸음 → out. 돌려주는 값 = 곧장 갈 때의 위험 (0이면 비킬 일 없음)
 *  soft[i]: 1 = 상대도 반쯤 비켜 줌, 0 = 서 있거나 나만 비켜야 함 */
export function choose(p: Mover, gx: number, gz: number, O: Mover[], soft: number[], R: number, free: (x: number, z: number) => boolean, out: { x: number; z: number }) {
  out.x = gx;
  out.z = gz;
  const g = Math.hypot(gx, gz);
  if (g < 0.05 || !O.length) return 0;
  const risk = (vx: number, vz: number) => {
    let w = 0;
    for (let i = 0; i < O.length; i++) {
      const o = O[i], k = soft[i];
      // 서로 비키는 사이면 내가 절반만 바꿔도 되는 셈
      const rx = vx + (vx - p.vx) * k * 0.7 - o.vx, rz = vz + (vz - p.vz) * k * 0.7 - o.vz;
      w = Math.max(w, cost(meetAt(o.x - p.x, o.z - p.z, rx, rz, R)));
    }
    return w;
  };
  const w0 = risk(gx, gz);
  if (w0 <= 0.02) return 0;
  let best = 1e9;
  for (let a = 0; a < ANG.length; a++) {
    // 방향 (+면 오른쪽)
    const ux = gx * CA[a] - gz * SA[a], uz = gx * SA[a] + gz * CA[a];
    const side = 0.55 * Math.abs(ANG[a]) + (ANG[a] < 0 ? 0.07 : 0) + (a && !free(p.x + ux * 0.6, p.z + uz * 0.6) ? 2.5 : 0);
    if (side >= best) continue;
    for (const s of SPD) {
      const vx = ux * s, vz = uz * s, c0 = side + 0.8 * (1 - s) + (0.22 * Math.hypot(vx - p.vx, vz - p.vz)) / g;
      if (c0 >= best) continue;
      const c = c0 + risk(vx, vz);
      if (c < best) {
        best = c;
        out.x = vx;
        out.z = vz;
      }
    }
  }
  return w0;
}

/** 스쳐 지날 때 어깨를 트는 만큼 (+면 왼쪽 어깨가 뒤로). ry = 내가 보는 쪽 */
export function brush(p: Mover, ry: number, o: Mover) {
  const ex = o.x - p.x, ez = o.z - p.z, e = Math.hypot(ex, ez);
  if (e > 2.4) return 0;
  const vx = p.vx - o.vx, vz = p.vz - o.vz, v2 = vx * vx + vz * vz;
  const t = v2 > 0.02 ? Math.max(0, Math.min(0.5, (ex * vx + ez * vz) / v2)) : 0;
  const cx = ex - vx * t, cz = ez - vz * t, gap = Math.hypot(cx, cz);
  if (gap > 0.7 || e > 0.62 + 0.55 * Math.sqrt(v2)) return 0;
  const left = cx * Math.cos(ry) - cz * Math.sin(ry); // 상대가 내 왼쪽(+)·오른쪽(-)
  const k = Math.min(1, (0.72 - gap) / 0.24) * Math.min(1, Math.abs(left) / 0.12);
  return Math.sign(left) * 0.62 * k;
}
