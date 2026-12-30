/**
 * 거리 마당(field): 지도 데이터(길 선·건물 바닥·녹지)에서 "여기가 차도인가, 보도인가, 벽에서 얼마나 떨어졌나"를 셈하는 곳.
 *
 * - 길 폭: OSM 등급에서 온 폭(18·14·11·8·7·5·3)을 실제 차도 폭으로 줄여 씀. 폭 3은 보도·산책로라 차도가 아님.
 * - 연석이 있는 길(폭 11 이상)만 차도 가장자리에 턱을 만들고, 골목은 바닥 재질만 바뀜 (서울 이면도로에 보도가 따로 없는 것처럼).
 * - 연석 길끼리 만나는 모서리는 둥글게(smin), 건물 벽에서 1.9m 안은 차도가 못 들어옴.
 */
import type { Lanes } from "./market/lanes";
import type { AreaData } from "../areaData";
import { inBand, type Band } from "../carve";
import { G, W } from "./assets";
import { BACK, DOORS, fromF, inPass, inRect, joined, LEAF, passOf, PLINTH, POST, unitsOf, type Pad, type Pass, type Yard } from "./gates";
import { pondOf, type Pond } from "./pond";
import { toLocal } from "@/lib/areas";
import { infill } from "./infill";
import { WANGGOK, wanggokHomes } from "./wanggok";
import { Rural } from "./rural";
import { pitchOf, type Pitch } from "./village";
import type { SignName } from "./names";
import { hanokUnits } from "../hanokKit";
import { Shore, WATER_Y } from "./shore";
import { zoneAt, type StreetZone } from "./zones";

export interface FieldOpt {
  y0: number;
  heightAt: (x: number, z: number) => number;
  /** 청계천 물길·다리 */
  over?: Over | null;
  /** 실제 지형(산) 지역 */
  dem?: boolean;
  city: string;
  area?: string;
  /** 토지 용도로 거리 성격을 나누지 않음 (경복궁 지역: 거리마다 이미 정해 둠) */
  plain?: boolean;
  /** 이 안에서는 큰 건물 옆·골목 안쪽 빈터까지 채움 (디오라마: 네모 안이 휑해 보이지 않게) */
  dense?: (x: number, z: number) => boolean;
  /** 산비탈까지 집이 들어찬 동네: 비탈을 숲으로 보지 않음 (디오라마) */
  built?: boolean;
  /** 거리 성격 몇 가지를 바꿔 씀 (디오라마) */
  tone?: Partial<StreetZone>;
  /** 궁궐 문을 열고 마당·연못을 따로 짓는 지역 (경복궁·종로) */
  /** 재래시장 통로 (market/) */
  lanes?: Lanes | null;
  palace?: { yards: Yard[]; pads: Pad[]; courts: number[][]; shrine: number[] | null };
}

export type Cls = -1 | 0 | 1 | 2 | 3; // 보도 / 골목(5) / 이면도로(6~8) / 2차로(11) / 큰길(14·18)
export interface Line {
  /** 시장 통로: 사람이 다니는 띠 [안, 밖] */
  free?: [number, number];
  pts: number[]; // x, z, …
  cum: number[];
  len: number;
  w: number;
  cls: Cls;
  hw: number; // 차도 반너비
  /** 강변·모래사장 산책로 */
  stroll?: boolean;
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
  /** 옹벽 윗선까지 거리 (물길 안쪽이 음수) */
  gap(x: number, z: number): number;
}

interface PolySet {
  polys: number[][];
  grid: Map<number, number[]>;
}

export class StreetField {
  readonly over: Over | null;
  readonly lines: Line[] = [];
  private segs: Seg[] = [];
  private sg = new Map<number, number[]>();
  private wallG = new Map<number, number[]>(); // 8m 칸 → 벽 [ax,az,bx,bz] 번호
  private walls: number[] = [];
  private tops: number[] = []; // 벽마다 땅에서 윗선까지 (넘지 못하는 벽은 Infinity)
  private fence0 = 1e9;
  private bG = new Map<number, number[]>();
  /** 건물 번호 → 채마다의 통로 (궁궐 안 전각만) */
  readonly passes = new Map<number, (Pass | null)[]>();
  /** 건물 번호 → 그 안의 실제 가게 이름 (names.ts) */
  readonly named = new Map<number, SignName[]>();
  private sets: Record<"g" | "h" | "q" | "p" | "w", PolySet>;
  private uses: PolySet; // 토지 용도 (첫 값이 종류)
  readonly shore: Shore | null;
  /** 물 위를 지나는 길 (다리 상판): 선분과 반너비 */
  private deckG = new Map<number, number[]>();
  private decks: number[] = []; // ax, az, bx, bz, 반너비
  /** 다리 놓인 길 번호 → 반너비 */
  readonly bridges = new Map<number, number>();
  /** 산책로·자전거길 (차도가 아닌 좁은 길): ax, az, bx, bz, 반너비, 종류(0 포장 1 자전거 2 흙길) */
  private pathG = new Map<number, number[]>();
  private paths: number[] = [];
  /** 건물 높이 칸 (하늘이 얼마나 보이나) */
  private hc = 4;
  private hw2: number;
  private hd2: number;
  private hn: number;
  private hm: number;
  private hgt: Float32Array;
  /** 강원·제주: 읍내·들판·숲 가리기와 담 (다른 곳은 null) */
  readonly rural: Rural | null = null;

  constructor(
    public data: AreaData,
    readonly hw: number,
    readonly hd: number,
    readonly origin: [number, number],
    readonly cleared: (x: number, z: number) => boolean,
    readonly opt: FieldOpt,
  ) {
    this.over = opt.over ?? null;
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
    this.buildLines();
    const U = (data.u ?? []).filter((u) => u[0] !== 6 && u.length > 6);
    this.uses = set(U.map((u) => u.slice(1)));
    this.kinds = U.map((u) => u[0]);
    this.sands = set((data.u ?? []).filter((u) => u[0] === 6 && opt.city !== "seoul").map((u) => u.slice(1))); // 서울의 '모래'는 궁궐 마사토 마당
    const st = opt.over;
    // 모형으로 지은 물길(청계천) 자리의 물 다각형은 빼고
    const mid = (p: number[]) => {
      let n = 0, c = 0;
      for (let i = 0; i + 1 < p.length; i += 2) {
        if (Math.abs(p[i]) > hw || Math.abs(p[i + 1]) > hd) continue;
        n++;
        if (st!.gap(p[i], p[i + 1]) < 6) c++;
      }
      return n > 0 && c > n * 0.5;
    };
    this.yards = opt.palace?.yards ?? [];
    opt.palace?.pads.forEach((p) => this.addPad(p));
    // 궁궐 연못은 따로 (pond.ts), 나머지 물은 물가 셈으로
    const own = new Set<number[]>(), seen = new Set<string>();
    if (opt.palace)
      for (const p of data.w ?? []) {
        const q = pondOf(p);
        if (!q || (st && mid(p)) || !(opt.plain || this.inside("h", q.x, q.z))) continue;
        own.add(p);
        const id = Math.round(q.x) + "," + Math.round(q.z) + "," + Math.round(q.r);
        if (seen.has(id)) continue;
        seen.add(id);
        this.ponds.push(q);
      }
    this.shore = Shore.make(data, hw, hd, (p) => own.has(p) || (!!st && mid(p)), opt.city !== "seoul", opt.dem ? opt.heightAt : undefined);
    if (opt.palace) this.doors = DOORS.map(([a, b, c, d]) => toLocal((a + c) / 2, (b + d) / 2, origin));
    if (!opt.plain) {
      this.data = { ...data, b: data.b.map((b, i) => this.fit(b, i)) };
      const n = this.data.b.length;
      if (opt.area === "songjiho") {
        const [wx, wz] = toLocal(...WANGGOK, origin);
        this.data.b.push(...wanggokHomes(wx, wz));
      }
      this.data.b.push(...infill(this));
      if (opt.city === "gangwon" || opt.city === "jeju") this.data.b = this.data.b.map((b, i) => (i < n ? b : this.fit(b, i)));
    }
    this.buildWalls();
    if (this.shore) this.buildDecks();
    this.buildPaths();
    if (opt.city === "gangwon" || opt.city === "jeju") {
      this.rural = new Rural(this);
      this.fence0 = this.walls.length;
      this.rural.plan();
    }
    this.buildStrolls();
  }
  /** 모래사장을 거니는 사람들의 길 (지도엔 없는 선, 바닥에 그리지 않음): 물가를 따라 8m·22m 안쪽 */
  private buildStrolls() {
    const S = this.shore;
    if (!S?.beach.length) return;
    for (const D of [8, 22, 40]) {
      let pts: number[] = [];
      const flush = () => {
        const cum = [0];
        for (let i = 2; i + 1 < pts.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
        if (cum[cum.length - 1] > 30) this.lines.push({ pts, cum, len: cum[cum.length - 1], w: 3, cls: -1, hw: 1.3, dual: 0, stroll: true });
        pts = [];
      };
      for (const [ax, az, bx, bz, nx, nz] of S.beach) {
        const x = (ax + bx) / 2 + nx * D, z = (az + bz) / 2 + nz * D, n = pts.length;
        const d = n ? Math.hypot(x - pts[n - 2], z - pts[n - 1]) : 99;
        if (n && d > 45) flush();
        if (d < 9 || S.d(x, z) < D * 0.6 || S.sand(x, z) < 0.5 || Math.abs(x) > this.hw || Math.abs(z) > this.hd) continue;
        pts.push(x, z);
        if (pts.length >= 14) {
          flush(); // 60m 안팎 토막으로 (끝점을 나눠 가져 이어서 걸음)
          pts.push(x, z);
        }
      }
      flush();
    }
  }
  private kinds: number[] = [];
  /** 비탈지붕을 얹을 집 (강원·제주): 건물 번호 → 지붕 종류 */
  readonly pitch = new Map<number, Pitch>();
  /** 건물 높이 다듬기: 동네마다 정한 작은 집 높이 한도, 물 위에 떠 있는 건물은 두 층까지 */
  private fit(b: number[], i: number) {
    const rural = this.opt.city === "gangwon" || this.opt.city === "jeju";
    if (b[1] !== 0 || (b[0] < 8 && !rural)) return b;
    let cx = 0, cz = 0, a = 0;
    const n = (b.length - 2) / 2;
    for (let k = 2, j = b.length - 2; k + 1 < b.length; j = k, k += 2) {
      cx += b[k] / n;
      cz += b[k + 1] / n;
      a += b[j] * b[k + 1] - b[k] * b[j + 1];
    }
    let H = b[0];
    const m = this.zone(cx, cz).maxH;
    if (m && Math.abs(a) < 520) H = Math.min(H, m * (0.62 + 0.38 * hash(i * 17 + 3)));
    if (this.shore && this.shore.d(cx, cz) < -4) H = Math.min(H, 7.5);
    if (rural) {
      const zn = this.zone(cx, cz), A = Math.abs(a) / 2, k = pitchOf(H, A, i, zn, this.opt.city === "jeju");
      if (k >= 0 && !(H <= 11 && A > 24 && A < 420 && hash(i * 71 + 5) < zn.hanok) && hanokUnits(b.slice(2)).length) {
        this.pitch.set(i, k as Pitch);
        H = k === 2 ? 2.35 : H > 5.2 ? 5.5 : 2.75; // 벽 높이 (지붕은 따로)
      }
    }
    return H === b[0] ? b : [H, ...b.slice(1)];
  }
  /** 토지 용도: 1 주거 2 상업 3 공업 4 학교 5 공사장, 모르면 0 */
  use(x: number, z: number) {
    const s = this.uses, l = s.grid.get(key(Math.floor(x / 32), Math.floor(z / 32)));
    if (l) for (const i of l) if (inPoly(s.polys[i], x, z)) return this.kinds[i];
    return 0;
  }

  private buildDecks() {
    const S = this.shore!;
    this.lines.forEach((l, li) => {
      let over = 0, deep = 0;
      const n = Math.max(1, Math.ceil(l.len / 4));
      for (let i = 0; i <= n; i++) {
        const p = at(l, (l.len * i) / n), d = S.d(p.x, p.z);
        if (d < -0.8) over++;
        deep = Math.min(deep, d);
      }
      if (!over || (l.cls < 1 && over * 4 < 5 && deep > -1.5)) return;
      const hw = l.cls >= 2 ? l.hw + 2.3 : l.cls >= 0 ? l.hw + 1 : 1.7;
      this.bridges.set(li, hw);
      for (let i = 0; i + 3 < l.pts.length; i += 2) {
        const ax = l.pts[i], az = l.pts[i + 1], bx = l.pts[i + 2], bz = l.pts[i + 3];
        const id = this.decks.length;
        this.decks.push(ax, az, bx, bz, hw);
        this.reg(this.deckG, id, ax, az, bx, bz, hw + 8);
      }
    });
  }
  private reg(m: Map<number, number[]>, id: number, ax: number, az: number, bx: number, bz: number, r: number) {
    for (let gx = Math.floor((Math.min(ax, bx) - r) / GC); gx <= Math.floor((Math.max(ax, bx) + r) / GC); gx++) for (let gz = Math.floor((Math.min(az, bz) - r) / GC); gz <= Math.floor((Math.max(az, bz) + r) / GC); gz++) push(m, key(gx, gz), id);
  }
  private buildPaths() {
    const add = (p: number[], hw: number, k: number) => {
      for (let i = 0; i + 3 < p.length; i += 2) {
        if (Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) < 0.05) continue;
        const id = this.paths.length;
        this.paths.push(p[i], p[i + 1], p[i + 2], p[i + 3], hw, k);
        this.reg(this.pathG, id, p[i], p[i + 1], p[i + 2], p[i + 3], hw + 3);
      }
    };
    for (const l of this.lines) if (l.cls < 0) add(l.pts, 1.25, 0);
    for (const l of this.data.c ?? []) add(l, 1.7, 1);
    for (const l of this.data.k ?? []) add(l, 1.2, 2); // 땅 격자(1.5m)보다 좁으면 군데군데 끊겨 보임
  }
  /** 가까운 산책로 [가장자리까지 거리(안쪽 -, 3m까지), 종류] */
  path(x: number, z: number, out: Float64Array) {
    out[0] = 3;
    out[1] = 0;
    const l = this.pathG.get(key(Math.floor(x / GC), Math.floor(z / GC)));
    if (!l) return;
    const P = this.paths;
    for (const i of l) {
      const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1];
      const t = Math.max(0, Math.min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / (dx * dx + dz * dz)));
      const d = Math.hypot(P[i] + dx * t - x, P[i + 1] + dz * t - z) - P[i + 4];
      if (d < out[0]) {
        out[0] = d;
        out[1] = P[i + 5];
      }
    }
  }
  /** 다리 상판 가장자리까지 (상판 위가 음수, 없으면 8). skip: 이 길의 상판은 빼고 */
  deck(x: number, z: number, skip = -1) {
    const l = this.deckG.get(key(Math.floor(x / GC), Math.floor(z / GC)));
    let q = 8;
    const P = this.decks;
    if (l)
      for (const i of l) {
        if (skip >= 0 && this.deckLine(i) === skip) continue;
        const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1];
        const t = Math.max(0, Math.min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
        q = Math.min(q, Math.hypot(P[i] + dx * t - x, P[i + 1] + dz * t - z) - P[i + 4]);
      }
    return q;
  }
  private owner: Map<number, number> | null = null;
  private deckLine(id: number) {
    if (!this.owner) {
      this.owner = new Map();
      let i = 0;
      for (const li of this.bridges.keys()) for (let k = 0; k + 3 < this.lines[li].pts.length; k += 2) this.owner.set(5 * i++, li);
    }
    return this.owner.get(id)!;
  }

  private sands: PolySet | null = null;
  /** 모래사장인가 (나무·차·가로등을 두지 않음) */
  sandy(x: number, z: number) {
    const s = this.sands!, l = s.grid.get(key(Math.floor(x / 32), Math.floor(z / 32)));
    if (l && l.some((i) => inPoly(s.polys[i], x, z))) return true;
    const S = this.shore; // 지도에 적힌 모래보다 물가 쪽으로 조금 더 넓게 그려짐
    return !!S && S.beach.length > 0 && S.d(x, z) < 30 && S.sand(x, z) > 0.12;
  }

  /** 땅이 있는 정도 (양수 = 땅, 0 = 땅이 끊기는 자리). 모래사장은 물속까지 조금 이어짐 */
  land(x: number, z: number, deck = true) {
    let w = 99;
    const S = this.shore;
    if (S) {
      const d = S.d(x, z);
      if (d < 20) {
        w = d + 0.5 + 15 * S.sand(x, z);
        if (deck && w < 6) w = Math.max(w, -this.deck(x, z));
      }
    }
    return w;
  }
  /** 걸어 들어갈 수 있는 곳인가 (물·물길 안이 아닌 곳). pad: 가장자리에서 떨어질 거리 */
  open(x: number, z: number, pad = 0.35, over = true) {
    const S = this.shore;
    if (S) {
      const d = S.d(x, z);
      if (d < pad - 0.5 + 0.0001 && d < pad - 2 * S.sand(x, z) && -this.deck(x, z) < pad) return false;
    }
    return !over || !this.over?.blocks(x, z);
  }
  /** 물 위로 다리가 떠 있는 높이: 물가에서 멀어질수록 솟음 (작은 개울은 거의 평평) */
  private rise(d: number) {
    return 9.5 * sm(2, 150, d);
  }
  /** 거리 바닥 높이 (y0에서 위로, 턱은 빼고): 지도 언덕 + 모래사장 비탈 + 다리 솟음 (청계천 다리·물가는 step에서) */
  level(x: number, z: number) {
    const { heightAt, y0 } = this.opt;
    let h = heightAt(x, z);
    const S = this.shore;
    if (!S) return h;
    const d = S.d(x, z), lv = this.opt.dem && d < 60 ? S.level(x, z) - WATER_Y : 0; // 산 위 못·냇물은 바다보다 높음
    if (d < 0 && this.deck(x, z) < 1.2) {
      // 절벽 아래 모래사장에서 이어지는 물 위 길은 절벽 높이가 아니라 모래 높이에서 시작
      const b = this.rural ? S.sand(x, z) : 0;
      if (b > 0.01) h = h * (1 - b) + b * (-0.95 + 1.25 * sm(0, 9, -d));
      return h + (lv - h) * sm(0, 60, -d) + this.rise(-d);
    }
    if (this.rural && d < 62 && h > 1.2 && h < 16) h -= this.rural.quay(x, z) * (1 - sm(26, 60, d)) * (1 - sm(9, 16, h)) * Math.max(0, h - 1.25 - Math.max(0, d - 10) * 0.05);
    if (d > 30) return h;
    // 못 둘레 땅이 물보다 낮지 않게
    if (lv > 0 && d < 12) h = Math.max(h, h + (lv + WATER_Y - y0 + 0.35 - h) * (1 - sm(3, 12, d)));
    const s = S.sand(x, z);
    if (s > 0.01) {
      // 마른 모래는 완만히, 물가에 다가갈수록 물 높이로
      const t = Math.min(1, Math.max(0, 1 - (d + 0.6) / 28));
      const dn = (y0 - WATER_Y) * Math.pow(t, 1.5) + Math.max(0, -0.6 - d) * 0.075;
      h = h * (1 - s * t) - dn * s;
    }
    return h;
  }
  /** 산자락(숲 바닥)인가 */
  wild(x: number, z: number, hy: number, c: number, wall: number) {
    if (this.opt.built) return false;
    if (this.rural) return c > 2 && wall > 1.5 && this.rural.nature(x, z) === 1;
    if (!this.opt.dem) return hy > 9 && c > 5 && wall > 5;
    if (c < 6 || wall < 3.9) return false;
    const e = 9, H = this.opt.heightAt;
    if (Math.hypot(H(x + e, z) - H(x - e, z), H(x, z + e) - H(x, z - e)) / (2 * e) > 0.2) return true;
    for (const [a, b] of [[14, 0], [-14, 0], [0, 14], [0, -14]]) if (this.building(x + a, z + b) >= 0) return false;
    return c > 14;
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
      this.lines.push({ pts, cum, len: cum[cum.length - 1], w, cls, hw: HALF[w] ?? w * 0.42, dual: 0, free: this.opt.lanes?.free.get(l) });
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
      if (this.cleared((x0 + x1) / 2, (z0 + z1) / 2)) {
        // 명소 모형이 대신 선 건물: 그리지는 않지만 걸을 때 막힘 (ghost)
        if (!this.opt.palace) for (let gx = Math.floor(x0 / GC); gx <= Math.floor(x1 / GC); gx++) for (let gz = Math.floor(z0 / GC); gz <= Math.floor(z1 / GC); gz++) push(this.ghostG, key(gx, gz), i);
        return;
      }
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
      if (this.opt.palace && this.heritage(b)) {
        const l = unitsOf(b, true).map((u) => passOf(u, ways, this.yards));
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
  /** 도려낸 연못 위인가 (행인은 연못으로 들어가지 않음) */
  pond(x: number, z: number, pad = 0.4) {
    return this.ponds.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + pad && inBand(p.band, x, z, pad));
  }
  /** 정전 앞 돌마당 */
  readonly yards: Yard[];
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
  /** 담으로 둘러싸인 전각 마당인가 (맨흙 마당, 나무 없음) */
  court(x: number, z: number) {
    return !!this.opt.palace && this.opt.palace.courts.some((p) => inPoly(p, x, z));
  }
  /** 종묘처럼 단청 없이 붉게만 칠한 건물인가 */
  plainRed(x: number, z: number) {
    const s = this.opt.palace?.shrine;
    return !!s && inPoly(s, x, z);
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

  /** top: 윗선 높이 (낮은 담만 적음 — 점프로 넘을 수 있는지 가림) */
  addWall(ax: number, az: number, bx: number, bz: number, top = Infinity) {
    if (Math.abs(ax - bx) + Math.abs(az - bz) < 0.2) return;
    const id = this.walls.length;
    this.walls.push(ax, az, bx, bz);
    this.tops.push(top);
    for (let gx = Math.floor((Math.min(ax, bx) - 4) / 8); gx <= Math.floor((Math.max(ax, bx) + 4) / 8); gx++)
      for (let gz = Math.floor((Math.min(az, bz) - 4) / 8); gz <= Math.floor((Math.max(az, bz) + 4) / 8); gz++) push(this.wallG, key(gx, gz), id);
  }

  private bases = new Map<number, number>();
  /** 건물 1층 바닥 높이 (y0 위로): 비탈에선 길을 보는 쪽 땅에 맞춤 */
  base(i: number, H: (x: number, z: number) => number) {
    const m = this.bases.get(i);
    if (m !== undefined) return m;
    const b = this.data.b[i], n = (b.length - 2) / 2;
    let cx = 0, cz = 0;
    for (let k = 2; k + 1 < b.length; k += 2) {
      cx += b[k] / n;
      cz += b[k + 1] / n;
    }
    let y = H(cx, cz);
    if (!this.opt.plain) {
      let lo = y, hi = y, best = 0, at_ = y;
      const r = new Float64Array(4);
      for (let k = 0; k < n; k++) {
        const e = (k + 1) % n, ax = b[2 + k * 2], az = b[3 + k * 2], bx = b[2 + e * 2], bz = b[3 + e * 2];
        const L = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2, h = H(ax, az);
        lo = Math.min(lo, h);
        hi = Math.max(hi, h);
        if (L < 2.5) continue;
        const s = Math.hypot(mx - cx, mz - cz) || 1, qx = mx + ((mx - cx) / s) * 1.6, qz = mz + ((mz - cz) / s) * 1.6;
        this.roads(qx, qz, r);
        const d = Math.min(r[0], r[1]), w = L * (d < 5 ? 3 : d < 12 ? 1.5 : 0.4);
        if (w > best && this.building(qx, qz) < 0) {
          best = w;
          at_ = H(qx, qz);
        }
      }
      if (hi - lo > 0.5) y = Math.max(this.rural && this.rural.quay(cx, cz) > 0.3 ? lo + 0.1 : at_, hi - Math.max(2.6, this.rural ? b[0] - 2.6 : b[0] * 0.55));
      // 물 위 건물은 물에서 조금 떠 있는 배다리 높이
      if (this.shore && this.shore.d(cx, cz) < -4) y = Math.max(y, WATER_Y - this.opt.y0 + 0.9);
    }
    this.bases.set(i, y);
    return y;
  }

  /** (x, z) 둘레 r 안에 걸친 낮은 담 가운데 가장 높은 윗선 (땅에서, 없으면 0) */
  lowWall(x: number, z: number, r: number) {
    let h = 0;
    for (const i of this.wallG.get(key(Math.floor(x / 8), Math.floor(z / 8))) ?? []) {
      const t0 = this.tops[i >> 2];
      if (t0 <= h || t0 === Infinity) continue;
      const w = this.walls, ax = w[i], az = w[i + 1], dx = w[i + 2] - ax, dz = w[i + 3] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      if (Math.hypot(ax + dx * t - x, az + dz * t - z) < r) h = t0;
    }
    return h;
  }
  /** 가장 가까운 벽까지 거리 (4m 넘으면 4). over: 이보다 낮은 담은 없는 셈 */
  wall(x: number, z: number, fence = true, over = 0) {
    const l = this.wallG.get(key(Math.floor(x / 8), Math.floor(z / 8)));
    let d = 16;
    if (l)
      for (const i of l) {
        if (!fence && i >= this.fence0) continue; // 길가 담은 빼고 건물 벽만
        if (over && this.tops[i >> 2] < over) continue;
        const w = this.walls, ax = w[i], az = w[i + 1], dx = w[i + 2] - ax, dz = w[i + 3] - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
        const qx = ax + dx * t - x, qz = az + dz * t - z;
        d = Math.min(d, qx * qx + qz * qz);
      }
    return Math.sqrt(d);
  }

  private ghostG = new Map<number, number[]>();
  private ghostP = new Float64Array(2);
  /** 명소 모형이 선 실제 건물 자리인가 (보행로가 지나는 문·필로티는 지나감) */
  ghost(x: number, z: number) {
    const l = this.ghostG.get(key(Math.floor(x / GC), Math.floor(z / GC)));
    if (!l || !l.some((i) => inPoly(this.data.b[i], x, z, 2))) return false;
    this.path(x, z, this.ghostP);
    return this.ghostP[0] > 0.7;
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
    return this.raise(this.tmp[0], this.tmp[1]) * (this.rural ? this.rural.town(x, z) : 1);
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

  private readonly toned = new Map<StreetZone, StreetZone>();
  zone(x: number, z: number): StreetZone {
    const n = zoneAt(x, z, this), t = this.opt.tone;
    if (!t) return n;
    let m = this.toned.get(n);
    if (!m) this.toned.set(n, (m = { ...n, ...t }));
    return m;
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
