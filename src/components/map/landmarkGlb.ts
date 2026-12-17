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
import { graniteTexture } from "./granite";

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
    // 2차 (scripts/blender/seoul_modern.py): 무늬가 있는 것(GB_alu·GB_g63·GB_paint·GB_scale·GB_isl*·GB_shelf·GB_floorWood)은 장소마다 extra 로
    GB_alu: M("#d0d3d8", undefined, { roughness: 0.3, metalness: 0.6 }),
    GB_g63: M("#e0c27a", undefined, { roughness: 0.2, metalness: 0.15 }),
    GB_glassDark: M(night ? "#f3c98a" : "#2c3a44", undefined, { roughness: 0.15, metalness: 0.5, ...(night ? { emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 0.5 } : {}) }),
    GB_g63low: M("#55524b", undefined, { roughness: 0.3, metalness: 0.3, ...(night ? { emissive: new THREE.Color("#ffd99a"), emissiveIntensity: 0.35 } : {}) }),
    GB_fin: M("#9c7a3e", undefined, { roughness: 0.35, metalness: 0.7 }),
    GB_steel: M("#bdbdbd", undefined, { roughness: 0.35, metalness: 0.6 }),
    GB_steelWhite: M("#eef0f0", undefined, { roughness: 0.4, metalness: 0.2 }),
    GB_conc: M("#d9d2c4", undefined, { roughness: 0.85 }),
    GB_redBrick: M("#9a4b35", undefined, { roughness: 0.95, ...(night ? { emissive: new THREE.Color("#2a140c"), emissiveIntensity: 0.4 } : {}) }),
    GB_slate: M("#5f6d68", undefined, { roughness: 0.75 }),
    GB_copper: M("#5f8f80", undefined, { roughness: 0.55, metalness: 0.3 }),
    GB_stained: M("#3b4280", undefined, { roughness: 0.2, metalness: 0.2, ...(night ? { emissive: new THREE.Color("#ffcf86"), emissiveIntensity: 0.9 } : {}) }),
    GB_paint: M("#1d3f73", undefined, { roughness: 0.6 }),
    GB_metalGray: M("#8f9aa3", undefined, { roughness: 0.5, metalness: 0.2 }),
    GB_castle: M("#f3efe6", undefined, { roughness: 0.8, ...(night ? { emissive: new THREE.Color("#3a3020"), emissiveIntensity: 0.4 } : {}) }),
    GB_scale: M("#3f8ad3", undefined, { roughness: 0.35, metalness: 0.1 }),
    GB_winBlue: M("#5a6b85", undefined, { roughness: 0.25, metalness: 0.3, ...(night ? { emissive: new THREE.Color("#ffe0a0"), emissiveIntensity: 0.8 } : {}) }),
    GB_teal: M("#3fb3a6", undefined, { roughness: 0.5 }),
    GB_red: M("#e4533b", undefined, { roughness: 0.6 }),
    ...Object.fromEntries(
      ["#2a6fd6", "#f2c230", "#1d1d1d", "#2f9d58", "#e3352f"].map((c, i) => [`GB_ring${i + 1}`, M(c, undefined, { roughness: 0.4, ...(night ? { emissive: new THREE.Color(c), emissiveIntensity: 0.6 } : {}) })]),
    ),
    GB_flame: M("#ff9a2e", undefined, { emissive: new THREE.Color("#ff7a1a"), emissiveIntensity: 2 }),
    GB_isl1: M("#4e9c95", undefined, { roughness: 0.08, metalness: 0.55 }),
    GB_isl2: M("#5aa7a0", undefined, { roughness: 0.08, metalness: 0.55 }),
    GB_isl3: M("#6fb1ad", undefined, { roughness: 0.08, metalness: 0.55 }),
    GB_pont: M("#f4f5f6", undefined, { roughness: 0.5 }),
    GB_shelf: M("#b98552", undefined, { roughness: 0.8 }),
    GB_woodLight: M("#b98552", undefined, { roughness: 0.6 }),
    GB_floorWood: M("#c79a68", undefined, { roughness: 0.55 }),
    GB_railGlass: new THREE.MeshStandardMaterial({ color: "#d6ecf5", transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }),
    GB_skylight: new THREE.MeshStandardMaterial({ color: "#ebf0f4", transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }),
    // 3차 (scripts/blender/busan_gangwon.py): 무늬가 있는 것(GB_hWall·GB_flowerWall·GB_btShaft·GB_btGlass·GB_cine*·GB_sdGlass·GB_jdWall·GB_screen)은 장소마다 extra 로
    GB_rock: rockMat(night ? "#7d776f" : "#b3a796"),
    GB_rockDark: rockMat(night ? "#5d5852" : "#857b6e"),
    GB_needle: M("#2f5a35", undefined, { roughness: 0.95, flatShading: true }),
    GB_bronzeB: M("#7d6236", undefined, { roughness: 0.42, metalness: 0.75 }),
    GB_blossom: M("#f6c9d4", undefined, { roughness: 0.9, flatShading: true }),
    GB_blossom2: M("#fbe3e8", undefined, { roughness: 0.9, flatShading: true }),
    GB_bamboo: M("#6f8f3e", undefined, { roughness: 0.6 }),
    GB_bambooLeaf: M("#4f7d34", undefined, { roughness: 0.9, flatShading: true }),
    GB_lamp: M("#fff2c8", undefined, night ? { emissive: new THREE.Color("#ffd98a"), emissiveIntensity: 2 } : { roughness: 0.3 }),
    GB_sand2: M("#9a958c", undefined, { roughness: 1 }),
    GB_rail: M("#8a8580", undefined, { roughness: 0.4, metalness: 0.7 }),
    GB_sleeper: M("#5a4a3a", undefined, { roughness: 1 }),
    GB_redRoof: M("#c9472c", undefined, { roughness: 0.7 }),
    GB_orange: M("#e98a2f", undefined, { roughness: 0.5, metalness: 0.2 }),
    GB_hWood: M("#8a6a48", undefined, { roughness: 0.85 }),
    GB_onggi: M("#5b3a26", undefined, { roughness: 0.45, metalness: 0.1 }),
    GB_jdBlue: M("#3f6fb5", undefined, { roughness: 0.6 }),
    GB_statue: M("#c9a14b", undefined, { roughness: 0.3, metalness: 0.85 }),
    GB_statueD: M("#a7822f", undefined, { roughness: 0.38, metalness: 0.8 }),
    GB_bronzeG: M("#3f3d36", undefined, { roughness: 0.42, metalness: 0.65 }),
    GB_bridge: M("#d5d9dd", undefined, { roughness: 0.7 }),
    GB_pier: M("#bfc3c6", undefined, { roughness: 0.8 }),
  };
}

function rockMat(color: string) {
  const t = graniteTexture(true);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, flatShading: true, color });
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
