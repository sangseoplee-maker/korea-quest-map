/** 지도 위를 달리는 차·걷는 사람이 쓸 길 그물: 지역 데이터의 길(r)·산책로(k)를 갈림길에서 끊어 잇고,
 *  큰길의 방향(나란한 두 선)·차로·신호·보도 자리·사람이 많은 곳을 셈 */
import type { AreaData } from "../areaData";
import type { StreetField } from "../street/field";
import { zoneAt } from "../street/zones";

export interface Edge {
  /** x0, z0, x1, z1 … */
  pts: Float32Array;
  cum: Float32Array;
  /** 꼭짓점마다 부드러운 방향 (dx, dz) */
  tan: Float32Array;
  len: number;
  w: number;
  /** 양 끝 갈림길 */
  a: number;
  b: number;
  /** 나란한 반대 차로까지 거리: + 왼쪽 − 오른쪽, 0 = 양방향 한 선 */
  dual: number;
  car: boolean;
  /** 사람이 길 위로 걷는 거리 (차 없는 거리·궁궐·산책로) */
  foot: boolean;
  walk: boolean;
  /** 사람 많기 */
  busy: number;
  /** 갈림길에서 비켜 멈추는 길이 (a쪽, b쪽) */
  cut: [number, number];
}
export interface Knot {
  x: number;
  z: number;
  /** 여기서 떠나는 길: 길 번호×2 + (0 앞으로 / 1 거꾸로) */
  out: number[];
  /** 신호 묶음 (-1 없음) */
  sig: number;
}
export interface Signal {
  ang: number;
  off: number;
  /** 큰길 쪽 초록 시간 비율 */
  share: number;
}
export interface Poly {
  p: number[];
  pts: number[];
  busy: number;
}
export interface Net {
  edges: Edge[];
  knots: Knot[];
  sigs: Signal[];
  polys: Poly[];
  /** 건물 자리인지 */
  solid: (x: number, z: number) => boolean;
  /** 가로수 자리 [x, z, …] */
  trees: number[];
}
export interface NetOpt {
  data: AreaData;
  hw: number;
  hd: number;
  origin: [number, number];
  area: string;
  city: string;
  /** 정밀 모형이 선 자리 (차·사람을 두지 않음) */
  taken: (x: number, z: number) => boolean;
}

export const inPoly = (x: number, z: number, f: number[]) => {
  let c = false;
  for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) {
    const zi = f[i + 1], zj = f[j + 1];
    if (zi > z !== zj > z && x < ((f[j] - f[i]) * (z - zi)) / (zj - zi) + f[i]) c = !c;
  }
  return c;
};

/** 다각형을 네모 칸 그림에 칠함 */
class Raster {
  readonly a: Uint8Array;
  readonly nx: number;
  readonly nz: number;
  constructor(readonly hw: number, readonly hd: number, readonly c: number) {
    this.nx = Math.ceil((hw * 2) / c);
    this.nz = Math.ceil((hd * 2) / c);
    this.a = new Uint8Array(this.nx * this.nz);
  }
  fill(p: number[], from: number, v: number) {
    let z0 = 1e9, z1 = -1e9;
    for (let i = from + 1; i < p.length; i += 2) {
      z0 = Math.min(z0, p[i]);
      z1 = Math.max(z1, p[i]);
    }
    const n = (p.length - from) >> 1, X: number[] = [];
    for (let k = Math.max(0, Math.floor((z0 + this.hd) / this.c)); k <= Math.min(this.nz - 1, Math.floor((z1 + this.hd) / this.c)); k++) {
      const z = (k + 0.5) * this.c - this.hd;
      X.length = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const ax = p[from + j * 2], az = p[from + j * 2 + 1], bx = p[from + i * 2], bz = p[from + i * 2 + 1];
        if (az > z !== bz > z) X.push(ax + ((bx - ax) * (z - az)) / (bz - az));
      }
      X.sort((a, b) => a - b);
      for (let i = 0; i + 1 < X.length; i += 2) {
        const i0 = Math.max(0, Math.ceil((X[i] + this.hw) / this.c - 0.5)), i1 = Math.min(this.nx - 1, Math.floor((X[i + 1] + this.hw) / this.c - 0.5));
        if (i1 >= i0) this.a.fill(v, k * this.nx + i0, k * this.nx + i1 + 1);
      }
    }
  }
  at(x: number, z: number) {
    const i = Math.floor((x + this.hw) / this.c), k = Math.floor((z + this.hd) / this.c);
    return i < 0 || k < 0 || i >= this.nx || k >= this.nz ? 0 : this.a[k * this.nx + i];
  }
}

/** 길 위의 자리: d=1이면 거꾸로 갈 때. off = 가는 쪽 오른쪽으로 비킨 거리. o에 [x, z, 가는 쪽 dx, dz]를 적음 */
export function along(e: Edge, d: number, s: number, off: number, o: Float64Array) {
  const u = d ? e.len - s : s, c = e.cum, p = e.pts, T = e.tan;
  let lo = 0, hi = c.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (c[m] <= u) lo = m;
    else hi = m;
  }
  const f = Math.max(0, Math.min(1, (u - c[lo]) / (c[hi] - c[lo] || 1))), i = lo * 2, j = hi * 2;
  let dx = T[i] + (T[j] - T[i]) * f, dz = T[i + 1] + (T[j + 1] - T[i + 1]) * f;
  const l = Math.sqrt(dx * dx + dz * dz) || 1, g = d ? -1 / l : 1 / l;
  dx *= g;
  dz *= g;
  o[0] = p[i] + (p[j] - p[i]) * f - dz * off;
  o[1] = p[i + 1] + (p[j + 1] - p[i + 1]) * f + dx * off;
  o[2] = dx;
  o[3] = dz;
  return o;
}

/** 실제 지형·언덕의 길 윗면 높이 (길 띠의 바탕 높이를 뺀 값). 길 띠는 10m 마디마다 앞뒤로 너비 반만큼 겹쳐 놓은 판이라
 *  (SceneController.addRoads) 땅보다 불룩함 — 그 판들 가운데 가장 높은 것을 재어 둠 */
export function roadTop(heightAt: (x: number, z: number) => number) {
  const memo = new Map<Edge, Float32Array>(), D = 2.5;
  const make = (e: Edge) => {
    const n = Math.max(2, Math.ceil(e.len / D) + 1), T = new Float32Array(n * 2).fill(-1e9), h = e.w / 2;
    for (let j = 0; j + 1 < e.cum.length; j++) {
      const sl = e.cum[j + 1] - e.cum[j];
      if (sl < 0.01) continue;
      const x = e.pts[j * 2], z = e.pts[j * 2 + 1], dx = (e.pts[j * 2 + 2] - x) / sl, dz = (e.pts[j * 2 + 3] - z) / sl, m = Math.max(1, Math.ceil(sl / 10));
      for (let k = 0; k < m; k++) {
        const a = (sl * k) / m - h, b = (sl * (k + 1)) / m + h;
        const y = [-h, h].map((o) => [a, b].map((s) => heightAt(x + dx * s - dz * o, z + dz * s + dx * o)));
        const i0 = Math.max(0, Math.ceil(((e.cum[j] + a) / e.len) * (n - 1))), i1 = Math.min(n - 1, Math.floor(((e.cum[j] + b) / e.len) * (n - 1)));
        for (let i = i0; i <= i1; i++) {
          const f = ((e.len * i) / (n - 1) - e.cum[j] - a) / (b - a);
          for (const q of [0, 1]) T[i * 2 + q] = Math.max(T[i * 2 + q], y[q][0] + (y[q][1] - y[q][0]) * f);
        }
      }
    }
    return T;
  };
  /** s = 길 처음부터, o = 오른쪽으로 비킨 거리 */
  return (e: Edge, s: number, o: number) => {
    let T = memo.get(e);
    if (!T) memo.set(e, (T = make(e)));
    const n = T.length / 2, f = Math.max(0, Math.min(n - 1.001, (s / e.len) * (n - 1))), i = Math.floor(f) * 2, u = f - Math.floor(f);
    const l = T[i] + (T[i + 2] - T[i]) * u, r = T[i + 1] + (T[i + 3] - T[i + 1]) * u;
    return l + (r - l) * Math.max(0, Math.min(1, o / e.w + 0.5));
  };
}

/** 차로 가운데 자리들 (가는 쪽 오른쪽으로 m, 안쪽 차로부터) */
export function lanesOf(e: Edge): number[] {
  if (e.dual) {
    const lim = -(Math.abs(e.dual) / 2 - 1.3);
    const L = e.w >= 18 ? [-3.2, 0, 3.2] : e.w >= 14 ? [-1.7, 1.7] : [0];
    const q = L.filter((o) => o >= lim);
    return q.length ? q : [1.6];
  }
  return e.w >= 18 ? [2.1, 5.5] : e.w >= 14 ? [1.9, 5] : e.w >= 11 ? [2.6] : e.w >= 8 ? [1.9] : e.w >= 7 ? [1.6] : [1.3];
}
/** 그 방향으로 차가 갈 수 있는지 (일방 = 반대 차로가 왼쪽) */
export const allowed = (e: Edge, d: number) => e.car && (!e.dual || e.dual > 0 === (d === 0));

export function buildNet(o: NetOpt): Net {
  const { data, hw, hd } = o;
  const solid = new Raster(hw, hd, 2), use = new Raster(hw, hd, 8);
  for (const b of data.b) if (b[1] !== 2 && b.length > 7) solid.fill(b, 2, 1);
  for (const u of data.u ?? []) if (u.length > 6 && u[0] !== 6) use.fill(u, 1, u[0]);
  const f = { origin: o.origin, hw, hd, opt: { city: o.city, area: o.area, plain: o.area === "gyeongbok" }, use: (x: number, z: number) => use.at(x, z) } as unknown as StreetField;
  const zone = (x: number, z: number) => zoneAt(x, z, f);
  const palace = (x: number, z: number) => (data.h ?? []).some((p) => inPoly(x, z, p));

  // ── 갈림길에서 끊기
  const inside = (x: number, z: number) => Math.abs(x) <= hw && Math.abs(z) <= hd;
  type Way = { w: number; pts: number[] };
  const ways: Way[] = [];
  const cutIn = (w: number, p: number[]) => {
    // 지도 네모 밖 토막은 버리고, 가장자리에 걸친 토막은 가장자리까지만
    let run: number[] = [];
    const flush = () => {
      if (run.length >= 4) ways.push({ w, pts: run });
      run = [];
    };
    for (let i = 0; i + 1 < p.length; i += 2) {
      const x = p[i], z = p[i + 1], ok = inside(x, z);
      if (i) {
        const px = p[i - 2], pz = p[i - 1], pk = inside(px, pz);
        if (ok !== pk) {
          let a = 0, b = 1;
          for (let k = 0; k < 18; k++) {
            const m = (a + b) / 2;
            if (inside(px + (x - px) * m, pz + (z - pz) * m) === pk) a = m;
            else b = m;
          }
          const q = pk ? a : b;
          run.push(px + (x - px) * q, pz + (z - pz) * q);
          if (pk) flush();
        }
      }
      if (ok) run.push(x, z);
    }
    flush();
  };
  for (const l of data.r) if (l.length >= 5) cutIn(l[0], l.slice(1));
  for (const l of data.k ?? []) if (l.length >= 4) cutIn(2, l);

  const id = (x: number, z: number) => Math.round(x * 10) * 1e6 + Math.round(z * 10);
  const uses = new Map<number, number>();
  for (const w of ways) for (let i = 0; i < w.pts.length; i += 2) uses.set(id(w.pts[i], w.pts[i + 1]), (uses.get(id(w.pts[i], w.pts[i + 1])) ?? 0) + (i === 0 || i === w.pts.length - 2 ? 2 : 1));
  const knots: Knot[] = [], at = new Map<number, number>();
  const knot = (x: number, z: number) => {
    const k = id(x, z);
    let n = at.get(k);
    if (n === undefined) {
      at.set(k, (n = knots.length));
      knots.push({ x, z, out: [], sig: -1 });
    }
    return n;
  };

  // ── 나란한 반대 차로 찾기 (큰길은 방향마다 선이 따로 있음) — 60m 칸으로 가까운 선분만
  const G = 60, big = new Map<number, number[]>(), segs: number[] = [];
  const gk = (i: number, k: number) => (i + 500) * 1000 + k + 500;
  ways.forEach((w, wi) => {
    if (w.w < 11) return;
    for (let i = 0; i + 3 < w.pts.length; i += 2) {
      const n = segs.length / 5;
      segs.push(w.pts[i], w.pts[i + 1], w.pts[i + 2], w.pts[i + 3], wi);
      const [ax, az, bx, bz] = segs.slice(-5);
      for (let gx = Math.floor((Math.min(ax, bx) - 24) / G); gx <= Math.floor((Math.max(ax, bx) + 24) / G); gx++)
        for (let gz = Math.floor((Math.min(az, bz) - 24) / G); gz <= Math.floor((Math.max(az, bz) + 24) / G); gz++) {
          const q = gk(gx, gz);
          (big.get(q) ?? big.set(q, []).get(q)!).push(n);
        }
    }
  });
  const dualOf = (w: Way, wi: number) => {
    let len = 0;
    for (let i = 2; i < w.pts.length; i += 2) len += Math.hypot(w.pts[i] - w.pts[i - 2], w.pts[i + 1] - w.pts[i - 1]);
    let sum = 0, n = 0;
    for (const q of [0.2, 0.5, 0.8]) {
      let t = len * q, i = 0, L = 0;
      for (; i + 3 < w.pts.length; i += 2) {
        L = Math.hypot(w.pts[i + 2] - w.pts[i], w.pts[i + 3] - w.pts[i + 1]);
        if (t <= L || i + 5 >= w.pts.length) break;
        t -= L;
      }
      const dx = (w.pts[i + 2] - w.pts[i]) / (L || 1), dz = (w.pts[i + 3] - w.pts[i + 1]) / (L || 1), x = w.pts[i] + dx * t, z = w.pts[i + 1] + dz * t;
      let best = 1e9, side = 0;
      for (const k of big.get(gk(Math.floor(x / G), Math.floor(z / G))) ?? []) {
        if (segs[k * 5 + 4] === wi) continue;
        const ax = segs[k * 5], az = segs[k * 5 + 1], ex = segs[k * 5 + 2] - ax, ez = segs[k * 5 + 3] - az, l = Math.hypot(ex, ez) || 1;
        if (Math.abs((ex * dx + ez * dz) / l) < 0.94) continue;
        const u = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (l * l))), qx = ax + ex * u - x, qz = az + ez * u - z, d = Math.hypot(qx, qz);
        if (d < best && d > 2.5 && d < 24 && Math.abs(qx * dx + qz * dz) < 4) {
          best = d;
          side = dz * qx - dx * qz > 0 ? 1 : -1;
        }
      }
      if (side) {
        sum += side * best;
        n++;
      }
    }
    return n >= 2 ? sum / n : 0;
  };

  const edges: Edge[] = [];
  const addEdge = (w: number, p: number[], dual: number) => {
    const n = p.length / 2, pts = new Float32Array(p), cum = new Float32Array(n), tan = new Float32Array(n * 2);
    for (let i = 1; i < n; i++) cum[i] = cum[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
    const len = cum[n - 1];
    if (len < 0.5) return;
    for (let i = 0; i < n; i++) {
      let x = 0, z = 0;
      for (const k of [i - 1, i]) {
        if (k < 0 || k + 1 >= n) continue;
        const l = cum[k + 1] - cum[k] || 1;
        x += (p[k * 2 + 2] - p[k * 2]) / l;
        z += (p[k * 2 + 3] - p[k * 2 + 1]) / l;
      }
      const l = Math.hypot(x, z) || 1;
      tan[i * 2] = x / l;
      tan[i * 2 + 1] = z / l;
    }
    const q = along({ pts, cum, tan, len } as Edge, 0, len / 2, 0, new Float64Array(4)), Z = zone(q[0], q[1]), pal = palace(q[0], q[1]), u = use.at(q[0], q[1]);
    const hit = [0.25, 0.5, 0.75].filter((k) => {
      along({ pts, cum, tan, len } as Edge, 0, len * k, 0, q);
      return o.taken(q[0], q[1]);
    }).length;
    const car = w >= 6 && !(Z.nocar && w < 14) && !pal && hit < 2;
    const walk = w < 20 && hit < 2;
    let busy = Z.busy * (u === 2 ? 1.5 : u === 1 ? 0.75 : 1) * (w >= 14 ? 1.25 : w >= 11 ? 1.1 : w === 5 ? 0.55 : w === 3 ? 0.9 : w === 2 ? 0.4 : 0.9);
    if (pal) busy = w === 2 ? 0.5 : 1.3;
    else if (Z.nocar && w >= 5) busy *= 1.5;
    const a = knot(p[0], p[1]), b = knot(p[n * 2 - 2], p[n * 2 - 1]), i = edges.length;
    edges.push({ pts, cum, tan, len, w, a, b, dual, car, foot: w < 5 || pal || (Z.nocar && w < 14), walk, busy, cut: [0, 0] });
    knots[a].out.push(i * 2);
    knots[b].out.push(i * 2 + 1);
  };
  ways.forEach((w, wi) => {
    const dual = w.w >= 11 ? dualOf(w, wi) : 0;
    let run = [w.pts[0], w.pts[1]];
    for (let i = 2; i < w.pts.length; i += 2) {
      run.push(w.pts[i], w.pts[i + 1]);
      if (i < w.pts.length - 2 && (uses.get(id(w.pts[i], w.pts[i + 1])) ?? 0) > 1) {
        addEdge(w.w, run, dual);
        run = [w.pts[i], w.pts[i + 1]];
      }
    }
    addEdge(w.w, run, dual);
  });

  // ── 신호: 큰길이 셋 이상 만나는 곳을 32m 안에서 묶음
  const cross = knots.map((k, i) => i).filter((i) => {
    const A = knots[i].out.map((k) => edges[k >> 1]).filter((e) => e.car);
    return A.length >= 3 && A.filter((e) => e.w >= 14).length >= 2 && A.filter((e) => e.w >= 11).length >= 3;
  });
  const sigs: Signal[] = [], groups: number[][] = [];
  for (const i of cross) {
    if (knots[i].sig >= 0) continue;
    const g = [i], n = groups.length;
    knots[i].sig = n;
    for (let q = 0; q < g.length; q++)
      for (const j of cross)
        if (knots[j].sig < 0 && Math.hypot(knots[j].x - knots[g[q]].x, knots[j].z - knots[g[q]].z) < 32) {
          knots[j].sig = n;
          g.push(j);
        }
    groups.push(g);
    let best = 0, ang = 0;
    for (const j of g)
      for (const k of knots[j].out) {
        const e = edges[k >> 1];
        if (!e.car || g.includes(k & 1 ? e.a : e.b)) continue;
        const t = k & 1 ? e.tan.length - 2 : 0;
        if (e.w + e.len * 1e-3 > best) {
          best = e.w + e.len * 1e-3;
          ang = Math.atan2(e.tan[t + 1], e.tan[t]);
        }
      }
    const side = g.flatMap((j) => knots[j].out).map((k) => edges[k >> 1]).filter((e) => e.car && Math.abs(Math.sin(Math.atan2(e.tan[1], e.tan[0]) - ang)) > 0.7);
    sigs.push({ ang, off: ((knots[i].x * 0.13 + knots[i].z * 0.29) % 44) + 44, share: side.some((e) => e.w >= 14) ? 0.5 : 0.62 });
  }

  // ── 갈림길에서 비키는 길이
  edges.forEach((e, i) => {
    for (const q of [0, 1] as const) {
      const K = knots[q ? e.b : e.a], others = K.out.filter((k) => k >> 1 !== i).map((k) => edges[k >> 1]);
      if (e.car) {
        const c = others.filter((x) => x.car);
        const wide = Math.max(0, ...c.filter((x) => c.length > 1 || x.w !== e.w).map((x) => x.w / 2));
        e.cut[q] = Math.min(e.len * 0.42, (c.length ? 1.5 : 0) + (c.length > 1 ? wide + 1 : 0));
      } else e.cut[q] = Math.min(e.len * 0.42, Math.max(0, ...others.map((x) => (x.w >= 11 ? x.w / 2 + 1.2 : 0.6))));
    }
  });

  // ── 광장·모래사장: 거니는 사람 자리
  const polys: Poly[] = [];
  let seed = 7919;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const spread = (p: number[], per: number, busy: number) => {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, A = 0;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      x0 = Math.min(x0, p[i]);
      x1 = Math.max(x1, p[i]);
      z0 = Math.min(z0, p[i + 1]);
      z1 = Math.max(z1, p[i + 1]);
      A += p[j] * p[i + 1] - p[i] * p[j + 1];
    }
    A = Math.abs(A) / 2;
    if (A < 120) return;
    x0 = Math.max(x0, -hw + 2);
    x1 = Math.min(x1, hw - 2);
    z0 = Math.max(z0, -hd + 2);
    z1 = Math.min(z1, hd - 2);
    const want = Math.min(420, Math.ceil(A / per)), pts: number[] = [];
    for (let k = 0; k < want * 6 && pts.length < want * 2; k++) {
      const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
      if (inPoly(x, z, p) && !solid.at(x, z) && !o.taken(x, z)) pts.push(x, z);
    }
    if (pts.length >= 6) polys.push({ p, pts, busy: busy * Math.min(1.6, zone((x0 + x1) / 2, (z0 + z1) / 2).busy) });
  };
  for (const q of data.q ?? []) spread(q, 110, 1.1);
  if (o.city !== "seoul") for (const u of data.u ?? []) if (u[0] === 6 && u.length > 6) spread(u.slice(1), 190, 0.8);

  // ── 가로수: 큰길 바깥쪽 보도
  const trees: number[] = [], P = new Float64Array(4), seen = new Raster(hw, hd, 5);
  const near = (x: number, z: number, r: number) => solid.at(x, z) || solid.at(x + r, z) || solid.at(x - r, z) || solid.at(x, z + r) || solid.at(x, z - r);
  for (const e of edges) {
    if (!e.car || e.w < 11 || e.w >= 20) continue;
    for (const side of [1, -1]) {
      if (e.dual && side === (e.dual > 0 ? -1 : 1)) continue; // 가운데 쪽
      for (let s = e.cut[0] + 5; s < e.len - e.cut[1] - 4; s += 9) {
        along(e, 0, s, side * (e.w / 2 + 1), P);
        const [x, z] = P;
        if (Math.abs(x) > hw - 4 || Math.abs(z) > hd - 4 || near(x, z, 1.6) || seen.at(x, z) || o.taken(x, z)) continue;
        const Z = zone(x, z);
        if (Z.tree === "none" || Z.nocar) continue;
        const i = Math.floor((x + hw) / 5), k = Math.floor((z + hd) / 5);
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (i + a >= 0 && k + b >= 0 && i + a < seen.nx && k + b < seen.nz) seen.a[(k + b) * seen.nx + i + a] = 1;
        trees.push(x, z);
      }
    }
  }
  // 다른 길 위에 선 나무는 뺌
  const road = new Raster(hw, hd, 1.5);
  for (const e of edges)
    if (e.w >= 5)
      for (let i = 0; i + 3 < e.pts.length; i += 2) {
        const ax = e.pts[i], az = e.pts[i + 1], bx = e.pts[i + 2], bz = e.pts[i + 3], l = Math.hypot(bx - ax, bz - az) || 1, nx = (-(bz - az) / l) * (e.w / 2), nz = ((bx - ax) / l) * (e.w / 2);
        road.fill([ax + nx, az + nz, bx + nx, bz + nz, bx - nx, bz - nz, ax - nx, az - nz], 0, 1);
      }
  const T: number[] = [];
  for (let i = 0; i < trees.length; i += 2) if (!road.at(trees[i], trees[i + 1])) T.push(trees[i], trees[i + 1]);
  return { edges, knots, sigs, polys, solid: (x, z) => solid.at(x, z) === 1, trees: T };
}
