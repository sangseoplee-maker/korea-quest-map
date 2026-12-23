/**
 * 반포대교 + 잠수교 + 달빛무지개분수 (실물 크기, 단위 m)
 *
 * 선형: OSM 반포대교 길(반포·이촌 지역 지도 데이터의 다리 위 길 띠) — 남단에서 북북서로 곧게 가다가
 * 북쪽 강변 가까이에서 북쪽으로 휘어 서빙고 쪽에 내려앉음. 한강 물 위 구간은 약 740m.
 * 반포대교(위, 바닥 약 18m) 아래 잠수교(물 위 약 5.5m, 가운데 배 다니는 곳은 둥글게 솟음)가 같은 선을 따라감.
 * 분수: 다리 양옆 노즐(한쪽 380개, 실제 노즐 수와 같음)에서 강으로 쏘는 물줄기 — 물결·번갈이·가운데서 퍼짐·
 * 한꺼번에 높이 같은 쇼 장면이 바뀌며, 밤엔 무지개빛이 다리를 따라 흐름. 물방울은 GPU(셰이더)에서 계산.
 */
import * as THREE from "three";
import { bridgeCarGeometry, bridgeCarMaterial } from "./bridgeCar";
import { Batch, strut } from "./dioramaKit";

type XZ = (lat: number, lon: number) => [number, number];

/** 다리 중심선 [위도, 경도] (남 → 북) */
const LINE: [number, number][] = [
  [37.5088, 126.99939],
  [37.51012, 126.99874],
  [37.51538, 126.99615],
  [37.51855, 126.99457],
  [37.5192, 126.99427],
  [37.51989, 126.99408],
  [37.52276, 126.99356],
  [37.5235, 126.99338],
];
// 다리 따라 잰 거리(m) 기준
const T_UP0 = 60, T_UP1 = 300; // 남쪽 오르막
const T_DN0 = 1313, T_END = 1717; // 북쪽 내리막
const WATER0 = 450, WATER1 = 1210; // 한강 물 위
const JAM0 = 405, JAM1 = 1250; // 잠수교 (물가 둔치까지)
const HUMP = 830; // 잠수교 가운데 솟은 곳 (배 다니는 곳)
const DECK = 18; // 반포대교 바닥 높이
const HW = 12.5; // 반포대교 반너비
const JW = 9; // 잠수교 반너비

export function banpoY(t: number) {
  if (t <= T_UP0) return 0.6;
  if (t < T_UP1) return 0.6 + (DECK - 0.6) * smooth((t - T_UP0) / (T_UP1 - T_UP0));
  if (t <= T_DN0) return DECK;
  if (t < T_END) return DECK - (DECK - 0.6) * smooth((t - T_DN0) / (T_END - T_DN0));
  return 0.6;
}
function jamsuY(t: number) {
  const ramp = Math.min(1, Math.max(0, (t - JAM0) / 45), Math.max(0, (JAM1 - t) / 45));
  const hump = Math.max(0, 1 - Math.abs(t - HUMP) / 70);
  return 0.6 + (5.4 - 0.6) * smooth(ramp) + 5.6 * smooth(hump);
}
function smooth(x: number) {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
}

export interface BanpoFrame {
  /** 다리 따라 t(m) 자리의 지역 좌표·방향(단위 벡터, 북쪽으로) */
  at: (t: number) => { x: number; z: number; ux: number; uz: number };
  t0: number;
  t1: number;
  onDeck: (x: number, z: number) => boolean;
  /** 이 자리를 덮는 상판들의 윗면·밑면 높이 (걸어보기: 잠수교·반포대교 위를 걸음) */
  decks: (x: number, z: number) => { y: number; lo: number }[];
  /** 핀 근처 다리 위 점 */
  anchorNear: (x: number, z: number) => THREE.Vector3;
}

/** 지역 네모 안에 반포대교가 없으면 null */
export function banpoFrame(toXZ: XZ, hw: number, hd: number): BanpoFrame | null {
  const P = LINE.map(([la, lo]) => toXZ(la, lo));
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = cum[cum.length - 1];
  const at = (t: number) => {
    let i = 1;
    while (i < P.length - 1 && t > cum[i]) i++;
    const k = (t - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    const [x1, z1] = P[i - 1], [x2, z2] = P[i];
    const l = Math.hypot(x2 - x1, z2 - z1) || 1;
    return { x: x1 + (x2 - x1) * k, z: z1 + (z2 - z1) * k, ux: (x2 - x1) / l, uz: (z2 - z1) / l };
  };
  const inside = (x: number, z: number) => Math.abs(x) <= hw && Math.abs(z) <= hd;
  let t0 = Infinity, t1 = -Infinity;
  for (let t = 0; t <= L; t += 5) {
    const p = at(t);
    if (inside(p.x, p.z)) {
      t0 = Math.min(t0, t);
      t1 = Math.max(t1, t);
    }
  }
  if (t0 > t1) return null;
  const nearT = (x: number, z: number) => {
    let best = Infinity, bt = 0;
    for (let i = 1; i < P.length; i++) {
      const [x1, z1] = P[i - 1], [x2, z2] = P[i];
      const vx = x2 - x1, vz = z2 - z1, L2 = vx * vx + vz * vz || 1;
      const k = Math.max(0, Math.min(1, ((x - x1) * vx + (z - z1) * vz) / L2));
      const d = Math.hypot(x - x1 - vx * k, z - z1 - vz * k);
      if (d < best) {
        best = d;
        bt = cum[i - 1] + k * Math.sqrt(L2);
      }
    }
    return { d: best, t: bt };
  };
  return {
    at,
    t0,
    t1,
    onDeck: (x, z) => {
      const n = nearT(x, z);
      return n.d < 16 && n.t > T_UP0 + 20 && n.t < T_END - 30;
    },
    decks: (x, z) => {
      const n = nearT(x, z), out: { y: number; lo: number }[] = [];
      if (n.d < HW - 0.6 && n.t > T_UP0 - 10 && n.t < T_END + 10) out.push({ y: banpoY(n.t) + 0.06, lo: banpoY(n.t) - 2.9 });
      if (n.d < JW - 0.3 && n.t > JAM0 && n.t < JAM1) out.push({ y: jamsuY(n.t) + (n.d > JW - 2.5 ? 0.16 : 0.06), lo: jamsuY(n.t) - 1.4 });
      return out;
    },
    anchorNear: (x, z) => {
      const t = Math.max(t0, Math.min(t1, nearT(x, z).t));
      const p = at(t);
      return new THREE.Vector3(p.x, banpoY(t) + 5, p.z);
    },
  };
}

// ───────────────── 분수 물줄기 (GPU) ─────────────────
export interface Nozzle {
  x: number;
  y: number;
  z: number;
  /** 바깥쪽(쏘는 쪽) 단위 벡터 */
  ox: number;
  oz: number;
  /** 다리 따라 0~1 */
  s: number;
  /** 떨어질 물 높이 */
  floor: number;
}

const VS = /* glsl */ `
attribute vec3 aBase;
attribute vec2 aOut;
attribute vec4 aP; // s(다리 따라 0~1), k(물줄기 안 위치 0~1), 무작위, 떨어질 높이
uniform float uTime, uNight, uHalfH, uSize, uScale, uN;
varying vec3 vCol;
varying float vA;
vec3 hsv(float h, float s, float v) { vec3 k = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); return v * mix(vec3(1.0), k, s); }
// 쇼 장면 (13초마다 바뀜): 0 물결 · 1 번갈이 · 2 가운데서 퍼짐 · 3 한꺼번에 높이
float power(float s, float j, float t) {
  float sc = floor(t / 13.0);
  float f = fract(t / 13.0);
  float m = mod(sc, 4.0);
  float a;
  if (m < 0.5) a = 0.62 + 0.38 * sin(6.2832 * (s * 7.0 - t * 0.45));
  else if (m < 1.5) a = mod(j, 2.0) < 1.0 ? 0.55 + 0.45 * sin(t * 2.2) : 0.55 - 0.45 * sin(t * 2.2);
  else if (m < 2.5) a = 0.35 + 0.65 * smoothstep(0.0, 0.12, 0.6 * fract(t / 6.5) - abs(s - 0.5) + 0.12) ;
  else a = 0.8 + 0.2 * sin(t * 3.1 + s * 40.0);
  // 장면 바뀔 때 잠깐 잦아듦
  a *= 0.55 + 0.45 * smoothstep(0.0, 0.08, f) * smoothstep(1.0, 0.92, f);
  return clamp(a, 0.25, 1.0);
}
void main() {
  float s = aP.x, k = aP.y, rnd = aP.z, fl = aP.w;
  float j = floor(s * uN + 0.5);
  float p = power(s, j, uTime);
  // 물줄기: 바깥쪽 아래로 비스듬히 쏨 (바깥 속도·조금 위로) → 강으로 떨어짐
  float v = (9.0 + 7.0 * p) * uScale;
  float vy = (2.5 + 5.0 * p) * uScale;
  float g = 9.8 * uScale;
  float h0 = aBase.y - fl;
  float T = (vy + sqrt(vy * vy + 2.0 * g * h0)) / g; // 물에 닿는 때
  float u = fract(k + uTime * (0.55 + 0.2 * rnd));
  float tau = u * T;
  float spread = (0.15 + 0.9 * u) * uScale;
  vec3 jit = vec3(fract(rnd * 31.7) - 0.5, fract(rnd * 57.3) - 0.5, fract(rnd * 91.1) - 0.5) * spread * 2.2;
  vec3 pos = aBase + vec3(aOut.x, 0.0, aOut.y) * (v * tau) + vec3(0.0, vy * tau - 0.5 * g * tau * tau, 0.0) + jit;
  pos.y = max(pos.y, fl);
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  float sz = uSize * uScale * (0.7 + 0.9 * u) * (0.8 + 0.4 * rnd);
  gl_PointSize = clamp(sz * projectionMatrix[1][1] * uHalfH / gl_Position.w, 1.0, 48.0);
  // 색: 낮엔 하얀 물, 밤엔 다리를 따라 흐르는 무지개
  vec3 day = vec3(0.86, 0.93, 1.0);
  vec3 night = hsv(fract(s * 2.2 - uTime * 0.07 + 0.08 * u), 0.95, 1.0);
  vCol = mix(day, night, uNight);
  vA = (0.55 + 0.45 * p) * smoothstep(0.0, 0.06, u) * (1.0 - smoothstep(0.82, 1.0, u)) * mix(0.55, 0.42, uNight);
}`;
const FS = /* glsl */ `
varying vec3 vCol;
varying float vA;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  gl_FragColor = vec4(vCol, vA * smoothstep(0.5, 0.12, d));
}`;

/** 노즐 줄에서 쏘는 물줄기 (점 수 = 노즐 × per) */
export function fountainJets(nozzles: Nozzle[], night: boolean, per = 30, scale = 1, size = 1.5) {
  const n = nozzles.length * per;
  const base = new Float32Array(n * 3), out = new Float32Array(n * 2), prm = new Float32Array(n * 4);
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  let i = 0;
  for (const z of nozzles)
    for (let k = 0; k < per; k++, i++) {
      base.set([z.x, z.y, z.z], i * 3);
      out.set([z.ox, z.oz], i * 2);
      prm.set([z.s, k / per + rnd() * (0.6 / per), rnd(), z.floor], i * 4);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(base, 3));
  geo.setAttribute("aBase", new THREE.BufferAttribute(base, 3));
  geo.setAttribute("aOut", new THREE.BufferAttribute(out, 2));
  geo.setAttribute("aP", new THREE.BufferAttribute(prm, 4));
  const uni = {
    uTime: { value: 0 },
    uNight: { value: night ? 1 : 0 },
    uHalfH: { value: 400 },
    uSize: { value: size },
    uScale: { value: scale },
    uN: { value: Math.max(1, nozzles.length / 2) },
  };
  const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: uni, transparent: true, depthWrite: false, blending: night ? THREE.AdditiveBlending : THREE.NormalBlending });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 4;
  const v = new THREE.Vector2();
  pts.onBeforeRender = (r) => {
    r.getDrawingBufferSize(v);
    uni.uHalfH.value = v.y / 2;
  };
  return { points: pts, update: (t: number) => (uni.uTime.value = t) };
}

// ───────────────── 다리 ─────────────────
function mats(night: boolean) {
  const M = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...o });
  return {
    conc: M("#c9c5bc"),
    girder: M("#b9bcc0", { metalness: 0.25, roughness: 0.55 }),
    asphalt: M("#55585d", { roughness: 0.95 }),
    rail: M("#8b949c", { metalness: 0.4, roughness: 0.4 }),
    lamp: M("#fff1cf", { emissive: new THREE.Color(night ? "#ffd98f" : "#000"), emissiveIntensity: night ? 1.2 : 0 }),
    led: M("#ffffff", { emissive: new THREE.Color(night ? "#c08cff" : "#000"), emissiveIntensity: night ? 1.4 : 0 }),
    jamsu: M("#bdb7aa"),
    walk: M("#9c8f7d", { roughness: 0.95 }),
    white: M("#dfe1e0", { roughness: 0.9 }),
    yellow: M("#d9a520", { roughness: 0.9 }),
  };
}

export interface BanpoMap {
  group: THREE.Group;
  update: (t: number) => void;
}

/** 지도(지역 좌표)에 놓는 반포대교·잠수교·분수 */
export function buildBanpoMap(f: BanpoFrame, night: boolean): BanpoMap {
  const M = mats(night);
  const g = new THREE.Group();
  const b = new Batch();
  const STEP = 10;
  const ta = Math.max(T_UP0 - 10, f.t0 - 20), tb = Math.min(T_END + 10, f.t1 + 20);
  // 반포대교 상판 (상자형 거더) + 아스팔트 + 난간 + 노즐 받침 띠
  for (let t = ta; t < tb; t += STEP) {
    const e = Math.min(tb, t + STEP);
    const p = f.at(t), q = f.at(e);
    const y1 = banpoY(t), y2 = banpoY(e);
    strut(b, M.girder, p.x, y1 - 1.6, p.z, q.x, y2 - 1.6, q.z, HW * 2 - 2, 2.6);
    strut(b, M.conc, p.x, y1 - 0.25, p.z, q.x, y2 - 0.25, q.z, HW * 2, 0.5);
    strut(b, M.asphalt, p.x, y1 + 0.03, p.z, q.x, y2 + 0.03, q.z, HW * 2 - 2, 0.06);
    for (const sd of [-1, 1]) {
      const nx = -p.uz * sd, nz = p.ux * sd;
      strut(b, M.rail, p.x + nx * (HW - 0.2), y1 + 1.1, p.z + nz * (HW - 0.2), q.x + nx * (HW - 0.2), y2 + 1.1, q.z + nz * (HW - 0.2), 0.25, 0.25);
      strut(b, M.conc, p.x + nx * (HW - 0.2), y1 + 0.45, p.z + nz * (HW - 0.2), q.x + nx * (HW - 0.2), y2 + 0.45, q.z + nz * (HW - 0.2), 0.4, 0.9);
      if (t >= WATER0 - 30 && t < WATER1 + 30) strut(b, M.led, p.x + nx * (HW + 0.15), y1 - 1.2, p.z + nz * (HW + 0.15), q.x + nx * (HW + 0.15), y2 - 1.2, q.z + nz * (HW + 0.15), 0.3, 0.5);
    }
  }
  // 차선: 가운데 노란 두 줄, 흰 점선(3m 긋고 5m 비움), 가장자리 흰 실선
  const line = (m: THREE.Material, Y: (t: number) => number, a: number, c: number, o: number, w = 0.15) => {
    const p = f.at(a), q = f.at(c);
    strut(b, m, p.x - p.uz * o, Y(a) + 0.065, p.z + p.ux * o, q.x - q.uz * o, Y(c) + 0.065, q.z + q.ux * o, w, 0.02);
  };
  for (let t = ta; t < tb - 1; t += STEP) {
    const e = Math.min(tb, t + STEP);
    for (const o of [-0.16, 0.16]) line(M.yellow, banpoY, t, e, o, 0.12);
    for (const o of [-10.9, 10.9]) line(M.white, banpoY, t, e, o);
  }
  for (let t = Math.ceil(ta / 8) * 8; t < tb - 3; t += 8) for (const o of [-7.3, -3.9, 3.9, 7.3]) line(M.white, banpoY, t, t + 3, o);
  // 반포대교 교각 (42m 마다): 잠수교 양옆 기둥 둘 + 머리 들보
  for (let t = Math.ceil(ta / 42) * 42; t < tb; t += 42) {
    const y = banpoY(t);
    if (y < 5) continue;
    const p = f.at(t);
    const nx = -p.uz, nz = p.ux;
    const ry = Math.atan2(-p.uz, p.ux);
    for (const sd of [-1, 1]) b.add(new THREE.BoxGeometry(3, y - 2.9 + 2, 3.4).rotateY(ry).translate(p.x + nx * sd * 10.6, (y - 2.9 - 2) / 2, p.z + nz * sd * 10.6), M.conc);
    b.add(new THREE.BoxGeometry(3.4, 1.8, HW * 2 + 1).rotateY(ry).translate(p.x, y - 3.8, p.z), M.conc);
    // 가로등 (교각마다 양쪽)
    for (const sd of [-1, 1]) {
      const lx = p.x + nx * sd * (HW - 0.4), lz = p.z + nz * sd * (HW - 0.4);
      b.box(0.3, 9, 0.3, M.rail, lx, y, lz);
      strut(b, M.rail, lx, y + 9, lz, lx - nx * sd * 2.2, y + 9, lz - nz * sd * 2.2, 0.2);
      b.box(0.9, 0.3, 0.5, M.lamp, lx - nx * sd * 2.2, y + 8.7, lz - nz * sd * 2.2);
    }
  }
  // 잠수교: 낮은 상판 + 촘촘한 교각 + 보행로
  const ja = Math.max(JAM0, f.t0 - 20), jb = Math.min(JAM1, f.t1 + 20);
  for (let t = ja; t < jb; t += STEP / 2) {
    const e = Math.min(jb, t + STEP / 2);
    const p = f.at(t), q = f.at(e);
    const y1 = jamsuY(t), y2 = jamsuY(e);
    strut(b, M.jamsu, p.x, y1 - 0.7, p.z, q.x, y2 - 0.7, q.z, JW * 2, 1.4);
    strut(b, M.asphalt, p.x, y1 + 0.03, p.z, q.x, y2 + 0.03, q.z, JW * 2 - 5, 0.06);
    for (const sd of [-1, 1]) {
      const nx = -p.uz * sd, nz = p.ux * sd;
      strut(b, M.walk, p.x + nx * (JW - 1.3), y1 + 0.08, p.z + nz * (JW - 1.3), q.x + nx * (JW - 1.3), y2 + 0.08, q.z + nz * (JW - 1.3), 2.4, 0.16);
      strut(b, M.rail, p.x + nx * (JW - 0.1), y1 + 1.0, p.z + nz * (JW - 0.1), q.x + nx * (JW - 0.1), y2 + 1.0, q.z + nz * (JW - 0.1), 0.15, 0.15);
    }
  }
  for (let t = ja; t < jb - 1; t += STEP / 2) {
    const e = Math.min(jb, t + STEP / 2);
    for (const o of [-0.13, 0.13]) line(M.yellow, jamsuY, t, e, o, 0.1);
    for (const o of [-6.2, 6.2]) line(M.white, jamsuY, t, e, o, 0.12);
  }
  for (let t = Math.ceil(ja / 14) * 14; t < jb; t += 14) {
    const y = jamsuY(t);
    if (y < 2.5) continue;
    const p = f.at(t);
    const ry = Math.atan2(-p.uz, p.ux);
    b.add(new THREE.BoxGeometry(1.6, y - 1.4 + 2, JW * 2 - 3).rotateY(ry).translate(p.x, (y - 1.4 - 2) / 2, p.z), M.conc);
  }
  b.build(g);
  // 분수 노즐: 물 위 구간 양옆 (한쪽 380개)
  const noz: Nozzle[] = [];
  const NN = 380;
  for (let i = 0; i < NN; i++) {
    const t = WATER0 - 10 + ((WATER1 - WATER0 + 20) * (i + 0.5)) / NN;
    if (t < f.t0 || t > f.t1) continue;
    const p = f.at(t);
    for (const sd of [-1, 1]) {
      const ox = -p.uz * sd, oz = p.ux * sd;
      noz.push({ x: p.x + ox * (HW + 0.3), y: banpoY(t) - 1.2, z: p.z + oz * (HW + 0.3), ox, oz, s: i / NN, floor: 0.5 });
    }
  }
  const jets = noz.length ? fountainJets(noz, night, 30, 1, 1.5) : null;
  if (jets) g.add(jets.points);
  // 달리는 차 (반포대교 위 양방향 · 잠수교)
  const cars = carLayer(f, night, ta, tb, ja, jb);
  g.add(cars.mesh);
  return {
    group: g,
    update: (t) => {
      jets?.update(t);
      cars.update(t);
    },
  };
}

function carLayer(f: BanpoFrame, night: boolean, ta: number, tb: number, ja: number, jb: number) {
  const N = 110;
  const mesh = new THREE.InstancedMesh(bridgeCarGeometry(), bridgeCarMaterial(night), N);
  const pal = ["#f1f3f5", "#212529", "#868e96", "#c92a2a", "#1c7ed6", "#e9ecef", "#495057"];
  let seed = 5;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const data = Array.from({ length: N }, (_, i) => {
    const jam = i % 5 === 0;
    return { jam, dir: rnd() < 0.5 ? -1 : 1, lane: Math.floor(rnd() * (jam ? 1 : 3)), off: rnd(), v: 14 + rnd() * 8 };
  });
  data.forEach((_, i) => mesh.setColorAt(i, new THREE.Color(pal[i % pal.length])));
  const o = new THREE.Object3D();
  const update = (time: number) => {
    data.forEach((c, i) => {
      const a = c.jam ? ja : ta, L = (c.jam ? jb : tb) - a;
      if (L <= 0) {
        o.position.set(0, -50, 0);
      } else {
        const d = (((c.off * L + time * c.v) % L) + L) % L;
        const t = c.dir > 0 ? a + d : a + L - d;
        const p = f.at(t);
        const lat = c.dir * (c.jam ? 2.3 : 2.2 + c.lane * 3.4); // 오른쪽 통행
        const y = (c.jam ? jamsuY(t) : banpoY(t)) + 0.8;
        o.position.set(p.x - p.uz * lat, y, p.z + p.ux * lat);
        o.rotation.y = Math.atan2(-p.uz, p.ux) + (c.dir > 0 ? 0 : Math.PI);
      }
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { mesh, update };
}
