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
 */
import * as THREE from "three";
import { makeKit } from "./dioramaKit";
import { glbCached, loadGlb, type GlbPart } from "./glbModel";

export const GB_GLB = "gyeongbok-pavilions.glb";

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
}

export const GB_SPOTS: Spot[] = [
  { node: "Gyeonghoeru", pin: "gyeonghoeru", lat: 37.5797502, lon: 126.975967, ry: 0, hx: 30, hz: 20, top: 20.9 },
  { node: "Hyangwonjeong", pin: "hyangwonjeong", lat: 37.5823816, lon: 126.9770499, ry: 0, hx: 15, hz: 15, top: 12.4 },
  { node: "Sujeongjeon", lat: 37.5789711, lon: 126.9759514, ry: -0.037, hx: 17, hz: 16, top: 13, hall: true },
  { node: "Sajeongjeon", lat: 37.5790683, lon: 126.9770027, ry: -0.0487, hx: 13.5, hz: 10.5, top: 14, hall: true },
  { node: "Gangnyeongjeon", lat: 37.5795297, lon: 126.9770239, ry: -0.0303, hx: 20, hz: 18, top: 14, hall: true },
  { node: "Gyotaejeon", lat: 37.5799153, lon: 126.9770565, ry: -0.0179, hx: 17, hz: 12, top: 13, hall: true },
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
    GB_water: M(night ? "#1d4b6b" : "#3fa7c9", undefined, { roughness: 0.15, metalness: 0.2, ...glow("#0d3550", 0.6) }),
    GB_grass: M("#6f9e52", undefined, { roughness: 1 }),
    GB_earth: M("#c8b994", undefined, { roughness: 1 }),
    GB_pine: M("#355f3c", undefined, { roughness: 0.9, flatShading: true }),
    GB_bark: M("#5e4030", undefined, { roughness: 1 }),
    GB_leaf: M("#7d9a4a", undefined, { roughness: 0.9, flatShading: true }),
    GB_white: M("#eeece4", undefined, { roughness: 0.8 }),
    GB_gold: M("#c9a34a", undefined, { roughness: 0.45, metalness: 0.4, ...glow("#5a4210", 0.3) }),
  });
  return out;
}

export function gbMeshes(parts: GlbPart[], node: string, mats: Record<string, THREE.Material>, into: THREE.Object3D) {
  for (const p of parts) {
    if (p.node !== node) continue;
    const m = new THREE.Mesh(p.geo.clone(), mats[p.mat] ?? mats.GB_granite);
    m.castShadow = p.mat !== "GB_water";
    m.receiveShadow = true;
    into.add(m);
  }
}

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
    const y = s.hall ? o.heightAt(x, z) + 0.55 : 0.5;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = s.ry;
    group.add(g);
    placed.push([s, g]);
    clears.push({ x, z, r: s.hall ? Math.hypot(s.hx, s.hz) * 0.8 : s.node === "Gyeonghoeru" ? 24 : 9 });
    feet.push({ x, z, ry: s.ry, hx: s.hx, hz: s.hz });
    if (s.pin) tops.set(s.pin, new THREE.Vector3(x, y + s.top + 3, z));
  }
  if (!placed.length) return null;
  const mats = gbMaterials(o.night);
  const fill = (parts: GlbPart[]) => {
    for (const [s, g] of placed) gbMeshes(parts, s.node, mats, g);
  };
  const have = glbCached(GB_GLB);
  let ready: Promise<void> | undefined;
  if (have) fill(have);
  else
    ready = loadGlb(GB_GLB)
      .then(fill)
      .catch(() => undefined);
  return { group, clears, feet, tops, ready };
}
