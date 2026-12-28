/**
 * 도시형 한옥 동네: 실제 건물 윤곽(OSM) 하나마다 그 모양대로 한옥을 지음.
 * 윤곽 → 채(직사각형 몸채)로 나누기 → 채마다 기와지붕(꺾인 곳은 회첨·추녀마루가 저절로) → 벽·기둥·창살 → 안마당·담·대문.
 * 비탈은 땅 높이(H)를 그대로 따라가 아래쪽일수록 화강석 축대가 높아짐.
 * 집집의 창·문·담 무늬는 자리(씨앗)로 정한 것이고 실제 집을 하나하나 옮긴 것이 아님.
 */
import * as THREE from "three";
import { CELL, PANEL, type CellName, type TownMats } from "./hanokTownMaterials";
import { rng } from "./dioramaKit";

type P2 = [number, number];
export type Lane = { p: P2[]; w: number };
/** 0 가까이(기와골·서까래까지 입체) · 1 보통 · 2 멀리(기와는 그림) */
export type Lod = 0 | 1 | 2;

export interface TownOpt {
  /** 한옥으로 지을 윤곽 [x, z, …] */
  polys: number[][];
  /** 둘레의 다른 건물 (마당·담이 파고들지 않게) */
  others?: number[][];
  H: (x: number, z: number) => number;
  lanes: Lane[];
  mats: TownMats;
  lod: (x: number, z: number) => Lod;
  /** 이 네모(반너비) 밖은 짓지 않음 */
  r?: number;
}
export interface TownOut {
  group: THREE.Group;
  /** 마당 한가운데 [x, y, z, 넓이] */
  yards: [number, number, number, number][];
  /** 대문 앞 [x, y, z, 바깥 방향] */
  gates: [number, number, number, number][];
}

const PITCH = 0.29, OVER = 0.56, WALL = 2.4, EAVE = 2.52, SLOPE = 0.64, LAP = 1.08;

// ───────── 모으는 그릇 (번호 있는 삼각형 + 꼭짓점 빛깔)

export class Acc {
  private f = new Float32Array(8 * 4096);
  private c = new Uint8Array(4 * 4096);
  private ix = new Uint32Array(3 * 8192);
  n = 0;
  k = 0;
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, t = 1) {
    if ((this.n + 1) * 8 > this.f.length) {
      const f = new Float32Array(this.f.length * 2), c = new Uint8Array(this.c.length * 2);
      f.set(this.f);
      c.set(this.c);
      this.f = f;
      this.c = c;
    }
    const o = this.n * 8, F = this.f;
    F[o] = x;
    F[o + 1] = y;
    F[o + 2] = z;
    F[o + 3] = nx;
    F[o + 4] = ny;
    F[o + 5] = nz;
    F[o + 6] = u;
    F[o + 7] = v;
    const q = Math.max(0, Math.min(255, t * 200)), j = this.n * 4;
    this.c[j] = q;
    this.c[j + 1] = q;
    this.c[j + 2] = Math.min(255, q * 1.01);
    this.c[j + 3] = 255;
    return this.n++;
  }
  tri(a: number, b: number, c: number) {
    if (this.k + 3 > this.ix.length) {
      const i = new Uint32Array(this.ix.length * 2);
      i.set(this.ix);
      this.ix = i;
    }
    this.ix[this.k++] = a;
    this.ix[this.k++] = b;
    this.ix[this.k++] = c;
  }
  quad(a: number, b: number, c: number, d: number) {
    this.tri(a, b, c);
    this.tri(a, c, d);
  }
  /** 네 점(시계 반대 방향)과 무늬 네모 */
  flat(p: number[][], uv: number[][], t = 1) {
    const [a, b, c] = p, d = p[p.length - 1];
    let nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    let l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) {
      nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
      ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      l = Math.hypot(nx, ny, nz) || 1;
    }
    const q = p.map((e, i) => this.v(e[0], e[1], e[2], nx / l, ny / l, nz / l, uv[i][0], uv[i][1], t));
    for (let i = 1; i + 1 < q.length; i++) this.tri(q[0], q[i], q[i + 1]);
  }
  mesh(m: THREE.Material, name: string): THREE.Mesh | null {
    if (!this.k) return null;
    const g = new THREE.BufferGeometry(), N = this.n, pos = new Float32Array(N * 3), nor = new Int8Array(N * 4), uv = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const o = i * 8, F = this.f;
      pos[i * 3] = F[o];
      pos[i * 3 + 1] = F[o + 1];
      pos[i * 3 + 2] = F[o + 2];
      nor[i * 4] = F[o + 3] * 127;
      nor[i * 4 + 1] = F[o + 4] * 127;
      nor[i * 4 + 2] = F[o + 5] * 127;
      uv[i * 2] = F[o + 6];
      uv[i * 2 + 1] = F[o + 7];
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true));
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    if ((m as THREE.MeshStandardMaterial).vertexColors) g.setAttribute("color", new THREE.BufferAttribute(this.c.slice(0, N * 4), 4, true));
    g.setIndex(new THREE.BufferAttribute(N < 65536 ? new Uint16Array(this.ix.subarray(0, this.k)) : this.ix.slice(0, this.k), 1));
    const me = new THREE.Mesh(g, m);
    me.name = name;
    me.castShadow = me.receiveShadow = true;
    return me;
  }
}

// ───────── 윤곽 다루기

const inP = (p: number[], x: number, z: number) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i + 1 < p.length; j = i, i += 2) {
    const zi = p[i + 1], zj = p[j + 1];
    if (zi > z !== zj > z && x < ((p[j] - p[i]) * (z - zi)) / (zj - zi) + p[i]) c = !c;
  }
  return c;
};
export const polyArea = (p: number[]) => {
  let a = 0;
  for (let i = 0, j = p.length - 2; i + 1 < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1];
  return Math.abs(a) / 2;
};
export const polyMid = (p: number[]): P2 => {
  let x = 0, z = 0;
  for (let i = 0; i + 1 < p.length; i += 2) {
    x += p[i];
    z += p[i + 1];
  }
  return [(x * 2) / p.length, (z * 2) / p.length];
};
const segD = (x: number, z: number, a: P2, b: P2) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
};
/** 네모 [-r, r] 안쪽만 (모두 안이면 그대로) */
export function clipTo(p: number[], r: number): number[] {
  if (p.every((v) => Math.abs(v) <= r)) return p;
  let q = p;
  for (const [a, s] of [[0, 1], [0, -1], [1, 1], [1, -1]] as const) {
    const o: number[] = [];
    for (let i = 0, j = q.length - 2; i + 1 < q.length; j = i, i += 2) {
      const vi = r - q[i + a] * s, vj = r - q[j + a] * s;
      if (vi >= 0 !== vj >= 0) {
        const t = vj / (vj - vi);
        o.push(q[j] + (q[i] - q[j]) * t, q[j + 1] + (q[i + 1] - q[j + 1]) * t);
      }
      if (vi >= 0) o.push(q[i], q[i + 1]);
    }
    q = o;
  }
  return q;
}
/** 가장 가까운 길의 가장자리까지 (길 위면 음수) */
export const laneD = (L: Lane[], x: number, z: number) => {
  let d = 1e9;
  for (const l of L) for (let i = 0; i + 1 < l.p.length; i++) d = Math.min(d, segD(x, z, l.p[i], l.p[i + 1]) - l.w / 2);
  return d;
};

/**
 * 한옥으로 볼 만한 윤곽: 채의 두께가 얇거나(ㄱ·ㄷ·ㅁ자) 작은 집. 크고 두툼한 덩어리는 요즘 건물로 둠.
 * 지도 자료에 한옥 표시가 없는 곳이 많아 모양으로 가림.
 */
export function hanokShaped(p: number[], max = 270) {
  const a = polyArea(p);
  if (a < 14 || a > max) return false;
  let per = 0;
  for (let i = 0, j = p.length - 2; i + 1 < p.length; j = i, i += 2) per += Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1]);
  return a < 130 || a / per < 3.4;
}

interface Rect {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}
interface Plan {
  C: number;
  S: number;
  rects: Rect[];
  /** 마당 칸 (네모로 묶음) */
  yard: Rect[];
  /** 마당과 바깥 사이 담: 방향 0 u로 뻗음 · 1 v로 뻗음, 바깥쪽 부호 */
  fence: { axis: 0 | 1; at: number; a: number; b: number; out: 1 | -1; ea: boolean; eb: boolean }[];
}
const CELLM = 0.4;

/** 윤곽을 채와 마당으로 */
function plan(p: number[], near: number[][], lanes: Lane[]): Plan | null {
  let s = 0, c = 0;
  for (let i = 0, j = p.length - 2; i + 1 < p.length; j = i, i += 2) {
    const dx = p[i] - p[j], dz = p[i + 1] - p[j + 1], l = Math.hypot(dx, dz), a = Math.atan2(dz, dx) * 4;
    s += l * Math.sin(a);
    c += l * Math.cos(a);
  }
  const th = Math.atan2(s, c) / 4, C = Math.cos(th), S = Math.sin(th);
  const q: number[] = [];
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  for (let i = 0; i + 1 < p.length; i += 2) {
    const u = p[i] * C + p[i + 1] * S, v = -p[i] * S + p[i + 1] * C;
    q.push(u, v);
    u0 = Math.min(u0, u);
    u1 = Math.max(u1, u);
    v0 = Math.min(v0, v);
    v1 = Math.max(v1, v);
  }
  const nu = Math.max(3, Math.round((u1 - u0) / CELLM)), nv = Math.max(3, Math.round((v1 - v0) / CELLM)), du = (u1 - u0) / nu, dv = (v1 - v0) / nv;
  if (nu > 110 || nv > 110) return null;
  const M = new Uint8Array(nu * nv);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) M[j * nu + i] = inP(q, u0 + (i + 0.5) * du, v0 + (j + 0.5) * dv) ? 1 : 0;
  // 안쪽 깊이(네모 거리)로 가운데 마당 찾기
  const D = new Float32Array(nu * nv), cell = Math.min(du, dv);
  {
    const at = (i: number, j: number) => (i < 0 || j < 0 || i >= nu || j >= nv ? 0 : D[j * nu + i]);
    for (let k = 0; k < D.length; k++) D[k] = M[k] ? 1e6 : 0;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) if (M[j * nu + i]) D[j * nu + i] = Math.min(at(i - 1, j), at(i, j - 1), at(i - 1, j - 1), at(i + 1, j - 1)) + 1;
    for (let j = nv - 1; j >= 0; j--) for (let i = nu - 1; i >= 0; i--) if (M[j * nu + i]) D[j * nu + i] = Math.min(D[j * nu + i], Math.min(at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), at(i - 1, j + 1)) + 1);
  }
  let deep = 0;
  for (const d of D) deep = Math.max(deep, d * cell);
  const yardM = new Uint8Array(nu * nv);
  if (deep > 4.15) {
    const wing = Math.max(2.9, Math.min(3.7, deep * 0.62)) / cell;
    let n = 0;
    for (let k = 0; k < D.length; k++)
      if (D[k] > wing) {
        yardM[k] = 1;
        n++;
      }
    if (n * du * dv < 3) yardM.fill(0);
    else for (let k = 0; k < M.length; k++) if (yardM[k]) M[k] = 0;
  }
  // 가장 큰 네모부터 덮어 감
  const rects: Rect[] = [], cov = new Uint8Array(nu * nv), total = M.reduce((a, b) => a + b, 0), cap = 6.6;
  for (let it = 0; it < 9; it++) {
    let best = 0, B: number[] | null = null;
    const h = new Int32Array(nu), g = new Int32Array(nu);
    for (let a = 0; a < nv; a++) {
      h.fill(0);
      g.fill(0);
      for (let b = a; b < nv; b++) {
        const H1 = b - a + 1;
        for (let i = 0; i < nu; i++) {
          const k = b * nu + i;
          h[i] += M[k];
          if (!cov[k]) g[i] += M[k];
        }
        for (let i = 0; i < nu; ) {
          if (h[i] < H1) {
            i++;
            continue;
          }
          let e = i, gain = 0;
          while (e < nu && h[e] === H1) gain += g[e++];
          const wu = (e - i) * du, wv = H1 * dv, lo = Math.min(wu, wv);
          if (lo > 1.9) {
            const over = lo > cap ? 0.35 : 1, score = gain * over * (0.55 + 0.45 * Math.min(1, lo / 3)) + (it ? 0 : (e - i) * H1 * 0.02);
            if (gain && score > best) {
              best = score;
              B = [i, e, a, b + 1, gain];
            }
          }
          i = e;
        }
      }
    }
    if (!B || (it && B[4] * du * dv < Math.max(3.2, total * du * dv * 0.05))) break;
    // 새로 덮는 부분이 좁은 턱뿐이면 채로 세우지 않음 (자잘한 지붕이 겹치지 않게)
    let a0 = 1e9, a1 = -1, b0 = 1e9, b1 = -1;
    for (let j = B[2]; j < B[3]; j++)
      for (let i = B[0]; i < B[1]; i++)
        if (!cov[j * nu + i]) {
          a0 = Math.min(a0, i);
          a1 = Math.max(a1, i + 1);
          b0 = Math.min(b0, j);
          b1 = Math.max(b1, j + 1);
          cov[j * nu + i] = 1;
        }
    if (it && Math.min((a1 - a0) * du, (b1 - b0) * dv) < 1.5) continue;
    rects.push({ u0: u0 + B[0] * du, u1: u0 + B[1] * du, v0: v0 + B[2] * dv, v1: v0 + B[3] * dv });
  }
  if (!rects.length) return null;
  // 바깥으로 트인 마당: 네모 안에서 비었고, 다른 집·길이 아닌 칸
  const open = new Uint8Array(nu * nv);
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const k = j * nu + i;
      if (yardM[k]) open[k] = 1;
      else if (!cov[k]) {
        const u = u0 + (i + 0.5) * du, v = v0 + (j + 0.5) * dv, x = u * C - v * S, z = u * S + v * C;
        if (laneD(lanes, x, z) > 0.1 && !near.some((o) => inP(o, x, z))) open[k] = 1;
      }
    }
  // 좁은 틈은 마당으로 치지 않음 (열기: 1.2m 네모가 들어가는 곳만)
  const w = Math.max(2, Math.round(1.3 / cell)), keep = new Uint8Array(nu * nv);
  for (let j = 0; j + w <= nv; j++)
    for (let i = 0; i + w <= nu; i++) {
      let ok = true;
      for (let b = 0; b < w && ok; b++) for (let a = 0; a < w; a++) if (!open[(j + b) * nu + i + a]) ok = false;
      if (ok) for (let b = 0; b < w; b++) for (let a = 0; a < w; a++) keep[(j + b) * nu + i + a] = 1;
    }
  const yard: Rect[] = [], done = new Uint8Array(nu * nv);
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      if (!keep[j * nu + i] || done[j * nu + i]) continue;
      let e = i;
      while (e < nu && keep[j * nu + e] && !done[j * nu + e]) e++;
      let b = j + 1;
      while (b < nv) {
        let ok = true;
        for (let a = i; a < e; a++) if (!keep[b * nu + a] || done[b * nu + a]) ok = false;
        if (!ok) break;
        b++;
      }
      for (let y = j; y < b; y++) for (let a = i; a < e; a++) done[y * nu + a] = 1;
      yard.push({ u0: u0 + i * du, u1: u0 + e * du, v0: v0 + j * dv, v1: v0 + b * dv });
    }
  const fence: Plan["fence"] = [], K = (i: number, j: number) => i >= 0 && j >= 0 && i < nu && j < nv && !!keep[j * nu + i], full = (i: number, j: number) => i >= 0 && j >= 0 && i < nu && j < nv && (cov[j * nu + i] || keep[j * nu + i]);
  for (const out of [1, -1] as const) {
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        if (!K(i, j) || full(i, j + out) || (K(i - 1, j) && !full(i - 1, j + out))) continue;
        let e = i;
        while (K(e, j) && !full(e, j + out)) e++;
        fence.push({ axis: 0, at: v0 + (out > 0 ? j + 1 : j) * dv, a: u0 + i * du, b: u0 + e * du, out, ea: i > 0 && !!cov[j * nu + i - 1], eb: e < nu && !!cov[j * nu + e] });
      }
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        if (!K(i, j) || full(i + out, j) || (K(i, j - 1) && !full(i + out, j - 1))) continue;
        let e = j;
        while (K(i, e) && !full(i + out, e)) e++;
        fence.push({ axis: 1, at: u0 + (out > 0 ? i + 1 : i) * du, a: v0 + j * dv, b: v0 + e * dv, out, ea: j > 0 && !!cov[(j - 1) * nu + i], eb: e < nv && !!cov[e * nu + i] });
      }
  }
  return { C, S, rects, yard, fence };
}

// ───────── 지붕 한 채

type End = "hip" | "corner" | "hipg" | "gable" | "cut";
interface Block {
  ox: number;
  oz: number;
  /** 용마루 방향 (가로 방향 = (−az, ax)) */
  ax: number;
  az: number;
  L: number;
  B: number;
  ends: [End, End];
  g: [number, number];
  /** 네 귀가 바깥으로 트였나: [끝 0·1][옆 −·+] */
  free: [[boolean, boolean], [boolean, boolean]];
  n: number;
}
const NONE = -1e9;

class Roof {
  B0 = 2;
  constructor(readonly bl: Block[], readonly y0: number) {
    for (const b of bl) this.B0 = Math.max(this.B0, b.B);
  }
  /** 처마에서 안으로 d 만큼 들어온 곳의 높이 (집 안에서는 모두 같은 곡선이라 꺾인 곳이 맞물림) */
  prof(d: number) {
    return SLOPE * (0.56 * d + (0.44 * d * d) / this.B0);
  }
  loc(b: Block, x: number, z: number): P2 {
    const dx = x - b.ox, dz = z - b.oz;
    return [dx * b.ax + dz * b.az, -dx * b.az + dz * b.ax];
  }
  xz(b: Block, a: number, w: number): P2 {
    return [b.ox + a * b.ax - w * b.az, b.oz + a * b.az + w * b.ax];
  }
  /** 귀 들림 */
  lift(b: Block, a: number, w: number) {
    let s = 0;
    const side = b.B - Math.abs(w), sw = w > 0 ? 1 : 0;
    for (const e of [0, 1] as const) {
      if (!b.free[e][sw]) continue;
      const d = e ? b.L - a : a + b.L, m = Math.max(side, d), k = b.ends[e] === "gable" ? 0.1 : 0.2;
      if (m < 2.7) s = Math.max(s, k * (1 - m / 2.7) ** 2 * (1 - Math.min(side, d) / b.B));
    }
    return s;
  }
  /** [높이, 면(0 옆 · 1 끝)] */
  at(b: Block, a: number, w: number): [number, number] {
    const side = b.B - Math.abs(w);
    if (side < -1e-3 || Math.abs(a) > b.L + 1e-3) return [NONE, 0];
    let d = side, f = 0;
    for (const e of [0, 1] as const) {
      const q = e ? b.L - a : a + b.L, t = b.ends[e];
      if ((t === "hip" || t === "corner" || (t === "hipg" && q < b.g[e] - 1e-4)) && q < d) {
        d = q;
        f = 1;
      }
    }
    return [this.y0 + this.prof(Math.max(0, d)) + this.lift(b, a, w), f];
  }
  /** 다른 채에 가려지나 */
  hid(k: number, x: number, z: number, y: number, face: number, eps = 0.025) {
    for (let j = 0; j < this.bl.length; j++) {
      if (j === k) continue;
      const o = this.bl[j], [a, w] = this.loc(o, x, z), [q, f] = this.at(o, a, w);
      if (q === NONE) continue;
      if (q > y + eps || (q > y - eps && (f < face || (f === face && j < k)))) return true;
    }
    return false;
  }
  top(x: number, z: number) {
    let m = NONE;
    for (const o of this.bl) m = Math.max(m, this.at(o, ...this.loc(o, x, z))[0]);
    return m;
  }
}

/** 채들을 지붕 덩어리로: 끝이 다른 채와 어떻게 만나는지 정함 */
function toBlocks(pl: Plan, rnd: () => number, streetEnd: (x: number, z: number) => boolean): Block[] {
  const { C, S } = pl, R = pl.rects;
  const bl = R.map((r) => {
    const w = r.u1 - r.u0, d = r.v1 - r.v0, along = w >= d, cu = (r.u0 + r.u1) / 2, cv = (r.v0 + r.v1) / 2;
    const b: Block = { ox: cu * C - cv * S, oz: cu * S + cv * C, ax: along ? C : -S, az: along ? S : C, L: Math.max(w, d) / 2 + 0.04, B: Math.min(w, d) / 2 + 0.04, ends: ["gable", "gable"], g: [0, 0], free: [[true, true], [true, true]], n: 0 };
    return b;
  });
  const tmp = new Roof(bl, 0), style = rnd();
  bl.forEach((b, k) => {
    for (const e of [0, 1] as const) {
      const s = e ? 1 : -1, probe = (a: number, w: number) => {
        const [x, z] = tmp.xz(b, a, w);
        let hit: number = 0;
        for (let j = 0; j < bl.length; j++) {
          if (j === k) continue;
          const o = bl[j], [p, q] = tmp.loc(o, x, z);
          if (Math.abs(p) < o.L + 0.05 && Math.abs(q) < o.B + 0.05) {
            const para = Math.abs(b.ax * o.ax + b.az * o.az) > 0.7;
            // 끝선이 다른 채의 바깥 옆선과 나란히 겹치면 귀, 안쪽이면 파묻힘
            const edge = para ? o.L - Math.abs(p) : o.B - Math.abs(q);
            hit = Math.max(hit, edge < 0.75 && !para ? 1 : 2);
          }
        }
        return hit;
      };
      const h = [-0.6, 0, 0.6].map((t) => probe(s * (b.L - 0.2), t * b.B));
      if (h.filter((q) => q === 2).length >= 2) b.ends[e] = "cut";
      else if (h.filter((q) => q >= 1).length >= 2) b.ends[e] = "corner";
      else {
        const [x, z] = tmp.xz(b, s * (b.L + 1), 0);
        b.ends[e] = b.B < 1.25 ? "gable" : streetEnd(x, z) ? (style < 0.82 ? "hipg" : "gable") : style < 0.45 ? "hipg" : "gable";
      }
      for (const w of [0, 1] as const) {
        const [x, z] = tmp.xz(b, s * b.L, (w ? 1 : -1) * b.B);
        for (let j = 0; j < bl.length; j++) {
          if (j === k) continue;
          const o = bl[j], [p, q] = tmp.loc(o, x, z), pa = o.L - Math.abs(p), qa = o.B - Math.abs(q);
          if (pa > -0.35 && qa > -0.35 && !(pa < 0.35 && qa < 0.35)) b.free[e][w] = false;
        }
      }
      if (b.ends[e] === "cut") b.free[e] = [false, false];
    }
    // 파묻힌 끝이라도 제 마루가 옆 지붕보다 높이 솟으면 박공으로 막음 (뚫려 보이지 않게)
    for (const e of [0, 1] as const) {
      if (b.ends[e] !== "cut") continue;
      const [x, z] = tmp.xz(b, (e ? 1 : -1) * (b.L - 0.02), 0);
      let m = NONE;
      for (const o of bl) if (o !== b) m = Math.max(m, tmp.at(o, ...tmp.loc(o, x, z))[0]);
      if (tmp.prof(b.B) > m + 0.12) b.ends[e] = "gable";
    }
    b.n = Math.max(2, Math.round((2 * b.L) / PITCH));
    const pit = (2 * b.L) / b.n;
    for (const e of [0, 1] as const) b.g[e] = Math.max(2, Math.round(Math.min(1.25, b.B * 0.46) / pit)) * pit;
  });
  return bl;
}

// ───────── 짓기

const CAST = new Set(["bed", "far", "ridge", "panel", "granite"]);

export function hanokTown(o: TownOpt): TownOut {
  const M = o.mats, keys = ["bed", "rib", "far", "ridge", "lime", "wood", "soffit", "panel", "granite", "yard", "tin", "clay", "lamp"] as const;
  // 큰 동네는 네 조각으로 나눠 안 보이는 쪽은 그리지 않게
  const parts = [0, 1, 2, 3].map(() => Object.fromEntries(keys.map((k) => [k, new Acc()])) as Record<(typeof keys)[number], Acc>);
  const out: TownOut = { group: new THREE.Group(), yards: [], gates: [] };
  const all = [...o.polys, ...(o.others ?? [])], box = all.map((p) => {
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    for (let i = 0; i + 1 < p.length; i += 2) {
      a = Math.min(a, p[i]);
      b = Math.max(b, p[i]);
      c = Math.min(c, p[i + 1]);
      d = Math.max(d, p[i + 1]);
    }
    return [a, b, c, d];
  });
  o.polys.forEach((full, i) => {
    const bx = box[i], p = o.r ? clipTo(full, o.r - 0.2) : full;
    if (p.length < 6 || (p !== full && polyArea(p) < 16)) return;
    const [cx, cz] = polyMid(p);
    const near = all.filter((q, j) => j !== i && box[j][0] < bx[1] + 1 && box[j][1] > bx[0] - 1 && box[j][2] < bx[3] + 1 && box[j][3] > bx[2] - 1);
    const lanes = o.lanes.filter((l) => laneD([l], cx, cz) < 30);
    house(parts[(cx > 0 ? 1 : 0) + (cz > 0 ? 2 : 0)], p, near, lanes, o, out, o.lod(cx, cz));
  });
  for (const A of parts)
    for (const k of keys) {
      const m = A[k].mesh(M[k], "HT_" + k);
      if (!m) continue;
      // 그림자는 지붕면·벽·마루만 드리움 (기왓골·서까래까지 두 번 그리지 않게)
      m.castShadow = CAST.has(k);
      out.group.add(m);
    }
  return out;
}

const cellUV = (n: CellName, a: number, b: number, c: number, d: number): number[][] => {
  const [i, j, h] = CELL[n], e = 0.004, U = (t: number) => (i + e + t * (1 - 2 * e)) / PANEL.cols, V = (t: number) => 1 - (j + h - (e + t * (h - 2 * e))) / PANEL.rows;
  return [[U(a), V(c)], [U(b), V(c)], [U(b), V(d)], [U(a), V(d)]];
};

function house(A: Record<string, Acc>, poly: number[], near: number[][], lanes: Lane[], o: TownOpt, out: TownOut, lod: Lod) {
  const pl = plan(poly, near, lanes);
  if (!pl) return;
  const { C, S } = pl, [mx, mz] = polyMid(poly), rnd = rng(Math.round(mx * 73 + mz * 191 + 9e4)), X = (u: number, v: number): P2 => [u * C - v * S, u * S + v * C];
  const pick = <T,>(L: readonly T[]) => L[Math.floor(rnd() * L.length)];
  const street = (x: number, z: number, q = 1.5) => laneD(lanes, x, z) < q;
  // ── 땅과 마루 높이
  let g0 = 1e9, g1 = -1e9;
  for (const r of [...pl.rects, ...pl.yard])
    for (const [u, v] of [[r.u0, r.v0], [r.u1, r.v0], [r.u0, r.v1], [r.u1, r.v1], [(r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2]]) {
      const h = o.H(...X(u, v));
      g0 = Math.min(g0, h);
      g1 = Math.max(g1, h);
    }
  const floor = g1 + 0.42, yardY = g1 + 0.09, eave = floor + EAVE;
  const bl = toBlocks(pl, rnd, (x, z) => street(x, z, 2.5)), R = new Roof(bl, eave), tone = 0.86 + rnd() * 0.24, lime = rnd() < 0.78;

  // ── 기와
  const gut = lod < 2 && rnd() < 0.32 ? { at: (x: number, z: number) => street(x, z, 1.1), H: o.H } : undefined;
  bl.forEach((b, k) => roofBlock(A, R, b, k, lod, tone, lime, rnd, gut));

  // ── 벽: 처마에서 OVER 만큼 들어온 선
  const inset = pl.rects.map((r) => ({ u0: r.u0 + OVER, u1: r.u1 - OVER, v0: r.v0 + OVER, v1: r.v1 - OVER })).filter((r) => r.u1 - r.u0 > 0.6 && r.v1 - r.v0 > 0.6);
  const top = eave + R.prof(OVER) - 0.12;
  interface Seg {
    a: P2;
    b: P2;
    n: P2;
    len: number;
    kind: "street" | "court" | "side";
  }
  const segs: Seg[] = [];
  const isYard = (u: number, v: number) => pl.yard.some((y) => u > y.u0 && u < y.u1 && v > y.v0 && v < y.v1);
  inset.forEach((r, k) => {
    const E = [[r.u0, r.v1, r.u1, r.v1, 0, 1], [r.u1, r.v0, r.u0, r.v0, 0, -1], [r.u1, r.v1, r.u1, r.v0, 1, 0], [r.u0, r.v0, r.u0, r.v1, -1, 0]];
    for (const [ua, va, ub, vb, nu, nv] of E) {
      const len = Math.hypot(ub - ua, vb - va), cu = (ub - ua) / len, cv = (vb - va) / len, T = [0, len];
      for (const q of inset) if (q !== r) for (const [u, v] of [[q.u0, q.v0], [q.u1, q.v1]]) {
        const t = cu ? (u - ua) / cu : (v - va) / cv;
        if (t > 0.05 && t < len - 0.05) T.push(t);
      }
      T.sort((x, y) => x - y);
      let from = -1;
      const flush = (to: number) => {
        if (from < 0 || to - from < 0.3) return void (from = -1);
        const m = (from + to) / 2, a = X(ua + cu * from, va + cv * from), c = X(ua + cu * to, va + cv * to), n = X(nu, nv);
        const um = ua + cu * m, vm = va + cv * m, [px, pz] = X(um + nu * 1.1, vm + nv * 1.1);
        segs.push({ a, b: c, n, len: to - from, kind: isYard(um + nu * (OVER + 0.5), vm + nv * (OVER + 0.5)) ? "court" : street(px, pz) ? "street" : "side" });
        from = -1;
      };
      for (let i = 0; i + 1 < T.length; i++) {
        const m = (T[i] + T[i + 1]) / 2, u = ua + cu * m, v = va + cv * m;
        const cover = inset.some((q, j) => {
          if (q === r) return false;
          const e = 0.06, U = u + nu * e, V = v + nv * e;
          if (U > q.u0 && U < q.u1 && V > q.v0 && V < q.v1) return true;
          // 같은 줄에 겹친 벽은 한 번만
          return j < k && u > q.u0 - 0.02 && u < q.u1 + 0.02 && v > q.v0 - 0.02 && v < q.v1 + 0.02 && Math.abs(nu ? u - (nu > 0 ? q.u1 : q.u0) : v - (nv > 0 ? q.v1 : q.v0)) < 0.05;
        });
        if (cover) flush(T[i]);
        else if (from < 0) from = T[i];
      }
      flush(len);
    }
  });
  // 대문 자리: 길에 면한 담(마당 입구)이 먼저, 없으면 길 쪽 벽의 한 칸
  const style = rnd(), low: CellName = style < 0.3 ? "stoneFret" : style < 0.55 ? "stoneBrick" : style < 0.8 ? "stoneGrey" : style < 0.9 ? "stoneWarm" : "redBrick";
  const sideLow = pick(["redBrick", "plasterLow", "greyBrick", "stoneBrick"] as const), court = pick([["aja", "door"], ["glassDoor", "glassDoor"], ["door", "aja"], ["glassDoor", "aja"]] as const);
  let gate = false;
  // ── 마당과 담
  let area = 0;
  for (const y of pl.yard) {
    const P = [[y.u0, y.v1], [y.u1, y.v1], [y.u1, y.v0], [y.u0, y.v0]].map(([u, v]) => {
      const [x, z] = X(u, v);
      return [x, yardY, z];
    });
    A.yard.flat(P, [[y.u0 / 2.4, y.v1 / 2.4], [y.u1 / 2.4, y.v1 / 2.4], [y.u1 / 2.4, y.v0 / 2.4], [y.u0 / 2.4, y.v0 / 2.4]]);
    area += (y.u1 - y.u0) * (y.v1 - y.v0);
  }
  if (area > 5) {
    const y = pl.yard.reduce((p, q) => ((q.u1 - q.u0) * (q.v1 - q.v0) > (p.u1 - p.u0) * (p.v1 - p.v0) ? q : p)), [x, z] = X((y.u0 + y.u1) / 2, (y.v0 + y.v1) / 2);
    out.yards.push([x, yardY, z, (y.u1 - y.u0) * (y.v1 - y.v0)]);
    if (lod < 2) yardThings(A, y, X, yardY, rnd, lod);
  }
  const fences = [...pl.fence].sort((p, q) => q.b - q.a - (p.b - p.a));
  for (const f of fences) {
    // 채의 벽은 처마보다 안쪽이라, 담 끝을 그 벽까지 늘임
    if (f.ea) f.a -= OVER + 0.02;
    if (f.eb) f.b += OVER + 0.02;
    const inn = 0.46 * f.out, P = (t: number): P2 => (f.axis ? X(f.at - inn, t) : X(t, f.at - inn)), n = f.axis ? X(f.out, 0) : X(0, f.out), len = f.b - f.a;
    if (len < 0.9) continue;
    const m = P((f.a + f.b) / 2), st = street(m[0] + n[0] * 1.2, m[1] + n[1] * 1.2, 1.2);
    // 바깥을 볼 때 왼쪽에서 오른쪽으로 가는 방향으로 맞춤
    const flip = f.axis ? f.out > 0 : f.out < 0, a = P(flip ? f.b : f.a), b = P(flip ? f.a : f.b);
    if (st && !gate && len > 1.7) {
      gate = true;
      gateWall(A, o, a, b, n, len, floor, low, lod, out, rnd, tone, lime);
    } else yardWall(A, o, a, b, n, len, yardY, yardY + 1.75, st ? low : sideLow, lod, tone, lime);
  }

  // ── 벽 세우기
  const long = segs.filter((s) => s.kind === "street").sort((p, q) => q.len - p.len)[0];
  for (const s of segs) {
    const dx = (s.b[0] - s.a[0]) / s.len, dz = (s.b[1] - s.a[1]) / s.len, [nx, nz] = s.n, bays = Math.max(1, Math.round(s.len / 2.3)), w = s.len / bays;
    const P = (t: number, y: number, e = 0) => [s.a[0] + dx * t + nx * e, y, s.a[1] + dz * t + nz * e];
    // 축대: 땅에 묻힌 아래부터 마루 밑까지. 길 쪽은 조금 내밀고 화강석, 안마당은 낮은 기단
    const isC = s.kind === "court", e = isC ? 0.32 : 0.14, base = isC ? yardY - 0.05 : NONE;
    const gb = s === long && !gate && s.len > 1.9 ? Math.floor(bays * (0.25 + rnd() * 0.5)) : -1;
    if (gb >= 0) gate = true;
    // 대문 칸은 문 폭만큼 축대를 비움 (문지방이 마루보다 낮음)
    const gm = (gb + 0.5) * w, gw = gb >= 0 ? gateHalf(w) : 0, spans = gb >= 0 ? [[-e, gm - gw], [gm + gw, s.len + e]] : [[-e, s.len + e]];
    for (const [s0, s1] of spans) for (let i = 0, steps = Math.max(1, Math.ceil((s1 - s0) / 2)); i < steps; i++) {
      const a = s0 + ((s1 - s0) * i) / steps, b = s0 + ((s1 - s0) * (i + 1)) / steps, ya = isC ? base : Math.min(o.H(P(a, 0, e)[0], P(a, 0, e)[2]), floor) - 0.35, yb = isC ? base : Math.min(o.H(P(b, 0, e)[0], P(b, 0, e)[2]), floor) - 0.35;
      A.granite.flat([P(a, ya, e), P(b, yb, e), P(b, floor, e), P(a, floor, e)], [[a / 2.4, (ya - floor) / 1.4], [b / 2.4, (yb - floor) / 1.4], [b / 2.4, 0], [a / 2.4, 0]]);
    }
    for (const [p, q] of spans) A.granite.flat([P(p, floor, e), P(q, floor, e), P(q, floor, 0), P(p, floor, 0)], [[0, 0], [(q - p) / 2.4, 0], [(q - p) / 2.4, e / 1.4], [0, e / 1.4]]);
    for (const [t, sg] of [[-e + 0.006, -1], [s.len + e - 0.006, 1]] as const) {
      const p = [P(t, floor - 2.4, 0), P(t, floor - 2.4, e), P(t, floor, e), P(t, floor, 0)];
      A.granite.flat(sg < 0 ? p : [p[1], p[0], p[3], p[2]], [[0, -1.7], [e / 2.4, -1.7], [e / 2.4, 0], [0, 0]]);
    }
    for (let i = 0; i < bays; i++) {
      const a = i * w, b = a + w, y1 = floor + WALL, half = floor + 1.2;
      const put = (n: CellName, ya: number, yb: number, e: number, u0 = 0, u1 = 1, v0 = 0, v1 = 1) => A.panel.flat([P(a, ya, e), P(b, ya, e), P(b, yb, e), P(a, yb, e)], cellUV(n, u0, u1, v0, v1));
      const cu = Math.min(1, w / 2.4), c0 = (1 - cu) / 2, c1 = 1 - c0;
      if (i === gb) {
        gateBay(A, o, P, a, b, w, nx, nz, floor, top, out, lod);
        continue;
      }
      if (s.kind === "court") {
        if (w < 1.3) put("plaster", floor, y1, 0, 0.3, 0.7, 0, 1);
        else if (rnd() < 0.16) {
          put("board", floor, half, 0, c0, c1);
          put("windowWide", half, y1, 0, c0, c1);
        } else put(rnd() < 0.7 ? court[0] : court[1], floor, y1, 0.01, 0, 1);
      } else {
        const st = s.kind === "street", E = st ? 0.11 : 0.03, L = st ? low : sideLow;
        const xa = i ? a : a - E, xb = i === bays - 1 ? b + E : b;
        A.panel.flat([P(xa, floor, E), P(xb, floor, E), P(xb, half, E), P(xa, half, E)], cellUV(L, c0, c1, 0, 1));
        for (const [t, on] of [[xa, !i], [xb, i === bays - 1]] as const) if (on) {
          // 모서리에서는 옆 벽 면과 겹치지 않게 살짝 안으로
          const k = t === xa ? t + 0.006 : t - 0.006, q = [P(k, floor, 0), P(k, floor, E), P(k, half, E), P(k, half, 0)];
          A.panel.flat(t === xa ? q : [q[1], q[0], q[3], q[2]], cellUV(L, 0.02, 0.06, 0, 1));
        }
        if (st || lod < 2) A.lime.flat([P(xa, half, E), P(xb, half, E), P(xb, half + 0.02, 0), P(xa, half + 0.02, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]]);
        const up: CellName = st ? (w < 1.4 ? "plaster" : pick(["window2", "windowWide", "windowHigh", "plaster", "window2", "windowWide"] as const)) : pick(["plaster", "plasterOld", "windowHigh", "plasterVent", "glassWin", "plaster"] as const);
        put(up, half, y1, 0, w < 1.4 ? 0.3 : c0, w < 1.4 ? 0.7 : c1);
      }
    }
    // 도리·장여와 기둥
    const y1 = floor + WALL, be = 0.07;
    A.wood.flat([P(0, y1 - 0.04, be), P(s.len, y1 - 0.04, be), P(s.len, top + 0.06, be), P(0, top + 0.06, be)], [[0, 0], [0, s.len / 1.6], [0.35, s.len / 1.6], [0.35, 0]]);
    if (lod < 2) {
      A.wood.flat([P(0, y1 - 0.04, 0), P(s.len, y1 - 0.04, 0), P(s.len, y1 - 0.04, be), P(0, y1 - 0.04, be)], [[0, 0], [0, s.len / 1.6], [0.1, s.len / 1.6], [0.1, 0]]);
      for (let i = 0; i <= bays; i++) {
        if (i === gb || i === gb + 1) continue;
        const t = Math.max(0.09, Math.min(s.len - 0.09, i * w)), y0 = s.kind === "court" ? floor : floor + 1.2, q = 0.095, d = 0.055;
        A.wood.flat([P(t - q, y0, d), P(t + q, y0, d), P(t + q, y1, d), P(t - q, y1, d)], [[0, 0], [0.18, 0], [0.18, 0.8], [0, 0.8]]);
        if (lod === 0) {
          A.wood.flat([P(t - q, y0, 0), P(t - q, y0, d), P(t - q, y1, d), P(t - q, y1, 0)], [[0, 0], [0.06, 0], [0.06, 0.8], [0, 0.8]]);
          A.wood.flat([P(t + q, y0, d), P(t + q, y0, 0), P(t + q, y1, 0), P(t + q, y1, d)], [[0, 0], [0.06, 0], [0.06, 0.8], [0, 0.8]]);
        }
      }
    }
  }
}

/** 대문 반폭 */
const gateHalf = (w: number) => Math.min(1.05, w / 2 - 0.12);
/** 대문 칸: 길 높이에 맞춰 문지방을 낮추고 안으로 들인 두 짝 문, 화강석 디딤돌, 등 */
function gateBay(A: Record<string, Acc>, o: TownOpt, P: (t: number, y: number, e?: number) => number[], a: number, b: number, w: number, nx: number, nz: number, floor: number, top: number, out: TownOut, lod: Lod) {
  const m = (a + b) / 2, foot = P(m, 0, 0.5), g = o.H(foot[0], foot[2]), sill = Math.min(floor, g + Math.min(0.36, Math.max(0.16, floor - g))), hw = gateHalf(w), h = Math.min(2.2, top - sill - 0.25), yt = sill + h, d = -0.42;
  // 문 옆 기둥 벽과 문 위 회벽
  for (const [p, q] of [[a, m - hw], [m + hw, b]]) {
    A.panel.flat([P(p, floor, 0.02), P(q, floor, 0.02), P(q, top, 0.02), P(p, top, 0.02)], cellUV("dark", 0.1, 0.3, 0, 1));
  }
  A.panel.flat([P(m - hw, yt, 0.02), P(m + hw, yt, 0.02), P(m + hw, top, 0.02), P(m - hw, top, 0.02)], cellUV("plaster", 0.1, 0.9, 0, 0.4));
  A.panel.flat([P(m - hw, sill, d), P(m + hw, sill, d), P(m + hw, yt, d), P(m - hw, yt, d)], cellUV("gate", 0, 1, 0, 1));
  A.granite.flat([P(m - hw, g - 0.4, 0.14), P(m + hw, g - 0.4, 0.14), P(m + hw, sill, 0.14), P(m - hw, sill, 0.14)], [[0, 0], [0.8, 0], [0.8, 0.4], [0, 0.4]]);
  // 안으로 들인 옆면·천장·바닥
  A.panel.flat([P(m - hw, sill, 0.14), P(m - hw, sill, d), P(m - hw, yt, d), P(m - hw, yt, 0.14)], cellUV("dark", 0, 0.3, 0, 1));
  A.panel.flat([P(m + hw, sill, d), P(m + hw, sill, 0.14), P(m + hw, yt, 0.14), P(m + hw, yt, d)], cellUV("dark", 0, 0.3, 0, 1));
  A.panel.flat([P(m - hw, yt, d), P(m + hw, yt, d), P(m + hw, yt, 0.14), P(m - hw, yt, 0.14)], cellUV("dark", 0, 0.8, 0, 0.2));
  A.granite.flat([P(m - hw, sill, 0.15), P(m + hw, sill, 0.15), P(m + hw, sill, d), P(m - hw, sill, d)], [[0, 0], [0.8, 0], [0.8, 0.4], [0, 0.4]]);
  A.wood.flat([P(m - hw - 0.1, yt - 0.02, 0.1), P(m + hw + 0.1, yt - 0.02, 0.1), P(m + hw + 0.1, yt + 0.2, 0.1), P(m - hw - 0.1, yt + 0.2, 0.1)], [[0, 0], [0, 1.3], [0.35, 1.3], [0.35, 0]]);
  stairs(A, P, m, hw + 0.12, 0.14, g, sill);
  if (lod < 2) lantern(A, P(m + (Math.sin(m * 9 + nx * 7) > 0 ? 1 : -1) * (hw + 0.13), sill + 1.74, 0.12), nx, nz);
  const q = P(m, g, 1.1);
  out.gates.push([q[0], g, q[2], Math.atan2(nx, nz)]);
}

/** 화강석 디딤돌 */
function stairs(A: Record<string, Acc>, P: (t: number, y: number, e?: number) => number[], m: number, hw: number, e0: number, g: number, y: number) {
  const n = Math.max(1, Math.round((y - g) / 0.19)), run = 0.25;
  for (let i = 0; i < n; i++) {
    const yt = y - ((y - g) * (i + (n > 1 ? 1 : 0.5))) / (n + (n > 1 ? 0 : 0.5)) + (n > 1 ? 0.0 : 0), e1 = e0 + run * (i + 1), h = yt + (n > 1 ? (y - g) / n : 0), t = Math.min(y - 0.01, h - (n > 1 ? 0.02 : 0));
    const u = hw / 1.2;
    A.granite.flat([P(m - hw, g - 0.35, e1), P(m + hw, g - 0.35, e1), P(m + hw, t, e1), P(m - hw, t, e1)], [[0, 0], [u, 0], [u, 0.17], [0, 0.17]]);
    A.granite.flat([P(m - hw, t, e1), P(m + hw, t, e1), P(m + hw, t, e1 - run - 0.02), P(m - hw, t, e1 - run - 0.02)], [[0, 0], [u, 0], [u, 0.17], [0, 0.17]]);
    A.granite.flat([P(m - hw, g - 0.35, e1 - run), P(m - hw, g - 0.35, e1), P(m - hw, t, e1), P(m - hw, t, e1 - run)], [[0, 0], [0.12, 0], [0.12, 0.17], [0, 0.17]]);
    A.granite.flat([P(m + hw, g - 0.35, e1), P(m + hw, g - 0.35, e1 - run), P(m + hw, t, e1 - run), P(m + hw, t, e1)], [[0, 0], [0.12, 0], [0.12, 0.17], [0, 0.17]]);
  }
}

/** 상자 (바깥 다섯 면) */
function boxA(A: Acc, c: number[], hx: number, hy: number, hz: number, ax: number, az: number, uv = 1) {
  const p = (a: number, y: number, b: number) => [c[0] + a * ax - b * az, c[1] + y, c[2] + a * az + b * ax];
  const U = [[0, 0], [uv, 0], [uv, uv], [0, uv]];
  A.flat([p(-hx, -hy, hz), p(hx, -hy, hz), p(hx, hy, hz), p(-hx, hy, hz)], U);
  A.flat([p(hx, -hy, -hz), p(-hx, -hy, -hz), p(-hx, hy, -hz), p(hx, hy, -hz)], U);
  A.flat([p(hx, -hy, hz), p(hx, -hy, -hz), p(hx, hy, -hz), p(hx, hy, hz)], U);
  A.flat([p(-hx, -hy, -hz), p(-hx, -hy, hz), p(-hx, hy, hz), p(-hx, hy, -hz)], U);
  A.flat([p(-hx, hy, hz), p(hx, hy, hz), p(hx, hy, -hz), p(-hx, hy, -hz)], U);
}
/** 대문 옆 네모 등 */
function lantern(A: Record<string, Acc>, p: number[], nx: number, nz: number) {
  const c = [p[0] + nx * 0.1, p[1], p[2] + nz * 0.1];
  boxA(A.lamp, c, 0.06, 0.095, 0.06, nz, -nx);
  boxA(A.wood, [c[0], c[1] + 0.112, c[2]], 0.085, 0.018, 0.085, nz, -nx, 0.1);
  boxA(A.wood, [c[0], c[1] - 0.107, c[2]], 0.07, 0.013, 0.07, nz, -nx, 0.1);
}

/** 담 위 기와: 양쪽으로 짧게 흐르는 골 */
function wallCap(A: Record<string, Acc>, a: number[], b: number[], n: P2, lod: Lod, tone: number, lime: boolean, th = 0.36) {
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]), dx = (b[0] - a[0]) / len, dz = (b[2] - a[2]) / len, dy = (b[1] - a[1]) / len, hw = th / 2 + 0.16, H = 0.24;
  const P = (t: number, w: number, y: number) => [a[0] + dx * t + n[0] * w, a[1] + dy * t + y, a[2] + dz * t + n[1] * w];
  const m = Math.max(1, Math.round(len / PITCH));
  for (const s of [1, -1] as const) {
    const q = [P(0, s * hw, 0), P(len, s * hw, 0), P(len, 0, H), P(0, 0, H)], uv = [[0, 0], [m, 0], [m, 0.4], [0, 0.4]];
    (lod < 2 ? A.bed : A.far).flat(s > 0 ? q : [q[1], q[0], q[3], q[2]], (s > 0 ? uv : [uv[1], uv[0], uv[3], uv[2]]).map(([u, v]) => (lod < 2 ? [u, v] : [u / 2, v])), tone);
    A.wood.flat(s > 0 ? [P(0, s * hw, -0.07), P(len, s * hw, -0.07), P(len, s * hw, 0), P(0, s * hw, 0)] : [P(len, s * hw, -0.07), P(0, s * hw, -0.07), P(0, s * hw, 0), P(len, s * hw, 0)], [[0, 0], [0, len / 2], [0.1, len / 2], [0.1, 0]]);
    A.panel.flat(s > 0 ? [P(0, s * th * 0.5, -0.07), P(len, s * th * 0.5, -0.07), P(len, s * hw, -0.07), P(0, s * hw, -0.07)] : [P(len, s * th * 0.5, -0.07), P(0, s * th * 0.5, -0.07), P(0, s * hw, -0.07), P(len, s * hw, -0.07)], cellUV("dark", 0, 0.5, 0, 0.1));
    if (lod === 2) continue;
    for (let i = 0; i <= m; i++) {
      const t = (len * i) / m;
      rib(A, [P(t, s * hw, 0), P(t, 0, H)], [dx * s, dy, dz * s], [n[0] * s, 0, n[1] * s], lod === 0 ? 4 : 2, tone * 1, lime, 0);
    }
  }
  ridgeRun(A, [P(0, 0, H), P(len, 0, H)], 0.13, 0.17, lod);
}

/** 마당 담: 사괴석·벽돌 + 회벽 + 기와 */
function yardWall(A: Record<string, Acc>, o: TownOpt, a: P2, b: P2, n: P2, len: number, y0: number, y1: number, low: CellName, lod: Lod, tone: number, lime: boolean) {
  const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len, th = 0.36, P = (t: number, y: number, e: number) => [a[0] + dx * t + n[0] * e, y, a[1] + dz * t + n[1] * e], k = Math.max(1, Math.round(len / 2.4));
  for (let i = 0; i < k; i++) {
    const p = (len * i) / k, q = (len * (i + 1)) / k, u = Math.min(1, (q - p) / 2.4), e = th / 2;
    const gp = Math.min(y0, o.H(P(p, 0, e)[0], P(p, 0, e)[2])) - 0.35, gq = Math.min(y0, o.H(P(q, 0, e)[0], P(q, 0, e)[2])) - 0.35;
    A.granite.flat([P(p, gp, e + 0.04), P(q, gq, e + 0.04), P(q, y0, e + 0.04), P(p, y0, e + 0.04)], [[p / 2.4, (gp - y0) / 1.4], [q / 2.4, (gq - y0) / 1.4], [q / 2.4, 0], [p / 2.4, 0]]);
    A.panel.flat([P(p, y0, e), P(q, y0, e), P(q, y0 + 1.2, e), P(p, y0 + 1.2, e)], cellUV(low, 0, u, 0, 1));
    A.panel.flat([P(p, y0 + 1.2, e), P(q, y0 + 1.2, e), P(q, y1, e), P(p, y1, e)], cellUV("plasterOld", 0, u, 0.2, 0.2 + (y1 - y0 - 1.2) / 1.2));
    A.panel.flat([P(q, y0 - 0.1, -e), P(p, y0 - 0.1, -e), P(p, y0 + 1.1, -e), P(q, y0 + 1.1, -e)], cellUV("stoneWarm", 0, u, 0, 1));
    A.panel.flat([P(q, y0 + 1.1, -e), P(p, y0 + 1.1, -e), P(p, y1, -e), P(q, y1, -e)], cellUV("plasterOld", 0, u, 0.2, 0.75));
  }
  for (const [t, s] of [[0, -1], [len, 1]] as const) {
    for (const [p, q, n2] of [[y0 - 1.2, y0, "stoneWarm"], [y0, y0 + 1.2, low], [y0 + 1.2, y1, "plasterOld"]] as const) {
      const f = [P(t, p, -th / 2), P(t, p, th / 2), P(t, q, th / 2), P(t, q, -th / 2)];
      A.panel.flat(s < 0 ? f : [f[1], f[0], f[3], f[2]], cellUV(n2, 0.02, 0.17, 0, q - p > 1 ? 1 : (q - p) / 1.2));
    }
  }
  wallCap(A, P(-0.05, y1 + 0.07, 0), P(len + 0.05, y1 + 0.07, 0), n, lod, tone, lime, th);
}

/** 길에 면한 마당 입구: 담 사이에 작은 기와지붕 대문 */
function gateWall(A: Record<string, Acc>, o: TownOpt, a: P2, b: P2, n: P2, len: number, floor: number, low: CellName, lod: Lod, out: TownOut, rnd: () => number, tone: number, lime: boolean) {
  const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len, w = Math.min(2.3, len), m = len < 3.4 ? len / 2 : w / 2 + (len - w) * (rnd() < 0.5 ? 0.12 : 0.88);
  const y0 = floor - 0.33, y1 = y0 + 1.75, P = (t: number, y: number, e = 0) => [a[0] + dx * t + n[0] * e, y, a[1] + dz * t + n[1] * e], at = (t: number): P2 => [a[0] + dx * t, a[1] + dz * t];
  if (m - w / 2 > 0.1) yardWall(A, o, at(0), at(m - w / 2), n, m - w / 2, y0, y1, low, lod, tone, lime);
  if (len - m - w / 2 > 0.1) yardWall(A, o, at(m + w / 2), at(len), n, len - m - w / 2, y0, y1, low, lod, tone, lime);
  const top = y0 + 2.55, B = 0.86, foot = P(m, 0, 0.6), g = o.H(foot[0], foot[2]), sill = Math.min(y0 + 0.1, g + Math.max(0.16, Math.min(0.42, y0 - g))), hw = w / 2 - 0.16;
  for (const [p, q] of [[m - w / 2, m - hw], [m + hw, m + w / 2]]) {
    boxA(A.wood, P((p + q) / 2, (sill + top) / 2), (q - p) / 2, (top - sill) / 2, 0.13, dx, dz, 1);
    boxA(A.granite, P((p + q) / 2, (g - 0.8 + sill) / 2 + 0.05), (q - p) / 2 + 0.05, (sill - g + 0.8) / 2 + 0.05, 0.2, dx, dz, 0.3);
  }
  A.panel.flat([P(m - hw, sill, 0), P(m + hw, sill, 0), P(m + hw, top - 0.2, 0), P(m - hw, top - 0.2, 0)], cellUV("gate", 0, 1, 0, 1));
  A.panel.flat([P(m + hw, sill, -0.05), P(m - hw, sill, -0.05), P(m - hw, top - 0.2, -0.05), P(m + hw, top - 0.2, -0.05)], cellUV("gate", 0, 1, 0, 1));
  boxA(A.wood, P(m, top - 0.1), w / 2, 0.12, 0.13, dx, dz, 1);
  A.granite.flat([P(m - hw, g - 0.4, 0.15), P(m + hw, g - 0.4, 0.15), P(m + hw, sill, 0.15), P(m - hw, sill, 0.15)], [[0, 0], [0.8, 0], [0.8, 0.4], [0, 0.4]]);
  A.granite.flat([P(m - hw, sill, 0.15), P(m + hw, sill, 0.15), P(m + hw, sill, -0.5), P(m - hw, sill, -0.5)], [[0, 0], [0.8, 0], [0.8, 0.4], [0, 0.4]]);
  stairs(A, P, m, hw, 0.15, g, sill);
  // 작은 맞배지붕
  const [cx, , cz] = P(m, 0), bk: Block = { ox: cx, oz: cz, ax: dx, az: dz, L: w / 2 + 0.34, B, ends: ["gable", "gable"], g: [0, 0], free: [[false, false], [false, false]], n: Math.max(2, Math.round((w + 0.68) / PITCH)) }, R = new Roof([bk], top + 0.06);
  roofBlock(A, R, bk, 0, lod, tone, lime, rnd);
  if (lod < 2) lantern(A, P(m + hw + 0.1, sill + 1.7, 0.16), n[0], n[1]);
  const q = P(m, g, 1.2);
  out.gates.push([q[0], g, q[2], Math.atan2(n[0], n[1])]);
}

/** 마당 살림: 장독대·화분·디딤돌 */
function yardThings(A: Record<string, Acc>, y: Rect, X: (u: number, v: number) => P2, h: number, rnd: () => number, lod: Lod) {
  const w = y.u1 - y.u0, d = y.v1 - y.v0;
  if (w < 1.8 || d < 1.8) return;
  const su = rnd() < 0.5 ? 1 : -1, sv = rnd() < 0.5 ? 1 : -1, n = 3 + Math.floor(rnd() * Math.min(6, w * d * 0.35)), seg = lod === 0 ? 14 : 7;
  for (let i = 0; i < n; i++) {
    const s = 0.55 + rnd() * 0.55, u = (y.u0 + y.u1) / 2 + su * (w / 2 - 0.45 - (i % 3) * 0.55), v = (y.v0 + y.v1) / 2 + sv * (d / 2 - 0.42 - Math.floor(i / 3) * 0.55);
    if (u < y.u0 + 0.2 || u > y.u1 - 0.2 || v < y.v0 + 0.2 || v > y.v1 - 0.2) continue;
    const [x, z] = X(u, v);
    lathe(A.clay, x, h, z, (lod ? [[0.16, 0], [0.31, 0.32], [0.21, 0.62], [0.23, 0.68], [0, 0.76]] : [[0.16, 0], [0.25, 0.14], [0.31, 0.34], [0.28, 0.52], [0.2, 0.62], [0.23, 0.65], [0.23, 0.68], [0.08, 0.73], [0.05, 0.78], [0, 0.79]]).map(([a, b]) => [a * s, b * s]), seg);
  }
}
/** 돌려 깎은 그릇 (장독·화분): p = [반지름, 높이] 아래에서 위로 */
export function lathe(A: Acc, x: number, y: number, z: number, p: number[][], seg: number) {
  let last: number[] = [];
  p.forEach(([r, h], i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dr = b[0] - a[0], dh = b[1] - a[1], l = Math.hypot(dr, dh) || 1, row: number[] = [];
    for (let k = 0; k <= seg; k++) {
      const t = (k / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      row.push(A.v(x + c * r, y + h, z + s * r, (c * dh) / l, -dr / l, (s * dh) / l, k / seg, h));
    }
    if (i) for (let k = 0; k < seg; k++) A.quad(last[k + 1], last[k], row[k], row[k + 1]);
    last = row;
  });
}

// ───────── 기와

/** 수키와 한 줄: path 처마→마루, across 가로 방향(오른쪽), outw 처마 밖 방향. sides 단면 마디 */
function rib(A: Record<string, Acc>, path: number[][], ac: number[], outw: number[], sides: number, tone: number, lime: boolean, v0: number) {
  const r = 0.078, h = 0.075, G = A.rib;
  let last: number[] = [], v = v0;
  path.forEach((p, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], tl = Math.hypot(tx, ty, tz) || 1;
    // 지붕면에 수직 = 가로 × 흐름의 반대
    let nx = (ty * ac[2] - tz * ac[1]) / tl, ny = (tz * ac[0] - tx * ac[2]) / tl, nz = (tx * ac[1] - ty * ac[0]) / tl;
    if (ny < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    if (i) v += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1], p[2] - path[i - 1][2]) / LAP;
    const row: number[] = [];
    for (let k = 0; k <= sides; k++) {
      const t = Math.PI * (k / sides), c = -Math.cos(t), s = Math.sin(t), sh = sides === 2 ? 0.75 : 1;
      row.push(G.v(p[0] + ac[0] * c * r + nx * (s * h - 0.012), p[1] + ac[1] * c * r + ny * (s * h - 0.012), p[2] + ac[2] * c * r + nz * (s * h - 0.012), ac[0] * c * sh + nx * Math.max(s, 0.25), ac[1] * c * sh + ny * Math.max(s, 0.25), ac[2] * c * sh + nz * Math.max(s, 0.25), k / sides, v, tone));
    }
    if (i) for (let k = 0; k < sides; k++) G.quad(last[k], last[k + 1], row[k + 1], row[k]);
    last = row;
  });
  // 처마 끝: 회로 메운 동그란 마구리
  const p = path[0], E = lime ? A.lime : A.ridge, m = sides > 2 ? 10 : 6, R2 = r * 0.98, cy = p[1] + 0.012, e0 = 0.014, u = 0.5, v2 = 0.9, id: number[] = [];
  for (let k = 0; k < m; k++) {
    const t = (2 * Math.PI * (k + 0.5)) / m, c = Math.cos(t) * R2, s = Math.sin(t) * R2 * 0.92;
    id.push(E.v(p[0] + ac[0] * c + outw[0] * e0, cy + s, p[2] + ac[2] * c + outw[2] * e0, outw[0], 0.1, outw[2], u, v2));
  }
  for (let k = 1; k + 1 < m; k++) E.tri(id[0], id[k], id[k + 1]);
}

/** 곧게 이어지는 가운데 점을 솎음 (양 끝 점은 그대로) */
const thin = (P: number[][]) => {
  const o = [P[0]];
  for (let i = 1; i + 1 < P.length; i++) {
    const a = o[o.length - 1], b = P[i], c = P[i + 1], t = Math.hypot(b[0] - a[0], b[2] - a[2]) / (Math.hypot(c[0] - a[0], c[2] - a[2]) || 1);
    if (Math.abs(a[1] + (c[1] - a[1]) * t - b[1]) > 0.004) o.push(b);
  }
  o.push(P[P.length - 1]);
  return o;
};

/** 마루(용마루·내림마루·추녀마루): 켜켜이 쌓은 기와 띠 */
function ridgeRun(A: Record<string, Acc>, path: number[][], h: number, w: number, lod: Lod, caps: [boolean, boolean] = [false, false]) {
  if (path.length < 2 || Math.hypot(path[0][0] - path[path.length - 1][0], path[0][2] - path[path.length - 1][2]) < 0.7) return;
  const G = A.ridge, sec = lod ? [[-0.5, -0.12, 0], [-0.42, h, 0.95], [0.42, h, 0.95], [0.5, -0.12, 0]] : [[-0.5, -0.12, 0], [-0.5, h * 0.8, 0.83], [-0.28, h * 0.98, 0.94], [0.28, h * 0.98, 0.94], [0.5, h * 0.8, 0.83], [0.5, -0.12, 0]];
  let u = 0;
  for (let j = 0; j + 1 < sec.length; j++) {
    const [x0, y0, v0] = sec[j], [x1, y1, v1] = sec[j + 1], ex = (x1 - x0) * w, ey = y1 - y0, el = Math.hypot(ex, ey), sx = -ey / el, sy = ex / el;
    let la = -1, lb = -1;
    u = 0;
    path.forEach((p, i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, rx = -dz / l, rz = dx / l;
      if (i) u += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1], p[2] - path[i - 1][2]) / 2.2;
      const e = G.v(p[0] + rx * x0 * w, p[1] + y0, p[2] + rz * x0 * w, rx * sx, sy, rz * sx, u, v0), f = G.v(p[0] + rx * x1 * w, p[1] + y1, p[2] + rz * x1 * w, rx * sx, sy, rz * sx, u, v1);
      if (i) G.quad(la, lb, f, e);
      la = e;
      lb = f;
    });
  }
  // 망와: 끝에 세운 넓적한 기와
  for (const e of [0, 1] as const) {
    const p = path[e ? path.length - 1 : 0], q = path[e ? path.length - 2 : 1], dx = p[0] - q[0], dz = p[2] - q[2], l = Math.hypot(dx, dz) || 1, ox = dx / l, oz = dz / l, rx = oz, rz = -ox, H = caps[e] ? h + 0.025 : h * 0.98, W2 = caps[e] ? w * 0.56 : w * 0.5;
    const S = [[-1, -0.12], [1, -0.12], [1, H * 0.62], [0.72, H * 0.88], [0, H], [-0.72, H * 0.88], [-1, H * 0.62]].map(([a, y]) => [p[0] + ox * 0.03 + rx * a * W2, p[1] + y, p[2] + oz * 0.03 + rz * a * W2]);
    G.flat(S, S.map((_, i) => [0.3 + (i % 3) * 0.02, 0.91]));
  }
}

/** 함석 물받이를 달 처마인가 (길 쪽), 홈통이 내려갈 땅 높이 */
type Gutter = { at: (x: number, z: number) => boolean; H: (x: number, z: number) => number };
function roofBlock(A: Record<string, Acc>, R: Roof, b: Block, k: number, lod: Lod, tone: number, lime: boolean, rnd: () => number, gut?: Gutter) {
  const pit = (2 * b.L) / b.n, bx = -b.az, bz = b.ax;
  const pt = (a: number, w: number): number[] => {
    const [x, z] = R.xz(b, a, w);
    return [x, R.at(b, Math.max(-b.L, Math.min(b.L, a)), w)[0], z];
  };
  /** 처마에서 안으로 갈 수 있는 길이. face 0 옆(자리 a) · 1 끝(자리 w) */
  const reach = (face: number, e: 0 | 1, t: number, from: 1 | -1 = 1) => {
    if (face === 0) {
      let m = b.B;
      for (const q of [0, 1] as const) {
        const d = q ? b.L - t : t + b.L, ty = b.ends[q];
        if (ty === "hip" || ty === "corner") m = Math.min(m, d);
        else if (ty === "hipg") {
          // 합각 자리에서 끊김: 어느 쪽 기둥인지에 따라 왼·오른 값
          const inn = d + (q ? -from : from) * 1e-3;
          if (inn < b.g[q]) m = Math.min(m, d);
        }
      }
      return Math.max(0, m);
    }
    return Math.max(0, Math.min(b.B - Math.abs(t), b.ends[e] === "hipg" ? b.g[e] : Math.min(b.B, 2 * b.L)));
  };
  const face = (f: 0 | 1, e: 0 | 1, s: 1 | -1) => {
    // f 0: 옆면 s 쪽, 자리 = a. f 1: 끝면 e, 자리 = w
    const half = f ? b.B : b.L, n = f ? Math.max(2, Math.round((2 * b.B) / pit)) : b.n, p = (2 * half) / n, es = e ? 1 : -1;
    const at = (t: number, d: number) => (f ? pt(es * (b.L - d), t) : pt(t, s * (b.B - d)));
    const ow = f ? [b.ax * es, 0, b.az * es] : [bx * s, 0, bz * s], ac0 = f ? [bx, 0, bz] : [b.ax, 0, b.az];
    // 바깥에서 볼 때 오른쪽: up × out
    const ac = ow[2] * ac0[0] - ow[0] * ac0[2] > 0 ? ac0 : ac0.map((q) => -q), rev = ac !== ac0;
    const sink = f && b.ends[e] === "corner" ? 0.035 : 0, segs = lod === 0 ? 4 : lod === 1 ? 2 : 3, step = lod === 0 ? 2 : 3, lv = Array.from({ length: segs + 1 }, (_, i) => (b.B * i) / segs + (i === segs ? 0.01 : 0));
    // 판을 나누는 자리: 몇 골마다, 그리고 합각에서 꺾이는 골·끝면 꼭짓점
    const cutAt = new Set([n]);
    if (!f) for (const q of [0, 1] as const) if (b.ends[q] !== "gable" && b.ends[q] !== "cut") {
      const g = b.ends[q] === "hipg" ? b.g[q] : b.B, c = Math.round(g / p);
      cutAt.add(q ? n - c : c);
    }
    if (f) for (const g of b.ends[e] === "hipg" ? [b.g[e], 2 * b.B - b.g[e]] : [b.B]) cutAt.add(Math.round(g / p));
    let spout = false;
    for (let i = 0, i1 = 0; i < n; i = i1) {
      for (i1 = i + 1; i1 < Math.min(n, i + step) && !cutAt.has(i1); i1++);
      const t0 = -half + i * p, t1 = -half + i1 * p, r0 = reach(f, e, t0, 1), r1 = reach(f, e, t1, -1);
      if (r0 < 1e-3 && r1 < 1e-3) continue;
      const mid = (t0 + t1) / 2, tn = tone * (0.9 + 0.2 * rnd());
      // 바닥(암키와)
      const G = lod === 2 ? A.far : A.bed, uv = (t: number, d: number) => (lod === 2 ? [(t + half) / p / 2, d / LAP] : [(t + half) / p, d / LAP]);
      // 통째로 가려진 줄은 건너뜀 (한 군데라도 보이면 그림)
      let seen = false;
      for (const [t, r] of [[mid, (r0 + r1) / 2], [t0 + 0.02, r0], [t1 - 0.02, r1]]) for (let q = 0; q < 6 && !seen && r > 0.02; q++) {
        const m = at(t, Math.max(0.01, (r * 0.98 * q) / 5));
        if (!R.hid(k, m[0], m[2], m[1], f)) seen = true;
      }
      if (seen) {
        // 처마에서 같은 거리마다 꺾음 (이웃한 판과 휘어진 면이 어긋나지 않게)
        for (let j = 0; j < segs && lv[j] < Math.max(r0, r1) - 1e-3; j++) {
          const a0 = Math.min(r0, lv[j]), a1 = Math.min(r1, lv[j]), b0 = Math.min(r0, lv[j + 1]), b1 = Math.min(r1, lv[j + 1]);
          const T = ([[t0, a0], [t1, a1], [t1, b1], [t0, b0]] as P2[]).filter((q, i, L) => i === 0 || Math.hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]) > 1e-4);
          if (T.length > 3 && b0 - a0 < 1e-4) T.pop();
          if (T.length < 3) continue;
          const P = T.map(([t, d]) => at(t, d)), U = T.map(([t, d]) => uv(t, d));
          if (sink) for (const v of P) v[1] -= sink;
          if (rev) {
            P.reverse();
            U.reverse();
          }
          G.flat(P, U, tn);
        }
      }
      // 처마 끝 띠와 처마 밑
      const em = at(mid, 0.01);
      const out = em && !R.bl.some((o, j) => {
        if (j === k) return false;
        const [a, w] = R.loc(o, em[0] + ow[0] * 0.02, em[2] + ow[2] * 0.02);
        return Math.abs(a) < o.L - 0.03 && Math.abs(w) < o.B - 0.03;
      }) && !R.hid(k, em[0], em[2], em[1], f);
      if (out && r0 + r1 > 0.05) {
        const lo = (q: number[], y: number) => [q[0], q[1] - y, q[2]], a = at(t0, 0), c = at(t1, 0), L = rev ? [c, a] : [a, c];
        const od = Math.min(OVER + 0.1, Math.max(r0, 0.02)), oc = Math.min(OVER + 0.1, Math.max(r1, 0.02));
        const ia = at(t0, od), ic = at(t1, oc), I = rev ? [ic, ia] : [ia, ic];
        A.wood.flat([lo(L[0], 0.12), lo(L[1], 0.12), lo(L[1], -0.015), lo(L[0], -0.015)], [[0, 0], [0, t1 - t0], [0.12, t1 - t0], [0.12, 0]]);
        if (lod === 0) A.panel.flat([lo(I[0], 0.12), lo(I[1], 0.12), lo(L[1], 0.12), lo(L[0], 0.12)], cellUV("plasterLow", 0.2, 0.32, 0.4, 0.8));
        else A.soffit.flat([lo(I[0], 0.12), lo(I[1], 0.12), lo(L[1], 0.12), lo(L[0], 0.12)], [[t0 / 1.2, 1], [t1 / 1.2, 1], [t1 / 1.2, 0], [t0 / 1.2, 0]]);
        // 함석 물받이와 홈통
        if (gut && Math.min(r0, r1) > 0.2 && gut.at(em[0] + ow[0] * 0.9, em[2] + ow[2] * 0.9)) {
          const o3 = (q: number[], e: number, y: number) => [q[0] + ow[0] * e, q[1] + y, q[2] + ow[2] * e], [p, q] = L;
          A.tin.flat([o3(p, 0.12, -0.17), o3(q, 0.12, -0.17), o3(q, 0.14, -0.045), o3(p, 0.14, -0.045)], [[0, 0], [1, 0], [1, 1], [0, 1]]);
          A.tin.flat([o3(p, 0.0, -0.19), o3(q, 0.0, -0.19), o3(q, 0.12, -0.17), o3(p, 0.12, -0.17)], [[0, 0], [1, 0], [1, 1], [0, 1]]);
          A.tin.flat([o3(p, 0.14, -0.045), o3(q, 0.14, -0.045), o3(q, 0.02, -0.12), o3(p, 0.02, -0.12)], [[0, 0], [1, 0], [1, 1], [0, 1]]);
          if (!spout) {
            spout = true;
            const w = at(t0, OVER - 0.17), y = gut.H(w[0], w[2]) - 0.1, yt = a[1] - 0.16;
            boxA(A.tin, [w[0], (y + yt) / 2, w[2]], 0.04, (yt - y) / 2, 0.04, b.ax, b.az);
            const c0 = [(w[0] + a[0] + ow[0] * 0.06) / 2, yt, (w[2] + a[2] + ow[2] * 0.06) / 2];
            boxA(A.tin, c0, Math.hypot(w[0] - a[0], w[2] - a[2]) / 2 + 0.05, 0.035, 0.035, ow[0], ow[2]);
          }
        }
        // 서까래
        if (lod === 0) for (let h = i; h < i1; h++) {
          const m = -half + (h + 0.5) * p, rm = reach(f, e, m, 1);
          if (rm < 0.3) continue;
          const r = 0.058, o0 = at(m, 0.06), o1 = at(m, Math.min(OVER + 0.12, rm));
          const ring = (q: number[]) => [-1, -0.5, 0.5, 1].map((h, i2) => [q[0] + ac[0] * r * h, q[1] - 0.12 - (i2 === 1 || i2 === 2 ? 2 * r * 0.92 : r * 0.7), q[2] + ac[2] * r * h]);
          const a0 = ring(o0), a1 = ring(o1);
          for (let j = 0; j < 3; j++) A.wood.flat([a1[j], a1[j + 1], a0[j + 1], a0[j]], [[0, 0.6], [0.1, 0.6], [0.1, 0], [0, 0]]);
          A.wood.flat([[o0[0] - ac[0] * r, o0[1] - 0.12, o0[2] - ac[2] * r], a0[0], a0[1], a0[2], a0[3], [o0[0] + ac[0] * r, o0[1] - 0.12, o0[2] + ac[2] * r]], [[0, 0], [0, 0.02], [0.02, 0.04], [0.04, 0.04], [0.06, 0.02], [0.06, 0]]);
        }
      }
    }
    if (lod === 2) return;
    // 수키와
    for (let i = 0; i <= n; i++) {
      const t = -half + i * p, m = Math.max(reach(f, e, t, 1), reach(f, e, t, -1));
      if (m < 0.12) continue;
      const N = Math.max(4, Math.ceil(m / 0.3)), vis = (d: number) => {
        const q = at(t, d);
        return !R.hid(k, q[0], q[2], q[1] + 0.02, f);
      };
      let from = -1, was = false;
      const cut = (a: number, c: number) => {
        // a 보임, c 가림
        for (let j = 0; j < 4; j++) {
          const h = (a + c) / 2;
          if (vis(h)) a = h;
          else c = h;
        }
        return a;
      };
      const flush = (to: number) => {
        if (from >= 0 && to - from > 0.12) {
          const path = [from, ...lv.filter((d) => d > from + 0.12 && d < to - 0.12), to].map((d) => at(t, d));
          rib(A, path, ac, ow, lod === 0 ? 4 : 2, tone * (0.88 + 0.22 * rnd()), lime && from < 0.02, from / LAP);
        }
        from = -1;
      };
      for (let j = 0; j <= N; j++) {
        const d = (m * j) / N, v = vis(d);
        if (v && !was) from = j ? cut(d, (m * (j - 1)) / N) : 0;
        if (!v && was) flush(cut((m * (j - 1)) / N, d));
        was = v;
      }
      if (was) flush(m);
    }
  };
  face(0, 0, 1);
  face(0, 0, -1);
  for (const e of [0, 1] as const) if (b.ends[e] !== "gable" && b.ends[e] !== "cut") face(1, e, 1);

  // ── 마루
  const RH = Math.min(0.36, 0.2 + b.B * 0.055), RW = 0.23, start = (e: 0 | 1) => (b.ends[e] === "hip" || b.ends[e] === "corner" ? b.B : b.ends[e] === "hipg" ? b.g[e] - 0.14 : b.ends[e] === "gable" ? 0.02 : 0);
  /** 다른 채에 묻힌 토막을 잘라 이어진 것만 */
  const runs = (P: number[][], h: number) => {
    const o: number[][][] = [];
    let c: number[][] = [];
    for (const p of P) {
      let m = NONE;
      R.bl.forEach((q, j) => {
        if (j !== k) m = Math.max(m, R.at(q, ...R.loc(q, p[0], p[2]))[0]);
      });
      if (m < p[1] + h) c.push(p);
      else {
        if (c.length > 1) o.push(c);
        c = [];
      }
    }
    if (c.length > 1) o.push(c);
    return o;
  };
  const a0 = -b.L + start(0), a1 = b.L - start(1);
  if (a1 - a0 > 0.25) {
    const P: number[][] = [], fr = [b.ends[0] !== "cut" && b.ends[0] !== "corner", b.ends[1] !== "cut" && b.ends[1] !== "corner"];
    // 같은 높이로 나란히 겹친 용마루는 앞 채 것만
    const T: number[] = [], long = a1 - a0, dv = lod ? [0, 0.8, 1.9] : [0, 0.4, 0.8, 1.3, 1.9];
    for (const q of dv) if (q < long / 2 - 0.2) T.push(a0 + q, a1 - q);
    for (let q = 1.9 + 0.7; q < long - 1.9 - 0.35; q += R.bl.length > 1 ? 0.7 : 3) T.push(a0 + q);
    if (long < 4) T.push((a0 + a1) / 2);
    T.sort((p, q) => p - q);
    for (const a of T) {
      const q = pt(a, 0), up = Math.max(fr[0] ? Math.max(0, 1 - (a - a0) / 1.8) ** 2 : 0, fr[1] ? Math.max(0, 1 - (a1 - a) / 1.8) ** 2 : 0);
      P.push([q[0], q[1] + 0.13 * up, q[2]]);
    }
    for (const c of runs(P, 0.12)) ridgeRun(A, thin(c), RH, RW, lod, [c[0] === P[0] && fr[0], c[c.length - 1] === P[P.length - 1] && fr[1]]);
  }
  for (const e of [0, 1] as const) {
    const es = e ? 1 : -1, ty = b.ends[e];
    if (ty === "cut") continue;
    const N = lod === 2 ? 2 : lod === 1 ? 3 : 5;
    for (const s of [1, -1] as const) {
      if (ty !== "gable") {
        // 추녀마루: 귀에서 위로
        const m = ty === "hipg" ? b.g[e] : Math.min(b.B, 2 * b.L), P: number[][] = [];
        for (let i = 0; i <= N; i++) {
          const d = (m * i) / N, q = pt(es * (b.L - d), s * (b.B - d));
          const up = 0.1 * Math.max(0, 1 - d / 0.9) ** 2;
          // 진짜 모서리(양옆이 낮음)인 곳만
          const w = 0.22, h1 = R.top(...R.xz(b, es * (b.L - d - w), s * (b.B - d + w))), h2 = R.top(...R.xz(b, es * (b.L - d + w), s * (b.B - d - w))), top = R.top(q[0], q[2]);
          if ((d > 0.3 && (h1 > q[1] - 0.02 || h2 > q[1] - 0.02)) || top > q[1] + 0.03) continue;
          if (ty === "corner" && R.bl.some((o, j) => {
            if (j >= k) return false;
            const [a, w2] = R.loc(o, q[0], q[2]), [y2] = R.at(o, a, w2);
            return Math.abs(y2 - q[1]) < 0.03 && Math.abs(o.B - Math.abs(w2) - (o.L - Math.abs(a))) < 0.12;
          })) continue;
          P.push([q[0], q[1] + up, q[2]]);
        }
        if (P.length > 1) ridgeRun(A, P, 0.2, 0.2, lod, [true, false]);
      }
      if (ty === "hipg" || ty === "gable") {
        // 내림마루와 박공널
        const d0 = ty === "hipg" ? b.g[e] : 0.03, a = es * (b.L - (ty === "hipg" ? b.g[e] - 0.05 : 0.14)), P: number[][] = [], Q: number[][] = [];
        for (let i = 0; i <= N; i++) {
          const d = d0 + ((b.B - d0) * i) / N, y = R.y0 + R.prof(d), [x, z] = R.xz(b, a, s * (b.B - d)), [x2, z2] = R.xz(b, es * (b.L - (ty === "hipg" ? b.g[e] - 0.2 : -0.02)), s * (b.B - d));
          P.push([x, y + 0.02 + (ty === "gable" ? R.lift(b, a, s * (b.B - d)) : 0), z]);
          Q.push([x2, y + (ty === "gable" ? R.lift(b, a, s * (b.B - d)) : 0), z2]);
        }
        for (const c of runs(P, 0.1)) ridgeRun(A, c, 0.18, ty === "hipg" ? 0.34 : 0.26, lod, [c[0] === P[0], false]);
        for (let i = 0; i < N; i++) {
          const p = Q[i], q = Q[i + 1], F = [[p[0], p[1] - 0.24, p[2]], [q[0], q[1] - 0.24, q[2]], [q[0], q[1] + 0.06, q[2]], [p[0], p[1] + 0.06, p[2]]], U = [[0, 0], [0, 0.5], [0.3, 0.5], [0.3, 0]];
          const right = es * s < 0;
          A.wood.flat(right ? F : [F[1], F[0], F[3], F[2]], U);
        }
      }
    }
    // 합각·박공 벽
    if (ty === "hipg" || ty === "gable") {
      const d0 = ty === "hipg" ? b.g[e] : 0.02, a = es * (b.L - (ty === "hipg" ? b.g[e] + 0.01 : OVER)), M = 8, y0 = R.y0 + R.prof(d0) - (ty === "gable" ? 0.1 : 0.02), hh = R.prof(b.B) - R.prof(d0) + 0.1, W = b.B - (ty === "gable" ? OVER : d0), cell: CellName = ty === "hipg" ? (tone > 0.97 ? "gable2" : "gable") : "gable2", [ci, cj] = CELL[cell];
      const P: number[][] = [], U: number[][] = [], add = (w: number, y: number) => {
        const [x, z] = R.xz(b, a, w);
        P.push([x, y, z]);
        U.push([(ci + 0.02 + (0.96 * (w + W)) / (2 * W)) / PANEL.cols, 1 - (cj + 1 - 0.98 * Math.min(1, (y - y0) / Math.max(1.2, hh))) / PANEL.rows]);
      };
      const dir = es;
      add(-W * dir * -1, y0);
      add(-W * dir, y0);
      for (let i = 1; i < M; i++) {
        const w = -W * dir + (2 * W * dir * i) / M;
        add(w, R.y0 + R.prof(b.B - Math.abs(w)) - 0.05);
      }
      // 부채꼴 대신 아래 가운데를 기준으로 (오목한 모서리)
      const [cx, cz] = R.xz(b, a, 0), nx = b.ax * es, nz = b.az * es, G = A.panel, c = G.v(cx, y0, cz, nx, 0, nz, (ci + 0.5) / PANEL.cols, 1 - (cj + 1) / PANEL.rows + 0.002), id = P.map((q, i) => G.v(q[0], q[1], q[2], nx, 0, nz, U[i][0], U[i][1]));
      for (let i = 1; i < id.length; i++) G.tri(c, id[i], id[(i + 1) % id.length]);
    }
  }
}

// ───────── 골목 바닥

/** 골목 띠: 양쪽 담까지의 틈에 맞춰 폭이 달라지는 길. 왼·오른 [m] */
export function laneStrip(A: Acc, line: P2[], H: (x: number, z: number) => number, solid: number[][], o: { max: number; min: number; lift: number; step?: number; r?: number; v0?: number }) {
  const P: P2[] = [], step = o.step ?? 0.8;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / step));
    for (let k = i ? 1 : 0; k <= n; k++) P.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  const N: P2[] = P.map((_, i) => {
    const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    return [-dz / l, dx / l];
  });
  const near = solid.filter((p) => {
    for (let i = 0; i + 1 < p.length; i += 2) if (P.some((q) => Math.abs(q[0] - p[i]) < 9 && Math.abs(q[1] - p[i + 1]) < 9)) return true;
    return false;
  });
  const gap = (s: number) => {
    const raw = P.map((p, i) => {
      for (let d = 0.2; d < o.max; d += 0.15) {
        const x = p[0] + N[i][0] * s * d, z = p[1] + N[i][1] * s * d;
        if (near.some((q) => inP(q, x, z))) return Math.max(o.min, d + 0.5);
      }
      return NaN;
    });
    // 집이 없는 틈은 이웃 값으로 이음
    const fill = raw.map((v, i) => {
      if (!Number.isNaN(v)) return v;
      for (let k = 1; k < 14; k++) for (const j of [i - k, i + k]) if (raw[j] !== undefined && !Number.isNaN(raw[j])) return raw[j];
      return (o.max + o.min) / 2;
    });
    return fill.map((_, i) => {
      let a = 0, w = 0;
      for (let k = -2; k <= 2; k++) if (fill[i + k] !== undefined) {
        const q = 3 - Math.abs(k);
        a += fill[i + k] * q;
        w += q;
      }
      return a / w;
    });
  };
  const L = gap(-1), R = gap(1), K = 4;
  let v = o.v0 ?? 0, last: number[] = [];
  P.forEach((p, i) => {
    if (i) v += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) / 8;
    if (o.r && Math.max(Math.abs(p[0]), Math.abs(p[1])) > o.r) {
      last = [];
      return;
    }
    const row: number[] = [];
    for (let k = 0; k <= K; k++) {
      const u = k / K, d = -L[i] + (L[i] + R[i]) * u, x = p[0] + N[i][0] * d, z = p[1] + N[i][1] * d;
      const e = 0.6, nx = (H(x - e, z) - H(x + e, z)) / (2 * e), nz = (H(x, z - e) - H(x, z + e)) / (2 * e), l = Math.hypot(nx, 1, nz), dip = Math.abs(u - 0.5) > 0.4 ? 0 : 0.012;
      row.push(A.v(x, H(x, z) + o.lift + dip, z, nx / l, 1 / l, nz / l, u, v));
    }
    if (last.length) for (let k = 0; k < K; k++) A.quad(last[k], last[k + 1], row[k + 1], row[k]);
    last = row;
  });
  return { P, N, L, R };
}
