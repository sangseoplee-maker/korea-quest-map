/**
 * 지도 바닥(땅·녹지·포장·길 띠)에서 물길 자리를 실제로 도려내기
 *
 * 물길은 동서로 흐르며 되돌아가지 않으므로 "x마다 북쪽 끝 z·남쪽 끝 z" 두 줄로 나타낼 수 있음.
 * 삼각형을 x 칸마다 자른 뒤 두 줄 바깥만 남김 → 셰이더로 숨기는 게 아니라 모양이 없어지므로 그림자·틈 그늘(GTAO)도 맞음.
 */
import * as THREE from "three";

export interface Band {
  x0: number;
  dx: number;
  /** 칸 경계마다 북쪽 끝·남쪽 끝 z (n < s) */
  n: Float32Array;
  s: Float32Array;
  zmin: number;
  zmax: number;
}

/** 꺾은선 두 개(북쪽 끝, 남쪽 끝 · x가 늘어나는 점들)로 띠 만들기 */
export function makeBand(north: [number, number][], south: [number, number][], dx = 5): Band {
  const x0 = Math.min(north[0][0], south[0][0]), x1 = Math.max(north[north.length - 1][0], south[south.length - 1][0]);
  const k = Math.max(1, Math.ceil((x1 - x0) / dx));
  const at = (l: [number, number][], x: number) => {
    if (x <= l[0][0]) return l[0][1];
    for (let i = 1; i < l.length; i++) if (x <= l[i][0]) return l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * (x - l[i - 1][0])) / (l[i][0] - l[i - 1][0] || 1);
    return l[l.length - 1][1];
  };
  const n = new Float32Array(k + 1), s = new Float32Array(k + 1);
  const step = (x1 - x0) / k;
  let zmin = Infinity, zmax = -Infinity;
  for (let i = 0; i <= k; i++) {
    n[i] = at(north, x0 + i * step);
    s[i] = at(south, x0 + i * step);
    zmin = Math.min(zmin, n[i]);
    zmax = Math.max(zmax, s[i]);
  }
  return { x0, dx: step, n, s, zmin, zmax };
}

export function inBand(b: Band, x: number, z: number, pad = 0) {
  const f = (x - b.x0) / b.dx, i = Math.floor(f);
  if (i < 0 || i >= b.n.length - 1) return false;
  const t = f - i;
  return z > b.n[i] * (1 - t) + b.n[i + 1] * t - pad && z < b.s[i] * (1 - t) + b.s[i + 1] * t + pad;
}

/** 띠 가장자리까지 거리 (남북 방향, 안쪽이 음수). 띠가 없는 곳이면 1e9 */
export function bandGap(b: Band, x: number, z: number) {
  const x1 = b.x0 + b.dx * (b.n.length - 1);
  const f = Math.max(0, Math.min(b.n.length - 1.0001, (x - b.x0) / b.dx)), i = Math.floor(f), t = f - i;
  const v = Math.max(b.n[i] * (1 - t) + b.n[i + 1] * t - z, z - (b.s[i] * (1 - t) + b.s[i + 1] * t));
  const e = Math.max(b.x0 - x, x - x1);
  return e > 0 && v < 0 ? e : e > 0 ? Math.max(e, v) : v < 0 ? Math.max(e, v) : v;
}

type Vtx = number[]; // x y z + 나머지 속성

/** 볼록 다각형을 반평면 f(v) >= 0 쪽만 남기고 자름 */
function clip(poly: Vtx[], f: (v: Vtx) => number): Vtx[] {
  const out: Vtx[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if (fa >= 0 !== fb >= 0) {
      const t = fa / (fa - fb);
      out.push(a.map((v, k) => v + (b[k] - v) * t));
    }
  }
  return out;
}

/** 띠 안쪽을 도려낸 새 geometry. 자를 것이 없으면 null */
export function carveGeometry(geo: THREE.BufferGeometry, b: Band, onlyUp = false): THREE.BufferGeometry | null {
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const x1 = b.x0 + b.dx * (b.n.length - 1);
  if (bb.max.x < b.x0 || bb.min.x > x1 || bb.max.z < b.zmin || bb.min.z > b.zmax) return null;
  const names = Object.keys(geo.attributes);
  const at = names.map((k) => geo.getAttribute(k) as THREE.BufferAttribute);
  const sizes = at.map((a) => a.itemSize), total = sizes.reduce((p, c) => p + c, 0);
  const pi = names.indexOf("position");
  const base = sizes.slice(0, pi).reduce((p, c) => p + c, 0), X = base, Z = base + 2;
  const idx = geo.index;
  const triN = (idx ? idx.count : at[pi].count) / 3;
  const read = (i: number): Vtx => {
    const v: number[] = new Array(total);
    let o = 0;
    for (let k = 0; k < at.length; k++) for (let c = 0; c < sizes[k]; c++) v[o++] = at[k].array[i * at[k].itemSize + c];
    return v;
  };
  const out: number[] = [];
  const groups: { start: number; count: number; materialIndex?: number }[] = [];
  const src = geo.groups.length ? geo.groups : [{ start: 0, count: triN * 3, materialIndex: 0 }];
  let hit = false;
  const fan = (p: Vtx[]) => {
    for (let i = 1; i + 1 < p.length; i++) {
      const A = p[0], B = p[i], C = p[i + 1];
      if (Math.abs((B[X] - A[X]) * (C[Z] - A[Z]) - (C[X] - A[X]) * (B[Z] - A[Z])) < 1e-6 && Math.abs(A[X + 1] - B[X + 1]) + Math.abs(A[X + 1] - C[X + 1]) < 1e-6) continue;
      out.push(...A, ...B, ...C);
    }
  };
  for (const g of src) {
    const s0 = out.length / total;
    for (let t = g.start / 3; t < (g.start + g.count) / 3; t++) {
      const ia = idx ? idx.getX(t * 3) : t * 3, ib = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, ic = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      const tri = [read(ia), read(ib), read(ic)];
      const xa = Math.min(tri[0][X], tri[1][X], tri[2][X]), xb = Math.max(tri[0][X], tri[1][X], tri[2][X]);
      const za = Math.min(tri[0][Z], tri[1][Z], tri[2][Z]), zb = Math.max(tri[0][Z], tri[1][Z], tri[2][Z]);
      const flat = !onlyUp || (Math.abs(tri[0][X + 1] - tri[1][X + 1]) < 1e-5 && Math.abs(tri[0][X + 1] - tri[2][X + 1]) < 1e-5 && tri[0][X + 1] > -0.45);
      if (!flat || xb <= b.x0 || xa >= x1 || zb <= b.zmin || za >= b.zmax) {
        out.push(...tri[0], ...tri[1], ...tri[2]);
        continue;
      }
      const i0 = Math.max(0, Math.floor((xa - b.x0) / b.dx)), i1 = Math.min(b.n.length - 2, Math.floor((xb - b.x0) / b.dx));
      let near = false;
      for (let i = i0; i <= i1 && !near; i++) near = zb > Math.min(b.n[i], b.n[i + 1]) && za < Math.max(b.s[i], b.s[i + 1]);
      if (!near) {
        out.push(...tri[0], ...tri[1], ...tri[2]);
        continue;
      }
      hit = true;
      if (xa < b.x0) fan(clip(tri, (v) => b.x0 - v[X]));
      if (xb > x1) fan(clip(tri, (v) => v[X] - x1));
      for (let i = i0; i <= i1; i++) {
        const xl = b.x0 + i * b.dx, xr = xl + b.dx;
        const cell = clip(clip(tri, (v) => v[X] - xl), (v) => xr - v[X]);
        if (cell.length < 3) continue;
        const line = (l: Float32Array) => (v: Vtx) => l[i] + ((l[i + 1] - l[i]) * (v[X] - xl)) / b.dx;
        const N = line(b.n), S = line(b.s);
        const pn = clip(cell, (v) => N(v) - v[Z]), ps = clip(cell, (v) => v[Z] - S(v));
        if (pn.length > 2) fan(pn);
        if (ps.length > 2) fan(ps);
      }
    }
    groups.push({ start: s0, count: out.length / total - s0, materialIndex: g.materialIndex });
  }
  if (!hit) return null;
  const res = new THREE.BufferGeometry();
  const cnt = out.length / total;
  let o = 0;
  for (let k = 0; k < at.length; k++) {
    const arr = new Float32Array(cnt * sizes[k]);
    for (let i = 0; i < cnt; i++) for (let c = 0; c < sizes[k]; c++) arr[i * sizes[k] + c] = out[i * total + o + c];
    res.setAttribute(names[k], new THREE.BufferAttribute(arr, sizes[k]));
    o += sizes[k];
  }
  if (geo.groups.length) for (const g of groups) res.addGroup(g.start, g.count, g.materialIndex);
  return res;
}
