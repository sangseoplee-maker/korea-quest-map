/**
 * 길 가는 사람들과 차. 걷는 사람 둘레(거품)에만 있고, 멀어지면 다시 다른 자리에 나타남.
 * 사람: 보도·골목의 걸을 수 있는 폭(띠)을 따라 걸으며 서로·주인공을 미리 비켜 가고(avoid.ts), 닿으면 막히고 어깨를 틀어 지나감. 차: 차로를 따라가며 앞차·신호·사람 앞에 섬.
 */
import * as THREE from "three";
import type { Assets } from "./assets";
import { BODY, brush, choose, type Mover } from "./avoid";
import { at, hash, type Line, type StreetField } from "./field";
import { CAR, type Item, paint } from "./layout";
import { apart, type Seen, sexOf, twins } from "./folks";
import { HOSTS } from "./giver";
import { Pool } from "./kitmat";
import type { Stop, Zebra } from "./marks";
import { giveAt, handAt, holdsPhone, IDLE, KINDS, stepOn, type Step, styleOf, TAU, WALK } from "./walkers";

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

export interface Ped extends Step {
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
  // 비켜 가기
  gx: number; // 고른 빠르기
  gz: number;
  think: number; // 다음에 고를 때까지
  nb: number[]; // 가까운 사람들 (-1 = 나)
  risk: number; // 곧장 갈 때의 위험
  stall: number; // 벽·건물에 걸려 못 나아간 시간
  jam: number; // 막혀 있던 시간 → 몸을 좁혀 지나감
  tw: number; // 어깨 틀기
  tuck: number; // 짝: 0 나란히 ~ 1 뒤로 한 줄
  bow: number; // 부딪힌 뒤 고개 숙여 미안해하는 시간
  cool: number; // 다시 놀라기까지
  /** 횡단보도를 건너거나 모퉁이를 도는 중: 지날 점들, 지금 향하는 점, 신호를 기다리는지, 빠르기, 그 뒤 걸을 자리 (len 0 = 모퉁이) */
  via?: { pts: number[]; i: number; hold: boolean; v: number; len: number; ns: boolean; to: { line: number; side: number; s: number; dir: number } };
  /** 쿠폰 나눠 주는 사람(giver.ts): 선 자리와 보는 쪽 */
  job?: { on: boolean; x: number; z: number; ry: number; done: boolean; busy: boolean; id: number; n: number; miss: number; /** 쿠폰을 건네는 중 */ give: boolean };
}
const fresh = () => ({ gx: 0, gz: 0, think: 0, nb: [] as number[], risk: 0, stall: 0, jam: 0, tw: 0, tuck: 0, bow: 0, cool: 0 });
/** 보도 한쪽에서 횡단보도로 건너가는 길 */
interface Cross {
  s: number;
  side: number;
  /** 연석 앞 ~ 맞은편 연석 */
  pts: number[];
  len: number;
  ns: boolean;
  /** 횡단보도에서 옆으로 벌릴 방향 (길 방향) */
  dx: number;
  dz: number;
  to: { line: number; side: number; s: number };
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
  /** 사람과 닿아 서 있을 남은 시간(초) */
  hold: number;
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
  solid: { x: number; z: number; r: number; it?: Item }[] = [];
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
    zebras: Zebra[],
    private heightAt: (x: number, z: number) => number,
    private y0: number,
    private winter: boolean,
    mats: { crowd: THREE.Material; crowdD: THREE.Material; obj: THREE.Material },
  ) {
    // 같은 모형(남·여)을 쓰는 종류는 한 묶음으로 그림
    const made = new Map<THREE.BufferGeometry, Pool>();
    KINDS.forEach((k) => {
      const l = a.kit.get(k)!, cap = sexOf(k)?.[0] === "h" ? [10, 30, 80] : [32, 90, 240];
      this.pools.set(k, l.map((lod, i) => {
        let p = made.get(lod.geo);
        if (!p) made.set(lod.geo, (p = this.pool(lod.geo, mats.crowd, cap[i], { iA: 4, iG: 4, iT: 3, iB: 3, iH: 3 }, i < 2, mats.crowdD)));
        return p;
      }));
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
    // 쿠폰 나눠 주는 사람은 늘 맨 앞 번호 (자리를 찾기 전엔 아주 먼 곳에)
    for (let i = 0; i < HOSTS; i++) {
      const p = { ...fresh(), line: 0, s: 0, dir: 1, side: 1, k: 0, x: 1e7, y: 0, z: 1e7 + i * 99, vx: 0, vz: 0, v: 0, ry: 0, ph: 0, am: 0, id: 1, still: 9, mate: -1, pal: -1, to: 0, job: { on: false, x: 1e7, z: 1e7, ry: 0, done: false, busy: false, id: 0, n: 0, miss: 0, give: false } } as unknown as Ped;
      this.dress(p, i ? 4 : 3);
      this.peds.push(p);
    }
    f.lines.forEach((l, i) => {
      for (let k = 0; k * 2 + 1 < l.pts.length; k++) add(i, l.cum[k], l.pts[k * 2], l.pts[k * 2 + 1]);
    });
    for (const s of stops) {
      const e = this.stopsOf.get(s.line);
      if (e) e.push(s);
      else this.stopsOf.set(s.line, [s]);
    }
    this.pave(zebras);
  }
  // ───────── 찻길은 횡단보도로만
  private crossOf = new Map<number, Cross[]>();
  /** 큰길 횡단보도를 보도끼리 이음 (방향마다 선이 따로인 길은 맞은편 선의 횡단보도까지 한 번에) */
  private pave(Z: Zebra[]) {
    const L = this.f.lines, EDGE = 1.35;
    const add = (z: Zebra, side: number, w: Zebra, wside: number) => {
      const p = (q: Zebra, sd: number) => [q.x + q.dz * sd * (L[q.line].hw + EDGE), q.z - q.dx * sd * (L[q.line].hw + EDGE)];
      const pts = [...p(z, side), ...(w === z ? [] : [z.x, z.z, w.x, w.z]), ...p(w, wside)];
      let len = 0;
      for (let i = 2; i < pts.length; i += 2) len += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
      const c: Cross = { s: z.s, side, pts, len, ns: z.ns, dx: z.dx, dz: z.dz, to: { line: w.line, side: wside, s: w.s } };
      const e = this.crossOf.get(z.line);
      if (e) e.push(c);
      else this.crossOf.set(z.line, [c]);
    };
    for (const z of Z) {
      const l = L[z.line];
      if (!l.dual) {
        add(z, 1, z, -1);
        add(z, -1, z, 1);
        continue;
      }
      let best: Zebra | null = null, bd = 32;
      for (const w of Z) {
        if (w.line === z.line || !L[w.line].dual || w.ns !== z.ns) continue;
        const ex = w.x - z.x, ez = w.z - z.z, d = Math.hypot(ex, ez);
        if (d < bd && d > 3 && Math.abs((ex * z.dx + ez * z.dz) / d) < 0.4 && Math.abs(w.dx * z.dx + w.dz * z.dz) > 0.85) [best, bd] = [w, d];
      }
      if (best) add(z, l.dual > 0 ? -1 : 1, best, L[best.line].dual > 0 ? -1 : 1);
    }
  }
  /** 건너는 찻길이 빨간불인 동안: [남은 기다림, 그때부터 건널 수 있는 시간] (초) — phase와 짝 */
  private red(ns: boolean, t: number, need: number): [number, number] {
    const u = (((t - (ns ? 20.5 : 42.5)) % 44) + 44) % 44, len = 22.5;
    return u < len - need ? [0, len - u] : [44 - u, len];
  }
  private driven = new Map<number, boolean>();
  /** 차가 다니는 길인지 (사람은 길 밖 가장자리로만). 옆에 걸을 자리가 없는 좁은 골목엔 차를 두지 않음 */
  drives(li: number): boolean {
    let v = this.driven.get(li);
    if (v !== undefined) return v;
    const l = this.f.lines[li];
    v = l.cls >= 1 && !l.free && ![0.05, 0.3, 0.5, 0.7, 0.95].some((k) => {
      // 인사동길·익선동·북촌 골목엔 차를 다니게 하지 않음
      const p = at(l, l.len * k), zn = this.f.zone(p.x, p.z);
      return zn.craft || (l.cls === 1 && zn.hanok > 0.3) || (l.cls < 2 && zn.nocar);
    });
    if (v && l.cls === 1) {
      let n = 0, ok = 0;
      for (let s = Math.min(3, l.len / 2); s <= l.len; s += 5) {
        n++;
        const p = at(l, s);
        if ([1, -1].some((d) => [0.4, 0.9].every((o) => this.verge(p.x + p.dz * d * (l.hw + o), p.z - p.dx * d * (l.hw + o))))) ok++;
      }
      v = ok >= n * 0.55;
    }
    this.driven.set(li, v);
    return v;
  }
  /** 길가에 설 수 있는 자리 */
  private verge(x: number, z: number) {
    const f = this.f;
    return f.carriage(x, z) > 0.4 && f.wall(x, z) > 0.5 && f.building(x, z) < 0 && f.open(x, z, 0.5) && !f.pond(x, z);
  }
  /** 여기서 거기까지 큰길 차도를 밟지 않고 곧장 갈 수 있는지 */
  private reach1(x0: number, z0: number, x1: number, z1: number) {
    const f = this.f, D = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(D / 0.7);
    for (let i = 1; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n;
      if (f.carriage(x, z) < 0.05 || f.building(x, z) >= 0 || f.pond(x, z)) return false;
    }
    return true;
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
      const car = l.cls === 1 && this.drives(li); // 차 다니는 이면도로: 길 밖 가장자리로만
      const o0 = l.cls >= 2 ? l.hw - 1 : car ? l.hw + 0.25 : 0.35, o1 = l.cls >= 2 ? l.hw + 9 : car ? l.hw + 1.9 : l.cls < 0 ? 1.6 : l.hw + 0.8;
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
    return !!l.free || l.cls === 0 || (g0 >= 0 && g1 >= 0) || this.f.carriage(out.x, out.z) > 0.1; // 끊긴 띠 끝에서 차도로 나가지 않게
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
        if (!this.drives(i)) return;
        const dirs = l.dual ? [l.dual > 0 ? 1 : -1] : [1, -1];
        const w = l.cls === 3 ? 3 : l.cls === 2 ? 2 : 1;
        const lanes = l.cls === 3 ? 4 : 1;
        for (const dir of dirs) for (let k = 0; k < lanes; k++) if (this.laneOff(l, dir, k, l.len / 2) !== null) for (let q = 0; q < w * Math.ceil(l.len / 90); q++) this.nearCars.push({ l: i, dir, lane: k });
      }
    });
  }

  /** 둘레의 다른 사람들(시장 상인 등) — index.ts가 이음 */
  others?: (x: number, z: number, R: number) => Seen[];
  /** 40m 안 사람들과 얼굴·차림이 겹치지 않는 씨앗 */
  private unlike(p: Ped, seed: number) {
    const near: Seen[] = this.others?.(p.x, p.z, 18) ?? [];
    for (const q of this.peds) {
      const d = q === p || q.kind === undefined ? 99 : Math.hypot(q.x - p.x, q.z - p.z);
      if (d < 40) near.push({ sex: sexOf(KINDS[q.kind]), seed: q.seed, d });
    }
    return apart(sexOf(KINDS[p.kind]), seed, near);
  }
  private swapAt = 0;
  /** 걷다 보면 닮은 두 사람이 가까워질 수 있음 → 화면 밖(등 뒤)에 있는 쪽의 모습을 바꿈 */
  private vary(t: number, x: number, z: number, fx: number, fz: number) {
    if (t < this.swapAt) return;
    this.swapAt = t + 0.5;
    const N = this.peds.filter((p) => p.kind !== undefined && Math.hypot(p.x - x, p.z - z) < 26);
    for (let i = 0; i < N.length; i++)
      for (let j = i + 1; j < N.length; j++) {
        const a = N[i], b = N[j], s = sexOf(KINDS[a.kind]);
        if (s !== sexOf(KINDS[b.kind]) || Math.hypot(a.x - b.x, a.z - b.z) > 18 || !twins(s, a.seed, b.seed)) continue;
        const p = [a, b].find((q) => !q.job && this.chat?.p !== q && this.chat?.lead !== q && Math.hypot(q.x - x, q.z - z) > 5 && (q.x - x) * fx + (q.z - z) * fz < -2);
        if (p) p.seed = this.unlike(p, this.rnd());
      }
  }

  private dress(p: Ped, kind: number) {
    const r = this.rnd;
    p.kind = kind;
    p.seed = this.unlike(p, r());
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
      if (this.peds.some((q) => q !== p && Math.abs(q.x - o.x) < 0.9 && Math.abs(q.z - o.z) < 0.9)) continue; // 남이 선 자리에 나타나지 않게
      if (this.f.building(o.x, o.z) >= 0) continue;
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
      Object.assign(p, fresh());
      p.via = undefined;
      p.think = this.rnd() * 0.12;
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

  /** 나(주인공): 행인이 보고 비켜 감 */
  private hero: Mover & { y: number; r: number } = { x: 1e9, z: 0, vx: 0, vz: 0, y: 0, r: 0 };
  private M: Mover[] = [];
  private soft: number[] = [];
  private out = { x: 0, z: 0 };
  /** 발 디딜 만한 곳인가 (비켜 갈 쪽 고르기) */
  private free = (x: number, z: number) => this.kept(x, z) && this.f.wall(x, z) > 0.36 && this.f.building(x, z) < 0 && this.f.open(x, z, 0.4) && !this.f.pond(x, z) && !this.solid.some((c) => Math.abs(c.x - x) < c.r + 0.2 && Math.abs(c.z - z) < c.r + 0.2);
  /** 지금 비켜 갈 쪽을 고르는 사람 (찻길로 내려서지 않게) */
  private who: Ped | null = null;
  private kept(x: number, z: number) {
    const p = this.who;
    if (!p || p.via?.len || p.line === undefined) return true;
    const l = this.f.lines[p.line];
    if (!l || l.free) return true;
    if (l.cls !== 1 || p.via) return this.f.carriage(x, z) > 0.25;
    if (!this.drives(p.line)) return true;
    const q = at(l, Math.max(0, Math.min(l.len, p.s)));
    return Math.abs((x - q.x) * q.dz - (z - q.z) * q.dx) > l.hw + 0.05;
  }
  /** 가까운 사람 여덟 (앞쪽은 6m, 뒤쪽은 1.6m) */
  private around(p: Ped, i: number) {
    const P = this.peds, L: [number, number][] = [], v = Math.hypot(p.vx, p.vz) || 1, ux = p.vx / v, uz = p.vz / v;
    for (let j = 0; j < P.length; j++) {
      const q = P[j], ex = q.x - p.x, ez = q.z - p.z;
      if (j === i || ex > 6 || ex < -6 || ez > 6 || ez < -6 || q.kind === undefined || Math.abs(q.y - p.y) > 1.5) continue;
      const e = Math.hypot(ex, ez), a = ex * ux + ez * uz;
      if (e < 6 && (a > 0 || e < 1.6)) L.push([e - a * 0.3, j]);
    }
    const h = this.hero, e = Math.hypot(h.x - p.x, h.z - p.z);
    if (e < 6 + 1.6 * Math.hypot(h.vx, h.vz) && Math.abs(h.y - p.y) < 1.5) L.push([e * 0.5, -1]);
    L.sort((a, b) => a[0] - b[0]);
    p.nb.length = 0;
    for (let k = 0; k < L.length && k < 8; k++) p.nb.push(L[k][1]);
  }
  /** 가고 싶은 빠르기 (wx, wz)를 사람들 사이로 갈 수 있는 걸음으로 (0.12초마다 새로 고름) */
  private weave(p: Ped, i: number, wx: number, wz: number, dt: number) {
    this.who = p.mate >= 0 ? this.peds[p.mate] : p;
    p.think -= dt;
    if (p.think <= 0) {
      p.think = 0.1 + this.rnd() * 0.05;
      this.around(p, i);
      const M = this.M, S = this.soft, P = this.peds;
      M.length = S.length = 0;
      for (const j of p.nb) {
        if (j >= 0 && (j === p.pal || j === p.mate)) continue;
        const q = j < 0 ? this.hero : P[j];
        M.push(q);
        S.push(j < 0 || P[j].still > 0 ? 0 : 1);
      }
      p.risk = choose(p, wx, wz, M, S, 0.64 - 0.25 * Math.min(1, p.jam / 1.4), this.free, this.out);
      p.gx = this.out.x - wx;
      p.gz = this.out.z - wz;
      const g = Math.hypot(this.out.x, this.out.z), w = Math.hypot(wx, wz);
      p.jam = p.risk > 0.3 && g < w * 0.5 ? p.jam + 0.12 : Math.max(0, p.jam - 0.05);
    }
    return this.out2(wx + p.gx, wz + p.gz);
  }
  private o2 = { x: 0, z: 0 };
  private out2(x: number, z: number) {
    this.o2.x = x;
    this.o2.z = z;
    return this.o2;
  }
  /** 몸이 겹치지 않게 밀어내고, 스칠 땐 어깨를 틂 */
  private bodies(p: Ped, i: number, dt: number) {
    const P = this.peds;
    let tw = 0, mx = 0, mz = 0;
    for (const j of p.nb) {
      const q = j < 0 ? this.hero : P[j];
      if (!q || j === i) continue;
      const mate = j >= 0 && (j === p.pal || j === p.mate);
      if (!mate) {
        const b = brush(p, p.ry, q);
        if (Math.abs(b) > Math.abs(tw)) tw = b;
      }
      const ex = p.x - q.x, ez = p.z - q.z, e = Math.hypot(ex, ez);
      const R = j < 0 ? this.hero.r : 2 * BODY - 0.07 * (Math.abs(p.tw) + Math.abs(P[j].tw)) / 0.62;
      if (e >= R) continue;
      const w = j < 0 ? 0 : P[j].still > 0 ? (p.still > 0 ? 0.5 : 0.75) : p.still > 0 ? 0.25 : 0.5; // 나와 닿는 것은 meet에서
      const nx = e > 1e-3 ? ex / e : Math.cos(p.ry) * (i < j ? 1 : -1), nz = e > 1e-3 ? ez / e : -Math.sin(p.ry) * (i < j ? 1 : -1), vn = p.vx * nx + p.vz * nz;
      mx += nx * (R - e) * w;
      mz += nz * (R - e) * w;
      if (vn < 0 && p.still <= 0) {
        p.vx -= nx * vn * 0.6;
        p.vz -= nz * vn * 0.6;
      }
    }
    const m = Math.hypot(mx, mz);
    if (m > 1e-4) {
      const k = Math.min(1, (2.4 * dt) / m), nx = p.x + mx * k, nz = p.z + mz * k;
      if (this.f.building(nx, nz) < 0 && (this.f.wall(nx, nz) > 0.3 || this.f.wall(nx, nz) > this.f.wall(p.x, p.z)) && this.f.open(nx, nz, 0.3)) {
        p.x = nx;
        p.z = nz;
      }
    }
    if (p.id > 0.9 && p.pal >= 0) tw = 0;
    p.tw += (tw - p.tw) * Math.min(1, dt * (Math.abs(tw) > Math.abs(p.tw) ? 7 : 3.2));
    p.bow = Math.max(0, p.bow - dt);
    p.cool = Math.max(0, p.cool - dt);
  }
  /** 걷는 방향으로 몸 돌리기: 옆으로 비킬 땐 다 돌지 않고 게걸음처럼 */
  private heading(p: Ped, wx: number, wz: number, dt: number) {
    const v = Math.hypot(p.vx, p.vz), k = p.risk > 0.05 ? 0.75 : 0.15;
    if (v > 0.15) p.ry += wrap(Math.atan2(p.vx + wx * k, p.vz + wz * k) - p.ry) * Math.min(1, dt * (p.id > 0.3 ? 3 : 6));
  }

  /** 내가 (vx, vz)로 걷는 동안 닿은 행인: 나를 밀어낼 만큼을 돌려주고, 행인은 비켜서거나 휘청이며 돌아봄 */
  readonly touch = { x: 0, z: 0, hit: 0, nx: 0, nz: 0, tw: 0, sx: 0, sz: 0 };
  private press = 0; // 사람에 막혀 있던 시간
  meet(x: number, y: number, z: number, face: number, vx: number, vz: number, dt: number) {
    const T = this.touch, h = this.hero;
    T.x = T.z = T.hit = T.nx = T.nz = T.tw = T.sx = T.sz = 0;
    h.x = x;
    h.y = y;
    h.z = z;
    h.vx = vx;
    h.vz = vz;
    const v = Math.hypot(vx, vz);
    h.r = (2 * BODY - 0.16 * Math.max(0, Math.min(1, (this.press - 0.7) / 0.8))) * (1 - Math.max(0, Math.min(1, (this.press - 1.8) / 0.6))); // 오래 막히면 "실례합니다" 하고 비집고 지나감. 더 오래면 막지 않음
    let on = false;
    for (const p of this.peds) {
      if (p.kind === undefined) continue;
      const ex = x - p.x, ez = z - p.z;
      if (ex > 3 || ex < -3 || ez > 3 || ez < -3 || Math.abs(p.y - y) > 1.5) continue;
      const b = brush(h, face, p);
      if (Math.abs(b) > Math.abs(T.tw)) T.tw = b;
      const e = Math.hypot(ex, ez), R = h.r - (0.07 * Math.abs(p.tw)) / 0.62;
      const nx = e > 1e-3 ? ex / e : Math.cos(face), nz = e > 1e-3 ? ez / e : -Math.sin(face);
      const close = -((vx - p.vx) * nx + (vz - p.vz) * nz); // 다가가는 빠르기
      // 걷다가 스칠 것 같으면 나도 반 발 비킴
      if (v > 0.6 && v < 3.4 && e < 1.7 && e >= R && close > 0.3) {
        const side = (-vz * -ex + vx * -ez) / v; // 상대가 내 오른쪽(+)
        const off = Math.abs(side);
        if (off < 0.6 && -(ex * vx + ez * vz) / v > 0) {
          const k = (side > -0.02 ? -1 : 1) * (1 - off / 0.6) * 0.75;
          T.sx += (-vz / v) * k;
          T.sz += (vx / v) * k;
        }
      }
      if (e < 2 * BODY) on = true; // 비집는 동안에도 '막혀 있음' (안 그러면 다시 단단해져 제자리에서 맴돎)
      if (e >= R) continue;
      const pen = R - e, mine = p.still > 0 ? 0.55 : 0.5;
      T.x += nx * pen * mine;
      T.z += nz * pen * mine;
      // 행인 쪽 몫
      const qx = p.x - nx * pen * (1 - mine), qz = p.z - nz * pen * (1 - mine);
      if (this.f.building(qx, qz) < 0 && this.f.wall(qx, qz) > 0.28 && this.f.open(qx, qz, 0.3)) {
        p.x = qx;
        p.z = qz;
      } else {
        T.x += nx * pen * (1 - mine);
        T.z += nz * pen * (1 - mine);
      }
      if (close > T.hit) {
        T.hit = close;
        T.nx = nx;
        T.nz = nz;
      }
      // 옆으로 비켜서는 쪽: 내 앞길에서 벗어나게
      const s = v > 0.2 ? Math.sign(-vz * (p.x - x) + vx * (p.z - z)) || 1 : 0, bx = v > 0.2 ? (-vz / v) * s : 0, bz = v > 0.2 ? (vx / v) * s : 0;
      if (p.cool <= 0 && close > 0.35) {
        const hard = Math.min(1, close / 4.5);
        p.vx += -nx * close * 0.42 + bx * 0.8;
        p.vz += -nz * close * 0.42 + bz * 0.8;
        p.look = p.look * 0.7;
        p.lookTo = Math.max(-0.95, Math.min(0.95, wrap(Math.atan2(ex, ez) - p.ry)));
        p.lookAt = 0;
        p.cool = 2.2;
        if (hard > 0.6 && p.mate < 0) {
          // 세게 부딪힘: 휘청이고 멈춰 돌아본 뒤 고개를 숙이고 다시 감
          if (p.still <= 0) p.still = 1.5 + hard * 0.8;
          p.to = Math.atan2(ex, ez);
          p.bow = 1.9;
        } else if (hard > 0.15) p.bow = 1.1;
      } else if (p.still > 0 || v < 0.2) {
        p.vx += (bx * 0.9 - nx * 0.5) * Math.min(1, dt * 5);
        p.vz += (bz * 0.9 - nz * 0.5) * Math.min(1, dt * 5);
      }
    }
    this.meetCar(x, z, vx, vz, dt);
    this.press = on && v > 0.2 ? this.press + dt : Math.max(0, this.press - dt * 1.5);
    return T;
  }

  // ───────── 말 걸기
  /** 이야기 중인 사람: p 말하는 사람, lead 걸음을 이끄는 쪽(짝이면), was 끝나고 되돌릴 자세 */
  private chat: { p: Ped; lead: Ped; still: number; to: number; idle: number } | null = null;
  /** 마지막에 고른 사람 (둘 사이를 왔다 갔다 하지 않게) */
  private eyed: Ped | null = null;
  /** 말을 걸 만한 가까운 사람: 내 앞쪽 3m 안 (뛰는 사람 빼고) */
  nearby(x: number, y: number, z: number, face: number): Ped | null {
    let best: Ped | null = null, b = 1e9;
    const s = Math.sin(face), c = Math.cos(face);
    for (const p of this.peds) {
      if (p.kind === undefined || p.sty[0] === WALK.jog || Math.abs(p.y - y) > 1.1) continue;
      const ex = p.x - x, ez = p.z - z, d = Math.hypot(ex, ez), a = d > 1e-3 ? (ex * s + ez * c) / d : 1;
      if (d > (p.job ? 4.2 : p === this.eyed ? 3.4 : 3) || (d > 1 && a < 0.2) || this.f.building((p.x + x) / 2, (p.z + z) / 2) >= 0) continue;
      const k = d - a * 1.1 - (p === this.eyed ? 0.6 : 0) - (p.job ? 2 : 0);
      if (k < b) [b, best] = [k, p];
    }
    return (this.eyed = best);
  }
  startChat(p: Ped) {
    const m = p.mate >= 0 ? this.peds[p.mate] : undefined, lead = m && m !== p ? m : p;
    this.chat = { p, lead, still: lead.still, to: lead.to, idle: p.sty[1] };
    this.speak(true);
  }
  /** 말하는 동안은 손짓, 듣는 동안은 가만히 */
  speak(on: boolean) {
    const c = this.chat;
    if (c && !c.p.job) c.p.sty = [c.p.sty[0], on ? IDLE.talk : holdsPhone(0, c.idle, 1) || c.idle === IDLE.talk ? IDLE.front : c.idle];
  }
  /** 이야기를 마침: 고개를 숙여 인사하고 가던 길을 감 */
  endChat() {
    const c = this.chat;
    if (!c) return;
    this.chat = null;
    c.p.sty = [c.p.sty[0], c.idle];
    c.p.bow = 1;
    c.p.lookAt = 0;
    c.lead.still = c.still > 0 ? Math.max(4, c.still) : 1.2;
    if (c.still > 0) c.lead.to = c.to;
  }

  // ───────── 쿠폰 나눠 주는 사람 (giver.ts)
  get hosts() {
    return this.peds.slice(0, HOSTS);
  }
  /** 보도 위 빈자리: 찻길 쪽을 보는 방향까지 */
  curb(x: number, z: number, r0: number, r1: number, ok: (x: number, z: number) => boolean): { x: number; z: number; ry: number } | null {
    this.relist(x, z);
    const o = { x: 0, z: 0 }, p = { line: 0, side: 1, k: 0 } as Ped;
    for (let k = 0; k < (r1 < 50 ? 260 : 40) && this.near.length; k++) {
      p.line = this.near[Math.floor(this.rnd() * this.near.length)];
      const l = this.f.lines[p.line];
      if (l.free) continue;
      const s = this.rnd() * l.len;
      p.side = l.dual ? (l.dual > 0 ? -1 : 1) : this.rnd() < 0.5 ? 1 : -1;
      p.k = 0.75 + this.rnd() * 0.25; // 벽 쪽으로 붙어 길을 막지 않게
      if (!this.spot(p, s, o)) continue;
      const d = Math.hypot(o.x - x, o.z - z);
      if (d < r0 || d > r1 || (this.f.rural && this.f.rural.town(o.x, o.z) < 0.3) || !ok(o.x, o.z)) continue;
      const q = at(l, s);
      return { x: o.x, z: o.z, ry: Math.atan2(q.x - o.x, q.z - o.z) };
    }
    return null;
  }
  /** 새 자리에 새 얼굴로 세움 */
  station(p: Ped, x: number, z: number, ry: number) {
    const j = p.job!;
    Object.assign(j, { on: true, x, z, ry, done: false, id: Math.floor(this.rnd() * 1e9) });
    p.x = x;
    p.z = z;
    p.y = this.under(x, z);
    this.dress(p, j.n++ || p !== this.peds[0] ? pick([0, 1, 3, 4, 8], this.rnd()) : 3);
    p.sty = [styleOf(p.kind, 0, true)[0], IDLE.give];
    p.ph = 0.94 * TAU;
    p.id = 1;
    p.ry = p.to = ry;
  }
  /** 서서 손님 맞이: 가까이 오면 돌아보고, 떠밀리면 제자리로 */
  private serve(p: Ped, i: number, t: number, dt: number, d: number, x: number, z: number) {
    const j = p.job!;
    if (!j.on || d > 170) return;
    const ox = p.x, oz = p.z, k = Math.min(1, dt * 1.8);
    p.vx = p.vz = 0;
    p.x += (j.x - p.x) * k;
    p.z += (j.z - p.z) * k;
    if (d < 50) {
      p.think -= dt;
      if (p.think <= 0) {
        p.think = 0.15;
        this.around(p, i);
      }
      this.bodies(p, i, dt);
    }
    const go = Math.hypot(p.x - ox, p.z - oz);
    if (p.id > 0.98 && go < dt * 0.12) {
      // 서 있을 때: 숨 쉬듯 조금 오가다가, 건넬 땐 표를 처음부터 한 번 (walkers.ts IDLE.give)
      const u = p.ph / TAU;
      p.am = 0;
      p.lean *= 1 - Math.min(1, dt * 6);
      if (j.give) {
        p.ph += (u > 0.8 ? 0.32 : 1 / 12) * dt * TAU;
        if (p.ph >= TAU) p.ph -= TAU;
        else if (u > 0.2 && u < 0.8) j.give = false;
      } else p.ph += u < 0.88 ? (dt / 12) * TAU : (0.94 + 0.05 * Math.sin(t * 1.1 + i) - u) * TAU * Math.min(1, dt * 3);
    } else stepOn(this.a.walk, p, p.sty[0], go < dt * 0.12 ? 0 : go, dt, p.tall);
    p.ry += wrap((d < 9 || j.busy ? Math.atan2(x - p.x, z - p.z) : j.ry) - p.ry) * Math.min(1, dt * 3);
    this.gazes(p, t, dt, d, x, z);
    this.foot(p, dt);
  }
  /** 막대를 쥔 손 자리 */
  grip(p: Ped, t: number) {
    return this.palm(p, handAt(this.a.walk, p.sty[0], p.sty[1], p, p.seed, t));
  }
  /** 쿠폰을 내민 손 자리 (안 내밀었으면 null) */
  offer(p: Ped) {
    const h = giveAt(this.a.walk, p.ph);
    return h && this.palm(p, h);
  }
  /** 몸 기울기: 빨라질 때 앞으로 + 부딪힌 뒤 고개 숙임 */
  private stoop(p: Ped) {
    return p.lean + 0.13 * Math.sin(Math.min(1, p.bow / 1.0) * Math.PI) * (p.bow < 1 ? 1 : 0);
  }
  /** 몸 기준 손 자리 → 세계 (어깨 틀기·몸 기울기는 셰이더 pose와 같게) */
  private palm(p: Ped, h: number[]): [number, number, number] {
    const c = Math.cos(p.ry), s = Math.sin(p.ry), ct = Math.cos(p.tw), st = Math.sin(p.tw), hx = (h[0] * ct + h[2] * st) * p.tall, hz = (h[2] * ct - h[0] * st + this.stoop(p) * h[1] * h[1] * 0.6) * p.tall;
    return [p.x + c * hx + s * hz, p.y + h[1] * p.tall, p.z - s * hx + c * hz];
  }

  private stepPeds(t: number, dt: number, x: number, z: number, fx: number, fz: number) {
    const f = this.f, P = this.peds, talk = this.chat;
    if (talk) {
      // 이야기 중에는 짝도 함께 멈춰 나를 봄
      if (!P.includes(talk.p)) this.chat = null;
      talk.lead.still = Math.max(talk.lead.still, 0.6);
      talk.lead.to = Math.atan2(x - talk.lead.x, z - talk.lead.z);
    }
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
        const q = { ...p, ...fresh(), mate: i, ph: p.ph + 0.4, still: p.still, x: p.x + Math.cos(p.ry) * (p.still ? 0 : 0.6) + Math.sin(p.ry) * (p.still ? 0.9 : 0), z: p.z - Math.sin(p.ry) * (p.still ? 0 : 0.6) + Math.cos(p.ry) * (p.still ? 0.9 : 0) };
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
    if (P.length > want + 6) P.length = Math.max(want, HOSTS);
    const o = { x: 0, z: 0 };
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
      if (p.job) {
        this.serve(p, i, t, dt, d, x, z);
        continue;
      }
      const m = p.mate >= 0 ? P[p.mate] : undefined;
      if (m && m !== p) {
        // 짝: 옆 0.62m 자리를 따라감 (서 있으면 마주 봄). 마주 오는 사람이 있거나 길이 좁으면 뒤로 들어가 한 줄로
        const c = Math.cos(m.ry), n = Math.sin(m.ry), u = p.tuck * p.tuck * (3 - 2 * p.tuck);
        let sx = m.x + c * 0.62 * (1 - u) - n * 0.88 * u, sz = m.z - n * 0.62 * (1 - u) - c * 0.88 * u;
        this.who = m;
        const tight = d < 50 && m.still <= 0 && (!!m.via || p.risk > 0.22 || !this.free(m.x + c * 0.62, m.z - n * 0.62));
        p.tuck = Math.max(0, Math.min(1, p.tuck + dt * (tight ? 1.7 : -0.6)));
        const here = talk?.lead === m; // 이야기 중: 선 자리 그대로 (너무 멀면 몇 걸음 다가옴)
        if (here && Math.hypot(m.x - p.x, m.z - p.z) < 1.5) {
          sx = p.x;
          sz = p.z;
        } else if (m.still > 0 && !here) {
          sx = m.x + n * 0.95;
          sz = m.z + c * 0.95;
        }
        if (Math.hypot(sx - p.x, sz - p.z) > 9) {
          // 짝이 멀리 옮겨 갔으면 바로 그 옆으로 (예전 높이로 공중에 떠 있지 않게)
          p.x = sx;
          p.z = sz;
          p.y = this.under(sx, sz);
          p.vx = m.vx;
          p.vz = m.vz;
        }
        const ox = p.x, oz = p.z, ex = sx - ox, ez = sz - oz, far = Math.hypot(ex, ez);
        if (d > this.reach + 7) {
          p.x = sx;
          p.z = sz;
        } else {
          // 자리로 다가가는 걸음: 짝의 빠르기 + 모자란 만큼
          const mv = m.still > 0 ? 0 : 1, top = Math.max(1.9, m.v * 1.45);
          let wx = m.vx * mv + ex * (m.still > 0 ? 1.5 : 1.8), wz = m.vz * mv + ez * (m.still > 0 ? 1.5 : 1.8);
          const w = Math.hypot(wx, wz);
          if (w > top) {
            wx *= top / w;
            wz *= top / w;
          } else if (m.still > 0 && far < 0.16) wx = wz = 0;
          const g = d < 50 ? this.weave(p, i, wx, wz, dt) : this.out2(wx, wz), k = Math.min(1, dt * 5);
          p.vx += (g.x - p.vx) * k;
          p.vz += (g.z - p.vz) * k;
          const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
          if (f.building(nx, nz) < 0 && (f.wall(nx, nz) > 0.33 || f.wall(nx, nz) >= f.wall(p.x, p.z))) {
            p.x = nx;
            p.z = nz;
          } else if (Math.hypot(m.x - p.x, m.z - p.z) > 0.6) {
            // 벽에 걸리면 짝 쪽으로 붙음
            p.x += (m.x - p.x) * Math.min(1, dt * 1.2);
            p.z += (m.z - p.z) * Math.min(1, dt * 1.2);
          }
          if (d < 50) this.bodies(p, i, dt);
        }
        const dist = Math.hypot(p.x - ox, p.z - oz), sp = dist / Math.max(dt, 0.001);
        stepOn(this.a.walk, p, this.sty(p)[0], dist, dt, p.tall);
        const face = here ? Math.atan2(x - p.x, z - p.z) : m.still > 0 && far < 0.35 ? m.ry + Math.PI : sp > 0.2 && (far > 0.9 || p.risk > 0.1) ? Math.atan2(p.vx + m.vx * 0.6, p.vz + m.vz * 0.6) : m.ry;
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
        const ox = p.x, oz = p.z;
        if (ok) {
          p.x = nx;
          p.z = nz;
        }
        if (d < 50) {
          p.think -= dt;
          if (p.think <= 0) {
            p.think = 0.15;
            this.around(p, i);
          }
          this.bodies(p, i, dt);
        }
        const go = Math.hypot(p.x - ox, p.z - oz);
        stepOn(this.a.walk, p, this.sty(p)[0], go < dt * 0.12 ? 0 : go, dt, p.tall);
        p.ry += wrap(p.to - p.ry) * Math.min(1, dt * 2.6);
        this.gazes(p, t, dt, d, x, z);
        this.foot(p, dt);
        continue;
      }
      const l = f.lines[p.line];
      if (d < 60 && p.pal < 0 && !p.via && p.sty[0] !== WALK.jog && this.rnd() < dt * (l.free ? 0.03 : 0.008)) {
        // 가끔 멈춰 가게를 들여다보거나 휴대폰을 봄 (시장에서는 좌판 앞에)
        const q = at(l, Math.max(0, Math.min(l.len, p.s))), shop = this.rnd() < (l.free ? 0.9 : 0.6);
        p.still = 4 + this.rnd() * 11;
        p.to = shop ? Math.atan2(q.dz * p.side, -q.dx * p.side) + (this.rnd() - 0.5) * 0.7 : p.ry + (this.rnd() - 0.5) * 0.8;
        continue;
      }
      // 가려는 자리는 사람이 따라온 만큼만 앞서 감 (비켜 가느라 늦어지면 기다려 줌)
      const s0 = p.s;
      const lag = p.via ? 9 : this.spot(p, p.s + p.dir * 1.6, o) ? Math.hypot(o.x - p.x, o.z - p.z) : 0;
      if (!p.via) p.s += p.dir * p.v * dt * (d < 60 && p.stall < 1 ? Math.max(0, Math.min(1, (3.2 - lag) / 1.2)) || (lag > 9 ? 1 : 0) : 1);
      if (p.stall > 5) {
        // 오래 걸려 있으면 돌아서서 온 길로
        p.stall = 0;
        p.dir = -p.dir;
      }
      if (!p.via && lag < 3) this.zebra(p, s0);
      if (p.via && !this.crossing(p, t)) continue;
      if (!p.via && (p.s < 0 || p.s > l.len) && !this.turn(p)) {
        p.dir = -p.dir;
        p.s = Math.max(0, Math.min(l.len, p.s));
      }
      const l2 = f.lines[p.line];
      let ok = !!p.via || this.spot(p, p.s + p.dir * 1.6, o);
      // 보도가 끝나면 모퉁이를 돌아 이어진 보도로
      if (!ok && (p.dir > 0 ? l2.len - p.s : p.s) < 26) ok = this.turn(p);
      if (p.via) [o.x, o.z] = [p.via.pts[p.via.i], p.via.pts[p.via.i + 1]];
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
      // 비켜 가기 (avoid.ts)
      const sp = p.via ? p.via.v : p.v * Math.min(1.25, 0.6 + tl / 3), wx = tx * sp, wz = tz * sp;
      const g = d < 50 ? this.weave(p, i, wx, wz, dt) : this.out2(wx, wz);
      const j = Math.min(1, dt * (p.risk > 0.8 ? 7 : 4));
      p.vx += (g.x - p.vx) * j;
      p.vz += (g.z - p.vz) * j;
      const ox = p.x, oz = p.z;
      let nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
      if (d < 50)
        for (const c of this.solid) {
          const ex = nx - c.x, ez = nz - c.z, e = Math.hypot(ex, ez), R = c.r + 0.28;
          if (e >= R || e < 0.001) continue;
          nx = c.x + (ex / e) * R;
          nz = c.z + (ez / e) * R;
        }
      const can = (x: number, z: number) => f.building(x, z) < 0 && f.open(x, z, 0.4) && !f.pond(x, z);
      if (d > 60 || can(nx, nz) || f.building(p.x, p.z) >= 0) {
        p.x = nx;
        p.z = nz;
      } else {
        // 벽에 닿으면 가던 쪽에 가까운 방향으로 벽을 따라감
        let hit = true;
        for (const a of [0.6, -0.6, 1.1, -1.1, 1.6, -1.6]) {
          const c = Math.cos(a), n = Math.sin(a), qx = p.x + (wx * c - wz * n) * dt * 0.7, qz = p.z + (wx * n + wz * c) * dt * 0.7;
          if (!can(qx, qz)) continue;
          p.x = qx;
          p.z = qz;
          hit = false;
          break;
        }
        p.vx *= hit ? 0.4 : 0.9;
        p.vz *= hit ? 0.4 : 0.9;
      }
      if (d < 60) {
        const go = ((p.x - ox) * tx + (p.z - oz) * tz) / Math.max(dt, 1e-3);
        p.stall = go < p.v * 0.2 && p.risk < 0.3 ? p.stall + dt : Math.max(0, p.stall - dt * 2);
      }
      if (d < 50) this.bodies(p, i, dt);
      this.heading(p, wx, wz, dt);
      stepOn(this.a.walk, p, this.sty(p)[0], Math.hypot(p.x - ox, p.z - oz), dt, p.tall);
      this.gazes(p, t, dt, d, x, z);
      this.foot(p, dt);
    }
  }
  /** 지금 걸음 유형 (비 오면 다섯에 넷은 우산) */
  private sty(p: Ped, all = false) {
    return this.umbrella && !p.job && p.sty[0] !== WALK.jog && (all || p.seed < 0.82) ? styleOf(p.kind, p.seed, true) : p.sty;
  }
  /** 고개: 짝을 보며 이야기하고, 가까이 오는 나를 힐끗 보고, 이따금 둘러봄 */
  private gazes(p: Ped, t: number, dt: number, d: number, x: number, z: number) {
    if (d > 45) return;
    if (this.chat && (p === this.chat.p || p === this.chat.lead)) {
      // 말할 땐 나를 보며 고개를 조금씩 움직임
      p.lookTo = Math.max(-0.95, Math.min(0.95, wrap(Math.atan2(x - p.x, z - p.z) - p.ry))) + 0.07 * Math.sin(t * 1.7 + p.seed * 9);
      p.look += (p.lookTo - p.look) * Math.min(1, dt * 5);
      return;
    }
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
  /** 길 끝: 이어진 다른 길의 보도로 (없으면 false) */
  private turn(p: Ped): boolean {
    const l = this.f.lines[p.line];
    const e = p.dir < 0 ? 0 : l.pts.length - 2;
    const c = (this.node.get(Math.round(l.pts[e]) + "," + Math.round(l.pts[e + 1])) ?? []).filter((q) => q.l !== p.line && this.f.lines[q.l].len > 8);
    const keep = { line: p.line, s: p.s, dir: p.dir, side: p.side }, o = { x: 0, z: 0 }, hx = Math.sin(p.ry), hz = Math.cos(p.ry);
    let best: { x: number; z: number; to: NonNullable<Ped["via"]>["to"] } | null = null, sum = 0;
    for (const q of c) {
      const n = this.f.lines[q.l];
      for (const dir of q.s < 1 ? [1] : q.s > n.len - 1 ? [-1] : [1, -1])
        for (const sd of n.dual ? [n.dual > 0 ? -1 : 1] : [1, -1]) {
          p.line = q.l;
          p.dir = dir;
          p.side = sd;
          // 갈림길을 벗어나 보도가 시작되는 자리까지, 큰길 차도를 밟지 않고 닿는 쪽만
          for (const a of [2, 5, 8, 11, 15, 19]) {
            const s = q.s + dir * a;
            if (s < 0 || s > n.len) break;
            if (!this.spot(p, s, o)) continue;
            const D = Math.hypot(o.x - p.x, o.z - p.z);
            if (D < 32 && this.reach1(p.x, p.z, o.x, o.z)) {
              const cos = D > 0.5 ? ((o.x - p.x) * hx + (o.z - p.z) * hz) / D : 1, w = (cos > 0.6 ? 4 : cos > -0.2 ? 1.6 : 0.2) / (1 + D * 0.05);
              sum += w;
              if (this.rnd() * sum < w) best = { x: o.x, z: o.z, to: { line: q.l, s, dir, side: sd } };
            }
            break;
          }
        }
    }
    Object.assign(p, keep);
    if (best) p.via = { pts: [best.x, best.z], i: 0, hold: false, v: p.v, len: 0, ns: false, to: best.to };
    return !!best;
  }
  /** 횡단보도 앞을 지나면 가끔 건너기로 함 */
  private zebra(p: Ped, s0: number) {
    const Z = this.crossOf.get(p.line);
    if (!Z || p.sty[0] === WALK.jog) return;
    for (const c of Z) {
      if (c.side !== p.side || (c.s - s0) * p.dir <= 0 || (c.s - p.s) * p.dir > 0 || this.rnd() > 0.45) continue;
      const o = { x: 0, z: 0 }, q = { ...p, line: c.to.line, side: c.to.side };
      let e = NaN;
      for (const d of [0, 2, -2, 4, -4, 7, -7]) if (this.spot(q, c.to.s + d, o)) {
        e = c.to.s + d;
        break;
      }
      if (e !== e || Math.hypot(c.pts[0] - p.x, c.pts[1] - p.z) > 12) continue;
      const k = (p.k - 0.5) * 2.8, pts = c.pts.map((v, i) => v + (i % 2 ? c.dz : c.dx) * k);
      p.via = { pts: [...pts, o.x, o.z], i: 0, hold: true, v: p.v, len: c.len, ns: c.ns, to: { ...c.to, s: e, dir: this.rnd() < 0.5 ? 1 : -1 } };
      return;
    }
  }
  /** 건너는 걸음: 연석 앞에서 신호를 기다렸다가 맞은편까지. false면 지금은 서 있음 */
  private crossing(p: Ped, t: number) {
    const w = p.via!;
    if (Math.hypot(w.pts[w.i] - p.x, w.pts[w.i + 1] - p.z) > 0.75) return true;
    if (w.hold) {
      const need = w.len / 2.2, [wait, room] = this.red(w.ns, t, need);
      if (room < need) {
        p.via = undefined; // 너무 넓어 한 번에 못 건너는 길
        return true;
      }
      if (wait > 0) {
        p.still = wait + this.rnd() * 1.3;
        p.to = Math.atan2(w.pts[2] - w.pts[0], w.pts[3] - w.pts[1]) + (this.rnd() - 0.5) * 0.3;
        return false;
      }
      w.hold = false;
      w.v = Math.min(2.4, Math.max(p.v, w.len / Math.max(1, room - 1.5)));
    }
    w.i += 2;
    if (w.i >= w.pts.length) {
      Object.assign(p, w.to);
      p.via = undefined;
    }
    return true;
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
      c.hold = 0;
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
      const c = { roll: 0, brake: 0, hold: 0, on: false } as Car;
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
      if (c.hold > 0) {
        c.hold -= dt;
        gap = 0;
      }
      for (const p of this.peds) if (l.cls === 1 || (p.via?.len && !p.via.hold) || (p.mate >= 0 && this.peds[p.mate]?.via?.len)) seeP(p.x, p.z);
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
        if (cs.some((q) => this.drives(q.l))) for (let i = cs.length - 1; i >= 0; i--) if (!this.drives(cs[i].l)) cs.splice(i, 1); // 차 없는 골목으로는 들어가지 않음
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

  /** 차와 겹쳐 있은 시간(초) */
  private wedge = 0;
  /** 차 둘레 네모에 얼마나 들어갔나: [앞뒤 자리, 옆 자리, 앞뒤 여유, 옆 여유] (둘 다 0보다 크면 안) */
  private inCar(c: Car, x: number, z: number): [number, number, number, number] {
    const hx = Math.sin(c.ry), hz = Math.cos(c.ry), ex = x - c.x, ez = z - c.z;
    const a = ex * hx + ez * hz, b = ex * hz - ez * hx;
    return [a, b, CAR[c.kind].L + 0.2 - Math.abs(a), 1.15 - Math.abs(b)];
  }
  /** 차에 막히는 자리면 그 차 (이미 겹친 차는 뺌 — 차가 나를 덮쳤을 때 빠져나올 수 있게) */
  private carAt(x: number, z: number) {
    if (this.wedge > 0.5) return null; // 차 사이에 끼면 빠져나올 때까지 차는 안 막음
    for (const c of this.cars) {
      if (!c.on || Math.abs(c.x - x) > 7 || Math.abs(c.z - z) > 7) continue;
      const q = this.inCar(c, x, z);
      if (q[2] <= 0 || q[3] <= 0) continue;
      const h = this.inCar(c, this.hero.x, this.hero.z);
      if (h[2] <= 0 || h[3] <= 0) return c;
    }
    return null;
  }
  /** 그 자리에 사람이 서 있거나 지나는가 (점프해 내려설 자리) */
  at(x: number, z: number, y: number, r = 0.42) {
    return this.peds.some((p) => p.kind !== undefined && Math.abs(p.x - x) < r && Math.abs(p.z - z) < r && Math.abs(p.y - y) < 1.5);
  }
  /** 주인공이 부딪히는가 */
  hit(x: number, z: number) {
    return !!this.carAt(x, z);
  }
  /** 차 옆면을 따라 비켜 간 자리 (막는 차가 없으면 그대로, 못 비키면 null) */
  aside(x: number, z: number): [number, number] | null {
    const c = this.carAt(x, z);
    if (!c) return [x, z];
    const [a, b, da, db] = this.inCar(c, x, z), hx = Math.sin(c.ry), hz = Math.cos(c.ry);
    const k = da < db ? (da + 0.01) * (a < 0 ? -1 : 1) : 0, j = da < db ? 0 : (db + 0.01) * (b < 0 ? -1 : 1);
    const p: [number, number] = [x + hx * k + hz * j, z + hz * k - hx * j];
    return this.carAt(p[0], p[1]) ? null : p;
  }
  /** 차와 닿음: 차는 멈칫 서고, 나는 가까운 옆으로 밀려남 */
  private meetCar(x: number, z: number, vx: number, vz: number, dt: number) {
    const T = this.touch;
    let over = false;
    for (const c of this.cars) {
      if (!c.on || Math.abs(c.x - x) > 7 || Math.abs(c.z - z) > 7) continue;
      const [a, b, da, db] = this.inCar(c, x, z);
      if (da < -0.06 || db < -0.06) continue;
      const hx = Math.sin(c.ry), hz = Math.cos(c.ry);
      // 나갈 쪽: 옆·앞뒤 가운데 가까운 쪽. 달려오는 차 앞이면 옆으로. 벽이 있으면 다음 쪽
      const sb = b < 0 ? -1 : 1, sa = a < 0 ? -1 : 1;
      const outs = [
        { x: hz * sb, z: -hx * sb, d: db, w: db },
        { x: hx * sa, z: hz * sa, d: da, w: da + (sa > 0 && c.v > 0.5 ? 2.5 : 0) },
        { x: -hz * sb, z: hx * sb, d: 2.3 - db, w: 2.3 - db + 0.6 },
      ].sort((p, q) => p.w - q.w);
      const free = (o: { x: number; z: number; d: number }) => {
        const qx = x + o.x * (o.d + 0.05), qz = z + o.z * (o.d + 0.05);
        return this.f.building(qx, qz) < 0 && this.f.wall(qx, qz) > 0.3 && this.f.open(qx, qz, 0.3) && !this.carAt(qx, qz);
      };
      const o = outs.find(free) ?? outs[0];
      const close = (hx * c.v - vx) * o.x + (hz * c.v - vz) * o.z; // 부딪힌 세기
      const front = sa > 0 && db > 0 && a > CAR[c.kind].L - 1.2 ? c.v : 0;
      const hit = Math.max(close, front);
      if (hit > T.hit) {
        T.hit = hit;
        T.nx = o.x;
        T.nz = o.z;
      }
      if (da > 0 && db > 0) {
        over = true;
        const s = Math.min(o.d + 0.02, (2.2 + c.v * 0.6) * dt); // 순간이동하지 않고 떠밀리듯
        T.x += o.x * s;
        T.z += o.z * s;
        c.v = Math.max(0, c.v - 26 * dt);
        c.hold = 1.4;
      }
    }
    this.wedge = over ? this.wedge + dt : 0;
  }

  update(t: number, dt: number, x: number, z: number, yaw: number, me: Ped | null, eye: THREE.Vector3, more?: () => void) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    this.relist(x, z);
    if (this.near.length) this.stepPeds(t, dt, x, z, fx, fz);
    this.vary(t, x, z, fx, fz);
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
      const at_ = { iA: [p.ph, p.am, p.seed, p.id], iG: [w, i0 + p.tw * 0.5, p.look, this.stoop(p)], iT: p.t, iB: p.b, iH: p.h };
      if (L[i].add(p.x, p.y, p.z, p.ry, p.tall, at_) < 0 && i < 2) L[i + 1].add(p.x, p.y, p.z, p.ry, p.tall, at_);
      const phone = d < 26 && holdsPhone(w, i0, p.id);
      if ((!um || d > 75) && !phone) return;
      // 손에 쥔 우산·휴대폰 (걸음 표의 손 자리)
      const [X, Y, Z] = this.palm(p, handAt(this.a.walk, w, i0, p, p.seed, t));
      if (phone) this.pools.get("phone")![0].add(X, Y, Z, p.ry, 1, { iA: [0, 0, p.seed, 0], iT: UMB[Math.floor(p.seed * 97) % 8], iW: [0, 0.3, 0] });
      else this.pools.get("umbrella")![0].add(X, Y - GRIP * p.tall, Z, p.ry, p.tall, { iA: [0, 0, p.seed, 0], iT: pick(UMB, (p.seed * 13.7) % 1), iW: [0, 0.3, 0] });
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
    const p = { kind, line: 0, s: 0, dir: 1, side: 1, k: 0, x: 0, z: 0, vx: 0, vz: 0, v: 0, ry: 0, ph: 0, am: 0, id: 1, lean: 0, look: 0, lookTo: 0, lookAt: 0, to: 0, ...fresh(), pal: -1, sty: [WALK.m, IDLE.m], tall: 1, seed: 0.02, t: lin(top), b: lin(bottom ?? "#1d2026"), h: lin(hair), still: 0, mate: -1, y: 0 } as Ped;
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
  // 대: [높이, 반지름]… 손잡이는 감아쥔 손(griphand.py RHO)에 꼭 차게
  const tube = (M: number, R: [number, number][], c: number[]) => {
    for (let i = 0; i < M; i++)
      for (let k = 0; k + 1 < R.length; k++) {
        const a = (i / M) * 6.2832, b = ((i + 1) / M) * 6.2832, [y0, r0] = R[k], [y1, r1] = R[k + 1], P = (g: number, y: number, r: number) => v(Math.cos(g) * r, y, Math.sin(g) * r, [Math.cos(g), 0, Math.sin(g)], c, 200);
        const q = [P(a, y0, r0), P(b, y0, r0), P(b, y1, r1), P(a, y1, r1)];
        idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
      }
  };
  tube(4, [[GRIP + 0.07, 0.006], [top + 0.05, 0.006]], steel);
  tube(8, [[GRIP - 0.105, 0.0001], [GRIP - 0.1, 0.0125], [GRIP + 0.07, 0.0122], [GRIP + 0.078, 0.006]], [34, 32, 31, 0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("aCol", new THREE.BufferAttribute(new Uint8Array(col), 4, false));
  g.setAttribute("aLimb", new THREE.BufferAttribute(new Uint8Array(lim), 4, false));
  g.setIndex(idx);
  return g;
}
