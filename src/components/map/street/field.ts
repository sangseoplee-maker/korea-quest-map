/**
 * 거리 마당(field): 지도 데이터(길 선·건물 바닥·녹지)에서 "여기가 차도인가, 보도인가, 벽에서 얼마나 떨어졌나"를 셈하는 곳.
 *
 * - 길 폭: OSM 등급에서 온 폭(18·14·11·8·7·5·3)을 실제 차도 폭으로 줄여 씀. 폭 3은 보도·산책로라 차도가 아님.
 * - 연석이 있는 길(폭 11 이상)만 차도 가장자리에 턱을 만들고, 골목은 바닥 재질만 바뀜 (서울 이면도로에 보도가 따로 없는 것처럼).
 * - 연석 길끼리 만나는 모서리는 둥글게(smin), 건물 벽에서 1.9m 안은 차도가 못 들어옴.
 */
import type { AreaData } from "../areaData";
import type { Band } from "../carve";
import { G, W } from "./assets";
import { BACK, DOORS, fromF, inPass, inRect, joined, LEAF, passOf, PLINTH, POST, unitsOf, type Pad, type Pass, type Yard } from "./gates";
import { pondOf, type Pond } from "./pond";
import { toLocal } from "@/lib/areas";
import { zoneAt, type StreetZone } from "./zones";

export type Cls = -1 | 0 | 1 | 2 | 3; // 보도 / 골목(5) / 이면도로(6~8) / 2차로(11) / 큰길(14·18)
export interface Line {
  pts: number[]; // x, z, …
  cum: number[];
  len: number;
  w: number;
  cls: Cls;
  hw: number; // 차도 반너비
  dual: number; // 나란한 반대 차로 쪽: 0 없음, +1 왼쪽, -1 오른쪽 (진행 방향 기준), 값의 크기 = 두 선 사이 거리
}
interface Seg {
  ax: number;
  az: number;
  dx: number;
  dz: number;
  L2: number;
  hw: number;
  cls: Cls;
  ang: number;
  line: number;
}

const sm = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const GC = 16; // 칸 크기(m)
const REACH = 26; // 이보다 멀면 길 없음으로 봄

export function hash(i: number) {
  let x = (i + 1) * 2654435761;
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519);
  x ^= x >>> 13;
  return (x >>> 0) / 4294967295;
}

export function inPoly(p: number[], x: number, z: number, off = 0) {
  let c = false;
  for (let i = off, j = p.length - 2; i + 1 < p.length; j = i, i += 2) {
    const xi = p[i], zi = p[i + 1], xj = p[j], zj = p[j + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** 거리 바닥보다 낮거나 높은 따로 지은 자리 (청계천 물길·다리·광장) */
export interface Over {
  band: Band;
  /** 거리 바닥에서 잰 발밑 높이 (다리 위 +, 물가 산책로 -), 상관없는 곳이면 null */
  step(x: number, z: number): number | null;
  /** 사람이 못 가는 자리 (난간 밖 허공) */
  blocks(x: number, z: number): boolean;
  /** 물길에 붙은 보도까지: 땅의 턱을 없애 물길 쪽 보도 아래로 숨김 */
  sunk(x: number, z: number): boolean;
}

interface PolySet {
  polys: number[][];
  grid: Map<number, number[]>;
}

export class StreetField {
  readonly lines: Line[] = [];
  private segs: Seg[] = [];
  private sg = new Map<number, number[]>();
  private wallG = new Map<number, number[]>(); // 8m 칸 → 벽 [ax,az,bx,bz] 번호
  private walls: number[] = [];
  private bG = new Map<number, number[]>();
  /** 건물 번호 → 채마다의 통로 (궁궐 안 전각만) */
  readonly passes = new Map<number, (Pass | null)[]>();
  private sets: Record<"g" | "h" | "q" | "p" | "w", PolySet>;
  /** 건물 높이 칸 (하늘이 얼마나 보이나) */
  private hc = 4;
  private hw2: number;
  private hd2: number;
  private hn: number;
  private hm: number;
  private hgt: Float32Array;

  constructor(
    readonly data: AreaData,
    readonly hw: number,
    readonly hd: number,
    readonly origin: [number, number],
    readonly cleared: (x: number, z: number) => boolean,
    readonly over: Over | null = null,
    readonly yards: Yard[] = [],
    pads: Pad[] = [],
  ) {
    this.hw2 = hw + 8;
    this.hd2 = hd + 8;
    this.hn = Math.ceil((this.hw2 * 2) / this.hc);
    this.hm = Math.ceil((this.hd2 * 2) / this.hc);
    this.hgt = new Float32Array(this.hn * this.hm);
    const set = (polys: number[][] | undefined): PolySet => {
      const s: PolySet = { polys: polys ?? [], grid: new Map() };
      s.polys.forEach((p, i) => {
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (let k = 0; k + 1 < p.length; k += 2) {
          x0 = Math.min(x0, p[k]);
          x1 = Math.max(x1, p[k]);
          z0 = Math.min(z0, p[k + 1]);
          z1 = Math.max(z1, p[k + 1]);
        }
        for (let gx = Math.floor(x0 / 32); gx <= Math.floor(x1 / 32); gx++) for (let gz = Math.floor(z0 / 32); gz <= Math.floor(z1 / 32); gz++) push(s.grid, key(gx, gz), i);
      });
      return s;
    };
    this.sets = { g: set(data.g), h: set(data.h), q: set(data.q), p: set(data.p), w: set(data.w) };
    pads.forEach((p) => this.addPad(p));
    const seen = new Set<string>();
    for (const p of data.w ?? []) {
      const q = pondOf(p), id = q && Math.round(q.x) + "," + Math.round(q.z) + "," + Math.round(q.r);
      if (!q || seen.has(id!) || over?.blocks(q.x, q.z)) continue;
      seen.add(id!);
      this.ponds.push(q);
    }
    this.doors = DOORS.map(([a, b, c, d]) => toLocal((a + c) / 2, (b + d) / 2, origin));
    this.buildLines();
    this.buildWalls();
  }

  inside(kind: "g" | "h" | "q" | "p" | "w", x: number, z: number) {
    const s = this.sets[kind];
    const l = s.grid.get(key(Math.floor(x / 32), Math.floor(z / 32)));
    if (!l) return false;
    for (const i of l) if (inPoly(s.polys[i], x, z)) return true;
    return false;
  }

  private buildLines() {
    const HALF: Record<number, number> = { 18: 8.2, 14: 6.8, 11: 4.3, 8: 3.1, 7: 2.9, 6: 2.6, 5: 1.9, 3: 1.3 };
    for (const l of this.data.r) {
      if (l.length < 5) continue;
      const w = l[0];
      const cls: Cls = w >= 14 ? 3 : w >= 10 ? 2 : w >= 6 ? 1 : w >= 5 ? 0 : -1;
      const pts = l.slice(1);
      const cum = [0];
      for (let i = 2; i + 1 < pts.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
      this.lines.push({ pts, cum, len: cum[cum.length - 1], w, cls, hw: HALF[w] ?? w * 0.42, dual: 0 });
    }
    // 나란한 반대 차로 찾기 (큰길은 방향마다 선이 따로 있음)
    const big = this.lines.filter((l) => l.cls >= 2);
    for (const a of big) {
      let sum = 0, n = 0;
      for (const f of [0.2, 0.5, 0.8]) {
        const p = at(a, a.len * f);
        let best = 1e9, side = 0;
        for (const b of big) {
          if (b === a) continue;
          for (let i = 0; i + 3 < b.pts.length; i += 2) {
            const dx = b.pts[i + 2] - b.pts[i], dz = b.pts[i + 3] - b.pts[i + 1];
            const L = Math.hypot(dx, dz) || 1;
            if (Math.abs((dx * p.dx + dz * p.dz) / L) < 0.94) continue;
            const t = Math.max(0, Math.min(1, ((p.x - b.pts[i]) * dx + (p.z - b.pts[i + 1]) * dz) / (L * L)));
            const qx = b.pts[i] + dx * t - p.x, qz = b.pts[i + 1] + dz * t - p.z;
            const d = Math.hypot(qx, qz);
            if (d < best && d > 2.5 && d < 24 && Math.abs(qx * p.dx + qz * p.dz) < 4) {
              best = d;
              side = p.dz * qx - p.dx * qz > 0 ? 1 : -1; // +1 = 왼쪽 (x동 z남, 왼쪽 = (dz, -dx))
            }
          }
        }
        if (side) {
          sum += side * best;
          n++;
        }
      }
      if (n >= 2) a.dual = sum / n;
      if (a.dual) a.hw = a.cls === 3 ? 7.0 : 3.6;
    }
    this.lines.forEach((l, li) => {
      if (l.cls < 0) return;
      for (let i = 0; i + 3 < l.pts.length; i += 2) {
        const ax = l.pts[i], az = l.pts[i + 1], dx = l.pts[i + 2] - ax, dz = l.pts[i + 3] - az;
        const L2 = dx * dx + dz * dz;
        if (L2 < 0.01) continue;
        const id = this.segs.length;
        this.segs.push({ ax, az, dx, dz, L2, hw: l.hw, cls: l.cls, ang: Math.atan2(dz, dx), line: li });
        const r = REACH + l.hw;
        const x0 = Math.min(ax, ax + dx) - r, x1 = Math.max(ax, ax + dx) + r, z0 = Math.min(az, az + dz) - r, z1 = Math.max(az, az + dz) + r;
        for (let gx = Math.floor(x0 / GC); gx <= Math.floor(x1 / GC); gx++)
          for (let gz = Math.floor(z0 / GC); gz <= Math.floor(z1 / GC); gz++) {
            // 칸 가운데에서 선분까지 거리로 한 번 거름
            const cx = (gx + 0.5) * GC, cz = (gz + 0.5) * GC;
            const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / L2));
            if (Math.hypot(ax + dx * t - cx, az + dz * t - cz) < r + GC * 0.71) push(this.sg, key(gx, gz), id);
          }
      }
    });
  }

  private buildWalls() {
    const ways: { pts: number[] }[] = [...joined(this.lines), ...DOORS.map(([a, b, c, d]) => ({ pts: [...toLocal(a, b, this.origin), ...toLocal(c, d, this.origin)] }))];
    this.data.b.forEach((b, i) => {
      if (b[1] === 2) return;
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let k = 2; k + 1 < b.length; k += 2) {
        x0 = Math.min(x0, b[k]);
        x1 = Math.max(x1, b[k]);
        z0 = Math.min(z0, b[k + 1]);
        z1 = Math.max(z1, b[k + 1]);
      }
      if (this.cleared((x0 + x1) / 2, (z0 + z1) / 2)) return;
      for (let gx = Math.floor(x0 / GC); gx <= Math.floor(x1 / GC); gx++) for (let gz = Math.floor(z0 / GC); gz <= Math.floor(z1 / GC); gz++) push(this.bG, key(gx, gz), i);
      const h = Math.max(3, b[0]);
      for (let gx = Math.floor((x0 + this.hw2) / this.hc); gx <= Math.floor((x1 + this.hw2) / this.hc); gx++)
        for (let gz = Math.floor((z0 + this.hd2) / this.hc); gz <= Math.floor((z1 + this.hd2) / this.hc); gz++) {
          if (gx < 0 || gz < 0 || gx >= this.hn || gz >= this.hm) continue;
          const x = (gx + 0.5) * this.hc - this.hw2, z = (gz + 0.5) * this.hc - this.hd2;
          const k = gz * this.hn + gx;
          if (h > this.hgt[k] && inPoly(b, x, z, 2)) this.hgt[k] = h;
        }
      let ps: Pass[] = [];
      if (this.heritage(b)) {
        const l = unitsOf(b).map((u) => passOf(u, ways, this.yards));
        ps = l.filter((p): p is Pass => !!p);
        if (ps.length) this.passes.set(i, l);
      }
      for (let k = 2; k + 1 < b.length; k += 2) {
        const j = k + 2 < b.length ? k + 2 : 2;
        if (ps.length) this.splitWall(b[k], b[k + 1], b[j], b[j + 1], ps);
        else this.addWall(b[k], b[k + 1], b[j], b[j + 1]);
      }
      ps.forEach((p) => this.passWalls(p));
    });
  }
  /** 통로 옆벽과 가운데 기둥, 회랑의 뒷벽과 기둥 줄, 그 바닥 */
  private passWalls(p: Pass) {
    const wall = (x0: number, z0: number, x1: number, z1: number) => this.addWall(...fromF(p, x0, z0), ...fromF(p, x1, z1));
    const post = (lx: number, lz: number) => wall(lx - 0.12, lz, lx + 0.12, lz);
    let u = -p.a;
    for (const [k0, k1] of p.runs) {
      const x0 = k0 * p.bw - p.a + POST, x1 = (k1 + 1) * p.bw - p.a - POST;
      const lo = p.open < 0 ? p.c - BACK : -p.B, hi = p.open > 0 ? BACK - p.c : p.B;
      wall(x0, lo, x0, hi);
      wall(x1, lo, x1, hi);
      if (!p.open) {
        for (let k = k0 + 1; k <= k1; k++) for (const s of [-1, 0, 1]) post(k * p.bw - p.a, s * p.c);
        this.addPad({ ...p, x0, x1, z0: -p.c - 0.35, z1: p.c + 0.35, h: p.gate ? 0.12 : 0.07, lay: G.brick });
      } else {
        // 안으로 젖혀 둔 문짝
        const z0 = -p.open * (p.c - BACK), z1 = z0 + p.open * LEAF;
        wall(x0 + 0.06, z0, x0 + 0.06, z1);
        wall(x1 - 0.06, z0, x1 - 0.06, z1);
        wall(u, -p.open * (p.c - BACK), x0, -p.open * (p.c - BACK));
      }
      u = x1;
    }
    if (!p.open) return;
    wall(u, -p.open * (p.c - BACK), p.a, -p.open * (p.c - BACK));
    const n = Math.round((p.a * 2) / p.bw);
    for (let k = 0; k <= n; k++) for (const z of [p.open * (p.c - 0.02), 0]) post(k * p.bw - p.a, z);
    const e = p.B + 0.45, b = p.c + 0.05;
    this.addPad({ ...p, x0: -p.a - 0.3, x1: p.a + 0.3, z0: p.open > 0 ? -b : -e, z1: p.open > 0 ? e : b, h: PLINTH, lay: G.brick });
  }

  /** 연못 (물길은 빼고) */
  readonly ponds: Pond[] = [];
  /** 낮은 돌바닥 (기단·문 바닥·어도) */
  readonly pads: Pad[] = [];
  private pG = new Map<number, number[]>();
  private addPad(p: Pad) {
    const id = this.pads.push(p) - 1;
    const q = [fromF(p, p.x0, p.z0), fromF(p, p.x1, p.z0), fromF(p, p.x1, p.z1), fromF(p, p.x0, p.z1)];
    const X = q.map((v) => Math.floor(v[0] / GC)), Z = q.map((v) => Math.floor(v[1] / GC));
    for (let gx = Math.min(...X); gx <= Math.max(...X); gx++) for (let gz = Math.min(...Z); gz <= Math.max(...Z); gz++) push(this.pG, key(gx, gz), id);
  }
  /** 그 자리 돌바닥 높이 (없으면 -1) */
  pad(x: number, z: number) {
    const l = this.pG.get(key(Math.floor(x / GC), Math.floor(z / GC)));
    let h = -1;
    if (l) for (const i of l) if (this.pads[i].h > h && inRect(this.pads[i], x, z)) h = this.pads[i].h;
    return h;
  }
  yard(x: number, z: number) {
    return this.yards.some((y) => inRect(y, x, z, 0.8));
  }
  /** 이름난 문의 자리 (지도엔 보통 건물로 들어 있기도 함) */
  private doors: [number, number][] = [];
  /** 궁궐 경내 건물인가 (담에 걸쳐 선 문도) */
  heritage(b: number[]) {
    let cx = 0, cz = 0;
    const n = (b.length - 2) / 2;
    for (let k = 2; k + 1 < b.length; k += 2) {
      cx += b[k] / n;
      cz += b[k + 1] / n;
    }
    if (this.inside("h", cx, cz)) return true;
    if (this.doors.some(([x, z]) => inPoly(b, x, z, 2))) return true;
    if (b[1] !== 1) return false;
    for (let k = 2; k + 1 < b.length; k += 2) if (this.inside("h", b[k], b[k + 1])) return true;
    return false;
  }
  /** 통로와 겹치는 조각은 빼고 벽을 넣음 */
  private splitWall(ax: number, az: number, bx: number, bz: number, ps: Pass[]) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.15));
    let s = -1;
    for (let i = 0; i <= n; i++) {
      const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const solid = i < n && !ps.some((p) => inPass(p, x, z));
      if (solid && s < 0) s = i;
      else if (!solid && s >= 0) {
        this.addWall(ax + ((bx - ax) * s) / n, az + ((bz - az) * s) / n, ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n);
        s = -1;
      }
    }
  }

  addWall(ax: number, az: number, bx: number, bz: number) {
    if (Math.abs(ax - bx) + Math.abs(az - bz) < 0.2) return;
    const id = this.walls.length;
    this.walls.push(ax, az, bx, bz);
    for (let gx = Math.floor((Math.min(ax, bx) - 4) / 8); gx <= Math.floor((Math.max(ax, bx) + 4) / 8); gx++)
      for (let gz = Math.floor((Math.min(az, bz) - 4) / 8); gz <= Math.floor((Math.max(az, bz) + 4) / 8); gz++) push(this.wallG, key(gx, gz), id);
  }

  /** 가장 가까운 벽까지 거리 (4m 넘으면 4) */
  wall(x: number, z: number) {
    const l = this.wallG.get(key(Math.floor(x / 8), Math.floor(z / 8)));
    let d = 16;
    if (l)
      for (const i of l) {
        const w = this.walls, ax = w[i], az = w[i + 1], dx = w[i + 2] - ax, dz = w[i + 3] - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        const qx = ax + dx * t - x, qz = az + dz * t - z;
        d = Math.min(d, qx * qx + qz * qz);
      }
    return Math.sqrt(d);
  }

  /** 건물 안이면 그 번호, 아니면 -1 (통로는 밖으로 침. raw면 통로도 건물 안) */
  building(x: number, z: number, raw = false) {
    const l = this.bG.get(key(Math.floor(x / GC), Math.floor(z / GC)));
    if (l) for (const i of l) if (inPoly(this.data.b[i], x, z, 2) && (raw || !this.passes.get(i)?.some((p) => p && inPass(p, x, z)))) return i;
    return -1;
  }

  /** [연석 길 가장자리까지 거리(안쪽 -), 이면도로·골목 가장자리까지 거리, 그 골목 등급, 연석 길 등급] */
  roads(x: number, z: number, out: Float64Array) {
    let a = REACH, aAng = 0, aC = 0, b = REACH, m = REACH, mc = 0;
    const l = this.sg.get(key(Math.floor(x / GC), Math.floor(z / GC)));
    if (l) {
      for (const i of l) {
        const s = this.segs[i];
        const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.L2));
        const d = Math.hypot(s.ax + s.dx * t - x, s.az + s.dz * t - z) - s.hw;
        if (s.cls >= 2) {
          if (d < a) {
            if (cross(s.ang, aAng) > 0.42) b = Math.min(b, a);
            a = d;
            aAng = s.ang;
            aC = s.cls;
          }
        } else if (d < m) {
          m = d;
          mc = s.cls;
        }
      }
      // 두 번째로 가까운, 방향이 다른 길 (모서리 둥글리기)
      if (a < 12)
        for (const i of l) {
          const s = this.segs[i];
          if (s.cls < 2 || cross(s.ang, aAng) <= 0.42) continue;
          const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.L2));
          b = Math.min(b, Math.hypot(s.ax + s.dx * t - x, s.az + s.dz * t - z) - s.hw);
        }
    }
    const k = 6;
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    out[0] = Math.min(a, b) - h * h * k * 0.25;
    out[1] = m;
    out[2] = mc;
    out[3] = aC;
    return out;
  }

  private tmp = new Float64Array(4);
  /** 차도(연석 안) 가장자리까지 부호 거리 — 벽에서 1.9m 안은 차도 아님 */
  carriage(x: number, z: number) {
    const r = this.roads(x, z, this.tmp);
    return Math.max(r[0], 1.9 - this.wall(x, z));
  }

  /** 걷는 바닥의 턱 높이 (차도 0, 보도 0.14, 골목 어귀·안쪽 동네로 갈수록 0) */
  raise(fM: number, fm: number) {
    return 0.14 * (1 - sm(9, 17, fM)) * sm(0.1, 2.6, fm);
  }
  step(x: number, z: number) {
    const o = this.over?.step(x, z);
    if (o !== undefined && o !== null) return o;
    const p = this.pad(x, z);
    if (p >= 0) return p;
    const c = this.carriage(x, z);
    if (c < 0) return 0;
    return this.raise(this.tmp[0], this.tmp[1]);
  }

  /** 하늘이 보이는 정도 0~1 (둘레 10방향 건물 높이) — 땅 높이 y에서 */
  sky(x: number, z: number, y = 0) {
    let s = 0;
    for (let k = 0; k < 10; k++) {
      const a = (k + 0.5) * 0.6283;
      const cx = Math.cos(a), cz = Math.sin(a);
      let t = 0;
      for (const d of STEPS) {
        const gx = Math.floor((x + cx * d + this.hw2) / this.hc), gz = Math.floor((z + cz * d + this.hd2) / this.hc);
        if (gx < 0 || gz < 0 || gx >= this.hn || gz >= this.hm) break;
        const h = this.hgt[gz * this.hn + gx] - y;
        if (h > 0) t = Math.max(t, h / d);
      }
      s += 1 / (1 + t * t);
    }
    return s / 10;
  }

  zone(x: number, z: number): StreetZone {
    return zoneAt(x, z, this.origin);
  }
}

const STEPS = [2.5, 5, 8, 12, 17, 24, 34, 48];
const cross = (a: number, b: number) => Math.abs(Math.sin(a - b));
const key = (x: number, z: number) => (x + 2048) * 4096 + (z + 2048);
function push(m: Map<number, number[]>, k: number, v: number) {
  const l = m.get(k);
  if (l) {
    if (l[l.length - 1] !== v) l.push(v);
  } else m.set(k, [v]);
}

/** 선 위 s미터 지점과 방향 */
export function at(l: Line, s: number) {
  const c = l.cum;
  let k = 1;
  while (k < c.length - 1 && c[k] < s) k++;
  const a = c[k - 1], b = c[k];
  const u = b > a ? (s - a) / (b - a) : 0;
  const x1 = l.pts[(k - 1) * 2], z1 = l.pts[(k - 1) * 2 + 1], x2 = l.pts[k * 2], z2 = l.pts[k * 2 + 1];
  const L = Math.hypot(x2 - x1, z2 - z1) || 1;
  return { x: x1 + (x2 - x1) * u, z: z1 + (z2 - z1) * u, dx: (x2 - x1) / L, dz: (z2 - z1) / L };
}

export { G, W, sm };
