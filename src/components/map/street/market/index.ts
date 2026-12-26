/**
 * 재래시장 안 걸어보기: 통로(lanes.ts)를 22m 토막으로 나눠 걷는 곳 둘레만 짓고 버림.
 * 가게·좌판(stalls.ts), 지붕·바닥·어귀 문(roof.ts), 물건(trays.ts), 상인·손님, 김, 통로 전등을 모아서 다룸.
 */
import * as THREE from "three";
import type { Lod } from "../assets";
import type { StreetField } from "../field";
import { apart, type Seen, sexOf } from "../folks";
import { Pool } from "../kitmat";
import { styleOf, KINDS } from "../walkers";
import { U } from "../lit";
import { Bits, bitsMaterial } from "./bits";
import { boardAtlas, boardMaterial, gateTexture } from "./board";
import { keeperOf } from "./keepers";
import { on, type Lane, type Lanes } from "./lanes";
import { banners, floor, floorMaterial, gate, Path, roof, springOf } from "./roof";
import { bench, cart, ground, island, shop, stand, type Ctx, type Folk, type Puff } from "./stalls";
import { trayMaterial, Trays, type MarketAssets } from "./trays";

export { Lanes } from "./lanes";
export { dropMarket, freeMarket, loadMarket, pullMarket, type MarketAssets } from "./trays";

const STEP = 22;
/** 걷는 동안 숨길 지도 모형 (골목을 줄여 지은 시장 디오라마) */
export const MARKET_MODELS = ["gwangjang", "dongmun-market"];

interface Chunk {
  l: Lane;
  a: number;
  b: number;
  x: number;
  z: number;
  id: string;
  g: THREE.Group | null;
  folk: Folk[];
  puffs: Puff[];
}
/** 상인·손님 한 사람: 씨앗이 얼굴·옷 빛깔을 정함 (folks.ts lookOf) */
export const folkLook = (p: Folk) => {
  const K = KINDS.indexOf(p.k);
  return { iA: [0, 0, p.seed, 1], iG: K < 0 ? [-1, 0, 0, 0] : [...styleOf(K, p.seed), 0, 0] };
};
/** 상인 절반쯤은 머리가 희끗하게 (셰이더가 씨앗에서 머리 빛깔을 고름) */
const elder = (k: string) => (k.startsWith("p_v") ? (s: number) => ((s * 83.1) % 1 < (k.endsWith("granny") ? 0.95 : 0.45) ? (Math.floor(s * 87.13) + 0.905 + 0.09 * ((s * 94.3) % 1)) / 87.13 : s) : undefined);
export const seenAs = (p: Folk, x: number, z: number): Seen => {
  const w = keeperOf(p.k);
  return { sex: w?.sex ?? sexOf(p.k), seed: p.seed, d: Math.hypot(p.x - x, p.z - z), only: w?.only };
};
/** 가까운 상인·손님끼리 같은 사람으로 보이지 않게 씨앗을 고름 */
function mix(L: Folk[], old: Folk[] = []) {
  L.forEach((p, i) => {
    const w = keeperOf(p.k), near = [...old, ...L.slice(0, i)].filter((q) => Math.abs(q.x - p.x) < 14 && Math.abs(q.z - p.z) < 14).map((q) => seenAs(q, p.x, p.z));
    p.seed = apart(w?.sex ?? sexOf(p.k), p.seed, near, w?.only, elder(p.k));
  });
}
/** 지붕 꼭대기 높이 */
const topOf = (l: Lane) => springOf(l) + (l.roof === "vault" ? l.half * 0.52 + 0.7 : l.roof === "clere" ? 2.1 : l.roof === "shed" ? l.half * 0.32 + 0.2 : 0.15);
/** 지붕 아래가 얼마나 그늘지나 (비치는 지붕일수록 적게) */
const SHADE: Record<string, number> = { vault: 0.8, clere: 0.82, shed: 0.72, hall: 1 };

/** 통로 한 토막(a~b m)의 가게·좌판·지붕·바닥·어귀 문. top=false면 지붕을 걷음 (디오라마에서 안이 보이게) */
export function layChunk(l: Lane, a: number, b: number, Y: (x: number, z: number) => number, top = true) {
  const g = (s: number) => {
    const [x, z] = on(l, Math.max(0, Math.min(l.len, s)));
    return Y(x, z);
  };
  const P = new Path(l, g), bits = new Bits(), boards = new Bits(), sign = new Bits();
  const o: Ctx = { bits, boards, trays: [], folk: [], puffs: [] };
  const open = l.roof === "open" || l.roof === "wing", spring = springOf(l), m = l.d.m;
  for (const q of l.bays) {
    if (q.s < a || q.s >= b) continue;
    const y = Y(q.x, q.z);
    if (q.mid === "isle") island(o, q, y, l.m.rib);
    else if (q.mid === "cart") cart(o, q, y, false);
    else if (q.mid === "bench") bench(o, q, y);
    else if (m === "cart2") cart(o, q, y, true);
    else if (m === "ground") ground(o, q, y);
    else if (m === "stand") stand(o, q, y, l.half - l.front);
    else {
      const up = open ? 6.4 + Math.floor(((q.k >> 3) * 0.618) % 1 * 2) * 2.7 : spring + g(q.s) - y + 0.05;
      shop(o, q, y, up, { rib: l.m.rib, open, hall: l.roof === "hall", can: l.d.can, para: !!l.d.para });
    }
  }
  const O = { x: 0, y: 0, z: 0, ry: 0 };
  bits.at(O);
  sign.at(O);
  if (top) {
    roof(l, P, a, b, bits);
    banners(l, P, a, b, sign);
  }
  const none = !l.m.lanes.some((d) => d.g), ends = l.d.g ?? (none && l.d === l.m.lanes[0] ? "a" : "");
  for (const e of ["a", "b"] as const) if (ends.includes(e) && (e === "a" ? a < 0.01 : b > l.len - 0.01)) gate(l, P, e, bits, sign, g(e === "a" ? 0 : l.len));
  return { ...o, sign, floor: floor(l, a, b, Y, P) };
}
function chunkMeshes(k: ReturnType<typeof layChunk>, mats: { bits: THREE.Material; board: THREE.Material; floor: THREE.Material }, gateMat: () => THREE.Material) {
  const G = new THREE.Group();
  const put = (geo: THREE.BufferGeometry | null, mat: THREE.Material, cast: boolean) => {
    if (!geo) return;
    const q = new THREE.Mesh(geo, mat);
    q.castShadow = cast;
    q.receiveShadow = true;
    G.add(q);
  };
  put(k.bits.geometry(), mats.bits, true);
  put(k.boards.geometry(), mats.board, false);
  if (k.sign.size) put(k.sign.geometry(), gateMat(), false);
  put(k.floor, mats.floor, false);
  return G;
}

type Hall = { a: number[]; p: number[]; cx: number; cz: number; r: number };
/** 지붕 그늘: 통로를 큰 토막으로 (셰이더에는 가까운 여섯 토막만) */
function hallsOf(l: Lane, k: number, Y: (x: number, z: number) => number) {
  const out: Hall[] = [];
  if (!k) return out;
  const cut: [number, number][] = [];
  let s = 0;
  for (const [p, q] of [...l.breaks].sort((a, b) => a[0] - b[0])) {
    if (p > s + 1) cut.push([s, p]);
    s = Math.max(s, q);
  }
  if (l.len > s + 1) cut.push([s, l.len]);
  for (const [a, b] of cut) {
    // 거의 곧은 구간은 한 토막으로
    const S = [a, ...l.cum.filter((c) => c > a + 0.5 && c < b - 0.5), b], keep = [0];
    const far = (i: number, j: number) => {
      const p = on(l, S[i]), q = on(l, S[j]), L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      let m = 0, e = -1;
      for (let t = i + 1; t < j; t++) {
        const r = on(l, S[t]), d = Math.abs((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / L;
        if (d > m) [m, e] = [d, t];
      }
      if (m > 1.1) {
        far(i, e);
        keep.push(e);
        far(e, j);
      }
    };
    far(0, S.length - 1);
    keep.push(S.length - 1);
    for (let i = 0; i + 1 < keep.length; i++) {
      const p = on(l, S[keep[i]]), q = on(l, S[keep[i + 1]]), y = Math.max(Y(p[0], p[1]), Y(q[0], q[1]));
      const w = l.half + (l.d.m === "stand" ? 0.4 : l.D + 0.12);
      out.push({ a: [p[0], p[1], q[0] - p[0], q[1] - p[1]], p: [w, y + topOf(l), k, (i === 0 ? 1 : 0) + (i + 2 === keep.length ? 2 : 0) + topOf(l) / 100], cx: (p[0] + q[0]) / 2, cz: (p[1] + q[1]) / 2, r: Math.hypot(q[0] - p[0], q[1] - p[1]) / 2 });
    }
  }
  return out;
}
/** 가까운 여섯 토막을 셰이더로 */
function setHalls(L: Hall[], x: number, z: number, R: number) {
  const S = L.map((h) => ({ h, d: Math.max(0, Math.hypot(h.cx - x, h.cz - z) - h.r) })).sort((a, b) => a.d - b.d);
  U.uHall.value.forEach((v, i) => {
    const h = S[i] && S[i].d < R ? S[i].h : null;
    if (h) {
      v.set(h.a[0], h.a[1], h.a[2], h.a[3]);
      U.uHallP.value[i].set(h.p[0], h.p[1], h.p[2], h.p[3]);
    } else U.uHallP.value[i].set(0, 0, 0, 0);
  });
}
/** 멈춘 시장 한 벌 (디오라마 창): 네모 안에 드는 토막을 한꺼번에 짓고 버리지 않음 */
export function stillMarket(lanes: Lanes, a: MarketAssets, Y: (x: number, z: number) => number, o: { at: [number, number]; r: number; top: (x: number, z: number) => boolean; aniso: number; small: boolean }) {
  const at = boardAtlas(o.aniso, o.small), tex: THREE.Texture[] = [at];
  const mats = { bits: bitsMaterial(), board: boardMaterial(at), floor: floorMaterial(), tray: trayMaterial(a), puff: puffMaterial() };
  const group = new THREE.Group(), trays = new Trays(mats.tray), folk: Folk[] = [], puffs: Puff[] = [], gates = new Map<string, THREE.Material>();
  group.add(trays.group);
  for (const l of lanes.lanes) {
    const n = Math.max(1, Math.round(l.len / 11));
    for (let i = 0; i < n; i++) {
      const s0 = (l.len * i) / n, s1 = (l.len * (i + 1)) / n, [x, z] = on(l, (s0 + s1) / 2);
      if (Math.abs(x - o.at[0]) > o.r + 3 || Math.abs(z - o.at[1]) > o.r + 3) continue;
      const k = layChunk(l, s0, s1, Y, o.top(x, z));
      group.add(
        chunkMeshes(k, mats, () => {
          let m = gates.get(l.m.id);
          if (!m) {
            const t = gateTexture(l.m.ko, l.m.en, l.m.gate[1], l.m.gate[2], o.aniso);
            tex.push(t);
            gates.set(l.m.id, (m = boardMaterial(t, "g")));
          }
          return m;
        }),
      );
      trays.put(l.id + ":" + i, k.trays);
      mix(k.folk, folk);
      folk.push(...k.folk);
      puffs.push(...k.puffs);
    }
  }
  trays.update(o.at[0], o.at[1], o.r * 1.5, 34);
  // 밤: 가게 앞 전구빛만 (지붕 그늘 없이)
  if (U.uNight.value > 0.5) {
    const [ox, oz] = o.at, L = lanes.lanes.flatMap((l) => hallsOf(l, 0.05, Y));
    setHalls(L.map((h) => ({ ...h, a: [h.a[0] - ox, h.a[1] - oz, h.a[2], h.a[3]], cx: h.cx - ox, cz: h.cz - oz })), 0, 0, o.r + 6);
  }
  const pm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), mats.puff, Math.max(1, puffs.length)), M = new THREE.Matrix4();
  puffs.forEach((p, i) => pm.setMatrixAt(i, M.makeScale(p.s, p.s * 1.7, p.s).setPosition(p.x, p.y, p.z)));
  pm.count = puffs.length;
  pm.frustumCulled = false;
  pm.renderOrder = 6;
  group.add(pm);
  return {
    group,
    folk,
    dispose() {
      trays.dispose();
      for (const m of [...Object.values(mats), ...gates.values()]) m.dispose();
      for (const t of tex) t.dispose();
    },
  };
}

export class MarketWorld {
  readonly group = new THREE.Group();
  private chunks: Chunk[] = [];
  private trays: Trays;
  private mats: { bits: THREE.Material; board: THREE.Material; floor: THREE.Material; tray: THREE.Material; puff: THREE.ShaderMaterial };
  private gates = new Map<string, THREE.Material>();
  private tex: THREE.Texture[] = [];
  private pools = new Map<string, Pool[]>();
  private puffs: THREE.InstancedMesh;
  private at = new THREE.Vector2(1e9, 0);
  private dirty = true;
  /** 지붕 아래 그늘 토막 [ax, az, dx, dz], [반너비, 지붕 높이, 세기, 트인 끝] */
  private halls: Hall[] = [];
  /** 통로 전등 자리 */
  readonly lamps: { x: number; y: number; z: number; w: number }[] = [];
  /** 서 있는 사람들 (비켜 가게) */
  solid: { x: number; z: number; r: number }[] = [];

  constructor(
    private f: StreetField,
    private lanes: Lanes,
    a: MarketAssets,
    street: Map<string, Lod[]>,
    private Y: (x: number, z: number) => number,
    crowd: { crowd: THREE.Material; crowdD: THREE.Material },
    private aniso: number,
  ) {
    const at = boardAtlas(aniso, Math.min(screen.width, screen.height) < 700);
    this.tex.push(at);
    this.mats = { bits: bitsMaterial(), board: boardMaterial(at), floor: floorMaterial(), tray: trayMaterial(a), puff: puffMaterial() };
    this.trays = new Trays(this.mats.tray);
    this.group.add(this.trays.group);
    for (const l of lanes.lanes) {
      const n = Math.max(1, Math.round(l.len / STEP));
      for (let i = 0; i < n; i++) {
        const s0 = (l.len * i) / n, s1 = (l.len * (i + 1)) / n, [x, z] = on(l, (s0 + s1) / 2);
        this.chunks.push({ l, a: s0, b: s1, x, z, id: l.id + ":" + i, g: null, folk: [], puffs: [] });
      }
      this.halls.push(...hallsOf(l, SHADE[l.roof] ?? 0, this.Y));
      const covered = l.roof !== "open";
      for (let s = 3; s < l.len; s += covered ? 6 : 8) {
        if (l.breaks.some(([p, q]) => s > p && s < q)) continue;
        const [px, pz, dx, dz] = on(l, s), o = covered ? 0 : l.half * (Math.floor(s / 8) % 2 ? 0.7 : -0.7);
        this.lamps.push({ x: px + dz * o, y: Y(px, pz) + (covered ? Math.max(3.1, springOf(l) - 0.35) : 3.1), z: pz - dx * o, w: covered ? 13 : 9 });
      }
    }
    const C = { iA: 4, iG: 4, iT: 3, iB: 3, iH: 3 };
    const made = new Map<THREE.BufferGeometry, Pool>(); // 같은 모형을 쓰는 손님은 한 묶음으로
    const add = (k: string, lods: Lod[], caps: number[]) => this.pools.set(k, lods.map((q, i) => {
      let p = made.get(q.geo);
      if (p) return p;
      made.set(q.geo, (p = new Pool(q.geo, crowd.crowd, caps[i], C, i < 2, crowd.crowdD)));
      this.group.add(p.mesh);
      return p;
    }));
    for (const [k, l] of a.kit) add(k, l, k.startsWith("p_c") ? [10, 26, 60] : [8, 22, 60]);
    for (const k of ["p_puffer_m", "p_coat_f", "p_puffer_f", "p_hoodie_m", "p_tourist_m", "p_dress_f"]) add(k, street.get(k)!, [12, 36, 100]);
    this.puffs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), this.mats.puff, 90);
    this.puffs.frustumCulled = false;
    this.puffs.renderOrder = 6;
    this.puffs.count = 0;
    this.group.add(this.puffs);
    this.walls();
  }

  /** 부딪힘: 진열대·좌판 둘레 */
  private walls() {
    const f = this.f;
    for (const l of this.lanes.lanes)
      for (const b of l.bays) {
        const c = Math.cos(b.ry), s = Math.sin(b.ry), p = (x: number, z: number): [number, number] => [b.x + x * c + z * s, b.z - x * s + z * c];
        const line = (x0: number, z0: number, x1: number, z1: number) => f.addWall(...p(x0, z0), ...p(x1, z1));
        const w = b.w / 2;
        if (b.mid) {
          const [u, v, z0] = b.mid === "isle" ? [w + 0.02, 1.32, -1.32] : b.mid === "cart" ? [w - 0.05, 1.0, -0.75] : [w, 0.62, -0.62];
          line(-u, z0, u, z0);
          line(-u, v, u, v);
          line(-u, z0, -u, v);
          line(u, z0, u, v);
          continue;
        }
        const z = l.d.m === "cart2" ? 1.4 : l.d.m === "stand" ? 0.02 : Math.max(0.06, b.disp + 0.02), z0 = l.d.m === "cart2" ? -0.4 : 0;
        line(-w, z, w, z);
        line(-w, z0, -w, z);
        line(w, z0, w, z);
      }
  }

  private gateMat(l: Lane) {
    let m = this.gates.get(l.m.id);
    if (!m) {
      const t = gateTexture(l.m.ko, l.m.en, l.m.gate[1], l.m.gate[2], this.aniso);
      this.tex.push(t);
      this.gates.set(l.m.id, (m = boardMaterial(t, "g")));
    }
    return m;
  }
  private build(c: Chunk) {
    const { l } = c, k = layChunk(l, c.a, c.b, this.Y);
    mix(k.folk, this.chunks.flatMap((q) => (q !== c && Math.hypot(q.x - c.x, q.z - c.z) < STEP * 2 ? q.folk : [])));
    c.folk = k.folk;
    c.puffs = k.puffs;
    const G = (c.g = chunkMeshes(k, this.mats, () => this.gateMat(l)));
    this.group.add(G);
    this.trays.put(c.id, k.trays);
    this.dirty = true;
  }
  private free(c: Chunk) {
    if (!c.g) return;
    this.group.remove(c.g);
    c.g.children.forEach((q) => (q as THREE.Mesh).geometry.dispose());
    c.g = null;
    c.folk = [];
    c.puffs = [];
    this.trays.drop(c.id);
    this.dirty = true;
  }
  /** 둘레 토막 짓기 (ms 안에서 가까운 것부터) */
  work(x: number, z: number, ms: number, R = 78) {
    const t = performance.now(), L: [number, Chunk][] = [];
    for (const c of this.chunks) {
      const d = Math.hypot(c.x - x, c.z - z);
      if (c.g ? d > R + 34 : d < R) {
        if (c.g) this.free(c);
        else L.push([d, c]);
      }
    }
    L.sort((p, q) => p[0] - q[0]);
    for (const [, c] of L) {
      if (performance.now() - t > ms) return;
      this.build(c);
    }
  }
  /** 걷는 곳 둘레 사람·물건·김 새로 담기 */
  update(x: number, z: number, eye: THREE.Vector3, yaw: number, q: number) {
    this.work(x, z, 3);
    this.trays.update(eye.x, eye.z, [44, 38, 30, 24, 20][q]);
    const moved = Math.hypot(this.at.x - x, this.at.y - z);
    if (moved < 1.5 && !this.dirty) return;
    this.at.set(x, z);
    this.dirty = false;
    // 지붕 밑에선 햇빛 그림자가 안 보이니 사람은 그림자를 안 그림 (삼각형 절반이 줄음)
    const cast = this.covered(x, z) < 0.5;
    for (const l of this.pools.values()) l.forEach((p, i) => (p.mesh.castShadow = cast && i < 2));
    for (const l of this.pools.values()) for (const p of l) p.reset();
    this.solid = [];
    const R = [62, 54, 44, 34, 28][q], F: { p: Folk; d: number }[] = [], M = new THREE.Matrix4();
    let n = 0;
    for (const c of this.chunks) {
      if (!c.g || Math.hypot(c.x - x, c.z - z) > R + STEP) continue;
      for (const p of c.folk) {
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < R) F.push({ p, d });
        if (d < 30 && p.r) this.solid.push(p);
      }
      for (const p of c.puffs) if (n < 90 && Math.hypot(p.x - x, p.z - z) < 34) this.puffs.setMatrixAt(n++, M.makeScale(p.s, p.s * 1.7, p.s).setPosition(p.x, p.y, p.z));
    }
    this.puffs.count = n;
    this.puffs.instanceMatrix.needsUpdate = true;
    F.sort((a, b) => a.d - b.d);
    for (const { p, d } of F) {
      const L = this.pools.get(p.k)!, A = folkLook(p);
      for (let i = d < 8 ? 0 : d < 24 ? 1 : 2; i < 3; i++) if (L[i].add(p.x, p.y, p.z, p.ry, p.s, A) >= 0) break;
    }
    for (const l of this.pools.values()) for (const p of l) p.flush();
    void yaw;
    setHalls(this.halls, x, z, 140);
  }
  /** 둘레 상인·손님 (지나는 행인이 같은 사람으로 보이지 않게) */
  seen(x: number, z: number, R: number): Seen[] {
    return this.chunks.flatMap((c) => (Math.hypot(c.x - x, c.z - z) < R + STEP ? c.folk.map((p) => seenAs(p, x, z)).filter((q) => q.d < R) : []));
  }
  /** 말을 걸 만한 가까운 상인: 앞쪽 3.2m 안 */
  seller(x: number, z: number, face: number): Folk | null {
    let best: Folk | null = null, b = 1e9;
    for (const c of this.chunks) {
      if (Math.hypot(c.x - x, c.z - z) > STEP * 1.5 + 6) continue;
      for (const p of c.folk) {
        if (!p.k.startsWith("p_v")) continue;
        const ex = p.x - x, ez = p.z - z, d = Math.hypot(ex, ez), a = (ex * Math.sin(face) + ez * Math.cos(face)) / (d || 1), k = d - a * 1.1;
        if (d < 3.2 && (d < 1 || a > 0.35) && k < b) [b, best] = [k, p];
      }
    }
    return best;
  }
  /** 시장 안이거나 어귀 바로 앞 */
  crowd(x: number, z: number) {
    return this.lanes.near(x, z, 6) ? 1 : 0;
  }
  /** 가까운 통로 안의 시작 자리: 가게와 좌판 사이, 통로가 길게 보이는 쪽을 바라봄 */
  start(x: number, z: number, R: number, blocked: (x: number, z: number) => boolean): [number, number, number] | null {
    let n = this.lanes.near(x, z, R);
    if (!n) return null;
    // 먹자골목이 있는 시장은 거기서 시작
    if (n.l.d.m !== "isle") n = this.lanes.near(x, z, R, (l) => l.m === n!.l.m && l.d.m === "isle") ?? n;
    const l = n.l, a = l.d.m === "isle" ? 1.62 : 0.5, b = Math.max(a, l.front - 1.5), s0 = Math.min(l.len - 5, Math.max(5, n.s));
    for (let k = 0; k < 40; k++) {
      const s = s0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.5;
      if (s < 3 || s > l.len - 3 || l.breaks.some(([p, q]) => s > p - 1 && s < q + 1)) continue;
      const [px, pz, dx, dz] = on(l, s), o = ((a + b) / 2) * (n.o < 0 && !l.d.one ? -1 : 1), u = px + dz * o, v = pz - dx * o;
      if (blocked(u, v)) continue;
      const d = s < l.len / 2 ? 1 : -1;
      return [u, v, Math.atan2(dx * d, dz * d)];
    }
    return null;
  }
  /** 비가림 지붕 아래인가 (0~1) */
  covered(x: number, z: number) {
    const n = this.lanes.near(x, z, 2);
    return n && SHADE[n.l.roof] && n.s > 0 && n.s < n.l.len && !n.l.breaks.some(([a, b]) => n.s > a && n.s < b) ? SHADE[n.l.roof] : 0;
  }
  dispose() {
    for (const c of this.chunks) this.free(c);
    U.uHallP.value.forEach((v) => v.set(0, 0, 0, 0));
    this.trays.dispose();
    for (const l of this.pools.values()) for (const p of l) p.dispose();
    this.puffs.geometry.dispose();
    this.puffs.dispose();
    for (const m of [...Object.values(this.mats), ...this.gates.values()]) m.dispose();
    for (const t of this.tex) t.dispose();
  }
}

/** 솥·번철에서 오르는 김 */
function puffMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: U.uTime, uNight: U.uNight },
    vertexShader: `varying vec2 vU; varying float vS, vD;
void main(){ vec3 o = instanceMatrix[3].xyz; float s = length(instanceMatrix[0].xyz), h = length(instanceMatrix[1].xyz); vec4 m = viewMatrix * vec4(o + vec3(0.0, position.y * h, 0.0), 1.0); m.x += position.x * s; gl_Position = projectionMatrix * m; vU = uv; vS = fract(sin(dot(o.xz, vec2(12.9, 78.2))) * 43758.5); vD = -m.z; }`,
    fragmentShader: `uniform float uTime, uNight; varying vec2 vU; varying float vS, vD;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0)), f.x), f.y); }
void main(){
  vec2 p = vU; float t = uTime * 0.55 + vS * 40.0;
  p.x += (n(vec2(vS * 9.0, p.y * 2.0 - t)) - 0.5) * 0.45 * p.y;
  float w = mix(0.16, 0.46, p.y), e = 1.0 - smoothstep(0.0, w, abs(p.x - 0.5));
  float a = n(vec2(p.x * 5.0 + vS * 30.0, p.y * 4.0 - t * 1.6)) * 0.6 + n(vec2(p.x * 11.0, p.y * 9.0 - t * 2.3)) * 0.4;
  a = smoothstep(0.32, 0.85, a) * e * smoothstep(0.0, 0.12, p.y) * (1.0 - smoothstep(0.35, 1.0, p.y)) * 0.42 * smoothstep(0.5, 1.6, vD);
  if (a < 0.004) discard;
  gl_FragColor = vec4(mix(vec3(0.72, 0.73, 0.74), vec3(0.42, 0.40, 0.37), uNight), a);
}`,
  });
}
