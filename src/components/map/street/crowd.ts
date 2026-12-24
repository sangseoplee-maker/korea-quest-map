/**
 * 길 가는 사람들과 차. 걷는 사람 둘레(거품)에만 있고, 멀어지면 다시 다른 자리에 나타남.
 * 사람: 보도·골목의 걸을 수 있는 폭(띠)을 따라 걷고 서로·주인공을 비켜 감. 차: 차로를 따라가며 앞차·신호·사람 앞에 섬.
 */
import * as THREE from "three";
import type { Assets } from "./assets";
import { at, hash, type Line, type StreetField } from "./field";
import { CAR, paint } from "./layout";
import { Pool } from "./kitmat";
import type { Stop } from "./marks";
import { handAt, holdsPhone, IDLE, KINDS, stepOn, type Step, styleOf, WALK } from "./walkers";

type C3 = [number, number, number];
const lin = (h: string): C3 => {
  const c = new THREE.Color(h);
  return [c.r, c.g, c.b];
};
const WINTER_TOP = ["#17181b", "#1f2226", "#2c2f36", "#3a3632", "#4b4438", "#5a5146", "#6d6354", "#8a7a63", "#b3a68e", "#d8d2c4", "#2a3348", "#37453b", "#5b2d2c", "#73402f", "#a7a9ab"].map(lin);
const WARM_TOP = ["#f1efe9", "#e6e1d6", "#cfd6dc", "#9db3c4", "#5f7fa0", "#2f3f57", "#26282c", "#d9c7a2", "#c99b7a", "#a9bfa1", "#e7c9c4", "#b04a42", "#f0e6c0"].map(lin);
const BOTTOM = ["#15161a", "#1d2026", "#2a3142", "#35425a", "#4a5b75", "#3c3a37", "#5a5348", "#8b8067", "#c2b9a5"].map(lin);
const SUIT = ["#14171d", "#1b2029", "#23262b", "#2b313c", "#33302e", "#1a1c20"].map(lin);
const HAIR = ["#0d0b0a", "#100d0b", "#15100d", "#1c1410", "#2a1c14", "#3a261a", "#0b0a0a"].map(lin);
const HANBOK_T = ["#e9c9d0", "#f0ead8", "#a9c4d8", "#e8d49a", "#c7dcc0", "#8f3044"].map(lin);
const HANBOK_B = ["#b33a55", "#27477a", "#8a6bb0", "#d8849a", "#2e6b5a", "#c9a24a", "#34406e"].map(lin);
/** 우산 모형에서 손으로 쥐는 높이 */
export const GRIP = 1.13;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const pick = <T,>(a: T[], h: number) => a[Math.min(a.length - 1, Math.floor(h * a.length))];

interface Ped extends Step {
  kind: number;
  line: number;
  s: number;
  dir: number;
  side: number;
  k: number; // 띠 안에서 자리 0~1
  x: number;
  z: number;
  vx: number;
  vz: number;
  v: number;
  ry: number;
  tall: number;
  seed: number;
  t: C3;
  b: C3;
  h: C3;
  still: number; // 서 있는 시간
  mate: number; // 따라 걷는 사람 번호
  pal: number; // 나란히 걷는 둘의 상대 번호
  y: number;
  sty: [number, number]; // 걸음 유형, 서 있는 유형 (walkers.ts)
  look: number; // 고개 돌림
  lookTo: number;
  lookAt: number; // 다음에 고개를 돌릴 때
  to: number; // 서서 바라볼 쪽
}
interface Car {
  kind: string;
  line: number;
  s: number;
  dir: number;
  lane: number;
  x: number;
  z: number;
  ry: number;
  v: number;
  vmax: number;
  roll: number;
  brake: number;
  col: C3;
  taxi: boolean;
  seed: number;
  on: boolean;
  y: number;
}
/** 신호: 남북·동서가 번갈아 (44초) */
export function phase(t: number) {
  const p = t % 44;
  return { ns: p < 19, ew: p > 22 && p < 41 };
}

export class Life {
  private peds: Ped[] = [];
  private cars: Car[] = [];
  /** 세워 둔 차 (행인이 비켜 감) */
  solid: { x: number; z: number; r: number }[] = [];
  private pools = new Map<string, Pool[]>();
  readonly group = new THREE.Group();
  private bands = new Map<string, Float32Array>();
  private node = new Map<string, { l: number; s: number }[]>();
  private near: number[] = [];
  private nearCars: { l: number; dir: number; lane: number }[] = [];
  private listAt = new THREE.Vector2(1e9, 0);
  private stopsOf = new Map<number, Stop[]>();
  private n = 0;
  /** 비 오면 우산 */
  umbrella = false;
  /** 내 아바타(human.ts)가 든 우산 자리: x, y(발 높이 기준), z, 방향 */
  held: [number, number, number, number] | null = null;
  maxPeds = 110;
  private cast = true;
  /** 시장 지붕 밑에서는 그림자를 안 그림 */
  shadow(on: boolean) {
    if (on === this.cast) return;
    this.cast = on;
    for (const o of this.group.children) {
      if (!on && o.castShadow) o.userData.cast = true;
      if (o.userData.cast) o.castShadow = on;
    }
  }
  /** 사람이 나타나는 둘레 (시장 안에서는 좁혀서 북적이게) */
  reach = 88;
  maxCars = 34;
  private seed = 1;
  private rnd = () => hash(this.seed++ * 7919 + 13);

  constructor(
    private f: StreetField,
    private a: Assets,
    stops: Stop[],
    private heightAt: (x: number, z: number) => number,
    private y0: number,
    private winter: boolean,
    mats: { crowd: THREE.Material; crowdD: THREE.Material; obj: THREE.Material },
  ) {
    KINDS.forEach((k) => {
      const l = a.kit.get(k)!;
      this.pools.set(k, l.map((lod, i) => this.pool(lod.geo, mats.crowd, [14, 40, 90][i], { iA: 4, iG: 4, iT: 3, iB: 3, iH: 3 }, i < 2, mats.crowdD)));
    });
    Object.keys(CAR).forEach((k) => {
      const l = a.kit.get(k)!;
      this.pools.set(k, l.map((lod, i) => this.pool(lod.geo, mats.obj, i ? 40 : 14, { iA: 4, iT: 3, iW: 3 }, true)));
    });
    this.pools.set("s_taxisign", [this.pool(a.kit.get("s_taxisign")![0].geo, mats.obj, 20, { iA: 4, iT: 3, iW: 3 }, false)]);
    this.pools.set("umbrella", [this.pool(umbrellaGeo(), mats.obj, 100, { iA: 4, iT: 3, iW: 3 }, true)]);
    this.pools.set("phone", [this.pool(phoneGeo(), mats.obj, 40, { iA: 4, iT: 3, iW: 3 }, false)]);
    const add = (l: number, s: number, x: number, z: number) => {
      const k = Math.round(x) + "," + Math.round(z);
      const e = this.node.get(k);
      if (e) e.push({ l, s });
      else this.node.set(k, [{ l, s }]);
    };
    f.lines.forEach((l, i) => {
      for (let k = 0; k * 2 + 1 < l.pts.length; k++) add(i, l.cum[k], l.pts[k * 2], l.pts[k * 2 + 1]);
    });
    for (const s of stops) {
      const e = this.stopsOf.get(s.line);
      if (e) e.push(s);
      else this.stopsOf.set(s.line, [s]);
    }
  }
  private pool(g: THREE.BufferGeometry, m: THREE.Material, cap: number, at_: Record<string, number>, shadow: boolean, d?: THREE.Material) {
    const p = new Pool(g, m, cap, at_, shadow, d);
    this.group.add(p.mesh);
    return p;
  }

  /** 길 옆 걸을 수 있는 띠: 4m마다 [안쪽, 바깥쪽] 거리 (없으면 -1) */
  private band(li: number, side: number) {
    const key = li + "," + side;
    let b = this.bands.get(key);
    if (b) return b;
    const l = this.f.lines[li], f = this.f;
    const n = Math.floor(l.len / 4) + 2;
    b = new Float32Array(n * 2).fill(-1);
    for (let i = 0; i < n; i++) {
      const p = at(l, Math.min(l.len, i * 4));
      const nx = p.dz * side, nz = -p.dx * side;
      if (l.free) {
        // 시장 통로: 좌판과 가게 사이
        let a = -1, z = -1;
        for (let o = l.free[0]; o <= l.free[1] + 0.01; o += 0.3) {
          if (f.wall(p.x + nx * o, p.z + nz * o) > 0.42) {
            if (a < 0) a = o;
            z = o;
          } else if (a >= 0) break;
        }
        b[i * 2] = a;
        b[i * 2 + 1] = z;
        continue;
      }
      let lo = -1, hi = -1;
      if ((f.over?.step(p.x, p.z) ?? 0) < -0.5) {
        b[i * 2] = b[i * 2 + 1] = 0; // 청계천 물가 산책로: 길 가운데로 (옆은 물이나 풀밭)
        continue;
      }
      const o0 = l.cls >= 2 ? l.hw - 1 : 0.35, o1 = l.cls >= 2 ? l.hw + 9 : l.cls < 0 ? 1.6 : l.hw + 0.8;
      for (let o = o0; o <= o1; o += 0.35) {
        const x = p.x + nx * o, z = p.z + nz * o;
        const ok = f.carriage(x, z) > (l.cls >= 2 ? 1.25 : 0.4) && f.wall(x, z) > 0.55 && f.building(x, z) < 0 && f.open(x, z, 0.6) && !f.pond(x, z);
        if (ok) {
          if (lo < 0) lo = o;
          hi = o;
          if (hi - lo > 4.6) break;
        } else if (lo >= 0) break;
      }
      b[i * 2] = lo;
      b[i * 2 + 1] = hi;
    }
    this.bands.set(key, b);
    return b;
  }
  private spot(p: Ped, s: number, out: { x: number; z: number }) {
    const l = this.f.lines[p.line];
    const c = Math.max(0, Math.min(l.len, s));
    const b = this.band(p.line, p.side);
    const i = Math.min(b.length / 2 - 2, Math.floor(c / 4)), t = Math.min(1, c / 4 - i);
    const g = (j: number) => (b[j * 2] < 0 ? -1 : b[j * 2] + (b[j * 2 + 1] - b[j * 2]) * p.k);
    const g0 = g(i), g1 = g(i + 1);
    const o = g0 < 0 ? g1 : g1 < 0 ? g0 : g0 + (g1 - g0) * t;
    const q = at(l, c);
    if (o < 0) return false;
    out.x = q.x + q.dz * p.side * o;
    out.z = q.z - q.dx * p.side * o;
    return true;
  }

  private relist(x: number, z: number) {
    if (Math.hypot(this.listAt.x - x, this.listAt.y - z) < 25) return;
    this.listAt.set(x, z);
    this.near = [];
    this.nearCars = [];
    this.f.lines.forEach((l, i) => {
      let d = 1e9;
      for (let k = 0; k < l.pts.length; k += 2) d = Math.min(d, Math.hypot(l.pts[k] - x, l.pts[k + 1] - z));
      const m = at(l, l.len / 2);
      d = Math.min(d, Math.hypot(m.x - x, m.z - z));
      if (d < (this.reach < 88 ? 60 : 130) && l.len > 8) {
        const w = Math.max(1, Math.round((Math.min(l.len, 160) / 22) * this.f.zone(m.x, m.z).busy * (l.free ? 4 : l.cls >= 2 ? 1.6 : l.cls < 0 ? 0.7 : 1)));
        for (let q = 0; q < w; q++) this.near.push(i);
      }
      if (d < 240 && l.cls >= 1 && l.len > 24) {
        // 인사동길·익선동·북촌 골목엔 차를 다니게 하지 않음
        if ([0.05, 0.3, 0.5, 0.7, 0.95].some((k) => {
          const p = at(l, l.len * k), zn = this.f.zone(p.x, p.z);
          return zn.craft || (l.cls === 1 && zn.hanok > 0.3) || (l.cls < 2 && zn.nocar);
        })) return;
        const dirs = l.dual ? [l.dual > 0 ? 1 : -1] : [1, -1];
        const w = l.cls === 3 ? 3 : l.cls === 2 ? 2 : 1;
        const lanes = l.cls === 3 ? 4 : 1;
        for (const dir of dirs) for (let k = 0; k < lanes; k++) if (this.laneOff(l, dir, k, l.len / 2) !== null) for (let q = 0; q < w * Math.ceil(l.len / 90); q++) this.nearCars.push({ l: i, dir, lane: k });
      }
    });
  }

  private dress(p: Ped, kind: number) {
    const r = this.rnd;
    p.kind = kind;
    p.seed = r();
    p.tall = [1.0, 0.94, 1.0, 0.93, 1.0, 0.94, 1.0, 0.94, 1.0][kind] * (0.95 + r() * 0.09);
    p.h = pick(HAIR, r());
    p.sty = styleOf(kind, p.seed);
    p.look = p.lookTo = p.lean = 0;
    p.lookAt = r() * 4;
    if (kind === 5) {
      p.t = pick(HANBOK_T, r());
      p.b = pick(HANBOK_B, r());
    } else if (kind === 6) {
      p.t = pick([...HANBOK_B, lin("#2b3a55"), lin("#e8e4da")], r());
      p.b = lin("#d9d4c8");
    } else if (kind === 2) {
      p.t = p.b = pick(SUIT, r());
    } else {
      p.t = pick(this.winter ? WINTER_TOP : WARM_TOP, r());
      p.b = pick(BOTTOM, r());
    }
  }

  private spawnPed(p: Ped, x: number, z: number, first: boolean, fx: number, fz: number): boolean {
    const o = { x: 0, z: 0 };
    for (let k = 0; k < 14; k++) {
      p.line = this.near[Math.floor(this.rnd() * this.near.length)];
      if (p.line === undefined) return false;
      const l = this.f.lines[p.line];
      p.s = this.rnd() * l.len;
      p.side = l.dual ? (l.dual > 0 ? -1 : 1) : this.rnd() < 0.5 ? 1 : -1;
      p.k = this.rnd();
      if (!this.spot(p, p.s, o)) continue;
      if (this.solid.some((c) => Math.hypot(c.x - o.x, c.z - o.z) < c.r + 0.3)) continue;
      const d = Math.hypot(o.x - x, o.z - z);
      if (d > this.reach || d < (first ? 3.5 : Math.min(40, this.reach * 0.55))) continue;
      // 눈앞에서 갑자기 생기지 않게: 가까우면 등 뒤에서만
      if (!first && d < this.reach * 0.75 && ((o.x - x) * fx + (o.z - z) * fz) / d > 0.2) continue;
      p.dir = this.rnd() < 0.5 ? 1 : -1;
      p.x = o.x;
      p.z = o.z;
      p.y = this.under(p.x, p.z);
      const q = at(l, p.s);
      p.ry = Math.atan2(q.dx * p.dir, q.dz * p.dir);
      const zn = this.f.zone(o.x, o.z);
      const h = this.rnd();
      const palace = zn.id === "hyoja" || zn.id === "samcheong" || zn.id === "sejong" || zn.id === "bukchon";
      const hb = palace ? 0.2 : zn.craft ? 0.1 : this.f.opt.plain ? 0.02 : zn.hanok > 0.3 ? 0.06 : 0.002; // 한복은 궁궐·한옥 동네에서만
      const kind = h < hb * 0.7 ? 5 : h < hb ? 6 : pick(this.winter ? [0, 0, 1, 1, 2, 3, 3, 4, 8] : [2, 4, 4, 7, 7, 8, 8, 2], this.rnd());
      this.dress(p, kind);
      p.v = (kind === 8 || zn.craft || kind === 5 ? 0.85 : 1.15) + this.rnd() * 0.4;
      p.vx = Math.sin(p.ry) * p.v;
      p.vz = Math.cos(p.ry) * p.v;
      p.ph = this.rnd() * 6.28;
      p.pal = -1;
      p.still = this.rnd() < (zn.craft || palace ? 0.16 : 0.07) ? 20 + this.rnd() * 60 : 0;
      if (p.still) p.ry += (this.rnd() - 0.5) * 5;
      else if (l.stroll && (kind === 4 || kind === 8 || kind === 0) && this.rnd() < 0.4) {
        // 강변·바닷가 길에서 뛰는 사람
        this.dress(p, 4);
        p.sty = [WALK.jog, IDLE.m];
        p.v = 2.5 + this.rnd() * 0.7;
      }
      p.id = p.still ? 1 : 0;
      p.am = p.still ? 0 : p.v / 1.25;
      if (p.still) p.vx = p.vz = 0;
      p.to = p.ry;
      return true;
    }
    return false;
  }

  private stepPeds(t: number, dt: number, x: number, z: number, fx: number, fz: number, pr: number) {
    const f = this.f, P = this.peds;
    const want = this.reach < 88 ? this.maxPeds : Math.min(this.maxPeds, Math.round(this.maxPeds * Math.min(1, 0.42 * f.zone(x, z).busy + 0.18) * (f.rural ? 0.2 + 0.8 * f.rural.town(x, z) : 1))); // 들길은 한산하게
    const first = this.n === 0;
    let add = first ? want : 2;
    while (P.length < want && add-- > 0) {
      const p = {} as Ped;
      p.mate = -1;
      if (!this.spawnPed(p, x, z, first, fx, fz)) break;
      const i = P.push(p) - 1;
      // 셋 중 하나는 둘이 나란히
      if (p.sty[0] !== WALK.jog && this.rnd() < 0.36 && P.length < want) {
        const q = { ...p, mate: i, ph: p.ph + 0.4, still: p.still };
        this.dress(q, p.kind === 5 ? 6 : p.kind === 6 ? 5 : pick(this.winter ? [0, 1, 3, 4] : [2, 4, 7, 8], this.rnd()));
        q.mate = i;
        q.pal = i;
        p.pal = P.push(q) - 1;
        // 나란히 걸으며 이야기: 휴대폰은 넣어 두고, 서면 한 사람은 손짓하고 한 사람은 듣고
        for (const e of [p, q]) {
          if (holdsPhone(e.sty[0], 0, 0)) e.sty[0] = e.kind === 1 || e.kind === 3 || e.kind === 5 || e.kind === 7 ? WALK.f : WALK.m;
          e.sty[1] = e === p ? IDLE.talk : e.kind === 0 || e.kind === 2 ? IDLE.pocket : IDLE.front;
        }
      }
    }
    if (P.length > want + 6) P.length = want;
    const o = { x: 0, z: 0 };
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
      const m = p.mate >= 0 ? P[p.mate] : undefined;
      if (m && m !== p) {
        // 짝: 옆 0.62m 자리를 따라감 (서 있으면 마주 봄)
        const rx = Math.cos(m.ry), rz = -Math.sin(m.ry);
        const tx = m.still > 0 ? m.x + Math.sin(m.ry) * 0.95 : m.x + rx * 0.62, tz = m.still > 0 ? m.z + Math.cos(m.ry) * 0.95 : m.z + rz * 0.62;
        const j = d > this.reach + 7 ? 1 : Math.min(1, dt * 4);
        if (Math.hypot(tx - p.x, tz - p.z) > 9) {
          // 짝이 멀리 옮겨 갔으면 바로 그 옆으로 (예전 높이로 공중에 떠 있지 않게)
          p.x = tx;
          p.z = tz;
          p.y = this.under(tx, tz);
        }
        const ox = p.x, oz = p.z, far = Math.hypot(tx - ox, tz - oz), go = d > this.reach + 7 ? 1 : Math.min(j, (2 * dt) / Math.max(far, 1e-3));
        p.x += (tx - p.x) * go;
        p.z += (tz - p.z) * go;
        if (f.wall(p.x, p.z) < 0.35) {
          p.x += (m.x - p.x) * 0.3;
          p.z += (m.z - p.z) * 0.3;
        }
        const dist = Math.hypot(p.x - ox, p.z - oz), sp = dist / Math.max(dt, 0.001);
        stepOn(this.a.walk, p, this.sty(p)[0], dist, dt, p.tall);
        const face = m.still > 0 && far < 0.35 ? m.ry + Math.PI : sp > 0.2 && far > 0.9 ? Math.atan2(p.x - ox, p.z - oz) : m.ry;
        p.ry += wrap(face - p.ry) * Math.min(1, dt * 5);
        this.gazes(p, t, dt, d, x, z);
        this.foot(p, dt);
        continue;
      }
      if (d > this.reach + 7 || p.line === undefined) {
        this.spawnPed(p, x, z, false, fx, fz);
        continue;
      }
      if (p.still > 0) {
        // 몇 걸음에 걸쳐 멈춰 서서, 볼 쪽으로 몸을 돌림
        p.still -= dt;
        const e = Math.exp(-dt * 4), v = Math.hypot(p.vx, p.vz) * e;
        p.vx *= v < 0.1 ? 0 : e;
        p.vz *= v < 0.1 ? 0 : e;
        const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt, ok = v >= 0.1 && f.building(nx, nz) < 0 && f.wall(nx, nz) > 0.4;
        if (ok) {
          p.x = nx;
          p.z = nz;
        }
        stepOn(this.a.walk, p, this.sty(p)[0], ok ? v * dt : 0, dt, p.tall);
        p.ry += wrap(p.to - p.ry) * Math.min(1, dt * 2.6);
        this.gazes(p, t, dt, d, x, z);
        this.foot(p, dt);
        continue;
      }
      const l = f.lines[p.line];
      if (d < 60 && p.pal < 0 && p.sty[0] !== WALK.jog && this.rnd() < dt * (l.free ? 0.03 : 0.008)) {
        // 가끔 멈춰 가게를 들여다보거나 휴대폰을 봄 (시장에서는 좌판 앞에)
        const q = at(l, Math.max(0, Math.min(l.len, p.s))), shop = this.rnd() < (l.free ? 0.9 : 0.6);
        p.still = 4 + this.rnd() * 11;
        p.to = shop ? Math.atan2(q.dz * p.side, -q.dx * p.side) + (this.rnd() - 0.5) * 0.7 : p.ry + (this.rnd() - 0.5) * 0.8;
        continue;
      }
      p.s += p.dir * p.v * dt;
      if (p.s < 0 || p.s > l.len) this.turn(p);
      const l2 = f.lines[p.line];
      const ok = this.spot(p, p.s + p.dir * 1.6, o);
      let tx = ok ? o.x - p.x : p.vx, tz = ok ? o.z - p.z : p.vz;
      const tl = Math.hypot(tx, tz) || 1;
      if (tl > 14 || !ok) {
        // 이어지는 띠가 없으면 돌아섬
        if (!ok) {
          p.dir = -p.dir;
          p.s += p.dir * 1.5;
        }
        if (tl > 14) p.s = Math.max(0, Math.min(l2.len, p.s - p.dir * p.v * dt));
      }
      tx /= tl;
      tz /= tl;
      // 비켜 가기: 앞의 사람은 오른쪽으로
      let ax = 0, az = 0;
      const push = (qx: number, qz: number, R: number, w: number) => {
        const ex = p.x - qx, ez = p.z - qz, e = Math.hypot(ex, ez);
        if (e > R || e < 0.001) return;
        const k = (1 - e / R) * w;
        ax += (ex / e) * k - tz * k * 0.7 * (ex * tx + ez * tz < 0 ? 1 : 0);
        az += (ez / e) * k + tx * k * 0.7 * (ex * tx + ez * tz < 0 ? 1 : 0);
      };
      if (d < 3) push(x, z, 1.5 + pr, 1.8);
      if (d < 45) for (let j = (i + (this.n & 1)) % 2; j < P.length; j += 2) if (j !== i && Math.abs(P[j].x - p.x) < 1.3 && Math.abs(P[j].z - p.z) < 1.3 && P[j].mate !== i) push(P[j].x, P[j].z, 1.3, 1.1);
      const sp = p.v * Math.min(1.25, 0.6 + tl / 3);
      const wx = tx * sp + ax * 1.4, wz = tz * sp + az * 1.4;
      const j = Math.min(1, dt * 3.5);
      p.vx += (wx - p.vx) * j;
      p.vz += (wz - p.vz) * j;
      const ox = p.x, oz = p.z;
      let nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
      if (d < 50)
        for (const c of this.solid) {
          const ex = nx - c.x, ez = nz - c.z, e = Math.hypot(ex, ez), R = c.r + 0.28;
          if (e >= R || e < 0.001) continue;
          nx = c.x + (ex / e) * R;
          nz = c.z + (ez / e) * R;
        }
      if (d > 60 || (f.building(nx, nz) < 0 && f.open(nx, nz, 0.4) && !f.pond(nx, nz))) {
        p.x = nx;
        p.z = nz;
      } else {
        p.vx *= 0.4;
        p.vz *= 0.4;
      }
      const v = Math.hypot(p.vx, p.vz);
      if (v > 0.15) p.ry += wrap(Math.atan2(p.vx, p.vz) - p.ry) * Math.min(1, dt * (p.id > 0.3 ? 3 : 6));
      stepOn(this.a.walk, p, this.sty(p)[0], Math.hypot(p.x - ox, p.z - oz), dt, p.tall);
      this.gazes(p, t, dt, d, x, z);
      this.foot(p, dt);
    }
  }
  /** 지금 걸음 유형 (비 오면 다섯에 넷은 우산) */
  private sty(p: Ped, all = false) {
    return this.umbrella && p.sty[0] !== WALK.jog && (all || p.seed < 0.82) ? styleOf(p.kind, p.seed, true) : p.sty;
  }
  /** 고개: 짝을 보며 이야기하고, 가까이 오는 나를 힐끗 보고, 이따금 둘러봄 */
  private gazes(p: Ped, t: number, dt: number, d: number, x: number, z: number) {
    if (d > 45) return;
    if (t > p.lookAt || p.lookAt > t + 9) {
      const r = this.rnd(), pal = p.pal >= 0 ? this.peds[p.pal] : undefined, idle = p.id > 0.5;
      p.lookAt = t + 1.2 + this.rnd() * (idle ? 3 : 4.5);
      let to = 0;
      if (pal && r < 0.6) to = wrap(Math.atan2(pal.x - p.x, pal.z - p.z) - p.ry);
      else if (d < 5 && r > 0.72) to = wrap(Math.atan2(x - p.x, z - p.z) - p.ry);
      else if (!holdsPhone(p.sty[0], p.sty[1], p.id)) to = (this.rnd() - 0.5) * (idle ? 1.5 : r < 0.5 ? 0.2 : 0.9);
      p.lookTo = Math.abs(to) > 1.9 ? 0 : Math.max(-0.95, Math.min(0.95, to));
    }
    p.look += (p.lookTo - p.look) * Math.min(1, dt * 3.6);
  }
  /** 빌려 온 모형의 바닥 높이 (땅 높이 y를 주면 그 위에 놓인 월대·돌바닥까지) */
  floorOn: ((x: number, z: number, y: number) => number) | null = null;
  private under(x: number, z: number) {
    const y = this.y0 + this.heightAt(x, z) + this.f.step(x, z);
    return this.floorOn ? this.floorOn(x, z, y) : y;
  }
  /** 발밑 높이. 계단을 오르내리는 자리(물가 산책로)는 차츰 */
  private foot(p: Ped, dt: number) {
    const y = this.under(p.x, p.z), d = y - p.y;
    p.y = Math.abs(d) < 0.5 ? y : p.y + Math.sign(d) * Math.min(Math.abs(d), dt * 1.4);
  }
  /** 길 끝: 이어진 다른 길로 */
  private turn(p: Ped) {
    const l = this.f.lines[p.line];
    const e = p.s < 0 ? 0 : l.pts.length - 2;
    const c = (this.node.get(Math.round(l.pts[e]) + "," + Math.round(l.pts[e + 1])) ?? []).filter((q) => q.l !== p.line && this.f.lines[q.l].len > 8);
    if (!c.length) {
      p.dir = -p.dir;
      p.s = Math.max(0, Math.min(l.len, p.s));
      return;
    }
    const q = c[Math.floor(this.rnd() * c.length)], n = this.f.lines[q.l];
    p.line = q.l;
    p.s = q.s;
    p.dir = q.s < 1 ? 1 : q.s > n.len - 1 ? -1 : this.rnd() < 0.5 ? 1 : -1;
    // 지금 서 있는 쪽에 가까운 보도
    let best = 1e9;
    const o = { x: 0, z: 0 };
    let side = p.side;
    for (const sd of n.dual ? [n.dual > 0 ? -1 : 1] : [1, -1]) {
      p.side = sd;
      if (!this.spot(p, p.s + p.dir * 3, o)) continue;
      const d = Math.hypot(o.x - p.x, o.z - p.z);
      if (d < best) {
        best = d;
        side = sd;
      }
    }
    p.side = side;
  }

  // ───────── 차
  /** 차로 가운데의 옆 거리 (왼쪽 +). 없으면 null */
  private laneOff(l: Line, dir: number, lane: number, s: number): number | null {
    const sd = -dir; // 진행 방향의 오른쪽
    const W = l.cls === 3 ? 3.2 : 3.4;
    const left = l.dual ? Math.min(Math.abs(l.dual) / 2, l.hw) : 0;
    const o = -sd * (l.dual ? left : 0) + sd * (l.cls === 1 ? 1.1 : (lane + 0.5) * W);
    if (l.cls >= 2) {
      const p = at(l, s);
      if (this.f.carriage(p.x + p.dz * o, p.z - p.dx * o) > -1.25) return null;
    }
    return o;
  }
  private spawnCar(c: Car, x: number, z: number, first: boolean, fx: number, fz: number) {
    for (let k = 0; k < 8; k++) {
      const n = this.nearCars[Math.floor(this.rnd() * this.nearCars.length)];
      if (!n) return false;
      const l = this.f.lines[n.l];
      const s = this.rnd() * l.len;
      const o = this.laneOff(l, n.dir, n.lane, s);
      if (o === null) continue;
      const p = at(l, s);
      const cx = p.x + p.dz * o, cz = p.z - p.dx * o;
      const d = Math.hypot(cx - x, cz - z);
      if (d > 210 || d < (first ? 14 : 70)) continue;
      if (!first && d < 130 && ((cx - x) * fx + (cz - z) * fz) / d > 0.2) continue;
      if (this.cars.some((q) => q !== c && q.on && Math.hypot(q.x - cx, q.z - cz) < 9)) continue;
      const h = this.rnd();
      c.kind = l.cls === 3 && n.lane >= 2 && h < 0.16 ? "c_bus" : h < 0.52 ? "c_sedan" : h < 0.8 ? "c_suv" : h < 0.91 ? "c_kei" : "c_truck";
      c.taxi = c.kind === "c_sedan" && this.rnd() < 0.4;
      c.col = c.kind === "c_bus" ? pick([[0.03, 0.13, 0.42], [0.08, 0.3, 0.1], [0.03, 0.13, 0.42]] as C3[], this.rnd()) : c.taxi ? pick([[0.74, 0.25, 0.03], [0.62, 0.62, 0.6], [0.42, 0.44, 0.46]] as C3[], this.rnd()) : c.kind === "c_truck" ? [0.72, 0.74, 0.76] : paint(this.rnd());
      c.line = n.l;
      c.lane = n.lane;
      c.dir = n.dir;
      c.s = s;
      c.x = cx;
      c.z = cz;
      c.ry = Math.atan2(p.dx * n.dir, p.dz * n.dir);
      c.vmax = l.cls === 3 ? 11 + this.rnd() * 3 : l.cls === 2 ? 8 + this.rnd() * 2 : 4.5;
      c.v = c.vmax * 0.7;
      c.seed = this.rnd();
      c.on = true;
      return true;
    }
    c.on = false;
    return false;
  }
  private stepCars(t: number, dt: number, x: number, z: number, fx: number, fz: number) {
    const f = this.f, ph = phase(t);
    const want = Math.min(this.maxCars, Math.round(this.nearCars.length * 0.8));
    const first = this.n === 0;
    let add = first ? want : 1;
    while (this.cars.length < want && add-- > 0) {
      const c = { roll: 0, brake: 0, on: false } as Car;
      this.spawnCar(c, x, z, first, fx, fz);
      this.cars.push(c);
    }
    if (this.cars.length > want + 5) this.cars.length = want;
    for (const c of this.cars) {
      if (!c.on || Math.hypot(c.x - x, c.z - z) > 235) {
        if (this.rnd() < 0.05 || first) this.spawnCar(c, x, z, false, fx, fz);
        continue;
      }
      let l = f.lines[c.line];
      const hx = Math.sin(c.ry), hz = Math.cos(c.ry), L = CAR[c.kind].L;
      // 멈출 거리
      let gap = 1e9;
      for (const q of this.cars) {
        if (q === c || !q.on) continue;
        const ex = q.x - c.x, ez = q.z - c.z, a = ex * hx + ez * hz;
        if (a <= 0 || a > 45) continue;
        const lat = Math.abs(ex * hz - ez * hx);
        if (lat < 1.7 + a * 0.02) gap = Math.min(gap, a - L - CAR[q.kind].L - 1.8);
      }
      const seeP = (qx: number, qz: number) => {
        const ex = qx - c.x, ez = qz - c.z, a = ex * hx + ez * hz;
        if (a > 0 && a < 22 && Math.abs(ex * hz - ez * hx) < 1.5) gap = Math.min(gap, a - L - 1.6);
      };
      seeP(x, z);
      if (l.cls === 1) for (const p of this.peds) seeP(p.x, p.z);
      for (const s of this.stopsOf.get(c.line) ?? []) {
        const d = (s.s - c.s) * c.dir;
        if (d < -1 || d > 60) continue;
        const p = at(l, s.s);
        if ((p.dx * s.dx + p.dz * s.dz) * c.dir < 0) continue; // 맞은편 정지선
        if (!(s.ns ? ph.ns : ph.ew) && d - L > -1.5) gap = Math.min(gap, d - L - 0.6);
      }
      const go = Math.min(c.vmax, Math.sqrt(Math.max(0, 2 * 2.6 * Math.max(0, gap))));
      const dv = go - c.v;
      c.v += Math.max(-7 * dt, Math.min(2.2 * dt, dv));
      if (gap < 0.05) c.v = Math.max(0, c.v - 9 * dt);
      c.v = Math.max(0, c.v);
      c.brake += ((dv < -0.4 || c.v < 0.3 ? 1 : 0) - c.brake) * Math.min(1, dt * 10);
      c.s += c.dir * c.v * dt;
      if (c.s < 0 || c.s > l.len) {
        const e = c.s < 0 ? 0 : l.pts.length - 2;
        const cs = (this.node.get(Math.round(l.pts[e]) + "," + Math.round(l.pts[e + 1])) ?? [])
          .flatMap((q) => {
            const n = f.lines[q.l];
            if (q.l === c.line || n.cls < 1 || n.len < 10) return [];
            return (n.dual ? [n.dual > 0 ? 1 : -1] : [1, -1]).flatMap((dir) => {
              const s = q.s + dir * 6;
              if (s < 0 || s > n.len) return [];
              const p = at(n, s);
              const cs_ = p.dx * dir * hx + p.dz * dir * hz;
              return cs_ > -0.2 ? [{ l: q.l, s: q.s, dir, w: cs_ > 0.8 ? 4 : 1 }] : [];
            });
          });
        const tot = cs.reduce((a, q) => a + q.w, 0);
        if (!tot) {
          // 이어진 길이 없으면(지도 끝) 다른 곳에 새로
          if (!this.spawnCar(c, x, z, false, fx, fz)) c.on = false;
          continue;
        }
        let u = this.rnd() * tot, q = cs[0];
        for (const v of cs) if ((u -= v.w) <= 0) {
          q = v;
          break;
        }
        c.line = q.l;
        c.s = q.s;
        c.dir = q.dir;
        l = f.lines[c.line];
        while (c.lane > 0 && this.laneOff(l, c.dir, c.lane, Math.max(0, Math.min(l.len, c.s + c.dir * 12))) === null) c.lane--;
        c.vmax = l.cls === 3 ? 11.5 : l.cls === 2 ? 8.5 : 4.5;
      }
      // 앞 5~9m 지점을 보고 핸들
      const look = 4.5 + c.v * 0.5 + (c.kind === "c_bus" ? 3 : 0);
      const ss = c.s + c.dir * look;
      const p = at(l, Math.max(0, Math.min(l.len, ss)));
      const over = ss > l.len ? ss - l.len : ss < 0 ? -ss : 0;
      const o = this.laneOff(l, c.dir, c.lane, l.cls === 3 ? -1 : c.s) ?? -c.dir * (c.lane + 0.5) * 3.2;
      const tx = p.x + p.dz * o + p.dx * c.dir * over - c.x, tz = p.z - p.dx * o + p.dz * c.dir * over - c.z;
      let e = Math.atan2(tx, tz) - c.ry;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      const WB = CAR[c.kind].f - CAR[c.kind].r;
      const steer = Math.max(-0.62, Math.min(0.62, Math.atan2(2 * WB * Math.sin(e), Math.hypot(tx, tz))));
      c.ry += (c.v / WB) * Math.tan(steer) * dt;
      c.x += Math.sin(c.ry) * c.v * dt;
      c.z += Math.cos(c.ry) * c.v * dt;
      c.roll += (c.v * dt) / CAR[c.kind].R;
      c.y = this.y0 + this.heightAt(c.x, c.z);
      if (Math.hypot(tx, tz) > 40) c.on = false;
    }
  }

  /** 주인공이 부딪히는가 */
  hit(x: number, z: number) {
    for (const c of this.cars) {
      if (!c.on || Math.abs(c.x - x) > 7 || Math.abs(c.z - z) > 7) continue;
      const hx = Math.sin(c.ry), hz = Math.cos(c.ry), ex = x - c.x, ez = z - c.z;
      if (Math.abs(ex * hx + ez * hz) < CAR[c.kind].L + 0.2 && Math.abs(ex * hz - ez * hx) < 1.15) return true;
    }
    return false;
  }

  update(t: number, dt: number, x: number, z: number, yaw: number, me: Ped | null, eye: THREE.Vector3, more?: () => void) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    this.relist(x, z);
    if (this.near.length) this.stepPeds(t, dt, x, z, fx, fz, 0.2);
    if (this.nearCars.length || this.cars.length) this.stepCars(t, dt, x, z, fx, fz);
    this.n++;
    for (const l of this.pools.values()) for (const p of l) p.reset();
    const drawPed = (p: Ped, lod0: boolean) => {
      const d = Math.hypot(p.x - eye.x, p.z - eye.z);
      // 카메라 뒤 멀리 있는 사람은 그리지 않음 (그림자는 가까운 사람만)
      if (!lod0 && d > 14 && (p.x - eye.x) * fx + (p.z - eye.z) * fz < 0) return;
      const L = this.pools.get(KINDS[p.kind])!;
      const i = lod0 || d < 9 ? 0 : d < 30 ? 1 : 2;
      const sty = this.sty(p, lod0), [w, i0] = sty, um = sty !== p.sty;
      const at_ = { iA: [p.ph, p.am, p.seed, p.id], iG: [w, i0, p.look, p.lean], iT: p.t, iB: p.b, iH: p.h };
      if (L[i].add(p.x, p.y, p.z, p.ry, p.tall, at_) < 0 && i < 2) L[i + 1].add(p.x, p.y, p.z, p.ry, p.tall, at_);
      const phone = d < 26 && holdsPhone(w, i0, p.id);
      if ((!um || d > 75) && !phone) return;
      // 손에 쥔 우산·휴대폰 (걸음 표의 손 자리)
      const c = Math.cos(p.ry), s = Math.sin(p.ry), h = handAt(this.a.walk, w, i0, p, p.seed, t), hx = h[0] * p.tall, hz = h[2] * p.tall;
      const X = p.x + c * hx + s * hz, Z = p.z - s * hx + c * hz;
      if (phone) this.pools.get("phone")![0].add(X, p.y + h[1] * p.tall, Z, p.ry, 1, { iA: [0, 0, p.seed, 0], iT: UMB[Math.floor(p.seed * 97) % 8], iW: [0, 0.3, 0] });
      else this.pools.get("umbrella")![0].add(X, p.y + (h[1] - GRIP) * p.tall, Z, p.ry, p.tall, { iA: [0, 0, p.seed, 0], iT: pick(UMB, (p.seed * 13.7) % 1), iW: [0, 0.3, 0] });
    };
    for (const p of this.peds) if (p.kind !== undefined) drawPed(p, false);
    if (me) drawPed(me, true);
    if (this.held) this.pools.get("umbrella")![0].add(this.held[0], this.held[1], this.held[2], this.held[3], 1, { iA: [0, 0, 0.02, 0], iT: UMB[2], iW: [0, 0.3, 0] });
    const ts = this.pools.get("s_taxisign")![0];
    for (const c of this.cars) {
      if (!c.on) continue;
      const d = Math.hypot(c.x - eye.x, c.z - eye.z);
      if (d > 26 && (c.x - eye.x) * fx + (c.z - eye.z) * fz < 0) continue;
      const K = CAR[c.kind], L = this.pools.get(c.kind)!;
      const at_ = { iA: [c.roll % 6.2832, c.brake, c.seed, K.f], iT: c.col, iW: [K.r, K.R, 0] };
      if (L[d < 24 ? 0 : 1].add(c.x, c.y, c.z, c.ry, 1, at_) >= 0 && c.taxi) ts.add(c.x, c.y + 1.43, c.z, c.ry, 1, { iA: [0, 0, 0, 0], iT: [1, 1, 1], iW: [0, 0.3, 0] });
    }
    more?.();
    for (const l of this.pools.values()) for (const p of l) p.flush();
  }

  /** 세워 둔 차도 같은 통으로 그리기 위한 덤 */
  parked(k: string, x: number, y: number, z: number, ry: number, a: ArrayLike<number>, t: ArrayLike<number>, d: number) {
    const L = this.pools.get(k);
    if (L) L[d < 20 ? 0 : 1].add(x, y, z, ry, 1, { iA: a, iT: t, iW: [CAR[k].r, CAR[k].R, 0] });
  }

  /** 주인공: 꾸미기에서 고른 색을 입힌 어른 */
  me(kind: number, top: string, hair: string, bottom?: string): Ped {
    const p = { kind, line: 0, s: 0, dir: 1, side: 1, k: 0, x: 0, z: 0, vx: 0, vz: 0, v: 0, ry: 0, ph: 0, am: 0, id: 1, lean: 0, look: 0, lookTo: 0, lookAt: 0, to: 0, pal: -1, sty: [WALK.m, IDLE.m], tall: 1, seed: 0.02, t: lin(top), b: lin(bottom ?? "#1d2026"), h: lin(hair), still: 0, mate: -1, y: 0 } as Ped;
    return p;
  }
  get stats() {
    return { peds: this.peds.length, cars: this.cars.filter((c) => c.on).length };
  }
  dispose() {
    for (const l of this.pools.values()) for (const p of l) p.dispose();
  }
}
const UMB: C3[] = ["#101113", "#15171c", "#1b2740", "#101113", "#5a1a1e", "#2c4a3c", "#c9c4b8", "#6d7d8c", "#c8a23a"].map(lin);
/** 휴대폰: 오른손 위로 비스듬히 (화면은 얼굴 쪽) */
function phoneGeo() {
  const g = new THREE.BoxGeometry(0.074, 0.009, 0.152), n = g.getAttribute("position").count, col = new Uint8Array(n * 4), lim = new Uint8Array(n * 4);
  const N = g.getAttribute("normal");
  for (let i = 0; i < n; i++) {
    const lit = N.getY(i) > 0.5;
    col.set(lit ? [118, 128, 142, 0] : [255, 255, 255, 1], i * 4);
    lim.set([0, lit ? 8 : 0, 255, 0], i * 4);
  }
  g.setAttribute("aCol", new THREE.BufferAttribute(col, 4, false));
  g.setAttribute("aLimb", new THREE.BufferAttribute(lim, 4, false));
  g.deleteAttribute("uv");
  return g.translate(0.005, 0.02, 0.045).rotateX(-0.44).translate(0.01, 0.03, 0.0);
}
/** 우산: 여덟 살 천 + 대 */
function umbrellaGeo() {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], lim: number[] = [], idx: number[] = [];
  const v = (x: number, y: number, z: number, n: number[], c: number[], ao: number) => {
    pos.push(x, y, z);
    nor.push(n[0], n[1], n[2]);
    col.push(...c);
    lim.push(0, 0, ao, 0);
    return pos.length / 3 - 1;
  };
  const N = 8, top = 2.13;
  const cloth = [255, 255, 255, 1], dark = [150, 150, 150, 1], steel = [60, 60, 62, 0];
  for (const side of [1, -1])
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * 6.2832, a1 = ((i + 1) / N) * 6.2832, am = (a0 + a1) / 2;
      const P = (a: number, r: number, y: number) => [Math.cos(a) * r, y, Math.sin(a) * r];
      const n = [Math.cos(am) * 0.45 * side, 0.9 * side, Math.sin(am) * 0.45 * side];
      const c = side > 0 ? cloth : dark;
      const q = [P(a0, 0.02, top), P(a0, 0.34, top - 0.07), P(a1, 0.34, top - 0.07), P(a0, 0.56, top - 0.24), P(a1, 0.56, top - 0.24)].map((p) => v(p[0], p[1] - (side < 0 ? 0.004 : 0), p[2], n, c, side > 0 ? 255 : 150));
      const t = [[q[0], q[2], q[1]], [q[1], q[2], q[4]], [q[1], q[4], q[3]]];
      for (const [A, B, C] of t) idx.push(...(side > 0 ? [A, B, C] : [A, C, B]));
    }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * 6.2832 + 0.785, b = a + 1.5708, r = 0.008;
    const n = [Math.cos(a + 0.785), 0, Math.sin(a + 0.785)];
    const q = [v(Math.cos(a) * r, 1.02, Math.sin(a) * r, n, steel, 200), v(Math.cos(b) * r, 1.02, Math.sin(b) * r, n, steel, 200), v(Math.cos(b) * r, top + 0.05, Math.sin(b) * r, n, steel, 200), v(Math.cos(a) * r, top + 0.05, Math.sin(a) * r, n, steel, 200)];
    idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("aCol", new THREE.BufferAttribute(new Uint8Array(col), 4, false));
  g.setAttribute("aLimb", new THREE.BufferAttribute(new Uint8Array(lim), 4, false));
  g.setIndex(idx);
  return g;
}
export type { Ped };
