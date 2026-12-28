/**
 * 국립현대미술관 서울관 (종로구 삼청로 30): 블렌더 glb(scripts/blender/mmca_seoul.py) + 한 장씩 붙인 테라코타 타일 + 한 장씩 얹은 종친부 기와(tiledRoof.ts)
 * 모형 좌표: 벽돌 본관 북서쪽 모서리 = 원점(org), x = 동(정동에서 남쪽으로 10.7도), y 0 = 앞마당, 종친부 마당은 4.2m 위.
 * 창에서는 실제 지도 조각 위 제자리에 땅의 높낮이까지, 지도(디오라마 보기)는 평평한 땅에 맞춰 윗마당을 낮춰 놓음.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import SP from "@/data/mmcaSeoul.json";
import { dioCtx, tiledWall } from "./dioramaKit";
import { boulderGeo, rockMaterial } from "./dioramaLook";
import type { DioModel } from "./dioramaModels";
import { slice, type SliceCtx } from "./dioramaSlice";
import { fillFromGlb, type GlbPart } from "./glbModel";
import { mmcaMaterials, TERRA } from "./mmcaMaterials";
import { tileRoof, type RoofName } from "./tiledRoof";

const GLB = "mmca-seoul.glb", ORG = SP.org as [number, number], TURN = SP.turn, UP = SP.up;
/** 지도에서 윗마당의 높이 (둘레 길이 평평하게 0이라) */
const UP_MAP = 0.8;
const NO_CAST = new Set(["MS_lit", "MS_pave", "MS_paveD", "MS_paveT", "MS_madang", "MS_masato", "MS_lawn", "MS_slab", "MS_yellow", "MS_sign", "MS_rope"]);
type P2 = [number, number];

/** 벽에 타일을 한 장씩: 구멍(창·문)에 걸리는 자리는 빼고, 끝줄은 너비에 맞춰 줄임 */
function terraTiles(g: THREE.Group, parts: GlbPart[], m: THREE.Material, up: number) {
  const geo = parts.find((p) => p.node === "Terra")?.geo;
  if (!geo) return;
  const [tw, th] = SP.tile, put: THREE.Matrix4[] = [], col: THREE.Color[] = [], tones = TERRA.map((c) => new THREE.Color(c));
  let s = 7;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (const w of SP.walls as { a: number[]; b: number[]; y: number[]; up?: number; hole?: number[][] }[]) {
    const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), dx = (w.b[0] - w.a[0]) / L, dz = (w.b[1] - w.a[1]) / L, n = Math.round(L / tw), st = L / n;
    const H = w.y[1] - w.y[0], rows = Math.max(1, Math.round(H / th)), rh = H / rows, y0 = w.y[0] + (w.up ? up : 0);
    const X = new THREE.Vector3(dx, 0, dz), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(-dz, 0, dx);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) * st;
        // 구멍과 겹치면 위아래 남는 만큼만
        let parts2: [number, number][] = [[w.y[0] + j * rh, w.y[0] + (j + 1) * rh]];
        for (const [a, b, c, d] of w.hole ?? [])
          if (u > a && u < b) parts2 = parts2.flatMap(([p, q]) => ([[p, Math.min(q, c)], [Math.max(p, d), q]] as [number, number][]).filter(([p1, q1]) => q1 - p1 > 0.06 && p1 >= p - 1e-6 && q1 <= q + 1e-6));
        for (const [p, q] of parts2) {
          const k = new THREE.Matrix4().makeBasis(X.clone().multiplyScalar(st / tw), Y.clone().multiplyScalar((q - p) / th), Z);
          k.setPosition(w.a[0] + dx * u, y0 - w.y[0] + p, w.a[1] + dz * u);
          put.push(k);
          col.push(tones[Math.floor(rnd() * tones.length)].clone().multiplyScalar(0.96 + rnd() * 0.08));
        }
      }
  }
  const mesh = new THREE.InstancedMesh(geo, m, put.length);
  put.forEach((k, i) => {
    mesh.setMatrixAt(i, k);
    mesh.setColorAt(i, col[i]);
  });
  mesh.name = "MS_tile";
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.lmPart = mesh.userData.noCast = true;
  mesh.computeBoundingSphere();
  g.add(mesh);
}

function fill(g: THREE.Group, parts: GlbPart[], night: boolean, onMap: boolean) {
  const M = mmcaMaterials(night, onMap), up = onMap ? UP_MAP : UP, by = new Map<string, THREE.BufferGeometry[]>();
  for (const p of parts) {
    if (p.node.startsWith("Tile") || p.node === "Terra") continue;
    const q = p.geo.clone(), a = q.getAttribute("position") as THREE.BufferAttribute;
    if (p.node.startsWith("U")) q.translate(0, up, 0);
    else if (onMap && p.node.startsWith("G"))
      // 지도: 오르막·옹벽·윗마당을 낮은 높이로 누르고, 가라앉은 마당은 막음
      for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) > 0 ? (a.getY(i) * up) / UP : a.getY(i) < -1.3 ? 0.03 + Math.max(0, a.getY(i) + 3.6) * 2.4 : a.getY(i));
    (by.get(p.mat) ?? by.set(p.mat, []).get(p.mat)!).push(q);
  }
  for (const [mat, L] of by) {
    const m = new THREE.Mesh(L.length > 1 ? mergeGeometries(L)! : L[0], M[mat] ?? M.MS_conc);
    m.name = mat;
    m.castShadow = !NO_CAST.has(mat);
    m.receiveShadow = mat !== "MS_lit";
    if (!m.castShadow) m.userData.noCast = true;
    m.userData.lmPart = true;
    g.add(m);
  }
  if (!onMap) terraTiles(g, parts, M.MS_tile, up);
  for (const h of SP.hanok) {
    const q = new THREE.Group();
    q.position.set(h.at[0], up, h.at[1]);
    q.rotation.y = (h.ry * Math.PI) / 180;
    for (const r of h.roofs as RoofName[]) q.add(tileRoof(r, parts, { len: onMap ? 0.8 : 0.32, valley: 0.36, tones: ["#656564", "#6b6a68", "#716f6b", "#605f5e", "#767370", "#696764", "#5b5b5b"], mats: { tile: M.CW_tile, mak: M.CW_mak } }));
    g.add(q);
  }
}

function museum(night: boolean, onMap: boolean) {
  const g = new THREE.Group();
  g.name = "mmca-seoul";
  const ready = fillFromGlb(g, GLB, [140, 15, 180], (parts) => fill(g, parts, night, onMap));
  return { g, ready };
}

const RY = (-TURN * Math.PI) / 180, C = Math.cos(RY), S = Math.sin(RY);
const sm = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 창의 땅 (앞마당 = 0): 서쪽 삼청로 0 → 동쪽 북촌로5길 3.7m. 터 안은 모형의 마당 판 바로 밑으로 */
function land(u: number, v: number) {
  const north = UP * sm(8, 66, u), south = 3.7 * sm(10, 95, u), k = sm(-70, 50, v), out = north * (1 - k) + south * k;
  const east = v < -60 ? 127 + (v + 92) / 32 : v < -28 ? 128 + (v + 60) / 16 : v < 32 ? 130 + (v + 28) / 23 : 132.6 + (v - 32) / 20;
  if (v > -92 && v < 60 && u < east && u > -20) {
    if (u > 32 && u < 67 && v > -60 && v < -28.5) return -4.3; // 가라앉은 마당
    const upper = (u > 55.4 && v > -18.5) || (u > 64 && v < -34) || (u > 61 && v >= -34 && v <= -18.5);
    if (upper) return UP - 0.5;
    if (v < -58) return Math.min(north, UP) - 0.35;
    if (v > 60) return out;
    return -0.4;
  }
  if (v >= 60 && v < 92 && u > -20 && u < 91) return u < 15 ? -0.4 : Math.min(-0.4 + 0.045 * Math.max(0, u - 15), out);
  return out - 0.02;
}

/** 나무·사람·바위 (모형 좌표로) */
function garden(c: SliceCtx, g: THREE.Group, to: (u: number, v: number) => P2, y0: number) {
  const { rnd } = c;
  type K = "pine" | "leaf" | "bush" | "yellow" | "blossom";
  const tree = (u: number, v: number, h: number, k: K, y = 0) => {
    const [x, z] = to(u, v);
    if (Math.max(Math.abs(x), Math.abs(z)) < c.r - 0.8) c.b.tree(x, y0 + y, z, h, k);
  };
  // 앞마당 언덕의 늙은 비술나무 셋, 작은 향나무
  for (const [u, v, h] of [[-3.5, -50.5, 15.5], [-6.5, -44.0, 16.5], [-9.6, -52.5, 13.5]] as const) tree(u, v, h, "leaf", 0.7);
  for (const [u, v, h] of [[-13.0, -40.5, 2.6], [-14.5, -57, 2.2], [-5.0, -33.5, 1.8]] as const) tree(u, v, h, "pine", 0.4);
  // 벽돌 본관 앞 잔디의 나무
  for (const [u, v, h, k] of [[-14.2, 2, 5.2, "leaf"], [-13.6, 13, 6, "leaf"], [-14.2, 25, 5, "blossom"], [-3.5, 66, 4.2, "leaf"], [-3.6, 75, 4.6, "leaf"], [-3.4, 82.5, 3.8, "pine"]] as const) tree(u, v, h, k, 0.4);
  for (let i = 0; i < 11; i++) tree(-2.4 + rnd() * 1.4, 62.5 + i * 2.1, 0.8 + rnd() * 0.6, "bush", 0.05);
  for (let i = 0; i < 9; i++) tree(-3 + rnd() * 8, -22 + rnd() * 6, 0.6 + rnd() * 0.5, "bush", 0.2);
  // 북쪽 띠
  for (let i = 0; i < 8; i++) tree(10 + i * 5.8, -85 + rnd() * 1.6, 5 + rnd() * 2, i % 3 ? "leaf" : "pine", UP * sm(8, 66, 10 + i * 5.8) + 0.1);
  const P = (X: number, Y: number): P2 => [(503.3 - Y / 3) / 3.708, (X / 3 - 335) / 3.708];
  // 삼청로 가로수 (배치도 자리)
  for (const [X, Y] of [[55, 1748], [505, 1762], [610, 1764], [825, 1776], [1205, 1776], [1310, 1742], [1440, 1728], [1672, 1694], [1786, 1684], [1900, 1664]] as const) tree(...P(X, Y), 7 + rnd() * 1.6, "leaf", 0);
  // 도서관마당 아홉 그루
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) tree(...P(143 + 71 * i, 362 + 82 * j), 7.2 + rnd() * 1.2, "leaf", UP + 0.1);
  // 종친부마당 잔디: 단풍·매화, 도서관 앞 소나무
  for (const [X, Y, h, k] of [[1075, 520, 5.4, "leaf"], [1060, 600, 6, "leaf"], [1080, 680, 5.6, "blossom"], [1010, 560, 4.6, "leaf"], [955, 560, 5, "leaf"], [1090, 760, 5, "leaf"], [900, 620, 4.2, "blossom"], [1180, 420, 5.6, "leaf"], [1290, 435, 5.2, "leaf"]] as const) tree(...P(X, Y), h, k, UP + 0.6);
  for (const [X, Y, h, k] of [[540, 300, 5.2, "leaf"], [600, 210, 9.5, "leaf"], [590, 390, 5, "leaf"], [640, 440, 4.6, "leaf"], [680, 540, 4.2, "pine"], [672, 640, 4.4, "leaf"], [670, 740, 4, "blossom"], [520, 420, 5, "leaf"]] as const) tree(...P(X, Y), h, k, UP + 0.45);
  for (let i = 0; i < 16; i++) tree(...P(70 + i * 40, 92 + rnd() * 26), 5 + rnd() * 3.4, i % 4 === 0 ? "pine" : "leaf", UP + 0.2);
  for (let i = 0; i < 13; i++) tree(...P(760 + i * 40, 62 - i * 1.6 + rnd() * 14), 4.6 + rnd() * 2.6, i % 3 === 0 ? "pine" : "leaf", UP + 0.2);
  for (let i = 0; i < 9; i++) tree(...P(1420 + i * 34, 36 + rnd() * 20), 4.6 + rnd() * 2.4, i % 3 ? "leaf" : "pine", UP + 0.2);
  for (let i = 0; i < 7; i++) tree(...P(1668 - i * 3, 90 + i * 46), 4 + rnd() * 2, "leaf", UP + 0.2);
  // 가라앉은 마당
  for (const [u, v, h] of [[45, -48, 7], [51.5, -43, 6.2], [47, -40, 5.4]] as const) tree(u, v, h, "leaf", -3.4);
  // 바위: 언덕의 검은 돌
  const rock = rockMaterial("#7d766c", { unit: 0.6, moss: 0.2 });
  for (const [u, v, s, y] of [[-12.4, -41.8, 0.8, 0.35], [-11.6, -43.2, 0.5, 0.45], [-13.4, -46, 0.6, 0.5], [-14.6, -52, 0.7, 0.35], [-4.4, -37.2, 0.5, 0.4]] as const) {
    const m = new THREE.Mesh(boulderGeo(Math.round(u * 7 + v), 3), rock);
    m.position.set(u, y, v);
    m.scale.set(s, s * 0.7, s * 0.9);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  // 길 건너 경복궁 동쪽 담장과 궁 안 나무
  const wall: P2[] = [[-45.6, -108], [-47, -70], [-51.4, -20], [-51.8, 6], [-48.6, 34], [-43.6, 64], [-37, 100]];
  for (let i = 1; i < wall.length; i++) {
    const [a, b] = [wall[i - 1], wall[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6);
    for (let k = 0; k < n; k++) {
      const p = [k / n, (k + 1) / n].map((t) => to(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t));
      if (p.some(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) > c.r - 0.6)) continue;
      tiledWall(c.kit, c.b, new THREE.Vector3(p[0][0], y0 - 0.2, p[0][1]), new THREE.Vector3(p[1][0], y0 - 0.2, p[1][1]), 3.7, 0.9, c.kit.m.ashlar);
    }
  }
  for (let i = 0; i < 26; i++) tree(-54.5 - rnd() * 13, -92 + i * 6.4, 6 + rnd() * 4, i % 3 ? "leaf" : "pine", -0.1);
  const folk = (u: number, v: number, y: number, a: number) => {
    const [x, z] = to(u, v);
    c.b.folk(x, y0 + y, z, a + RY);
  };
  // 앞마당·계단·열린 마당
  for (const [u, v, a] of [[4.5, -37, 1.6], [4.9, -36.2, 1.4], [6.6, -44.2, 0.8], [-8, -21, 2.4], [-3, -26, 1.5], [-2.4, -25.2, 1.7], [2, -13, -1.2], [-11, 40, 1.6], [-10.4, 41, 1.4], [-9.6, 52, 1.9], [-13, 58, 0.2], [-15.6, 30, 3.0], [-17, -30, 1.1], [24, -8, 0.4], [25, -8.4, 0.2], [31, 4, -2.2], [40, -12, 1.8], [44, 7, -0.6], [45, 7.6, -0.9], [20, 12, 2.6], [22.8, -19.2, 0.1], [28.4, -19.1, -0.1]] as const) folk(u, v, 0.02, a);
  folk(-6.9, 45.3, 0.6, -1.5);
  folk(-5, 48, 0.6, 1.5);
  for (const [u, v, a] of [[60.5, -26, 1.5], [62, -25.4, 1.7], [80, -24, 2.6], [97, -14, -1.2], [97.8, -13.2, -1.5], [101, -6, 1.4], [105, 14, 0.6], [100.5, 22, 2.9], [95, 38, 3.0], [88, -41, -0.6], [104, 3, 1.2]] as const) folk(u, v, UP + 0.06, a);
  folk(24, -25, (UP * 9) / 41 + 0.02, 1.5);
}

export function mmcaSeoul(night: boolean): DioModel {
  if (dioCtx.map) {
    const { g, ready } = museum(night, true);
    return {
      group: g,
      ready,
      path: 0,
      spot: ORG,
      turn: TURN,
      pin: 21,
      free: true,
      ground: () => 0.1,
      keep: [130, 92],
      feet: [[-1, 0, 54, 86], [15, 18, 92, 43], [56, 46, 84, 90], [0.4, -79, 54.5, -57], [11, -57, 36, -29], [27, -80, 82, -57], [60, -57, 90, -32], [89, -57, 119, -48], [97, 34, 128, 54], [104, -24, 122, 4], [115, 4, 128, 27]],
      clears: [[10, 20, 24], [10, 62, 26], [34, 60, 26], [36, 24, 22], [72, 26, 22], [70, 68, 22], [20, -66, 22], [52, -66, 22], [24, -38, 20], [46, -28, 20], [74, -44, 20], [102, -52, 14], [112, -72, 14], [92, -74, 18], [76, -8, 22], [100, -14, 18], [113, -10, 15], [121, 16, 12], [112, 44, 17], [34, -4, 20], [-8, -40, 14], [-8, -10, 14]],
    };
  }
  const MID: P2 = [44, -2]; // 창 가운데 (모형 좌표)
  const mx = MID[0] * C + MID[1] * S, mz = -MID[0] * S + MID[1] * C;
  const at: P2 = [ORG[0] - mz / 110540, ORG[1] + mx / (111320 * Math.cos((37.577 * Math.PI) / 180))];
  const to = (u: number, v: number): P2 => [u * C + v * S - mx, -u * S + v * C - mz];
  const back = (x: number, z: number): P2 => [(x + mx) * C - (z + mz) * S, (x + mx) * S + (z + mz) * C];
  const geo = (u: number, v: number, r: number): [number, number, number] => {
    const x = u * C + v * S, z = -u * S + v * C;
    return [ORG[0] - z / 110540, ORG[1] + x / (111320 * Math.cos((37.577 * Math.PI) / 180)), r];
  };
  return slice(night, {
    area: "gyeongbok",
    at,
    r: 100,
    clear: [geo(8, 44, 16), geo(34, 62, 14), geo(70, 68, 14), geo(52, 25, 16), geo(72, 26, 12), geo(60, -56, 26), geo(113, -10, 14), geo(121, 14, 14), geo(118, 3, 8)],
    sculpt: (x, z) => land(...back(x, z)),
    grass: "#7d9a52",
    bare: "#b1ada3",
    tint: [["#7f9a55", (x, z) => { const [u, v] = back(x, z); return u < -52.5 + Math.abs(v + 8) * (v > 0 ? 0.13 : 0.06); }]], // 궁 안 풀밭
    wood: 0,
    street: null,
    cars: 0.8,
    people: 0,
    top: 26,
    cam: { yaw: -0.95, dist: 0.6, lift: 0.72, at: [-4, 4, 2] },
    extra: async (c) => {
      const { g, ready } = museum(night, false);
      await ready;
      const y0 = c.H(...to(-30, 0)) + 0.1;
      g.rotation.y = RY;
      const [x, z] = to(0, 0);
      g.position.set(x, y0, z);
      c.g.add(g);
      garden(c, g, to, y0);
    },
  });
}
