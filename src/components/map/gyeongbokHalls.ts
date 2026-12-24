/**
 * 경복궁 경회루·향원정·주변 전각 (실물 크기, 단위 m, 북쪽 = -z)
 *
 * 모양은 블렌더(bpy)로 지은 `public/models/gyeongbok-pavilions.glb` (`scripts/blender/gyeongbok_pavilions.py`).
 * glb 노드(블렌더 오브젝트)마다 원점 = OSM 윤곽 가운데:
 *  - Gyeonghoeru: 경회루 (연못 호안·기단·돌기둥 48·2층 누각·팔작지붕·돌다리 셋·섬 둘)
 *  - Hyangwonjeong: 향원정 (육각 2층 정자·섬·취향교)
 *  - Sujeongjeon·Sajeongjeon·Gangnyeongjeon·Gyotaejeon: 수정전·사정전·강녕전·교태전
 *  - …Water(물)·…Ground(연못 둘레 땅): 디오라마 창에서만 — 지도엔 지도 물·땅이 이미 있음
 * glb 재질 이름 GB_<키>는 디오라마 키트 재질(makeKit)로, 키트에 없는 것(물·잔디·흙·솔잎 등)은 여기서 바꿈.
 * 디오라마 창(연못째)은 gyeongbokHallsDio.ts.
 * 근정전은 기존 경복궁 모형(dioramaModels.ts·landmarks.ts) 그대로 — 여기 전각은 그 둘레(지우는 원) 밖에만 놓음.
 *
 * 창덕궁 후원 부용지 일곽·창경궁 대온실은 `public/models/changdeok-garden.glb` (`scripts/blender/changdeok_garden.py`):
 *  - Buyongji: 부용지 호안·섬·부용정·영화당·어수문·화계·주합루·서향각 (원점 = 연못 가운데)
 *  - Daeonsil: 대온실·앞뜰 분수·화단 (원점 = OSM 본채 가운데)
 *
 * 운현궁은 `public/models/unhyeongung.glb` (`scripts/blender/unhyeongung.py`): 노안당·노락당·이로당·행각·대문·담·양관을 한 노드로.
 * 단청 없는 집이라 재질은 hanokMaterials.ts (GB_h*)
 */
import * as THREE from "three";
import { makeKit } from "./dioramaKit";
import { waterMaterial } from "./dioramaLook";
import { glbCached, loadGlb, type GlbPart } from "./glbModel";
import { hanokMaterials } from "./hanokMaterials";

export const GB_GLB = "gyeongbok-pavilions.glb";
export const CG_GLB = "changdeok-garden.glb";
export const UH_GLB = "unhyeongung.glb";

/** 노드마다 지도 자리 (OSM 윤곽 가운데) · 돌린 각(three rotation.y) · 나무를 비울 반너비 · 꼭대기 높이 */
interface Spot {
  node: string;
  /** 핀(장소) id — 있으면 지도 핀을 이 모형 꼭대기에 */
  pin?: string;
  lat: number;
  lon: number;
  ry: number;
  hx: number;
  hz: number;
  top: number;
  /** 전각: 기존 궁궐 모형이 지운 자리 안이면 놓지 않음 (경회루·향원정은 연못째라 늘 놓음) */
  hall?: boolean;
  /** glb 파일 (기본 GB_GLB) */
  glb?: string;
  /** 땅 위에 (높이 heightAt + 0.55) — hall이 아니어도. 없으면 연못 모형이라 y 0.5 */
  ground?: boolean;
  /** 나무 비울 네모 가운데 (노드 좌표 [x, z], 기본 원점) */
  feetAt?: [number, number];
  /** 나무 비울 네모를 여럿으로 (노드 좌표 [x, z, 반너비, 반깊이]) — 있으면 hx·hz·feetAt 대신 */
  feets?: [number, number, number, number][];
  /** 지울 OSM 건물 원 (노드 좌표 [x, z, 반지름]) — 없으면 원점에 한 원 */
  clr?: [number, number, number][];
  /** 핀 자리 (노드 좌표 [x, z], 기본 원점) */
  pinAt?: [number, number];
}

export const GB_SPOTS: Spot[] = [
  { node: "Gyeonghoeru", pin: "gyeonghoeru", lat: 37.5797502, lon: 126.975967, ry: 0, hx: 30, hz: 20, top: 20.9 },
  { node: "Hyangwonjeong", pin: "hyangwonjeong", lat: 37.5823816, lon: 126.9770499, ry: 0, hx: 15, hz: 15, top: 12.4 },
  { node: "Sujeongjeon", lat: 37.5789711, lon: 126.9759514, ry: -0.037, hx: 17, hz: 16, top: 13, hall: true },
  { node: "Sajeongjeon", lat: 37.5790683, lon: 126.9770027, ry: -0.0487, hx: 13.5, hz: 10.5, top: 14, hall: true },
  { node: "Gangnyeongjeon", lat: 37.5795297, lon: 126.9770239, ry: -0.0303, hx: 20, hz: 18, top: 14, hall: true },
  { node: "Gyotaejeon", lat: 37.5799153, lon: 126.9770565, ry: -0.0179, hx: 17, hz: 12, top: 13, hall: true },
  // 창덕궁 후원 부용지 일곽: 연못 긴 변을 따라 돌림, 핀은 부용정 위. 부용정·주합루·서향각·어수문·영화당 OSM 상자를 지움
  {
    node: "Buyongji", pin: "buyongji", glb: CG_GLB, lat: 37.581693, lon: 126.992886, ry: 0.3814,
    hx: 46, hz: 46, feetAt: [0, -20], top: 7.5, pinAt: [0.5, 16.4],
    clr: [[0.5, 15.9, 6], [2.1, -44.4, 12], [-22.5, -47.4, 13], [-4.1, -26, 5], [31.2, -12.3, 9]],
  },
  // 창경궁 대온실: 남쪽 앞뜰(분수·화단)까지
  {
    node: "Daeonsil", pin: "daeonsil", glb: CG_GLB, lat: 37.582982, lon: 126.994045, ry: 0.2558,
    hx: 20, hz: 22, feetAt: [0, 5], top: 11.5, ground: true, clr: [[0, -1, 19]],
  },
  // 운현궁: OSM엔 경내 전체가 한옥 한 채로 들어 있어(큰 지붕 하나로 그려짐) 그 상자와 안의 건물·양관·임시 무대를 지움. 핀은 노락당 위
  {
    node: "Unhyeongung", pin: "t127454", glb: UH_GLB, lat: 37.576155, lon: 126.987193, ry: 0.27145,
    hx: 60, hz: 62, top: 9.5, ground: true, pinAt: [9.5, 6],
    feets: [[-11, 3, 39, 47], [4.5, -60, 18, 15], [48, 7, 20, 43]],
    clr: [
      [3.3, -26.1, 3], [-4.7, -9.4, 3], [0.9, 16.6, 3], [-26.9, -33.1, 4], [47.5, 15.8, 6], [-31.6, 42.9, 4], [1.4, -54.7, 4],
      [2.6, -68.6, 4], [-46.1, 8.4, 6], [-30.8, -19, 5], [7.5, 3.5, 5],
    ],
  },
];

/** glb 재질 이름 → 재질 (부를 때마다 새로: 지도는 다시 지을 때 재질을 버림) */
export function gbMaterials(night: boolean): Record<string, THREE.Material> {
  const kit = makeKit(night);
  const { M } = kit;
  const out: Record<string, THREE.Material> = {};
  for (const [k, v] of Object.entries(kit.m)) out[`GB_${k}`] = v;
  const glow = (c: string, i: number) => (night ? { emissive: new THREE.Color(c), emissiveIntensity: i } : {});
  Object.assign(out, {
    GB_floor: M("#8d6a48", undefined, { roughness: 0.8 }),
    GB_water: waterMaterial(night, { deep: "#2f5a55", shallow: "#6f9a86", wave: 0.35 }),
    GB_grass: M("#6f9e52", undefined, { roughness: 1 }),
    GB_earth: M("#c8b994", undefined, { roughness: 1 }),
    GB_pine: M("#355f3c", undefined, { roughness: 0.9, flatShading: true }),
    GB_bark: M("#5e4030", undefined, { roughness: 1 }),
    GB_leaf: M("#7d9a4a", undefined, { roughness: 0.9, flatShading: true }),
    GB_white: M("#eeece4", undefined, { roughness: 0.8 }),
    GB_gold: M("#c9a34a", undefined, { roughness: 0.45, metalness: 0.4, ...glow("#5a4210", 0.3) }),
    // 대온실 유리: 반투명, 밤엔 안에서 불빛
    GB_glass: M(night ? "#ffd9a0" : "#bfe3ec", undefined, {
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: night ? 0.55 : 0.38,
      depthWrite: false,
      side: THREE.DoubleSide,
      ...glow("#ffb867", 0.9),
    }),
    GB_hedge: M("#4f6e3a", undefined, { roughness: 1, flatShading: true }),
    GB_flower: M("#d9738c", undefined, { roughness: 0.9 }),
    GB_tileFloor: M("#b58b6e", undefined, { roughness: 0.85 }),
  });
  return out;
}

export function gbMeshes(parts: GlbPart[], node: string, mats: Record<string, THREE.Material>, into: THREE.Object3D) {
  for (const p of parts) {
    if (p.node !== node) continue;
    const m = new THREE.Mesh(p.geo.clone(), mats[p.mat] ?? mats.GB_granite);
    m.name = p.mat;
    m.castShadow = p.mat !== "GB_water" && p.mat !== "GB_glass";
    m.receiveShadow = true;
    into.add(m);
  }
}

const xz = ([x, z]: [number, number]) => ({ x, z });

export interface GyeongbokHallsMap {
  group: THREE.Group;
  /** 지울 OSM 건물 자리 */
  clears: { x: number; z: number; r: number }[];
  /** 나무를 비울 바닥 (돌린 네모) */
  feet: { x: number; z: number; ry: number; hx: number; hz: number }[];
  /** 핀 id → 꼭대기 위치 */
  tops: Map<string, THREE.Vector3>;
  ready?: Promise<void>;
}

/**
 * 지도용: 지역 안에 드는 것만 제자리에. 연못(물·둘레 땅)은 지도 것을 쓰고 호안·건물만 —
 * 지도 물판(y 0.45) 위로 갓돌이 보이게 0.5 올림.
 * skip(x, z): 이미 다른 모형(근정전 일대 궁궐 모형)이 차지한 자리면 참 → 그 전각은 놓지 않음
 */
export function buildGyeongbokHallsMap(o: {
  night: boolean;
  toXZ: (lat: number, lon: number) => [number, number];
  heightAt: (x: number, z: number) => number;
  inArea: (x: number, z: number) => boolean;
  skip: (x: number, z: number) => boolean;
}): GyeongbokHallsMap | null {
  const group = new THREE.Group();
  group.name = "gyeongbokHalls";
  const clears: GyeongbokHallsMap["clears"] = [];
  const feet: GyeongbokHallsMap["feet"] = [];
  const tops = new Map<string, THREE.Vector3>();
  const placed: [Spot, THREE.Group][] = [];
  for (const s of GB_SPOTS) {
    const [x, z] = o.toXZ(s.lat, s.lon);
    if (!o.inArea(x, z)) continue;
    if (s.hall && o.skip(x, z)) continue;
    const y = s.hall || s.ground ? o.heightAt(x, z) + 0.55 : 0.5;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = s.ry;
    group.add(g);
    placed.push([s, g]);
    // 노드 좌표 [lx, lz] → 지도 (three rotation.y: 로컬 +x → (cos, -sin))
    const c = Math.cos(s.ry),
      sn = Math.sin(s.ry);
    const at = (lx: number, lz: number): [number, number] => [x + lx * c + lz * sn, z - lx * sn + lz * c];
    if (s.clr) for (const [lx, lz, r] of s.clr) clears.push({ ...xz(at(lx, lz)), r });
    else clears.push({ x, z, r: s.hall ? Math.hypot(s.hx, s.hz) * 0.8 : s.node === "Gyeonghoeru" ? 24 : 9 });
    for (const [fx, fz, hx, hz] of s.feets ?? [[...(s.feetAt ?? [0, 0]), s.hx, s.hz]]) feet.push({ ...xz(at(fx, fz)), ry: s.ry, hx, hz });
    if (s.pin) {
      const [px, pz] = at(...(s.pinAt ?? [0, 0]));
      tops.set(s.pin, new THREE.Vector3(px, y + s.top + 3, pz));
    }
  }
  if (!placed.length) return null;
  const mats = gbMaterials(o.night);
  if (placed.some(([s]) => s.glb === UH_GLB)) Object.assign(mats, hanokMaterials(o.night, true));
  const readies: Promise<void>[] = [];
  for (const file of new Set(placed.map(([s]) => s.glb ?? GB_GLB))) {
    const mine = placed.filter(([s]) => (s.glb ?? GB_GLB) === file);
    const fill = (parts: GlbPart[]) => {
      for (const [s, g] of mine) gbMeshes(parts, s.node, mats, g);
    };
    const have = glbCached(file);
    if (have) fill(have);
    else
      readies.push(
        loadGlb(file)
          .then(fill)
          .catch(() => undefined),
      );
  }
  const ready = readies.length ? Promise.all(readies).then(() => undefined) : undefined;
  return { group, clears, feet, tops, ready };
}
