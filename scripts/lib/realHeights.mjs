/**
 * 건축물대장에서 온 실제 층수·높이(scripts/heights/<지역>.json, build-heights가 만듦)를 지도 건물에 맞춤.
 *  - 필지 자리가 들어 있는 건물 윤곽을 찾고, 한 필지에 여러 동이면 바닥 넓이가 가장 비슷한 동을 고름
 *  - 못 맞춘 건물에는 가장 가까운 필지의 법정동에서 '같은 바닥 넓이 건물들의 층수 분포'를 붙여 줌(추정에 씀)
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "../heights");
/** 바닥 넓이 칸 (m², 이보다 작은 것) */
export const EDGES = [35, 50, 70, 95, 130, 180, 260, 400, 650, 1100, 2000, 4000, Infinity];

/** 대장의 층수·높이 → 미터. 높이가 비었거나 층수와 안 맞으면(잘못 적은 것) 층수로 */
export function metres(fl, h) {
  const one = h / fl;
  return h > 0 && one >= 2.3 && (one <= 7 || (fl <= 2 && h <= 16)) ? Math.min(h, 560) : fl * 3.3 + 1;
}

const load = (id) => {
  try {
    return JSON.parse(readFileSync(join(DIR, `${id}.json`), "utf8"));
  } catch {
    return null;
  }
};
const area2 = (f) => {
  let a = 0;
  for (let i = 2, j = f.length - 2; i < f.length; j = i, i += 2) a += (f[j] - f[i]) * (f[j + 1] + f[i + 1]);
  return Math.abs(a / 2);
};
/** 윤곽 안이면 0, 밖이면 가장자리까지 거리 */
function away(f, x, z) {
  let inside = false, d = Infinity;
  for (let i = 2, j = f.length - 2; i < f.length; j = i, i += 2) {
    const ax = f[j], az = f[j + 1], bx = f[i], bz = f[i + 1], dx = bx - ax, dz = bz - az;
    if (bz > z !== az > z && x < (dx * (z - bz)) / dz + bx) inside = !inside;
    const l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
    d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return inside ? 0 : d;
}

/** meta[i].led = 대장 높이(m), meta[i].stat = 동네 층수 분포 [10·30·50·70·90%]. 맞춘 수를 돌려줌 */
export function matchHeights(id, out, meta, to) {
  const data = load(id);
  if (!data) return 0;
  const CELL = 40, grid = new Map(), put = (m, k, v) => (m.get(k) ?? m.set(k, []).get(k)).push(v);
  const box = out.b.map((b, i) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let k = 2; k < b.length; k += 2) { x0 = Math.min(x0, b[k]); x1 = Math.max(x1, b[k]); z0 = Math.min(z0, b[k + 1]); z1 = Math.max(z1, b[k + 1]); }
    for (let i2 = Math.floor((x0 - 4) / CELL); i2 <= Math.floor((x1 + 4) / CELL); i2++) for (let j = Math.floor((z0 - 4) / CELL); j <= Math.floor((z1 + 4) / CELL); j++) put(grid, `${i2},${j}`, i);
    return [(x0 + x1) / 2, (z0 + z1) / 2];
  });
  const found = out.b.map(() => []), near = new Map(), LOT = 60;
  for (const [dong, at, of] of data.p) {
    for (let k = 0; k < at.length; k += 2) {
      const [x, z] = to(at[k], at[k + 1]);
      put(near, `${Math.floor(x / LOT)},${Math.floor(z / LOT)}`, [x, z, dong]);
      if (!of.length) continue;
      let best = -1, bd = 4; // 자리가 건물 밖에 찍혔으면 4m까지
      for (const i of grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []) {
        const d = away(out.b[i], x, z);
        if (d < bd) { bd = d; best = i; if (!d) break; }
      }
      if (best >= 0) found[best].push(of);
    }
  }
  let n = 0;
  out.b.forEach((b, i) => {
    const a = area2(b), m = meta[i];
    // 동네 분포: 가까운 필지의 법정동
    const [cx, cz] = box[i], gx = Math.floor(cx / LOT), gz = Math.floor(cz / LOT);
    let bd = Infinity, dong = -1;
    for (let r = 0; r <= 5 && dong < 0; r++) for (let p = -r; p <= r; p++) for (let q = -r; q <= r; q++) if (Math.max(Math.abs(p), Math.abs(q)) === r) for (const [x, z, d] of near.get(`${gx + p},${gz + q}`) ?? []) { const l = Math.hypot(x - cx, z - cz); if (l < bd) { bd = l; dong = d; } }
    if (dong >= 0) m.stat = data.d[dong][EDGES.findIndex((e) => a < e)] || undefined;
    if (!found[i].length) return;
    let pick = 0, score = 1.1, sum = 0, mass = 0; // 바닥 넓이가 세 배 넘게 다르면 다른 건물
    for (const of of new Set(found[i])) for (let k = 0; k < of.length; k += 2) {
      const s = of[k + 1] ? Math.abs(Math.log(a / of[k + 1])) : 0.95;
      sum += of[k + 1]; mass += of[k] * of[k + 1];
      if (s < score) { score = s; pick = of[k]; }
    }
    if (!pick && sum && Math.abs(Math.log(a / sum)) < 0.7) pick = mass / sum; // 여러 동을 한 윤곽으로 그린 것
    if (pick) { m.led = pick / 10; n++; }
  });
  return n;
}
