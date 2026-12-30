/**
 * 실제 지도 조각: 지역 데이터(public/areas — OSM 건물 윤곽·높이·길·물·녹지)를 장소 둘레만 네모로 잘라 디오라마 창에 실물 크기로 놓음.
 * 해변·공원·골목처럼 건물 하나가 아니라 '동네'가 주인공인 곳은 배치를 지어내지 않고 이 조각 위에 명물만 얹는다 (dioramaModels12).
 *
 * - 땅: 물가까지 거리(street/shore)로 물가를 곱게 자른 격자 메시 + 길·차선·횡단보도·보도·광장·주차장·모래사장을 그린 그림 한 장
 * - 높이: 지역 데이터의 실제 지형(e), 없으면 public/models/dem/ (scripts/dio-dem.mjs — AWS Terrain Tiles)
 * - 건물: 지도와 같은 실사 벽(facade)·옥상 물건, 전통건축은 한옥 부품(hanokKit). 네모 끝에 걸린 건물은 단면으로 잘림
 * - 나무·사람·차는 자리만 적어 두면(userData.spots) 창이 거리 모형으로 심음 (dioramaScene)
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { areaExtent, areaOrigin, getArea, toLocal } from "@/lib/areas";
import { dropModernInHeritage, loadAreaData, type AreaData } from "./areaData";
import { Batch, dioCtx, makeKit, rng, type DioSpots, type Kit, type TreeKind } from "./dioramaKit";
import { boulderGeo, grassMaterial, rockMaterial, waterMaterial } from "./dioramaLook";
import type { DioModel } from "./dioramaModels";
import { DRY_LAWN, dryLawn } from "@/lib/season";
import { buildingColors, buildingKind, realFacadeMaterial, RoofProps, tagBuilding } from "./facade";
import { buildHanokKit, hanokKitParts } from "./hanokKit";
import { buildStreet, loadStreet, type StreetLookOpt } from "./dioramaStreet";
import { Shore, WATER_Y } from "./street/shore";
import { demHeight, makeDem } from "./terrain";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";

export interface SliceCtx {
  g: THREE.Group;
  b: Batch;
  kit: Kit;
  night: boolean;
  data: AreaData;
  r: number;
  rnd: () => number;
  /** 위도·경도 → 조각 좌표 */
  at: (lat: number, lon: number) => [number, number];
  /** 땅 윗면 높이 (물 위면 물 높이) */
  H: (x: number, z: number) => number;
  /** 물가까지 (물이 음수, 물이 없으면 99) */
  d: (x: number, z: number) => number;
  sand: (x: number, z: number) => number;
  /** 물 높이 */
  sea: number;
  /** 0 빈 땅 · 1 건물 · 2 차도 · 3 물 · 4 녹지 · 5 보행로 */
  what: (x: number, z: number) => number;
  /** 큰길 (너비 포함) 선 */
  roads: { w: number; p: number[] }[];
  spots: DioSpots;
  /** 지역 자료 좌표 − 조각 좌표 */
  off: [number, number];
  /** 화면마다 움직일 것 */
  tick: ((t: number) => void)[];
}

export interface SliceOpt {
  area: string;
  /** 가운데 위도·경도 */
  at: [number, number];
  /** 반너비 (m) */
  r: number;
  /** 조각이 지역 끝을 넘어갈 때 이어 붙일 이웃 지역 */
  also?: string;
  /** 지역 자료 밖은 바다로 */
  open?: boolean;
  /** public/models/dem/ 의 이름 (지역에 실제 지형이 없을 때) */
  dem?: string;
  /** 높이 자료가 항구·강변을 높게 읽은 곳: 물가 둘레를 이 높이(m)로 낮춤 */
  port?: number;
  /** 바닷가 벼랑: 물가 땅을 이만큼(m) 안쪽 높이로 끌어올림 */
  cliff?: number;
  /** 높이 자료가 뭉갠 땅(폭포 벼랑·골짜기·분화구 테)을 다시 깎음: (x, z, 바다 위 높이, 원래 높이 읽기) → 높이 (m) */
  sculpt?: (x: number, z: number, e: number, raw: (x: number, z: number) => number) => number;
  /** 물가까지의 거리 q 로 다시 깎음 (벼랑 밑 너럭바위 등) */
  edge?: (x: number, z: number, e: number, q: number) => number;
  /** 전통건축 전각마다 터를 고르게 다짐: 터에서 이만큼(m) 밖까지 비탈로 이음 */
  terrace?: number;
  /** 촘촘한 땅: 비탈에 따라 풀밭과 바위가 섞임 (lo~hi = 바위에서 풀로 바뀌는, 위를 보는 정도). 있으면 bareRock 은 안 씀 */
  craggy?: { color: string; unit?: number; moss?: number; layer?: number; crack?: number; lo?: number; hi?: number; n?: number };
  /** 땅 위에 덧칠: [빛깔, (x, z, 물가까지 거리) → 칠할까] (갯바위·자갈밭) */
  tint?: [string, (x: number, z: number, q: number) => boolean][];
  /** 풀밭 빛깔 */
  grass?: string;
  /** 물가 바윗덩이 (둘레 1m마다 개수) */
  rocks?: number;
  rockColor?: string;
  /** 모형으로 대신할 건물 자리 [위도, 경도, 반지름] */
  clear?: [number, number, number][];
  /** 건물 높이 바로잡기 (0이면 뺌) */
  tall?: (h: number, x: number, z: number, area: number, i: number) => number;
  /** 자료에 건물이 빠진 길가 터를 보통 집으로 채움: 층 높이 [낮은, 높은](m), 빽빽함 0~1 */
  fill?: { h: [number, number]; p?: number; w?: [number, number]; ok?: (x: number, z: number) => boolean; shore?: number };
  /** 모형이 제 윤곽대로 따로 짓는 건물이면 true (조각 좌표 윤곽): 상자로 짓지 않고 자리만 건물로 침 */
  mine?: (p: number[], b: number[]) => boolean;
  /** 벽·지붕 빛깔 바로잡기 */
  paint?: (x: number, z: number, area: number, h: number, i: number) => [string, string] | null;
  /** 낮고 작은 집에 색 기와·슬레이트 비탈지붕을 얹을 비율 (바닷가·산동네 마을) */
  gable?: number;
  /** 이 비탈부터 바위 (기본 0.95) */
  bareRock?: number;
  /** 지도 자료의 못·냇물을 그리지 않음 (모형이 직접 짓는 연못) */
  dry?: boolean;
  /** 큰 물(바다·강)인지 연못인지에 따른 물빛 */
  water?: { deep?: string; shallow?: string; wave?: number };
  /** 맨땅 빛깔 (항구는 콘크리트) */
  bare?: string;
  /** 숲 바닥이 넓은 곳: 심을 나무 수 한도 (보통 1500) */
  maxTrees?: number;
  /** 녹지 가운데 숲으로 볼 곳 (자료엔 공원 다각형 하나뿐인 산) */
  forest?: (x: number, z: number) => boolean;
  /** 가로수·공원 나무 종류와 빽빽함(1 = 보통) */
  street?: TreeKind | null;
  park?: TreeKind[];
  wood?: number;
  /** 산길·숲이 가을빛 */
  autumn?: boolean;
  /** 차·사람 많기 (1 = 보통) */
  cars?: number;
  people?: number;
  /** 물 위로 지나는 길을 다리로 놓지 않음 */
  noBridge?: boolean;
  /** 가장 높은 것 (m, 카메라 거리) */
  top?: number;
  cam?: DioModel["cam"];
  /** 걸어보기와 같은 거리로 지음 (골목·시장: 가게 유리창·간판·한옥·보도·시장 통로) */
  town?: StreetLookOpt;
  extra?: (c: SliceCtx) => void | Promise<unknown>;
  update?: (t: number) => void;
}

const inP = (p: number[], x: number, z: number, o = 0) => {
  let c = false;
  for (let i = o, j = p.length - 2; i + 1 < p.length; j = i, i += 2) {
    const zi = p[i + 1], zj = p[j + 1];
    if (zi > z !== zj > z && x < ((p[j] - p[i]) * (z - zi)) / (zj - zi) + p[i]) c = !c;
  }
  return c;
};

/** 네모 [-r, r] 안쪽만 (서덜랜드·호지먼) */
function clip(p: number[], r: number): number[] {
  let q = p;
  for (const [a, s] of [[0, 1], [0, -1], [1, 1], [1, -1]] as const) {
    const o: number[] = [];
    for (let i = 0, j = q.length - 2; i + 1 < q.length; j = i, i += 2) {
      const vi = r - q[i + a] * s, vj = r - q[j + a] * s;
      if (vi >= 0 !== vj >= 0) {
        const t = vj / (vj - vi);
        o.push(q[j] + (q[i] - q[j]) * t, q[j + 1] + (q[i + 1] - q[j + 1]) * t);
      }
      if (vi >= 0) o.push(q[i], q[i + 1]);
    }
    q = o;
    if (q.length < 6) return [];
  }
  return q;
}
const rel = ([x, z]: number[], ox: number, oz: number): [number, number] => [x - ox, z - oz];
const areaOf = (p: number[]) => {
  let a = 0;
  for (let i = 0, j = p.length - 2; i + 1 < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1];
  return Math.abs(a) / 2;
};
const mid = (p: number[]): [number, number] => {
  let x = 0, z = 0;
  for (let i = 0; i + 1 < p.length; i += 2) {
    x += p[i];
    z += p[i + 1];
  }
  return [(x * 2) / p.length, (z * 2) / p.length];
};
const sm = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 구워 둔 높이: at = "위도,경도,반너비" */
interface DemFile {
  at: string;
  r: number;
  n: number;
  h: number[];
}
const loadDem = (name: string): Promise<DemFile | null> => fetch(`${BASE}/models/dem/${name}.json?v=${VER}`).then((r) => (r.ok ? (r.json() as Promise<DemFile>) : null)).catch(() => null);

/** 이웃 지역 자료를 이어 붙임 (첫 지역 네모 안의 것은 첫 지역 것만) */
function join(a: AreaData, b: AreaData, sx: number, sz: number, hw: number, hd: number): AreaData {
  const mv = (p: number[], from: number) => p.map((v, i) => (i < from ? v : v + ((i - from) % 2 ? sz : sx)));
  const inA = (p: number[], from: number) => {
    const [x, z] = mid(p.slice(from));
    return Math.abs(x) < hw - 2 && Math.abs(z) < hd - 2;
  };
  const out = { ...a };
  const add = (k: "b" | "r" | "w" | "g" | "k" | "u" | "p" | "q" | "l" | "f" | "c" | "h", from: number, all = false) => {
    const L = ((b[k] as number[][] | undefined) ?? []).map((p) => mv(p, from)).filter((p) => all || !inA(p, from));
    (out as unknown as Record<string, number[][]>)[k] = [...((a[k] as number[][] | undefined) ?? []), ...L];
  };
  add("b", 2);
  add("r", 1);
  for (const k of ["g", "k", "p", "q", "l", "c"] as const) add(k, 0);
  add("w", 0, true);
  add("h", 0, true);
  add("u", 1, true);
  add("f", 1, true);
  return out;
}

/** 땅 그림: 길·보도·차선·횡단보도·광장·주차장·풀밭·모래 */
function paintGround(o: { data: AreaData; r: number; ox: number; oz: number; night: boolean; seed: number; bl: number[][]; bare?: string; grass?: string; tint?: [string, (x: number, z: number) => boolean][]; forest?: (x: number, z: number) => boolean; beach?: (x: number, z: number) => number }) {
  const { data, r, ox, oz } = o;
  const N = r > 150 ? 3072 : 2048;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const x = c.getContext("2d")!;
  const k = N / (2 * r);
  const rnd = rng(o.seed);
  const path = (p: number[], from: number, close = true) => {
    x.beginPath();
    for (let i = from; i + 1 < p.length; i += 2) x[i === from ? "moveTo" : "lineTo"]((p[i] - ox + r) * k, (p[i + 1] - oz + r) * k);
    if (close) x.closePath();
  };
  const near = (p: number[], from: number) => {
    let a = 1e9, b = -1e9, e = 1e9, f = -1e9;
    for (let i = from; i + 1 < p.length; i += 2) {
      a = Math.min(a, p[i] - ox);
      b = Math.max(b, p[i] - ox);
      e = Math.min(e, p[i + 1] - oz);
      f = Math.max(f, p[i + 1] - oz);
    }
    return b > -r - 12 && a < r + 12 && f > -r - 12 && e < r + 12;
  };
  const fill = (p: number[], from: number, col: string) => {
    if (!near(p, from)) return;
    path(p, from);
    x.fillStyle = col;
    x.fill();
  };
  const wild = !!data.f?.length;
  x.fillStyle = o.bare ?? (wild ? "#8b8f69" : "#a5a198");
  x.fillRect(0, 0, N, N);
  const U = ["", wild ? "#a39f8f" : "#a9a59b", "#aca79d", "#9d9b96", "#b9a986", "#b3a184", "#dcc9a2"];
  for (const u of data.u ?? []) if (u[0] !== 6) fill(u, 1, U[u[0]] ?? "#a5a198");
  const F = ["", "#4c5a35", "#7f9150", "#8a8556", "#74804a", "#c9cdc8", "#8d877b", "#8f9a52"];
  if (o.grass) F[2] = o.grass;
  const dry = dryLawn();
  if (dry) F[2] = F[7] = DRY_LAWN;
  for (const f of data.f ?? []) fill(f, 1, F[f[0]] ?? "#7f9150");
  for (const g of data.g) fill(g, 0, dry ? DRY_LAWN : (o.grass ?? "#6e8446"));
  // 숲 바닥: 낙엽·그늘로 짙게
  if (o.forest)
    for (let u = -r; u < r; u += 4)
      for (let v = -r; v < r; v += 4)
        if (o.forest(u + 2, v + 2)) {
          x.fillStyle = `rgba(${52 + rnd() * 26},${64 + rnd() * 20},${32 + rnd() * 14},.55)`;
          x.beginPath();
          x.arc((u + 2 + r) * k, (v + 2 + r) * k, 4.4 * k, 0, 7);
          x.fill();
        }
  for (const [col, ok] of o.tint ?? []) {
    const st = Math.max(0.8, r / 200), C = new THREE.Color(col).convertLinearToSRGB();
    for (let u = -r; u < r; u += st)
      for (let v = -r; v < r; v += st)
        if (ok(u + st / 2, v + st / 2)) {
          const g = 235 * (0.85 + rnd() * 0.3);
          x.fillStyle = `rgba(${(C.r * g) | 0},${(C.g * g) | 0},${(C.b * g) | 0},.8)`;
          x.beginPath();
          x.arc((u + st / 2 + r) * k, (v + st / 2 + r) * k, st * 0.95 * k, 0, 7);
          x.fill();
        }
  }
  for (const u of data.u ?? []) if (u[0] === 6) fill(u, 1, U[6]);
  // 지도의 모래사장 윤곽과 물가 사이 틈도 모래로 (둘은 따로 그려져 어긋나 있음)
  if (o.beach) {
    const st = Math.max(1.6, r / 220);
    x.fillStyle = U[6];
    for (let u = -r; u < r; u += st)
      for (let v = -r; v < r; v += st)
        if (o.beach(u + st / 2, v + st / 2) > 0.4) {
          x.beginPath();
          x.arc((u + st / 2 + r) * k, (v + st / 2 + r) * k, st * 0.85 * k, 0, 7);
          x.fill();
        }
  }
  for (const q of data.q ?? []) {
    if (!near(q, 0)) continue;
    path(q, 0);
    x.fillStyle = "#bdb6a8";
    x.fill();
    x.save();
    x.clip();
    x.strokeStyle = "rgba(80,74,64,.22)";
    x.lineWidth = Math.max(1, 0.06 * k);
    for (let v = -r; v < r; v += 1.5) {
      x.beginPath();
      x.moveTo(0, (v + r) * k);
      x.lineTo(N, (v + r) * k);
      x.moveTo((v + r) * k, 0);
      x.lineTo((v + r) * k, N);
      x.stroke();
    }
    x.restore();
  }
  for (const p of data.p ?? []) {
    if (!near(p, 0)) continue;
    path(p, 0);
    x.fillStyle = "#6c6d6e";
    x.fill();
    x.save();
    x.clip();
    // 긴 변에 나란한 주차선
    let L = 0, a = 0;
    for (let i = 0, j = p.length - 2; i + 1 < p.length; j = i, i += 2) {
      const l = Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1]);
      if (l > L) {
        L = l;
        a = Math.atan2(p[i + 1] - p[j + 1], p[i] - p[j]);
      }
    }
    const [mx, mz] = mid(p);
    x.translate((mx - ox + r) * k, (mz - oz + r) * k);
    x.rotate(a);
    x.strokeStyle = "rgba(235,235,228,.85)";
    x.lineWidth = Math.max(1, 0.12 * k);
    for (let v = -60; v <= 60; v += 16)
      for (let u = -90; u <= 90; u += 2.5) {
        x.beginPath();
        x.moveTo(u * k, v * k);
        x.lineTo(u * k, (v + 5) * k);
        x.stroke();
      }
    x.restore();
  }
  x.lineJoin = x.lineCap = "round";
  const line = (p: number[], w: number, col: string, dash: number[] = []) => {
    path(p, 1, false);
    x.setLineDash(dash.map((v) => v * k));
    x.lineWidth = w * k;
    x.strokeStyle = col;
    x.stroke();
    x.setLineDash([]);
  };
  const R = data.r.filter((p) => near(p, 1)).sort((a, b) => a[0] - b[0]);
  for (const p of data.k ?? []) if (near(p, 0)) line([0, ...p], 2.2, wild ? "#b5a27c" : "#b9ae99");
  for (const p of data.c ?? []) if (near(p, 0)) line([0, ...p], 3, "#a9674f");
  for (const p of R) if (p[0] >= 8) line(p, p[0] + 5.6, "#b7b2a7"); // 보도
  for (const p of R) if (p[0] >= 8) line(p, p[0] + 0.5, "#d3cfc6"); // 경계석
  for (const p of R) line(p, p[0], p[0] < 5 ? "#8e8b85" : p[0] < 8 ? "#6f6f6f" : "#5a5b5e");
  for (const p of R) {
    if (p[0] < 8) continue;
    line(p, 0.22, "#d8ab3a");
    if (p[0] >= 12) {
      // 차로 나눔선: 가운데에서 3.2m마다 (선을 옆으로 밀어 그림)
      const n = Math.floor(p[0] / 2 / 3.2);
      for (let s = -n; s <= n; s++) {
        if (!s || Math.abs(s) * 3.2 > p[0] / 2 - 1) continue;
        const q = [0];
        for (let i = 1; i + 1 < p.length; i += 2) {
          const a = Math.max(1, i - 2), b = Math.min(p.length - 2, i + 2), dx = p[b] - p[a], dz = p[b + 1] - p[a + 1], l = Math.hypot(dx, dz) || 1;
          q.push(p[i] - (dz / l) * s * 3.2, p[i + 1] + (dx / l) * s * 3.2);
        }
        line(q, 0.15, "rgba(238,238,232,.9)", [3, 5]);
      }
    }
  }
  // 횡단보도: 큰길 끝이 다른 길과 만나는 곳
  const node = new Map<string, number>();
  const key = (a: number, b: number) => Math.round(a) + "," + Math.round(b);
  for (const p of R) for (let i = 1; i + 1 < p.length; i += 2) node.set(key(p[i], p[i + 1]), Math.max(node.get(key(p[i], p[i + 1])) ?? 0, p[0]));
  for (const p of R) {
    if (p[0] < 9) continue;
    for (const [i, j] of [[1, 3], [p.length - 2, p.length - 4]]) {
      if (j < 1) continue;
      const other = R.reduce((m, q) => (q !== p && q.some((_, t) => t % 2 === 1 && Math.hypot(q[t] - p[i], q[t + 1] - p[i + 1]) < 1) ? Math.max(m, q[0]) : m), 0);
      const dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], l = Math.hypot(dx, dz);
      if (!other || l < other / 2 + 9) continue;
      const s = other / 2 + 3.5;
      x.save();
      x.translate((p[i] + (dx / l) * s - ox + r) * k, (p[i + 1] + (dz / l) * s - oz + r) * k);
      x.rotate(Math.atan2(dz, dx));
      x.fillStyle = "#5a5b5e";
      x.fillRect(-0.4 * k, (-p[0] / 2) * k, 4.8 * k, p[0] * k);
      x.fillStyle = "#ecebe4";
      for (let v = -p[0] / 2 + 0.5; v < p[0] / 2 - 0.4; v += 0.9) x.fillRect(0, v * k, 4 * k, 0.45 * k);
      x.restore();
    }
  }
  // 건물 밑동 그늘
  x.lineJoin = "round";
  for (const b of o.bl) {
    path(b, 2);
    for (const [w, a] of [[3.6, 0.07], [2.2, 0.09], [1.1, 0.12]]) {
      x.lineWidth = w * k;
      x.strokeStyle = `rgba(20,18,16,${a})`;
      x.stroke();
    }
  }
  // 얼룩·때
  const n1 = document.createElement("canvas");
  n1.width = n1.height = 256;
  const nx = n1.getContext("2d")!, im = nx.createImageData(256, 256);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = rnd() < 0.5 ? 0 : 255;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
    im.data[i + 3] = rnd() * 34;
  }
  nx.putImageData(im, 0, 0);
  for (const s of [1, 4.3, 17]) {
    x.save();
    x.scale(s, s);
    x.fillStyle = x.createPattern(n1, "repeat")!;
    x.globalAlpha = s === 1 ? 0.9 : 0.42;
    x.fillRect(0, 0, N / s, N / s);
    x.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** 자리마다 무엇이 있는지 (1m 칸) */
function markGround(data: AreaData, r: number, ox: number, oz: number, bl: number[][]) {
  const N = Math.round(r * 2);
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  const path = (p: number[], from: number) => {
    x.beginPath();
    for (let i = from; i + 1 < p.length; i += 2) x[i === from ? "moveTo" : "lineTo"](p[i] - ox + r, p[i + 1] - oz + r);
  };
  const put = (p: number[], from: number, v: number) => {
    path(p, from);
    x.closePath();
    x.fillStyle = `rgb(${v * 40},0,0)`;
    x.fill();
  };
  x.fillStyle = "#000";
  x.fillRect(0, 0, N, N);
  for (const g of data.g) put(g, 0, 4);
  for (const f of data.f ?? []) if (f[0] === 1 || f[0] === 2) put(f, 1, 4);
  for (const q of [...(data.p ?? []), ...(data.q ?? [])]) put(q, 0, 0);
  for (const k of data.k ?? []) {
    path(k, 0);
    x.lineWidth = 3;
    x.strokeStyle = "rgb(200,0,0)";
    x.stroke();
  }
  for (const p of data.r) {
    path(p, 1);
    x.lineWidth = p[0];
    x.strokeStyle = "rgb(80,0,0)";
    x.stroke();
  }
  for (const b of bl) put(b, 2, 1);
  const d = x.getImageData(0, 0, N, N).data;
  return (px: number, pz: number) => {
    const i = Math.floor(px + r), j = Math.floor(pz + r);
    return i < 0 || j < 0 || i >= N || j >= N ? 9 : Math.round(d[(j * N + i) * 4] / 40);
  };
}

/** 길가 빈 터에 세울 집 바닥들 */
function lots(data: AreaData, r: number, ox: number, oz: number, f: NonNullable<SliceOpt["fill"]>, rnd: () => number, free: (x: number, z: number) => boolean) {
  const out: { p: number[]; b: number[]; i: number }[] = [], taken = new Set<number>(), K = (x: number, z: number) => Math.floor(x + 2048) * 4096 + Math.floor(z + 2048);
  const [w0, w1] = f.w ?? [7, 13];
  for (const p of data.r) {
    if (p[0] > 26) continue;
    for (const q of inside(p, 1, r - 2, ox, oz, 2)) {
      for (const s of [-1, 1]) {
        const e = shift(q, s * (p[0] / 2 + (p[0] >= 8 ? 3.4 : 0.9)));
        for (let i = 0; i + 3 < e.length; ) {
          const w = w0 + rnd() * (w1 - w0), dp = 8 + rnd() * 6, j = Math.min(e.length - 2, i + Math.ceil(w / 2) * 2), dx = e[j] - e[i], dz = e[j + 1] - e[i + 1], L = Math.hypot(dx, dz);
          if (L < 5) break;
          const ux = dx / L, uz = dz / L, nx = -uz * s, nz = ux * s, x = e[i], z = e[i + 1];
          let ok = rnd() < (f.p ?? 0.9) && (!f.ok || f.ok(x, z));
          const cells: number[] = [];
          for (let a = 0.3; ok && a < L; a += 0.8)
            for (let b = 0.3; b < dp; b += 0.8) {
              const px = x + ux * a + nx * b, pz = z + uz * a + nz * b;
              if (Math.abs(px) > r - 1 || Math.abs(pz) > r - 1 || !free(px, pz) || taken.has(K(px, pz))) {
                ok = false;
                break;
              }
              cells.push(K(px, pz));
            }
          if (ok) {
            cells.forEach((c) => taken.add(c));
            const g = 0.35, P = (a: number, b: number) => [x + ux * a + nx * b, z + uz * a + nz * b];
            out.push({ p: [...P(g, 0), ...P(L - g, 0), ...P(L - g, dp - g), ...P(g, dp - g)], b: [Math.round((f.h[0] + (f.h[1] - f.h[0]) * rnd() * rnd()) / 3) * 3 + 0.5, 0], i: 1e5 + out.length * 7 });
            i = j;
          } else i += 2;
        }
      }
    }
  }
  return out;
}

/** 선을 네모 안 토막들로 (촘촘히 n m마다) */
function inside(p: number[], from: number, r: number, ox: number, oz: number, step: number): number[][] {
  const out: number[][] = [];
  let cur: number[] = [];
  for (let i = from; i + 3 < p.length; i += 2) {
    const ax = p[i] - ox, az = p[i + 1] - oz, bx = p[i + 2] - ox, bz = p[i + 3] - oz, L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / step));
    for (let k = i === from ? 0 : 1; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
      if (Math.abs(x) < r && Math.abs(z) < r) cur.push(x, z);
      else if (cur.length) {
        if (cur.length > 2) out.push(cur);
        cur = [];
      }
    }
  }
  if (cur.length > 2) out.push(cur);
  return out;
}

/** 옆으로 민 선 (+ = 가는 쪽 오른쪽) */
export function shift(p: number[], s: number) {
  const o: number[] = [];
  for (let i = 0; i + 1 < p.length; i += 2) {
    const a = Math.max(0, i - 2), b = Math.min(p.length - 2, i + 2), dx = p[b] - p[a], dz = p[b + 1] - p[a + 1], l = Math.hypot(dx, dz) || 1;
    o.push(p[i] - (dz / l) * s, p[i + 1] + (dx / l) * s);
  }
  return o;
}
const flip = (p: number[]) => {
  const o: number[] = [];
  for (let i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]);
  return o;
};

export function slice(night: boolean, o: SliceOpt): DioModel {
  const group = new THREE.Group();
  const { r } = o;
  // 자료를 받기 전에도 받침 크기·카메라 거리가 맞게 하는 보이지 않는 상자
  const ghost = new THREE.Mesh(new THREE.BoxGeometry(2, o.top ?? 40, 2).translate(0, (o.top ?? 40) / 2, 0), new THREE.MeshBasicMaterial({ visible: false }));
  group.add(ghost);
  const live: Live = { H: () => 0, tick: [] };
  const withKit = dioCtx.kit;
  const ready = make(night, o, group, live, withKit).then(() => {
    ghost.removeFromParent();
  });
  const R = (r + 0.25) / 0.985; // 옆 단면이 자름 면과 겹쳐 깜빡이지 않게 조금 크게
  return {
    group,
    ready,
    clip: true,
    path: 0,
    keep: [R / 1.18, R / 1.18],
    noTree: () => true,
    ground: (x, z) => live.H(x, z),
    walk: [],
    noMap: true,
    cam: { dist: 0.8, ...o.cam },
    update: (t) => {
      o.update?.(t);
      for (const f of live.tick) f(t);
    },
    dispose: () => live.drop?.(),
  };
}

interface Live {
  H: (x: number, z: number) => number;
  tick: ((t: number) => void)[];
  drop?: () => void;
}
async function make(night: boolean, o: SliceOpt, group: THREE.Group, live: Live, withKit: boolean) {
  const meta = getArea(o.area), { r } = o, meta2 = o.also ? getArea(o.also) : null;
  const [raw, parts, bake, raw2] = await Promise.all([loadAreaData(meta, []), Promise.resolve(hanokKitParts()).catch(() => null), o.dem ? loadDem(o.dem) : null, meta2 ? loadAreaData(meta2, []) : null]);
  const org = areaOrigin(meta);
  let data = dropModernInHeritage(raw, (a, l) => toLocal(a, l, org)), { hw, hd } = areaExtent(meta);
  const own = { hw, hd };
  if (raw2 && meta2) {
    const s = toLocal(areaOrigin(meta2)[0], areaOrigin(meta2)[1], org), e2 = areaExtent(meta2);
    data = join(data, dropModernInHeritage(raw2, (a, l) => toLocal(a, l, areaOrigin(meta2))), s[0], s[1], hw, hd);
    hw = Math.max(hw, Math.abs(s[0]) + e2.hw);
    hd = Math.max(hd, Math.abs(s[1]) + e2.hd);
  }
  if (o.dry) data = { ...data, w: [] };
  const [ox, oz] = toLocal(o.at[0], o.at[1], org);
  const stuff = o.town ? await loadStreet(meta, data, org, hw, hd, ox, oz, r) : null;
  if (stuff?.lanes) data = stuff.lanes.data;
  const at = (lat: number, lon: number): [number, number] => {
    const p = toLocal(lat, lon, org);
    return [p[0] - ox, p[1] - oz];
  };
  const seed = Math.abs(Math.round(o.at[0] * 1e5 + o.at[1] * 1e4)) % 9973;
  const rnd = rng(seed);
  // ── 땅 높이
  const dm = makeDem(data.e, hw, hd);
  // 구운 높이의 가운데가 조각 가운데와 다르면 그만큼 옮겨 읽음
  const [bx, bz] = bake ? at(...(bake.at.split(",").slice(0, 2).map(Number) as [number, number])) : [0, 0];
  const lay = (x: number, z: number) => (o.sculpt ? o.sculpt(x, z, raise(x, z), raise) : raise(x, z));
  const pads: [number, number, number, number][] = [];
  const elev = (x: number, z: number) => {
    const e = lay(x, z);
    if (!pads.length) return e;
    let w = 0, s = 0, top = 0;
    for (const [px, pz, R, h] of pads) {
      const q = 1 - (Math.hypot(x - px, z - pz) - R) / o.terrace!;
      if (q <= 0) continue;
      const k = Math.min(1, q) ** 2;
      w += k;
      s += k * h;
      top = Math.max(top, k);
    }
    return w ? e + (s / w - e) * top : e;
  };
  const raise = (x: number, z: number) => {
    if (bake) {
      const n = bake.n, u = Math.max(0, Math.min(n - 1.001, ((x - bx + bake.r) / (2 * bake.r)) * (n - 1))), v = Math.max(0, Math.min(n - 1.001, ((z - bz + bake.r) / (2 * bake.r)) * (n - 1)));
      const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = bake.h, k = j * n + i;
      return ((h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + n] * (1 - a) + h[k + n + 1] * a) * b) / 10;
    }
    return dm ? Math.max(0, demHeight(dm, x + ox, z + oz) - 0.55) : 0;
  };
  if (o.terrace)
    for (const v of data.b) {
      if (v[1] !== 1) continue;
      const p = v.slice(2), [mx, mz] = mid(p), px = mx - ox, pz = mz - oz;
      if (Math.max(Math.abs(px), Math.abs(pz)) > r + 20) continue;
      let R = 0;
      for (let i = 0; i + 1 < p.length; i += 2) R = Math.max(R, Math.hypot(p[i] - mx, p[i + 1] - mz));
      pads.push([px, pz, R * 0.9 + 1.5, lay(px, pz)]);
    }
  const S = data.w.length ? Shore.make(data, hw, hd, () => false, true, (x, z) => elev(x - ox, z - oz), !!raw2) : null;
  const d = (x: number, z: number) => {
    if (o.open) {
      const q = Math.max(Math.abs(x + ox) - own.hw, Math.abs(z + oz) - own.hd);
      if (q > -1) return -Math.min(60, 24 + q);
    }
    return S ? S.d(x + ox, z + oz) : 99;
  };
  const sand = (x: number, z: number) => (S ? S.sand(x + ox, z + oz) : 0);
  const lvl = (x: number, z: number) => (S ? S.level(x + ox, z + oz) : WATER_Y);
  const land = (x: number, z: number) => {
    let e = elev(x, z);
    if (!S) return 0.5 + e;
    const q = d(x, z);
    if (o.cliff && q < 60) {
      // 물가 땅은 안쪽 높이를 끌어와 곧은 벼랑으로 (고도 자료는 30m 칸이라 벼랑이 비탈로 뭉개짐)
      const gx = d(x + 4, z) - d(x - 4, z), gz = d(x, z + 4) - d(x, z - 4), l = Math.hypot(gx, gz) || 1, p = o.cliff * (1 - sm(0, 55, q));
      const j = 0.75 + 0.5 * Math.abs(Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * Math.cos(z * 0.09));
      e = Math.max(e, elev(x + (gx / l) * p, z + (gz / l) * p) * (j * (1 - sm(0, 40, q)) + sm(0, 40, q)));
    }
    if (o.edge) e = o.edge(x, z, e, q);
    if (o.port !== undefined && q < 90) e = Math.min(e, o.port + Math.max(0, q - 10) * 0.05 + sm(50, 90, q) * 40);
    let y = Math.max(0.5 + e, lvl(x, z) + 1);
    const s = sand(x, z);
    if (s > 0.01) {
      const L = lvl(x, z), prof = q < 0 ? L + q * 0.07 : L + 1.7 * Math.pow(Math.min(1, q / 46), 0.85);
      y += (Math.min(y, prof) - y) * s * (1 - sm(38, 62, q));
    }
    return y;
  };
  // 가장 낮은 곳이 받침 바로 위에 오게
  let lo = 1e9, wet = false;
  for (let i = 0; i <= 40; i++)
    for (let j = 0; j <= 40; j++) {
      const x = (i / 20 - 1) * r, z = (j / 20 - 1) * r, w = d(x, z) < 0;
      if (w) wet = true;
      lo = Math.min(lo, w ? lvl(x, z) - 0.9 : land(x, z) - 0.2);
    }
  const Y = (x: number, z: number) => land(x, z) - lo;
  const W = (x: number, z: number) => lvl(x, z) - lo;
  let H = (x: number, z: number) => (d(x, z) < -13 * sand(x, z) ? W(x, z) : Math.max(Y(x, z), d(x, z) < 0 ? W(x, z) : -9));
  live.H = H;

  // ── 건물
  const cl = (o.clear ?? []).map(([a, b, c]) => [...at(a, b), c]);
  const list: { p: number[]; b: number[]; i: number }[] = [], held: number[][] = [];
  data.b.forEach((b, i) => {
    const [cx, cz] = mid(b.slice(2));
    if (Math.abs(cx - ox) > r + 160 || Math.abs(cz - oz) > r + 160) return;
    if (cl.some(([x, z, q]) => Math.hypot(cx - ox - x, cz - oz - z) < q)) return;
    const loc = b.slice(2).map((v, k) => v - (k % 2 ? oz : ox));
    const p = clip(loc, r);
    if (p.length < 6 || areaOf(p) < 9) return;
    if (o.mine?.(loc, b)) return void held.push(p);
    const h = o.tall ? o.tall(b[0], cx - ox, cz - oz, areaOf(loc), i) : b[0];
    if (h > 0) list.push({ p, b: [h, b[1]], i });
  });
  const bl = [...list.map((q) => q.p), ...held].map((q) => [0, 0, ...q.map((v, k) => v + (k % 2 ? oz : ox))]);
  if (o.fill) {
    const free = markGround(data, r, ox, oz, bl);
    for (const p of lots(data, r, ox, oz, o.fill, rnd, (x, z) => free(x, z) === 0 && d(x, z) > (o.fill!.shore ?? 5) && sand(x, z) < 0.05)) {
      list.push(p);
      bl.push([0, 0, ...p.p.map((v, k) => v + (k % 2 ? oz : ox))]);
    }
  }
  const what = markGround(data, r, ox, oz, bl);
  const kind = (x: number, z: number) => (d(x, z) < 1 ? 3 : what(x, z));

  const old = dioCtx.kit;
  dioCtx.kit = withKit;
  try {
    const b = new Batch(), kit = makeKit(night);
    const spots: DioSpots = { trees: [], folks: [], walks: [], cars: [] };
    const holder = new THREE.Object3D();
    holder.userData.spots = spots;
    group.add(holder);
    if (stuff) {
      const gone = (b: number[]) => {
        const [cx, cz] = mid(b.slice(2));
        return cl.some(([x, z, q]) => Math.hypot(cx - ox - x, cz - oz - z) < q);
      };
      const bs = data.b.filter((b) => !gone(b)).map((b, i) => (o.tall ? [o.tall(b[0], ...rel(mid(b.slice(2)), ox, oz), areaOf(b.slice(2)), i), ...b.slice(1)] : b)).filter((b) => b[0] > 0);
      const st = buildStreet({ night, meta, data: { ...data, b: bs }, org, hw, hd, ox, oz, r, Y, dem: !!(bake || dm), cut: (p) => clip(p, r), stuff, look: o.town!, tall: o.tall, spots });
      live.drop = st.dispose;
      group.add(st.group);
      const H0 = H;
      live.H = H = (x, z) => (d(x, z) < 1 ? H0(x, z) : st.floor(x, z));
      ground(night, o, group, { r, d, sand, Y: (x, z) => (d(x, z) < 1 ? Y(x, z) : st.floor(x, z)), W, seed, wet, tex: null, rocky: !!(bake || dm) });
    } else {
      ground(night, o, group, { r, d, sand, Y, W, seed, wet, tex: paintGround({ data, r, ox, oz, night, seed, bl, bare: o.bare, grass: o.grass, tint: o.tint?.map(([a, f]) => [a, (x, z) => f(x, z, d(x, z))]), beach: S?.beach.length ? (x, z) => (d(x, z) < 38 && (what(x, z) === 0 || d(x, z) < 1) ? sand(x, z) : 0) : undefined, forest: o.forest ? (x, z) => o.forest!(x, z) && (what(x, z) === 4 || what(x, z) === 0) : undefined }), rocky: !!(bake || dm) });
      buildings(night, group, list, Y, parts, o, (x, z) => (data.h ?? []).some((p) => inP(p, x + ox, z + oz)));
    }
    const roads = data.r.map((p) => ({ w: p[0], p: p.slice(1).map((v, k) => v - (k % 2 ? oz : ox)) }));
    const c: SliceCtx = { g: group, b, kit, night, data, r, rnd, at, H, d, sand, sea: W(0, 0), what: kind, roads, spots, off: [ox, oz], tick: live.tick };
    if (wet && !o.noBridge) bridges(c);
    trees(c, stuff ? { ...o, street: null } : o, ox, oz); // 거리로 짓는 조각은 가로수를 dioramaStreet가 심음
    traffic(c, o, ox, oz);
    await o.extra?.(c);
    dioCtx.kit = withKit;
    b.build(group);
  } finally {
    dioCtx.kit = old;
  }
}

/** 땅·물·단면 */
function ground(night: boolean, o: SliceOpt, group: THREE.Group, q: { r: number; d: (x: number, z: number) => number; sand: (x: number, z: number) => number; Y: (x: number, z: number) => number; W: (x: number, z: number) => number; seed: number; wet: boolean; tex: THREE.Texture | null; rocky: boolean }) {
  const { r, d, sand, Y, W } = q;
  const cg = q.tex ? o.craggy : undefined, N = cg ? (cg.n ?? 320) : Math.min(220, Math.max(90, Math.round(r * 0.9))), s = (2 * r) / N, M = N + 1;
  const f = new Float32Array(M * M), h = new Float32Array(M * M), dd = new Float32Array(M * M);
  for (let j = 0; j < M; j++)
    for (let i = 0; i < M; i++) {
      const x = -r + i * s, z = -r + j * s, k = j * M + i;
      dd[k] = d(x, z);
      f[k] = dd[k] + 14 * sand(x, z);
      if (Math.abs(f[k]) < 1e-3) f[k] = 1e-3;
      h[k] = Y(x, z);
    }
  const pos: number[] = [], rk: number[] = [], wall: number[] = [], wp: number[] = [], sideW: number[] = [];
  const cross = (A: number[], B: number[], fa: number, fb: number) => {
    const t = fa / (fa - fb), x = A[0] + (B[0] - A[0]) * t, z = A[2] + (B[2] - A[2]) * t;
    return [x, Y(x, z), z];
  };
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const ks = [j * M + i, (j + 1) * M + i, (j + 1) * M + i + 1, j * M + i + 1];
      const P = ks.map((k) => [-r + (k % M) * s, h[k], -r + Math.floor(k / M) * s]);
      const F = ks.map((k) => f[k]);
      // 물: 물가 안쪽까지 조금 겹치게
      if (F.some((v) => v < s * 1.6) || ks.some((v) => dd[v] < s * 1.2)) {
        const w = P.map((p) => [p[0], W(p[0], p[2]), p[2]]);
        wp.push(...w[0], ...w[1], ...w[2], ...w[0], ...w[2], ...w[3]);
      }
      if (F.every((v) => v < 0)) continue;
      const poly: number[][] = [], cut: number[][] = [];
      for (let a = 0; a < 4; a++) {
        const b = (a + 1) % 4;
        if (F[a] > 0) poly.push(P[a]);
        if (F[a] > 0 !== F[b] > 0) {
          const c = cross(P[a], P[b], F[a], F[b]);
          poly.push(c);
          cut.push(F[a] > 0 ? [...c, 1] : [...c, 0]);
        }
      }
      if (poly.length < 3) continue;
      const hs = poly.map((p) => p[1]), steep = (Math.max(...hs) - Math.min(...hs)) / s;
      const out = !cg && q.rocky && steep > (o.bareRock ?? 0.95) && sand(P[0][0], P[0][2]) < 0.2 && (!o.forest || F[0] < 34 || !o.forest(P[0][0], P[0][2])) ? rk : pos; // 숲 속 비탈은 숲 바닥 그대로
      for (let a = 1; a + 1 < poly.length; a++) out.push(...poly[0], ...poly[a], ...poly[a + 1]);
      // 물가 옹벽·벼랑
      const a = cut.find((c) => c[3] === 1), b = cut.find((c) => c[3] === 0);
      if (cut.length === 2 && a && b) {
        const n = Math.max(1, Math.min(26, Math.round((Math.max(a[1], b[1]) - W(a[0], a[2])) / (q.rocky ? 1.7 : 9))));
        const y0 = Math.min(W(a[0], a[2]), W(b[0], b[2])) - 1.2;
        const pt = (c: number[], t: number) => {
          if (!q.rocky) return [c[0], c[1] + (y0 - c[1]) * t, c[2]];
          // 벼랑: 아래로 갈수록 바다 쪽으로 나오는 층층 선반 (꼭짓점마다 물가 쪽 방향이 같아야 이음매가 없음)
          const h = Math.max(0.5, c[1] - y0), gx = d(c[0] + 3, c[2]) - d(c[0] - 3, c[2]), gz = d(c[0], c[2] + 3) - d(c[0], c[2] - 3), g = Math.hypot(gx, gz) || 1;
          const v = 0.55 + 0.45 * Math.sin(c[0] * 0.13 + 1.7 * Math.sin(c[2] * 0.09)) * Math.cos(c[2] * 0.11 + c[0] * 0.05);
          const k = t * h * 0.24, st = Math.floor(k) + sm(0.55, 0.95, k - Math.floor(k));
          const out = (0.35 * t + 0.65 * (st / Math.max(1, h * 0.24))) * Math.min(13, h * 0.3) * v + 0.9 * Math.sin(c[0] * 0.8 + t * h * 0.7 + c[2] * 0.6) * Math.min(1, t * 6) * Math.min(1, h * 0.1);
          return [c[0] - (gx / g) * out, c[1] + (y0 - c[1]) * t, c[2] - (gz / g) * out];
        };
        for (let t = 0; t < n; t++) {
          const p0 = pt(a, t / n), p1 = pt(b, t / n), p2 = pt(b, (t + 1) / n), p3 = pt(a, (t + 1) / n);
          wall.push(...p0, ...p3, ...p2, ...p0, ...p2, ...p1);
        }
      }
    }
  const mesh = (p: number[], m: THREE.Material, uv = false) => {
    if (!p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    const n = p.length / 3, u = new Float32Array(n * 2);
    if (uv) for (let i = 0; i < n; i++) u.set([(p[i * 3] + r) / (2 * r), 1 - (p[i * 3 + 2] + r) / (2 * r)], i * 2);
    g.setAttribute("uv", new THREE.BufferAttribute(u, 2));
    g.computeVertexNormals();
    const me = new THREE.Mesh(g, m);
    me.receiveShadow = true;
    group.add(me);
    return me;
  };
  const wetY = q.wet ? W(0, 0) + 1 : undefined;
  const gm = cg ? rockMaterial(cg.color, { unit: cg.unit ?? 2, moss: cg.moss ?? 0.3, layer: cg.layer, crack: cg.crack ?? 0.4, wet: wetY, turf: { map: q.tex, lo: cg.lo ?? 0.6, hi: cg.hi ?? 0.82 } }) : new THREE.MeshStandardMaterial({ map: q.tex, roughness: 0.96 });
  const land = q.tex ? mesh(pos, gm, true) : null; // 거리로 짓는 조각은 땅을 dioramaStreet가 깖
  if (land) smooth(land.geometry, Y, cg ? s * 0.7 : 1.5);
  const rock = cg ? rockMaterial(cg.color, { unit: cg.unit ?? 2, moss: cg.moss ?? 0.3, layer: cg.layer, crack: cg.crack ?? 0.4, wet: wetY }) : rockMaterial(o.rockColor ?? "#a39685", { unit: 1.6, moss: 0.3, layer: 0.5, wet: wetY });
  mesh(rk, rock);
  mesh(wall, q.rocky && (o.cliff || o.edge || o.sculpt) ? rock : new THREE.MeshStandardMaterial({ color: "#a8a398", roughness: 0.92 }));
  if (wp.length) mesh(wp, waterMaterial(night, o.water));
  // 네모 옆 단면: 흙(위는 짙은 겉흙)·물
  const soil: number[] = [], top: number[] = [];
  for (let e = 0; e < 4; e++)
    for (let i = 0; i < N; i++) {
      const P = (k: number): [number, number] => {
        const t = -r + k * s;
        return e === 0 ? [t, r] : e === 1 ? [-t, -r] : e === 2 ? [r, -t] : [-r, t];
      };
      const [ax, az] = P(i), [bx, bz] = P(i + 1);
      const quad = (out: number[], a0: number, a1: number, b0: number, b1: number) => out.push(ax, a0, az, bx, b0, bz, bx, b1, bz, ax, a0, az, bx, b1, bz, ax, a1, az);
      if (d(ax, az) + 14 * sand(ax, az) > 0 && d(bx, bz) + 14 * sand(bx, bz) > 0) {
        const ya = Y(ax, az), yb = Y(bx, bz), ta = Math.min(ya, 0.9), tb = Math.min(yb, 0.9);
        quad(top, ya - ta, ya, yb - tb, yb);
        quad(soil, -0.4, ya - ta, -0.4, yb - tb);
      }
      if (d(ax, az) < 2 || d(bx, bz) < 2) quad(sideW, -0.4, W(ax, az), -0.4, W(bx, bz));
    }
  mesh(top, new THREE.MeshStandardMaterial({ color: "#6b5844", roughness: 1 }));
  mesh(soil, rockMaterial("#8f7a62", { unit: 2, layer: 0.6 }));
  mesh(sideW, new THREE.MeshStandardMaterial({ color: night ? "#10303c" : "#2c7e8d", roughness: 0.25 }));
}

/** 땅 메시 법선을 높이 식에서 (격자 줄이 비치지 않게) */
function smooth(g: THREE.BufferGeometry, Y: (x: number, z: number) => number, e = 1.5) {
  const p = g.getAttribute("position") as THREE.BufferAttribute, n = g.getAttribute("normal") as THREE.BufferAttribute;
  const memo = new Map<number, [number, number, number]>();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), k = Math.round(x * 20) * 100003 + Math.round(z * 20);
    let v = memo.get(k);
    if (!v) {
      const gx = (Y(x - e, z) - Y(x + e, z)) / (2 * e), gz = (Y(x, z - e) - Y(x, z + e)) / (2 * e), l = Math.hypot(gx, 1, gz);
      memo.set(k, (v = [gx / l, 1 / l, gz / l]));
    }
    n.setXYZ(i, v[0], v[1], v[2]);
  }
}

/** 벽돌빛을 바랜 붉은 갈색으로, 마을 집은 흰·미색 회벽을 섞어 */
const PLASTER = ["#efece4", "#e6e0d2", "#f3f1ea", "#dcd8cc", "#e9dcc6", "#d6dcdc", "#e8d8cc"].map((c) => new THREE.Color(c)), FADED = new THREE.Color("#b58e78");
function soften(kd: number, c: { wall: THREE.Color; roof: THREE.Color }, i: number, village: boolean) {
  const u = ((i * 104729) % 211) / 211;
  if (village && u < 0.72) return { wall: PLASTER[i % PLASTER.length], roof: c.roof };
  return kd === 2 ? { wall: c.wall.clone().lerp(FADED, 0.5 + 0.3 * u), roof: c.roof } : c;
}
/** 비탈지붕: 긴 축을 따라 용마루가 있는 모임지붕 (골 무늬는 줄로 진하기를 번갈아) */
const TILE = ["#48688a", "#96604a", "#7d5145", "#587363", "#74767a", "#566473", "#8c6e58"].map((c) => new THREE.Color(c));
function pitched(p: number[], cx: number, cz: number, ax: number, area: number, y: number, i: number) {
  const ux = Math.cos(ax), uz = Math.sin(ax);
  let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
  for (let k = 0; k < p.length; k += 2) {
    const dx = p[k] - cx, dz = p[k + 1] - cz, a = dx * ux + dz * uz, b = -dx * uz + dz * ux;
    a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b);
  }
  if (area < (a1 - a0) * (b1 - b0) * 0.74) return null;
  a0 -= 0.55; a1 += 0.55; b0 -= 0.55; b1 += 0.55;
  const L = a1 - a0, D = b1 - b0;
  if (D > L * 1.02 || D > 13 || D < 3) return null;
  const rise = Math.min(2.6, D * 0.24), hip = i % 3 ? D * 0.42 : 0, m = (b0 + b1) / 2, pos: number[] = [], col: number[] = [], c = TILE[(i * 31) % TILE.length];
  const P = (a: number, b: number, h: number) => [cx + a * ux - b * uz, y + h, cz + a * uz + b * ux];
  const tri = (A: number[], B: number[], C: number[], k: number) => {
    pos.push(...A, ...B, ...C);
    for (let q = 0; q < 3; q++) col.push(c.r * k, c.g * k, c.b * k);
  };
  const n = Math.max(3, Math.round(L / 0.9));
  // 앞뒤 비탈: 골마다 밝기를 바꿈
  for (const s of [-1, 1]) {
    const be = s < 0 ? b0 : b1;
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n, e0 = a0 + L * t0, e1 = a0 + L * t1, r0 = Math.min(a1 - hip, Math.max(a0 + hip, e0)), r1 = Math.min(a1 - hip, Math.max(a0 + hip, e1)), q = k % 2 ? 1 : 0.84;
      const A = P(e0, be, 0), B = P(e1, be, 0), C = P(r1, m, rise), E = P(r0, m, rise);
      if (s > 0) {
        tri(A, B, C, q);
        if (r1 - r0 > 0.02) tri(A, C, E, q);
      } else {
        tri(B, A, C, q);
        if (r1 - r0 > 0.02) tri(A, E, C, q);
      }
    }
  }
  // 양옆: 모임지붕 비탈 또는 박공 벽
  tri(P(a0, b0, 0), P(a0, b1, 0), P(a0 + hip, m, rise), hip ? 0.92 : 1.5);
  tri(P(a1, b1, 0), P(a1, b0, 0), P(a1 - hip, m, rise), hip ? 0.92 : 1.5);
  // 처마 밑면
  tri(P(a0, b0, 0), P(a1, b0, 0), P(a1, b1, 0), 0.6);
  tri(P(a0, b0, 0), P(a1, b1, 0), P(a0, b1, 0), 0.6);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function buildings(night: boolean, group: THREE.Group, list: { p: number[]; b: number[]; i: number }[], Y: (x: number, z: number) => number, parts: Awaited<ReturnType<typeof hanokKitParts>> | null, o: SliceOpt, court: (x: number, z: number) => boolean) {
  const roofs: THREE.BufferGeometry[] = [];
  const geos: THREE.BufferGeometry[] = [], canopy: THREE.BufferGeometry[] = [];
  const props = new RoofProps();
  const trad = list.filter((q) => q.b[1] === 1 && areaOf(q.p) > 12);
  let left = trad;
  if (parts && trad.length) {
    const k = buildHanokKit(trad.map((q) => ({ pts: q.p, palace: court(...mid(q.p)), seed: q.i })), parts, (x, z) => Y(x, z) - 0.05, night);
    group.add(k.group);
    left = k.fallback.map((i) => trad[i]);
  }
  for (const { p, b, i } of [...list.filter((q) => q.b[1] !== 1), ...left]) {
    const [cx, cz] = mid(p), area = areaOf(p), h = Math.max(3, b[0]);
    const sc = 1 - 0.002 - 0.004 * (((i * 7919) % 97) / 97);
    const sh = new THREE.Shape();
    let lo = 1e9, hi = -1e9, per = 0, sxx = 0, szz = 0, sxz = 0;
    for (let k = 0; k < p.length; k += 2) {
      const x = cx + (p[k] - cx) * sc, z = cz + (p[k + 1] - cz) * sc, y = Y(p[k], p[k + 1]), n = (k + 2) % p.length;
      sh[k ? "lineTo" : "moveTo"](x, -z);
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
      per += Math.hypot(p[n] - p[k], p[n + 1] - p[k + 1]);
      sxx += (p[k] - cx) ** 2;
      szz += (p[k + 1] - cz) ** 2;
      sxz += (p[k] - cx) * (p[k + 1] - cz);
    }
    const flat = Math.min(hi, lo + 3.2); // 비탈이면 1층 바닥은 낮은 쪽에 가깝게
    if (b[1] === 2) {
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, flat + h - 0.45, 0);
      canopy.push(g.toNonIndexed());
      for (let k = 0; k < p.length; k += 2) canopy.push(new THREE.BoxGeometry(0.35, h, 0.35).toNonIndexed().translate(p[k] + (cx - p[k]) * 0.05, flat + h / 2, p[k + 1] + (cz - p[k + 1]) * 0.05));
      continue;
    }
    const g0 = new THREE.ExtrudeGeometry(sh, { depth: flat + h - lo + 0.6, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, lo - 0.6, 0);
    const g = g0.index ? g0.toNonIndexed() : g0;
    g.deleteAttribute("uv");
    const kd = buildingKind(h, area, per, i), own = o.paint?.(cx, cz, area, h, i), { wall, roof } = own ? { wall: new THREE.Color(own[0]), roof: new THREE.Color(own[1]) } : soften(kd, buildingColors(kd, h, i), i, !!o.gable);
    const n = g.getAttribute("normal"), col = new Float32Array(n.count * 3);
    for (let k = 0; k < n.count; k++) (n.getY(k) > 0.6 ? roof : wall).toArray(col, k * 3);
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    tagBuilding(g, kd, flat, h);
    geos.push(g);
    const ax = 0.5 * Math.atan2(2 * sxz, sxx - szz);
    if (o.gable && h < 8 && area < 190 && area > 24 && ((i * 7919) % 101) / 101 < o.gable) {
      const q = pitched(p, cx, cz, ax, area, flat + h, i);
      if (q) {
        roofs.push(q);
        continue;
      }
    }
    props.add(kd, i, cx, cz, flat + h, ax, wall, (x, z) => inP(p, x, z), area);
  }
  if (roofs.length) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
    m.userData.grain = true;
    const me = new THREE.Mesh(mergeGeometries(roofs)!, m);
    me.castShadow = me.receiveShadow = true;
    group.add(me);
  }
  if (geos.length) {
    const m = realFacadeMaterial({ uNight: { value: night ? 0.45 : 0 }, uSnow: { value: 0 }, uGlass: { value: new THREE.Color(night ? "#1a2430" : "#2f4152") }, uWin: { value: 0.6 } });
    m.userData.grain = true;
    const me = new THREE.Mesh(mergeGeometries(geos)!, m);
    me.castShadow = me.receiveShadow = true;
    group.add(me);
    for (const m of props.build()) group.add(m); // 빈 목록을 펼쳐 넣으면 three.js가 경고함
  }
  if (canopy.length) {
    const me = new THREE.Mesh(mergeGeometries(canopy)!, new THREE.MeshStandardMaterial({ color: "#a9aaa6", roughness: 0.7 }));
    me.castShadow = true;
    group.add(me);
  }
}

/** 물 위를 지나는 길: 상판·난간·교각 */
function bridges(c: SliceCtx) {
  const { b, kit, d, r } = c;
  const slab = kit.M("#b3afa6", undefined, { roughness: 0.9 }), rail = kit.M("#d6d8d8", undefined, { roughness: 0.6 }), asp = kit.M("#5d5e61", undefined, { roughness: 0.95 });
  for (const { w, p } of c.roads) {
    for (const q of inside([0, ...p], 1, r + 6, 0, 0, 3)) {
      let s = -1;
      const n = q.length / 2;
      for (let i = 0; i <= n; i++) {
        const wet = i < n && d(q[i * 2], q[i * 2 + 1]) < -0.5;
        if (wet && s < 0) s = i;
        if (!wet && s >= 0) {
          const a = Math.max(0, s - 1), e = Math.min(n - 1, i);
          const len = (e - a) * 3;
          if (len > 6) {
            const ya = c.H(q[a * 2], q[a * 2 + 1]), ye = d(q[e * 2], q[e * 2 + 1]) > 0 ? c.H(q[e * 2], q[e * 2 + 1]) : Math.max(ya, c.sea + 4);
            const y0 = d(q[a * 2], q[a * 2 + 1]) > 0 ? ya : Math.max(ye, c.sea + 4), rise = Math.min(2.2, len * 0.02);
            const Yb = (t: number) => y0 + (ye - y0) * t + rise * Math.sin(Math.PI * t) + 0.05;
            for (let k = a; k < e; k++) {
              const x0 = q[k * 2], z0 = q[k * 2 + 1], x1 = q[k * 2 + 2], z1 = q[k * 2 + 3], t = (k + 0.5 - a) / (e - a), L = Math.hypot(x1 - x0, z1 - z0) + 0.3, ry = -Math.atan2(z1 - z0, x1 - x0), y = Yb(t);
              b.box(L, 0.9, w + 2.4, slab, (x0 + x1) / 2, y - 0.92, (z0 + z1) / 2, ry);
              b.box(L, 0.04, w, asp, (x0 + x1) / 2, y - 0.02, (z0 + z1) / 2, ry);
              for (const sd of [-1, 1]) {
                const ex = -((z1 - z0) / L) * sd * (w / 2 + 1), ez = ((x1 - x0) / L) * sd * (w / 2 + 1);
                b.box(L, 0.1, 0.1, rail, (x0 + x1) / 2 + ex, y + 1, (z0 + z1) / 2 + ez, ry);
                b.box(0.1, 1, 0.1, rail, x0 + ex, y, z0 + ez, ry);
              }
              if ((k - a) % 8 === 4) b.box(1.4, y - 0.9, Math.max(2, w * 0.7), slab, x0, 0, z0, ry);
            }
          }
          s = -1;
        }
      }
    }
  }
}

function trees(c: SliceCtx, o: SliceOpt, ox: number, oz: number) {
  const { r, rnd, what, H, d, data } = c;
  const T: DioSpots["trees"] = [];
  const put = (x: number, z: number, h: number, k: TreeKind) => T.push([x, H(x, z) - 0.05, z, h, k]);
  const near = new Set<string>();
  const free = (x: number, z: number, g: number) => {
    const i = Math.round(x / g), j = Math.round(z / g);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (near.has(i + a + "," + (j + b))) return false;
    near.add(i + "," + j);
    return true;
  };
  const wood = o.wood ?? 1;
  const kinds: TreeKind[] = o.park ?? (o.autumn ? ["yellow", "leaf", "pine", "yellow"] : ["leaf", "leaf", "pine", "bush"]);
  // 공원·숲
  const forest = (data.f ?? []).filter((f) => f[0] === 1).map((f) => f.slice(1).map((v, k) => v - (k % 2 ? oz : ox)));
  const inF = (x: number, z: number) => o.forest?.(x, z) || forest.some((f) => inP(f, x, z));
  const cap = o.maxTrees ?? 1500, step = Math.max(3.2, Math.sqrt((4 * r * r) / (cap * 1.75)));
  for (let x = -r + 2; x < r - 2; x += step)
    for (let z = -r + 2; z < r - 2; z += step) {
      const px = x + (rnd() - 0.5) * step, pz = z + (rnd() - 0.5) * step;
      if (d(px, pz) < 3 || c.sand(px, pz) > 0.3) continue;
      const w = what(px, pz);
      const f = inF(px, pz);
      if (w !== 4 && !(f && w === 0)) continue;
      if (rnd() > (f ? 0.92 : 0.2) * wood) continue;
      if (what(px + 1.5, pz) === 1 || what(px - 1.5, pz) === 1 || what(px, pz + 1.5) === 1 || what(px, pz - 1.5) === 1) continue;
      const k = f ? (rnd() < 0.55 ? "pine" : o.autumn ? "yellow" : "leaf") : kinds[Math.floor(rnd() * kinds.length)];
      put(px, pz, k === "bush" ? 1.6 + rnd() * 1.6 : ((f ? 7 : 5.5) + rnd() * 5) * (f ? Math.min(1.9, Math.max(1, step / 6.5)) : 1), k);
    }
  // 가로수
  if (o.street !== null)
    for (const { w, p } of c.roads) {
      if (w < 10) continue;
      for (const q of inside([0, ...p], 1, r - 1, 0, 0, 9))
        for (const s of [-1, 1]) {
          const e = shift(q, s * (w / 2 + 1.7));
          for (let i = 0; i + 1 < e.length; i += 2) {
            const [x, z] = [e[i], e[i + 1]];
            if (d(x, z) < 1 || ![0, 4, 5].includes(what(x, z)) || !free(x, z, 5)) continue;
            put(x, z, 6 + rnd() * 2.4, o.street ?? "leaf");
          }
        }
    }
  while (T.length > cap) T.splice(Math.floor(rnd() * T.length), 1);
  c.spots.trees.push(...T);
}

/** 달리는 차·선 차·걷는 사람 */
function traffic(c: SliceCtx, o: SliceOpt, ox: number, oz: number) {
  const { r, rnd, H, d, spots, data } = c;
  const lift = (p: number[]) => {
    const o3: number[] = [];
    for (let i = 0; i + 1 < p.length; i += 2) o3.push(p[i], H(p[i], p[i + 1]) + 0.02, p[i + 1]);
    return o3;
  };
  const dry = (p: number[]) => {
    for (let i = 0; i + 1 < p.length; i += 2) if (d(p[i], p[i + 1]) < 0.5) return false;
    return true;
  };
  const len = (p: number[]) => {
    let l = 0;
    for (let i = 2; i + 1 < p.length; i += 2) l += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    return l;
  };
  const cars = o.cars ?? 1, ppl = o.people ?? 1;
  const walk: number[][] = [];
  for (const { w, p } of c.roads)
    for (const q of inside([0, ...p], 1, r * 0.985, 0, 0, 6)) {
      const L = len(q);
      if (L < 12 || !dry(q)) continue;
      if (w >= 8 && cars > 0)
        for (const s of [1, -1])
          for (let ln = 0; ln < Math.max(1, Math.floor(w / 2 / 3.2)); ln++) {
            const e = shift(s > 0 ? q : flip(q), 1.7 + ln * 3.2);
            const n = Math.round((L / 34) * cars * (0.5 + rnd()));
            for (let i = 0; i < n; i++) spots.cars!.push({ p: lift(e), sp: 7 + (w > 14 ? 4 : 0) + ln, s: (i / n) * L + rnd() * 9, v: rnd() });
          }
      walk.push(w >= 8 ? shift(q, w / 2 + 1.6) : q, w >= 8 ? shift(q, -w / 2 - 1.6) : shift(q, 0.9));
    }
  for (const k of data.k ?? []) for (const q of inside(k, 0, r * 0.985, ox, oz, 6)) if (len(q) > 12 && dry(q)) walk.push(q, q);
  // 주차장에 선 차
  for (const p of data.p ?? []) {
    const [mx, mz] = mid(p);
    if (Math.abs(mx - ox) > r || Math.abs(mz - oz) > r) continue;
    let L = 0, a = 0;
    for (let i = 0, j = p.length - 2; i + 1 < p.length; j = i, i += 2) {
      const l = Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1]);
      if (l > L) {
        L = l;
        a = Math.atan2(p[i + 1] - p[j + 1], p[i] - p[j]);
      }
    }
    const ca = Math.cos(a), sa = Math.sin(a);
    for (let v = -60; v <= 60; v += 16)
      for (let u = -90; u <= 90; u += 2.5) {
        const lx = u + 1.25, lz = v + 2.5, x = mx + lx * ca - lz * sa, z = mz + lx * sa + lz * ca;
        if (rnd() > 0.55 || !inP(p, x, z) || !inP(p, x - sa * 2.2, z + ca * 2.2) || !inP(p, x + sa * 2.2, z - ca * 2.2) || Math.abs(x - ox) > r - 3 || Math.abs(z - oz) > r - 3 || c.what(x - ox, z - oz) !== 0 || spots.cars!.length > 340) continue;
        const px = x - ox, pz = z - oz, dx = sa * (rnd() < 0.5 ? 1 : -1), dz = ca * (dx === sa ? -1 : 1);
        spots.cars!.push({ p: [px, H(px, pz) + 0.02, pz, px + dx, H(px, pz) + 0.02, pz + dz], sp: 0, s: 0, v: rnd() });
      }
  }
  const tot = walk.reduce((s, p) => s + len(p), 0);
  const N = Math.min(260, Math.round((tot / 24) * ppl));
  for (let i = 0; i < N && walk.length; i++) {
    let t = rnd() * tot, k = 0;
    while (k < walk.length - 1 && (t -= len(walk[k])) > 0) k++;
    const p = shift(walk[k], (rnd() - 0.5) * 1.6);
    spots.walks!.push({ p: lift(rnd() < 0.5 ? p : flip(p)), sp: 0.9 + rnd() * 0.5, s: rnd() * len(p), v: rnd() });
  }
}

/** 물가 따라 바윗덩이 */
export function shoreRocks(c: SliceCtx, o: { per?: number; size?: [number, number]; color?: string; band?: [number, number]; ok?: (x: number, z: number) => boolean }) {
  const { r, rnd, d, g } = c, m = rockMaterial(o.color ?? "#978a79", { unit: 1.2, moss: 0.1, wet: c.sea + 0.7 });
  const list: [number, number, number][] = [];
  const st = 2.2 / Math.sqrt(o.per ?? 1), [a, b] = o.size ?? [0.7, 2.4], [f0, f1] = o.band ?? [-5, 2.2];
  for (let x = -r + 1; x < r - 1; x += st)
    for (let z = -r + 1; z < r - 1; z += st) {
      const px = x + (rnd() - 0.5) * st, pz = z + (rnd() - 0.5) * st, q = d(px, pz);
      if (q > f1 || q < f0 || c.sand(px, pz) > 0.15 || rnd() < 0.45 || (o.ok && !o.ok(px, pz))) continue;
      list.push([px, pz, a + (b - a) * rnd() * rnd()]);
    }
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let k = 0; k < 4; k++) {
    const L = list.filter((_, i) => i % 4 === k);
    if (!L.length) continue;
    const im = new THREE.InstancedMesh(boulderGeo(k * 5 + 3, 2), m, L.length);
    L.forEach(([x, z, s], i) => {
      q.setFromEuler(e.set(rnd() * 0.5, rnd() * 6.3, rnd() * 0.5));
      im.setMatrixAt(i, mt.compose(new THREE.Vector3(x, c.sea + s * 0.12, z), q, new THREE.Vector3(s * (0.9 + rnd() * 0.5), s * (0.55 + rnd() * 0.4), s)));
    });
    im.castShadow = im.receiveShadow = true;
    g.add(im);
  }
}

export { grassMaterial, inside, inP };
