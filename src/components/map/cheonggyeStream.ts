/**
 * 청계천 — 길보다 4~5m 낮은 실제 물길을 실물 크기로 (디오라마 보기 지도 + 디오라마 창 둘이 같이 씀)
 *
 * 자료 (사진은 모양 참고만, 재질로 쓰지 않음 — 자세한 출처는 docs/cheonggyecheon.md)
 * - 물길 줄기·물가·산책로·옹벽 자리: OpenStreetMap 물·녹지·보행로 윤곽 (public/areas 의 w·g·r) → src/data/cheonggye.json 의 axis
 *   [x, z, 북쪽 옹벽, 남쪽 옹벽, 물 반너비, 북쪽 산책로 가운데, 남쪽 산책로 가운데] (x·z는 기준점 o에서 잰 미터, 나머지는 물길 가운데에서 직각 거리)
 * - 다리 순서·폭·연장·간격, 계단·경사로·징검다리·반차도·패션무대 자리: 서울시설공단 청계천 누리집 안내도·복원다리 소개
 * - 옹벽·산책로·둔치 모양: 같은 누리집 구간별 사진
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import DATA from "@/data/cheonggye.json";
import { fromLocal } from "@/lib/areas";
import { rng } from "./dioramaKit";
import { bandGap, carveGeometry, inBand, makeBand, type Band } from "./carve";
import { cheonggyeMats, flatMats, type CgMats } from "./cheonggyeMats";
import { addBridges } from "./cheonggyeBridges";
import { addPlaza } from "./cheonggyePlaza";

/** 높이 (지도 땅 = 0) */
export const Y = { side: 0.74, path: -3.9, water: -4.3, bed: -4.8 };
/** 물길이 시작하는 폭포 자리 (기준점에서 동쪽 m) */
export const FALL_G = DATA.axis[0][0] as number;
export const BR = DATA.br;

export interface St {
  g: number; // 기준점에서 잰 동서 거리 (구간·시설 자리)
  s: number; // 물길을 따라 잰 거리
  x: number;
  z: number;
  tx: number; // 하류 방향
  tz: number;
  n: number; // 북쪽 옹벽 (음수)
  so: number; // 남쪽 옹벽
  w: number; // 물 반너비
  pn: number;
  ps: number | null;
}

export type MatKey = keyof CgMats["m"];

/** 재질·구간별로 삼각형을 모으는 통 */
export class Lay {
  private m = new Map<string, { key: MatKey; pos: number[]; nor: number[]; uv: number[]; col: number[]; flow: number[] }>();
  constructor(private chunk = 320) {}
  private bin(key: MatKey, s: number) {
    const id = key + "|" + Math.floor(s / this.chunk);
    let b = this.m.get(id);
    if (!b) this.m.set(id, (b = { key, pos: [], nor: [], uv: [], col: [], flow: [] }));
    return b;
  }
  /** 네모 a-b-c-d (둘레 순서). up = 앞면이 향할 쪽. uv·밝기는 꼭짓점마다 */
  quad(key: MatKey, s: number, p: THREE.Vector3[], uv: [number, number][], sh: number[], up: THREE.Vector3, flow?: [number, number][]) {
    const b = this.bin(key, s);
    q1.subVectors(p[2], p[0]);
    q2.subVectors(p[3], p[1]);
    q3.crossVectors(q1, q2).normalize();
    const flip = q3.dot(up) < 0;
    if (flip) q3.negate();
    const ord = flip ? [0, 3, 2, 0, 2, 1] : [0, 1, 2, 0, 2, 3];
    for (const i of ord) {
      b.pos.push(p[i].x, p[i].y, p[i].z);
      b.nor.push(q3.x, q3.y, q3.z);
      b.uv.push(uv[i][0], uv[i][1]);
      b.col.push(sh[i], sh[i], sh[i]);
      if (key === "water") b.flow.push(...(flow?.[i] ?? CALM));
    }
  }
  /** 돌린 상자 (바닥 가운데 x,y,z · 하류 방향 t). l = 하류 방향 길이, d = 가로 너비 */
  box(key: MatKey, s: number, x: number, y: number, z: number, l: number, h: number, d: number, tx: number, tz: number, sh = 1) {
    const V = (a: number, b: number, c: number) => new THREE.Vector3(x + tx * a - tz * c, y + b, z + tz * a + tx * c);
    const L = l / 2, D = d / 2, c4 = [sh, sh, sh, sh];
    const T = new THREE.Vector3(tx, 0, tz), N = new THREE.Vector3(-tz, 0, tx);
    this.quad(key, s, [V(-L, h, -D), V(L, h, -D), V(L, h, D), V(-L, h, D)], [[0, 0], [l, 0], [l, d], [0, d]], c4, UP);
    this.quad(key, s, [V(-L, 0, -D), V(L, 0, -D), V(L, h, -D), V(-L, h, -D)], [[0, 0], [l, 0], [l, h], [0, h]], c4, N.clone().negate());
    this.quad(key, s, [V(-L, 0, D), V(L, 0, D), V(L, h, D), V(-L, h, D)], [[0, 0], [l, 0], [l, h], [0, h]], c4, N);
    this.quad(key, s, [V(-L, 0, -D), V(-L, 0, D), V(-L, h, D), V(-L, h, -D)], [[0, 0], [d, 0], [d, h], [0, h]], c4, T.clone().negate());
    this.quad(key, s, [V(L, 0, -D), V(L, 0, D), V(L, h, D), V(L, h, -D)], [[0, 0], [d, 0], [d, h], [0, h]], c4, T);
  }
  build(mats: CgMats["m"], cut?: (g: THREE.BufferGeometry) => THREE.BufferGeometry): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const b of this.m.values()) {
      let g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(b.uv, 2));
      if (mats[b.key].vertexColors) g.setAttribute("color", new THREE.Float32BufferAttribute(b.col, 3));
      if (b.flow.length) g.setAttribute("aFlow", new THREE.Float32BufferAttribute(b.flow, 2)); // 물 흐름 셰이더 (가운데 정도, 물살)
      if (cut) g = cut(g);
      if (!g.getAttribute("position").count) continue;
      const m = new THREE.Mesh(g, mats[b.key]);
      m.name = b.key;
      m.receiveShadow = true;
      m.castShadow = !NO_CAST.has(b.key);
      if (b.key === "water" || b.key === "fall" || b.key === "foam") m.renderOrder = 1;
      out.push(m);
    }
    return out;
  }
}
const NO_CAST = new Set<MatKey>(["water", "bed", "fall", "foam", "grass", "paveG", "paveR", "gran", "flag", "side", "line", "lineY", "asphalt", "mural", "wish", "strip", "plaza"]);
const CALM: [number, number] = [0.7, 0];
const q1 = new THREE.Vector3(), q2 = new THREE.Vector3(), q3 = new THREE.Vector3();
export const UP = new THREE.Vector3(0, 1, 0);

/** 인스턴스(바위·풀·나무)를 구간별로 모음 */
export class Scatter {
  private m = new Map<string, { key: string; mats: THREE.Matrix4[]; cols: THREE.Color[] }>();
  constructor(private chunk = 160) {}
  add(key: string, s: number, m: THREE.Matrix4, c: THREE.Color) {
    const id = key + "|" + Math.floor(s / this.chunk);
    let b = this.m.get(id);
    if (!b) this.m.set(id, (b = { key, mats: [], cols: [] }));
    b.mats.push(m.clone());
    b.cols.push(c.clone());
  }
  build(defs: Record<string, { geo: THREE.BufferGeometry; mat: THREE.Material; cast?: boolean; tag?: string }>): THREE.InstancedMesh[] {
    const out: THREE.InstancedMesh[] = [];
    for (const b of this.m.values()) {
      const d = defs[b.key];
      if (!d) continue;
      const im = new THREE.InstancedMesh(d.geo, d.mat, b.mats.length);
      b.mats.forEach((m, i) => im.setMatrixAt(i, m));
      b.cols.forEach((c, i) => im.setColorAt(i, c));
      im.castShadow = !!d.cast;
      im.receiveShadow = true;
      im.name = b.key;
      im.userData.far = d.tag ?? "";
      im.computeBoundingSphere();
      out.push(im);
    }
    return out;
  }
}

const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** 축 표를 g 자리에서 부드럽게 읽음 → [z, n, so, w, pn, ps] */
export function axisAt(g: number): [number, number, number, number, number, number | null] {
  const A = DATA.axis as (number | null)[][];
  const g0 = A[0][0] as number, d = (A[1][0] as number) - g0;
  const f = Math.max(0, Math.min(A.length - 1.0001, (g - g0) / d)), i = Math.floor(f), t = f - i;
  const R = (k: number) => A[Math.max(0, Math.min(A.length - 1, k))];
  const v = (c: number) => cr(R(i - 1)[c] as number, R(i)[c] as number, R(i + 1)[c] as number, R(i + 2)[c] as number, t);
  let z = v(1);
  if (g < g0) z += (((A[2][1] as number) - (A[0][1] as number)) / (2 * d)) * (g - g0); // 광장 쪽은 곧게 늘임
  const a = R(i)[6], b = R(i + 1)[6];
  return [z, v(2), v(3), v(4), v(5), a === null || b === null ? null : a + (b - a) * t];
}

export type ToXZ = (lat: number, lon: number) => [number, number];

/** 기준점 미터 좌표(g, z) → 지역 좌표 */
export function mapper(toXZ: ToXZ) {
  const O = DATA.o as [number, number];
  return (g: number, z: number): [number, number] => {
    const [la, lo] = fromLocal(g, z, O);
    return toXZ(la, lo);
  };
}

export class Frame {
  constructor(private map: (g: number, z: number) => [number, number]) {}
  at(g: number, s = 0): St {
    const a = axisAt(g), e = 1.5;
    const p = this.map(g, a[0]), p0 = this.map(g - e, axisAt(g - e)[0]), p1 = this.map(g + e, axisAt(g + e)[0]);
    const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
    return { g, s, x: p[0], z: p[1], tx: (p1[0] - p0[0]) / l, tz: (p1[1] - p0[1]) / l, n: a[1], so: a[2], w: a[3], pn: a[4], ps: a[5] };
  }
}
/** 물길 가운데에서 직각으로 off(남쪽 +), 하류로 a 만큼 옮긴 자리 */
export const pt = (t: St, off: number, y: number, a = 0) => new THREE.Vector3(t.x - t.tz * off + t.tx * a, y, t.z + t.tx * off + t.tz * a);

const ss = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export interface CgStream {
  group: THREE.Group;
  /** 납작한 바닥 메시들에서 물길 자리를 도려냄 */
  carve(objs: THREE.Object3D[], skip?: (THREE.Object3D | null | undefined)[], wide?: (THREE.Object3D | null | undefined)[]): void;
  /** 물길 안 (옹벽 안쪽, 다리 아래 포함) */
  inside(x: number, z: number, pad?: number): boolean;
  /** 옹벽 윗선까지 거리 (물길 안쪽이 음수) — 걸어보기 땅을 물길 자리에서 끊을 때 */
  gap(x: number, z: number): number;
  /** 걷기: 물길 안인데 다리 위가 아니면 막음 */
  blocks(x: number, z: number): boolean;
  /** 다리 밑 (축제 등불이 다리를 뚫지 않게) */
  under(x: number, z: number): boolean;
  /** 걷는 사람이 딛는 높이: 다리·옹벽 옆 보도·광장·물가 산책로. 물길과 상관없는 곳이면 null */
  floorY(x: number, z: number): number | null;
  /** 물길 안이면 물 높이, 아니면 null */
  waterY(x: number, z: number): number | null;
  /** 지도 건물을 지울 자리 (다리 위에 겹친 것) */
  clears: { x: number; z: number; r: number }[];
  update(t: number, viewH: number): void;
  setNight(n: boolean): void;
  ready: Promise<void>;
  frame: Frame;
  /** 도려낸 자리 (걸어보기 거리 땅도 같은 자리를 비움) */
  band: Band;
}

export interface CgOpt {
  toXZ: ToXZ;
  /** 지역 반너비·반깊이 (창에서는 자를 네모) */
  hw: number;
  hd: number;
  /** 창에서 볼 구간 [서, 동] (기준점 m) — 없으면 지역 안 전부 */
  range?: [number, number];
  night: boolean;
  /** 찻길 색 */
  road?: THREE.ColorRepresentation;
  /** 디오라마 창처럼 가까이서 볼 때 바위를 더 곱게 */
  fine?: boolean;
  /** 만화풍·동화 애니 화풍: 무늬 없이 색만 */
  flat?: boolean;
  /** 양 끝을 막지 않음 (디오라마 창: 단면이 보이게) */
  open?: boolean;
  wake?: () => void;
}

const RAMP = 52, STAIR = 10.5, HP = 1.6, HS = 1.15;
const MURAL: [number, number] = [-334, -142]; // 도자벽화 192m, 장통교 둘레 북쪽 벽
const WISH: [number, number] = [3240, 3290];
const STAGE: [number, number] = [1802, 1866]; // 수상패션무대 계단 객석
const inR = (g: number, r: [number, number], pad = 0) => g > r[0] - pad && g < r[1] + pad;

/** 산책로 포장: 사진에서 본 구간 색 */
const paveOf = (g: number): MatKey => (g < -560 ? "gran" : inR(g, [-440, 0]) || inR(g, [170, 300]) || inR(g, [840, 1060]) ? "paveR" : "paveG");

export function buildCheonggye(o: CgOpt): CgStream | null {
  const fr = new Frame(mapper(o.toXZ));
  const A = DATA.axis as (number | null)[][];
  const g0 = Math.max(FALL_G, o.range?.[0] ?? -Infinity), g1 = Math.min(A[A.length - 1][0] as number, o.range?.[1] ?? Infinity);
  // ── 구간 마디: 이 지역 안에 드는 곳만 (끝은 조금 넘겨 지은 뒤 경계에서 자름)
  const st: St[] = [];
  let s = 0;
  // 고른 간격 + 징검다리 둘레는 촘촘히 (물살이 또렷하게)
  const gs = new Set<number>();
  for (let g = g0; g <= g1 + 1e-6; g += g < -560 ? 2.5 : 5) gs.add(g);
  // 계단·경사로 어귀의 난간벽이 마디 간격 때문에 막히지 않게 양 끝에 마디를 둠
  for (const x of [...[...(DATA.stairs as [number, number][]), ...(DATA.ramps as [number, number][])].map((w) => w[0]), FALL_G + 3]) for (const d of [-1.6, 0.4]) if (x + d > g0 && x + d < g1) gs.add(x + d);
  for (const x of [...(DATA.steps as number[]), -544]) for (const d of [-1.6, 0.4, 2.5, 8]) if (x + d > g0 && x + d < g1) gs.add(x + d);
  for (const g of [...gs].sort((a, b) => a - b)) {
    const q = fr.at(g);
    if (Math.abs(q.x) < o.hw + 9 && Math.abs(q.z) < o.hd + 4) {
      const p = st[st.length - 1];
      if (p) s += Math.hypot(q.x - p.x, q.z - p.z);
      q.s = s;
      st.push(q);
    } else if (st.length) break;
  }
  if (st.length < 4) return null;
  const gA = st[0].g, gB = st[st.length - 1].g;
  const has = (g: number, pad = 0) => g > gA - pad && g < gB + pad;

  const cg = o.flat ? flatMats() : cheonggyeMats((globalThis as { __cgPlain?: string }).__cgPlain); // 시험용: 셰이더 넣고 뺀 화면 비교
  const lay = new Lay(), sc = new Scatter(), group = new THREE.Group();
  group.name = "cheonggye";
  const R = rng(20051001);
  const brs = BR.filter((b) => has(b.x, b.w / 2));
  /** 다리 밑 그늘 */
  const shade = (g: number, off = 0) => {
    let k = 1;
    for (const b of brs) {
      const d = Math.abs(g - (b.x + b.k * off)) - b.w / 2;
      if (d < 3) k = Math.min(k, 1 - 0.42 * (1 - ss(-2.5, 3, d)));
    }
    return k;
  };
  const onDeck = (g: number, off: number, pad = 0) => brs.some((b) => Math.abs(g - (b.x + b.k * off)) < b.w / 2 + pad);

  // ── 계단·경사로가 놓인 곳은 가운데 둔치 없이 옹벽에 붙임
  type Way = { g: number; side: number; len: number; stair: boolean };
  const ways: Way[] = [
    ...(DATA.stairs as [number, number][]).map(([g, side]) => ({ g, side, len: STAIR, stair: true })),
    ...(DATA.ramps as [number, number][]).map(([g, side]) => ({ g, side, len: RAMP, stair: false })),
    { g: FALL_G + 3, side: 1, len: RAMP - 6, stair: false }, // 폭포 옆 남쪽 경사로 (모전교 앞에서 산책로로 나가는 틈을 둠)
  ].filter((w) => has(w.g) && has(w.g + w.len + 3));
  const openAt = (g: number, side: number) => ways.some((w) => w.side === side && g > w.g - 1.2 && g < w.g + w.len + 3);
  const mouth = (g: number, side: number) => ways.some((w) => w.side === side && g > w.g - 1.6 && g < w.g + 0.4);

  /** 한쪽(북 -1 · 남 +1)의 단면: 물길 가운데에서 잰 거리들 */
  const prof = (t: St, side: number) => {
    const E = side < 0 ? -t.n : t.so;
    const p = side < 0 ? -t.pn : t.ps;
    if (p === null) return { E, po: E, pi: E, path: false };
    const h = side < 0 ? HP : HS;
    let pi = Math.max(t.w + 0.2, p - h);
    let po = Math.max(p + h, pi + 1.4);
    if (po > E) {
      po = E;
      pi = Math.min(pi, E - 1.4);
    }
    return { E, po, pi, path: true };
  };
  type Cfg = { ter: boolean; strip: number; yT: number };
  const cfg = (g: number, side: number, t: St): Cfg => {
    const q = prof(t, side);
    if (!q.path) return { ter: false, strip: 0, yT: -2.6 };
    const strip = side < 0 && inR(g, MURAL) ? 1.9 : 0;
    const wide = g < -782 || openAt(g, side) || (side > 0 && inR(g, STAGE, 2)) || (g > -650 && g < -585);
    return { ter: !wide && q.E - q.po - strip > 0.9, strip, yT: strip ? -1.0 : inR(g, WISH) ? -1.5 : g < -650 ? -2.9 : -2.2 };
  };

  type End = (t: St) => [number, number];
  const lane = (key: MatKey, a: End, b: End, face: [number, number], side: number, op: { keep?: (g: number, t: St) => boolean; sa?: number; sb?: number; uv?: (t: St, k: 0 | 1) => [number, number] } = {}) => {
    for (let i = 0; i + 1 < st.length; i++) {
      const p = st[i], q = st[i + 1], gm = (p.g + q.g) / 2;
      if (op.keep && !op.keep(gm, p)) continue;
      const a0 = a(p), b0 = b(p), a1 = a(q), b1 = b(q);
      const vert = Math.abs(a0[1] - b0[1]) > Math.abs(a0[0] - b0[0]);
      const uv = op.uv ?? ((t: St, k: 0 | 1): [number, number] => (vert ? [t.s, (k ? b(t) : a(t))[1]] : [t.s, (k ? b(t) : a(t))[0]]));
      const f0 = shade(p.g, side * a0[0]), f1 = shade(q.g, side * a1[0]), sa = op.sa ?? 1, sb = op.sb ?? 1;
      const up = new THREE.Vector3(-p.tz * side * face[0], face[1], p.tx * side * face[0]);
      lay.quad(key, p.s, [pt(p, side * a0[0], a0[1]), pt(q, side * a1[0], a1[1]), pt(q, side * b1[0], b1[1]), pt(p, side * b0[0], b0[1])], [uv(p, 0), uv(q, 0), uv(q, 1), uv(p, 1)], [f0 * sa, f1 * sa, f1 * sb, f0 * sb], up);
    }
  };

  const IN: [number, number] = [-1, 0], OUT: [number, number] = [1, 0], TOP: [number, number] = [0, 1];
  for (const side of [-1, 1]) {
    const P = (t: St) => prof(t, side), C = (g: number, t: St) => cfg(g, side, t);
    const ter = (g: number, t: St) => C(g, t).ter;
    const free = (g: number, t: St) => !onDeck(g, side * P(t).E);
    const rim = (g: number, t: St) => free(g, t) && !mouth(g, side);
    // 옹벽 위 보도와 갓돌
    lane("side", (t) => [P(t).E + 2.5, Y.side], (t) => [P(t).E + 0.4, Y.side], TOP, side, { keep: free });
    lane("cap", (t) => [P(t).E + 2.5, Y.side], (t) => [P(t).E + 2.5, 0.3], OUT, side, { keep: free });
    lane("cap", (t) => [P(t).E + 0.4, 0.98], (t) => [P(t).E - 0.1, 0.98], TOP, side, { keep: rim });
    lane("cap", (t) => [P(t).E - 0.1, 0.98], (t) => [P(t).E - 0.1, 0.62], IN, side, { keep: rim });
    lane("cap", (t) => [P(t).E + 0.4, 0.98], (t) => [P(t).E + 0.4, 0.7], OUT, side, { keep: rim });
    // 위 옹벽
    lane("wallU", (t) => [P(t).E, 0.66], (t) => [P(t).E, C(t.g, t).ter ? C(t.g, t).yT + 0.35 : Y.path], IN, side, { keep: ter, sb: 0.8 });
    lane("wallU", (t) => [P(t).E, 0.66], (t) => [P(t).E, P(t).path ? Y.path : -2.7], IN, side, { keep: (g, t) => !ter(g, t), sb: 0.74 });
    // 가운데 둔치 + 산책로 옆 낮은 옹벽
    const sp = (t: St) => C(t.g, t).strip, yT = (t: St) => C(t.g, t).yT;
    lane("grass", (t) => [P(t).E, yT(t) + 0.45], (t) => [P(t).po + sp(t) + 0.3, yT(t)], TOP, side, { keep: ter, sa: 0.78 });
    lane("cap", (t) => [P(t).po + sp(t) + 0.34, yT(t) + 0.1], (t) => [P(t).po + sp(t) - 0.06, yT(t) + 0.1], TOP, side, { keep: ter });
    lane("cap", (t) => [P(t).po + sp(t) - 0.06, yT(t) + 0.1], (t) => [P(t).po + sp(t) - 0.06, yT(t) - 0.1], IN, side, { keep: ter });
    lane("wallL", (t) => [P(t).po + sp(t), yT(t) - 0.08], (t) => [P(t).po + sp(t), Y.path], IN, side, { keep: ter, sb: 0.8 });
    // 벽화 앞 풀 띠
    if (side < 0) {
      const mu = (g: number, t: St) => ter(g, t) && inR(g, MURAL);
      lane("grass", (t) => [P(t).po + sp(t), Y.path + 0.14], (t) => [P(t).po + 0.16, Y.path + 0.14], TOP, side, { keep: mu });
      lane("cap", (t) => [P(t).po + 0.18, Y.path + 0.18], (t) => [P(t).po, Y.path + 0.18], TOP, side, { keep: mu });
      lane("cap", (t) => [P(t).po, Y.path + 0.18], (t) => [P(t).po, Y.path], IN, side, { keep: mu });
      lane("mural", (t) => [P(t).po + sp(t) - 0.05, Y.path + 2.75], (t) => [P(t).po + sp(t) - 0.05, Y.path + 0.35], IN, side, { keep: mu, uv: (t, k) => [t.s / 24, k ? 0 : 1] });
    }
    lane("wish", (t) => [P(t).po - 0.04, Y.path + 2.3], (t) => [P(t).po - 0.04, Y.path + 0.1], IN, side, { keep: (g, t) => inR(g, WISH) && ter(g, t), uv: (t, k) => [t.s / 8, k ? 0 : 1] });
    // 산책로
    const pv = (k: MatKey) => (g: number, t: St) => P(t).path && paveOf(g) === k;
    for (const k of ["gran", "paveR", "paveG"] as MatKey[]) {
      lane(k, (t) => [P(t).po, Y.path], (t) => [P(t).pi, Y.path], TOP, side, { keep: pv(k), sa: 0.9 });
      lane(k, (t) => [P(t).E, Y.path], (t) => [P(t).po, Y.path], TOP, side, { keep: (g, t) => pv(k)(g, t) && !ter(g, t) && P(t).E - P(t).po > 0.02, sa: 0.78 });
    }
    // 폭포 아래 굽이진 화강석 단 (모전교 둘레)
    const wav = (t: St, k: number) => {
      const room = Math.max(0.3, P(t).pi - t.w);
      return t.w + room * (0.36 + 0.34 * Math.sin((t.g + 830) / 7.5 + side * 1.1 + k * 0.7)) + k * 0.9;
    };
    const plz = (g: number, t: St) => g < -700 && P(t).path;
    lane("gran", (t) => [P(t).pi, Y.path], (t) => [Math.min(P(t).pi, wav(t, 1)), Y.path], TOP, side, { keep: plz });
    lane("strip", (t) => [Math.min(P(t).pi, wav(t, 1)), Y.path], (t) => [Math.min(P(t).pi, wav(t, 1)), Y.path - 0.12], IN, side, { keep: plz });
    lane("cap", (t) => [Math.min(P(t).pi, wav(t, 1)), Y.path - 0.12], (t) => [Math.min(P(t).pi, wav(t, 1)), Y.path - 0.24], IN, side, { keep: plz, sa: 0.8, sb: 0.7 });
    lane("gran", (t) => [Math.min(P(t).pi, wav(t, 1)), Y.path - 0.24], (t) => [wav(t, 0), Y.path - 0.24], TOP, side, { keep: plz, sa: 0.86 });
    lane("cap", (t) => [wav(t, 0), Y.path - 0.24], (t) => [wav(t, 0), Y.bed], IN, side, { keep: plz, sa: 0.8, sb: 0.45 });
    // 물가 경계석 + 둔치(풀·바위) 또는 바로 물
    const nat = (g: number, t: St) => g >= -700 && P(t).path;
    lane("cap", (t) => [P(t).pi, Y.path + 0.09], (t) => [P(t).pi - 0.38, Y.path + 0.09], TOP, side, { keep: nat });
    lane("cap", (t) => [P(t).pi, Y.path + 0.09], (t) => [P(t).pi, Y.path], OUT, side, { keep: nat });
    lane("strip", (t) => [P(t).pi - 0.385, Y.path + 0.02], (t) => [P(t).pi - 0.385, Y.path - 0.07], IN, side, { keep: nat });
    const bk = (g: number, t: St) => nat(g, t) && P(t).pi - 0.4 - t.w > 0.7;
    const mid = (t: St) => (P(t).pi - 0.4) * 0.45 + t.w * 0.55;
    const flagZ = (g: number) => g < -560;
    for (const k of ["flag", "grass"] as MatKey[]) {
      const kk = (g: number, t: St) => bk(g, t) && (k === "flag") === flagZ(g);
      lane(k, (t) => [P(t).pi - 0.38, Y.path + (k === "flag" ? 0 : 0.03)], (t) => [mid(t), Y.path - (k === "flag" ? 0.12 : 0.02)], TOP, side, { keep: kk });
      lane(k, (t) => [mid(t), Y.path - (k === "flag" ? 0.12 : 0.02)], (t) => [t.w - 0.5, Y.bed + 0.2], TOP, side, { keep: kk, sb: 0.7 });
    }
    lane("cap", (t) => [P(t).pi - 0.38, Y.path + 0.09], (t) => [P(t).pi - 0.38, Y.bed], IN, side, { keep: (g, t) => nat(g, t) && !bk(g, t), sb: 0.55 });
    // 산책로 없는 남쪽 하류: 옹벽 밑부터 풀·바위 비탈
    const bare = (g: number, t: St) => !P(t).path;
    lane("grass", (t) => [P(t).E, -2.7], (t) => [(P(t).E + t.w) / 2, -3.45], TOP, side, { keep: bare, sa: 0.8 });
    lane("grass", (t) => [(P(t).E + t.w) / 2, -3.45], (t) => [t.w - 0.5, Y.bed + 0.2], TOP, side, { keep: bare, sb: 0.7 });
    // 옹벽 위 난간
    const rv = (t: St, k: 0 | 1): [number, number] => [t.s / 2, k ? 0 : 1];
    lane("railW", (t) => [P(t).E + 0.15, 2.05], (t) => [P(t).E + 0.15, 0.98], IN, side, { keep: (g, t) => g < -590 && rim(g, t), uv: rv });
    lane("railG", (t) => [P(t).E + 0.15, 2.05], (t) => [P(t).E + 0.15, 0.98], IN, side, { keep: (g, t) => g >= -590 && rim(g, t), uv: rv });
    // 가운데 둔치가 끊기는 곳 마구리
    for (let i = 1; i + 1 < st.length; i++) {
      const t = st[i], a = ter((st[i - 1].g + t.g) / 2, st[i - 1]), b = ter((t.g + st[i + 1].g) / 2, t);
      if (a === b) continue;
      const q = P(t), y = (a ? C(st[i - 1].g, st[i - 1]) : C(st[i + 1].g, st[i + 1])).yT, ed = q.po;
      const f = shade(t.g);
      lay.quad("wallL", t.s, [pt(t, side * q.E, y + 0.4), pt(t, side * ed, y + 0.1), pt(t, side * ed, Y.path), pt(t, side * q.E, Y.path)], [[q.E, y + 0.4], [ed, y + 0.1], [ed, Y.path], [q.E, Y.path]], [f, f, f * 0.8, f * 0.8], new THREE.Vector3(t.tx * (a ? 1 : -1), 0, t.tz * (a ? 1 : -1)));
    }
  }
  // ── 물 바닥과 물
  lane("bed", (t) => [-t.w - 0.9, Y.bed + 0.1], () => [0, Y.bed], TOP, 1, { keep: (g) => g >= -560 });
  lane("bed", () => [0, Y.bed], (t) => [t.w + 0.9, Y.bed + 0.1], TOP, 1, { keep: (g) => g >= -560 });
  lane("flag", (t) => [-t.w - 0.9, Y.bed + 0.16], (t) => [t.w + 0.9, Y.bed + 0.16], TOP, 1, { keep: (g) => g < -560, sa: 0.72, sb: 0.72 });
  const wx = (t: St) => t.w + (t.g < -700 ? 2.2 : 0.35);
  // 물살: 징검다리·세월교 바로 아래, 물길이 좁아지는 곳
  const weirs = [...(DATA.steps as number[]), -544];
  const rip = (g: number) => weirs.reduce((k, x) => Math.max(k, g > x - 1.6 ? Math.exp(-Math.max(0, g - x) / 5.5) * ss(-1.6, 0.4, g - x) : 0), 0);
  for (let i = 0; i + 1 < st.length; i++) {
    const p = st[i], q = st[i + 1], u = [-1, -0.62, 0, 0.62, 1], e = [0, 0.6, 1, 0.6, 0], rp = rip(p.g), rq = rip(q.g);
    for (let k = 0; k < 4; k++) {
      const a0 = wx(p) * u[k], a1 = wx(p) * u[k + 1], b0 = wx(q) * u[k], b1 = wx(q) * u[k + 1];
      lay.quad("water", p.s, [pt(p, a0, Y.water), pt(q, b0, Y.water), pt(q, b1, Y.water), pt(p, a1, Y.water)], [[p.s, a0], [q.s, b0], [q.s, b1], [p.s, a1]], [1, 1, 1, 1], UP, [[e[k], rp], [e[k], rq], [e[k + 1], rq], [e[k + 1], rp]]);
    }
  }

  // ── 계단·경사로
  for (const w of ways) {
    const top = fr.at(w.g);
    const e = (g: number) => {
      const t = fr.at(g);
      return { t, E: w.side < 0 ? -t.n : t.so };
    };
    const wd = w.stair ? 1.7 : 1.9, N = w.stair ? 27 : 13;
    const sAt = st.reduce((b, q) => (Math.abs(q.g - w.g) < Math.abs(b.g - w.g) ? q : b), st[0]).s;
    const y0 = Y.side, H = y0 - Y.path;
    const a = e(w.g - 1.2), b0 = e(w.g);
    // 계단참 (보도에서 들어오는 자리)
    lay.quad("cap", sAt, [pt(a.t, w.side * (a.E + 0.5), y0), pt(b0.t, w.side * (b0.E + 0.5), y0), pt(b0.t, w.side * (b0.E - wd), y0), pt(a.t, w.side * (a.E - wd), y0)], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1, 1], UP);
    lay.quad("wallU", sAt, [pt(a.t, w.side * (a.E - wd), y0), pt(b0.t, w.side * (b0.E - wd), y0), pt(b0.t, w.side * (b0.E - wd), Y.path), pt(a.t, w.side * (a.E - wd), Y.path)], [[0, y0], [1.2, y0], [1.2, Y.path], [0, Y.path]], [1, 1, 0.8, 0.8], new THREE.Vector3(top.tz * w.side, 0, -top.tx * w.side));
    lay.quad("wallU", sAt, [pt(a.t, w.side * a.E, y0), pt(a.t, w.side * (a.E - wd), y0), pt(a.t, w.side * (a.E - wd), Y.path), pt(a.t, w.side * a.E, Y.path)], [[0, y0], [wd, y0], [wd, Y.path], [0, Y.path]], [1, 1, 0.8, 0.8], new THREE.Vector3(-top.tx, 0, -top.tz));
    for (let i = 0; i < N; i++) {
      const p = e(w.g + (w.len * i) / N), q = e(w.g + (w.len * (i + 1)) / N);
      const ya = y0 - (H * i) / N, yb = y0 - (H * (i + 1)) / N, yt = w.stair ? yb : ya;
      const so = w.side * (p.E - 0.02), si = w.side * (p.E - wd), so1 = w.side * (q.E - 0.02), si1 = w.side * (q.E - wd);
      const f = 0.96 - (i % 2) * 0.05;
      if (w.stair) lay.quad("cap", sAt, [pt(p.t, so, ya), pt(p.t, si, ya), pt(p.t, si, yb), pt(p.t, so, yb)], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.72, 0.72, 0.72, 0.72], new THREE.Vector3(top.tx, 0, top.tz));
      lay.quad(w.stair ? "cap" : "side", sAt, [pt(p.t, so, yt), pt(q.t, so1, yb), pt(q.t, si1, yb), pt(p.t, si, yt)], [[p.t.g, 0], [q.t.g, 0], [q.t.g, wd], [p.t.g, wd]], [f, f, f, f], UP);
      lay.quad("wallU", sAt, [pt(p.t, si, yt), pt(q.t, si1, yb), pt(q.t, si1, Y.path), pt(p.t, si, Y.path)], [[p.t.g, yt], [q.t.g, yb], [q.t.g, Y.path], [p.t.g, Y.path]], [0.98, 0.98, 0.82, 0.82], new THREE.Vector3(top.tz * w.side, 0, -top.tx * w.side));
      const u0 = (w.len * i) / N / 2, u1 = (w.len * (i + 1)) / N / 2;
      lay.quad("railS", sAt, [pt(p.t, si, ya + 1), pt(q.t, si1, yb + 1), pt(q.t, si1, yb), pt(p.t, si, ya)], [[u0, 1], [u1, 1], [u1, 0], [u0, 0]], [1, 1, 1, 1], new THREE.Vector3(top.tz * w.side, 0, -top.tx * w.side));
    }
  }

  // ── 수상패션무대: 남쪽 계단 객석 + 물 위 무대
  if (has(STAGE[0]) && has(STAGE[1])) {
    for (let i = 0; i < 8; i++)
      for (let g = STAGE[0]; g < STAGE[1] - 0.1; g += 8) {
        const p = fr.at(g), q = fr.at(Math.min(STAGE[1], g + 8)), pr = prof(p, 1), qr = prof(q, 1);
        const n = 8, y = Y.path + ((n - i) / n) * 2.9, yn = Y.path + ((n - i - 1) / n) * 2.9;
        const o0 = pr.E - ((pr.E - pr.po) * i) / n, o1 = pr.E - ((pr.E - pr.po) * (i + 1)) / n, r0 = qr.E - ((qr.E - qr.po) * i) / n, r1 = qr.E - ((qr.E - qr.po) * (i + 1)) / n;
        const sA = st[0].s + (g - gA);
        lay.quad("seat", sA, [pt(p, o0, y), pt(q, r0, y), pt(q, r1, y), pt(p, o1, y)], [[g, o0], [g + 8, r0], [g + 8, r1], [g, o1]], [1.12, 1.12, 1.12, 1.12], UP);
        lay.quad("cap", sA, [pt(p, o1, y), pt(q, r1, y), pt(q, r1, yn), pt(p, o1, yn)], [[g, 0], [g + 8, 0], [g + 8, 1], [g, 1]], [0.82, 0.82, 0.76, 0.76], new THREE.Vector3(p.tz, 0, -p.tx));
      }
    const m = fr.at((STAGE[0] + STAGE[1]) / 2);
    const c = pt(m, 0.4, 0);
    lay.box("cap", m.g - gA, c.x, Y.water - 0.4, c.z, 13, 0.75, 6.4, m.tx, m.tz);
    lay.box("seat", m.g - gA, c.x, Y.water + 0.35, c.z, 12.6, 0.06, 6, m.tx, m.tz, 1.1);
  }

  // ── 징검다리와 제1세월교
  for (const g of DATA.steps as number[]) {
    if (!has(g)) continue;
    // 양쪽 산책로 가장자리까지 건너갈 수 있게 (물길 폭만 놓으면 한두 걸음이 빔). 물가 풀밭 위의 돌은 풀보다 조금 높게
    const t = fr.at(g), a0 = Math.max(t.w + 0.3, prof(t, -1).pi - 0.55), a1 = Math.max(t.w + 0.3, prof(t, 1).pi - 0.55), k = Math.round((a0 + a1) / 1.05);
    for (let i = 0; i <= k; i++) {
      const off = -a0 + ((a0 + a1) * i) / k, p = pt(t, off, 0, (R() - 0.5) * 0.2), a = (R() - 0.5) * 0.14;
      lay.box("step", t.g - gA, p.x, Y.bed, p.z, 0.95 + R() * 0.2, Y.path - Y.bed - (Math.abs(off) > t.w ? -0.02 : 0.06) + R() * 0.05, 0.66 + R() * 0.12, t.tx * Math.cos(a) - t.tz * Math.sin(a), t.tz * Math.cos(a) + t.tx * Math.sin(a));
    }
  }
  if (has(-544)) {
    const t = fr.at(-544), q = pt(t, 0, 0);
    lay.box("cap", t.g - gA, q.x, Y.water - 0.12, q.z, 2.6, 0.42, t.w * 2 + 2.4, t.tx, t.tz);
  }

  // ── 바위·풀·나무
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), E3 = new THREE.Euler(), CL = new THREE.Color();
  const put = (key: string, t: St, off: number, y: number, a: number, sx: number, sy: number, sz: number, ry: number, col: THREE.Color, tilt = 0) => {
    if (cg.flat && (key === "reed" || key === "bush")) return;
    const p = pt(t, off, y, a);
    if (Math.abs(p.x) > o.hw - 0.5 || Math.abs(p.z) > o.hd - 0.5) return; // 지역 밖
    M.compose(p, Q.setFromEuler(E3.set(tilt, ry, tilt * 0.6)), S3.set(sx, sy, sz));
    sc.add(key, t.s, M, col);
  };
  for (let i = 0; i + 1 < st.length; i++) {
    const t = st[i], L = st[i + 1].s - t.s, gm = t.g + (st[i + 1].g - t.g) / 2;
    const under = shade(gm) < 0.75;
    for (const side of [-1, 1]) {
      const q = prof(t, side), c = cfg(gm, side, t);
      const natural = gm > -560 && !(side > 0 && inR(gm, STAGE, 3));
      const inner = q.path ? q.pi - 0.4 : q.E - 0.6, room = inner - t.w;
      if (natural && room > 0.7) {
        // 물가 바위: 남쪽이 더 굵고 두 줄 (사진)
        for (let a = R() * 0.6; a < L; a += 0.85 + R() * 0.7) {
          const rows = side > 0 || room > 3 ? 2 : 1;
          for (let k = 0; k < rows; k++) {
            if (k && R() < 0.35) continue;
            const z = 0.42 + R() * 0.5 + (k ? 0.12 : 0), off = t.w - 0.25 + R() * 0.45 + k * (0.75 + R() * 0.5);
            if (off > inner) continue;
            const l = 0.17 + R() * R() * 0.3; // 바랜 화강암빛 (선형 색)
            put("rock", t, side * off, Y.water + 0.02 + k * 0.22, a, z * (1 + R() * 0.5), z * (0.6 + R() * 0.35), z, R() * 6.3, CL.setRGB(l * 0.98, l * 0.96, l * 0.9), (R() - 0.5) * 0.5);
          }
        }
        if (!under)
          for (let a = R() * 0.5; a < L; a += 0.62) {
            const n = Math.max(1, Math.round(room * 0.75));
            for (let k = 0; k < n; k++) {
              if (R() < 0.25) continue;
              const f = R(), off = t.w + 0.35 + f * Math.max(0.1, room - 0.6), z = 0.6 + R() * 0.75, l = 0.82 + R() * 0.32;
              const y = q.path ? Y.path - 0.3 + f * 0.25 : Y.path - 0.45 + f * 1.4;
              put("reed", t, side * off, y, a + R() * 0.5, z, z * (0.85 + R() * 0.5), z, R() * 3.1, CL.setRGB(l, l * (0.96 + R() * 0.06), l * 0.95));
            }
          }
      }
      if (c.ter && !under) {
        // 가운데 둔치 관목·풀 + 옹벽 타고 내리는 덩굴
        const w0 = q.po + c.strip + 0.7, w1 = q.E - 0.4;
        for (let a = R(); a < L; a += 1.25) {
          const l = 0.78 + R() * 0.4, z = 0.75 + R() * 0.55;
          put("bush", t, side * (w1 - R() * Math.min(1.2, w1 - w0)), c.yT + 0.2, a, z * 1.25, z, z * 1.25, R() * 3, CL.setRGB(l, l, l * 0.94));
          if (w1 - w0 > 1.4)
            for (let k = 0; k < Math.min(5, (w1 - w0) * 0.9); k++) {
              const z2 = 0.5 + R() * 0.55, l2 = 0.85 + R() * 0.3;
              put("reed", t, side * (w0 + R() * (w1 - w0 - 0.5)), c.yT + 0.02, a + R(), z2, z2 * 0.9, z2, R() * 3, CL.setRGB(l2, l2, l2));
            }
        }
      }
      if (!onDeck(gm, side * q.E, 1) && !mouth(gm, side) && gm > -590)
        for (let a = R() * 2; a < L; a += 1.7) {
          const l = 0.74 + R() * 0.36, z = 0.5 + R() * 0.32;
          put("bush", t, side * (q.E - 0.12), 0.42, a, z * 1.5, z * 1.1, z, 0.1 * R(), CL.setRGB(l, l, l * 0.92));
        }
    }
  }
  // 길가 나무 (보도 위 8m 간격)
  for (const side of [-1, 1])
    for (let g = Math.ceil(gA / 8) * 8; g < gB; g += 8) {
      const t = fr.at(g), q = prof(t, side);
      if (onDeck(g, side * q.E, 5) || mouth(g + 1, side) || mouth(g - 1, side)) continue;
      t.s = st.reduce((b, k) => (Math.abs(k.g - g) < Math.abs(b.g - g) ? k : b), st[0]).s;
      const z = 0.86 + R() * 0.32, l = 0.82 + R() * 0.3;
      if (Math.abs(t.x) > o.hw - 2 || Math.abs(t.z) > o.hd - 2) continue;
      put("trunk", t, side * (q.E + 1.35), Y.side, 0, z, z, z, R() * 6, CL.setRGB(1, 1, 1));
      put("crown", t, side * (q.E + 1.35), Y.side, 0, z, z, z, R() * 6, CL.setRGB(l, l * (0.96 + R() * 0.08), l * 0.92));
    }

  const cards = (n: number, w: number, h: number, y: number, tiltK = 0) => {
    const gs: THREE.BufferGeometry[] = [];
    for (let i = 0; i < n; i++) {
      const p = new THREE.PlaneGeometry(w, h).translate(0, y, 0);
      if (tiltK) p.rotateX((i % 2 ? 1 : -1) * tiltK);
      p.rotateY((i * Math.PI) / n);
      gs.push(p);
    }
    const m = mergeGeometries(gs)!;
    const nr = m.getAttribute("normal");
    for (let i = 0; i < nr.count; i++) nr.setXYZ(i, 0, 1, 0); // 잎은 위에서 받는 빛으로
    return m;
  };
  const crownGeo = () => {
    if (cg.flat) return new THREE.IcosahedronGeometry(1.9, 1).scale(1, 1.1, 1).translate(0, 4.6, 0);
    if (cg.bare) return cards(3, 5.6, 5.6, 4.0); // 겨울: 줄기 위로 갈라진 가지
    const r = rng(77), gs: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++) {
      const a = r() * 6.3, d = i ? 0.5 + r() * 0.8 : 0, y = 3.1 + r() * 2.5, w = 2.3 + r() * 1.1;
      const p = new THREE.PlaneGeometry(w, w).rotateX((r() - 0.5) * 1.5).rotateY(r() * Math.PI).translate(Math.cos(a) * d, y, Math.sin(a) * d);
      gs.push(p);
    }
    const m = mergeGeometries(gs)!, nr = m.getAttribute("normal"), ps = m.getAttribute("position"), v = new THREE.Vector3();
    for (let i = 0; i < nr.count; i++) {
      v.set(ps.getX(i) * 0.5, 1.6 + (ps.getY(i) - 3.6) * 0.3, ps.getZ(i) * 0.5).normalize();
      nr.setXYZ(i, v.x, v.y, v.z);
    }
    return m;
  };
  const rockGeo = () => {
    const g = new THREE.IcosahedronGeometry(1, o.fine ? 1 : 0).toNonIndexed(), p = g.getAttribute("position"), r = rng(9), seen = new Map<string, number>();
    for (let i = 0; i < p.count; i++) {
      const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join();
      let f = seen.get(k);
      if (f === undefined) seen.set(k, (f = 0.72 + r() * 0.42));
      p.setXYZ(i, p.getX(i) * f, Math.max(-0.5, Math.min(0.72, p.getY(i) * f)), p.getZ(i) * f * 0.85);
    }
    g.computeVertexNormals();
    return g;
  };
  const m = cg.m;
  const small = sc.build({
    rock: { geo: rockGeo(), mat: m.rock, cast: true, tag: "mid" },
    reed: { geo: cards(2, 1.5, 1.1, 0.5), mat: m.reed, tag: "near" },
    bush: { geo: cards(3, 1.3, 1.1, 0.45, 0.25), mat: m.bush, tag: "mid" },
    trunk: { geo: new THREE.CylinderGeometry(0.09, 0.15, 3.6, 6).translate(0, 1.8, 0), mat: m.bark, cast: true, tag: "mid" },
    crown: { geo: crownGeo(), mat: m.crown, cast: true, tag: "" },
  });
  group.add(...small);

  // ── 다리 (블렌더 glb) + 다리 위 찻길, 청계광장
  const wake = o.wake ?? (() => {});
  const ups: ((t: number) => void)[] = [];
  const clears: CgStream["clears"] = [];
  const bridges = addBridges({ group, lay, fr, mats: cg, brs, gA, road: o.road, wake });
  const pavedX = gA <= FALL_G + 0.01;
  if (pavedX) {
    const p = addPlaza({ group, lay, fr, mats: cg, inArea: (x, z) => Math.abs(x) < o.hw - 2 && Math.abs(z) < o.hd - 2 });
    ups.push(p.update);
    clears.push(...p.clears);
  }
  for (const b of brs) {
    const t = fr.at(b.x);
    for (const k of [-0.5, 0, 0.5]) {
      const q = pt(t, k * 11, 0, b.k * k * 11);
      clears.push({ x: q.x, z: q.z, r: b.id === "beodeul" ? 11 : 6 }); // 버들다리: 지도 자료엔 다리 위 그늘 지붕이 건물로 들어 있음
    }
  }

  // ── 지역 경계에서 자르고 묶음
  const cutX = (gg: THREE.BufferGeometry) => {
    const b: Band[] = [
      { x0: o.hw, dx: 60, n: new Float32Array([-1e5, -1e5]), s: new Float32Array([1e5, 1e5]), zmin: -1e5, zmax: 1e5 },
      { x0: -o.hw - 60, dx: 60, n: new Float32Array([-1e5, -1e5]), s: new Float32Array([1e5, 1e5]), zmin: -1e5, zmax: 1e5 },
    ];
    for (const q of b) gg = carveGeometry(gg, q) ?? gg;
    return gg;
  };
  // 경계 마구리 (물길이 허공으로 뚫려 보이지 않게)
  for (const [i, dir] of [[0, 1], [st.length - 1, -1]] as const) {
    if ((i === 0 && pavedX) || o.open) continue;
    let t = st[i];
    for (const q of st) if (Math.abs(q.x) <= o.hw - 0.3 && (dir > 0 ? q.s < t.s || Math.abs(t.x) > o.hw : q.s > t.s || Math.abs(t.x) > o.hw)) t = q;
    lay.quad("wallU", t.s, [pt(t, t.n - 0.5, 0.6), pt(t, t.so + 0.5, 0.6), pt(t, t.so + 0.5, Y.bed), pt(t, t.n - 0.5, Y.bed)], [[t.n, 0.6], [t.so, 0.6], [t.so, Y.bed], [t.n, Y.bed]], [0.8, 0.8, 0.6, 0.6], new THREE.Vector3(t.tx * dir, 0, t.tz * dir));
  }
  group.add(...lay.build(cg.m, cutX));
  cg.setNight(o.night, o.open ? 1 : 0.5);
  if (o.open) cg.waterGain(1.9); // 창에는 주변 반사가 없음

  const band = makeBand(st.map((t) => { const p = pt(t, t.n - 0.02, 0); return [p.x, p.z] as [number, number]; }), st.map((t) => { const p = pt(t, t.so + 0.02, 0); return [p.x, p.z] as [number, number]; }));
  // 걷기길·자전거길 표시 띠는 옹벽 밖 보도까지 넉넉히 (다리 끝에 토막이 남지 않게)
  const bandW: Band = { ...band, n: band.n.map((v) => v - 14), s: band.s.map((v) => v + 14), zmin: band.zmin - 14, zmax: band.zmax + 14 };
  const deck = brs.map((b) => {
    const t = fr.at(b.x);
    return { t, hw: b.w / 2, k: b.k, car: b.car };
  });
  type Deck = (typeof deck)[number];
  /** 다리 가운데 줄에서 하류로 잰 거리 (다리에서 멀면 1e9) */
  const along = (x: number, z: number, { t, k }: Deck) => {
    const dx = x - t.x, dz = z - t.z, off = -dx * t.tz + dz * t.tx;
    return Math.abs(off) < 40 ? dx * t.tx + dz * t.tz - k * off : 1e9;
  };
  const onBr = (x: number, z: number, pad: number, one?: Deck) => (one ? [one] : deck).some((d) => Math.abs(along(x, z, d)) < d.hw + pad);
  let near = true, midr = true;
  return {
    group,
    frame: fr,
    band,
    clears,
    ready: bridges.ready,
    carve(objs, skip = [], wide = []) {
      for (const ob of objs) {
        const me = ob as THREE.Mesh;
        if (!me.isMesh || (me as THREE.InstancedMesh).isInstancedMesh || skip.includes(ob) || ob === group) continue;
        if (me.rotation.x) {
          // 눕혀 놓은 판(지도 밖 땅)은 회전을 모양에 구워 같은 좌표로 자름
          me.geometry.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(me.rotation));
          me.rotation.set(0, 0, 0);
        }
        const g = carveGeometry(me.geometry, wide.includes(ob) ? bandW : band, true);
        if (!g) continue;
        me.geometry.dispose();
        me.geometry = g;
      }
    },
    inside: (x, z, pad = 0) => inBand(band, x, z, pad),
    gap: (x, z) => bandGap(band, x, z),
    blocks: (x, z) => inBand(band, x, z, 0.4) && !onBr(x, z, -0.6),
    under: (x, z) => onBr(x, z, 2),
    floorY: (x, z) => {
      if (pavedX && x > band.x0 - 100 && x < band.x0 && z > band.n[0] - 1.4 && z < band.s[0] + 1.4) return 0.7; // 청계광장
      if (!inBand(band, x, z, 2.5)) return null;
      const d = deck.find((q) => onBr(x, z, 0, q));
      if (d) return !d.car || Math.abs(along(x, z, d)) > d.hw - 3.3 ? 0.8 : 0.65;
      return inBand(band, x, z) ? Y.path : Y.side;
    },
    waterY: (x, z) => (inBand(band, x, z, 0) ? Y.water : null),
    update(t, viewH) {
      const n2 = viewH < 640, m2 = viewH < 1500;
      if (n2 !== near || m2 !== midr) {
        near = n2;
        midr = m2;
        for (const q of small) q.visible = q.userData.far === "near" ? near : q.userData.far === "mid" ? midr : true;
      }
      cg.flow(t);
      for (const u of ups) u(t);
    },
    setNight: (n) => {
      cg.setNight(n, o.open ? 1 : 0.5);
      bridges.setNight(n);
    },
  };
}
