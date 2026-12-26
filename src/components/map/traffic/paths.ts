/** 지도 위 사람이 걷는 길: 찻길 바깥(보도·길가)·골목·산책로만. 찻길은 횡단보도에서만 건넘
 *  - 길마다 양쪽을 3m 간격으로 재어 찻길·건물에 걸리지 않는 구간(run)만 남기고
 *  - 갈림길에서는 찻길을 밟지 않고 갈 수 있는 구간끼리만 이음(link). 신호 있는 큰길과 골목 어귀엔 횡단보도(zebra) */
import { along, type Edge, type Net } from "./graph";

/** 길 한쪽의 걸을 수 있는 구간 */
export interface Run {
  /** 길 번호, 쪽(길 방향에서 본 오른쪽 1 / 왼쪽 −1) */
  e: number;
  side: 1 | -1;
  s0: number;
  s1: number;
  /** STEP마다 길 가운데에서의 거리 */
  off: Float32Array;
  /** 끝(0 = s0, 1 = s1)에서 이어지는 구간들 */
  link: [Link[], Link[]];
  /** 가운데에서 갈아탈 수 있는 횡단보도 */
  zeb: { s: number; z: Zebra; way: 0 | 1 }[];
  busy: number;
}
export interface Link {
  r: number;
  s: number;
  /** 그 구간에서 걸어갈 쪽 (+1 s가 느는 쪽) */
  d: 1 | -1;
  /** 지나는 점들 (x, z …) — 처음과 끝 포함 */
  path: number[];
  /** 골목 어귀를 건너는 이음이면 그 횡단보도들 */
  z: Zebra[] | null;
}
export interface Zebra {
  /** 양 끝 자리 */
  a: { r: number; s: number };
  b: { r: number; s: number };
  path: number[];
  len: number;
  /** 신호 (-1 없음)와 건너는 찻길의 방향 */
  sig: number;
  ang: number;
  /** 지금 건너는 사람 */
  on: { x: number; z: number }[];
  /** 횡단보도가 놓인 길과 줄무늬 구간 */
  at: { e: number; s0: number; s1: number }[];
  /** 이때까지는 새로 건너지 않음 (오래 기다린 차를 보냄) */
  hold: number;
}
export interface Paths {
  runs: Run[];
  zebras: Zebra[];
  /** 0 땅, 1 차 없는 좁은 길, 2 좁은 찻길, 3 큰길 */
  road: (x: number, z: number) => number;
}

const STEP = 3, C = 1;
export const ZEB0 = 0.8, ZEB1 = 4.6;

/** 사람이 밟지 않을 길인지 (차 없는 거리·궁궐·산책로는 길 위로 걸음) */
export const kerbed = (e: Edge) => e.w >= 5 && !e.foot;

export function buildPaths(net: Net, hw: number, hd: number, taken: (x: number, z: number) => boolean): Paths {
  const { edges, knots } = net, nx = Math.ceil((hw * 2) / C), nz = Math.ceil((hd * 2) / C), map = new Uint8Array(nx * nz), P = new Float64Array(4), Q = new Float64Array(4);
  // ── 찻길이 덮는 자리 (그려진 띠와 같게: 앞뒤로 너비 반만큼 더)
  const cover = (e: Edge, v: number) => {
    const h = e.w / 2;
    for (let i = 0; i + 3 < e.pts.length; i += 2) {
      const ax = e.pts[i], az = e.pts[i + 1], dx = e.pts[i + 2] - ax, dz = e.pts[i + 3] - az, l = Math.hypot(dx, dz);
      if (l < 0.01) continue;
      const ux = dx / l, uz = dz / l, rx = Math.abs(ux) * h + Math.abs(uz) * h;
      const i0 = Math.max(0, Math.floor((Math.min(ax, ax + dx) - rx + hw) / C)), i1 = Math.min(nx - 1, Math.floor((Math.max(ax, ax + dx) + rx + hw) / C));
      const k0 = Math.max(0, Math.floor((Math.min(az, az + dz) - rx + hd) / C)), k1 = Math.min(nz - 1, Math.floor((Math.max(az, az + dz) + rx + hd) / C));
      for (let k = k0; k <= k1; k++) {
        const z = (k + 0.5) * C - hd - az;
        for (let q = i0; q <= i1; q++) {
          const x = (q + 0.5) * C - hw - ax, a = x * ux + z * uz;
          if (a < -h || a > l + h || Math.abs(x * uz - z * ux) > h) continue;
          const j = k * nx + q;
          if (map[j] < v) map[j] = v;
        }
      }
    }
  };
  for (const e of edges) if (kerbed(e)) cover(e, !e.car ? 1 : e.w < 11 ? 2 : 3);
  const road = (x: number, z: number) => {
    const i = Math.floor((x + hw) / C), k = Math.floor((z + hd) / C);
    return i < 0 || k < 0 || i >= nx || k >= nz ? 3 : map[k * nx + i];
  };
  /** 발 디딜 수 있는 자리: 어깨 너비까지 봄 */
  const free = (x: number, z: number, dx: number, dz: number) => {
    for (const o of [-0.35, 0.35]) if (road(x - dz * o, z + dx * o) || net.solid(x - dz * o, z + dx * o)) return false;
    return Math.abs(x) < hw - 1 && Math.abs(z) < hd - 1;
  };

  // ── 구간
  const runs: Run[] = [], ends = new Map<number, number[]>(); // 갈림길 → 구간 끝 (구간×2 + 0/1)
  edges.forEach((e, i) => {
    if (!e.walk) return;
    const h = e.w / 2, k = kerbed(e);
    const cand = k ? (e.w >= 11 ? [h + 2, h + 1.4, h + 0.9, h + 0.6] : [h + 0.9, h + 0.6, h + 1.5]) : e.w <= 3 ? [0.55, 0.1] : [h - 0.9, h - 1.7, 0.4];
    for (const side of [1, -1] as const) {
      if (k && e.dual && side === (e.dual > 0 ? -1 : 1)) continue; // 중앙 분리대 쪽
      const n = Math.max(1, Math.round(e.len / STEP)), D = e.len / n;
      let off: number[] = [], from = 0;
      const flush = (j: number) => {
        if (off.length > 1 || (off.length && e.len < STEP * 1.5)) {
          const r = runs.length, s0 = from * D, s1 = Math.max(s0, (j - 1) * D);
          runs.push({ e: i, side, s0, s1, off: new Float32Array(off), link: [[], []], zeb: [], busy: e.busy });
          for (const [q, s] of [[0, s0], [1, s1]] as const)
            for (const [kn, far] of [[e.a, s], [e.b, e.len - s]] as const) if (far < 24) (ends.get(kn) ?? ends.set(kn, []).get(kn)!).push(r * 2 + q);
        }
        off = [];
      };
      for (let j = 0; j <= n; j++) {
        let c = NaN;
        for (const o of cand) {
          along(e, 0, j * D, side * o, P);
          if (free(P[0], P[1], P[2], P[3]) && !taken(P[0], P[1])) {
            c = o;
            break;
          }
        }
        if (c === c) {
          if (!off.length) from = j;
          off.push(c);
        } else flush(j);
      }
      flush(n + 1);
    }
  });
  const at = (r: Run, s: number, o = P) => along(edges[r.e], 0, s, r.side * offAt(r, s), o);

  // ── 이음: 찻길을 밟지 않고 갈 수 있는 구간 끝끼리. 차 없는 좁은 길은 짧게 건너도 됨
  const clear = (x0: number, z0: number, x1: number, z1: number, lim: number, top = 1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 0.6);
    let low = 0;
    for (let i = 1; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n, v = road(x, z);
      if (v > top || net.solid(x, z)) return false;
      if (v && (low += L / n) > lim) return false;
    }
    return true;
  };
  const mouths: [number, Link][] = [];
  for (const [kn, L] of ends) {
    const K = knots[kn], U = [...new Set(L)].map((k) => {
      const r = runs[k >> 1], q = k & 1;
      at(r, q ? r.s1 : r.s0);
      const d = q ? 1 : -1; // 구간 밖으로 나가는 쪽
      return { k, r, x: P[0], z: P[1], dx: P[2] * d, dz: P[3] * d };
    });
    for (const a of U)
      for (const b of U) {
        if (a.k >> 1 === b.k >> 1) continue;
        const D = Math.hypot(a.x - b.x, a.z - b.z);
        if (D > 26) continue;
        const la = a.r.link[a.k & 1];
        if (la.some((l) => l.r === b.k >> 1)) continue;
        let path: number[] | null = null, mouth = false;
        if (D < 0.3 || clear(a.x, a.z, b.x, b.z, 8)) path = [a.x, a.z, b.x, b.z];
        else {
          // 바깥 모퉁이: 두 보도 선이 만나는 자리로 돌아감
          const cr = a.dx * b.dz - a.dz * b.dx;
          if (Math.abs(cr) > 0.2) {
            const t = ((b.x - a.x) * b.dz - (b.z - a.z) * b.dx) / cr, u = ((b.x - a.x) * a.dz - (b.z - a.z) * a.dx) / cr;
            const cx = a.x + a.dx * t, cz = a.z + a.dz * t;
            if (t > -1 && t < 22 && u > -1 && u < 22 && Math.hypot(cx - K.x, cz - K.z) < 26 && clear(a.x, a.z, cx, cz, 8) && clear(cx, cz, b.x, b.z, 8) && !road(cx, cz)) path = [a.x, a.z, cx, cz, b.x, b.z];
          }
        }
        // 큰길 보도가 골목 어귀를 지나감 (횡단보도)
        if (!path && D < 18 && a.dx * b.dx + a.dz * b.dz < -0.7 && edges[a.r.e].w >= 11 && edges[b.r.e].w >= 11 && kerbed(edges[a.r.e]) && kerbed(edges[b.r.e]) && clear(a.x, a.z, b.x, b.z, 11, 2)) {
          path = [a.x, a.z, b.x, b.z];
          mouth = true;
        }
        if (path) {
          const l: Link = { r: b.k >> 1, s: b.k & 1 ? b.r.s1 : b.r.s0, d: b.k & 1 ? -1 : 1, path, z: mouth ? [] : null };
          la.push(l);
          if (mouth) mouths.push([kn, l]);
        }
      }
  }

  for (const p of net.polys) {
    const keep: number[] = [];
    for (let i = 0; i < p.pts.length; i += 2) if (!road(p.pts[i], p.pts[i + 1])) keep.push(p.pts[i], p.pts[i + 1]);
    p.pts = keep;
  }

  // ── 횡단보도
  const zebras: Zebra[] = [], byEdge = new Map<number, number[]>();
  runs.forEach((r, i) => (byEdge.get(r.e) ?? byEdge.set(r.e, []).get(r.e)!).push(i));
  const on = (e: number, side: number, s: number) => (byEdge.get(e) ?? []).find((r) => runs[r].side === side && runs[r].s0 - 0.1 <= s && runs[r].s1 + 0.1 >= s);
  const nearest = (e: number, side: number, s: number) => {
    // 바로 그 자리가 막혔으면 5m 안에서
    for (const d of [0, 1.5, -1.5, 3, -3, 5, -5]) {
      const r = on(e, side, s + d);
      if (r !== undefined) return { r, s: Math.max(runs[r].s0, Math.min(runs[r].s1, s + d)) };
    }
    return null;
  };
  const add = (a: { r: number; s: number }, b: { r: number; s: number }, mid: number[], sig: number, ang: number, spot: Zebra["at"]) => {
    at(runs[a.r], a.s, P);
    at(runs[b.r], b.s, Q);
    const path = [P[0], P[1], ...mid, Q[0], Q[1]];
    let len = 0;
    for (let i = 2; i < path.length; i += 2) len += Math.hypot(path[i] - path[i - 2], path[i + 1] - path[i - 1]);
    const z: Zebra = { a, b, path, len, sig, ang, on: [], at: spot, hold: 0 };
    zebras.push(z);
    runs[a.r].zeb.push({ s: a.s, z, way: 0 });
    runs[b.r].zeb.push({ s: b.s, z, way: 1 });
  };
  const O = new Float64Array(4);
  edges.forEach((e, i) => {
    if (!e.car || !kerbed(e)) return;
    for (const q of [0, 1] as const) {
      const kn = q ? e.b : e.a, K = knots[kn], far = knots[q ? e.a : e.b], c = e.cut[q];
      if (K.sig >= 0 && far.sig !== K.sig && e.w >= 11 && e.len >= c + 14) {
        // 신호 있는 큰길 (줄무늬는 marks.ts와 같은 자리)
        const s = q ? e.len - c - 2.7 : c + 2.7, ang = Math.atan2(e.tan[q ? e.tan.length - 1 : 1], e.tan[q ? e.tan.length - 2 : 0]), spot = [{ e: i, s0: q ? e.len - c - ZEB1 : c + ZEB0, s1: q ? e.len - c - ZEB0 : c + ZEB1 }];
        if (!e.dual) {
          const a = nearest(i, 1, s), b = nearest(i, -1, s);
          if (a && b) add(a, b, [], K.sig, ang, spot);
          continue;
        }
        // 나란한 두 선: 맞은편 선의 횡단보도와 이어 한 번에
        const out = e.dual > 0 ? 1 : -1, a = nearest(i, out, s);
        if (!a) continue;
        along(e, 0, s, 0, P);
        let best = -1, bd = 1e9, bs = 0, bq = 0;
        edges.forEach((f, j) => {
          if (j <= i || !f.car || !f.dual || f.w < 11) return;
          for (const p of [0, 1] as const) {
            const N = knots[p ? f.b : f.a], M = knots[p ? f.a : f.b];
            if (N.sig !== K.sig || M.sig === K.sig || f.len < f.cut[p] + 14) continue;
            const t = p ? f.len - f.cut[p] - 2.7 : f.cut[p] + 2.7;
            along(f, 0, t, 0, O);
            const dx = O[0] - P[0], dz = O[1] - P[1], D = Math.hypot(dx, dz);
            if (D < bd && D < 30 && Math.abs((dx * P[2] + dz * P[3]) / D) < 0.45 && Math.abs(O[2] * P[2] + O[3] * P[3]) > 0.85) [best, bd, bs, bq] = [j, D, t, p];
          }
        });
        if (best < 0) continue;
        const f = edges[best], b = nearest(best, f.dual > 0 ? 1 : -1, bs);
        if (!b) continue;
        along(e, 0, s, 0, P);
        along(f, 0, bs, 0, O);
        add(a, b, [P[0], P[1], O[0], O[1]], K.sig, ang, [...spot, { e: best, s0: bq ? f.len - f.cut[1] - ZEB1 : f.cut[0] + ZEB0, s1: bq ? f.len - f.cut[1] - ZEB0 : f.cut[0] + ZEB1 }]);
      } else if (e.w < 11 && e.len > 9) {
        // 큰길 보도가 골목 어귀를 지나는 자리
        const big = K.out.map((k) => edges[k >> 1]).filter((f) => f.car && f.w >= 11);
        if (!big.length) continue;
        const h = Math.max(...big.map((f) => f.w / 2)) + 2, s = q ? e.len - h : h;
        if (h > e.len - 3) continue;
        const a = nearest(i, 1, s), b = nearest(i, -1, s);
        const it = mouths.filter((m) => m[0] === kn);
        if (a && b && Math.abs(a.s - b.s) < 4) add(a, b, [], -1, 0, [{ e: i, s0: s - 1.5, s1: s + 1.5 }]);
        else if (it.length) zebras.push({ a: { r: 0, s: 0 }, b: { r: 0, s: 0 }, path: [], len: 0, sig: -1, ang: 0, on: [], at: [{ e: i, s0: s - 1.5, s1: s + 1.5 }], hold: 0 });
        else continue;
        for (const m of it) m[1].z!.push(zebras[zebras.length - 1]);
      }
    }
  });
  // ── 이어진 길이 짧은 외톨이 구간은 사람을 두지 않음 (같은 자리만 오가지 않게)
  const root = runs.map((_, i) => i), top = (i: number): number => {
    while (root[i] !== i) i = root[i] = root[root[i]];
    return i;
  };
  const sum = runs.map((r) => r.s1 - r.s0);
  const join = (a: number, b: number) => {
    const x = top(a), y = top(b);
    if (x === y) return;
    root[x] = y;
    sum[y] += sum[x];
  };
  runs.forEach((r, i) => {
    for (const L of r.link) for (const l of L) join(i, l.r);
    for (const z of r.zeb) join(i, z.way ? z.z.a.r : z.z.b.r);
  });
  runs.forEach((r, i) => {
    if (sum[top(i)] < 45) r.busy = 0;
  });
  return { runs, zebras, road };
}

/** 구간 위 자리에서 길 가운데까지의 거리 */
export function offAt(r: Run, s: number) {
  const n = r.off.length;
  if (n < 2) return r.off[0];
  const f = Math.max(0, Math.min(n - 1.001, ((s - r.s0) / (r.s1 - r.s0 || 1)) * (n - 1))), i = Math.floor(f);
  return r.off[i] + (r.off[i + 1] - r.off[i]) * (f - i);
}
