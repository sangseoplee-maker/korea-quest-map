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
    // 4차 (scripts/blender/landmarks4_*.py): 무늬가 있는 것(GB_sgStoneT·GB_annex·GB_ssGranite·GB_hjStone·GB_fishWall·GB_hWall)은 장소마다 extra 로
    ...lm4(night, M),
    // 제주 (scripts/blender/landmarks_jeju.py)
    ...lmJeju(night, M),
  };
}

/** 제주 재질 (초가·현무암·응회암·녹차밭·말등대·방주교회·오설록·하멜상선·풍차·시장) */
function lmJeju(night: boolean, M: ReturnType<typeof makeKit>["M"]): Record<string, THREE.Material> {
  const glow = (c: string, i: number) => (night ? { emissive: new THREE.Color(c), emissiveIntensity: i } : {});
  return {
    GB_basalt: rockMat(night ? "#3a3836" : "#55524e"), // 구멍 숭숭한 검은 현무암
    GB_basaltL: rockMat(night ? "#5a5753" : "#7d7871"),
    GB_thatch: M("#b9a072", undefined, { roughness: 1 }),
    GB_rope: M("#7a5f3c", undefined, { roughness: 1 }),
    GB_jjWood: M("#7f5d3d", undefined, { roughness: 0.9 }),
    GB_tuff: rockMat(night ? "#7a6550" : "#a88a68"),
    GB_tuff2: rockMat(night ? "#64503e" : "#8a6c50"),
    GB_tea: M("#3f7a35", undefined, { roughness: 0.95, flatShading: true }),
    GB_horseRed: M("#d0302a", undefined, { roughness: 0.5, ...glow("#ff4a3a", 0.25) }),
    GB_horseWhite: M("#f4f4f2", undefined, { roughness: 0.5, ...glow("#fff6e0", 0.2) }),
    GB_sea: M(night ? "#173c55" : "#2f8fb0", undefined, { roughness: 0.15, metalness: 0.2 }),
    GB_sea2: M(night ? "#1f5a58" : "#5cc6bd", undefined, { roughness: 0.12, metalness: 0.15 }),
    GB_arkRoof: M("#a9b0b5", undefined, { roughness: 0.25, metalness: 0.75 }),
    GB_arkWood: M("#6e5038", undefined, { roughness: 0.85, ...glow("#2a1a10", 0.3) }),
    GB_osConc: M("#d6d2ca", undefined, { roughness: 0.85 }),
    GB_shipHull: M("#5c3a22", undefined, { roughness: 0.8 }),
    GB_sail: M("#ece6d6", undefined, { roughness: 0.9, side: THREE.DoubleSide }),
    GB_turbine: M("#f1f3f4", undefined, { roughness: 0.45 }),
    GB_marketRoof: new THREE.MeshStandardMaterial({ color: "#cfe2ea", transparent: true, opacity: 0.55, roughness: 0.3, depthWrite: false, side: THREE.DoubleSide }),
  };
}

/** 4차 재질 (서울시청·중앙성원·선정릉·롯데월드·세종문화회관·신세계·더현대·누리마루·자갈치·감천·화진포·임영관·속초아이) */
function lm4(night: boolean, M: ReturnType<typeof makeKit>["M"]): Record<string, THREE.Material> {
  const glow = (c: string, i: number) => (night ? { emissive: new THREE.Color(c), emissiveIntensity: i } : {});
  // 유리: 밤에도 바탕은 짙은 유리, 불빛은 발광으로만 약하게
  const win = (c: string, lit: string, i: number, o: THREE.MeshStandardMaterialParameters = {}) => M(c, undefined, { roughness: 0.18, metalness: 0.35, ...glow(lit, i), ...o });
  const out: Record<string, THREE.Material> = {
    GB_chStone: M("#d2c8b1", undefined, { roughness: 0.9 }),
    GB_chGlass: win("#7398ae", "#ffe2b0", 0.35, { roughness: 0.12, metalness: 0.45 }),
    GB_mull: M("#e6eaec", undefined, { roughness: 0.45, metalness: 0.3 }),
    GB_winDark: win("#2a3138", "#ffd99a", 0.45),
    GB_clock: M("#f2efe6", undefined, { roughness: 0.5, ...glow("#fff2c8", 0.8) }),
    GB_mosque: M("#f4f2ec", undefined, { roughness: 0.75, ...glow("#3a3428", 0.3) }),
    GB_mosqueBlue: M("#2f6ca8", undefined, { roughness: 0.4, metalness: 0.15 }),
    GB_dome: M("#e7eef1", undefined, { roughness: 0.3, metalness: 0.35 }),
    GB_sod: M("#7a8a45", undefined, { roughness: 1 }),
    GB_tombStone: M("#aaa69c", undefined, { roughness: 0.95 }),
    GB_hongsal: M("#a8352b", undefined, { roughness: 0.7 }),
    GB_lwFloor: M("#d9c9a8", undefined, { roughness: 0.6 }),
    GB_lwF1: M("#f2d9b5", undefined, { roughness: 0.85 }),
    GB_lwF2: M("#eec2a3", undefined, { roughness: 0.85 }),
    GB_lwF3: M("#dbe0cc", undefined, { roughness: 0.85 }),
    GB_lwF4: M("#f7eed4", undefined, { roughness: 0.85 }),
    GB_lwTrim: M("#b05a4a", undefined, { roughness: 0.7 }),
    GB_lwRoof: M("#3d4f7a", undefined, { roughness: 0.6 }),
    GB_lwShop: M("#f0e4cc", undefined, { roughness: 0.6, ...glow("#ffcf86", 0.7) }),
    GB_ice: M("#eef6fa", undefined, { roughness: 0.08, metalness: 0.1 }),
    GB_pinkWall: M("#f6d6e3", undefined, { roughness: 0.75, ...glow("#3a2030", 0.35) }),
    GB_violet: M("#6b5fd1", undefined, { roughness: 0.45, metalness: 0.15 }),
    GB_coaster: M("#d63b3b", undefined, { roughness: 0.4, metalness: 0.3, ...glow("#ff3b4a", 0.4) }),
    GB_sgUnder: M("#8e877c", undefined, { roughness: 0.95 }),
    GB_sgRoof: M("#a9a398", undefined, { roughness: 0.9 }),
    GB_sgLat: M("#2a241d", undefined, { roughness: 0.8, ...glow("#ffc47a", 0.9) }),
    GB_ssStone: M("#cfc6b5", undefined, { roughness: 0.85 }),
    GB_ledBack: M("#1c1e22", undefined, { roughness: 0.6 }),
    GB_hdRib: M("#cdc8d4", undefined, { roughness: 0.55, metalness: 0.15 }),
    GB_hdGrill: M("#d9d5dd", undefined, { roughness: 0.6 }),
    GB_hdShop: M(night ? "#ffe3a8" : "#e2cfa4", undefined, night ? { emissive: new THREE.Color("#ffcf8a"), emissiveIntensity: 1.1, roughness: 0.2 } : { emissive: new THREE.Color("#fff0d0"), emissiveIntensity: 0.12, roughness: 0.2 }),
    GB_hdShopIn: M("#efe9df", undefined, { roughness: 0.3, ...glow("#ffd8a0", 0.8) }),
    GB_hdCur: win("#56707e", "#ffe9c2", 0.5, { roughness: 0.15 }),
    GB_hdCore: M("#7fc2c8", undefined, { roughness: 0.15, metalness: 0.3, ...glow("#bff6ff", 0.8) }),
    GB_hdPier: M("#e6e2ec", undefined, { roughness: 0.6 }),
    GB_hdRed: M("#d8322b", undefined, { roughness: 0.45, metalness: 0.3, ...glow("#ff3b4a", 0.6) }),
    GB_hdStrip: M("#fff2d8", undefined, night ? { emissive: new THREE.Color("#ffd99a"), emissiveIntensity: 1.3 } : { emissive: new THREE.Color("#fff0d0"), emissiveIntensity: 0.25 }),
    GB_hdRoof: M("#b3b5b8", undefined, { roughness: 0.9 }),
    GB_hdWall: M("#f3f2ef", undefined, { roughness: 0.8 }),
    GB_hdUnder: M("#fff4dc", undefined, night ? { emissive: new THREE.Color("#ffd89a"), emissiveIntensity: 1.1, side: THREE.DoubleSide } : { side: THREE.DoubleSide }),
    GB_hdFloor: M("#e3d8c4", undefined, { roughness: 0.6 }),
    GB_tent: M("#f7f5ef", undefined, { roughness: 0.9, side: THREE.DoubleSide }),
    GB_iron: M("#5d6670", undefined, { metalness: 0.5, roughness: 0.45 }),
    GB_fall: new THREE.MeshStandardMaterial({ color: "#eef8ff", transparent: true, opacity: 0.8, roughness: 0.2, emissive: new THREE.Color(night ? "#7cc0ff" : "#000"), emissiveIntensity: night ? 0.8 : 0 }),
    GB_asphalt: M("#6a6d72", undefined, { roughness: 0.95 }),
    GB_roofFlat: M("#8f8a80", undefined, { roughness: 0.95 }),
    // 광안대교 조각(gwangan.glb)은 gwanganBridge.ts 가 다리 재질로 바꿔 씀 — 여기는 대신 쓸 것
    GB_nrGlass: win("#4f6f86", "#ffe2a8", 0.5, { roughness: 0.15 }),
    GB_nrWhite: M("#eef0ee", undefined, { roughness: 0.6 }),
    GB_nrRoof: M("#c5cbcf", undefined, { roughness: 0.35, metalness: 0.55 }),
    GB_camellia: M("#1f5a33", undefined, { roughness: 0.9, flatShading: true }),
    GB_jgGlass: win("#58788f", "#ffe2a8", 0.45, { roughness: 0.15 }),
    GB_wing: M("#f8f8f6", undefined, { roughness: 0.4, side: THREE.DoubleSide }),
    GB_basin: M("#d6312b", undefined, { roughness: 0.5 }),
    GB_tray: M("#9aa6b0", undefined, { roughness: 0.6 }),
    GB_retain: M("#aaa59c", undefined, { roughness: 1 }),
    GB_tank: M("#3c8dde", undefined, { roughness: 0.5 }),
    GB_hjRoof: M("#5a4a3a", undefined, { roughness: 0.8 }),
    GB_lotus: M("#4f8a3c", undefined, { roughness: 0.8, side: THREE.DoubleSide }),
    GB_lotusF: M("#ff9ec4", undefined, { roughness: 0.7 }),
    GB_ymWood: M("#8a6a4a", undefined, { roughness: 0.85 }),
    GB_ymDoor: M("#5a3a2a", undefined, { roughness: 0.85 }),
    GB_ymBeam: M("#7a5a3a", undefined, { roughness: 0.85 }),
    GB_eyeFrame: M("#f4f5f7", undefined, { metalness: 0.35, roughness: 0.4 }),
    GB_eyeRim: M("#f4f5f7", undefined, { metalness: 0.35, roughness: 0.4, ...glow("#c9a0ff", 1.0) }),
    GB_eyeBase: M("#d9dde1", undefined, { roughness: 0.7 }),
  };
  ["#2f6fd6", "#e8505b", "#1f9d6a", "#f2a51a"].forEach((c, i) => (out[`GB_hull${i + 1}`] = M(c, undefined, { roughness: 0.55 })));
  // 감천: 집 칠 17가지 + 지붕 4가지 (밤엔 창만 불빛, 벽은 아주 조금)
  ["#3fb8b0", "#4fa3d9", "#5cbf7a", "#f2c94c", "#ec7fa9", "#f08a5d", "#9b8fd6", "#f2f2ee", "#7fd6c2", "#2f6fb5", "#c8553d", "#e6d3b3", "#58c4dd", "#f4f1e6", "#a0452e", "#d9c7a5", "#b5533c"].forEach(
    (c, i) => (out[`GB_gc${i}`] = M(c, undefined, { roughness: 0.85 })),
  );
  ["#2f7fc1", "#3e9e6b", "#c0453a", "#9aa0a6"].forEach((c, i) => (out[`GB_gr${i}`] = M(c, undefined, { roughness: 0.75 })));
  return out;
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
    const n0 = g.children.length;
    gbMeshes(parts, id, mats, g);
    // 지도에 놓을 때 넓고 낮은 판(바다판·땅판)을 걷어내는 규칙(placeDio)에 건물 조각(긴 지붕·띠)이 걸리지 않게 표시
    for (let i = n0; i < g.children.length; i++) g.children[i].userData.lmPart = true;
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
export function lmGroup<O extends { group: THREE.Group; update?: (t: number) => void }>(id: string, night: boolean, box: LmBox, old: (night: boolean) => O, deco: (g: THREE.Group) => void, extra?: Record<string, THREE.Material>) {
  const g = new THREE.Group();
  const keep = new Set<THREE.Object3D>();
  let fb: O | undefined;
  const fallback = () => {
    for (const c of [...g.children]) if (!keep.has(c)) g.remove(c);
    fb = old(night);
    for (const c of [...fb.group.children]) g.add(c);
  };
  const ready = lmInto(g, id, night, box, extra, fallback);
  keep.add(g.children[0]);
  deco(g);
  /** 받지 못해 예전 모형으로 바꿨으면 그 모형 (움직임 update 는 예전 것을 씀) */
  const oldModel = () => fb;
  return { group: g, ready, oldModel };
}
