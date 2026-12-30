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

/** 도로명 번호로 어림한 자리에서 찾는 거리(m)와 바닥 넓이 차이(로그) */
const PICK = [18, 0.3];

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

/** meta[i].led = 대장 높이(m), meta[i].stat = 동네 층수 분포 [10·30·50·70·90%]. meta[i].led2 = 도로명 번호로 맞춘 것 */
export function matchHeights(id, out, meta, to) {
  const data = load(id);
  if (!data) return null;
  const CELL = 40, grid = new Map(), put = (m, k, v) => (m.get(k) ?? m.set(k, []).get(k)).push(v);
  const box = out.b.map((b, i) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let k = 2; k < b.length; k += 2) { x0 = Math.min(x0, b[k]); x1 = Math.max(x1, b[k]); z0 = Math.min(z0, b[k + 1]); z1 = Math.max(z1, b[k + 1]); }
    for (let i2 = Math.floor((x0 - 4) / CELL); i2 <= Math.floor((x1 + 4) / CELL); i2++) for (let j = Math.floor((z0 - 4) / CELL); j <= Math.floor((z1 + 4) / CELL); j++) put(grid, `${i2},${j}`, i);
    return [(x0 + x1) / 2, (z0 + z1) / 2];
  });
  const near = new Map(), LOT = 60, size = out.b.map(area2), lotsOf = out.b.map(() => new Set());
  const inCell = (x, z) => grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? [];
  data.p.forEach(([dong, at, of], n) => {
    for (let k = 0; k < at.length; k += 2) {
      const [x, z] = to(at[k], at[k + 1]);
      put(near, `${Math.floor(x / LOT)},${Math.floor(z / LOT)}`, [x, z, dong]);
      if (!of.length) continue;
      let best = -1, bd = 4; // 자리가 건물 밖에 찍혔으면 4m까지
      for (const i of inCell(x, z)) {
        const d = away(out.b[i], x, z);
        if (d < bd) { bd = d; best = i; if (!d) break; }
      }
      if (best >= 0) lotsOf[best].add(n);
    }
  });
  // 동네 분포: 가까운 필지의 법정동
  meta.forEach((m, i) => {
    const [cx, cz] = box[i], gx = Math.floor(cx / LOT), gz = Math.floor(cz / LOT);
    let bd = Infinity, dong = -1;
    for (let r = 0; r <= 5 && dong < 0; r++) for (let p = -r; p <= r; p++) for (let q = -r; q <= r; q++) if (Math.max(Math.abs(p), Math.abs(q)) === r) for (const [x, z, d] of near.get(`${gx + p},${gz + q}`) ?? []) { const l = Math.hypot(x - cx, z - cz); if (l < bd) { bd = l; dong = d; } }
    if (dong >= 0) m.stat = data.d[dong][EDGES.findIndex((e) => size[i] < e)] || undefined;
  });

  // ① 필지: 대장 한 줄은 건물 하나에만. 바닥 넓이가 비슷한 짝부터, OSM에 높이가 적힌 건물은 높이가 맞는 줄을 가져감
  const pairs = [], used = new Map(), done = new Set(); // used: 대장 줄 → 그 줄을 쓴 윤곽 넓이 합
  // 높이가 적힌 높은 건물(트레이드타워 등)이 가게 자리와 어긋나 있어도 그 줄은 이미 주인이 있는 것으로
  const tall = meta.map((m, i) => (m.known >= 60 ? i : -1)).filter((i) => i >= 0);
  data.p.forEach(([, at, of], n) => {
    for (let k = 0; k < of.length; k += 2) if (of[k] >= 600) {
      const [x, z] = to(at[0], at[1]), i = tall.find((t) => !lotsOf[t].has(n) && Math.hypot(box[t][0] - x, box[t][1] - z) < 450 && Math.abs(Math.log(meta[t].known / (of[k] / 10))) < 0.04 && Math.abs(Math.log(size[t] / of[k + 1])) < 0.3);
      if (i !== undefined) used.set(`${n}:${k}`, size[i]);
    }
  });
  // 바늘처럼 가는 고층은 큰 건물에 딸린 작은 윤곽
  const thin = (i, h) => h > 400 && h / 10 > 7 * Math.sqrt(size[i]);
  lotsOf.forEach((ls, i) => {
    for (const n of ls) {
      const of = data.p[n][2];
      for (let k = 0; k < of.length; k += 2) {
        if (thin(i, of[k]) || used.has(`${n}:${k}`)) continue;
        let s = of[k + 1] ? Math.abs(Math.log(size[i] / of[k + 1])) : 0.95;
        if (meta[i].known > 0) s += Math.min(1, Math.abs(Math.log(meta[i].known / (of[k] / 10)))) * 0.8 - 0.1;
        if (s < (of[k] >= 400 ? 0.8 : 1.1)) pairs.push([s, i, `${n}:${k}`, of[k]]); // 넓이가 세 배(고층은 두 배) 넘게 다르면 다른 건물
      }
    }
  });
  pairs.sort((a, b) => a[0] - b[0]);
  for (const [, i, key, h] of pairs) if (!done.has(i) && !used.has(key)) { done.add(i); used.set(key, size[i]); meta[i].led = h / 10; }
  lotsOf.forEach((ls, i) => {
    if (done.has(i) || !ls.size) return;
    let sum = 0, mass = 0, one = 0;
    for (const n of ls) {
      const of = data.p[n][2];
      for (let k = 0; k < of.length; k += 2) if (!used.has(`${n}:${k}`)) { sum += of[k + 1]; mass += of[k] * of[k + 1]; }
      // 필지에 한 동뿐인데 윤곽이 토막 난 것: 먼저 붙은 윤곽과 더해도 대장의 바닥 넓이 안팎일 때만
      if (of.length === 2 && !thin(i, of[0]) && (used.get(`${n}:0`) ?? 0) + size[i] < of[1] * 1.2) { one = of[0]; used.set(`${n}:0`, (used.get(`${n}:0`) ?? 0) + size[i]); }
    }
    const h = one || (sum && Math.abs(Math.log(size[i] / sum)) < 0.7 ? mass / sum : 0); // 여러 동을 한 윤곽으로 그린 것
    if (h) { done.add(i); meta[i].led = h / 10; }
  });

  // ② 가게가 없는 건물: 도로명 번호로 어림한 자리 둘레에서 바닥 넓이가 거의 같은 건물
  const put2 = (rows, free, R, tol) => {
    const c = [];
    rows.forEach(([la, lo, h, a], n) => {
      const [x, z] = to(la, lo), hit = new Set();
      for (let p = Math.floor((x - R) / CELL); p <= Math.floor((x + R) / CELL); p++) for (let q = Math.floor((z - R) / CELL); q <= Math.floor((z + R) / CELL); q++) for (const i of grid.get(`${p},${q}`) ?? []) hit.add(i);
      for (const i of hit) {
        if (!free(i)) continue;
        const e = Math.abs(Math.log(size[i] / a));
        if (e > tol || thin(i, h)) continue;
        const d = away(out.b[i], x, z);
        if (d <= R) c.push([d / R + e / tol, i, n, h]);
      }
    });
    c.sort((p, q) => p[0] - q[0]);
    const got = new Map(), took = new Set();
    for (const [, i, n, h] of c) if (!got.has(i) && !took.has(n)) { got.set(i, h / 10); took.add(n); }
    return got;
  };
  const rows = data.r ?? [], note = [];
  if (rows.length) {
    // 자리를 이미 아는 건물을 모르는 척하고 맞춰 봄: 높이가 2.5m 안으로 맞은 비율
    const t = rows.filter((r) => r[4]);
    for (const [R, tol] of [[12, 0.15], [18, 0.15], [18, 0.3], [28, 0.15], [28, 0.3]]) {
      const got = [...put2(t, () => true, R, tol)], ok = got.filter(([i, h]) => done.has(i) && Math.abs(h - meta[i].led) < 2.5).length, off = got.reduce((s, [i, h]) => s + (done.has(i) ? Math.abs(h - meta[i].led) : 0), 0);
      note.push([R, tol, t.length, got.length, ok, off]);
    }
    for (const [i, h] of put2(rows.filter((r) => !r[4]), (i) => !done.has(i) && !(meta[i].known > 0), PICK[0], PICK[1])) meta[i].led2 = h;
  }
  return { lots: done.size, roads: meta.filter((m) => m.led2).length, note };
}
