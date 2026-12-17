/**
 * 블렌더로 지은 랜드마크 모형 (scripts/blender/seoul_palaces.py 등 → public/models/lm/<id>.glb, 장소마다 파일 하나)
 *
 * 원래 three.js 모형과 같은 원점·방향으로 지어서 현판·조명·걷는 길은 그대로 씀.
 * 처음 열 때 파일을 받는 동안 보이지 않는 크기 상자로 자리를 잡아 두고(지도 OSM 건물 지우기·카메라 맞추기용),
 * 받지 못하면(오프라인 등) 예전 three.js 모형으로 바꿔 채움.
 */
import * as THREE from "three";
import { makeKit } from "./dioramaKit";
import { glbCached, loadGlb, type GlbPart } from "./glbModel";
import { gbMaterials, gbMeshes } from "./gyeongbokHalls";

/** 크기 상자: [서 x, 북 z, 동 x, 남 z, 높이] */
export type LmBox = [number, number, number, number, number];

/** 이 묶음 glb들이 쓰는 재질 (gbMaterials 에 없는 것) */
export function lmMaterials(night: boolean): Record<string, THREE.Material> {
  const { M } = makeKit(night);
  return {
    GB_shin: M("#5d5a55", undefined, { roughness: 1 }),
    GB_bronze: M("#5f5a3c", undefined, { roughness: 0.45, metalness: 0.7 }),
    GB_lawn: M("#7cb85a", undefined, { roughness: 1 }),
    GB_sand: M("#d9cfb8", undefined, { roughness: 1 }),
    GB_cwStone: M("#e7e1d3", undefined, { roughness: 0.9 }),
    GB_cwGable: M("#c88f75", undefined, { roughness: 0.85 }),
    GB_granBuddha: M("#e4e0d6", undefined, { roughness: 0.9 }),
  };
}

function boundsBox(g: THREE.Object3D, box: LmBox) {
  const [x0, z0, x1, z1, h] = box;
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0).translate((x0 + x1) / 2, h / 2, (z0 + z1) / 2), new THREE.MeshBasicMaterial());
  m.visible = false;
  m.castShadow = m.receiveShadow = false;
  g.add(m);
  return m;
}

/**
 * g 안에 glb 노드 id 를 채움. 이미 받았으면 바로(undefined), 아니면 받은 뒤 채우는 promise.
 * fallback: 받지 못했을 때 부를 것 (예전 모형으로 바꾸기)
 */
export function lmInto(g: THREE.Object3D, id: string, night: boolean, box: LmBox, extra?: Record<string, THREE.Material>, fallback?: () => void): Promise<void> | undefined {
  boundsBox(g, box);
  const file = `lm/${id}.glb`;
  const fill = (parts: GlbPart[]) => {
    const mats = { ...gbMaterials(night), ...lmMaterials(night), ...extra };
    gbMeshes(parts, id, mats, g);
  };
  const have = glbCached(file);
  if (have) {
    fill(have);
    return undefined;
  }
  return loadGlb(file)
    .then(fill)
    .catch(() => fallback?.());
}

/**
 * 장소 하나를 통째로 glb 모형으로: deco(g) = 현판·조명 등 three.js 쪽 장식.
 * 받지 못하면 old(night)(예전 three.js 모형)의 내용으로 g 를 바꿔 채움 (장식은 예전 것에 들어 있음)
 */
export function lmGroup(id: string, night: boolean, box: LmBox, old: (night: boolean) => { group: THREE.Group }, deco: (g: THREE.Group) => void, extra?: Record<string, THREE.Material>) {
  const g = new THREE.Group();
  const keep = new Set<THREE.Object3D>();
  const fallback = () => {
    for (const c of [...g.children]) if (!keep.has(c)) g.remove(c);
    const o = old(night).group;
    for (const c of [...o.children]) g.add(c);
  };
  const ready = lmInto(g, id, night, box, extra, fallback);
  keep.add(g.children[0]);
  deco(g);
  return { group: g, ready };
}
