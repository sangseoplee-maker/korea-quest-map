/**
 * 시장 물건: 쟁반·바구니·진열판에 쌓인 먹거리·생선·과일·옷감 (그림은 scripts/street/goods.py가 셈으로 지음).
 * 판 하나를 물건 높이만큼 밀어 올려 그리므로 쟁반 수백 개가 두세 번에 그려짐.
 */
import * as THREE from "three";
import { strip, type Lod } from "../assets";
import { GOODS, type Good } from "../goodsList";
import { streetMaterial } from "../lit";
import { keepers, pullExtra } from "./keepers";

export interface MarketAssets {
  C: THREE.DataArrayTexture;
  N: THREE.DataArrayTexture;
  kit: Map<string, Lod[]>;
}
let cache: Promise<MarketAssets> | null = null;
/** street: 거리 모형 묶음(상인·손님의 몸을 여기서 가져옴) */
export function loadMarket(aniso: number, small: boolean, street: Promise<Map<string, Lod[]>>): Promise<MarketAssets> {
  cache ??= pullMarket(aniso, small, street).catch((e) => {
    cache = null;
    throw e;
  });
  return cache;
}
/** 받아서 풀기만 (디오라마 창: 그리개가 따로라 나눠 쓰지 않음) */
export async function pullMarket(aniso: number, small: boolean, street: Promise<Map<string, Lod[]>>): Promise<MarketAssets> {
  const t = { n: 0 }, to = small ? 176 : undefined;
  const [C, N, x, s] = await Promise.all([strip(["goods-c1.webp", "goods-c2.webp"], true, t, aniso, true, to), strip(["goods-n1.webp", "goods-n2.webp"], false, t, Math.min(4, aniso), true, to), pullExtra(t), street]);
  return { C, N, kit: keepers(s, x) };
}
export function dropMarket(a: MarketAssets) {
  a.C.dispose();
  a.N.dispose();
  a.kit.forEach((l) => l.forEach((q) => q.geo.dispose()));
}
export function freeMarket() {
  void cache?.then(dropMarket);
  cache = null;
}

export interface Tray {
  g: Good;
  x: number;
  y: number;
  z: number;
  ry: number;
  w: number;
  d: number;
  /** 앞으로 기운 각도 (0 눕힘, 1.57 앞을 보고 섬) */
  tilt: number;
  /** 물건 높이 배수 */
  amp?: number;
  /** 가운데가 솟은 높이(m) */
  dome?: number;
  round?: boolean;
  /** 그림에서 잘라 쓰는 자리 */
  s: number;
  tint?: [number, number, number];
  /** 물건 크기 배수 */
  k?: number;
}

const HEAD = `
uniform sampler2DArray tGn;
attribute vec4 iP; // 자리, 방향
attribute vec4 iS; // 너비, 깊이, 기울기, 높이
attribute vec4 iG; // 그림 칸, 자르는 자리, 둥근가
attribute vec4 iE; // 자르는 크기, 솟음, 0
attribute vec3 iT;
varying vec3 vG; varying vec2 vQ; flat varying vec4 vS4; flat varying vec4 vE4; flat varying vec3 vT; flat varying float vRy;
vec3 turn(vec3 n){ float c = cos(iS.z), s = sin(iS.z); n = vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c); c = cos(iP.w); s = sin(iP.w); return vec3(n.x * c + n.z * s, n.y, n.z * c - n.x * s); }
`;
export function trayMaterial(a: MarketAssets) {
  return streetMaterial({
    key: "tray",
    uniforms: { tGc: { value: a.C }, tGn: { value: a.N } },
    vertHead: "precision highp sampler2DArray;\n" + HEAD,
    vertN: "objectNormal = turn(vec3(0.0, 1.0, 0.0));",
    vert: `
  vec2 q = position.xz, uvG = vec2(iG.y + (q.x + 0.5) * iE.x, iG.z + (0.5 - q.y) * iE.y);
  float r2 = dot(q, q) * 4.0;
  float ed = iG.w > 0.5 ? 1.0 - smoothstep(0.8, 1.0, r2) : smoothstep(0.0, 0.07, 0.5 - abs(q.x)) * smoothstep(0.0, 0.07, 0.5 - abs(q.y));
  float up = textureLod(tGn, vec3(uvG, iG.x), 1.0).b * iS.w * ed + iE.z * (iG.w > 0.5 ? max(0.0, 1.0 - r2) : (1.0 - 4.0 * q.x * q.x) * (1.0 - 4.0 * q.y * q.y));
  transformed = iP.xyz + turn(vec3(q.x * iS.x, up, q.y * iS.y));`,
    vertEnd: "vG = vec3(uvG, iG.x); vQ = q; vS4 = iS; vE4 = vec4(iE.z, iG.w, 0.0, 0.0); vT = iT; vRy = iP.w;",
    fragHead: "uniform sampler2DArray tGc; uniform sampler2DArray tGn; varying vec3 vG; varying vec2 vQ; flat varying vec4 vS4; flat varying vec4 vE4; flat varying vec3 vT; flat varying float vRy;",
    frag: `
  float r2 = dot(vQ, vQ) * 4.0;
  if (vE4.y > 0.5 && r2 > 1.0) discard;
  vec4 gn = texture(tGn, vG);
  vec2 xy = gn.xy * 2.0 - 1.0;
  vec3 n = vec3(xy.x, sqrt(max(0.05, 1.0 - dot(xy, xy))), -xy.y);
  n.xz += vE4.x * 8.0 * vQ / vS4.xy * (vE4.y > 0.5 ? 1.0 : 0.6);
  n = normalize(n);
  float c = cos(vS4.z), s = sin(vS4.z); n = vec3(n.x, n.y * c - n.z * s, n.y * s + n.z * c);
  c = cos(vRy); s = sin(vRy); n = vec3(n.x * c + n.z * s, n.y, n.z * c - n.x * s);
  normal = normalize((viewMatrix * vec4(n, 0.0)).xyz);
  diffuseColor.rgb = texture(tGc, vG).rgb * vT;
  float gl = clamp(gn.a * 2.0 - 1.0, 0.0, 1.0);
  sRough = 0.92 - 0.78 * gl; sSpec = 0.03 + 0.03 * gl; sRefl = 0.35 + 0.5 * gl;
  float e = vE4.y > 0.5 ? 1.0 - r2 : min(0.5 - abs(vQ.x), 0.5 - abs(vQ.y)) * 4.0;
  sAO = 0.5 + 0.5 * smoothstep(0.0, 0.35, e);`,
  });
}

function grid(nx: number, nz: number) {
  const g = new THREE.InstancedBufferGeometry(), p: number[] = [], idx: number[] = [];
  // 가장자리는 촘촘하게 (물건이 쟁반 턱으로 떨어지는 곳)
  const e = (i: number, n: number) => (i === 0 ? -0.5 : i === n ? 0.5 : -0.44 + (0.88 * (i - 1)) / (n - 2));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) p.push(e(i, nx), 0, e(j, nz));
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
    }
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(idx);
  return g;
}
const ATT = { iP: 4, iS: 4, iG: 4, iE: 4, iT: 3 } as const;

/** 가까운 쟁반은 촘촘한 판, 먼 쟁반은 성긴 판으로 */
export class Trays {
  readonly group = new THREE.Group();
  private lod: { mesh: THREE.Mesh; at: Record<string, THREE.InstancedBufferAttribute>; cap: number; n: number }[] = [];
  private at = new THREE.Vector2(1e9, 0);
  /** 묶음(시장 토막)마다의 쟁반 */
  private sets = new Map<string, Tray[]>();
  constructor(private mat: THREE.Material) {
    for (const [nx, nz, cap] of [[26, 18, 240], [9, 7, 700], [1, 1, 4200]] as const) {
      const g = grid(nx, nz), at: Record<string, THREE.InstancedBufferAttribute> = {};
      for (const [k, s] of Object.entries(ATT)) {
        const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s);
        a.setUsage(THREE.DynamicDrawUsage);
        g.setAttribute(k, (at[k] = a));
      }
      const mesh = new THREE.Mesh(g, mat);
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      this.lod.push({ mesh, at, cap, n: 0 });
      this.group.add(mesh);
    }
  }
  put(k: string, l: Tray[]) {
    this.sets.set(k, l);
    this.at.set(1e9, 0);
  }
  drop(k: string) {
    if (this.sets.delete(k)) this.at.set(1e9, 0);
  }
  /** mid: 이 거리까지는 물건 높이가 살아 있는 판으로 */
  update(x: number, z: number, R: number, mid = 17) {
    if (Math.hypot(this.at.x - x, this.at.y - z) < 1.2) return;
    this.at.set(x, z);
    const L = this.lod;
    L.forEach((q) => (q.n = 0));
    const add = (q: (typeof L)[number], t: Tray) => {
      if (q.n >= q.cap) return false;
      const i = q.n++, [layer, S, H] = GOODS[t.g], k = (t.k ?? 1) * S;
      const uw = Math.min(1, t.w / k), ud = Math.min(1, t.d / k), a = q.at;
      (a.iP.array as Float32Array).set([t.x, t.y, t.z, t.ry], i * 4);
      (a.iS.array as Float32Array).set([t.w, t.d, t.tilt, H * (t.amp ?? 1) * (t.k ?? 1)], i * 4);
      (a.iG.array as Float32Array).set([layer, (1 - uw) * ((t.s * 7.31) % 1), (1 - ud) * ((t.s * 3.17) % 1), t.round ? 1 : 0], i * 4);
      (a.iE.array as Float32Array).set([uw, ud, t.dome ?? 0, 0], i * 4);
      (a.iT.array as Float32Array).set(t.tint ?? [1, 1, 1], i * 3);
      return true;
    };
    // 가까운 것부터 촘촘한 판에
    const near: { t: Tray; d: number }[] = [];
    for (const l of this.sets.values())
      for (const t of l) {
        const d = Math.hypot(t.x - x, t.z - z);
        if (d > R) continue;
        if (d > mid) add(L[2], t);
        else near.push({ t, d });
      }
    near.sort((a, b) => a.d - b.d);
    for (const { t, d } of near) if (!(d < 7 && add(L[0], t)) && !add(L[1], t)) add(L[2], t);
    for (const q of L) {
      (q.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = q.n;
      q.mesh.visible = q.n > 0;
      for (const a of Object.values(q.at)) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, q.n * a.itemSize);
        a.needsUpdate = true;
      }
    }
  }
  dispose() {
    this.lod.forEach((q) => q.mesh.geometry.dispose());
    this.mat.dispose();
  }
}
