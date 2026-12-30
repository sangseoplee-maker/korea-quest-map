/**
 * 콤포트 서울 (용산구 두텁바위로60길 45, 콤포트 카페가 든 건물): 블렌더 glb(scripts/blender/comfort_seoul.py)
 * 아랫길에서 옥상까지 건물 바깥을 감아 오르는 골진 콘크리트 계단, 얇은 처마가 겹친 유리 상자. 치수는 건축가 도면에서.
 * 모형 좌표: 대지 북서쪽 모서리 = 원점, x = 동(정동에서 13.5도 북쪽), z = 남, y 0 = 두텁바위로 쪽 길.
 * 창에서는 비탈·골목·옆집까지, 지도·걸어보기에서는 건물만 놓고 언덕을 단면도대로 깎음(comfortLand.ts).
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { COMFORT_AT, COMFORT_TURN, comfortLand } from "./comfortLand";
import { comfortMaterials } from "./comfortMaterials";
import { dioCtx } from "./dioramaKit";
import { boulderGeo, rockMaterial } from "./dioramaLook";
import type { DioModel } from "./dioramaModels";
import { slice, type SliceCtx } from "./dioramaSlice";
import { fillFromGlb, type GlbPart } from "./glbModel";

const GLB = "comfort-seoul.glb";
/** 그림자를 드리우지 않는 것: 유리·불빛·바닥 */
const NO_CAST = new Set(["CF_glass", "CF_glassUp", "CF_rail", "CF_led", "CF_lamp", "CF_glow", "CF_num", "CF_pave", "CF_gravel", "CF_asphalt", "CF_line", "CF_floor"]);
/** 골목·옆집은 창에서만 (지도에는 실제 길과 건물이 있음) */
const NEAR = new Set(["Road", "NbrN", "NbrS", "NbrW"]);
/** 옹벽 바깥 흙은 지도에서만 (창은 제 땅이 있음) */
const FAR = new Set(["Bank"]);
type P2 = [number, number];
/** 지도에서는 건물 가운데를 원점으로 (핀이 건물 위에 서게) */
const HUB: P2 = [13, 7];

function fill(g: THREE.Group, parts: GlbPart[], night: boolean, onMap: boolean) {
  const M = comfortMaterials(night, onMap), by = new Map<string, THREE.BufferGeometry[]>();
  for (const p of parts) {
    if ((onMap ? NEAR : FAR).has(p.node) || (p.mat === "CF_glow" && !night)) continue;
    (by.get(p.mat) ?? by.set(p.mat, []).get(p.mat)!).push(onMap ? p.geo.clone().translate(-HUB[0], 0, -HUB[1]) : p.geo);
  }
  for (const [mat, L] of by) {
    const m = new THREE.Mesh(L.length > 1 ? mergeGeometries(L)! : L[0].clone(), M[mat] ?? M.CF_conc);
    m.name = mat;
    m.castShadow = !NO_CAST.has(mat);
    m.receiveShadow = !(m.material as THREE.Material).transparent;
    if (!m.castShadow) m.userData.noCast = true;
    m.userData.lmPart = true;
    m.userData.climb = 17; // 걸어보기: 옥상까지 계단을 디딜 수 있게
    // 유리는 뒤엣것부터: 안쪽 → 바깥 유리벽 → 난간
    if (mat === "CF_block") m.renderOrder = 1;
    else if (mat === "CF_glass" || mat === "CF_glassUp") m.renderOrder = 2;
    else if (mat === "CF_rail") m.renderOrder = 3;
    g.add(m);
  }
}

function building(night: boolean, onMap: boolean) {
  const g = new THREE.Group();
  g.name = "comfort-seoul";
  const ready = fillFromGlb(g, GLB, [28, 13.5, 14], (parts) => fill(g, parts, night, onMap));
  return { g, ready };
}

const RY = (-COMFORT_TURN * Math.PI) / 180, C = Math.cos(RY), S = Math.sin(RY), KX = 111320 * Math.cos((COMFORT_AT[0] * Math.PI) / 180);
/** 모형 좌표 → 위도·경도 */
const geo = (u: number, v: number): P2 => [COMFORT_AT[0] - (-u * S + v * C) / 110540, COMFORT_AT[1] + (u * C + v * S) / KX];

/** 길에서 옥상, 소월로까지 이어지는 계단 길 [u, y, v] */
const CLIMB: [number, number, number][] = [
  [-1.2, 0.02, 6.7], [0.45, 0.03, 6.7], [5.0, 3.05, 6.7], [6.2, 3.05, 7.2], [6.45, 3.05, 9.4], [6.45, 4.42, 11.44], [6.2, 4.42, 12.1], [5.7, 4.42, 12.3], [5.2, 4.42, 12.1], [4.95, 4.42, 11.44],
  [4.95, 5.87, 9.55], [4.95, 5.87, 8.32], [4.95, 7.64, 6.15], [4.95, 7.64, 4.7], [5.4, 7.64, 4.3], [6.1, 7.64, 4.3], [8.42, 9.0, 4.3], [9.3, 9.0, 3.9], [9.3, 9.0, 3.1], [8.53, 9.0, 2.86], [6.76, 10.38, 2.86],
  [6.0, 10.38, 3.15], [6.0, 10.38, 4.0], [6.76, 10.38, 4.32], [9.47, 12.12, 4.32], [11.84, 12.12, 4.32], [13.3, 13.32, 4.32], [15, 13.32, 6.6], [28, 13.32, 7.1], [30.4, 14.92, 7.1], [33, 14.92, 7.1],
];

function life(c: SliceCtx, g: THREE.Group, to: (u: number, v: number) => P2, y0: number) {
  const { rnd } = c;
  type K = "pine" | "leaf" | "bush" | "yellow" | "blossom";
  const tree = (u: number, v: number, h: number, k: K, y?: number) => {
    const [x, z] = to(u, v);
    if (Math.max(Math.abs(x), Math.abs(z)) < c.r - 0.8) c.b.tree(x, y === undefined ? c.H(x, z) - 0.05 : y0 + y, z, h, k);
  };
  // 북쪽 집 마당의 감나무, 뒷산 자락, 남쪽 건물 앞 나무 (사진 자리)
  tree(4.2, -7.2, 7.4, "leaf");
  tree(2.6, -12.5, 6.2, "leaf");
  for (const [u, v, h] of [[19.5, -4.4, 6.5], [21.5, -9, 8], [23.5, -4.2, 7], [25.4, -10.5, 8.5], [28.4, -6.4, 7], [24, -15, 8], [30, -14, 7.5], [19.6, 17.6, 6.2], [24.6, 21, 7], [27.6, 18.6, 6.4], [23.6, 26, 7.2]] as const) tree(u, v, h, "leaf");
  tree(3.7, 14.55, 4.8, "leaf");
  for (const [u, v, h] of [[-8.4, 7.7, 3.6], [-8.6, -11.6, 4.6], [-8.4, 17.6, 4.2], [-19.6, 1, 5], [-20.4, 13, 5.4]] as const) tree(u, v, h, "leaf");
  for (const [u, v, h] of [[2.6, 15.0, 1.3], [4.4, 15.4, 1.1], [6.2, 14.4, 1], [8.4, 14.4, 0.9], [10.6, 14.5, 0.8]] as const) tree(u, v, h, "bush");
  for (let i = 0; i < 9; i++) tree(7.4 + i * 1.5, -3.7 + rnd() * 0.6, 0.9 + rnd() * 0.5, "bush");
  for (let i = 0; i < 8; i++) tree(21.6 + rnd() * 5, (i % 2 ? 14.6 : -1.4) + rnd() * 1.2, 1 + rnd() * 0.8, "bush");
  // 길가 잔디 비탈을 막은 자연석
  const rock = rockMaterial("#b6ada0", { unit: 0.7, moss: 0.12 });
  for (let i = 0; i < 30; i++) {
    const v = -0.6 - ((i * 0.618) % 1) * 9.4, k = (i % 3) / 2, s = 0.42 + rnd() * 0.34;
    const m = new THREE.Mesh(boulderGeo(i + 3, 3), rock);
    m.position.set(0.55 + k * (i > 21 ? 3.4 : 1.75) + rnd() * 0.3, 0.2 + k * (i > 21 ? 2.6 : 1.75) + rnd() * 0.2, v);
    m.scale.set(s * 1.1, s * 0.72, s * (1.1 + rnd() * 0.5));
    m.rotation.y = rnd() * 6;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  // 1층 자갈 마당의 풀
  for (const [u, v, h] of [[3.6, 13.1, 0.8], [4.2, 13.2, 0.6], [6.7, 13.1, 0.7]] as const) tree(u, v, h, "bush", 3.05);
  const folk = (u: number, v: number, y: number, a: number) => {
    const [x, z] = to(u, v);
    c.b.folk(x, y0 + y, z, a + RY);
  };
  // 길·필로티·마당·카페 창가·옥상
  for (const [u, v, y, a] of [[2.0, 3.4, 0.04, 1.2], [2.7, 3.0, 0.04, 1.9], [2.4, 9.4, 0.04, 1.5], [8.9, 12.0, 0.05, 3.0], [3.9, 9.4, 3.06, -1.4], [6.2, 12.6, 3.06, 2.4], [5.6, 8.9, 3.06, -0.9], [9.0, 5.0, 9.0, -1.4], [7.9, 7.6, 8.99, -1.57], [7.9, 10.6, 8.99, -1.3], [7.6, 10.6, 12.12, -1.6], [8.2, 6.8, 12.12, 0.4], [10.7, 9.6, 12.12, 2.2], [15.2, 8.8, 13.32, -1.2], [19, 5.2, 13.32, 0.2], [24, 8.2, 13.32, -1.5]] as const) folk(u, v, y, a);
  const L = CLIMB.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - CLIMB[i][0], p[1] - CLIMB[i][1], p[2] - CLIMB[i][2]), 0);
  const p = CLIMB.flatMap(([u, y, v]) => { const [x, z] = to(u, v); return [x, y0 + y, z]; });
  const back = Array.from({ length: CLIMB.length }, (_, i) => p.slice((CLIMB.length - 1 - i) * 3, (CLIMB.length - i) * 3)).flat();
  for (let i = 0; i < 7; i++) c.spots.walks!.push({ p: i % 2 ? back : p, sp: 0.5 + rnd() * 0.2, s: ((i + rnd() * 0.5) / 7) * L, v: rnd() });
}

export function comfortSeoul(night: boolean): DioModel {
  if (dioCtx.map) {
    const { g, ready } = building(night, true);
    return {
      group: g,
      ready,
      path: 0,
      spot: geo(...HUB),
      turn: COMFORT_TURN,
      pin: 15.5,
      free: true,
      ground: () => 0.1,
      keep: [16, 9],
      feet: [[-13, -6.5, 14.2, 6.8]],
      clears: [[-7, 0, 8], [1, 0, 8], [9, 0, 8]],
    };
  }
  const MID: P2 = [12, 6.5]; // 창 가운데 (모형 좌표)
  const mx = MID[0] * C + MID[1] * S, mz = -MID[0] * S + MID[1] * C;
  const to = (u: number, v: number): P2 => [u * C + v * S - mx, -u * S + v * C - mz];
  const back = (x: number, z: number): P2 => [(x + mx) * C - (z + mz) * S, (x + mx) * S + (z + mz) * C];
  const m = slice(night, {
    area: "myeongdong",
    at: geo(...MID),
    r: 34,
    clear: [[...geo(12, 24), 14], [...geo(8, 7), 14], [...geo(20, 7), 14], [...geo(10, -10), 13]],
    sculpt: (x, z) => comfortLand(...back(x, z)),
    craggy: { color: "#8d8678", unit: 1.2, moss: 0.25, lo: 0.55, hi: 0.8, n: 232 },
    grass: "#7f9c4e",
    bare: "#8f9a63",
    wood: 0,
    street: null,
    cars: 0.6,
    people: 0,
    top: 20,
    cam: { yaw: -1.12, m: 62, lift: 0.34, at: [-5, 2, 6.2] },
    extra: async (c) => {
      const { g, ready } = building(night, false);
      await ready;
      const [ax, az] = to(-3, 6.5), y0 = c.H(ax, az) + 0.12;
      g.rotation.y = RY;
      const [x, z] = to(0, 0);
      g.position.set(x, y0, z);
      c.g.add(g);
      life(c, g, to, y0);
    },
  });
  // 이름난 얼굴이 서쪽이라 오후 해로 비춤
  m.sun = [-1.5, 1.75, 0.95];
  return m;
}
