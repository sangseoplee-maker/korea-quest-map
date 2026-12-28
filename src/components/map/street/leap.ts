/**
 * 걸어보기 점프: 앞에 낮은 담·장애물이 있으면 넘어갈 길을 먼저 정해 두고 그 길로 뛰고(guided), 없으면 그 자리에서 뜀.
 *
 * 끼지 않게: 내려설 자리를 뛰기 전에 확인함 — 사람이 설 수 있고, 바닥이 판판하고, 걸어 나갈 쪽이 있고, 다시 넘어올 수 있는 곳만.
 * 하나라도 안 되면 넘지 않고 제자리 점프만 하므로, 벽 속·물·막힌 틈으로는 들어가지 않음.
 */
import * as THREE from "three";
import { HIP, type Air, type AirKind } from "./air";
import type { Item } from "./layout";
import type { Lod } from "./assets";

/** 넘을 수 있는 높이(m): 어깨 아래까지. 두께가 있는 것(차 보닛 등)은 허리 높이까지 */
export const LEAP = 1.62;
const THICK = 1.2, THICK_TOP = 1.18, LONG = 5;
const DT = 0.12; // 앞을 살피는 간격 (m)
const G = 11.5, HOP = 0.56; // 제자리 점프: 떨어지는 빠르기, 뜨는 높이

/** 걸어보기 땅에 묻는 것들 (StreetWorld가 답함) */
export interface Terrain {
  /** 설 수 없는 자리인가 (y = 발 높이) */
  blocked(x: number, z: number, y: number): boolean;
  /** y에 있던 사람의 발밑 높이. 디딜 곳이 없으면 -Infinity */
  floor(x: number, z: number, y: number): number;
  /** 그 자리에서 넘어야 할 꼭대기 높이(세계). 아무것도 없으면 바닥, 못 넘는 것이면 Infinity. soft = 화분처럼 손을 짚을 수 없는 것 */
  top(x: number, z: number, y: number): { y: number; soft: boolean };
  /** 걸어서 내려설 수 있는 턱 (m) */
  drop: number;
  /** 걸어서 오를 수 있는 턱 (m) */
  step: number;
  /** 내려설 자리에 사람이 서 있는가 */
  crowd(x: number, z: number, y: number): boolean;
  /** 걸어 나갈 쪽이 넉넉한가 */
  roomy(x: number, y: number, z: number): boolean;
}

export interface Plan {
  kind: AirKind;
  dx: number;
  dz: number;
  /** 넘어갈 거리, 바닥 높이(처음·끝) */
  D: number;
  y0: number;
  y1: number;
  /** 앞길의 꼭대기 [거리, 높이] */
  tops: [number, number][];
  /** 막힌 자리가 시작·끝나는 거리 */
  a: number;
  b: number;
  hand: [number, number, number] | null;
}

const sm = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** 얼마나 앞에 있는 것까지 뛰어넘나: 서 있으면 한 걸음, 달리면 세 걸음 */
const reach = (v: number) => (v < 0.5 ? 0.85 : 0.6 + 0.5 * v);

/** (dx, dz) 쪽으로 빠르기 v로 뛸 때 넘을 것이 있으면 그 길. 넘을 것이 없으면 "open", 있는데 못 넘으면 "shut" */
function ray(t: Terrain, x0: number, y0: number, z0: number, dx: number, dz: number, v: number): Plan | "open" | "shut" {
  const R = reach(v), tops: [number, number][] = [];
  let y = y0, a = -1, soft = false, hi = -Infinity, base = y0;
  for (let s = DT; s < R + LONG; s += DT) {
    const x = x0 + dx * s, z = z0 + dz * s;
    if (a < 0) {
      if (s > R) return "open";
      const f = t.floor(x, z, y);
      if (f !== -Infinity && f - y <= t.step && y - f <= t.drop && !t.blocked(x, z, f)) {
        y = f;
        continue;
      }
      a = s;
      base = y;
    }
    const q = t.top(x, z, base);
    if (q.y === Infinity || q.y - base > LEAP) return "shut";
    if (q.y > hi) {
      hi = q.y;
      soft = q.soft;
    }
    tops.push([s, q.y]);
    if (s - a > THICK && hi - base > THICK_TOP) return "shut";
    if (s > a + LONG - 1.4) return "shut";
    // 내려설 자리: 위에서 내려다본 바닥 (올라설 턱이면 그 위)
    const y1 = t.floor(x, z, base + LEAP - 0.46);
    if (y1 === -Infinity || y1 < base - 1.65 || y1 > base + LEAP - 0.2 || hi - y1 > LEAP) continue;
    if (!stand(t, x, y1, z)) continue;
    if (y1 - base > 0.3 && !ledge(t, x, y1, z, dx, dz)) continue; // 돌기둥 꼭대기·담 위에는 올라서지 않고 넘어감
    // 담에 바짝 붙지 않게 반 발 더
    let e = s;
    for (const m of [0.36, 0.24, 0.12]) {
      const u = x + dx * m, w = z + dz * m, f = t.floor(u, w, y1);
      if (Math.abs(f - y1) < 0.2 && t.top(u, w, base).y - base < LEAP && stand(t, u, f, w)) {
        e = s + m;
        break;
      }
    }
    const X = x0 + dx * e, Z = z0 + dz * e, Y = t.floor(X, Z, y1);
    if (t.crowd(X, Z, Y) || !t.roomy(X, Y, Z)) continue;
    const h = hi - base, up = Y - base;
    if (h < 0.16 && Math.abs(up) < 0.4) return "open"; // 벽 모서리를 스치는 자리 따위: 넘을 것이 없음
    const kind: AirKind = up > 0.62 ? "climb" : h <= 0.55 || (v > 3.2 && h < 0.98) || (soft && h < 1.05) ? (v > 1.2 ? "stride" : "jump") : "vault";
    let hand: Plan["hand"] = null;
    if (kind === "climb") {
      const c = a + 0.26;
      hand = [x0 + dx * c, Y, z0 + dz * c];
    } else if (kind === "vault") {
      // 짚는 자리: 넘는 길 오른쪽·왼쪽 가운데 짚을 것이 있는 곳, 없으면(볼라드처럼 가는 것) 한가운데
      const c = Math.min((a + s) / 2, a + 0.5);
      for (const o of [-0.3, 0.3, 0]) {
        const hx = x0 + dx * c + dz * o, hz = z0 + dz * c - dx * o, hy = t.top(hx, hz, base).y;
        if (hy === Infinity || hy < base + 0.4 || (o && Math.abs(hy - hi) > 0.35)) continue;
        hand = [hx, hy, hz];
        break;
      }
    }
    return { kind, dx, dz, D: e, y0, y1: Y, tops, a, b: s, hand };
  }
  return "shut";
}
/** 둘레까지 판판하고 비어 있는 자리인가 */
function stand(t: Terrain, x: number, y: number, z: number) {
  if (t.blocked(x, z, y)) return false;
  for (let k = 0; k < 4; k++) {
    const f = t.floor(x + Math.cos(k * 1.571) * 0.2, z + Math.sin(k * 1.571) * 0.2, y);
    if (!(Math.abs(f - y) < 0.3)) return false;
  }
  return true;
}
/** 올라설 만큼 넓은 턱인가: 앞과 양옆으로 바닥이 이어짐 */
function ledge(t: Terrain, x: number, y: number, z: number, dx: number, dz: number) {
  for (const [u, w] of [[dx, dz], [-dz, dx], [dz, -dx]]) if (!(Math.abs(t.floor(x + u * 0.62, z + w * 0.62, y) - y) < 0.3)) return false;
  return true;
}
/** 바라보는 쪽(조금 비스듬한 쪽까지)에서 넘을 길 찾기 */
export function planLeap(t: Terrain, p: { x: number; y: number; z: number }, dx: number, dz: number, v: number, wide = true): Plan | null {
  for (const a of wide ? [0, 0.26, -0.26, 0.55, -0.55, 0.9, -0.9] : [0]) {
    const c = Math.cos(a), s = Math.sin(a), q = ray(t, p.x, p.y, p.z, dx * c - dz * s, dx * s + dz * c, v * c);
    if (q === "open") {
      if (!a) return null; // 앞이 트여 있으면 그냥 점프
      continue;
    }
    if (q !== "shut") return q;
  }
  return null;
}

/** 뛰는 동안. step이 자리를 옮기고 몸짓(air)을 정함 */
export class Leap {
  readonly air: Air;
  private t = 0;
  private T = 0;
  private pre: number;
  private A = 0;
  private pow = 2;
  private vy = 0;
  private gy: number;
  private h = 0;
  private from: number;
  private v1 = 0;
  private lane = 0;
  private landed = -1;
  private hit = 0;
  /** 발밑 땅 높이 (카메라·그림자 셈용), 카메라가 따라갈 높이 */
  ground: number;
  cam: number;
  /** 오르내리는 빠르기 */
  rise = 0;
  done = false;

  /** plan이 없으면 그 자리 점프. v = 지금 빠르기, side = 앞에 나갈 다리 */
  constructor(readonly plan: Plan | null, private p0: { x: number; y: number; z: number }, private v0: number, side: 1 | -1, going: boolean, umbrella: boolean) {
    const p = plan;
    this.gy = this.ground = this.cam = this.from = p0.y;
    let kind: AirKind = p?.kind ?? (v0 > 1.2 ? "stride" : "jump");
    this.pre = v0 > 3 ? 0.07 : v0 > 1.2 ? 0.1 : 0.15;
    if (p) {
      this.pre = Math.min(this.pre, v0 > 0.3 ? Math.max(0.02, (p.a - 0.14) / v0) : 1);
      const D = p.D - v0 * this.pre, up = p.y1 - p.y0;
      const h = Math.max(...p.tops.map((q) => q[1])) - p.y0;
      if (p.kind === "vault" && !p.hand) kind = v0 > 1.2 ? "stride" : "jump";
      const least = kind === "vault" ? 0.74 + 0.2 * Math.max(0, h - 0.7) : kind === "climb" ? 0.85 + 0.25 * Math.max(0, up - 0.7) : 0.62 + 0.1 * Math.max(0, h - 0.5);
      this.v1 = going ? Math.max(1.1, Math.min(v0, 4.6)) : Math.min(0.9, v0);
      if (kind === "climb") this.v1 = Math.min(this.v1, 1);
      this.T = Math.max(least, D / Math.max(2.3, Math.min(v0 * 1.02, 5.6)));
      // 꼭대기마다 몸이 지나야 할 높이 → 둥근 길의 높이. 가장자리가 가까우면 더 네모난 길로
      const need = kind === "vault" ? HIP - 0.3 : kind === "climb" ? 0.42 : kind === "jump" ? 0.2 : 0.27;
      let best = Infinity;
      for (const w of [2, 2.6, 3.4, 4.4]) {
        let A = kind === "climb" ? 0.1 : 0.3 + Math.max(0, up) * 0.2;
        for (const [s, y] of p.tops) {
          const u = this.when(s - v0 * this.pre, D), f = 1 - Math.abs(2 * u - 1) ** w;
          A = Math.max(A, (y - need - p.y0 - up * lift(u, kind)) / Math.max(0.12, f));
        }
        if (A < best - 0.12) {
          best = A;
          this.pow = w;
        }
      }
      this.A = Math.min(best, 1.5);
      this.h = this.A;
      if (kind === "vault") {
        const o = (p.hand![0] - p0.x) * p.dz - (p.hand![2] - p0.z) * p.dx; // +면 왼손 쪽
        side = Math.abs(o) < 0.05 ? (umbrella ? -1 : side) : o > 0 ? -1 : 1;
        if (umbrella && side > 0) side = -1;
        if (Math.abs(o) < 0.05) this.lane = 0.24 * side; // 한가운데를 짚으면 몸은 옆으로 비켜 넘음
      }
    } else {
      this.vy = Math.sqrt(2 * G * HOP * (v0 > 3 ? 1.12 : 1));
      this.h = HOP;
    }
    this.air = { kind, s: 0, w: 0, side, hand: p?.hand ?? null, grip: 0, dip: 0 };
  }
  /** 앞뒤 자리 0~D (빠르기가 이어지게) */
  private along(u: number, D: number) {
    const u2 = u * u, u3 = u2 * u, k = this.T, m0 = Math.min(this.v0 * k, 2.6 * D), m1 = Math.min(this.v1 * k, 2.6 * D);
    return D * (3 * u2 - 2 * u3) + m0 * (u3 - 2 * u2 + u) + m1 * (u3 - u2);
  }
  private when(s: number, D: number) {
    let a = 0, b = 1;
    for (let i = 0; i < 18; i++) {
      const m = (a + b) / 2;
      if (this.along(m, D) < s) a = m;
      else b = m;
    }
    return (a + b) / 2;
  }
  /** 길이 정해진 점프인가 (아니면 걸음 셈이 자리를 옮기고, 뜬 높이만 여기서 더함) */
  get guided() {
    return !!this.plan;
  }
  /** 정해진 길 위의 자리. 돌려주는 값 = 빠르기 (바라볼 쪽은 plan.dx·dz) */
  step(dt: number, pos: THREE.Vector3) {
    const p = this.plan!, D = p.D - this.v0 * this.pre;
    this.t += dt;
    const t = this.t - this.pre, s0 = this.v0 * this.pre;
    let s: number, y: number;
    const y0 = pos.y;
    if (t <= 0) {
      s = this.v0 * this.t;
      y = p.y0;
    } else {
      const u = Math.min(1, t / this.T), up = p.y1 - p.y0;
      s = s0 + this.along(u, D);
      const line = p.y0 + up * lift(u, this.air.kind);
      y = line + this.A * (1 - Math.abs(2 * u - 1) ** this.pow);
      this.ground = p.y0 + up * sm(0.3, 0.7, u);
      this.cam = this.ground + (y - this.ground) * 0.34;
      this.air.s = u;
      if (u >= 1 && this.landed < 0) {
        this.landed = 0;
        this.hit = Math.min(1, (this.A + Math.max(0, p.y0 - p.y1)) / 1.5);
        this.ground = this.cam = p.y1;
      }
      const o = this.lane * Math.sin(Math.PI * u) ** 2;
      pos.x = this.p0.x + p.dx * s + p.dz * o;
      pos.z = this.p0.z + p.dz * s - p.dx * o;
    }
    if (t <= 0) {
      pos.x = this.p0.x + p.dx * s;
      pos.z = this.p0.z + p.dz * s;
    }
    pos.y = y;
    this.rise = dt > 0 ? (y - y0) / dt : 0;
    this.pose(t, dt);
    // 짚기: 몸이 짚는 자리 앞에 왔을 때부터 지나친 뒤까지
    if (this.air.hand) {
      const d = (this.air.hand[0] - this.p0.x) * p.dx + (this.air.hand[2] - this.p0.z) * p.dz - s;
      this.air.grip = t <= 0 ? 0 : sm(0.75, 0.5, d) * (1 - sm(-0.18, -0.42, d));
    }
    return this.landed >= 0 ? this.v1 : t <= 0 ? this.v0 : dt > 0 ? D / this.T : 0;
  }
  /** 제자리 점프의 높이: 걸음 셈이 정한 땅 높이 g에 얹음 */
  hop(dt: number, g: number) {
    this.t += dt;
    const t = this.t - this.pre;
    let y = g;
    if (t <= 0) this.from = this.gy = g;
    else if (this.landed < 0) {
      const v0 = Math.sqrt(2 * G * this.h * (this.v0 > 3 ? 1.12 : 1)), k = Math.min(t, dt);
      const off = this.from + this.vy * k - (G / 2) * k * k;
      this.vy -= G * k;
      this.from = off;
      if (this.vy < 0 && off <= g) {
        this.landed = 0;
        this.hit = Math.min(1, -this.vy / 6);
      } else y = Math.max(off, g);
      this.air.s = this.landed < 0 ? Math.min(1, (v0 - this.vy) / (2 * v0)) : 1;
      this.rise = this.landed < 0 ? this.vy : 0;
    }
    this.gy += (g - this.gy) * Math.min(1, dt * 10);
    this.ground = g;
    this.cam = this.gy + (y - this.gy) * 0.34;
    this.pose(t, dt);
    return y;
  }
  /** 뛰기 전 웅크림 → 공중 자세 → 내려서며 무릎으로 받음 */
  private pose(t: number, dt: number) {
    const a = this.air, up = this.guided ? this.T : Infinity;
    const left = this.guided ? up - t : this.vy < 0 && this.landed < 0 ? Math.max(0, (Math.sqrt(this.vy * this.vy + 2 * G * Math.max(0, this.from - this.ground)) + this.vy) / G) : 1;
    if (this.landed >= 0) {
      this.landed += dt;
      a.w = Math.max(0, 1 - sm(-0.05, 0.1, this.landed));
      a.dip = this.hit * (this.v1 > 2.6 || this.v0 > 3 ? 0.11 : 0.2) * sm(0, 0.09, this.landed) * (1 - sm(0.12, 0.42, this.landed));
      this.rise = 0;
      if (this.landed > 0.42) this.done = true;
      return;
    }
    a.w = t <= 0 ? 0 : sm(0, 0.12, t) * (1 - 0.33 * (1 - sm(0, 0.07, left)));
    a.dip = t <= 0 ? 0.17 * sm(0, this.pre, this.t) * Math.min(1, this.pre / 0.13) : 0.17 * Math.min(1, this.pre / 0.13) * (1 - sm(0, 0.09, t));
  }
  /** 내려선 뒤 마무리 몸짓 (자리는 걸음 셈이 정함) */
  settle(dt: number, g: number) {
    this.ground = this.cam = g;
    this.pose(0, dt);
  }
  /** 발이 땅에 닿아 다시 걸을 수 있는가 (마무리 몸짓은 걸으면서) */
  get down() {
    return this.landed >= 0;
  }
  /** 공중에 떠 있는가 */
  get flying() {
    return this.t > this.pre && this.landed < 0;
  }
  /** 내려선 뒤 이어 갈 빠르기 */
  get out() {
    return this.v1;
  }
}
/** 바닥 높이가 처음에서 끝으로 옮겨 가는 정도: 올라설 땐 먼저 오르고 앞으로 감 */
const lift = (u: number, k: AirKind) => (k === "climb" ? sm(0, 0.72, u) : u);

// ───────── 물건의 겉 높이
interface Shape {
  x0: number;
  z0: number;
  nx: number;
  nz: number;
  h: Float32Array;
}
const Q = 0.1, TALL = 2.4;
const shapes = new Map<string, Shape | null>();
/** 물건 모형을 위에서 본 높이 칸 (키보다 높은 데 달린 것은 뺌) */
function shapeOf(k: string, l: Lod[] | undefined): Shape | null {
  let s = shapes.get(k);
  if (s !== undefined) return s;
  s = null;
  const g = l?.[l.length - 1].geo;
  if (g) {
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox!, x0 = b.min.x - 0.2, z0 = b.min.z - 0.2, nx = Math.ceil((b.max.x + 0.2 - x0) / Q) + 1, nz = Math.ceil((b.max.z + 0.2 - z0) / Q) + 1;
    if (nx * nz < 40000) {
      const h = new Float32Array(nx * nz), p = g.getAttribute("position"), ix = g.index!, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
      for (let t = 0; t < ix.count; t += 3) {
        A.fromBufferAttribute(p, ix.getX(t));
        B.fromBufferAttribute(p, ix.getX(t + 1)).sub(A);
        C.fromBufferAttribute(p, ix.getX(t + 2)).sub(A);
        const n = Math.min(400, Math.ceil(Math.max(B.length(), C.length()) / (Q * 0.7)));
        for (let i = 0; i <= n; i++)
          for (let j = 0; i + j <= n; j++) {
            const u = i / (n || 1), v = j / (n || 1), y = A.y + B.y * u + C.y * v;
            if (y > TALL) continue;
            const c = Math.round((A.z + B.z * u + C.z * v - z0) / Q) * nx + Math.round((A.x + B.x * u + C.x * v - x0) / Q);
            if (y > h[c]) h[c] = y;
          }
      }
      s = { x0, z0, nx, nz, h };
    }
  }
  shapes.set(k, s);
  return s;
}
/** 물건 i의 (x, z) 둘레 r 안 가장 높은 곳 (바닥에서, 모르면 Infinity) */
export function itemTop(i: Item, l: Lod[] | undefined, x: number, z: number, r = 0.16) {
  const s = shapeOf(i.k, l);
  if (!s) return Infinity;
  const c = Math.cos(i.ry), n = Math.sin(i.ry), dx = (x - i.x) / i.s, dz = (z - i.z) / i.s, u = (dx * c - dz * n - s.x0) / Q, v = (dx * n + dz * c - s.z0) / Q, R = Math.ceil(r / Q);
  let m = 0;
  for (let a = Math.round(u) - R; a <= Math.round(u) + R; a++) for (let b = Math.round(v) - R; b <= Math.round(v) + R; b++) if (a >= 0 && b >= 0 && a < s.nx && b < s.nz && Math.hypot(a - u, b - v) <= R) m = Math.max(m, s.h[b * s.nx + a]);
  return m * i.s;
}
/** 손을 짚기 어려운 것 (화분의 풀, 넘어지는 입간판, 자전거) */
export const SOFT = new Set(["s_planter", "s_aframe", "s_bike"]);
