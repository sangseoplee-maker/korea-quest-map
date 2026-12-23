/**
 * 걸어 들어가는 궁궐. 지도의 궁궐 모형은 회랑까지 줄여 담은 디오라마라 실제 자리와 맞지 않으므로, 걷는 동안에는
 * - 정전(근정전·인정전)만 모형에서 떼어 지도 윤곽의 실제 자리에 놓고, 회랑과 문은 실제 윤곽대로 지음 (gates·hanok)
 * - 광화문은 닫힌 문짝을 떼고 열어 둔 문짝과 바닥을 넣음
 * 지도 모형은 건드리지 않고 복사본을 만들어 씀 (걷기가 끝나면 버림).
 */
import * as THREE from "three";
import type { AreaData } from "../areaData";
import { toLocal } from "@/lib/areas";
import { G } from "./assets";
import { inPoly, type StreetField } from "./field";
import { MARKET } from "./market";
import { fromF, toF, unitsOf, type Frame, type Pad, type Yard } from "./gates";

interface Hall {
  id: string;
  /** 실제 전각 안의 한 점 (지도 윤곽을 찾는 데 씀) */
  at: [number, number];
  /** 모형 안에서 전각 가운데 */
  mid: [number, number];
  /** 모형에서 남길 네모 (전각·월대·품계석) */
  keep: [number, number, number, number];
  /** 월대 돌난간: 모형에서 가로세로가 뒤바뀌어 놓인 것을 제자리로. [반너비, 반깊이, 아래 높이, 위 높이] 두 단 */
  rail: [number, number, number, number][];
  /** 전각 가운데에서 잰 마당 (회랑 안쪽). 없으면 돌마당을 깔지 않음 */
  yard?: [number, number, number, number];
  /** 전각 가운데에서 잰, 모형이 차지하는 자리 (지도의 옆 건물·나무를 비움) */
  foot?: [number, number, number, number];
  /** 모형의 왼쪽·오른쪽이 실제와 뒤바뀌어 있음 */
  flip?: boolean;
}
const HALLS: Hall[] = [
  { id: "gyeongbokgung", at: [37.578544, 126.976991], mid: [0, -10], keep: [-38, -34, 38, 41], rail: [[25.8, 19.8, 1.45, 2.6], [20.3, 15.3, 2.85, 3.9]], yard: [-48, -32, 46.5, 85] },
  { id: "changdeokgung", at: [37.579448, 126.991092], mid: [0, -13.3], keep: [-31, -31, 31, 32], rail: [[18.8, 13.8, 1.15, 2.2], [15.3, 10.8, 2.35, 3.4]], yard: [-32, -18, 34, 65] },
  // 종묘 정전: 양쪽 월랑과 월대까지 모형 그대로, 방향만 실제대로 (지도 모형은 정남향으로 놓여 있음).
  // 트인 월랑은 동쪽, 벽으로 막힌 월랑은 서쪽인데 모형은 거꾸로라 좌우를 뒤집어 세움
  { id: "jongmyo", at: [37.574904, 126.993974], mid: [0, -18], keep: [-52, -31, 52, 37.5], rail: [], foot: [-54, -13, 54, 53], flip: true },
];
/**
 * 담으로 둘러싸인 전각: 전각 안의 한 점, 전각 가운데에서 잰 담 자리 [왼쪽, 뒤, 오른쪽, 앞], 앞마당 돌바닥(월대)과 신로.
 * 담에 걸친 문(남신문·동문·서문)은 지도에 있는 건물이 그대로 섬
 */
const COURTS: { at: [number, number]; wall: [number, number, number, number]; pads: [number, number, number, number, number, number][] }[] = [
  { at: [37.574904, 126.993974], wall: [-68.1, -19, 61.7, 68], pads: [[-1.6, 54.5, 1.6, 65, 0.1, G.flag]] }, // 정전
  { at: [37.575942, 126.992752], wall: [-38.1, -15, 36, 52.6], pads: [[-31, 9, 30, 38, 0.4, G.bak], [-1.4, 38, 1.4, 49.6, 0.1, G.flag]] }, // 영녕전
];
/** 광화문 홍예 셋: [가운데 x, 너비, 문짝 높이] */
const ARCH: [number, number, number][] = [[-8.3, 4.6, 3.5], [0, 5.4, 4.2], [8.3, 4.6, 3.5]];

export interface RealHall {
  spec: Hall;
  frame: Frame;
  bld: number;
}
/** 제자리로 옮겨 지을 모형 이름 (지도에서 비워 둔 자리를 실제 건물로 채움) */
export const REAL = new Set(HALLS.map((h) => h.id));

/** 골목을 줄여 담은 디오라마: 걷는 동안엔 치우고 지도 윤곽대로 지은 실제 골목을 걸음 (광장시장은 market.ts가 통로를 지음) */
export const ALLEY = ["ikseondong", "seosulla-gil", "nogari-alley", "euljiro-alley", MARKET];

const child = (roots: THREE.Object3D[], id: string) => {
  for (const r of roots) for (const c of r.children) if (c.name === "dio:" + id) return c;
  return null;
};

/** 지도 윤곽에서 전각의 자리와 방향 (앞이 남쪽) */
function frameAt(data: AreaData, origin: [number, number], at: [number, number], near = 0): { bld: number; frame: Frame } | null {
  const [x, z] = toLocal(at[0], at[1], origin);
  const bld = data.b.findIndex((b) => b[1] !== 2 && inPoly(b, x, z, 2));
  const u = bld < 0 ? null : unitsOf(data.b[bld])[0];
  if (!u) return null;
  // 긴 축은 180도가 헷갈리니 near(지도 모형이 바라보는 쪽)에 가까운 것으로
  let a = u.ang;
  while (a + near > Math.PI / 2) a -= Math.PI;
  while (a + near < -Math.PI / 2) a += Math.PI;
  return { bld, frame: { cx: u.cx, cz: u.cz, cs: Math.cos(a), sn: Math.sin(a) } };
}
/** 전각을 둘러싼 담(다각형)과 그 안 돌바닥, 단청 없이 붉게만 칠한 경내(종묘) */
export function courts(data: AreaData, origin: [number, number]) {
  const [sx, sz] = toLocal(COURTS[0].at[0], COURTS[0].at[1], origin);
  const shrine = (data.h ?? []).find((p) => inPoly(p, sx, sz)) ?? null;
  const walls: number[][] = [], pads: Pad[] = [];
  for (const c of COURTS) {
    const f = frameAt(data, origin, c.at)?.frame;
    if (!f) continue;
    const [x0, z0, x1, z1] = c.wall;
    walls.push([...fromF(f, x0, z0), ...fromF(f, x1, z0), ...fromF(f, x1, z1), ...fromF(f, x0, z1)]);
    for (const [a, b, d, e, h, lay] of c.pads) pads.push({ ...f, x0: a, z0: b, x1: d, z1: e, h, lay });
  }
  return { walls, pads, shrine };
}

export function findHalls(data: AreaData, origin: [number, number], roots: THREE.Object3D[]): RealHall[] {
  const out: RealHall[] = [];
  for (const spec of HALLS) {
    const g = child(roots, spec.id);
    if (!g) continue;
    const f = frameAt(data, origin, spec.at, g.rotation.y);
    if (f) out.push({ spec, ...f });
  }
  return out;
}
export const yardsOf = (l: RealHall[]): Yard[] => l.flatMap(({ frame, spec: { yard: y } }) => (y ? [{ ...frame, x0: y[0], z0: y[1], x1: y[2], z1: y[3] }] : []));
/** 제자리에 세운 모형이 차지하는 자리인가 */
export const inHall = (l: RealHall[], x: number, z: number) =>
  l.some(({ frame, spec: { foot: q } }) => {
    if (!q) return false;
    const [u, v] = toF(frame, x, z);
    return u > q[0] && u < q[2] && v > q[1] && v < q[3];
  });

/** 모형 조각을 골라 새로 담기. pick: 삼각형 가운데를 보고 버림(false)·그대로(true)·옮김([dx, dz]) */
function sift(src: THREE.Mesh, pick: (n: string, x: number, y: number, z: number) => boolean | [number, number]) {
  const g = src.geometry, p = g.getAttribute("position"), ix = g.index;
  const P = Float32Array.from({ length: p.count * 3 }, (_, i) => p.getComponent((i / 3) | 0, i % 3));
  const keep: number[] = [], moved = new Uint8Array(p.count), n = (ix ? ix.count : p.count) / 3;
  const M = src.matrix, v = new THREE.Vector3();
  let all = true;
  for (let t = 0; t < n; t++) {
    const id = [0, 1, 2].map((k) => (ix ? ix.getX(t * 3 + k) : t * 3 + k));
    v.set(0, 0, 0);
    for (const k of id) v.set(v.x + p.getX(k) / 3, v.y + p.getY(k) / 3, v.z + p.getZ(k) / 3);
    v.applyMatrix4(M);
    const r = pick(src.name, v.x, v.y, v.z);
    if (r === false) {
      all = false;
      continue;
    }
    if (r !== true)
      for (const k of id)
        if (!moved[k]) {
          moved[k] = 1;
          P[k * 3] += r[0];
          P[k * 3 + 2] += r[1];
          all = false;
        }
    keep.push(...id);
  }
  if (!keep.length) return null;
  const o = new THREE.BufferGeometry();
  for (const k of Object.keys(g.attributes)) o.setAttribute(k, g.getAttribute(k));
  if (!all) o.setAttribute("position", new THREE.BufferAttribute(P, 3));
  o.setIndex(keep);
  o.computeBoundingSphere();
  return o;
}

/**
 * 빌려 온 모형의 색을 거리 빛에 맞춤: 지도에서 잘 보이라고 밝게 칠한 흰 돌·잔디·나무는 거리에서 날아가 보임.
 * 되돌릴 수 있게 원래 색을 담아 둠 (걷기가 끝나면 untint)
 */
export class Tint {
  private old = new Map<THREE.MeshStandardMaterial, THREE.Color>();
  constructor(private season: "spring" | "summer" | "autumn" | "winter") {}
  on(root: THREE.Object3D) {
    const dry = this.season === "winter" ? 1 : this.season === "autumn" ? 0.45 : 0;
    const grass = new THREE.Color(0.13, 0.2, 0.055).lerp(new THREE.Color(0.31, 0.265, 0.14), dry);
    const leaf = this.season === "autumn" ? new THREE.Color(0.42, 0.17, 0.05) : new THREE.Color(0.1, 0.17, 0.045).lerp(new THREE.Color(0.2, 0.14, 0.075), dry);
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.name.startsWith("GB_") || Array.isArray(m.material)) return;
      const q = m.material as THREE.MeshStandardMaterial, k = m.name.slice(3);
      if (!q.color || this.old.has(q)) return;
      const keep = q.color.clone();
      if (/^(lawn|grass)$/.test(k)) q.color.copy(grass);
      else if (/^(leaf|hedge)$/.test(k)) q.color.copy(leaf);
      else if (/pine$/i.test(k)) q.color.setRGB(0.055, 0.095, 0.04);
      else if (/granite|stone|ashlar|hTop|hLime/i.test(k)) q.color.multiply(STONE);
      else if (/^(white|ridge|hWall|plaster|paving|hSand|sand|earth)$/.test(k)) q.color.multiplyScalar(0.72);
      else return;
      this.old.set(q, keep);
    });
  }
  off() {
    this.old.forEach((c, m) => m.color.copy(c));
    this.old.clear();
  }
}
const STONE = new THREE.Color(0.56, 0.54, 0.505);
/** 모형 묶음을 걸러 복사 (재질의 자르는 면은 옮기면 어긋나므로 뺌) */
function copy(src: THREE.Object3D, pick: Parameters<typeof sift>[1]) {
  const g = new THREE.Group();
  const mats = new Map<THREE.Material, THREE.Material>();
  for (const c of src.children) {
    const m = c as THREE.Mesh;
    if (!m.isMesh || !m.visible) continue;
    const geo = sift(m, pick);
    if (!geo) continue;
    const mine = (q: THREE.Material) => {
      if ((q as THREE.ShaderMaterial).isShaderMaterial) return q;
      let r = mats.get(q);
      if (!r) {
        r = q.clone();
        r.clippingPlanes = null;
        mats.set(q, r);
      }
      return r;
    };
    const n = new THREE.Mesh(geo, Array.isArray(m.material) ? m.material.map(mine) : mine(m.material));
    n.name = m.name;
    n.castShadow = m.castShadow;
    n.receiveShadow = m.receiveShadow;
    n.applyMatrix4(m.matrix);
    g.add(n);
  }
  g.userData.free = () => {
    g.children.forEach((c) => (c as THREE.Mesh).geometry.dispose());
    mats.forEach((m) => m.dispose());
  };
  return g;
}

/** 지도 모형 대신 세울 것들: 원본과 복사본 */
export function realModels(roots: THREE.Object3D[], halls: RealHall[], doorMat: THREE.Material): { src: THREE.Object3D; g: THREE.Group }[] {
  const out: { src: THREE.Object3D; g: THREE.Group }[] = [];
  const loaded = (o: THREE.Object3D) => o.children.some((c) => c.name.startsWith("GB_"));
  for (const { spec, frame } of halls) {
    const src = child(roots, spec.id);
    if (!src || !loaded(src)) continue;
    const [x0, z0, x1, z1] = spec.keep, [mx, mz] = spec.mid;
    const g = copy(src, (n, x, y, z) => {
      if (x < x0 || x > x1 || z < z0 || z > z1 || (spec.yard && n === "GB_paving")) return false;
      if (spec.yard && y < 0.36 && Math.abs(x) < 3.4 && z > mz + spec.rail[0][1] + 3.2) return false; // 어도는 실제 길이로 새로 깖
      if (n === "GB_stoneLight")
        for (const [hx, hz, y0, y1] of spec.rail) {
          const dx = Math.abs(Math.abs(x - mz) - hx), dz = Math.abs(Math.abs(z - mx) - hz);
          if (y > y0 && y < y1 && ((dx < 0.35 && Math.abs(z - mx) < hz + 0.35) || (dz < 0.35 && Math.abs(x - mz) < hx + 0.35))) return [mx - mz, mz - mx];
        }
      return true;
    });
    g.position.set(...worldOf(frame, -mx, -mz, src.position.y));
    g.rotation.y = -Math.atan2(frame.sn, frame.cs);
    if (spec.flip) g.scale.x = -1;
    g.name = "real:" + spec.id;
    out.push({ src, g });
  }
  for (const id of ALLEY) {
    const src = child(roots, id);
    if (src) out.push({ src, g: new THREE.Group() });
  }
  const gw = child(roots, GATE);
  if (gw && loaded(gw)) {
    const g = copy(gw, (n, x, y, z) => !(z > 2.6 && z < 3.4 && y < 7.4 && ARCH.some(([c, w]) => Math.abs(x - c) < w / 2 + 0.2) && /door|dark|gold/.test(n)));
    g.position.copy(gw.position);
    g.rotation.copy(gw.rotation);
    g.name = "real:gwanghwamun";
    const leaves: Leaf[] = [];
    for (const [c, w, h] of ARCH) for (const s of [-1, 1]) leaves.push({ x: c + s * (w / 2 - 0.16), y: 0.82, z: 2.8 - w / 4, l: w / 2 - 0.1, h });
    g.add(leafMesh(leaves, doorMat));
    out.push({ src: gw, g });
  }
  return out;
}
const worldOf = (f: Frame, lx: number, lz: number, y: number): [number, number, number] => {
  const [x, z] = fromF(f, lx, lz);
  return [x, y, z];
};

interface Leaf {
  x: number;
  y: number;
  z: number;
  l: number;
  h: number;
}
/** 앞뒤로 활짝 젖혀 둔 문짝 (길이가 z 방향) */
function leafMesh(l: Leaf[], mat: THREE.Material) {
  const pos: number[] = [], nor: number[] = [], U: number[] = [], T: number[] = [], idx: number[] = [];
  l.forEach((d, i) => {
    const t = 0.05, a = d.z - d.l / 2, b = d.z + d.l / 2;
    const f = (p: number[][], n: number[], W: number) => {
      const k = pos.length / 3;
      p.forEach((q, j) => {
        pos.push(...q);
        nor.push(...n);
        U.push(j === 1 || j === 2 ? W : 0, j > 1 ? d.h : 0, 6, 0.6);
        T.push(0.13 * i, d.l, d.h, 1);
      });
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    const y0 = d.y, y1 = d.y + d.h;
    f([[d.x + t, y0, b], [d.x + t, y0, a], [d.x + t, y1, a], [d.x + t, y1, b]], [1, 0, 0], d.l);
    f([[d.x - t, y0, a], [d.x - t, y0, b], [d.x - t, y1, b], [d.x - t, y1, a]], [-1, 0, 0], d.l);
    f([[d.x - t, y0, b], [d.x + t, y0, b], [d.x + t, y1, b], [d.x - t, y1, b]], [0, 0, 1], 0);
    f([[d.x + t, y0, a], [d.x - t, y0, a], [d.x - t, y1, a], [d.x + t, y1, a]], [0, 0, -1], 0);
    f([[d.x - t, y1, b], [d.x + t, y1, b], [d.x + t, y1, a], [d.x - t, y1, a]], [0, 1, 0], 0);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("aU", new THREE.Float32BufferAttribute(U, 4));
  g.setAttribute("aT", new THREE.Float32BufferAttribute(T, 4));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  m.name = "door";
  return m;
}

export const GATE = "gwanghwamun";
/** 광화문 모형(양옆 담 포함)이 선 자리: 궁궐 담은 여기까지 이어 붙임 */
export function inGate(roots: THREE.Object3D[], x: number, z: number) {
  const g = child(roots, GATE);
  if (!g) return false;
  const [lx, lz] = toF({ cx: g.position.x, cz: g.position.z, cs: Math.cos(g.rotation.y), sn: -Math.sin(g.rotation.y) }, x, z);
  return Math.abs(lx) < 29.6 && Math.abs(lz) < 12;
}

/** 광화문 홍예 안 바닥과 뒤쪽 디딤돌, 마당의 어도 */
export function palacePads(roots: THREE.Object3D[], halls: RealHall[]): Pad[] {
  const out: Pad[] = [];
  const gw = child(roots, GATE);
  if (gw) {
    const f: Frame = { cx: gw.position.x, cz: gw.position.z, cs: Math.cos(gw.rotation.y), sn: -Math.sin(gw.rotation.y) };
    for (const [c, w] of ARCH) {
      out.push({ ...f, x0: c - w / 2, x1: c + w / 2, z0: -7.6, z1: 7.8, h: 0.86, lay: G.bak });
      out.push({ ...f, x0: c - w / 2, x1: c + w / 2, z0: -8.1, z1: -7.6, h: 0.57, lay: G.bak });
      out.push({ ...f, x0: c - w / 2, x1: c + w / 2, z0: -8.6, z1: -8.1, h: 0.28, lay: G.bak });
    }
  }
  for (const { frame, spec } of halls) {
    if (!spec.yard) continue;
    // 어도: 월대 계단 앞에서 문까지, 가운데가 한 단 높은 세 줄
    const z0 = spec.rail[0][1] + 3, z1 = spec.yard[3] - 1.2;
    out.push({ ...frame, x0: -3.2, x1: 3.2, z0, z1, h: 0.09, lay: G.slab }, { ...frame, x0: -1.1, x1: 1.1, z0, z1, h: 0.15, lay: G.slab });
  }
  return out;
}

/** 낮은 돌바닥(기단·문턱 바닥·어도)을 메시 하나로. 거리 땅과 같은 재질을 씀 */
export function buildPads(f: StreetField, pads: Pad[], heightAt: (x: number, z: number) => number, y0: number, mat: THREE.Material) {
  const pos: number[] = [], nor: number[] = [], A: number[] = [], B: number[] = [], Cc: number[] = [], idx: number[] = [];
  for (const p of pads) {
    const nx = Math.max(1, Math.ceil((p.x1 - p.x0) / 6)), nz = Math.max(1, Math.ceil((p.z1 - p.z0) / 6));
    const v = (lx: number, lz: number, dy: number, n: number[], kind: number, vy: number, sky: number) => {
      const [x, z] = fromF(p, lx, lz);
      pos.push(x, y0 + heightAt(x, z) + dy, z);
      nor.push(n[0] * p.cs - n[2] * p.sn, n[1], n[0] * p.sn + n[2] * p.cs);
      A.push(30, kind === 2 ? vy : 30, 16, sky);
      B.push(0, 0, 0, 0);
      Cc.push(p.lay, p.lay, p.lay, kind);
      return pos.length / 3 - 1;
    };
    const sk = (lx: number, lz: number) => {
      const [x, z] = fromF(p, lx, lz);
      return f.building(x, z) >= 0 || p.h > 0.2 ? 0.75 : 0.2 + 0.8 * f.sky(x, z);
    };
    const g: number[][] = [];
    for (let j = 0; j <= nz; j++)
      g.push(Array.from({ length: nx + 1 }, (_, i) => {
        const lx = p.x0 + ((p.x1 - p.x0) * i) / nx, lz = p.z0 + ((p.z1 - p.z0) * j) / nz;
        return v(lx, lz, p.h, [0, 1, 0], 1, 0, sk(lx, lz));
      }));
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) idx.push(g[j][i], g[j + 1][i], g[j + 1][i + 1], g[j][i], g[j + 1][i + 1], g[j][i + 1]);
    for (const [ax, az, bx, bz, n] of [[p.x0, p.z1, p.x1, p.z1, [0, 0, 1]], [p.x1, p.z0, p.x0, p.z0, [0, 0, -1]], [p.x1, p.z1, p.x1, p.z0, [1, 0, 0]], [p.x0, p.z0, p.x0, p.z1, [-1, 0, 0]]] as [number, number, number, number, number[]][]) {
      const s = sk((ax + bx) / 2 + n[0], (az + bz) / 2 + n[2]);
      const a = v(ax, az, -0.1, n, 2, 0, s), b = v(bx, bz, -0.1, n, 2, 0, s), c = v(bx, bz, p.h, n, 2, 0.12, s), d = v(ax, az, p.h, n, 2, 0.12, s);
      idx.push(a, b, c, a, c, d);
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("aA", new THREE.Float32BufferAttribute(A, 4));
  g.setAttribute("aB", new THREE.Float32BufferAttribute(B, 4));
  g.setAttribute("aC", new THREE.Uint8BufferAttribute(Cc, 4));
  g.setAttribute("aP", new THREE.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, () => [30, 0, 40, 0]).flat(), 4)); // 산책로·모래 없음
  g.setIndex(idx);
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  m.matrixAutoUpdate = false;
  return m;
}
