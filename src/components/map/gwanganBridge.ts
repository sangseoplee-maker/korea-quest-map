/**
 * 광안대교 실물 크기 모형 (단위 m)
 *
 * 위치·선형: OpenStreetMap — 현수교 구간(way 580959059·580959066, bridge:structure=suspension 900m),
 * 주탑·앵커리지 바닥(해안선 고리 = 바다 위 기초), 접속 구간 길(광안대로 위층 layer 2·아래층 layer 1).
 * 모양: 관광공사 사진 대조 —
 *  - 주탑(강재, 높이 105m): 곧은 두 다리 + 들보 둘(위는 위가 오목한 ∪, 아래는 둥근 아치 ∩) 사이 렌즈 모양 구멍,
 *    상판 위 큰 아치 구멍, 상판 아래 들보 + 아치 구멍, 넓고 납작한 기초
 *  - 앵커리지: 바깥쪽은 계단처럼 층층이 물러나는 경사면, 주탑 쪽은 수직면, 꼭대기(상판 높이)로 케이블이 들어감
 *  - 상판: 흰 복층 와렌 트러스(수직재 있음) — 위층 상판 위에 가로등, 아래층은 트러스 안
 *  - 트러스 접속 구간(앵커리지 바깥 약 360m씩, 교각 위에서 아래 현이 깊어짐) → 일반 복층 고가(ㅠ자 교각)
 * 다리 좌표계: x = 다리 축(가운데 0, 북동 +), z = 가로(남동 +), y = 바다 위 높이.
 */
import * as THREE from "three";
import { bridgeCarGeometry, bridgeCarMaterial } from "./bridgeCar";
import { Batch, strut as bar } from "./dioramaKit";
import { glbCached, loadGlb, type GlbPart } from "./glbModel";
import { gbMeshes } from "./gyeongbokHalls";

type XZ = (lat: number, lon: number) => [number, number];

// 주탑 가운데 (해안선 고리 = 주탑 기초 가운데, OSM)
const TOWER_SW: [number, number] = [35.143912, 129.12668];
const TOWER_NE: [number, number] = [35.147453, 129.130086];

export const TX = 250; // 주탑 (주경간 500m)
export const AX = 455; // 앵커리지 가운데 (측경간 200m)
const TRUSS_END = 815; // 트러스 접속 구간 끝 (앵커리지 바깥 약 360m)
const S_SW = -1049, S_NE = 1188; // 곧은 복층 구간 끝 (그 너머는 굽는 접속로)
const TOP = 108; // 주탑 꼭대기 (기초 위 105m)
const BASE = 3.5; // 기초 윗면
const HW = 12.5; // 상판 반너비 (OSM 다리 윤곽 약 24m)
const CZ = 14; // 케이블 면
const LEG_IN = 12.25, LEG_OUT = 16.75, LEG_D = 5.5; // 주탑 다리 안·바깥 면, 두께(다리 축 방향)

/** 위층 도로면 높이: 현수교 구간은 가운데가 살짝 솟고, 트러스 구간은 완만히, 일반 고가는 3%로 내려감 */
export function upperY(s: number) {
  const a = Math.abs(s);
  if (a <= AX) return 41 + 2 * (1 - (s / AX) ** 2);
  if (a <= TRUSS_END) return 41 - 0.012 * (a - AX);
  return Math.max(16, 41 - 0.012 * (TRUSS_END - AX) - 0.03 * (a - TRUSS_END));
}
export const lowerY = (s: number) => upperY(s) - 11;

/** 주경간·측경간 주케이블 높이 */
function cableY(s: number) {
  const a = Math.abs(s);
  const mid = upperY(0) + 2.5;
  if (a <= TX) return mid + (TOP - mid) * (a / TX) ** 2;
  const end = AX - 17; // 앵커리지 주탑 쪽 수직면 꼭대기로 들어감
  const t = Math.min(1, (a - TX) / (end - TX));
  return TOP + (upperY(end) + 2.5 - TOP) * t - 5 * Math.sin(Math.PI * t);
}

interface Mats {
  steel: THREE.MeshStandardMaterial;
  deck: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  conc: THREE.MeshStandardMaterial;
  base: THREE.MeshStandardMaterial;
  band: THREE.MeshStandardMaterial;
  cable: THREE.MeshStandardMaterial;
  tower: THREE.MeshStandardMaterial;
  lamp: THREE.MeshStandardMaterial;
}
function mats(night: boolean): Mats {
  const M = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.15, ...o });
  return {
    steel: M("#eceff1"),
    deck: M("#d6dadd", { roughness: 0.7 }),
    asphalt: M("#55585e", { roughness: 0.95, metalness: 0 }),
    conc: M("#dcd8d0", { roughness: 0.9, metalness: 0 }),
    base: M("#cfcac0", { roughness: 0.95, metalness: 0 }),
    band: M("#6f6d66", { roughness: 1, metalness: 0 }),
    // 밤: 케이블·주탑 LED (지도에선 dimNightGlow가 1/3로 줄임)
    cable: M("#f2f4f6", { roughness: 0.4, metalness: 0.4, emissive: new THREE.Color(night ? "#8fb8ff" : "#000"), emissiveIntensity: night ? 1.3 : 0 }),
    tower: M("#f1f3f4", { emissive: new THREE.Color(night ? "#7fa6ff" : "#000"), emissiveIntensity: night ? 0.5 : 0 }),
    lamp: M("#fff4d6", { emissive: new THREE.Color(night ? "#ffe2a0" : "#000"), emissiveIntensity: night ? 1.4 : 0 }),
  };
}

/** 주탑 한 개 (다리 축 x = sx 에): 앞에서 본 모양을 판으로 그려 두께만큼 뽑음 */
function tower(b: Batch, M: Mats, sx: number) {
  const strutTop = lowerY(sx) - 1.6 - 0.3; // 트러스 아래 현 바로 밑 들보
  const archD = strutTop - 3; // 상판 아래 아치 꼭대기
  const archC = 71.5; // 상판 위 큰 아치 꼭대기 (사진: 꼭대기에서 36.5m 아래)
  const R = LEG_IN;
  const yA = 91 + R; // 맨 위 ∪ 홈의 원 가운데 (홈 바닥 = 꼭대기에서 17m 아래)
  const sh = new THREE.Shape();
  sh.moveTo(-LEG_OUT, BASE);
  sh.lineTo(LEG_OUT, BASE);
  sh.lineTo(LEG_OUT, TOP);
  sh.lineTo(R, TOP);
  sh.lineTo(R, yA);
  sh.absarc(0, yA, R, 0, -Math.PI, true); // 아래로 오목한 ∪
  sh.lineTo(-R, TOP);
  sh.lineTo(-LEG_OUT, TOP);
  sh.lineTo(-LEG_OUT, BASE);
  // 상판 위 큰 아치 구멍 (아래는 상판 밑 들보 윗면)
  const hc = new THREE.Path();
  hc.moveTo(-R, strutTop);
  hc.lineTo(R, strutTop);
  hc.lineTo(R, archC - R);
  hc.absarc(0, archC - R, R, 0, Math.PI, false);
  hc.lineTo(-R, strutTop);
  sh.holes.push(hc);
  // 들보 둘 사이 렌즈 모양 구멍
  const hb = new THREE.Path();
  hb.absellipse(0, 80.25, 8.5, 3.75, 0, Math.PI * 2, false, 0);
  sh.holes.push(hb);
  // 상판 아래 아치 구멍
  const hd = new THREE.Path();
  hd.moveTo(-R, BASE + 2);
  hd.lineTo(R, BASE + 2);
  hd.lineTo(R, archD - R);
  hd.absarc(0, archD - R, R, 0, Math.PI, false);
  hd.lineTo(-R, BASE + 2);
  sh.holes.push(hd);
  const g = new THREE.ExtrudeGeometry(sh, { depth: LEG_D, bevelEnabled: false, curveSegments: 18 });
  g.translate(0, 0, -LEG_D / 2);
  g.rotateY(Math.PI / 2); // 판의 가로 → 다리 가로(z), 뽑는 쪽 → 다리 축(x)
  g.translate(sx, 0, 0);
  b.add(g, M.tower);
  // 다리 꼭대기 케이블 새들 덮개
  for (const z of [-CZ - 0.5, CZ + 0.5]) b.box(LEG_D + 1.4, 2.2, 5.2, M.steel, sx, TOP, z);
  // 기초: 넓고 납작한 콘크리트 판 (물때 띠)
  b.box(46, BASE + 4, 70, M.base, sx, -4, 0);
  b.box(46.3, 1.2, 70.3, M.band, sx, -0.2, 0);
}

/** 앵커리지: 바깥으로 층층이 물러나는 계단 경사면 + 주탑 쪽 수직면, 꼭대기 = 위층 도로 (sign: -1 남서, +1 북동) */
function anchorage(b: Batch, M: Mats, sign: number) {
  const inner = AX - 17, ridge = AX - 6, foot = AX + 19; // 주탑 쪽 수직면, 꼭대기 끝, 바깥 경사 밑
  const top = upperY(inner) - 0.9; // 위층 상판 밑면까지
  const step = 1.5;
  for (let y = BASE; y < top - 0.01; y += step) {
    const h = Math.min(step, top - y);
    const t = (y + h - BASE) / (top - BASE);
    const outer = foot + (ridge - foot) * t;
    const len = outer - inner;
    b.box(len, h, 32, M.conc, sign * (inner + len / 2), y, 0);
    // 계단 코 (그늘 줄)
    b.box(0.4, 0.22, 32.2, M.band, sign * (outer - 0.2), y + h - 0.22, 0);
  }
  // 꼭대기를 지나는 위층 도로 + 아래층 도로가 지나는 굴 입구
  b.box(ridge - inner + 1, 0.9, HW * 2, M.deck, sign * (inner + ridge) / 2, top, 0);
  b.box(ridge - inner + 1, 0.06, HW * 2 - 1.6, M.asphalt, sign * (inner + ridge) / 2, top + 0.9, 0);
  for (const z of [-HW + 0.2, HW - 0.2]) b.box(ridge - inner + 1, 0.25, 0.25, M.steel, sign * (inner + ridge) / 2, top + 1.9, z);
  const yl = lowerY(inner);
  b.box(0.4, 8, HW * 2 - 3, M.band, sign * (inner - 0.1), yl - 0.8, 0);
  const tl = (yl + 7.2 - BASE) / (top - BASE);
  b.box(0.4, 8, HW * 2 - 3, M.band, sign * (foot + (ridge - foot) * tl + 0.1), yl - 0.8, 0);
  // 기초
  b.box(88, BASE + 4, 78, M.base, sign * AX, -4, 0);
  b.box(88.3, 1.2, 78.3, M.band, sign * AX, -0.2, 0);
}

/** 와렌 트러스 복층 상판 (s0..s1), 패널 12.5m. haunch: 교각 위 아래 현이 깊어지는 정도 */
function trussDeck(b: Batch, M: Mats, s0: number, s1: number, piers: number[], lamps: boolean) {
  const P = 12.5;
  const k0 = Math.ceil(s0 / P), k1 = Math.floor(s1 / P);
  const haunch = (s: number) => {
    let h = 0;
    for (const p of piers) h = Math.max(h, 3.5 * Math.max(0, 1 - Math.abs(s - p) / 28) ** 2);
    return h;
  };
  const topY = (s: number) => upperY(s) - 0.6;
  const botY = (s: number) => lowerY(s) - 1.6 - haunch(s);
  for (let k = k0; k < k1; k++) {
    const a = k * P, c = a + P;
    for (const z of [-HW + 0.5, HW - 0.5]) {
      bar(b, M.steel, a, topY(a), z, c, topY(c), z, 0.9, 1.1); // 위 현
      bar(b, M.steel, a, botY(a), z, c, botY(c), z, 0.9, 1.1); // 아래 현
      bar(b, M.steel, a, botY(a), z, a, topY(a), z, 0.55); // 수직재
      if (k % 2 === 0) bar(b, M.steel, a, botY(a), z, c, topY(c), z, 0.7);
      else bar(b, M.steel, a, topY(a), z, c, botY(c), z, 0.7);
    }
    // 아래 가로보 (밑에서 보임)
    bar(b, M.steel, a, botY(a), -HW + 0.5, a, botY(a), HW - 0.5, 0.6, 0.9);
    // 위층·아래층 상판 + 아스팔트
    const yu = (upperY(a) + upperY(c)) / 2, yl = (lowerY(a) + lowerY(c)) / 2;
    const rz = Math.atan2(upperY(c) - upperY(a), P);
    for (const [y, w] of [[yu, HW * 2], [yl, HW * 2 - 2]] as const) {
      const d = new THREE.BoxGeometry(P + 0.05, 0.9, w).rotateZ(rz).translate(a + P / 2, y - 0.45, 0);
      b.add(d, M.deck);
      const r = new THREE.BoxGeometry(P + 0.05, 0.06, w - 1.6).rotateZ(rz).translate(a + P / 2, y + 0.03, 0);
      b.add(r, M.asphalt);
    }
    // 위층 난간
    for (const z of [-HW + 0.2, HW - 0.2]) bar(b, M.steel, a, upperY(a) + 1.0, z, c, upperY(c) + 1.0, z, 0.25, 0.25);
    // 가로등 (37.5m 마다, 양쪽 엇갈려)
    if (lamps && k % 3 === 0) {
      for (const sz of [-1, 1]) {
        const z = sz * (HW - 0.4), y = upperY(a);
        b.box(0.3, 10, 0.3, M.steel, a, y, z);
        bar(b, M.steel, a, y + 10, z, a, y + 10, z - sz * 2.2, 0.2);
        b.box(0.9, 0.3, 0.5, M.lamp, a, y + 9.7, z - sz * 2.2);
      }
    }
  }
}

/** 일반 복층 고가 (s0..s1): ㅠ자 교각 45m 마다, 위층·아래층 상자형 거더 */
function viaduct(b: Batch, M: Mats, s0: number, s1: number, groundAt: (s: number) => number) {
  const L = 45;
  const segs = Math.max(1, Math.ceil((s1 - s0) / 15));
  for (let i = 0; i < segs; i++) {
    const a = s0 + ((s1 - s0) * i) / segs, c = s0 + ((s1 - s0) * (i + 1)) / segs;
    for (const [yf, w] of [[upperY, HW * 2], [lowerY, HW * 2 - 3]] as const) {
      const ya = yf(a), yc = yf(c);
      bar(b, M.deck, a, ya - 0.5, 0, c, yc - 0.5, 0, w, 1.0);
      bar(b, M.conc, a, ya - 2.0, 0, c, yc - 2.0, 0, w * 0.6, 2.2);
      bar(b, M.asphalt, a, ya + 0.03, 0, c, yc + 0.03, 0, w - 1.6, 0.06);
    }
    for (const z of [-HW + 0.2, HW - 0.2]) bar(b, M.steel, a, upperY(a) + 1.0, z, c, upperY(c) + 1.0, z, 0.25, 0.25);
  }
  const p0 = Math.ceil(s0 / L) * L;
  for (let p = p0; p <= s1; p += L) {
    const g = groundAt(p) - 2;
    const yu = upperY(p), yl = lowerY(p);
    for (const z of [-HW + 1, HW - 1]) b.box(1.9, yu - 3.2 - g, 1.9, M.conc, p, g, z);
    b.box(2.4, 1.8, HW * 2 + 1, M.conc, p, yl - 4.9, 0); // 아래층 받침 들보
    b.box(2.4, 1.8, HW * 2 + 1, M.conc, p, yu - 4.9, 0); // 위층 받침 들보
  }
}

/** 트러스 구간 교각: 둥근 기둥 둘 + 머리 들보 + 바다 기초 */
function trussPier(b: Batch, M: Mats, s: number, g: number) {
  const top = lowerY(s) - 1.6 - 3.5 - 0.2;
  for (const z of [-HW + 0.5, HW - 0.5]) b.add(new THREE.CylinderGeometry(1.5, 1.7, top - g, 14).translate(s, g + (top - g) / 2, z), M.conc);
  b.box(4, 2.4, HW * 2 + 3, M.conc, s, top - 0.4, 0);
  b.box(9, 5, HW * 2 + 6, M.base, s, g - 3, 0);
}

export interface BridgeCore {
  group: THREE.Group;
  update?: (t: number) => void;
  mats: Mats;
  /** 블렌더 주탑·앵커리지(lm/gwangan.glb)를 받아 바꿔 끼우면 끝남 */
  ready?: Promise<void>;
}

const GW_GLB = "lm/gwangan.glb";

/**
 * 주탑·앵커리지: 블렌더 모형(scripts/blender/landmarks4_busan_gangwon.py, 노드 GwTower = 주탑 가운데 원점, GwAnchor = 북동쪽 것 절대 좌표)을
 * 받으면 바꿔 끼우고, 받기 전·못 받으면 three.js 판 모형. 재질은 다리 재질 그대로(디오라마 창의 밤 색 바뀜이 같이 가게)
 */
function towersAndAnchors(g: THREE.Group, M: Mats, towers: number[], anchors: number[]): Promise<void> | undefined {
  if (!towers.length && !anchors.length) return undefined;
  const piece = new THREE.Group();
  g.add(piece);
  const fill = (parts: GlbPart[]) => {
    const red = new THREE.MeshStandardMaterial({ color: "#ff3b30", emissive: new THREE.Color("#ff2a1a"), emissiveIntensity: 1.2 });
    const map: Record<string, THREE.Material> = { GB_gwTower: M.tower, GB_gwSteel: M.steel, GB_gwConc: M.conc, GB_gwBase: M.base, GB_gwBand: M.band, GB_gwDeck: M.deck, GB_gwAsphalt: M.asphalt, GB_lamp: M.lamp, GB_red: red, GB_granite: M.conc };
    piece.clear();
    for (const sx of towers) {
      const t = new THREE.Group();
      t.position.x = sx;
      gbMeshes(parts, "GwTower", map, t);
      piece.add(t);
    }
    for (const sg of anchors) {
      const a = new THREE.Group();
      a.scale.x = sg; // 남서쪽 것은 거울로 (three.js 가 앞뒤 면을 알아서 뒤집음)
      gbMeshes(parts, "GwAnchor", map, a);
      piece.add(a);
    }
    piece.traverse((o) => (o.userData.lmPart = true));
  };
  const have = glbCached(GW_GLB);
  if (have) {
    fill(have);
    return undefined;
  }
  const b = new Batch();
  for (const sx of towers) tower(b, M, sx);
  for (const sg of anchors) anchorage(b, M, sg);
  b.build(piece);
  return loadGlb(GW_GLB)
    .then(fill)
    .catch(() => undefined);
}

/**
 * 다리 좌표계로 [s0, s1] 구간만 지음 (주탑·앵커리지·트러스·고가·케이블·달리는 차).
 * groundAt(s): 그 자리 땅(바다는 0) 높이 — 교각 밑동
 */
export function buildGwanganCore(night: boolean, s0: number, s1: number, groundAt: (s: number) => number = () => 0, cars = true): BridgeCore {
  const M = mats(night);
  const g = new THREE.Group();
  const b = new Batch();
  const inR = (s: number, pad = 0) => s >= s0 - pad && s <= s1 + pad;
  const ready = towersAndAnchors(g, M, [-TX, TX].filter((sx) => inR(sx, 30)), [-1, 1].filter((sg) => inR(sg * AX, 50)));
  // 현수교 구간 트러스 (앵커리지 주탑 쪽 수직면 사이)
  const sus0 = Math.max(s0, -(AX - 17)), sus1 = Math.min(s1, AX - 17);
  if (sus1 > sus0) trussDeck(b, M, sus0, sus1, [], true);
  // 트러스 접속 구간 (앵커리지 바깥 ~ 815m), 교각 84m 마다
  for (const sg of [-1, 1]) {
    const piers = [0, 1, 2, 3, 4].map((i) => sg * (AX + 23 + i * 84));
    const a = sg < 0 ? -TRUSS_END : AX - 6, c = sg < 0 ? -(AX - 6) : TRUSS_END; // 앵커리지 꼭대기 바깥 끝부터
    const lo = Math.max(s0, a), hi = Math.min(s1, c);
    if (hi > lo) trussDeck(b, M, lo, hi, piers, true);
    for (const p of piers) if (inR(p)) trussPier(b, M, p, groundAt(p));
    // 일반 고가
    const va = sg < 0 ? S_SW : TRUSS_END, vc = sg < 0 ? -TRUSS_END : S_NE;
    const vlo = Math.max(s0, va), vhi = Math.min(s1, vc);
    if (vhi > vlo) viaduct(b, M, vlo, vhi, groundAt);
  }
  // 주케이블 + 행어 (현수교 구간)
  const c0 = Math.max(s0, -(AX - 17)), c1 = Math.min(s1, AX - 17);
  for (const z of [-CZ, CZ]) {
    for (let s = c0; s < c1; s += 5) {
      const e = Math.min(c1, s + 5);
      bar(b, M.cable, s, cableY(s), z, e, cableY(e), z, 0.9);
    }
    for (let s = Math.ceil(c0 / 12.5) * 12.5; s <= c1; s += 12.5) {
      if (Math.abs(Math.abs(s) - TX) < 4) continue;
      const top = cableY(s), bot = upperY(s) + 0.4;
      if (top - bot > 0.8) b.box(0.22, top - bot, 0.22, M.cable, s, bot, z);
      b.box(0.6, 0.4, 1.8, M.steel, s, bot - 0.4, z - Math.sign(z) * 0.9); // 행어 받침
    }
  }
  if (cars) {
    // 차선: 한 방향 4차로 — 흰 점선(3m 긋고 5m 비움), 가장자리 실선(왼쪽은 노랑)
    const wh = new THREE.MeshStandardMaterial({ color: "#dfe1e0", roughness: 0.9 }), ye = new THREE.MeshStandardMaterial({ color: "#d9a520", roughness: 0.9 });
    const lo = Math.max(s0, S_SW), hi = Math.min(s1, S_NE);
    for (const [Y, left] of [[upperY, 7.1], [lowerY, -7.1]] as const) {
      for (let s = lo; s < hi - 1; s += 14) for (const o of [-7.1, 7.1]) bar(b, o === left ? ye : wh, s, Y(s) + 0.07, o, Math.min(hi, s + 14), Y(Math.min(hi, s + 14)) + 0.07, o, 0.15, 0.02);
      for (let s = Math.ceil(lo / 8) * 8; s < hi - 3; s += 8) for (const o of [-3.5, 0, 3.5]) bar(b, wh, s, Y(s) + 0.07, o, s + 3, Y(s + 3) + 0.07, o, 0.15, 0.02);
    }
  }
  b.build(g);
  let update: ((t: number) => void) | undefined;
  if (cars) {
    // 달리는 차: 위층은 남서쪽으로, 아래층은 북동쪽으로 (OSM 일방통행 방향)
    const N = 90;
    const inst = new THREE.InstancedMesh(bridgeCarGeometry(), bridgeCarMaterial(night), N);
    const pal = ["#f1f3f5", "#212529", "#868e96", "#c92a2a", "#1c7ed6", "#e9ecef", "#495057"];
    let seed = 11;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const L = s1 - s0;
    const data = Array.from({ length: N }, (_, i) => ({ up: i % 2 === 0, lane: Math.floor(rnd() * 4), off: rnd() * L, v: 19 + rnd() * 7 }));
    data.forEach((_, i) => inst.setColorAt(i, new THREE.Color(pal[i % pal.length])));
    inst.castShadow = true;
    g.add(inst);
    const o = new THREE.Object3D();
    update = (t: number) => {
      data.forEach((c, i) => {
        const d = (((c.off + t * c.v) % L) + L) % L;
        const s = c.up ? s1 - d : s0 + d;
        const y = (c.up ? upperY(s) : lowerY(s)) + 0.8;
        o.rotation.y = c.up ? Math.PI : 0;
        o.position.set(s, y, -5.25 + c.lane * 3.5); // 4차로 (위층 남서행·아래층 북동행)
        o.updateMatrix();
        inst.setMatrixAt(i, o.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
    };
    update(0);
  }
  return { group: g, update, mats: M, ready };
}

/** 굽는 접속로 (곧은 구간 북동 끝 → 센텀 쪽으로 돌아 나감): OSM 위층(way 382760156·382760168·511890774)·아래층(164606888·382760148·382760145) [위도, 경도, ...] */
const TAILS: { pts: number[]; y0: number }[] = [
  {
    y0: 25.5,
    pts: [35.154165, 129.136389, 35.154712, 129.136697, 35.155193, 129.136886, 35.155726, 129.136984, 35.156244, 129.137008, 35.156744, 129.136954, 35.157325, 129.136755, 35.157879, 129.136498, 35.158072, 129.13636, 35.158591, 129.136001, 35.158826, 129.135801, 35.158968, 129.135706, 35.159765, 129.135095, 35.160629, 129.134438, 35.160915, 129.13422, 35.161138, 129.134072, 35.161351, 129.133953, 35.161627, 129.133845, 35.162024, 129.133704, 35.162254, 129.133646, 35.162498, 129.133596, 35.162645, 129.133578, 35.162772, 129.133576, 35.162991, 129.133588, 35.163197, 129.133622, 35.163448, 129.133721, 35.163662, 129.133829, 35.16384, 129.133953, 35.163988, 129.134084, 35.16414, 129.134234, 35.164339, 129.134497, 35.164707, 129.135213],
  },
  {
    y0: 14.5,
    pts: [35.154152, 129.136415, 35.154346, 129.136515, 35.154712, 129.136705, 35.154983, 129.136824, 35.155196, 129.136907, 35.155645, 129.137001, 35.156231, 129.137026, 35.156754, 129.13697, 35.157328, 129.136777, 35.157888, 129.136514, 35.158601, 129.136018, 35.159119, 129.135602, 35.159761, 129.135066, 35.160358, 129.134652, 35.160774, 129.134366, 35.161134, 129.134156, 35.161462, 129.134021, 35.161667, 129.13396, 35.161978, 129.133841, 35.162267, 129.133753, 35.162515, 129.133703, 35.162765, 129.133673, 35.162977, 129.133689, 35.16321, 129.133745, 35.163415, 129.133821, 35.163651, 129.133949, 35.163858, 129.13414, 35.164054, 129.134389, 35.164231, 129.134656, 35.164515, 129.135201, 35.164892, 129.135926, 35.165222, 129.13657],
  },
];

/** 굽는 접속로 높이: 시작 높이에서 완만히, 끝에서 땅으로 내려앉음 */
const tailY = (y0: number, L: number, d: number, g: number) => Math.max(g + 0.6, Math.min(y0 - 0.006 * d, g + (L - d) * 0.05));

/** 지역 좌표에서 본 광안대교 자리 (지역 네모 안에 다리가 없으면 null) — 길 띠 거르기·건물 지우기·핀 자리 */
export interface GwanganFrame {
  cx: number;
  cz: number;
  ux: number;
  uz: number;
  s0: number;
  s1: number;
  tails: { p: [number, number][]; y0: number }[];
  tailIn: boolean;
  inside: (x: number, z: number, pad?: number) => boolean;
  clears: { x: number; z: number; r: number }[];
  /** 지도 길(납작한 띠) 중 다리 위 길인지 */
  onDeck: (x: number, z: number) => boolean;
  /** 이 자리를 덮는 상판들의 윗면·밑면 높이 (걸어보기) */
  decks: (x: number, z: number, ground: number) => { y: number; lo: number }[];
  /** 핀 자리 근처 위층 도로 위 점 */
  anchorNear: (x: number, z: number) => THREE.Vector3;
}

export function gwanganFrame(toXZ: XZ, hw: number, hd: number): GwanganFrame | null {
  const a = toXZ(...TOWER_SW), c = toXZ(...TOWER_NE);
  const cx = (a[0] + c[0]) / 2, cz = (a[1] + c[1]) / 2;
  let ux = c[0] - a[0], uz = c[1] - a[1];
  const ul = Math.hypot(ux, uz);
  ux /= ul;
  uz /= ul;
  const at = (s: number): [number, number] => [cx + ux * s, cz + uz * s];
  const inside = (x: number, z: number, pad = 0) => Math.abs(x) <= hw + pad && Math.abs(z) <= hd + pad;
  let s0 = Infinity, s1 = -Infinity;
  for (let s = S_SW; s <= S_NE; s += 5) {
    const [x, z] = at(s);
    if (inside(x, z)) {
      s0 = Math.min(s0, s);
      s1 = Math.max(s1, s);
    }
  }
  const tails = TAILS.map((t) => {
    const p: [number, number][] = [];
    for (let i = 0; i < t.pts.length; i += 2) p.push(toXZ(t.pts[i], t.pts[i + 1]));
    return { p, y0: t.y0 };
  });
  const tailIn = tails.some((t) => t.p.some(([x, z]) => inside(x, z)));
  if (s0 > s1 && !tailIn) return null;
  const clears: { x: number; z: number; r: number }[] = [];
  if (s0 <= s1) {
    for (const s of [-TX, TX]) clears.push({ x: at(s)[0], z: at(s)[1], r: 42 });
    for (const s of [-AX, AX]) clears.push({ x: at(s)[0], z: at(s)[1], r: 55 });
  }
  const distAxis = (x: number, z: number) => {
    const s = (x - cx) * ux + (z - cz) * uz;
    const n = Math.abs(-(x - cx) * uz + (z - cz) * ux);
    return s >= S_SW - 30 && s <= S_NE + 30 ? n : Infinity;
  };
  const distTail = (x: number, z: number) => {
    let best = Infinity;
    for (const t of tails)
      for (let i = 1; i < t.p.length; i++) {
        const [x1, z1] = t.p[i - 1], [x2, z2] = t.p[i];
        const vx = x2 - x1, vz = z2 - z1, L2 = vx * vx + vz * vz || 1;
        const k = Math.max(0, Math.min(1, ((x - x1) * vx + (z - z1) * vz) / L2));
        best = Math.min(best, Math.hypot(x - x1 - vx * k, z - z1 - vz * k));
      }
    return best;
  };
  return {
    cx, cz, ux, uz, s0, s1, tails, tailIn, inside, clears,
    decks: (x, z, g) => {
      const out: { y: number; lo: number }[] = [];
      const s = (x - cx) * ux + (z - cz) * uz;
      if (s > S_SW && s < S_NE && distAxis(x, z) < HW - 0.6) out.push({ y: upperY(s) + 0.06, lo: upperY(s) - 2.5 }, { y: lowerY(s) + 0.06, lo: lowerY(s) - 2.5 });
      for (const t of tails) {
        let cum = 0, bd = 5.6, at_ = -1;
        for (let i = 1; i < t.p.length; i++) {
          const [x1, z1] = t.p[i - 1], [x2, z2] = t.p[i];
          const vx = x2 - x1, vz = z2 - z1, L = Math.hypot(vx, vz) || 1;
          const k = Math.max(0, Math.min(1, ((x - x1) * vx + (z - z1) * vz) / (L * L))), d = Math.hypot(x - x1 - vx * k, z - z1 - vz * k);
          if (d < bd) {
            bd = d;
            at_ = cum + L * k;
          }
          cum += L;
        }
        if (at_ >= 0) {
          const y = tailY(t.y0, cum, at_, g);
          out.push({ y: y + 0.06, lo: y - 3.1 });
        }
      }
      return out;
    },
    onDeck: (x, z) => distAxis(x, z) < 16 || distTail(x, z) < 12,
    anchorNear: (x, z) => {
      const lo = Math.max(s0, S_SW), hi = Math.min(s1, S_NE);
      const s = Math.max(lo, Math.min(hi, (x - cx) * ux + (z - cz) * uz));
      const [px, pz] = at(s);
      return new THREE.Vector3(px, upperY(s) + 4, pz);
    },
  };
}

/** 지도(지역 좌표)에 놓는 광안대교 */
export function buildGwanganMap(f: GwanganFrame, night: boolean, heightAt: (x: number, z: number) => number): { group: THREE.Group; update?: (t: number) => void; ready?: Promise<void> } {
  const group = new THREE.Group();
  let update: ((t: number) => void) | undefined;
  let ready: Promise<void> | undefined;
  if (f.s0 <= f.s1) {
    const core = buildGwanganCore(night, f.s0, f.s1, (s) => heightAt(f.cx + f.ux * s, f.cz + f.uz * s));
    core.group.rotation.y = Math.atan2(-f.uz, f.ux);
    core.group.position.set(f.cx, 0, f.cz);
    group.add(core.group);
    update = core.update;
    ready = core.ready;
  }
  // 굽는 접속로: 상자형 고가 + 기둥 40m 마다, 끝에서 땅으로 내려앉음
  if (f.tailIn) {
    const M = mats(night);
    const b = new Batch();
    for (const t of f.tails) {
      const cum = [0];
      for (let i = 1; i < t.p.length; i++) cum.push(cum[i - 1] + Math.hypot(t.p[i][0] - t.p[i - 1][0], t.p[i][1] - t.p[i - 1][1]));
      const L = cum[cum.length - 1];
      const yAt = (d: number, x: number, z: number) => tailY(t.y0, L, d, heightAt(x, z));
      let nextPier = 20;
      for (let i = 1; i < t.p.length; i++) {
        const [x1, z1] = t.p[i - 1], [x2, z2] = t.p[i];
        if (!f.inside(x1, z1, 30) && !f.inside(x2, z2, 30)) continue;
        const y1 = yAt(cum[i - 1], x1, z1), y2 = yAt(cum[i], x2, z2);
        bar(b, M.deck, x1, y1 - 0.5, z1, x2, y2 - 0.5, z2, 12, 1.0);
        bar(b, M.conc, x1, y1 - 2, z1, x2, y2 - 2, z2, 7, 2.2);
        bar(b, M.asphalt, x1, y1 + 0.03, z1, x2, y2 + 0.03, z2, 10.4, 0.06);
        for (const sz of [-1, 1]) {
          const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz) || 1;
          const nx = (-dz / l) * 5.8 * sz, nz = (dx / l) * 5.8 * sz;
          bar(b, M.conc, x1 + nx, y1 + 0.5, z1 + nz, x2 + nx, y2 + 0.5, z2 + nz, 0.4, 1.0);
        }
        while (nextPier < cum[i]) {
          const k = (nextPier - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
          const x = x1 + (x2 - x1) * k, z = z1 + (z2 - z1) * k;
          const g = heightAt(x, z), y = yAt(nextPier, x, z);
          if (f.inside(x, z) && y - g > 4) b.add(new THREE.CylinderGeometry(1.3, 1.4, y - 3.1 - g + 1, 12).translate(x, g - 1 + (y - 3.1 - g + 1) / 2, z), M.conc);
          nextPier += 40;
        }
      }
    }
    b.build(group);
  }
  return { group, update, ready };
}
