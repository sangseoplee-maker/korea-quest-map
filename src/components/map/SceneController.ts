import { buildFestivalFx, type FestFxSpec } from "./festivalFx";
import { buildFogLand, type FogLand } from "./fogLand";
import { buildOuterCity, type OuterCity, type OuterPart } from "./outerCity";
import * as THREE from "three";
import { buildShore } from "./shore";
import { buildGranite } from "./granite";
import { buildSights } from "./sights";
import { buildGwanganMap, gwanganFrame, type GwanganFrame } from "./gwanganBridge";
import { banpoFrame, buildBanpoMap, type BanpoFrame } from "./banpoBridge";
import { dioCtx } from "./dioramaKit";
import { buildTerrain, demHeight, demSlope, makeDem, type Dem } from "./terrain";
import { TrailLayer } from "./trailLayer";
import { hillSite, shapeSites, type HillSite } from "./terrainSites";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { HorizontalTiltShiftShader } from "three/examples/jsm/shaders/HorizontalTiltShiftShader.js";
import { VerticalTiltShiftShader } from "three/examples/jsm/shaders/VerticalTiltShiftShader.js";
import { HueSaturationShader } from "three/examples/jsm/shaders/HueSaturationShader.js";
import { VignetteShader } from "three/examples/jsm/shaders/VignetteShader.js";
import { BrightnessContrastShader } from "three/examples/jsm/shaders/BrightnessContrastShader.js";
import { areaExtent, areaOrigin, fromLocal, toLocal, type AreaMeta } from "@/lib/areas";
import type { LandmarkKind } from "@/lib/places";
import { capHeights, dropModernInHeritage, type AreaData } from "./areaData";
import { buildLandmark, LANDMARK_SCALE } from "./landmarks";
import { buildGyeongbokHallsMap, GB_SPOTS } from "./gyeongbokHalls";
import { DEFAULT_ENV, envLook, palette, pickSeason, rimeOn, season, seasonFxOn, snowing, type EnvLook, type EnvState } from "./environment";
import { FACADE, Fireworks, patchFacade, Precipitation, SkyBackground, treeSpots } from "./effects";
import { dressSeason, driftOf, RIME, SeasonDrift, SNOW, snowCrown } from "./seasonFx";
import type { MapPerson, Stage } from "./mapPeople";
import { safeBloom } from "./safeShader";
import type { Traffic } from "./traffic"; // 지도 위 차·사람 — 지도가 뜬 뒤 받아 옴 (syncTraffic)
import type { Flight, Leap, StreetWorld, Talker } from "./street"; // 걸어보기 거리 세계 — 걷기 시작할 때만 받아 옴 (startStreet)
import { buildShop } from "./shop3d";
import { buildGift, PickupBurst, type GiftModel } from "./drop3d";
import type { ShopDeco } from "@/lib/shopDeco";
import { DEFAULT_LOOK, type AvatarLook } from "@/lib/avatar";
import { InkShader, patchToonWater, setCelHard, syncToon, TOON_WATER, toonify, type ToonPair } from "./toon";
import { cloudShadowMaterial, FX_DEFAULT, GradeShader, noiseTile, sparkleMaterial, type FxOpts } from "./fx";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { loadNature, treeSet, type TreeModel } from "./nature";
import { buildingColors, buildingKind, realFacadeMaterial, RoofProps, tagBuilding } from "./facade";
import type { DioModel } from "./dioramaModels";
import type { CgOpt, CgStream } from "./cheonggyeStream";
import { DIORAMA_PLACES, SCENE_ONLY } from "@/lib/diorama";
import { buildHanokKit, HANOK_KIT, type HanokBld } from "./hanokKit";
import { glbCached, loadGlb, type GlbPart } from "./glbModel";

/** 지도에 올릴 지점 (큐레이션 관광지 + TourAPI 장소) */
export interface MapPoint {
  id: string;
  lat: number;
  lon: number;
  landmark?: LandmarkKind;
  heading?: number; // 북쪽 기준 시계방향 도
  shop?: ShopDeco; // 가맹점 꾸미기 모형
}

/**
 * 지도 장면의 밤빛 줄이기: 모형의 조명(SpotLight 등)은 떼고(휴대폰 GPU uniform 한도),
 * 밤에는 빛줄기·빛무리(덧셈 섞기 면)는 숨기고 발광 재질은 0.7배로. 불꽃(점)은 그대로
 */
/** 경복궁 연못 모형(gyeongbokHalls)이 맡는 핀 */
/** 봄에 벚나무가 선 토막인가 (90m 칸마다) */
const cherryAt = (x: number, z: number) => hash(Math.floor(x / 90) * 131 + Math.floor(z / 90) * 57 + 9) < 0.5;
const GB_PINS = new Set(GB_SPOTS.flatMap((s) => (s.pin ? [s.pin] : [])));

function dimNightGlow(root: THREE.Object3D, night: boolean) {
  dressSeason(root, season());
  const lights: THREE.Object3D[] = [];
  const seen = new Set<THREE.Material>();
  root.traverse((o) => {
    if ((o as THREE.Light).isLight) {
      lights.push(o);
      return;
    }
    if (!night) return;
    const mm = (o as THREE.Mesh).material;
    if (!mm || (o as THREE.Points).isPoints) return;
    for (const q of Array.isArray(mm) ? mm : [mm]) {
      if (q.blending === THREE.AdditiveBlending) {
        o.visible = false;
        continue;
      }
      if (seen.has(q)) continue;
      seen.add(q);
      const s = q as THREE.MeshStandardMaterial;
      if (s.emissive && s.emissive.getHex() !== 0) s.emissiveIntensity *= 0.7;
    }
  });
  for (const o of lights) o.removeFromParent();
}

export type ViewMode = "iso" | "bird" | "anim" | "mini" | "dio";
export interface SceneOptions {
  buildings: boolean;
  landmarks: boolean;
  shadows: boolean;
  speed: number;
  bike: boolean; // 자전거 도로
  trails: boolean; // 등산로·산책로
}

interface ViewPreset {
  elev: number;
  persp: boolean;
  fov: number;
}

/** 조작이 없을 때 초당 그리는 장 수 */
const IDLE_FPS = 12;
const IDLE_FPS_PRECIP = 24; // 비·눈은 너무 끊겨 보이지 않게
const VIEWS: Record<ViewMode, ViewPreset> = {
  iso: { elev: 35.264, persp: false, fov: 0 }, // 정통 아이소메트릭
  bird: { elev: 62, persp: false, fov: 0 }, // 위에서 내려다보는 조감도
  anim: { elev: 34, persp: true, fov: 38 }, // 천천히 도는 카메라 + 움직이는 차·구름
  mini: { elev: 40, persp: true, fov: 18 }, // 망원 + 틸트시프트 = 미니어처
  dio: { elev: 38, persp: true, fov: 24 }, // 디오라마: 명소를 정밀 모형으로 제자리에 + 흙 단면 받침
};

const tmpV = new THREE.Vector3();
const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpDir = new THREE.Vector3();
/** 지도 위 사람 키: 화면 크기 단위 하나에 실제 몇 배 (키 1.75m가 2.8단위쯤) */
const TALL = 1.6;
const tmpNdc = new THREE.Vector2();

function hash(i: number) {
  let x = (i + 1) * 2654435761;
  x ^= x >>> 15;
  return (x >>> 0) / 4294967295;
}

/** [폭, x0, z0, x1, z1, …] 선을 maxLen(미터)보다 긴 마디마다 잘게 나눔 */
function densify(l: number[], maxLen: number): number[] {
  const out = [l[0], l[1], l[2]];
  for (let i = 1; i + 3 < l.length; i += 2) {
    const x1 = l[i], z1 = l[i + 1], x2 = l[i + 2], z2 = l[i + 3];
    const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / maxLen));
    for (let k = 1; k <= n; k++) out.push(x1 + ((x2 - x1) * k) / n, z1 + ((z2 - z1) * k) / n);
  }
  return out;
}

function shapeFrom(c: number[], start: number, scale = 1, cx = 0, cz = 0): THREE.Shape | null {
  const pts: THREE.Vector2[] = [];
  for (let i = start; i + 1 < c.length; i += 2) {
    pts.push(new THREE.Vector2(cx + (c[i] - cx) * scale, -(cz + (c[i + 1] - cz) * scale)));
  }
  if (pts.length > 3 && pts[0].distanceTo(pts[pts.length - 1]) < 0.01) pts.pop();
  if (pts.length < 3) return null;
  if (Math.abs(THREE.ShapeUtils.area(pts)) < 6) return null;
  return new THREE.Shape(pts);
}

function centroid(c: number[], start: number): [number, number] {
  let sx = 0, sz = 0, n = 0;
  for (let i = start; i + 1 < c.length; i += 2) {
    sx += c[i];
    sz += c[i + 1];
    n++;
  }
  return [sx / n, sz / n];
}

/** 위를 향한 면은 지붕색, 나머지는 벽색 */
function paint(geo: THREE.BufferGeometry, wall: THREE.Color, roofC: THREE.Color) {
  const n = geo.getAttribute("normal");
  const col = new Float32Array(n.count * 3);
  for (let i = 0; i < n.count; i++) {
    const c = n.getY(i) > 0.6 ? roofC : wall;
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
}

/** 애니풍: 명소 모델의 어둡고 칙칙한 색을 밝은 파스텔로 (사실감보다 귀여움) */
function pastelize(root: THREE.Object3D) {
  const seen = new Set<THREE.Material>();
  const white = new THREE.Color("#ffffff");
  const hsl = { h: 0, s: 0, l: 0 };
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (seen.has(m) || !(m instanceof THREE.MeshStandardMaterial)) continue;
      seen.add(m);
      m.color.getHSL(hsl);
      // 어두운 색일수록 많이 밝게, 채도는 살짝 올려 장난감처럼
      const k = hsl.l < 0.3 ? 0.5 : 0.22;
      m.color.setHSL(hsl.h, Math.min(1, hsl.s * 1.1 + (hsl.s > 0.08 ? 0.05 : 0)), hsl.l);
      m.color.lerp(white, k);
      m.metalness = Math.min(m.metalness, 0.1);
      m.flatShading = false;
      m.needsUpdate = true;
    }
  });
}

/** 바닥 무늬: 주차장(칸 선) · 광장(포장 줄눈). 흰 바탕에 그려 재질 색으로 물들임.
 *  대비를 약하게: 만화풍 잉크 선이 칸마다 그어지면 멀리서 새까맣게 보임 */
const groundTex: Partial<Record<"p" | "q", THREE.CanvasTexture>> = {};
function groundTexture(kind: "p" | "q") {
  const hit = groundTex[kind];
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = kind === "p" ? 256 : 128;
  const x = c.getContext("2d")!;
  if (kind === "p") {
    // 10m × 20m 한 장: 주차칸 줄(5m) · 통로(5m) 두 번, 칸 폭 2.5m
    x.fillStyle = "#eeeeee";
    x.fillRect(0, 0, 128, 256);
    x.strokeStyle = "#ffffff";
    x.lineWidth = 3;
    x.beginPath();
    for (const y0 of [0, 128]) {
      x.moveTo(0, y0 + 1.5);
      x.lineTo(128, y0 + 1.5);
      for (let i = 0; i < 4; i++) {
        x.moveTo(i * 32 + 1.5, y0);
        x.lineTo(i * 32 + 1.5, y0 + 62);
      }
    }
    x.stroke();
    // 통로 가운데 점선
    x.strokeStyle = "#e2e2e2";
    x.lineWidth = 2;
    x.setLineDash([12, 12]);
    x.beginPath();
    for (const y of [96, 224]) {
      x.moveTo(0, y);
      x.lineTo(128, y);
    }
    x.stroke();
  } else {
    // 8m 한 장: 2m 포장석 줄눈 + 가운데 큰 사각 무늬
    x.fillStyle = "#f7f7f7";
    x.fillRect(0, 0, 128, 128);
    x.strokeStyle = "#e6e6e6";
    x.lineWidth = 2;
    x.beginPath();
    for (let i = 0; i <= 4; i++) {
      x.moveTo(i * 32, 0);
      x.lineTo(i * 32, 128);
      x.moveTo(0, i * 32);
      x.lineTo(128, i * 32);
    }
    x.stroke();
    x.fillStyle = "#efefef";
    x.fillRect(33, 33, 62, 62);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  groundTex[kind] = t;
  return t;
}

/** 토지 용도별 바닥 물빛 (1 주거 · 2 상업 · 3 공업·철도 · 4 학교 · 5 공사장) */
const ZONE_TINT: Record<number, string> = { 1: "#f3e1c4", 2: "#f2d2cc", 3: "#c9cfd6", 4: "#f5e49c", 5: "#dcc39a", 6: "#f1dfae" };

/** [h, 한옥, x0, z0, …] 바닥 다각형 안인지 */
function pointInFlat(b: number[], x: number, z: number) {
  let inside = false;
  for (let a = 2, j = b.length - 2; a + 1 < b.length; j = a, a += 2) {
    const xi = b[a], zi = b[a + 1], xj = b[j], zj = b[j + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function clean(geo: THREE.BufferGeometry) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g.getAttribute("uv")) g.deleteAttribute("uv");
  return g;
}

function disposeTree(o: THREE.Object3D) {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else {
      (mat as THREE.MeshStandardMaterial | undefined)?.map?.dispose(); // 지형 그림 등
      mat?.dispose();
    }
  });
}

/** [위도, 경도 …] 줄 → 지도 네모 안의 [x, z …] 줄들 (지도 끝에서 자름) */
function insideLines(q: number[], to: (lat: number, lon: number) => [number, number], hw: number, hd: number): number[][] {
  const out: number[][] = [];
  let cur: number[] = [];
  const cut = () => {
    if (cur.length > 2) out.push(cur);
    cur = [];
  };
  for (let i = 0; i + 3 < q.length; i += 2) {
    const [x1, z1] = to(q[i], q[i + 1]), [x2, z2] = to(q[i + 2], q[i + 3]);
    let a = 0, b = 1;
    for (const [p, d, h] of [[x1, x2 - x1, hw], [z1, z2 - z1, hd]] as const) {
      if (Math.abs(d) < 1e-9) {
        if (Math.abs(p) > h) b = -1;
        continue;
      }
      const u = (-h - p) / d, v = (h - p) / d;
      a = Math.max(a, Math.min(u, v));
      b = Math.min(b, Math.max(u, v));
    }
    if (b <= a) {
      cut();
      continue;
    }
    if (!cur.length || a > 0) {
      cut();
      cur.push(x1 + (x2 - x1) * a, z1 + (z2 - z1) * a);
    }
    cur.push(x1 + (x2 - x1) * b, z1 + (z2 - z1) * b);
    if (b < 1) cut();
  }
  cut();
  return out;
}

export class SceneController {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 20000);
  private persp = new THREE.PerspectiveCamera(30, 1, 1, 20000);
  private camera: THREE.Camera = this.ortho;
  private composer: EffectComposer;
  private renderPass: RenderPass;
  private bloom: UnrealBloomPass;
  private ink: ShaderPass;
  /** 화면 효과 (설정 › 화면 효과) */
  private fx: FxOpts = { ...FX_DEFAULT };
  private grade!: ShaderPass;
  private gtao: GTAOPass | null = null;
  private fxTime = { value: 0 };
  private sparkleK = { value: 1 };
  private cloudK = { value: 1 };
  private sparkleMesh: THREE.Mesh | null = null;
  private cloudMesh: THREE.Mesh | null = null;
  // 내 아바타
  private avatar?: MapPerson;
  private avatarLook?: AvatarLook;
  private walkLook?: AvatarLook;
  private avatarRoot = new THREE.Group();
  // 아바타는 건물에 가려지지 않게 따로 그림 (게임처럼 항상 보이게)
  private avScene = new THREE.Scene();
  private avHemi = new THREE.HemisphereLight();
  private avSun = new THREE.DirectionalLight();
  private avPass: RenderPass;
  private accRing?: THREE.Mesh;
  private me?: { lat: number; lon: number; acc: number };
  private mePos = new THREE.Vector3();
  private meGoal = new THREE.Vector3();
  private meMoving = false;
  private meFace = 0;
  private meTurn = 0;
  // 주변 여행자 (동네 가운데 근처를 어슬렁)
  private othersRoot = new THREE.Group();
  private others = new Map<string, { model?: MapPerson; lat: number; lon: number; key: string; home: THREE.Vector3; pos: THREE.Vector3; seed: number; face: number; wait: number }>();
  // 지도에 뿌려진 쿠폰 (선물 상자)
  private dropsRoot = new THREE.Group();
  private routeRoot = new THREE.Group();
  private route: { lat: number; lon: number }[] | null = null;
  private routeW = 0;
  private drops = new Map<string, { gift: GiftModel; lat: number; lon: number; seed: number }>();
  private bursts: PickupBurst[] = [];
  private miniSat: ShaderPass;
  private toonPairs: ToonPair[] = [];
  private miniPasses: ShaderPass[] = [];
  private tiltH: ShaderPass;
  private tiltV: ShaderPass;

  private hemi = new THREE.HemisphereLight();
  private sun = new THREE.DirectionalLight();
  private sky = new SkyBackground();
  private fog = new THREE.Fog(0xcde3f3, 1000, 10000);
  private precip = new Precipitation();
  /** 벚꽃잎·낙엽·반딧불이 */
  private drift = new SeasonDrift(true);
  private world = new THREE.Group();
  private ground?: THREE.Mesh;
  private fogLand?: FogLand;
  private outerParts: OuterPart[] = [];
  private outerCity?: OuterCity;
  private edgeTags: { id: string; lat: number; lon: number }[] = [];
  private buildingsGroup = new THREE.Group();
  private landmarksGroup = new THREE.Group();
  private treesGroup = new THREE.Group();
  private animGroup = new THREE.Group();
  private clouds: THREE.Mesh[] = [];

  // 날씨에 따라 색을 바꾸는 재질
  private mats: {
    top?: THREE.MeshStandardMaterial;
    roads?: THREE.MeshStandardMaterial;
    green?: THREE.MeshStandardMaterial;
    water?: THREE.MeshStandardMaterial;
    hill?: THREE.MeshStandardMaterial;
  } = {};
  /** 빈터 바닥(용도 구역·주차장·광장): 눈·비에 같이 물들 원래 색 */
  private terrain?: THREE.Object3D;
  private groundTints: { m: THREE.MeshStandardMaterial; c: THREE.Color }[] = [];
  private crowns?: THREE.InstancedMesh;
  // 명소 애니메이션 (케이블카·조명·후광·불꽃놀이)
  private animators: ((t: number, dt: number) => void)[] = [];
  private worldAnimators: ((t: number) => void)[] = []; // 지도 레이어용 (랜드마크 재생성과 무관)
  private fireworks?: Fireworks;
  private crownBase: THREE.Color[] = [];
  /** Kenney Nature Kit 나무 모델 (불러오면 나무를 다시 심음) */
  private nature: TreeModel[] | null = null;
  private treeSnow = -1;

  private container: HTMLElement;
  private ro: ResizeObserver;
  private raf = 0;
  private last = performance.now();
  private lastEnv = 0;
  private w = 1;
  private h = 1;

  private view: ViewMode = "iso";
  private env: EnvState = { ...DEFAULT_ENV };
  private look: EnvLook = envLook(DEFAULT_ENV);
  private litLandmarks = false;
  private opts: SceneOptions = { buildings: true, landmarks: true, shadows: true, speed: 1, bike: true, trails: true };
  private bikeMesh?: THREE.Mesh;
  private trailMesh?: THREE.Mesh;

  private target = new THREE.Vector3();
  private targetGoal = new THREE.Vector3();
  /** 보는 방향 (rad). 0 = 위쪽이 정북 (기본 방위, 2026-12-29 사용자 요청) */
  private az = 0;
  private azGoal = 0;
  private elev = VIEWS.iso.elev;
  private viewH = 1200;
  private viewHGoal = 1200;
  private extent = { hw: 1000, hd: 1000 };

  private meta?: AreaMeta;
  private data?: AreaData;
  private places: MapPoint[] = [];
  private anchors = new Map<string, THREE.Vector3>();
  private hills: { x: number; z: number; r: number; h: number }[] = [];
  /** 단면도대로 언덕을 깎아 앉힌 집터 (콤포트 서울) */
  private site: HillSite | null = null;
  private dem?: Dem;
  private sightClears: { x: number; z: number; r: number }[] = []; // 강원 명소 모형 자리 (OSM 건물 상자 지움)
  private gwangan: GwanganFrame | null = null; // 광안대교 (실물 크기, 모든 보기)
  private banpo: BanpoFrame | null = null; // 반포대교·잠수교·달빛무지개분수 (실물 크기, 모든 보기)
  private sightTops = new Map<string, THREE.Vector3>(); // 명소 핀을 모형 꼭대기 위로
  private rocks: THREE.Group[] = []; // 바위·명소 모형 묶음 (걸어보기 장면이 빌려 감)
  private rockCovers?: (x: number, z: number) => boolean; // 바위가 덮은 곳 (나무 안 심음) // 실제 지형 높이 격자 (산·바위 지역)

  private pointers = new Map<number, { x: number; y: number }>();
  private input: { down: (e: PointerEvent) => void; move: (e: PointerEvent) => void; up: (e: PointerEvent) => void } | null = null;
  private dragged = false;

  onFrame?: () => void;
  onBearing?: (deg: number) => void;
  /** 지도 빈 곳을 한 손가락으로 톡 눌렀을 때 (두 번 톡톡 확대와 겹치지 않게 조금 기다린 뒤) */
  onTap?: () => void;
  private tapTimer = 0;
  /** 낮(1)~밤(0) 정도가 바뀔 때 — UI 테마용 */
  onDaylight?: (dayF: number) => void;

  constructor(container: HTMLElement) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.localClippingEnabled = true; // 디오라마 보기: 받침 밖으로 뻗는 강물·다리를 자름
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const cv = this.renderer.domElement;
    cv.style.display = "block";
    cv.style.touchAction = "none";
    container.appendChild(cv);

    // 유리·물에 비칠 주변광
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.scene.add(this.hemi, this.sun, this.sun.target, this.world, this.precip.group, this.drift.points);
    this.avScene.add(this.avHemi, this.avSun, this.avSun.target, this.avatarRoot, this.othersRoot, this.dropsRoot, this.routeRoot);
    this.avatarRoot.visible = false;
    this.scene.background = this.sky.texture;
    this.scene.fog = this.fog;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.6;
    this.world.add(this.buildingsGroup, this.landmarksGroup, this.treesGroup, this.animGroup);

    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    this.avPass = new RenderPass(this.avScene, this.camera);
    this.avPass.clear = false;
    this.avPass.clearDepth = true;
    this.composer.addPass(this.avPass);
    // 만화풍: 잉크 윤곽선
    this.ink = new ShaderPass(InkShader);
    this.composer.addPass(this.ink);
    // 밤: 창문·가로등 빛 번짐
    this.bloom = safeBloom(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.42, 0.35, 0.9));
    this.composer.addPass(this.bloom);
    // 미니어처: 진한 색 + 대비 + 틸트시프트 + 비네팅
    const sat = new ShaderPass(HueSaturationShader);
    this.miniSat = sat;
    sat.uniforms["saturation"].value = 0.38;
    const bc = new ShaderPass(BrightnessContrastShader);
    bc.uniforms["brightness"].value = -0.03;
    bc.uniforms["contrast"].value = 0.14;
    this.tiltH = new ShaderPass(HorizontalTiltShiftShader);
    this.tiltV = new ShaderPass(VerticalTiltShiftShader);
    this.tiltH.uniforms["r"].value = 0.52;
    this.tiltV.uniforms["r"].value = 0.52;
    const vig = new ShaderPass(VignetteShader);
    vig.uniforms["offset"].value = 0.95;
    vig.uniforms["darkness"].value = 1.2;
    this.miniPasses = [sat, bc, this.tiltH, this.tiltV, vig];
    this.miniPasses.forEach((p) => this.composer.addPass(p));
    this.composer.addPass(new OutputPass());
    // 또렷하게·색감 필터·햇살 빛줄기 (화면 색에 입힘)
    this.grade = new ShaderPass(GradeShader);
    this.grade.uniforms.tNoise.value = noiseTile();
    this.grade.enabled = false;
    this.composer.addPass(this.grade);

    this.bindInput(cv);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.resize();
    this.applyEnv();
    void loadNature().then((m) => {
      if (!m || this.disposed) return;
      this.nature = m;
      if (this.data) this.replantTrees();
    });
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  // ───────────────────────── 공개 API

  setArea(meta: AreaMeta, data: AreaData, places: MapPoint[]) {
    if (this.walk && this.meta?.id !== meta.id) this.setWalk(false); // 다른 지역으로 가면 걷기 끝
    this.meta = meta;
    this.data = capHeights(dropModernInHeritage(data, (lat, lon) => toLocal(lat, lon, areaOrigin(meta))), meta.id, (lat, lon) => toLocal(lat, lon, areaOrigin(meta))); // 궁궐 안 현대식 상자 건물은 빼고
    this.places = places;
    this.routeW = 0;
    this.outerParts = [];
    this.extent = areaExtent(meta);
    const o = areaOrigin(meta);
    this.hills = meta.hills.map((h) => {
      const [x, z] = toLocal(h.lat, h.lon, o);
      return { x, z, r: h.r, h: h.h };
    });
    // 실제 지형 격자가 있으면 둥근 언덕 대신 그것으로
    this.dem = makeDem(data.e, this.extent.hw, this.extent.hd);
    if (this.dem) {
      this.hills = [];
      shapeSites(meta.id, this.dem, (lat, lon) => toLocal(lat, lon, o));
    }
    this.site = this.hills.length ? hillSite(meta.id, (x, z) => this.hillAt(x, z), (lat, lon) => toLocal(lat, lon, o)) : null;
    this.rebuild();
    this.resetCamera(true);
  }

  /** 지도 바깥에 이웃 지역 지도를 회색으로 (지역 데이터를 늦게 받아 옴) */
  setOuter(parts: OuterPart[]) {
    this.outerParts = parts;
    if (!this.meta) return;
    this.buildOuter();
    this.applyEnv();
  }
  private buildOuter() {
    if (this.outerCity) {
      this.world.remove(this.outerCity.group);
      this.outerCity.dispose();
      this.outerCity = undefined;
    }
    if (!this.outerParts.length) return;
    const { hw, hd } = this.extent;
    this.outerCity = buildOuterCity(this.outerParts, hw, hd);
    this.world.add(this.outerCity.group);
    this.stream?.carve(this.outerCity.group.children);
  }

  setView(v: ViewMode) {
    if (v === "mini" && this.view !== "mini") this.viewHGoal = this.clampH(Math.min(this.viewHGoal, 760)); // 미니어처는 가까이
    if (v !== "dio" && this.walk) this.setWalk(false); // 골목 걷기는 디오라마 보기에서만
    const dioChanged = (v === "dio") !== (this.view === "dio");
    if (v !== this.view) this.tiltElev = VIEWS[v].elev;
    if (v !== "anim" && this.view === "anim") this.faceNorth(); // 저절로 돌던 방향에서 다시 정북으로
    this.view = v;
    if (dioChanged) this.syncDio(true);
    this.camera = VIEWS[v].persp ? this.persp : this.ortho;
    this.renderPass.camera = this.camera;
    this.avPass.camera = this.camera;
    this.syncAO();
    this.animGroup.visible = v === "anim";
    this.applyGroundThickness();
    this.applyEnv();
    this.syncTraffic();
  }

  /** 시간·날씨·미세먼지·스타일 */
  setEnv(e: Partial<EnvState>) {
    const prev = this.env;
    this.env = { ...this.env, ...e };
    const was = season(), fx = seasonFxOn();
    pickSeason(this.env.season ?? null, !!this.env.seasonFx);
    // 계절이 바뀌면 나무·산·청계천까지 새로 지음. 봄에는 벚나무도 효과를 따라 심음
    const restyle = prev.style !== this.env.style || was !== season() || (was === "spring" && fx !== seasonFxOn());
    if (restyle && this.data) this.rebuild();
    else this.applyEnv();
  }

  setOptions(o: Partial<SceneOptions>) {
    this.opts = { ...this.opts, ...o };
    this.buildingsGroup.visible = this.opts.buildings;
    this.landmarksGroup.visible = this.opts.landmarks;
    this.sun.castShadow = this.opts.shadows;
    if (this.bikeMesh) this.bikeMesh.visible = this.opts.bike;
    if (this.trailMesh) this.trailMesh.visible = this.opts.trails;
    if (this.trailLayer) this.trailLayer.group.visible = this.opts.trails;
  }

  /** 화면 효과 켜고 끄기 */
  setFx(f: Partial<FxOpts>) {
    const prev = this.fx;
    this.fx = { ...this.fx, ...f };
    if (prev.cel !== this.fx.cel) setCelHard(this.fx.cel);
    if (this.sparkleMesh) this.sparkleMesh.visible = this.fx.sparkle;
    if (this.cloudMesh) this.cloudMesh.visible = this.fx.clouds;
    this.syncAO();
  }

  /** 건물 틈 그늘(GTAO): 켤 때 만들고, 카메라가 바뀌면 다시 만듦 */
  private syncAO() {
    const want = this.fx.ao && this.env.quality === "high";
    if (this.gtao && (!want || this.gtao.camera !== this.camera)) {
      this.composer.removePass(this.gtao);
      this.gtao.dispose();
      this.gtao = null;
    }
    if (want && !this.gtao) {
      const pr = this.renderer.getPixelRatio();
      const p = new GTAOPass(this.scene, this.camera, this.w * pr, this.h * pr);
      p.output = GTAOPass.OUTPUT.Default;
      p.blendIntensity = 0.85;
      p.updateGtaoMaterial({ radius: this.camera === this.persp ? 6 : 9, distanceExponent: 1.4, thickness: 4, scale: 1.2, samples: 12 });
      p.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, rings: 2, samples: 12 });
      this.composer.insertPass(p, 1);
      this.gtao = p;
    }
  }

  rotate(dir: 1 | -1) {
    this.azGoal += (dir * Math.PI) / 2;
  }

  zoomBy(f: number) {
    this.viewHGoal = this.clampH(this.viewHGoal * f);
  }

  /** 정북을 위로 (가까운 쪽으로 돎) */
  faceNorth() {
    this.azGoal = Math.round(this.azGoal / (Math.PI * 2)) * Math.PI * 2;
  }

  resetCamera(instant = false) {
    const aspect = this.w / this.h;
    const { hw, hd } = this.extent;
    this.targetGoal.set(0, 0, 0);
    this.faceNorth();
    this.tiltElev = VIEWS[this.view].elev; // 처음 시점(나침반 누르기)이면 기울기도 기본으로
    this.viewHGoal = this.clampH(Math.max(hd * 2, (hw * 2) / aspect) * 0.62);
    if (instant) {
      this.target.copy(this.targetGoal);
      this.az = this.azGoal;
      this.viewH = this.viewHGoal;
    }
  }

  /** 지역에 막 도착: 하늘 높은 곳(거의 위에서 내려다봄)에서 돌며 내려와 기본 시점으로 (지역 고르기 연출) */
  dive() {
    const { hw, hd } = this.extent;
    this.viewH = Math.max(hw, hd) * 4.2;
    this.elev = 84;
    this.az = this.azGoal - 0.9;
  }

  focus(id: string) {
    const a = this.anchors.get(id);
    if (!a) return;
    this.targetGoal.set(a.x, 0, a.z);
    this.viewHGoal = this.clampH(Math.min(this.viewHGoal, 700));
  }

  /** 위도·경도로 카메라 이동 */
  focusAt(lat: number, lon: number) {
    if (!this.meta) return;
    const [x, z] = toLocal(lat, lon, areaOrigin(this.meta));
    this.targetGoal.set(x, 0, z);
    this.viewHGoal = this.clampH(Math.min(this.viewHGoal, 600));
  }

  /** 여러 지점이 한 화면에 들어오게 (코스 전체 보기). up = 화면 높이의 얼마만큼 위로 올릴지 */
  fitPoints(list: { lat: number; lon: number }[], up = 0) {
    if (!this.meta || !list.length) return;
    const o = areaOrigin(this.meta);
    const xs: number[] = [], zs: number[] = [];
    for (const p of list) {
      const [x, z] = toLocal(p.lat, p.lon, o);
      xs.push(x);
      zs.push(z);
    }
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    this.targetGoal.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const span = Math.hypot(x1 - x0, z1 - z0);
    const aspect = this.w && this.h ? Math.max(1, this.h / this.w) : 1;
    this.viewHGoal = this.clampH(Math.max(400, span * 1.25 * aspect));
    if (up) {
      // 아래쪽을 창이 덮을 때: 그만큼 위로 올려 보이게
      this.camera.getWorldDirection(tmpDir);
      const d = Math.hypot(tmpDir.x, tmpDir.z) || 1;
      this.targetGoal.x -= (tmpDir.x / d) * up * this.viewHGoal;
      this.targetGoal.z -= (tmpDir.z / d) * up * this.viewHGoal;
    }
  }

  /** 화면 세로에 보이는 범위(미터). 작을수록 확대된 상태 */
  get zoomMeters() {
    return this.viewH;
  }

  /** 이름표 글씨 배율: 지역 첫 화면 크기가 1. 그보다 축소하면 지도 따라 작아지고(최소 0.6), 확대해도 1 그대로 */
  get labelScale() {
    if (!this.w || !this.h || !this.viewH) return 1;
    const { hw, hd } = this.extent;
    const home = this.clampH(Math.max(hd * 2, (hw * 2) / (this.w / this.h)) * 0.62);
    return Math.max(0.6, Math.min(1, home / this.viewH));
  }

  getAnchor(id: string) {
    return this.anchors.get(id);
  }

  /** 화면 가운데에서 땅 1m가 몇 픽셀인지 (축척 막대용). 카메라 오른쪽 방향으로 잼 */
  pxPerMeter(): number | null {
    if (!this.meta || !this.w) return null;
    this.camera.getWorldDirection(tmpDir);
    tmpDir.y = 0;
    if (tmpDir.lengthSq() < 1e-6) tmpDir.set(0, 0, -1);
    tmpDir.normalize();
    const base = this.heightAt(this.target.x, this.target.z);
    tmpA.set(this.target.x, base, this.target.z).project(this.camera);
    tmpB.set(this.target.x - tmpDir.z * 100, base, this.target.z + tmpDir.x * 100).project(this.camera);
    const dx = ((tmpB.x - tmpA.x) / 2) * this.w;
    const dy = ((tmpB.y - tmpA.y) / 2) * this.h;
    const px = Math.hypot(dx, dy) / 100;
    return Number.isFinite(px) && px > 0 ? px : null;
  }

  /** far: 나는 동안엔 높이 뜰수록 멀리까지 (순간이동할 곳을 고르게) */
  project(p: THREE.Vector3, far = false): { x: number; y: number } | null {
    // 골목 걷기: 멀리 있는 핀은 지평선에 몰려 가리니 가까운 것만
    if (this.walk && Math.hypot(p.x - this.walk.pos.x, p.z - this.walk.pos.z) > 320 + (far && this.flight?.up ? Math.min(150, Math.max(0, this.flight.agl)) * 9 : 0)) return null;
    tmpV.copy(p).project(this.camera);
    if (tmpV.z > 1 || tmpV.x < -1.2 || tmpV.x > 1.2 || tmpV.y < -1.2 || tmpV.y > 1.2) return null;
    return { x: ((tmpV.x + 1) / 2) * this.w, y: ((1 - tmpV.y) / 2) * this.h };
  }

  // ───────────────────────── 내 아바타

  /** 아바타 모양. shown이 거짓이면 지도에는 숨김 (걸어보기에서는 위치를 꺼 두어도 고른 모습으로 걸음) */
  setAvatar(look: AvatarLook | null, shown = true) {
    const now = !!look && JSON.stringify(look) !== JSON.stringify(this.walkLook);
    this.walkLook = look ?? undefined;
    if (now && this.walk) this.street?.setMe(look); // 걷는 중에 바꾸면 바로 갈아입음
    this.avatarLook = shown ? this.walkLook : undefined;
    this.buildAvatarModel();
  }

  /** 내 위치 (위도·경도, 정확도 m). instant면 걷지 않고 바로 이동 */
  setMe(pos: { lat: number; lon: number; acc?: number } | null, instant = false) {
    this.me = pos ? { lat: pos.lat, lon: pos.lon, acc: pos.acc ?? 0 } : undefined;
    this.placeMe(instant);
  }

  /** 아바타를 화면 가운데로 */
  focusMe() {
    if (!this.me || !this.meta) return;
    const [x, z] = toLocal(this.me.lat, this.me.lon, areaOrigin(this.meta));
    this.targetGoal.set(x, 0, z);
    this.viewHGoal = this.clampH(Math.min(this.viewHGoal, 620));
  }

  /** 주변 여행자들 (위치는 동네 격자 가운데) */
  setOthers(list: { id: string; look: AvatarLook; lat: number; lon: number }[]) {
    const keep = new Set<string>();
    for (const o of list.slice(0, 24)) {
      keep.add(o.id);
      const key = JSON.stringify(o.look);
      const cur = this.others.get(o.id);
      if (cur && cur.key === key) {
        cur.lat = o.lat;
        cur.lon = o.lon;
        continue;
      }
      if (cur) this.dropOther(o.id);
      let seed = 0;
      for (const ch of o.id) seed = (seed * 31 + ch.charCodeAt(0)) % 100000;
      this.others.set(o.id, { lat: o.lat, lon: o.lon, key, home: new THREE.Vector3(), pos: new THREE.Vector3(), seed, face: 0, wait: 0 });
    }
    for (const id of [...this.others.keys()]) if (!keep.has(id)) this.dropOther(id);
    this.placeOthers();
    void this.dressOthers();
  }

  /** 주변 여행자 모습을 한 사람씩 받아 세움 (휴대폰에서도 가볍게 여덟 명까지, 나머지는 이름표만) */
  private dressing = false;
  private async dressOthers() {
    if (this.dressing) return;
    this.dressing = true;
    try {
      for (const [id, p] of [...this.others].slice(0, 8)) {
        if (p.model || this.others.get(id) !== p) continue;
        const m = await this.person(JSON.parse(p.key));
        if (this.disposed || this.others.get(id) !== p) {
          m.dispose();
          continue;
        }
        p.model = m;
        this.othersRoot.add(m.group);
      }
    } catch {
      // 못 받으면 이름표만 (1분 뒤 목록을 새로 읽을 때 다시)
    } finally {
      this.dressing = false;
    }
  }
  /** 걸어보기·내 정보와 같은 사람을 지도에 세울 모습으로 (mapPeople.ts, 처음 쓸 때 받음) */
  private stage?: Stage;
  private async person(look: AvatarLook) {
    const { MapPerson, Stage } = await import("./mapPeople");
    this.stage ??= new Stage(this.renderer);
    return MapPerson.load(this.stage, look);
  }
  /** 지도 노출이 달라져도 사람 밝기는 사진관과 비슷하게, 밤에는 조금만 어둡게 */
  private get gain() {
    return ((0.86 / this.renderer.toneMappingExposure) * (0.78 + 0.22 * this.look.dayF)) / (this.toon ? 1.15 : 1);
  }

  private dropOther(id: string) {
    const o = this.others.get(id);
    if (!o) return;
    o.model?.dispose();
    this.others.delete(id);
    this.anchors.delete(`o-${id}`);
  }

  private placeOthers() {
    if (!this.meta) return;
    const o = areaOrigin(this.meta);
    const { hw, hd } = this.extent;
    for (const [id, p] of this.others) {
      // 격자 가운데에서 사람마다 다른 방향으로 조금 떨어진 곳 (겹치지 않게)
      const [x0, z0] = toLocal(p.lat, p.lon, o);
      const a = (p.seed % 360) * (Math.PI / 180), r = 40 + (p.seed % 120);
      const x = Math.max(-hw + 20, Math.min(hw - 20, x0 + Math.cos(a) * r));
      const z = Math.max(-hd + 20, Math.min(hd - 20, z0 + Math.sin(a) * r));
      p.home.set(x, this.heightAt(x, z), z);
      p.pos.copy(p.home);
      this.anchors.set(`o-${id}`, p.home.clone());
    }
  }

  private updateOthers(t: number, dt: number) {
    if (!this.others.size) return;
    // 지도에서는 명소처럼 크게, 걸어보기 중에는 실제 키로
    const scale = this.walk ? 1 : Math.min(46, Math.max(8, this.viewH * 0.034)) * TALL;
    let i = 0;
    for (const [id, p] of this.others) {
      // 집 주변을 천천히 어슬렁: 걷다 멈췄다
      const ph = t * 0.12 + p.seed;
      const walk = Math.max(0, Math.sin(ph * 1.7));
      const x = p.home.x + Math.cos(ph) * 25, z = p.home.z + Math.sin(ph * 0.8) * 25;
      const dx = x - p.pos.x, dz = z - p.pos.z;
      let v = 0;
      if (walk > 0.15) {
        const k = Math.min(1, dt * 1.2 * walk);
        p.pos.x += dx * k;
        p.pos.z += dz * k;
        v = dt > 0 ? (Math.hypot(dx, dz) * k) / dt : 0;
        if (Math.hypot(dx, dz) > 0.5) {
          const dr = Math.atan2(dx, dz) - p.face;
          p.face += Math.atan2(Math.sin(dr), Math.cos(dr)) * Math.min(1, dt * 4);
        }
      }
      p.pos.y = this.heightAt(p.pos.x, p.pos.z);
      p.wait += dt;
      const a = this.anchors.get(`o-${id}`);
      if (p.model && (this.drawn + i++) % 3 === 0) {
        // 그림은 사람마다 돌아가며 세 번에 한 번 새로
        p.model.update(Math.min(0.12, p.wait), this.camera, this.h * this.renderer.getPixelRatio(), { at: p.pos, face: p.face, speed: v, scale, greet: false, gain: this.gain }, a);
        p.wait = 0;
      } else if (!p.model) a?.set(p.pos.x, p.pos.y + 4, p.pos.z);
    }
    this.drawn++;
  }
  private drawn = 0;

  // ───────────────────────── 커뮤니티 (모임·장소 글) 핀 자리

  private social: { id: string; lat: number; lon: number }[] = [];
  /** 지도 바깥 안개 땅 위 이웃 지역 이름표 자리 */
  setEdgeTags(list: { id: string; lat: number; lon: number }[]) {
    for (const p of this.edgeTags) this.anchors.delete(p.id);
    this.edgeTags = list;
    this.placeEdgeTags();
  }
  private placeEdgeTags() {
    if (!this.meta) return;
    const o = areaOrigin(this.meta);
    for (const p of this.edgeTags) {
      const [x, z] = toLocal(p.lat, p.lon, o);
      this.anchors.set(p.id, new THREE.Vector3(x, 4, z));
    }
  }

  // ───────────────────────── 둘레길·등산로 (선 map/trailLayer.ts, 이름표 자리)

  private trailList: { id: string; color: string; dash: boolean; p: number[][]; lat: number; lon: number }[] = [];
  private trailMarks: { id: string; lat: number; lon: number }[] = [];
  private trailLayer?: TrailLayer;
  private trailPick: string | null = null;
  /** 길과 봉우리 이름표. 지역이 바뀌거나 자료를 받으면 부름 */
  setTrails(list: { id: string; color: string; dash: boolean; p: number[][]; lat: number; lon: number }[], peaks: { id: string; lat: number; lon: number }[]) {
    for (const p of this.trailMarks) this.anchors.delete(p.id);
    this.trailList = list;
    this.trailMarks = [...list.map((t) => ({ id: `t-${t.id}`, lat: t.lat, lon: t.lon })), ...peaks];
    this.placeTrails();
    this.wake();
  }
  pickTrail(id: string | null) {
    this.trailPick = id;
    this.trailLayer?.select(id);
    this.wake();
  }
  private placeTrails() {
    if (this.trailLayer) {
      disposeTree(this.trailLayer.group);
      this.trailLayer.group.removeFromParent();
      this.trailLayer = undefined;
    }
    if (!this.meta || !this.data) return;
    const o = areaOrigin(this.meta);
    for (const p of this.trailMarks) {
      const [x, z] = toLocal(p.lat, p.lon, o);
      this.anchors.set(p.id, new THREE.Vector3(x, this.heightAt(x, z) + 5, z));
    }
    if (!this.trailList.length) return;
    const { hw, hd } = this.extent;
    const draw = this.trailList.map((t) => ({ id: t.id, color: t.color, dash: t.dash, lines: t.p.flatMap((q) => insideLines(q, (la, lo) => toLocal(la, lo, o), hw, hd)) }));
    this.trailLayer = new TrailLayer(draw, { heightAt: (x, z) => this.heightAt(x, z), relief: !!this.dem || this.hills.length > 0 });
    this.trailLayer.group.visible = this.opts.trails;
    this.trailLayer.select(this.trailPick);
    this.world.add(this.trailLayer.group);
  }

  setSocial(list: { id: string; lat: number; lon: number }[]) {
    for (const p of this.social) this.anchors.delete(p.id);
    this.social = list;
    this.placeSocial();
  }
  private placeSocial() {
    if (!this.meta) return;
    const o = areaOrigin(this.meta);
    for (const p of this.social) {
      const [x, z] = toLocal(p.lat, p.lon, o);
      this.anchors.set(p.id, new THREE.Vector3(x, this.heightAt(x, z) + 6, z));
    }
  }

  // ───────────────────────── 관광 코스 경로 (점선, 건물 위에 항상 보이게)

  setRoute(points: { lat: number; lon: number }[] | null) {
    this.route = points && points.length > 1 ? points : null;
    this.routeW = 0;
    if (!this.route) this.clearRoute();
  }

  private clearRoute() {
    for (const m of [...this.routeRoot.children] as THREE.Mesh[]) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
      this.routeRoot.remove(m);
    }
  }

  /** 화면에서 굵기가 일정하도록 확대 정도가 바뀌면 다시 그림 */
  private updateRoute() {
    if (!this.route || !this.meta) return;
    const ppm = this.pxPerMeter();
    if (!ppm) return;
    const w = 5 / ppm;
    if (this.routeW && Math.abs(w / this.routeW - 1) < 0.2) return;
    this.routeW = w;
    this.clearRoute();
    const o = areaOrigin(this.meta);
    const pts = this.route.map((p) => toLocal(p.lat, p.lon, o));
    const build = (width: number, color: string, order: number) => {
      const pos: number[] = [];
      const dash = w * 3.2, gap = w * 2.2;
      let phase = 0;
      for (let i = 1; i < pts.length; i++) {
        const [x1, z1] = pts[i - 1], [x2, z2] = pts[i];
        const len = Math.hypot(x2 - x1, z2 - z1);
        if (len < 0.01) continue;
        const ux = (x2 - x1) / len, uz = (z2 - z1) / len;
        const nx = -uz * width * 0.5, nz = ux * width * 0.5;
        let t = -phase;
        while (t < len) {
          const a = Math.max(0, t), b = Math.min(len, t + dash);
          if (b > a) {
            const ax = x1 + ux * a, az = z1 + uz * a, bx = x1 + ux * b, bz = z1 + uz * b;
            const y = (this.heightAt(ax, az) + this.heightAt(bx, bz)) / 2 + 1.5;
            pos.push(ax + nx, y, az + nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz, ax + nx, y, az + nz, bx - nx, y, bz - nz, ax - nx, y, az - nz);
          }
          t += dash + gap;
        }
        phase = len - t; // 다음 구간에서 점선 박자를 이어감 (남은 간격만큼 띄우고 시작)
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true, opacity: 0.95, side: THREE.DoubleSide }));
      m.renderOrder = order;
      m.frustumCulled = false;
      this.routeRoot.add(m);
    };
    build(w * 1.9, "#ffffff", 10);
    build(w, "#f03e3e", 11);
  }

  // ───────────────────────── 실시간으로 더한 장소 (카카오 검색 결과) 핀 자리

  private extra: { id: string; lat: number; lon: number }[] = [];
  setExtra(list: { id: string; lat: number; lon: number }[]) {
    for (const p of this.extra) this.anchors.delete(p.id);
    this.extra = list;
    this.placeExtra();
  }
  private placeExtra() {
    if (!this.meta) return;
    const o = areaOrigin(this.meta);
    for (const p of this.extra) {
      const [x, z] = toLocal(p.lat, p.lon, o);
      this.anchors.set(p.id, new THREE.Vector3(x, this.heightAt(x, z) + 4, z));
    }
  }

  /** 지금 화면 가운데의 위도·경도 (글·모임 장소로 씀) */
  centerLatLon(): { lat: number; lon: number } | null {
    if (!this.meta) return null;
    const [lat, lon] = fromLocal(this.target.x, this.target.z, areaOrigin(this.meta));
    return { lat, lon };
  }

  // ───────────────────────── 쿠폰 아이템

  /** 지도에 뿌려진 쿠폰들 (id: d-<쿠폰>-<칸>) */
  setDrops(list: { id: string; lat: number; lon: number; coupon?: number; title?: string; shop?: string }[]) {
    this.dropList = list;
    this.streetDrops();
    const keep = new Set<string>();
    for (const d of list.slice(0, 160)) {
      keep.add(d.id);
      if (this.drops.has(d.id)) continue;
      let seed = 0;
      for (const ch of d.id) seed = (seed * 31 + ch.charCodeAt(0)) % 100000;
      const gift = buildGift(seed);
      this.dropsRoot.add(gift.group);
      this.drops.set(d.id, { gift, lat: d.lat, lon: d.lon, seed });
    }
    for (const id of [...this.drops.keys()]) if (!keep.has(id)) this.removeDrop(id);
    this.placeDrops();
  }

  private dropList: { id: string; lat: number; lon: number; coupon?: number; title?: string; shop?: string }[] = [];
  /** 가방에 담아 둔 쿠폰은 거리에서 뺌, 쿠폰이 있으면 작은 가방을 멤 */
  private dropBag = new Set<number>();
  setDropBag(coupons: number[], bag: boolean) {
    this.dropBag = new Set(coupons);
    this.dropSling = bag;
    this.streetDrops();
  }
  private dropSling = false;
  /** 쿠폰 나눠 주는 사람의 팻말 글씨 두 줄 */
  private giverSign: [string, string] = ["", ""];
  setGiverSign(a: string, b: string) {
    this.giverSign = [a, b];
    this.street?.givers.text(a, b);
  }
  /** 이야기하던 쿠폰 나눠 주는 사람에게서 손으로 받아 가방에 넣음. 끝나면 가방의 화면 자리 (이야기가 끝났으면 null) */
  giftDrop(c: { coupon: number; title: string; shop: string }): Promise<{ x: number; y: number } | null> {
    const q = this.talk?.who.ped, st = this.street, w = this.walk;
    if (!q?.job || !st || !w || this.pick) return Promise.resolve(null);
    this.wake();
    return new Promise((done) => {
      this.pick = { id: "", act: true, gift: true, t: 0, side: 0, k: 0, done };
      if (!st.startGive(c, q)) this.endPick(true);
    });
  }
  private streetDrops() {
    if (!this.street || !this.walk || !this.meta) return;
    const o = areaOrigin(this.meta);
    const list = this.dropList
      .filter((d) => !this.dropBag.has(d.coupon ?? 0))
      .map((d) => {
        const [x, z] = toLocal(d.lat, d.lon, o);
        return { id: d.id, x, z, coupon: d.coupon ?? 0, title: d.title ?? "", shop: d.shop ?? "" };
      });
    this.street.setCoupons(list, this.dropSling || list.length > 0);
    this.street.givers.text(...this.giverSign);
  }

  /** 거리에서 쿠폰 줍기: 다가가서 → 쪼그려 집어 → 보고 → 가방에 넣음. 끝나면 가방의 화면 자리를 돌려줌 (못 주우면 null) */
  private pick: null | { id: string; act: boolean; gift?: boolean; t: number; side: number; k: number; done: (p: { x: number; y: number } | null) => void } = null;
  pickDrop(id: string): Promise<{ x: number; y: number } | null> {
    const st = this.street, w = this.walk;
    if (!st || !w || this.pick || this.offGround) return Promise.resolve(null);
    const c = st.coupons.at(id);
    // 멀리 있는 것(위치로 주운 쿠폰)은 두 걸음 앞으로 낙하산을 태워 보냄
    if (!c || Math.hypot(c.x - w.pos.x, c.z - w.pos.z) > 9) {
      let to: [number, number] | null = null;
      for (let k = 0; k < 40 && !to; k++) {
        const a = w.face + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.32, x = w.pos.x + Math.sin(a) * 2.2, z = w.pos.z + Math.cos(a) * 2.2;
        if (!st.blocked(x, z) && !st.blocked(w.pos.x + Math.sin(a) * 1.2, w.pos.z + Math.cos(a) * 1.2)) to = [x, z];
      }
      if (!to) return Promise.resolve(null);
      st.coupons.bring(id, to[0], to[1]);
    }
    this.wake();
    return new Promise((done) => (this.pick = { id, act: false, t: 0, side: 1, k: 0, done }));
  }
  /** 거리 장면에서 걷는 중인가 */
  get inStreet() {
    return !!(this.walk && this.street);
  }
  get pickingDrop() {
    return !!this.pick;
  }
  /** 손이 닿을 만큼 가까운 쿠폰 (걸을 때) */
  nearStreetDrop() {
    const w = this.walk;
    return w && this.street && !this.pick && !this.offGround ? this.street.coupons.near(w.pos.x, w.pos.z) : null;
  }
  /** 미니맵에 그릴 지역 지도 자료 */
  get mapData() {
    return this.data && this.meta ? { id: this.meta.id, data: this.data, ...this.extent } : null;
  }
  /** 걷는 자리와 보는 쪽 (미니맵) */
  walkSpot(): { x: number; z: number; face: number; cam: number; drops: number[][]; gifts: number[][] } | null {
    const w = this.walk;
    return w && { x: w.pos.x, z: w.pos.z, face: w.face, cam: w.camYaw, drops: this.street?.coupons.spots() ?? [], gifts: this.street?.givers.spots() ?? [] };
  }
  /** 걷는 자리의 위도·경도와 카메라가 보는 쪽(북쪽에서 시계 방향 라디안) */
  walkGeo(): { lat: number; lon: number; cam: number } | null {
    const w = this.walk;
    if (!w || !this.meta) return null;
    const [lat, lon] = fromLocal(w.pos.x, w.pos.z, areaOrigin(this.meta));
    return { lat, lon, cam: Math.atan2(Math.sin(w.camYaw), -Math.cos(w.camYaw)) };
  }
  private endPick(ok: boolean) {
    const p = this.pick;
    if (!p) return;
    this.pick = null;
    const w = this.walk;
    p.done(ok && w ? this.project(tmpA.set(w.pos.x, w.pos.y + 1.1, w.pos.z)) : null);
  }
  /** 다가가는 걸음과 몸짓. 걸음 입력을 대신 돌려줌 */
  private pickStep(dt: number): { x: number; z: number; v: number } | null {
    const p = this.pick, w = this.walk, st = this.street;
    if (!p || !w || !st) return null;
    p.t += dt;
    const c = st.coupons.at(p.id);
    if (p.act) {
      if (st.picking < 0 || p.t > 24) this.endPick(true); // 몸짓이 끝나지 않는 일이 있어도 조작은 돌려줌
      return { x: 0, z: 0, v: 0 };
    }
    if (!c || p.t > 8) {
      this.endPick(false);
      return null;
    }
    const dx = c.x - w.pos.x, dz = c.z - w.pos.z, d = Math.hypot(dx, dz) || 1;
    let turn = Math.atan2(dx, dz) - w.face;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    if (c.fall > 0 && d < 3) {
      w.face += turn * Math.min(1, dt * 5);
      return { x: 0, z: 0, v: 0 };
    }
    const stop = 0.66;
    if (d > stop + 0.05 && p.t < 5) return { x: dx / d, z: dz / d, v: Math.min(1.9, 0.35 + (d - stop) * 2.2) };
    w.face += turn * Math.min(1, dt * 9);
    // 너무 바짝 붙어 있으면 반걸음 물러남
    if (d < stop - 0.12 && !st.blocked(w.pos.x - (dx / d) * 0.3, w.pos.z - (dz / d) * 0.3)) return { x: -dx / d, z: -dz / d, v: 0.6 };
    if (Math.abs(turn) > 0.08 || Math.hypot(w.vx, w.vz) > 0.25) return { x: 0, z: 0, v: 0 };
    p.act = true;
    p.side = 0;
    if (!st.startPick(p.id, w.pos.x, w.pos.y, w.pos.z)) {
      // 정밀 아바타를 아직 못 받았으면 몸짓 없이
      st.coupons.take(p.id);
      st.coupons.drop();
      this.endPick(true);
    }
    return { x: 0, z: 0, v: 0 };
  }

  /** 거리에서 만난 사람과 이야기: 다가가 마주 서고, 카메라는 어깨 너머로 둘을 함께 비춤 */
  private talk: null | { who: Talker; t: number } = null;
  private talkEye: Talker | null = null;
  /** 말을 걸 만한 가까운 사람 (없거나 달리는 중이면 null) */
  nearTalk(): { kind: string; seed: number; seller: boolean; gift?: boolean; done?: boolean } | null {
    const w = this.walk, st = this.street;
    const q = w && st && !this.pick && !this.talk && !this.offGround && Math.hypot(w.vx, w.vz) < 3.2 ? st.nearTalker(w.pos.x, w.pos.y, w.pos.z, w.face) : null;
    this.talkEye = q;
    return q && { kind: q.kind, seed: q.seed, seller: !!q.folk, gift: q.gift, done: q.done };
  }
  /** 그 사람(이야기 중이면 상대) 머리 위의 화면 자리 */
  talkHead(): { x: number; y: number } | null {
    const q = this.talk?.who ?? this.talkEye, p = q?.ped ?? q?.folk;
    return q && p && this.walk ? this.project(tmpA.set(p.x, p.y + 1.72 * q.tall + 0.16, p.z)) : null;
  }
  /** 이야기 중인가 (걸어가 버리거나 Esc를 누르면 저절로 끝남) */
  get talking() {
    return !!this.talk;
  }
  startTalk() {
    const q = this.talkEye;
    if (!q || !this.street || !this.walk || this.pick || this.talk) return false;
    this.street.startTalk(q);
    this.talk = { who: q, t: 0 };
    this.wake();
    return true;
  }
  endTalk() {
    if (!this.talk) return;
    this.talk = null;
    this.street?.endTalk();
  }
  talkSpeak(on: boolean) {
    if (this.talk) this.street?.speak(on);
  }
  /** 마주 서기: 1.25m 앞까지 다가가고 바짝 붙었으면 반걸음 물러남. 걸으려 하면 이야기 끝 */
  private talkStep(dt: number, want: number): { x: number; z: number; v: number } | null {
    const q = this.talk, w = this.walk, st = this.street;
    if (!q || !w || !st) return null;
    q.t += dt;
    const p = q.who.ped ?? q.who.folk!, dx = p.x - w.pos.x, dz = p.z - w.pos.z, d = Math.hypot(dx, dz) || 1;
    if ((want > 0.3 && q.t > 0.5) || d > 6) {
      this.endTalk();
      return null;
    }
    let turn = Math.atan2(dx, dz) - w.face;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const stop = q.who.folk ? 1.7 : q.who.gift ? 1.16 : 1.25; // 쿠폰은 손에서 손으로 건넬 만큼 가까이
    if (d > stop + 0.12 && q.t < 3) return { x: dx / d, z: dz / d, v: Math.min(1.7, 0.35 + (d - stop) * 2) };
    w.face += turn * Math.min(1, dt * 6);
    if (d < 0.85 && q.t < 3 && !st.blocked(w.pos.x - (dx / d) * 0.3, w.pos.z - (dz / d) * 0.3)) return { x: -dx / d, z: -dz / d, v: 0.6 };
    return { x: 0, z: 0, v: 0 };
  }

  private removeDrop(id: string) {
    const d = this.drops.get(id);
    if (!d) return;
    this.dropsRoot.remove(d.gift.group);
    this.drops.delete(id);
    this.anchors.delete(id);
  }

  private placeDrops() {
    if (!this.meta) return;
    const o = areaOrigin(this.meta);
    for (const [id, d] of this.drops) {
      const [x, z] = toLocal(d.lat, d.lon, o);
      d.gift.group.position.set(x, this.heightAt(x, z), z);
      this.anchors.set(id, d.gift.group.position.clone());
    }
  }

  /** 줍기 효과: 상자가 튀어 오르고 반짝 터짐. 그 자리의 화면 좌표를 돌려줌 */
  collectDrop(id: string) {
    const d = this.drops.get(id);
    if (!d) return null;
    const pos = d.gift.group.position.clone();
    const sc = d.gift.group.scale.x;
    this.dropsRoot.remove(d.gift.group);
    this.drops.delete(id);
    const a = this.anchors.get(id);
    const screen = a ? this.project(a) : null;
    this.anchors.delete(id);
    if (this.street && this.walk) return screen; // 거리에서는 줍는 장면을 따로 보여 줌
    const b = new PickupBurst(pos, sc, d.gift);
    this.dropsRoot.add(b.group);
    this.bursts.push(b);
    this.avatar?.hop();
    return screen;
  }

  private updateDrops(t: number, dt: number) {
    if (this.drops.size) {
      const sc = Math.min(30, Math.max(5, this.viewH * 0.022));
      for (const [id, d] of this.drops) {
        d.gift.group.scale.setScalar(sc);
        d.gift.update(t);
        const a = this.anchors.get(id);
        if (a) a.set(d.gift.group.position.x, d.gift.group.position.y + sc * 1.1, d.gift.group.position.z);
      }
    }
    if (this.bursts.length) {
      for (const b of this.bursts) b.update(dt, t);
      for (const b of this.bursts.filter((x) => x.done)) {
        this.dropsRoot.remove(b.group);
        b.dispose();
      }
      this.bursts = this.bursts.filter((x) => !x.done);
    }
  }

  /** 아바타 기쁨 점프 (스탬프 받을 때) */
  cheer() {
    this.avatar?.hop();
    this.wake();
  }

  /** 지도 위 내 아바타: 고른 모습이 바뀔 때만 새로 받음 (받는 동안은 위치 원과 이름표만 — 예전 모습을 잠깐 보이지 않게) */
  private avatarKey = "";
  private avatarGen = 0;
  private buildAvatarModel() {
    if (this.accRing) {
      disposeTree(this.accRing);
      this.avatarRoot.remove(this.accRing);
      this.accRing = undefined;
    }
    if (!this.avatarLook) {
      this.avatarRoot.visible = false;
      return;
    }
    // 위치 정확도 원 (GPS 오차 범위)
    this.accRing = new THREE.Mesh(
      new THREE.CircleGeometry(1, 48),
      new THREE.MeshBasicMaterial({ color: "#4dabf7", transparent: true, opacity: 0.16, depthWrite: false }),
    );
    this.accRing.rotation.x = -Math.PI / 2;
    this.avatarRoot.add(this.accRing);
    this.placeMe(true);
    this.dressMe();
  }
  private dressMe(again = 0) {
    const look = this.avatarLook, key = JSON.stringify({ ...look, name: "", flag: "", pet: "" }); // 이름·국기는 이름표에만
    if (!look || !this.me || (key === this.avatarKey && !again)) return; // 위치를 켤 때 비로소 받음
    this.avatarKey = key;
    const gen = ++this.avatarGen;
    this.person(look).then(
      (m) => {
        if (gen !== this.avatarGen || this.disposed) return m.dispose();
        this.avatar?.dispose();
        this.avatar = m;
        this.avatarRoot.add(m.group);
        this.wake();
      },
      () => {
        if (gen === this.avatarGen && !this.disposed) setTimeout(() => gen === this.avatarGen && this.dressMe(again + 1), Math.min(60, 4 * 2 ** again) * 1000);
      },
    );
  }

  private placeMe(instant: boolean) {
    if (!this.me || !this.meta || !this.avatarLook) {
      this.avatarRoot.visible = false;
      this.anchors.delete("me");
      return;
    }
    const [x, z] = toLocal(this.me.lat, this.me.lon, areaOrigin(this.meta));
    this.meGoal.set(x, this.heightAt(x, z), z);
    if (instant || !this.avatarRoot.visible) this.mePos.copy(this.meGoal);
    this.avatarRoot.visible = true;
    this.anchors.set("me", this.mePos.clone());
    this.dressMe();
  }

  private updateAvatar(t: number, dt: number) {
    if (!this.avatarRoot.visible) return;
    const d = Math.hypot(this.meGoal.x - this.mePos.x, this.meGoal.z - this.mePos.z);
    let speed = 0;
    if (d > 0.5) {
      // 먼 곳은 빨리, 가까운 곳은 천천히 걸어감
      const sp = Math.min(Math.max(d * 1.3, 30), 420) * dt;
      const k = Math.min(1, sp / d);
      const dx = this.meGoal.x - this.mePos.x, dz = this.meGoal.z - this.mePos.z;
      this.mePos.x += dx * k;
      this.mePos.z += dz * k;
      this.mePos.y = this.heightAt(this.mePos.x, this.mePos.z);
      this.meFace = Math.atan2(dx, dz);
      speed = dt > 0 ? (d * k) / dt : 0;
    } else {
      // 가만히 있으면 살짝 비스듬히 카메라 쪽을 봄
      this.camera.getWorldDirection(tmpDir);
      this.meFace = Math.atan2(-tmpDir.x, -tmpDir.z) + 0.24;
    }
    this.meMoving = speed > 0;
    const dr = this.meFace - this.meTurn;
    this.meTurn += Math.atan2(Math.sin(dr), Math.cos(dr)) * Math.min(1, dt * 8);
    // 확대·축소해도 화면에서 비슷한 크기로 (명소처럼 과장)
    const sc = Math.min(60, Math.max(10, this.viewH * 0.045));
    if (this.accRing && this.me) {
      const r = Math.min(160, Math.max(sc * 1.4, this.me.acc));
      this.accRing.scale.setScalar(r * (1 + Math.sin(t * 2.5) * 0.04));
      this.accRing.position.set(this.mePos.x, this.mePos.y + 0.6, this.mePos.z);
    }
    const a = this.anchors.get("me");
    if (this.avatar) this.avatar.update(dt, this.camera, this.h * this.renderer.getPixelRatio(), { at: this.mePos, face: this.meTurn, speed, scale: sc * TALL, greet: !speed, gain: this.gain }, a);
    else a?.set(this.mePos.x, this.mePos.y + 4, this.mePos.z);
  }

  private disposed = false;
  dispose() {
    this.disposed = true;
    this.stopStreet(true);
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    disposeTree(this.world);
    this.avatar?.dispose();
    for (const id of [...this.others.keys()]) this.dropOther(id);
    this.stage?.dispose();
    this.precip.dispose();
    this.drift.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  // ───────────────────────── 지도 만들기

  private heightAt(x: number, z: number) {
    if (this.dem) return demHeight(this.dem, x, z);
    const y = this.hillAt(x, z);
    return this.site ? this.site.h(x, z, y) : y;
  }
  private hillAt(x: number, z: number) {
    let y = 0;
    for (const h of this.hills) {
      const d = Math.hypot(x - h.x, z - h.z) / h.r;
      if (d < 1) y = Math.max(y, h.h * Math.cos((d * Math.PI) / 2) ** 2);
    }
    return y;
  }

  private pal() {
    return palette(this.env.style, season());
  }

  private clearWorld() {
    const again = !!this.walk; // 거리를 받는 중이었어도 (stopStreet이 받던 것을 버리므로)
    this.stopStreet(true);
    if (again) this.prep(0.02);
    if (again) window.setTimeout(() => this.walk && this.startStreet()); // 지도 스타일만 바뀐 것: 새로 지은 뒤 다시
    this.dropTraffic();
    for (const g of [this.buildingsGroup, this.landmarksGroup, this.treesGroup, this.animGroup]) {
      disposeTree(g);
      g.clear();
    }
    for (const c of [...this.world.children]) {
      if (![this.buildingsGroup, this.landmarksGroup, this.treesGroup, this.animGroup].includes(c as THREE.Group)) {
        disposeTree(c);
        this.world.remove(c);
      }
    }
    this.crowns = undefined;
    this.animators = [];
    this.worldAnimators = [];
    this.bikeMesh = this.trailMesh = undefined;
    this.fireworks = undefined;
    this.treeSnow = -1;
    this.clouds = [];
    this.anchors.clear();
    this.mats = {};
    this.toonPairs = [];
    this.stream = null;
  }

  private rebuild() {
    if (!this.meta || !this.data) return;
    this.clearWorld();
    const P = this.pal();
    const { hw, hd } = this.extent;
    const data = this.data;

    const side = new THREE.MeshStandardMaterial({ color: P.side, flatShading: true, roughness: 0.9 });
    this.mats.top = new THREE.MeshStandardMaterial({ color: P.ground, roughness: 0.95 });
    this.ground = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 1, hd * 2), [side, side, this.mats.top, side, side, side]);
    this.ground.receiveShadow = true;
    this.world.add(this.ground);
    this.applyGroundThickness();
    // 지도 바깥 안개 낀 땅 (미니어처 보기에선 책상 위 모형이라 숨김)
    this.fogLand?.dispose();
    this.fogLand = buildFogLand(hw, hd);
    this.world.add(this.fogLand.group);
    this.buildOuter();

    this.mats.hill = new THREE.MeshStandardMaterial({ color: P.hill, flatShading: true, roughness: 0.95 });
    for (const h of this.hills) {
      const prof: THREE.Vector2[] = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        prof.push(new THREE.Vector2(h.r * t, h.h * Math.cos((t * Math.PI) / 2) ** 2));
      }
      const m = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), this.mats.hill);
      m.position.set(h.x, 0, h.z);
      m.receiveShadow = true;
      m.castShadow = true;
      this.world.add(m);
    }

    this.mats.water = new THREE.MeshStandardMaterial({ color: P.water, roughness: this.env.style === "real" ? 0.08 : 0.5, metalness: 0.1 });
    if (this.toon) patchToonWater(this.mats.water);
    this.mats.green = new THREE.MeshStandardMaterial({ color: P.green, roughness: 0.95 });
    // 물을 녹지보다 위에: 공원 안의 호수(석촌호수 등)가 공원 녹지에 덮이지 않게
    if (this.dem) {
      // 실제 지형: 녹지·모래·시가지·물을 땅 그림으로 칠한 지형 메시 (납작한 바닥 무늬는 산에 묻혀서 대신함)
      this.terrain = buildTerrain(this.dem, data, P, this.env.style === "real").group;
      this.world.add(this.terrain);
      // 화강암: 울산바위 봉우리 줄 + 가파른 산비탈 바위 무더기
      const meta = this.meta;
      const rock = meta ? buildGranite(this.dem, (la, lo) => toLocal(la, lo, areaOrigin(meta))) : null;
      if (rock) this.world.add(rock.group);
      // 정자·불상·흔들바위·계곡 절벽 (실물 크기)
      const sg = meta ? buildSights(this.dem, (la, lo) => toLocal(la, lo, areaOrigin(meta))) : null;
      if (sg) this.world.add(sg.group);
      this.rocks = [rock?.group, sg?.group].filter((g) => !!g);
      this.sightClears = sg?.clears ?? [];
      this.sightTops = sg?.tops ?? new Map();
      this.rockCovers = rock || sg ? (x: number, z: number) => !!rock?.covers(x, z) || !!sg?.covers(x, z) : undefined;
    } else {
      this.terrain = undefined;
      this.rocks = [];
      this.sightClears = [];
      this.sightTops = new Map();
      this.rockCovers = undefined;
      this.addGroundZones(data, P);
      this.addFlat(data.g, this.mats.green, 0.3);
    }
    this.addFlat(data.w, this.mats.water, 0.45);
    // 바다 위 작은 섬 (해안선 고리)
    if (data.l?.length) this.addFlat(data.l, new THREE.MeshStandardMaterial({ color: P.green, roughness: 0.95 }), 0.48);
    // 반짝이는 물결 (화면 효과)
    this.sparkleMesh = null;
    const spk = this.addFlat(data.w, sparkleMaterial(this.fxTime, this.sparkleK), 0.5);
    if (spk) {
      spk.receiveShadow = false;
      spk.castShadow = false;
      spk.renderOrder = 2;
      spk.visible = this.fx.sparkle;
      this.sparkleMesh = spk;
    }
    // 해수욕장 물가: 밀려오는 파도 거품 + 젖은 모래 (실제 지형 지역은 젖은 모래를 땅 그림에 칠함)
    const shore = buildShore(data, this.fxTime, { wetSand: !this.dem, y: 0.52 });
    if (shore) this.world.add(shore);
    // 흘러가는 구름 그림자 (화면 효과)
    const cloud = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), cloudShadowMaterial(this.fxTime, this.cloudK));
    cloud.rotation.x = -Math.PI / 2;
    cloud.position.y = 1.1;
    cloud.renderOrder = 3;
    cloud.visible = this.fx.clouds;
    this.world.add(cloud);
    this.cloudMesh = cloud;
    // 광안대교: OSM 길(납작한 띠)은 바다 위에 깔리니 빼고, 실물 크기 다리를 따로 지음 (buildLandmarks)
    this.gwangan = gwanganFrame((la, lo) => toLocal(la, lo, areaOrigin(this.meta!)), hw, hd);
    // 반포대교도 같은 식 (한강 위 납작한 길 띠 대신 실물 크기 다리·잠수교·분수)
    this.banpo = banpoFrame((la, lo) => toLocal(la, lo, areaOrigin(this.meta!)), hw, hd);
    for (const fr of [this.gwangan, this.banpo]) {
      if (!fr) continue;
      data.r = data.r.filter((l) => {
        if (l[0] < 8) return true;
        for (let i = 1; i + 1 < l.length; i += 2) if (!fr.onDeck(l[i], l[i + 1])) return true;
        return false;
      });
    }
    this.addRoads(data.r, P);
    this.bikeMesh = this.addRibbons(data.c ?? [], "#6fb981", 2.8, 0.9, "#51cf66");
    this.trailMesh = this.env.style === "real" ? this.addRibbons(data.k ?? [], "#b3936a", 2.4, 0.85, "#c9a878") : this.addRibbons(data.k ?? [], "#e8590c", 2.4, 0.85, "#ffa94d"); // 실사 화풍은 흙길 색
    if (this.view === "dio" && this.streamBuild && !this.dem) {
      const o = areaOrigin(this.meta);
      const st = (this.stream = this.streamBuild({ toXZ: (la, lo) => toLocal(la, lo, o), hw, hd, night: this.look.dayF < 0.4, road: P.roadMajor, flat: this.toon, wake: () => this.wake() }));
      if (st) {
        void st.ready.then(() => this.toon && this.stream === st && toonify(st.group, this.toonPairs, "world"));
        st.carve([...this.world.children, this.fogLand.group.children[0], ...(this.outerCity?.group.children ?? [])], [this.cloudMesh], [this.trailMesh, this.bikeMesh]); // 지도 밖 땅 판도 지도 밑까지 깔려 있어 같이 도려냄
        this.world.add(st.group);
        this.worldAnimators.push((t) => st.update(t, this.walk ? 70 : this.viewH));
      }
    }
    this.buildLandmarks();
    this.addBuildings(data.b, P);
    this.addTrees(data.g, data.w);
    this.addAnimLayer();
    if (this.toon) {
      for (const c of this.world.children) if (c !== this.landmarksGroup && c !== this.outerCity?.group) toonify(c, this.toonPairs, "world");
    }
    this.buildAvatarModel();
    this.placeOthers();
    this.placeDrops();
    this.placeSocial();
    this.placeEdgeTags();
    this.trailLayer = undefined; // clearWorld 가 이미 비움
    this.placeTrails();
    this.placeExtra();
    this.setOptions({});
    this.animGroup.visible = this.view === "anim";
    this.applyEnv();
    this.syncTraffic();
  }

  // ───────────────────────── 지도 위 차·사람 (디오라마·애니메이션 보기)
  private traffic: Traffic | null = null;
  private trafficGen = 0;
  private trafficTimer = 0;
  /** 큰길 가로수 자리 (traffic이 길에서 셈) */
  private sideTrees: number[] = [];
  private get trafficOn() {
    return (this.view === "dio" || this.view === "anim") && !(this.walk && this.street);
  }
  private dropTraffic() {
    this.trafficGen++;
    window.clearTimeout(this.trafficTimer);
    this.trafficTimer = 0;
    this.traffic?.dispose();
    this.traffic = null;
    this.sideTrees = [];
  }
  /** 보기가 바뀌었거나 지도를 새로 지었을 때: 필요하면 (지도가 먼저 뜨고 나서) 받아 지음 */
  private syncTraffic() {
    if (this.traffic) this.traffic.group.visible = this.trafficOn;
    if (!this.trafficOn || this.traffic || this.trafficTimer || !this.data || !this.meta) return;
    const gen = ++this.trafficGen;
    this.trafficTimer = window.setTimeout(() => {
      void import("./traffic")
        .then(({ Traffic }) => {
          this.trafficTimer = 0;
          if (gen !== this.trafficGen || this.disposed || !this.data || !this.meta) return;
          const { hw, hd } = this.extent;
          const tr = new Traffic({
            data: this.data,
            hw,
            hd,
            origin: areaOrigin(this.meta),
            area: this.meta.id,
            city: this.meta.city ?? "seoul",
            coast: this.meta.city === "gangwon" || this.meta.city === "jeju",
            taken: (x, z) => this.onDioFoot(x, z),
            heightAt: (x, z) => this.heightAt(x, z),
            floor: (x, z) => this.stream?.floorY(x, z) ?? null,
            dem: !!this.dem,
            rough: !!this.dem || this.hills.length > 0,
            low: this.env.quality === "low",
          });
          this.stream?.carve([tr.group.children[0]]);
          tr.group.visible = this.trafficOn;
          this.traffic = tr;
          this.world.add(tr.group);
          if (tr.net.trees.length) {
            this.sideTrees = tr.net.trees;
            this.replantTrees();
            this.applyEnv();
          }
          this.wake();
        })
        .catch((e) => {
          this.trafficTimer = 0;
          console.warn("지도 위 차·사람을 불러오지 못함", e);
        });
    }, 900);
  }

  /** 미니어처처럼 책상 위 모형으로 보는 보기 (미니어처·디오라마) */
  /** 지도 바깥을 책상(단색 배경)으로 두는 보기 — 디오라마 보기는 아이소 보기처럼 회색 땅·회색 도시·하늘을 씀 */
  private get deskLike() {
    return !this.walk && this.view === "mini";
  }
  private get miniLike() {
    return !this.walk && (this.view === "mini" || this.view === "dio");
  }

  // ───────────────────────── 디오라마 보기: 정밀 모형(실물 크기)을 실제 위치에
  private dioBuild?: (id: string, night: boolean) => DioModel | null;
  /** 청계천: 디오라마 보기에서만 길보다 낮은 실제 물길로 (cheonggyeStream) */
  private streamBuild?: (o: CgOpt) => CgStream | null;
  private stream: CgStream | null = null;
  /** 디오라마 보기의 내려다보는 각도 (끌어서 옆에서~위에서 자유롭게) */
  // 지금 보기의 기울기(도). 두 손가락 위아래 밀기·마우스 오른쪽 끌기로 바꾸고, 보기를 바꾸면 그 보기 기본값으로
  private tiltElev = VIEWS.iso.elev;
  private tiltMin() {
    return VIEWS[this.view].persp ? 6 : 14; // 정사영 보기는 너무 눕히면 땅이 납작해 보여서
  }
  private dioLoading = false;
  /** 모형이 덮는 곳 (지도 나무를 심지 않음): 가운데·회전·반너비 */
  private dioFeet: { x: number; z: number; c: number; s: number; hx: number; hz: number; screen?: boolean; id?: string; fly?: { x: number; z: number; r: number } }[] = [];

  /** 디오라마 보기로 바뀌면 모형 묶음을 받아(처음 한 번) 랜드마크·건물·나무를 다시 지음 */
  private syncDio(fly: boolean) {
    if (this.view === "dio" && !this.dioBuild) {
      if (this.dioLoading) return;
      this.dioLoading = true;
      import("./dioramaAll")
        .then((m) => {
          this.dioBuild = m.buildDioramaAny;
          this.streamBuild = m.buildCheonggye;
          if (this.view === "dio") this.syncDio(fly);
        })
        .finally(() => (this.dioLoading = false));
      return;
    }
    if (!this.meta || !this.data) return;
    this.rebuild();
    this.wake();
    if (fly && this.view === "dio") this.flyToDio();
  }

  /** 화면 가운데에서 가장 가까운 디오라마 모형으로 다가감 */
  private flyToDio() {
    let best: { x: number; z: number; r: number } | null = null;
    let bd = Infinity;
    for (const f of this.dioFeet) {
      const d = Math.hypot(f.x - this.targetGoal.x, f.z - this.targetGoal.z);
      if (d < bd) {
        bd = d;
        best = f.fly ?? { x: f.x, z: f.z, r: Math.max(f.hx, f.hz) };
      }
    }
    if (!best) {
      this.viewHGoal = this.clampH(Math.min(this.viewHGoal, 620));
      return;
    }
    this.targetGoal.set(best.x, 0, best.z);
    this.viewHGoal = this.clampH(Math.max(140, Math.min(520, best.r * 4.2)));
  }

  /** 정밀 모형을 지도 위 제자리에 (실제 지형·언덕·줄인 모형은 지도와 안 맞아 원래 작은 랜드마크 그대로) */
  private placeDio(p: MapPoint, x: number, base: number, z: number, night: boolean): boolean {
    if (this.view !== "dio" || !this.dioBuild || !DIORAMA_PLACES.has(p.id)) return false;
    if (this.sightTops.has(p.id)) return false; // 강원 명소: 지형 위 실물 모형이 이미 있음
    if (p.landmark === "lct") return false; // 엘시티: 실물 크기 랜드마크를 모든 보기에서 그대로
    if (SCENE_ONLY.has(p.id)) {
      // 줄여 꾸민 장면(해변·거리·벼랑): 실제 지도 위엔 얹지 않고 핀만
      this.anchors.set(p.id, new THREE.Vector3(x, base + 6, z));
      return true;
    }
    if (this.dioFeet.some((f) => Math.hypot(f.x - x, f.z - z) < Math.max(f.hx, f.hz) * 0.8)) {
      this.anchors.set(p.id, new THREE.Vector3(x, base + 8, z)); // 같은 모형이 바로 옆에 이미 있음
      return true;
    }
    let lm: DioModel | null = null;
    try {
      dioCtx.map = true;
      dioCtx.H = p.heading ? undefined : (dx, dz) => this.heightAt(x + dx, z + dz) - base;
      dioCtx.land = this.data ? { b: this.data.b, r: this.data.r, off: [x, z] } : undefined;
      lm = this.dioBuild(p.id, night);
    } catch {
      lm = null;
    } finally {
      dioCtx.map = false;
      dioCtx.H = undefined;
      dioCtx.land = undefined;
    }
    if (!lm) return false;
    // 모형의 밤 조명(SpotLight)은 지도에선 뺌: 경복궁 지역만 해도 47개라, 조명마다 셰이더 uniform이 늘어
    // 휴대폰 GPU 한도(조각 uniform 224~256)를 넘으면 모든 재질이 컴파일 실패 → 지도가 하얗게 됨
    dimNightGlow(lm.group, night);
    if (lm.hill || lm.mini || lm.noMap) {
      lm.group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
      if (!lm.noMap) return false;
      // 압축 거리 모형(명동 등): 실제 거리는 OSM 건물·길로 이미 있으니 아무것도 얹지 않고 핀만 (작은 랜드마크도 큰 길 위에 떠 보임)
      this.anchors.set(p.id, new THREE.Vector3(x, base + 6, z));
      return true;
    }
    const g = lm.group;
    const face = lm.turn ?? p.heading, ry = face ? (-face * Math.PI) / 180 : 0;
    g.rotation.y = ry;
    if (lm.spot && this.meta) {
      // 모형 원점의 실제 자리를 아는 모형: OSM 건물 윤곽에 맞춘 자리·방향 그대로
      const [sx, sz] = toLocal(lm.spot[0], lm.spot[1], areaOrigin(this.meta));
      base += this.heightAt(sx, sz) - this.heightAt(x, z);
      x = sx;
      z = sz;
    } else if (lm.off) {
      // 핀이 건물 가운데가 아닌 모형: 모형 가운데로 옮김 (지우는 둘레·자르는 면도 거기 기준)
      const v = new THREE.Vector3(lm.off[0], 0, lm.off[1]).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
      x += v.x;
      z += v.z;
    }
    // 모형 가운데 땅 높이를 지도 땅에 맞춤 (바닷가 벼랑 위 모형 등) + 지도 길·바닥 무늬 위로 살짝
    const gy = lm.ground ? lm.ground(0, 0) : 0;
    g.position.set(x, base + 0.55 - gy, z);
    g.updateMatrixWorld(true);
    // 전각마다 따로 선 모형(compose): 저마다 제자리 땅 높이에
    for (const o of g.children) {
      if (!o.userData.foot) continue;
      const v = o.getWorldPosition(new THREE.Vector3());
      o.position.y += this.heightAt(v.x, v.z) - this.heightAt(x, z);
    }
    g.updateMatrixWorld(true);
    // 받침 전체를 덮던 넓은 바다판·땅판은 실제 지도(바다·땅)와 어긋나니 걷어냄
    const dropWide = () => {
      const drop: THREE.Object3D[] = [];
      const mb = new THREE.Box3();
      g.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || m.userData.lmPart) return;
        mb.setFromObject(m);
        const sx = mb.max.x - mb.min.x, sz = mb.max.z - mb.min.z, sy = mb.max.y - mb.min.y;
        if (Math.max(sx, sz) > 150 && sy < 8) drop.push(m);
      });
      for (const o of drop) {
        o.removeFromParent();
        (o as THREE.Mesh).geometry.dispose();
      }
    };
    dropWide();
    const bb = new THREE.Box3().setFromObject(g), fullTop = lm.pin !== undefined ? g.position.y + lm.pin : bb.max.y + 3;
    // 모형 바닥 둘레 (모형 좌표)
    const lb = new THREE.Box3();
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      m.geometry.computeBoundingBox();
      if (m.geometry.boundingBox) lb.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix));
    });
    const hx = Math.min(240, lm.keep?.[0] ?? Math.max(-lb.min.x, lb.max.x));
    const hz = Math.min(240, lm.keep?.[1] ?? Math.max(-lb.min.z, lb.max.z));
    if (!lm.free) {
      // 강물·다리·벼랑처럼 받침 밖으로 뻗는 것은 바닥 둘레 조금 밖에서 자름
      const c = Math.max(hx, hz) * (lm.clip ? 1.3 : 1.2) + 8;
      const up = new THREE.Vector3(0, 1, 0), ctr = new THREE.Vector3(x, 0, z);
      const planes = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].map(([a, b]) => {
        const n = new THREE.Vector3(a, 0, b).applyAxisAngle(up, ry); // n·(점 - 가운데) <= c 만 남김
        return new THREE.Plane(n.clone().negate(), n.dot(ctr) + c);
      });
      // 재질은 모형끼리 같이 쓸 수 있으니 이 모형 몫으로 복제해서 자름
      const own = new Map<THREE.Material, THREE.Material>();
      const mine = (q: THREE.Material) => {
        // 셰이더 재질(LED 화면·분수·드론)은 복제하면 uniform이 따로 생겨 움직임이 멈춤 → 그대로 (자르지 않음)
        if ((q as THREE.ShaderMaterial).isShaderMaterial || q.clippingPlanes === planes) return q;
        let c2 = own.get(q);
        if (!c2) {
          c2 = q.clone();
          c2.clippingPlanes = planes;
          own.set(q, c2);
        }
        return c2;
      };
      const cut = () =>
        g.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.material) m.material = Array.isArray(m.material) ? m.material.map(mine) : mine(m.material);
        });
      cut();
      // glb 모형은 나중에 받아 채우니 받은 뒤 새 재질도 자르고, 넓은 바다판·땅판도 다시 걷어냄
      lm.ready?.then(() => {
        dropWide();
        cut();
      });
    }
    g.name ||= "dio:" + p.id;
    if (lm.homes) {
      this.dioHomes.push(g);
      g.userData.mapOnly = true;
      g.visible = !this.walk;
    }
    this.landmarksGroup.add(g);
    if (lm.clears) {
      // 넓은 모형(궁궐 등): 전각 자리만 지움 — 둘레 전체 원이면 궁 밖 건물까지 지워짐
      const up = new THREE.Vector3(0, 1, 0);
      for (const [cx, cz, r] of lm.clears) {
        const v = new THREE.Vector3(cx, 0, cz).applyAxisAngle(up, ry);
        this.landmarkClears.push({ x: x + v.x, z: z + v.z, r, homes: lm.homes });
      }
    } else this.landmarkClears.push({ x, z, r: Math.hypot(hx, hz) * 0.92 + 4 });
    const fc = Math.cos(ry), fs = Math.sin(ry), fly = { x, z, r: Math.max(hx, hz) };
    for (const [x0, z0, x1, z1] of lm.feet ?? [[-hx, -hz, hx, hz]]) {
      const u = (x0 + x1) / 2, v = (z0 + z1) / 2;
      this.dioFeet.push({ x: x + u * fc + v * fs, z: z - u * fs + v * fc, c: fc, s: fs, hx: (x1 - x0) / 2 + 3, hz: (z1 - z0) / 2 + 3, screen: lm.screen, id: p.id, fly });
    }
    this.anchors.set(p.id, new THREE.Vector3(x, fullTop, z));
    if (lm.update) this.animators.push((t) => lm!.update!(t));
    lm.ready?.then(() => {
      dimNightGlow(g, night);
      this.wake();
    });
    return true;
  }


  // ───────────────────────── 골목 걷기: 거리 높이 3인칭 (아바타 뒤를 따라가는 카메라)
  private walk: null | {
    pos: THREE.Vector3;
    face: number; // 캐릭터가 보는 방향 (+z에서 +x쪽 각)
    camYaw: number; // 카메라가 보는 방향
    /** 시장에서 걷기 시작: 시장 통로를 찾을 자리 */
    at?: [number, number];
    /** 이웃 지역에서 날아옴: 이어 날 자리와 높이 (땅에서) */
    fly?: [number, number, number];
    /** 다른 지역으로 순간이동: fly 자리가 장소이고, 그 장소가 내려다보이는 상공에서 시작 */
    over?: boolean;
    pitch: number;
    dist: number;
    moving: number;
    vx: number; // 지금 움직이는 속도 (m/초, 거리 장면)
    vz: number;
  } = null;
  private walkIn = { x: 0, y: 0 };
  /** 속도 단계 1~5 (걷기·날기 따로 기억). Shift를 누르는 동안은 적어도 4 */
  private paces = { walk: 2, fly: 2 };
  private walkKeys = new Set<string>();
  private walkGrid = new Map<string, number[]>();
  /** 실제 거리처럼 지은 걷기 장면 (street/). 받는 동안은 준비 화면이 지도를 가림 */
  private street: StreetWorld | null = null;
  private streetGen = 0;
  private streetDrop = 0;
  private treeAt: { x: number; z: number; pine?: boolean }[] = [];
  /** 골목 걷기를 켜고 끈 걸 화면(UI)에 알림 */
  onWalk?: (on: boolean) => void;
  /** 날아오르고 내려선 걸 알림 */
  onFly?: (on: boolean) => void;
  /** 거리를 준비하는 중 0~1, 다 갖춰져 화면을 열면 null */
  onStreetLoad?: (k: number | null) => void;
  /** 준비 화면이 가리고 있는 동안: 거리 장면이 들어선 때 (0이면 아직 받는 중), 아니면 null */
  private wait: { since: number } | null = null;
  /** 거리를 끝내 받지 못해 지도로 돌아옴 */
  onStreetFail?: () => void;
  private prep(k: number | null) {
    if (k === null && !this.wait) return;
    this.wait = k === null ? null : (this.wait ?? { since: 0 });
    if (this.street) this.street.hurry = !!this.wait;
    this.onStreetLoad?.(k);
  }
  /** 걷다가 지도 끝에 닿으면 그 바깥 점(이웃 지역 찾기용)과 걷던 방향, 떨어지면 null */
  onWalkEdge?: (p: { lat: number; lon: number; face: number; fly?: number } | null, areaId: string) => void;
  private walkEdge = false;
  private edgeAt = { x: 0, z: 0 };

  get walking() {
    return !!this.walk;
  }

  /** 골목 걷기 시작/끝. 시작 위치는 화면 가운데에서 가장 가까운 길 */
  setWalk(on: boolean, at?: { lat: number; lon: number; face?: number; look?: boolean; market?: boolean; fly?: number; over?: boolean }) {
    if (on === !!this.walk) return;
    if (!on) {
      const w = this.walk!;
      this.walk = null;
      for (const g of this.dioHomes) g.visible = true;
      this.freed = null;
      this.leap = null;
      if (this.flight) this.onFly?.(false);
      this.flight = null;
      if (this.warp) this.endWarp();
      this.camFly = this.lift = 0;
      this.leapAsk = this.soar = 0;
      this.jumpHold = -1;
      this.jumped = false;
      this.street?.high.stop();
      this.street?.aloft.drop();
      this.street?.unhold();
      this.stopStreet();
      this.prep(null);
      if (this.walkEdge) {
        this.walkEdge = false;
        this.onWalkEdge?.(null, "");
      }
      this.targetGoal.set(w.pos.x, 0, w.pos.z);
      this.target.copy(this.targetGoal);
      this.azGoal = this.az = w.camYaw + Math.PI;
      this.faceNorth(); // 걷던 쪽에서 돌아 정북으로
      this.viewHGoal = this.clampH(220);
      this.viewH = 160;
      this.camera = VIEWS[this.view].persp ? this.persp : this.ortho;
      this.renderPass.camera = this.avPass.camera = this.camera;
      this.syncAO();
      this.animGroup.visible = this.view === "anim";
      this.placeMe(true);
      this.wake();
      this.onWalk?.(false);
      return;
    }
    if (!this.data || !this.meta) return;
    this.buildWalkGrid();
    const at0 = at ? toLocal(at.lat, at.lon, areaOrigin(this.meta)) : null;
    const start = at0 ? this.nearestRoad(at0[0], at0[1]) : this.nearestRoad(this.target.x, this.target.z);
    // 이어 걷기면 걷던 방향, 장소에서 걷기(look)면 길에서 그 장소를 바라보게, 아니면 지금 보던 쪽으로
    const toward = at?.look && at0 && Math.hypot(at0[0] - start[0], at0[1] - start[1]) > 1.5 ? Math.atan2(at0[0] - start[0], at0[1] - start[1]) : undefined;
    const face = at?.face ?? toward ?? this.az + Math.PI;
    this.walk = { pos: new THREE.Vector3(start[0], this.floorAt(start[0], start[1], this.heightAt(start[0], start[1])), start[1]), face, camYaw: face, pitch: 0.12, dist: 5, moving: 0, vx: 0, vz: 0 };
    this.walk.at = at?.market && at0 ? at0 : undefined;
    this.walk.fly = at?.fly && at0 ? [at0[0], at0[1], at.fly] : undefined;
    this.walk.over = at?.over;
    for (const g of this.dioHomes) g.visible = false;
    this.camera = this.persp;
    this.renderPass.camera = this.avPass.camera = this.camera;
    this.syncAO();
    this.avatarRoot.visible = false;
    this.wake();
    this.onWalk?.(true);
    this.startStreet();
  }

  // ───────── 실제 거리 장면 (street/): 모든 지역
  private startStreet(again = 0) {
    if (!this.meta || !this.data) return;
    window.clearTimeout(this.streetDrop);
    const gen = ++this.streetGen;
    const alive = () => gen === this.streetGen && !!this.walk && !this.disposed;
    const go = (w: StreetWorld) => {
      if (!this.walk) return;
      this.street = w;
      w.enter(this.walk.pos.x, this.walk.pos.z, this.walkLook ?? DEFAULT_LOOK);
      w.setEnv(this.look, this.env);
      this.streetDrops();
      this.dropsRoot.visible = false;
      const p = this.walk.pos;
      // 시장 장소에서 걷기 시작하면 큰길이 아니라 시장 통로 안에서
      const m = this.walk.at && w.aisle(this.walk.at[0], this.walk.at[1], 90);
      if (m) {
        p.set(m[0], p.y, m[1]);
        this.walk.face = this.walk.camYaw = m[2];
      }
      this.walk.at = undefined;
      // 새 거리에서 막힌 자리(담·나무)면 가까운 빈자리로
      for (let k = 1; k < 900 && w.blocked(p.x, p.z); k++) {
        const a = k * 2.4, r = 1.1 * Math.sqrt(k); // 해바라기 씨 모양으로 33m까지
        if (!w.blocked(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r)) p.set(p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r);
      }
      p.y = this.floorAt(p.x, p.z, w.firm ? Math.max(p.y, w.floor(p.x, p.z)) : p.y);
      this.walk.dist = 3.6;
      this.walk.pitch = 0.05;
      const f = this.walk.fly;
      if (f) {
        // 날아서 넘어왔으면 지도 끝 안쪽 하늘에서 이어 날게
        const { hw, hd } = this.extent;
        p.x = Math.max(-hw + 90, Math.min(hw - 90, f[0]));
        p.z = Math.max(-hd + 90, Math.min(hd - 90, f[1]));
        this.startFlight(w, Math.sin(this.walk.face) * 12, 0, Math.cos(this.walk.face) * 12, true);
        p.y = Math.max(w.floor(p.x, p.z), w.heaven.top(p.x, p.z)) + f[2];
        if (this.walk.over) this.warp = { x: f[0], z: f[1], at: 0, n: 0 }; // 준비 화면 뒤에서 그 장소 상공으로
        this.walk.fly = this.walk.over = undefined;
        this.walk.pitch = 0.2;
        this.camFly = 1;
        this.flyCam.d = 0;
      }
      if (this.wait) this.wait.since = performance.now();
      this.prep(0.9);
      this.wake();
    };
    this.prep(this.street ? 0.9 : 0.02);
    if (this.street) return go(this.street);
    const { hw, hd } = this.extent;
    const data = this.data;
    const rounds = this.landmarkClears.filter((c) => !c.homes && !this.dioFeet.some((f) => Math.hypot(f.x - c.x, f.z - c.z) < 1));
    void import("./street")
      .then((m) =>
        m.StreetWorld.create({
          renderer: this.renderer,
          data,
          hw,
          hd,
          origin: areaOrigin(this.meta!),
          heightAt: (x, z) => this.heightAt(x, z),
          // 모형이 선 자리는 네모 발자국만 비우고, 발자국이 없는 옛 모형은 둥근 자리로
          cleared: (x, z, but) => this.onDioFoot(x, z, but) || rounds.some((c) => Math.hypot(c.x - x, c.z - z) < c.r),
          landmarks: [this.landmarksGroup, ...this.rocks],
          trees: this.treeAt,
          season: season(),
          low: this.env.quality === "low",
          area: this.meta!,
          stream: this.stream,
          decks: (x, z, g) => [...(this.banpo?.decks(x, z) ?? []), ...(this.gwangan?.decks(x, z, g) ?? [])],
          dem: !!this.dem,
          step: (k) => alive() && this.wait && !this.street && this.prep(0.05 + 0.75 * k), // 실패해 이미 연 뒤에 늦게 온 것은 버림
          me: this.walkLook ?? DEFAULT_LOOK,
        }, alive),
      )
      .then((w) => w && (alive() ? go(w) : w.dispose()))
      .catch((e) => {
        console.warn("거리 장면을 받지 못함", e);
        if (!alive() || this.street) return;
        if (again < 2) return void window.setTimeout(() => alive() && this.startStreet(again + 1), 900 + 1600 * again); // 잠깐 끊긴 것일 수 있어 두 번 더
        this.setWalk(false);
        this.onStreetFail?.();
      });
  }
  /** 준비 화면을 걷을 때가 됐나: 거리·아바타가 다 갖춰졌거나, 너무 오래 걸리면(아바타를 못 받는 등) 있는 대로 엶 */
  private openStreet(now: number) {
    const w = this.wait;
    if (!w || !this.street || this.warp || !(this.street.ready || (w.since && now - w.since > 20000))) return;
    this.prep(null);
  }
  /** 걷기를 끝내면 빌린 모형을 지도로 돌려놓고, 잠시 뒤 메모리를 비움 (바로 다시 걸으면 그대로 씀) */
  private stopStreet(now = false) {
    this.streetGen++;
    window.clearTimeout(this.streetDrop);
    const w = this.street;
    if (!w) return;
    this.endTalk();
    this.talkEye = null;
    w.exit();
    this.endPick(false);
    this.dropsRoot.visible = true;
    if (this.festGroup) this.festGroup.visible = true;
    const drop = () => {
      if (this.street !== w || (this.walk && !now)) return;
      this.street = null;
      w.dispose();
    };
    if (now) drop();
    else this.streetDrop = window.setTimeout(drop, 60_000);
    this.applyEnv();
  }
  get streetStats() {
    return this.street?.stats;
  }

  /** 조이스틱 입력 (x: 오른쪽 +, y: 앞 +, 길이 1 이하) */
  setWalkInput(x: number, y: number) {
    this.walkIn.x = x;
    this.walkIn.y = y;
    this.wake();
  }
  /** 지금 속도 단계 (날고 있으면 날기 속도) */
  get pace() {
    return this.paces[this.flight ? "fly" : "walk"];
  }
  /** 속도 한 단계 올리기·내리기 (걷거나 나는 중에도) */
  setPace(d: 1 | -1) {
    const k = this.flight ? "fly" : "walk";
    this.paces[k] = Math.max(1, Math.min(5, this.paces[k] + d));
    this.wake();
  }
  private paceNow() {
    return this.walkKeys.has("shift") ? Math.max(4, this.pace) : this.pace;
  }

  /** 점프 단추·Space를 누름(on)·뗌. 짧게: 앞에 낮은 담·장애물이 있으면 뛰어넘고 없으면 그 자리에서 뜀. 두 번 이어 누르면 10m, 길게 누르면 20m까지 (street/high.ts) */
  jump(on = true) {
    if (!on) {
      this.jumpHold = -1;
      this.street?.high.release();
      return;
    }
    if (!this.walk || !this.street || this.wait) return;
    const now = performance.now(), twice = now - this.jumpAt < 380;
    this.jumpAt = twice ? -1e9 : now;
    this.jumpHold = 0;
    this.jumped = true;
    if (twice) this.soar = 2;
    else this.leapAsk = 0.2; // 내려서기 직전에 눌러도 이어서 뜀
    this.soarT = 0;
    this.wake();
  }
  private jumpAt = -1e9;
  private jumpHold = -1; // 누르고 있는 시간(초), 안 누르면 -1
  private soar = 0; // 높은 점프를 하려는가: 1 누르는 동안만, 2 끝까지
  private soarT = 0;
  private jumped = false; // 이번 걷기에서 점프를 쓴 적이 있는가 (그때부터 둘레 지붕 모양을 담아 둠)
  private leap: Leap | null = null;
  private leapAsk = 0;
  private leapSee = { t: 0, on: 0 as 0 | 1 | 2 };
  /** 지금 점프하면: 1 앞의 것을 뛰어넘음, 2 지붕에서 내려감, 0 그냥 뜀 (단추 모양) */
  get jumpHint(): 0 | 1 | 2 {
    return this.walk && this.street && !this.leap ? this.leapSee.on : 0;
  }
  /** 발이 땅에서 떨어져 있거나 지붕 위인가 (줍기·말 걸기를 쉼) */
  private get offGround() {
    return !!this.leap?.flying || !!this.street?.high.on || !!this.flight;
  }

  // ───────── 날기 (street/flight.ts): 단추·F로 날아오르고, 다시 누르면 내려앉음 (내려가는 중이면 그만둠)
  private flight: Flight | null = null;
  private lift = 0; // 위·아래 단추 (1 ~ -1)
  private flyNote = { k: 0 as 0 | 1 | 2 | 3, at: -1e9 };
  /** 지금 나는 모습 (단추·높이 표시): 걷는 중이면 null */
  get flyState(): { land: boolean; alt: number } | null {
    const F = this.flight;
    return F && F.up ? { land: F.mode === "land", alt: Math.max(0, F.agl) } : null;
  }
  /** 알려 줄 말: 1 내릴 땅이 없음, 2 머리 위가 막힘, 3 지도 끝 (3초 동안) */
  get flyHint() {
    return performance.now() - this.flyNote.at < 3200 ? this.flyNote.k : 0;
  }
  fly() {
    const w = this.walk, st = this.street, F = this.flight, H = st?.high;
    if (!w || !st || !H || this.wait || this.warp || this.pick || this.talk) return;
    this.wake();
    if (F?.up) return F.land(F.mode !== "land");
    const up = H.fly || !!this.leap?.flying;
    this.startFlight(st, w.vx, H.fly ? H.vy : up ? this.leap!.rise : 0, w.vz, up);
  }
  private startFlight(st: StreetWorld, vx: number, vy: number, vz: number, up: boolean) {
    this.flight = st.takeoff(this.walk!.pos, vx, vy, vz, up);
    this.freed = this.leap = null;
    this.leapAsk = this.soar = 0;
    this.jumped = true; // 지붕에 내려설 수 있으니 둘레 지붕 모양을 계속 담아 둠
    this.pitchTo = 0.2;
    this.onFly?.(true);
  }
  /** 위(1)·아래(-1) 단추를 누르는 동안 */
  setLift(v: number) {
    this.lift = v;
    this.wake();
  }
  /** 나는 동안의 한 프레임 (걸음 셈 대신) */
  // ── 순간이동: 화면을 잠깐 덮고 고른 장소의 하늘로 옮긴 뒤, 둘레가 다 지어지면 걷음
  /** at = 화면을 덮기 시작한 때, n = 옮긴 뒤 지난 프레임 (0 = 아직 안 옮김, 음수 = 자리를 잡음) */
  private warp: { x: number; z: number; at: number; n: number } | null = null;
  private gaze = false; // 순간이동한 뒤 장소를 내려다보는 중: 앞으로 나아가면 다시 앞을 봄
  /** 화면을 덮을 때(true)와 걷을 때(false) */
  onWarp?: (on: boolean) => void;
  /** 나는 중에만: 그 장소 상공으로 바로 옮겨 이어 남. 날고 있지 않거나 지금 지도 밖이면 false */
  teleport(lat: number, lon: number) {
    const F = this.flight;
    if (!this.walk || !this.street || !this.meta || !F?.up || this.wait) return false;
    const [x, z] = toLocal(lat, lon, areaOrigin(this.meta));
    if (Math.abs(x) > this.extent.hw || Math.abs(z) > this.extent.hd) return false;
    if (this.warp) return true;
    F.land(false);
    this.warp = { x, z, at: performance.now(), n: 0 };
    this.onWarp?.(true);
    this.wake();
    return true;
  }
  private endWarp() {
    this.warp = null;
    if (this.street) this.street.hurry = !!this.wait;
    this.onWarp?.(false);
  }
  /** (x, z)가 앞쪽 아래로 내려다보이는 하늘 자리로 옮김: 되도록 yaw 쪽에서, 앞을 가리는 것이 있으면 다른 쪽에서 */
  private hoverOver(st: StreetWorld, F: Flight, x: number, z: number, yaw: number) {
    const w = this.walk!, Y = st.heaven, X = this.extent.hw - 24, Z = this.extent.hd - 24, roof = Y.top(x, z);
    let best = Infinity;
    for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
      const c = Math.cos(yaw + a), s = Math.sin(yaw + a), px = Math.max(-X, Math.min(X, x - s * 48)), pz = Math.max(-Z, Math.min(Z, z - c * 48));
      let up = 42, near = -Infinity;
      for (let k = 2; k <= 11; k++) up = Math.max(up, (Y.top(x + ((px - x) * k) / 9, z + ((pz - z) * k) / 9) + 3 - roof) / (k / 9)); // 장소에서 카메라까지 이은 줄이 건물·언덕에 안 걸리게
      for (let k = 0; k < 8; k++) near = Math.max(near, Y.top(px + Math.cos(k * 0.7854) * 5, pz + Math.sin(k * 0.7854) * 5));
      const y = Math.min(Y.ceil - 6, Math.max(roof + Math.min(up, 95), near + 9)), cost = y - roof + Math.abs(a) * 7 + Math.max(0, 40 - Math.hypot(px - x, pz - z)) * 2;
      if (cost >= best) continue;
      best = cost;
      w.pos.set(px, y, pz);
    }
    const d = Math.hypot(x - w.pos.x, z - w.pos.z), dir = d > 2 ? Math.atan2(x - w.pos.x, z - w.pos.z) : yaw;
    w.face = w.camYaw = dir;
    w.pitch = Math.max(0.25, Math.min(0.95, Math.atan2(w.pos.y - roof, d + 5))); // 장소가 아바타 머리 바로 위에 오게 내려다봄
    this.pitchTo = null;
    this.gaze = true;
    F.v.set(0, 0, 0);
    F.ground = Y.top(w.pos.x, w.pos.z);
    F.agl = w.pos.y - F.ground;
    this.camFly = 1;
    this.flyCam.d = 0;
  }
  /** 옮기는 동안 매 프레임. true면 나는 셈을 쉼 */
  private warpStep(st: StreetWorld, F: Flight) {
    const W = this.warp!, w = this.walk!, now = performance.now();
    if (!W.n) {
      if (now - W.at < 190) return false; // 화면이 다 덮일 때까지는 날던 대로
      W.at = now;
      W.n = 1;
      st.hurry = true;
      const far = Math.hypot(W.x - w.pos.x, W.z - w.pos.z) > 60;
      this.hoverOver(st, F, W.x, W.z, far ? Math.atan2(W.x - w.pos.x, W.z - w.pos.z) : w.camYaw);
      st.arrived(W.x, W.z, true);
    } else if (W.n > 0) {
      W.n++;
      if (!st.arrived(W.x, W.z, false) && now - W.at < 7000) return true;
      this.hoverOver(st, F, W.x, W.z, w.camYaw); // 높이 지도를 읽었으니 제대로 다시
      W.n = -3;
    } else if (++W.n === 0) {
      this.endWarp();
      F.v.set(Math.sin(w.face) * 5, -5, Math.cos(w.face) * 5); // 미끄러져 들어와 멈추듯
    }
    return true;
  }
  private updateFlight(st: StreetWorld, F: Flight, t: number, dt: number, ix: number, iy: number) {
    const w = this.walk!, K = this.walkKeys, fx = Math.sin(w.camYaw), fz = Math.cos(w.camYaw), L = Math.max(1, Math.hypot(ix, iy)), was = F.mode;
    if (this.warp && this.warpStep(st, F)) w.vx = w.vz = 0;
    else if (dt > 0) {
      const k = { x: (fx * iy - fz * ix) / L, z: (fz * iy + fx * ix) / L, up: K.has("e") ? 1 : K.has("q") ? -1 : this.lift, lv: this.paceNow() };
      w.face = F.step(dt, w.pos, w.face, k, st.soarOn(F, w.pos));
      w.vx = F.v.x;
      w.vz = F.v.z;
    }
    if (F.mode !== was) {
      if (F.mode === "land") this.pitchTo = 0.62; // 내려설 곳이 보이게 내려다봄
      else if (F.mode === "fly" && was === "land") this.pitchTo = 0.2;
      else if (F.landed && F.site) {
        st.alightAt(F.site);
        this.pitchTo = 0.05;
        this.onFly?.(false);
      }
    }
    if (F.note) {
      this.flyNote = { k: F.note, at: performance.now() };
      F.note = 0;
    }
    if (F.wall) this.flyNote = { k: 3, at: performance.now() };
    if (this.gaze && !this.warp && (F.mode === "land" || Math.hypot(ix, iy) > 0.3)) {
      this.gaze = false;
      if (F.mode !== "land") this.pitchTo = 0.25;
    }
    if (this.pitchTo !== null) {
      w.pitch += (this.pitchTo - w.pitch) * (1 - Math.exp(-dt * 2.6));
      if (Math.abs(this.pitchTo - w.pitch) < 0.01) this.pitchTo = null;
    }
    // 도는 쪽으로 카메라도 천천히
    if (!this.pointers.size && iy > -0.3) {
      const c = w.face - w.camYaw;
      w.camYaw += Math.atan2(Math.sin(c), Math.cos(c)) * Math.min(1, dt * 1.7 * Math.abs(ix) + (iy > 0.1 ? dt * 0.5 : 0));
    }
    w.moving = 0;
    this.edge(F.up ? 70 : 8);
    st.update(t, dt, { x: w.pos.x, y: w.pos.y + F.bob, z: w.pos.z, face: w.face, speed: 0, camYaw: w.camYaw, foot: F.ground, air: F.air, rise: 0, fly: F }, this.persp);
    if (F.done) {
      this.flight = null;
      if (F.landed) st.alight(F.air.side);
      else this.onFly?.(false); // 머리 위가 막혀 못 날아오름
    }
  }
  private pitchTo: number | null = null;
  /** 점프 시작과, 앞에 넘을 것이 있는지 가끔 살펴보기. (dx, dz) = 가려는 쪽 */
  private startLeap(st: StreetWorld, dx: number, dz: number, going: boolean, dt: number) {
    const w = this.walk!, S = this.leapSee, H = st.high, L = Math.hypot(dx, dz) || 1, v = Math.max(0, (w.vx * dx + w.vz * dz) / L), floor = st.firm ? undefined : this.walkFloor;
    if (this.jumpHold >= 0 && (this.jumpHold += dt) > 0.26 && this.jumpHold < 50) {
      this.jumpHold = 100; // 한 번 누름에 한 번만
      if (!this.soar) this.soar = 1;
      this.soarT = 0;
    }
    const sky = H.crown(w.pos.y) - 8; // 뛰어오를 높이의 벽·지붕까지 담음
    if (this.soar) {
      const near = st.aloft.keep(w.pos.x, w.pos.z, 14, sky);
      if ((this.soarT += dt) > 1.6 || H.high) this.soar = 0;
      else if (near) {
        H.jump(w.pos, this.soar === 2, st.lead);
        if (this.soar === 1 && this.jumpHold < 0) H.release(); // 준비하는 사이 손을 뗐으면
        this.leap = null;
        this.soar = this.leapAsk = 0;
        S.on = 0;
        S.t = 0.3;
        return;
      }
    } else if (this.jumped) st.aloft.keep(w.pos.x, w.pos.z, H.on ? 5 : 1.5, sky);
    S.t -= dt;
    if ((this.leap && !this.leap.down) || H.fly) {
      this.leapAsk = Math.max(0, this.leapAsk - dt);
      return;
    }
    if (H.on) {
      if (this.leapAsk > 0) {
        H.hop(w.pos, st.lead);
        this.leapAsk = 0;
        S.on = 0;
      } else if (S.t <= 0) {
        S.t = 0.16;
        S.on = H.edge(w.pos, dx / L, dz / L) ? 2 : 0;
      }
    } else if (this.leapAsk > 0) {
      const p = st.leapPath(w.pos, dx / L, dz / L, v, floor);
      this.leap = st.leap(p, w.pos, v, going);
      this.leapAsk = 0;
      S.on = 0;
      S.t = 0.3;
    } else if (S.t <= 0) {
      S.t = 0.16;
      S.on = st.leapPath(w.pos, dx / L, dz / L, v, floor, false) ? 1 : 0;
    }
  }

  /** 건물 바닥(충돌)을 20m 칸으로 나눠 둠 — 지운 자리(명소 모형)는 빼고 */
  private buildWalkGrid() {
    this.walkGrid.clear();
    const b = this.data?.b ?? [];
    const clears = this.landmarkClears.filter((c) => !c.homes);
    b.forEach((f, i) => {
      if (f[1] === 2) return; // 차양 밑은 지나다님
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let k = 2; k + 1 < f.length; k += 2) {
        x0 = Math.min(x0, f[k]);
        x1 = Math.max(x1, f[k]);
        z0 = Math.min(z0, f[k + 1]);
        z1 = Math.max(z1, f[k + 1]);
      }
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      if (clears.some((c) => Math.hypot(c.x - cx, c.z - cz) < c.r)) return;
      for (let gx = Math.floor(x0 / 20); gx <= Math.floor(x1 / 20); gx++)
        for (let gz = Math.floor(z0 / 20); gz <= Math.floor(z1 / 20); gz++) {
          const key = gx + "," + gz;
          const l = this.walkGrid.get(key);
          if (l) l.push(i);
          else this.walkGrid.set(key, [i]);
        }
    });
  }

  /** 건물 안·물 위·지도 밖이면 막힘 */
  private blocked(x: number, z: number) {
    const { hw, hd } = this.extent;
    if (Math.abs(x) > hw - 2 || Math.abs(z) > hd - 2) return true;
    if (this.street && this.walk) return this.street.blocked(x, z);
    if (this.stream?.blocks(x, z)) return true;
    const ids = this.walkGrid.get(Math.floor(x / 20) + "," + Math.floor(z / 20));
    if (ids) {
      const b = this.data!.b;
      for (const i of ids) {
        const f = b[i];
        let inside = false;
        for (let a = 2, j = f.length - 2; a + 1 < f.length; j = a, a += 2) {
          const xi = f[a], zi = f[a + 1], xj = f[j], zj = f[j + 1];
          if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
        }
        if (inside) return true;
      }
    }
    return false;
  }

  /** 가장 가까운 길 위 점 */
  private nearestRoad(x: number, z: number): [number, number] {
    let best: [number, number] = [x, z], bd = Infinity;
    const scan = (l: number[], from: number, more: number) => {
      for (let i = from; i + 3 < l.length; i += 2) {
        const ax = l[i], az = l[i + 1], bx = l[i + 2], bz = l[i + 3];
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z) + more;
        if (d < bd && !this.blocked(px, pz) && !this.onDioFoot(px, pz)) {
          bd = d;
          best = [px, pz];
        }
      }
    };
    for (const l of this.data?.r ?? []) scan(l, 1, 0);
    // 산·오름은 등산로에서도 (찻길이 더 멀 때만)
    if (this.dem) for (const l of this.data?.k ?? []) scan(l, 0, 25);
    return best;
  }

  /** 걷기: 입력은 카메라 기준 (앞으로 밀면 카메라가 보는 쪽으로), 카메라는 캐릭터 뒤로 천천히 돌아옴 */
  private updateWalk(t: number, dt: number) {
    const w = this.walk;
    if (!w) return;
    // 숫자가 아닌 값이 한 번이라도 섞이면 그 뒤로 영영 못 움직이므로, 마지막으로 멀쩡하던 자리로 되돌림
    if (!Number.isFinite(dt)) dt = 0;
    if (!Number.isFinite(this.walkIn.x + this.walkIn.y)) this.walkIn.x = this.walkIn.y = 0;
    if (Number.isFinite(w.pos.x + w.pos.y + w.pos.z + w.vx + w.vz + w.face + w.camYaw)) {
      this.sound.copy(w.pos);
      this.soundYaw = w.camYaw;
    } else {
      w.pos.copy(this.sound);
      w.vx = w.vz = w.moving = 0;
      w.face = w.camYaw = this.soundYaw;
      this.freed = this.leap = null;
      this.street?.high.stop();
      this.street?.unhold();
    }
    const K = this.walkKeys;
    let ix = this.walkIn.x, iy = this.walkIn.y;
    if (K.has("w") || K.has("arrowup")) iy = 1;
    if (K.has("s") || K.has("arrowdown")) iy = -1;
    if (K.has("a") || K.has("arrowleft")) ix = -1;
    if (K.has("d") || K.has("arrowright")) ix = 1;
    if (this.wait) ix = iy = 0; // 준비 화면이 가린 동안은 제자리
    if (this.flight && this.street) return this.updateFlight(this.street, this.flight, t, dt, ix, iy);
    const au = this.pickStep(dt) ?? this.talkStep(dt, Math.hypot(ix, iy));
    if (au) ix = iy = 0;
    const mag = Math.min(1, Math.hypot(ix, iy));
    const lv = this.paceNow() - 1, run = !au && lv > 2;
    let moving = 0;
    const st = this.street, go = mag > 0.08 || !!au?.v;
    const fx = Math.sin(w.camYaw), fz = Math.cos(w.camYaw);
    let mx = go ? fx * iy - fz * ix : 0, mz = go ? fz * iy + fx * ix : 0; // 오른쪽 = (-cos, sin)
    if (au) [mx, mz] = [au.x, au.z];
    let ml = Math.hypot(mx, mz) || 1;
    if (st) {
      // 실제 거리에선 사람처럼: 속도 단계대로(천천히 1.2 · 걷기 2.1 · 빠른 걸음 3.4 · 달리기 5.6 · 전력 7.2m/초) 서서히 붙고, 멈출 때도 한두 걸음에 걸쳐 섬
      const top = au ? au.v : go ? (st.high.fly ? [2.6, 3.8, 5, 6.4, 8] : [1.2, 2.1, 3.4, 5.6, 7.2])[lv] * mag : 0, now = Math.hypot(w.vx, w.vz);
      const k = 1 - Math.exp(-dt * (top < now - 0.3 ? 6.5 : run ? 3.6 : 6) * (this.leap?.flying ? 0.25 : st.high.fly ? 0.6 : 1)); // 떠 있는 동안엔 방향을 조금만 바꿀 수 있음
      w.vx += ((mx / ml) * top - w.vx) * k;
      w.vz += ((mz / ml) * top - w.vz) * k;
      mx = w.vx;
      mz = w.vz;
      ml = Math.hypot(mx, mz) || 1;
      if (!go && ml < 0.12) w.vx = w.vz = mx = mz = 0;
    }
    const x0 = w.pos.x, z0 = w.pos.z;
    if (st && (au || this.freed)) this.leapAsk = this.soar = 0;
    else if (st && dt > 0 && !this.wait) this.startLeap(st, go ? fx * iy - fz * ix : Math.sin(w.face), go ? fz * iy + fx * ix : Math.cos(w.face), go, dt);
    const H = st?.high, high = !!H?.on; // high = 높이 떠 있거나 지붕 위 (자리는 high.ts가 옮김)
    const J = this.leap, over = high || (!!J?.plan && !J.down); // over = 정해 둔 길로 넘어가는 중 (걸음·부딪힘 셈을 쉼)
    if (st && H && high) {
      if (dt > 0) {
        H.step(dt, w.pos, mx, mz, go);
        if (H.fly && w.pos.y - H.under < 1) st.passing(w.pos, w.face, w.vx, w.vz, dt);
        if (!H.on) {
          st.alight(H.air.side);
          const q = H.slip;
          if (q) this.freed = { x0: q.x, z0: q.z, x: q.to[0], z: q.to[2], t: 0 };
        }
      }
    } else if (st && J && over) {
      const v = J.step(dt, w.pos), { dx, dz } = J.plan!;
      w.vx = mx = dx * v;
      w.vz = mz = dz * v;
      ml = v || 1;
      const d = Math.atan2(dx, dz) - w.face;
      w.face += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 12);
      st.passing(w.pos, w.face, w.vx, w.vz, dt);
      if (J.down) st.alight(J.air.side);
      moving = run ? 1 : 0.75;
    } else if (J && !J.down) w.pos.y = J.ground;
    // 사람과 부딪힘: 닿으면 막히고, 스칠 것 같으면 반 발 옆으로
    if (st && dt > 0 && !over) {
      const T = st.meet(w.pos, w.face, w.vx, w.vz, dt);
      if (T.hit > 0) {
        const vn = w.vx * T.nx + w.vz * T.nz;
        if (vn < 0) {
          const k = (T.hit > 2.4 ? 1.15 : 0.9) * vn;
          w.vx -= T.nx * k;
          w.vz -= T.nz * k;
          if (T.hit > 2.4) {
            w.vx *= 0.35;
            w.vz *= 0.35;
          }
        }
      }
      if (go && !au) {
        mx = w.vx + T.sx;
        mz = w.vz + T.sz;
        ml = Math.hypot(mx, mz) || 1;
      } else if (T.hit > 0) {
        mx = w.vx;
        mz = w.vz;
        ml = Math.hypot(mx, mz) || 1;
      }
    }
    if (high) {
      if (go) this.turn(Math.atan2(fx * iy - fz * ix, fz * iy + fx * ix), ix, iy, dt);
      moving = go ? (run ? 1 : 0.75) : 0;
    } else if (over) this.freed = null;
    else if (st && this.unjam(st, go ? mx : 0, go ? mz : 0, !!au, dt)) moving = 0;
    else if (st ? mx || mz : go) {
      const sp = st ? ml * dt : (run ? 9 : 4.2) * mag * dt;
      const nx = w.pos.x + (mx / ml) * sp, nz = w.pos.z + (mz / ml) * sp;
      // 벽에 닿으면 미끄러지듯 (x만·z만). 모형 위에선 1.3m 넘는 턱도 벽
      const tryAt = (x: number, z: number) => {
        if (this.blocked(x, z)) return false;
        const y = this.floorAt(x, z, w.pos.y);
        if (y - w.pos.y > 1.3) return false;
        w.pos.set(x, y, z);
        return true;
      };
      if (st) {
        // 조금씩 나눠 걸으며 벽·기둥 겉을 따라 비켜 감 (모형 벽·계단이 있는 지역은 12cm씩)
        const n = Math.ceil(sp / (st.firm ? 0.12 : 0.25));
        for (let i = 0; i < n; i++) if (!st.move(w.pos, ((mx / ml) * sp) / n, ((mz / ml) * sp) / n, st.firm ? undefined : this.walkFloor)) break;
      } else if (!tryAt(nx, nz) && !tryAt(nx, w.pos.z)) tryAt(w.pos.x, nz);
      const want = st && go && !au ? Math.atan2(mx + fx * iy - fz * ix, mz + fz * iy + fx * ix) : Math.atan2(mx, mz);
      const d = want - w.face, back = !!au && au.v < 0.65 && Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > 1.6; // 물러날 땐 돌아서지 않음
      this.turn((!st || go) && !back ? want : null, go ? ix : 0, go ? iy : -1, dt);
      moving = run ? 1 : 0.75;
    }
    if (st && J && !over) {
      if (J.down) J.settle(dt, w.pos.y);
      else {
        w.pos.y = J.hop(dt, w.pos.y);
        if (J.down) st.alight(J.air.side);
      }
    }
    if (J?.done) this.leap = null;
    // 높이 뛰었다 땅에 내려선 뒤: 평소 걷기로 넘어가도 팔·무릎이 걸음 자세로 다 풀릴 때까지 이어 셈 (안 하면 팔을 벌린 채 굳음)
    if (H && !high && !H.on && H.easing && dt > 0) H.pose(dt, w.pos);
    w.moving += (moving - w.moving) * Math.min(1, dt * 8);
    this.edge(8);
    if (this.street) {
      // 벽에 막혀 제자리면 속도도 줄임 (걸음은 실제로 간 만큼만)
      const sp = dt > 0 ? Math.min(ml, Math.hypot(w.pos.x - x0, w.pos.z - z0) / dt) : 0;
      if (ml > 0.5 && sp < ml * 0.5) {
        const k = Math.max(0.3, sp / ml);
        w.vx *= 1 - (1 - k) * Math.min(1, dt * 12);
        w.vz *= 1 - (1 - k) * Math.min(1, dt * 12);
      }
      this.street.update(t, dt, { x: w.pos.x, y: w.pos.y, z: w.pos.z, face: w.face, speed: sp, camYaw: w.camYaw, hide: this.camD < 0.95, foot: high ? H!.under : J && !J.down ? J.ground : w.pos.y, air: J?.air ?? (H?.on || H?.easing ? H.air : null), rise: high ? H!.vy : J?.rise }, this.persp);
      return;
    }
  }

  /** 지도 끝에 닿았나 (끝에서 m 안) → 끝에서 40m 바깥 점을 알려 이웃 지역으로 이어 걷기·날기 */
  private edge(m: number) {
    const w = this.walk!, { hw, hd } = this.extent, x = w.pos.x, z = w.pos.z;
    const ex = x > hw - m ? 1 : x < -hw + m ? -1 : 0, ez = z > hd - m ? 1 : z < -hd + m ? -1 : 0, on = !!(ex || ez);
    // 날 때는 지도 끝을 따라 멀리 갈 수 있어, 120m마다 이웃 지역을 다시 찾음
    if ((on === this.walkEdge && !(on && this.flight && Math.hypot(x - this.edgeAt.x, z - this.edgeAt.z) > 120)) || !this.meta) return;
    this.walkEdge = on;
    this.edgeAt = { x, z };
    if (!on) return this.onWalkEdge?.(null, this.meta.id);
    const [lat, lon] = fromLocal(ex ? ex * (hw + 40) : x, ez ? ez * (hd + 40) : z, areaOrigin(this.meta));
    this.onWalkEdge?.({ lat, lon, face: w.face, fly: this.flight ? Math.max(8, this.flight.agl) : undefined }, this.meta.id);
  }
  /** 얼굴을 want 쪽으로 돌리고, 뒤로 가는 게 아니면 카메라도 캐릭터 등 뒤로 천천히 */
  private turn(want: number | null, ix: number, iy: number, dt: number) {
    const w = this.walk!;
    if (want !== null) {
      const d = want - w.face;
      w.face += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * (this.street ? 7.5 : 10));
    }
    if (iy <= -0.3 || this.pointers.size) return;
    const c = w.face - w.camYaw;
    w.camYaw += Math.atan2(Math.sin(c), Math.cos(c)) * Math.min(1, dt * 1.6 * Math.abs(ix) + dt * 0.4);
  }
  private walkFloor = (x: number, z: number, y: number) => this.floorAt(x, z, y);
  /** 마지막으로 멀쩡하던 자리·보는 쪽 */
  private sound = new THREE.Vector3();
  private soundYaw = 0;
  /** 갇힌 자리에서 옮겨 가는 곳 */
  private freed: { x0: number; z0: number; x: number; z: number; t: number } | null = null;
  /** 걸림 풀기: (dx, dz)로 미는데 맴돌면 거리 장면이 물건을 비집게 하거나(loosen), 가까운 트인 자리로 미끄러지듯 옮김 */
  private unjam(st: StreetWorld, dx: number, dz: number, auto: boolean, dt: number) {
    const w = this.walk!, f = this.freed;
    if (f) {
      f.t = Math.min(1, f.t + dt / 0.35);
      const k = f.t * f.t * (3 - 2 * f.t);
      w.pos.x = f.x0 + (f.x - f.x0) * k;
      w.pos.z = f.z0 + (f.z - f.z0) * k;
      w.pos.y += (this.floorAt(f.x, f.z, w.pos.y) - w.pos.y) * k;
      if (f.t >= 1) this.freed = null;
      return true;
    }
    const q = st.loosen(w.pos, dx, dz, dt, auto, st.firm ? undefined : this.walkFloor);
    if (!q) return false;
    this.freed = { x0: w.pos.x, z0: w.pos.z, x: q[0], z: q[1], t: 0 };
    w.vx = w.vz = 0;
    return true;
  }

  private walkRay = new THREE.Raycaster();
  /** 발밑 높이: 디오라마 모형 안이면 모형 바닥(계단·마당·다리)을 위에서 쏘아 찾음, 밖이면 지도 땅 */
  private floorAt(x: number, z: number, from: number) {
    const st = this.walk && this.street;
    if (st && st.firm) return st.foot(x, z, from);
    const cg = st ? null : this.stream?.floorY(x, z); // 청계천 다리·보도·광장 (거리 장면은 제 바닥 셈에 들어 있음)
    if (cg !== undefined && cg !== null) return cg;
    const g = st ? st.floor(x, z, from) : this.heightAt(x, z) + 0.62 + (this.dem ? 0.9 : 0); // 길 띠 높이 (addRoads)
    if (!this.onDioFoot(x, z)) return g;
    this.walkRay.set(tmpA.set(x, from + 1.3, z), tmpB.set(0, -1, 0));
    this.walkRay.far = from + 1.3 - g + 30;
    const hit = this.walkRay.intersectObjects(this.landmarksGroup.children, true).find((h) => (h.object as THREE.Mesh).isMesh && !(h.object as THREE.InstancedMesh).isInstancedMesh);
    return hit ? Math.max(g, hit.point.y) : g;
  }

  /** 걷기 카메라: 캐릭터 어깨 뒤 (건물에 막히면 당겨 옴) */
  private walkCamera() {
    const w = this.walk!;
    const fx = Math.sin(w.camYaw), fz = Math.cos(w.camYaw);
    if (this.street) {
      const F = this.flight, on = F?.up ? 1 : 0, now = performance.now(), dt = Math.min(0.1, (now - this.flyCam.at) / 1000);
      this.flyCam.at = now;
      this.camFly += Math.sign(on - this.camFly) * Math.min(Math.abs(on - this.camFly), dt / (on ? 0.7 : 0.6));
      if (this.camFly < 1) this.streetCamera(fx, fz);
      if (this.camFly > 0) this.flightCamera(fx, fz, dt);
      return;
    }
    let d = w.dist;
    for (; d > 1.6; d -= 0.4) if (!this.blocked(w.pos.x - fx * d * Math.cos(w.pitch), w.pos.z - fz * d * Math.cos(w.pitch))) break;
    const eye = new THREE.Vector3(w.pos.x - fx * d * Math.cos(w.pitch), w.pos.y + 1.7 + d * Math.sin(w.pitch), w.pos.z - fz * d * Math.cos(w.pitch));
    this.persp.fov = 60;
    this.persp.aspect = this.w / this.h;
    this.persp.near = 0.2;
    this.persp.far = 3000;
    this.persp.updateProjectionMatrix();
    this.camera.position.copy(eye);
    this.camera.lookAt(w.pos.x + fx * 4, w.pos.y + 1.5, w.pos.z + fz * 4);
    this.target.set(w.pos.x, w.pos.y, w.pos.z);
    this.targetGoal.copy(this.target);
    this.viewH = this.viewHGoal = 70; // 그림자 범위·이름표 크기
    this.az = this.azGoal = w.camYaw + Math.PI;
    this.fog.near = 120;
    this.fog.far = 120 + 900 * Math.min(1.2, this.look.fogK);
  }

  private camFly = 0; // 걷는 카메라 0 ~ 나는 카메라 1
  private flyCam = { d: 0, y: 0, roll: 0, at: 0 };
  /** 나는 카메라: 등 뒤 조금 위. 빠를수록 물러나고 넓게 보며, 도는 쪽으로 살짝 기울어짐. 지붕 속으로는 안 들어감 */
  private flightCamera(fx: number, fz: number, dt: number) {
    const w = this.walk!, st = this.street!, C = this.flyCam, F = this.flight, c = this.persp, r = F?.rush ?? 0, tall = this.w / this.h < 0.8;
    const cp = Math.cos(w.pitch), sp = Math.sin(w.pitch), want = (w.dist * 1.1 + 1) * (1 + 0.5 * r);
    if (!C.d) {
      C.d = want;
      C.y = 0;
    }
    C.d += (want - C.d) * (1 - Math.exp(-dt * 3));
    const px = w.pos.x, py = w.pos.y + 1.1 + (F?.bob ?? 0) * 0.4, pz = w.pos.z;
    let d = C.d, x = 0, y = 0, z = 0, h = 0;
    for (; ; d -= 0.4) {
      x = px - fx * d * cp;
      z = pz - fz * d * cp;
      y = py + d * (sp + 0.27);
      h = st.heaven.top(x, z) + 0.45;
      if (y > h || d < 2.2) break;
    }
    // 그래도 지붕·땅에 잠기면 위로 (부드럽게)
    const lift = Math.max(0, h - y);
    C.y = lift > C.y ? lift : C.y + (lift - C.y) * (1 - Math.exp(-dt * 4));
    y += C.y;
    const k = THREE.MathUtils.smootherstep(this.camFly, 0, 1), fov = (tall ? 70 : 56) + 13 * r;
    tmpA.set(x, y, z);
    tmpB.set(x + fx * 10 * cp, y - 10 * sp - C.y * 1.6, z + fz * 10 * cp);
    C.roll += (-(F?.air.root?.roll ?? 0) * 0.13 - C.roll) * (1 - Math.exp(-dt * 4));
    c.aspect = this.w / this.h;
    if (k < 1) {
      // 걷는 카메라에서 이어지게 섞음
      const q = this.camQ.copy(c.quaternion), p = tmpA.clone().sub(c.position).multiplyScalar(k).add(c.position), f0 = c.fov;
      c.position.copy(tmpA);
      c.lookAt(tmpB);
      c.quaternion.slerpQuaternions(q, this.camQ2.copy(c.quaternion), k);
      c.position.copy(p);
      c.fov = f0 + (fov - f0) * k;
    } else {
      c.position.copy(tmpA);
      c.lookAt(tmpB);
      c.fov = fov;
    }
    c.rotateZ(C.roll * k);
    c.near = 0.12 + 0.5 * k * Math.min(1, C.d / 4);
    c.far = 14000;
    c.updateProjectionMatrix();
    this.target.set(px, w.pos.y, pz);
    this.targetGoal.copy(this.target);
    this.viewH = this.viewHGoal = 70;
    this.az = this.azGoal = w.camYaw + Math.PI;
    this.camD = 3;
  }
  private camQ = new THREE.Quaternion();
  private camQ2 = new THREE.Quaternion();
  private camD = 3;
  private camO = 0.42;
  private camY = 0;
  private camAir = 0; // 높이 뜬 정도 0~1
  private camUp = 0; // 나와 카메라 사이에 낮은 담이 있으면 담 너머로 내려다보게 올린 만큼
  /** 거리 장면 카메라: 오른쪽 어깨 뒤, 눈높이에 가깝게 (벽에 막히면 바로 당기고, 풀리면 천천히 물러남) */
  private streetCamera(fx: number, fz: number) {
    const w = this.walk!, st = this.street!, J = this.leap, H = st.high;
    // 높이 뜨면 조금 물러나 내려다봄 (내려설 곳이 보이게)
    this.camAir += (Math.min(1, H.fly ? Math.max(0, w.pos.y - H.under - 1) / 6 : 0) - this.camAir) * 0.06;
    const pitch = w.pitch + 0.34 * this.camAir, dist = w.dist * (1 + 0.55 * this.camAir);
    const cp = Math.cos(pitch), sp = Math.sin(pitch), foot = H.on || H.easing ? H.cam : J && !J.down ? J.cam : w.pos.y; // 점프하는 동안 화면은 조금만 따라 오르내림
    const reach = (o: number) => {
      let d = 0.3;
      const y = this.camY + 1.56;
      while (d < dist && !st.camBlocked(w.pos.x - fz * o - fx * (d + 0.2) * cp, w.pos.z + fx * o - fz * (d + 0.2) * cp, y + d * sp)) d += 0.15;
      // 모형 벽·기둥·난간벽: 어깨에서 카메라까지 막는 면
      const r = d + 0.25;
      const s = Math.min(1, st.sight(w.pos.x, y, w.pos.z, w.pos.x - fz * o, y, w.pos.z + fx * o));
      if (s < 1) return 0.3;
      const k = st.sight(w.pos.x - fz * o, y, w.pos.z + fx * o, w.pos.x - fz * o - fx * r * cp, y + r * sp, w.pos.z + fx * o - fz * r * cp);
      return Math.max(0.3, Math.min(d, k * r - 0.25));
    };
    // 어깨 오른쪽이 좁으면 가운데·왼쪽으로
    let off = 0.42, d = reach(off);
    for (const o of [0.1, -0.3]) {
      if (d > 1.6) break;
      const e = reach(o);
      if (e > d + 0.4) [off, d] = [o, e];
    }
    this.camO += (off - this.camO) * 0.12;
    const sx = -fz * this.camO, sz = fx * this.camO;
    this.camD = d < this.camD ? d : this.camD + (d - this.camD) * 0.08;
    const up = !H.on && st.lowBetween(w.pos.x, w.pos.z, w.pos.x + sx - fx * this.camD * cp, w.pos.z + sz - fz * this.camD * cp) ? 1.15 : 0;
    this.camUp += (up - this.camUp) * (up ? 0.09 : 0.05);
    if (Math.abs(this.camY - foot) > 3) this.camY = foot;
    this.camY += (foot - this.camY) * (H.fly || H.easing ? 1 : 0.2); // 턱을 오르내릴 때 덜컥이지 않게
    const y = this.camY + 1.56, k = Math.min(1, this.camD / 1.2);
    const ex = w.pos.x + sx * k - fx * this.camD * cp, ez = w.pos.z + sz * k - fz * this.camD * cp;
    const ey = Math.max((st.firm ? st.foot(ex, ez, y - 0.3) : st.floor(ex, ez, y)) + 0.25, y + this.camD * sp + this.camUp * k);
    const c = this.persp;
    c.aspect = this.w / this.h;
    c.fov = c.aspect < 0.8 ? 66 : 52;
    c.near = 0.12;
    c.far = 14000;
    c.updateProjectionMatrix();
    c.position.set(ex, ey, ez);
    c.lookAt(ex + fx * 10 * cp, ey - 10 * sp - 0.2 - (this.camUp * 8) / Math.max(2, this.camD), ez + fz * 10 * cp);
    this.pickCamera(ex, ey, ez);
    this.talkCamera(ey);
    this.target.set(w.pos.x, w.pos.y, w.pos.z);
    this.targetGoal.copy(this.target);
    this.viewH = this.viewHGoal = 70;
    this.az = this.azGoal = w.camYaw + Math.PI;
  }
  /** 이야기하는 동안: 내 어깨 옆으로 돌아 나와 둘을 함께 비춤. 아래쪽은 대화 창이 가리니 사람을 화면 위쪽에 */
  private camTalk = { k: 0, side: 1, a: 0, face: 0, x: 0, z: 0, y: 0, on: false, at: 0 };
  private talkCamera(ey: number) {
    const w = this.walk!, st = this.street!, C = this.camTalk, now = performance.now(), dt = Math.min(0.1, (now - C.at) / 1000);
    C.at = now;
    const q = this.talk?.who, p = q && (q.ped ?? q.folk!);
    if (!p && C.k < 0.002) {
      C.k = 0;
      C.on = false;
      return;
    }
    const tall = this.persp.aspect < 0.8, D = tall ? 2.75 : 2.5;
    if (p) {
      const dx = p.x - w.pos.x, dz = p.z - w.pos.z;
      C.face = Math.atan2(dx, dz);
      // 둘 사이 (상대 쪽으로 조금)
      C.x = w.pos.x + dx * 0.56;
      C.z = w.pos.z + dz * 0.56;
      C.y = w.pos.y + (p.y - w.pos.y) * 0.5;
      if (!C.on) {
        C.on = true;
        let best = -1e9;
        for (const [sd, a] of [[1, 2.42], [-1, 2.42], [1, 1.9], [-1, 1.9], [1, 2.8], [-1, 2.8]]) {
          const u = C.face + sd * a, X = C.x + Math.sin(u) * D, Z = C.z + Math.cos(u) * D;
          let ok = -Math.abs(a - 2.42);
          for (const r of [0.6, 1.2, 1.8, D + 0.2]) if (st.camBlocked(C.x + Math.sin(u) * r, C.z + Math.cos(u) * r)) ok -= 5;
          if (st.sight(C.x, C.y + 1.5, C.z, X, C.y + 1.6, Z) < 1) ok -= 5;
          if (ok > best) [best, C.side, C.a] = [ok, sd, a];
        }
        if (best < -9) C.a = 0; // 막힌 골목: 카메라는 그대로
      }
    }
    C.k += ((p && C.a && !this.pointers.size ? 1 : 0) - C.k) * (1 - Math.exp(-dt * (p ? 3.2 : 3)));
    if (C.k < 0.002) return;
    const c = this.persp, k = C.k, u = C.face + C.side * C.a;
    const gx = C.x + Math.sin(u) * D - w.pos.x, gz = C.z + Math.cos(u) * D - w.pos.z;
    // 나를 가운데 둔 둥근 길로 (몸을 뚫고 지나가지 않게)
    const bx = c.position.x - w.pos.x, bz = c.position.z - w.pos.z, a0 = Math.atan2(bx, bz);
    let da = Math.atan2(gx, gz) - a0;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    const a = a0 + da * k, r = Math.hypot(bx, bz) + (Math.hypot(gx, gz) - Math.hypot(bx, bz)) * k;
    const x = w.pos.x + Math.sin(a) * r, z = w.pos.z + Math.cos(a) * r;
    const y = ey + (Math.max(C.y + 1.62, st.floor(x, z, C.y + 1) + 0.4) - ey) * k;
    tmpA.set(0, 0, -1).applyQuaternion(c.quaternion).multiplyScalar(4).add(c.position);
    tmpB.set(C.x, C.y + (tall ? 0.72 : 1), C.z);
    c.position.set(x, y, z);
    c.lookAt(tmpA.lerp(tmpB, THREE.MathUtils.smoothstep(k, 0, 0.6)));
    c.fov += ((tall ? 56 : 42) - c.fov) * k;
    c.updateProjectionMatrix();
  }
  /** 쿠폰을 줍는 동안: 등 뒤에서 앞 비스듬한 쪽으로 돌아가 손과 얼굴이 보이게, 끝나면 되돌아옴 */
  private camAct = { k: 0, side: 1, yaw: 0, on: false };
  private pickCamera(ex: number, ey: number, ez: number) {
    const w = this.walk!, st = this.street!, A = this.camAct, now = performance.now(), dt = Math.min(0.1, (now - this.camActAt) / 1000);
    this.camActAt = now;
    const t = this.pick?.act && !this.pick.gift ? st.picking : -1;
    const up = this.pointers.size ? false : t >= 0 && t < 3.55;
    const D = 2.55, H = 1.32;
    if (up && !A.on) {
      // 막히지 않은 쪽 고르기: 오른쪽 앞, 왼쪽 앞, 더 옆
      A.on = true;
      A.yaw = 99;
      let best = 0;
      for (const [sg, a] of [[1, 0.8], [-1, 0.8], [1, 1.25], [-1, 1.25]]) {
        let ok = 0;
        for (let q = a; q < 2.8; q += 0.4)
          for (const r of [1, 1.8, D + 0.2]) {
            const u = w.face + sg * q, x = w.pos.x + Math.sin(u) * r, z = w.pos.z + Math.cos(u) * r;
            if (st.camBlocked(x, z)) ok -= q === a ? 9 : 1;
          }
        if (st.sight(w.pos.x, w.pos.y + 1.1, w.pos.z, w.pos.x + Math.sin(w.face + sg * a) * D, w.pos.y + H, w.pos.z + Math.cos(w.face + sg * a) * D) < 1) ok -= 9;
        if (A.yaw === 99 || ok > best) [best, A.yaw, A.side] = [ok, a, sg];
      }
      if (best < -8) A.yaw = 98; // 막힌 골목: 카메라는 그대로
    }
    if (!up && A.k < 0.002) {
      A.k = 0;
      A.on = false;
      return;
    }
    A.k += ((up && A.yaw < 98 ? 1 : 0) - A.k) * (1 - Math.exp(-dt * (up ? 3.4 : 3)));
    if (A.k < 0.002 || A.yaw >= 98) return;
    const c = this.persp, k = A.k, bx = ex - w.pos.x, bz = ez - w.pos.z;
    const y0 = this.camY, face = w.face;
    // 아바타를 가운데 둔 둥근 길로
    let a0 = Math.atan2(bx, bz) - face;
    a0 = Math.atan2(Math.sin(a0), Math.cos(a0));
    if (Math.sign(a0) !== A.side && Math.abs(a0) > 1.6) a0 += A.side * Math.PI * 2;
    const a = face + a0 + (A.side * A.yaw - a0) * k, r = Math.hypot(bx, bz) + (D - Math.hypot(bx, bz)) * k;
    const x = w.pos.x + Math.sin(a) * r, z = w.pos.z + Math.cos(a) * r, low = t >= 0 ? THREE.MathUtils.smoothstep(t, 0.2, 0.8) * (1 - THREE.MathUtils.smoothstep(t, 1.1, 1.8)) : 0;
    this.lowK += (low - this.lowK) * (1 - Math.exp(-dt * 4));
    const y = ey + (Math.max(y0 + H - 0.25 * this.lowK, st.floor(x, z, y0 + 1) + 0.3) - ey) * k;
    tmpA.set(0, 0, -1).applyQuaternion(c.quaternion).multiplyScalar(4).add(c.position);
    tmpB.set(w.pos.x + Math.sin(face) * 0.26, y0 + 1.16 - 0.42 * this.lowK, w.pos.z + Math.cos(face) * 0.26);
    c.position.set(x, y, z);
    c.lookAt(tmpA.lerp(tmpB, THREE.MathUtils.smoothstep(k, 0, 0.5)));
    const fov = c.aspect < 0.8 ? 58 : 40;
    c.fov += (fov - c.fov) * k;
    c.updateProjectionMatrix();
  }
  private camActAt = 0;
  private lowK = 0;

  private onDioFoot(x: number, z: number, but?: Set<string>) {
    return this.dioFeet.some((f) => {
      if (f.id && but?.has(f.id)) return false;
      const dx = x - f.x, dz = z - f.z;
      const u = dx * f.c - dz * f.s, v = dx * f.s + dz * f.c;
      return Math.abs(u) < f.hx && Math.abs(v) < f.hz;
    });
  }

  private get toon() {
    return this.env.style === "toon" || this.env.style === "anime";
  }
  private get anime() {
    return this.env.style === "anime";
  }

  // ───────────────────────── 도시 축제 연출 (등불·미디어 쇼 빛·스케이트장·트리)
  private festSpec: { lanterns?: { from: [number, number]; to: [number, number] }; lights: { lat: number; lon: number; kind: FestFxSpec["lights"][number]["kind"] }[] } | null = null;
  setFestival(spec: SceneController["festSpec"]) {
    this.festSpec = spec;
    if (this.meta) this.buildLandmarks();
  }
  private addFestival(o: [number, number], night: boolean) {
    const sp = this.festSpec;
    if (!sp) return;
    const { hw, hd } = this.extent;
    const L = (p: [number, number]) => toLocal(p[0], p[1], o);
    const fx = buildFestivalFx(
      {
        lanterns: sp.lanterns ? { from: L(sp.lanterns.from), to: L(sp.lanterns.to) } : undefined,
        lights: sp.lights
          .map((x) => {
            const [lx, lz] = L([x.lat, x.lon]);
            return { x: lx, z: lz, kind: x.kind };
          })
          // 외벽 화면까지 지은 디오라마 모형(신세계 본점 등) 자리에는 빛기둥을 세우지 않음
          .filter((q) => q.kind !== "media" || !this.dioFeet.some((f) => f.screen && Math.hypot(f.x - q.x, f.z - q.z) < Math.max(f.hx, f.hz) + 20)),
      },
      { heightAt: (x, z) => this.stream?.waterY(x, z) ?? this.heightAt(x, z), water: this.data?.w, night, inArea: (x, z) => Math.abs(x) < hw - 10 && Math.abs(z) < hd - 10 && !this.stream?.under(x, z), lanternK: this.stream ? 0.36 : 1 },
    );
    if (!fx) return;
    dimNightGlow(fx.group, night);
    this.landmarksGroup.add(fx.group);
    this.festGroup = fx.group;
    this.animators.push((t) => fx.update(t));
  }

  private festGroup: THREE.Object3D | null = null;
  /** 랜드마크 (밤에는 조명이 켜진 모델로 교체) */
  private landmarkClears: { x: number; z: number; r: number; homes?: boolean }[] = [];
  /** 실제 집 자리에 지은 동네 (걸어보기에서는 숨기고 거리 장면의 집을 씀) */
  private dioHomes: THREE.Object3D[] = [];
  private buildLandmarks() {
    if (!this.meta) return;
    disposeTree(this.landmarksGroup);
    this.landmarksGroup.clear();
    this.animators = [];
    this.fireworks = undefined;
    const o = areaOrigin(this.meta);
    const night = this.look.dayF < 0.4;
    this.litLandmarks = night;
    this.landmarkClears = [...this.sightClears, ...(this.gwangan?.clears ?? []), ...(this.stream?.clears ?? [])];
    this.stream?.setNight(night);
    this.dioFeet = [];
    this.dioHomes = [];
    const at = new Map<string, THREE.Vector3>();
    for (const p of this.places) {
      const [x, z] = toLocal(p.lat, p.lon, o);
      const base = this.heightAt(x, z);
      at.set(p.id, new THREE.Vector3(x, base, z));
      if (GB_PINS.has(p.id)) continue; // 경회루·향원정: 아래에서 연못째 실물 크기 모형으로
      if (p.shop) {
        // 가맹점이 꾸민 가게 모형 (조금 크게)
        const sm = buildShop(p.shop);
        const k = 2.8;
        sm.group.scale.setScalar(k);
        sm.group.position.set(x, base, z);
        this.landmarksGroup.add(sm.group);
        this.landmarkClears.push({ x, z, r: 11 * k });
        this.anchors.set(p.id, new THREE.Vector3(x, base + sm.height * k + 2, z));
        this.animators.push((t) => sm.update(t, this.look.dayF < 0.45));
        continue;
      }
      if (p.id === "rainbow-fountain" && this.banpo) {
        // 실물 크기 반포대교 위 분수를 따로 지음 (아래) — 줄인 디오라마 모형·작은 랜드마크는 엉뚱한 자리에 떠 보여서 안 씀
        this.anchors.set(p.id, this.banpo.anchorNear(x, z));
        continue;
      }
      if (this.placeDio(p, x, base, z, night)) continue;
      if (p.landmark) {
        const lm = buildLandmark(p.landmark, night);
        dimNightGlow(lm.group, night);
        const k = LANDMARK_SCALE[p.landmark] * (this.toon ? 1.3 : 1); // 만화풍은 명소를 더 크게
        lm.group.scale.setScalar(k);
        lm.group.position.set(x, base, z);
        if (p.heading) lm.group.rotation.y = (-p.heading * Math.PI) / 180;
        this.landmarksGroup.add(lm.group);
        this.landmarkClears.push({ x, z, r: lm.clear * k });
        const ry = lm.group.rotation.y;
        for (const [cx, cz, r] of lm.clears ?? []) this.landmarkClears.push({ x: x + (cx * Math.cos(ry) + cz * Math.sin(ry)) * k, z: z + (-cx * Math.sin(ry) + cz * Math.cos(ry)) * k, r: r * k });
        this.anchors.set(p.id, new THREE.Vector3(x, base + lm.height * k, z));
        if (lm.update) this.animators.push((t) => lm.update!(t));
        // glb 모형(롯데월드타워): 받은 뒤 채워지니 그때 밤빛을 맞추고 다시 그림
        lm.ready?.then(() => {
          dimNightGlow(lm.group, night);
          this.wake();
        });
        this.addHalo(x, base, z, Math.max(30, lm.clear * k * 0.9));
      } else {
        const top = this.sightTops.get(p.id);
        this.anchors.set(p.id, top && Math.hypot(top.x - x, top.z - z) < 60 ? top.clone() : new THREE.Vector3(x, base + 6, z));
      }
    }
    // 경복궁 경회루·향원정·주변 전각 (블렌더 glb, 실물 크기 제자리) — 근정전 일대 궁궐 모형이 지운 자리의 전각은 뺌
    {
      const { hw, hd } = this.extent;
      const clears = this.landmarkClears.slice();
      const halls = buildGyeongbokHallsMap({
        night,
        toXZ: (lat, lon) => toLocal(lat, lon, o),
        heightAt: (x, z) => this.heightAt(x, z),
        inArea: (x, z) => Math.abs(x) < hw - 10 && Math.abs(z) < hd - 10,
        skip: (x, z) => clears.some((c) => Math.hypot(c.x - x, c.z - z) < c.r),
      });
      if (halls) {
        dimNightGlow(halls.group, night);
        this.landmarksGroup.add(halls.group);
        this.landmarkClears.push(...halls.clears);
        for (const f of halls.feet) this.dioFeet.push({ x: f.x, z: f.z, c: Math.cos(f.ry), s: Math.sin(f.ry), hx: f.hx + 3, hz: f.hz + 3 });
        for (const [id, top] of halls.tops) if (at.has(id)) this.anchors.set(id, top);
        halls.ready?.then(() => {
          dimNightGlow(halls.group, night);
          this.wake();
        });
      }
      // 모형이 지역 밖이라 못 놓은 핀은 땅 위에
      for (const id of GB_PINS) {
        const p = at.get(id);
        if (p && !halls?.tops.has(id)) this.anchors.set(id, new THREE.Vector3(p.x, p.y + 6, p.z));
      }
    }
    // 광안대교 (실물 크기: 주탑·앵커리지·복층 트러스·접속 고가·달리는 차), 핀은 위층 도로 위
    if (this.gwangan) {
      const br = buildGwanganMap(this.gwangan, night, (x, z) => this.heightAt(x, z));
      dimNightGlow(br.group, night);
      this.landmarksGroup.add(br.group);
      if (br.update) this.animators.push(br.update);
      br.ready?.then(() => {
        dimNightGlow(br.group, night);
        this.wake();
      });
      const pin = at.get("gwangan-bridge");
      if (pin) this.anchors.set("gwangan-bridge", this.gwangan.anchorNear(pin.x, pin.z));
    }
    // 반포대교·잠수교·달빛무지개분수 (한강 위 다리 전체에서 쏘는 분수 쇼)
    if (this.banpo) {
      const br = buildBanpoMap(this.banpo, night);
      dimNightGlow(br.group, night);
      this.landmarksGroup.add(br.group);
      this.animators.push(br.update);
    }
    // 남산 케이블카: 명동 쪽 탑승장 ↔ 남산 정상(타워 옆)
    const cable = at.get("namsan-cable");
    const tower = at.get("nseoultower");
    if (cable && tower) this.addCableCar(cable, tower);
    // 여의도 한강 불꽃놀이
    const park = at.get("hangang-park");
    // 인왕산: 산등성이를 따라 한양도성 성곽
    const peak = at.get("inwangsan");
    if (peak) this.addCityWall(peak);
    if (park) {
      this.fireworks = new Fireworks(new THREE.Vector3(park.x + 60, 0, park.z - 220));
      this.landmarksGroup.add(this.fireworks.points);
    }
    this.addFestival(o, night);
    this.toonPairs = this.toonPairs.filter((p) => p.tag !== "lm");
    if (this.anime) pastelize(this.landmarksGroup);
    if (this.toon) toonify(this.landmarksGroup, this.toonPairs, "lm");
  }

  /** 산등성이를 따라 남북으로 이어지는 성곽 (여장 포함) */
  private addCityWall(peak: THREE.Vector3) {
    const stone = new THREE.MeshStandardMaterial({ color: "#cfc8b8", flatShading: true, roughness: 0.95 });
    const geos: THREE.BufferGeometry[] = [];
    const pts: THREE.Vector3[] = [];
    for (let i = -20; i <= 20; i++) {
      const z = peak.z + i * 30;
      const x = peak.x + Math.sin(i * 0.35) * 40 + i * 6;
      pts.push(new THREE.Vector3(x, this.heightAt(x, z), z));
    }
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const seg = new THREE.BoxGeometry(5, 8, len + 1);
      const m = new THREE.Matrix4().lookAt(new THREE.Vector3(a.x, 0, a.z), new THREE.Vector3(b.x, 0, b.z), new THREE.Vector3(0, 1, 0));
      seg.applyMatrix4(m);
      seg.translate((a.x + b.x) / 2, (a.y + b.y) / 2 + 3, (a.z + b.z) / 2);
      geos.push(clean(seg));
      for (let k = 0; k < len; k += 6) {
        const t = k / len;
        const c = new THREE.BoxGeometry(5.4, 2.2, 3);
        c.applyMatrix4(m);
        c.translate(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + 8, a.z + (b.z - a.z) * t);
        geos.push(clean(c));
      }
    }
    const merged = mergeGeometries(geos);
    geos.forEach((g) => g.dispose());
    if (!merged) return;
    const wall = new THREE.Mesh(merged, stone);
    wall.castShadow = true;
    wall.receiveShadow = true;
    this.landmarksGroup.add(wall);
  }

  /** 자전거 도로·등산로를 색 띠로 (밤엔 은은하게 빛남) */
  private addRibbons(lines: number[][], color: string, w: number, lift: number, glow: string): THREE.Mesh | undefined {
    const pos: number[] = [];
    const up = this.dem ? 0.9 : 0;
    for (const l0 of lines) {
      const l = this.dem || this.hills.length ? densify([0, ...l0], 10).slice(1) : l0; // 실제 지형·언덕에선 땅을 따라가게 잘게
      for (let i = 0; i + 3 < l.length; i += 2) {
        let x1 = l[i], z1 = l[i + 1], x2 = l[i + 2], z2 = l[i + 3];
        const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
        if (len < 0.01) continue;
        const ux = dx / len, uz = dz / len;
        x1 -= ux * w * 0.5; z1 -= uz * w * 0.5; x2 += ux * w * 0.5; z2 += uz * w * 0.5;
        const nx = -uz * w * 0.5, nz = ux * w * 0.5;
        for (const [qx, qz] of [[x1 + nx, z1 + nz], [x2 + nx, z2 + nz], [x2 - nx, z2 - nz], [x1 + nx, z1 + nz], [x2 - nx, z2 - nz], [x1 - nx, z1 - nz]]) {
          pos.push(qx, lift + up + this.heightAt(qx, qz) + 0.2, qz);
        }
      }
    }
    if (!pos.length) return undefined;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, emissive: glow, emissiveIntensity: 0.05, roughness: 0.8, side: THREE.DoubleSide }));
    m.receiveShadow = true;
    this.world.add(m);
    const mat = m.material as THREE.MeshStandardMaterial;
    this.worldAnimators.push(() => (mat.emissiveIntensity = 0.05 + 0.4 * (1 - this.look.dayF))); // 밤에도 길 색이 보일 만큼만
    return m;
  }

  /** 명소 발밑의 반짝이는 링 */
  private addHalo(x: number, y: number, z: number, r: number) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.88, r, 48),
      new THREE.MeshBasicMaterial({ color: "#ffd166", transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 1.2, z);
    this.landmarksGroup.add(ring);
    const mat = ring.material as THREE.MeshBasicMaterial;
    const phase = Math.random() * 6;
    this.animators.push((t) => {
      const p = (Math.sin(t * 2 + phase) + 1) / 2;
      ring.scale.setScalar(1 + p * 0.12);
      mat.opacity = (0.25 + p * 0.45) * (this.look.dayF < 0.4 ? 0.45 : 1);
    });
  }

  /** 케이블과 곤돌라 두 대 (서로 엇갈리며 오르내림, 크기는 과장) */
  private addCableCar(base: THREE.Vector3, tower: THREE.Vector3) {
    const top = base.clone().lerp(tower, 0.72);
    top.y = this.heightAt(top.x, top.z);
    const A = base.clone().setY(base.y + 34);
    const B = top.clone().setY(top.y + 34);
    const g = new THREE.Group();
    const stationMat = new THREE.MeshStandardMaterial({ color: "#d9d4cc", flatShading: true });
    for (const p of [base, top]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(44, 34, 30), stationMat);
      st.position.set(p.x, p.y + 17, p.z);
      st.castShadow = true;
      g.add(st);
    }
    const dir = B.clone().sub(A);
    const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize().multiplyScalar(12);
    const sag = (u: number) => -dir.length() * 0.06 * 4 * u * (1 - u);
    const pt = (u: number, off: number) => A.clone().lerp(B, u).addScaledVector(side, off).setY(A.y + (B.y - A.y) * u + sag(u));
    // 케이블: 화면에서 보이도록 굵은 관으로
    const wire = new THREE.MeshStandardMaterial({ color: "#2b2b2b", roughness: 0.6 });
    for (const off of [-1, 1]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 24; i++) pts.push(pt(i / 24, off));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 1.6, 5), wire));
    }
    const cabins = ["#e03131", "#ffd43b"].map((c, i) => {
      const cab = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(22, 17, 22), new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.5, emissive: c, emissiveIntensity: 0.15 }));
      body.position.y = -20;
      const win = new THREE.Mesh(new THREE.BoxGeometry(22.6, 5.5, 22.6), new THREE.MeshStandardMaterial({ color: "#cfe3f2", emissive: "#ffd98a", emissiveIntensity: 0 }));
      win.position.y = -17;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 12, 1.4), new THREE.MeshBasicMaterial({ color: "#3a3a3a" }));
      arm.position.y = -6;
      cab.add(body, win, arm);
      body.castShadow = true;
      cab.userData.win = win.material;
      cab.userData.off = i === 0 ? -1 : 1;
      g.add(cab);
      return cab;
    });
    this.landmarksGroup.add(g);
    this.animators.push((t) => {
      const u = (Math.sin(t * 0.22) + 1) / 2; // 왕복
      cabins.forEach((cab, i) => {
        const uu = i === 0 ? u : 1 - u;
        cab.position.copy(pt(uu, cab.userData.off));
        (cab.userData.win as THREE.MeshStandardMaterial).emissiveIntensity = this.look.dayF < 0.4 ? 0.45 : 0;
      });
    });
  }

  /** 건물 없는 빈터 채우기: 토지 용도 물빛 → 지상 주차장 칸 → 광장 포장 무늬 */
  private addGroundZones(data: AreaData, P: ReturnType<typeof palette>) {
    this.groundTints = [];
    const C = (h: string) => new THREE.Color(h);
    const real = this.env.style === "real";
    const mat = (c: THREE.Color, map?: THREE.Texture) => {
      const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, map: map ?? null });
      this.groundTints.push({ m, c: c.clone() });
      return m;
    };
    const byType = new Map<number, number[][]>();
    for (const z of data.u ?? []) {
      const t = z[0];
      if (!ZONE_TINT[t]) continue;
      if (!byType.has(t)) byType.set(t, []);
      byType.get(t)!.push(z.slice(1));
    }
    // 넓은 주거·상업을 아래, 학교·공사장을 위에
    for (const t of [1, 2, 3, 5, 4]) {
      const polys = byType.get(t);
      if (polys) this.addFlat(polys, mat(C(P.ground).lerp(C(ZONE_TINT[t]), real ? 0.22 : 0.42)), 0.06 + t * 0.02);
    }
    // 모래사장 (해운대·광안리 등): 녹지보다 위, 바다보다 아래
    const beach = byType.get(6);
    if (beach) this.addFlat(beach, mat(C(ZONE_TINT[6]).lerp(C(P.ground), real ? 0.25 : 0.12)), 0.34);
    if (this.site) {
      // 단면도대로 깎은 집터: 둘레 주거지 땅색으로, 가장자리는 스미듯
      const m = mat(C(P.ground).lerp(C(ZONE_TINT[1]), real ? 0.22 : 0.42));
      m.vertexColors = m.transparent = true;
      const skin = new THREE.Mesh(this.site.skin(), m);
      skin.receiveShadow = true;
      this.world.add(skin);
    }
    if (data.p?.length) {
      const c = real ? C(P.ground).lerp(C("#d4d6d8"), 0.5) : C(P.road).lerp(C("#b4b9bf"), 0.3);
      this.addFlat(data.p, mat(c, groundTexture("p")), 0.2, [10, 20]);
    }
    if (data.q?.length) {
      const c = real ? C("#c9c2b4") : C(P.ground).lerp(C("#fffaf0"), 0.55);
      this.addFlat(data.q, mat(c, groundTexture("q")), 0.24, [8, 8]);
    }
  }

  private addFlat(polys: number[][], mat: THREE.Material, y: number, uvTile?: [number, number]): THREE.Mesh | undefined {
    const geos: THREE.BufferGeometry[] = [];
    for (const p of polys) {
      const s = shapeFrom(p, 0);
      if (!s) continue;
      const g = new THREE.ShapeGeometry(s);
      g.rotateX(-Math.PI / 2);
      g.translate(0, y, 0);
      const ng = clean(g);
      if (uvTile) {
        // 무늬를 땅에 고정: 위치(미터)로 UV를 다시 매김
        const pos = ng.getAttribute("position");
        const uv = new Float32Array(pos.count * 2);
        for (let i = 0; i < pos.count; i++) {
          uv[i * 2] = pos.getX(i) / uvTile[0];
          uv[i * 2 + 1] = pos.getZ(i) / uvTile[1];
        }
        ng.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      }
      geos.push(ng);
    }
    if (!geos.length) return;
    const merged = mergeGeometries(geos);
    geos.forEach((g) => g.dispose());
    if (!merged) return;
    const m = new THREE.Mesh(merged, mat);
    m.receiveShadow = true;
    this.world.add(m);
    return m;
  }

  private addRoads(lines: number[][], P: ReturnType<typeof palette>) {
    const pos: number[] = [];
    const col: number[] = [];
    const cMin = new THREE.Color(P.road);
    const cMaj = new THREE.Color(P.roadMajor);
    const cWalk = this.env.style === "real" ? cMin.clone().lerp(new THREE.Color("#c9c3b6"), 0.78) : cMin; // 사람만 다니는 길은 보도 색 (찻길과 헷갈리지 않게)
    const { hw, hd } = this.extent;
    for (const l0 of lines) {
      // 실제 지형에선 길을 10m 마디로 잘게 나눠 땅을 따라 오르내리게
      const l = this.dem || this.hills.length ? densify(l0, 10) : l0; // 실제 지형·언덕에선 땅을 따라가게 잘게
      const w = l[0];
      const major = w >= 12;
      const c = major ? cMaj : w < 5 ? cWalk : cMin;
      const y = (major ? 0.62 : w < 5 ? 0.53 : 0.55) + (this.dem ? 0.9 : 0);
      for (let i = 1; i + 3 < l.length; i += 2) {
        let x1 = l[i], z1 = l[i + 1], x2 = l[i + 2], z2 = l[i + 3];
        const dx = x2 - x1, dz = z2 - z1;
        const len = Math.hypot(dx, dz);
        if (len < 0.01) continue;
        const ux = dx / len, uz = dz / len;
        x1 -= ux * w * 0.5; z1 -= uz * w * 0.5;
        x2 += ux * w * 0.5; z2 += uz * w * 0.5;
        const nx = -uz * w * 0.5, nz = ux * w * 0.5;
        const q = [
          [x1 + nx, z1 + nz], [x2 + nx, z2 + nz], [x2 - nx, z2 - nz],
          [x1 + nx, z1 + nz], [x2 - nx, z2 - nz], [x1 - nx, z1 - nz],
        ];
        for (const [qx, qz] of q) {
          pos.push(Math.max(-hw, Math.min(hw, qx)), y + this.heightAt(qx, qz), Math.max(-hd, Math.min(hd, qz)));
          col.push(c.r, c.g, c.b);
        }
      }
    }
    if (!pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    this.mats.roads = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide, emissive: "#ff9a4a", emissiveIntensity: 0 });
    const m = new THREE.Mesh(g, this.mats.roads);
    m.receiveShadow = true;
    this.world.add(m);
  }

  /**
   * 애니풍 동네: 실제 모양 대신 둥글린 상자 집 + 알록달록 세모 지붕.
   * 건물 윤곽을 주축 방향 사각형으로 줄이고(살짝 작게 → 집 사이 틈), 높이도 낮춰 올망졸망하게.
   * 인스턴싱이라 수만 채도 가볍다.
   */
  private addBuildingsAnime(list: number[][], P: ReturnType<typeof palette>, tale = false) {
    const clears = this.landmarkClears;
    type B = { x: number; z: number; w: number; d: number; a: number; h: number; base: number; trad: boolean; i: number };
    const items: B[] = [];
    const big: { b: number[]; i: number; cx: number; cz: number }[] = [];
    list.forEach((b, i) => {
      if (b[1] === 2) return; // 지붕만 있는 차양은 애니풍에선 그리지 않음
      const n = (b.length - 2) >> 1;
      if (n < 3) return;
      let cx = 0, cz = 0;
      for (let k = 2; k + 1 < b.length; k += 2) {
        cx += b[k];
        cz += b[k + 1];
      }
      cx /= n;
      cz /= n;
      if (clears.some((c) => Math.hypot(c.x - cx, c.z - cz) < c.r)) return;
      // 주축(가장 긴 방향) — 공분산
      let sxx = 0, szz = 0, sxz = 0;
      for (let k = 2; k + 1 < b.length; k += 2) {
        const dx = b[k] - cx, dz = b[k + 1] - cz;
        sxx += dx * dx;
        szz += dz * dz;
        sxz += dx * dz;
      }
      const a = 0.5 * Math.atan2(2 * sxz, sxx - szz);
      const ca = Math.cos(a), sa = Math.sin(a);
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (let k = 2; k + 1 < b.length; k += 2) {
        const dx = b[k] - cx, dz = b[k + 1] - cz;
        const u = dx * ca + dz * sa, v = -dx * sa + dz * ca;
        u0 = Math.min(u0, u);
        u1 = Math.max(u1, u);
        v0 = Math.min(v0, v);
        v1 = Math.max(v1, v);
      }
      let w = u1 - u0, d = v1 - v0;
      if (w * d < 14) return; // 아주 작은 창고·담 같은 건 빼서 깔끔하게
      // ㄱ·ㄷ자처럼 꺾인 큰 건물(궁궐·학교 등)은 상자로 바꾸면 엉뚱해져서 실제 윤곽을 살림
      let area = 0;
      for (let k = 2, j = b.length - 2; k + 1 < b.length; j = k, k += 2) area += (b[j] - b[k]) * (b[j + 1] + b[k + 1]);
      area = Math.abs(area / 2);
      if (area / (w * d) < 0.62 || Math.max(w, d) > 60) {
        big.push({ b, i, cx, cz });
        return;
      }
      const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2;
      const x = cx + uc * ca - vc * sa, z = cz + uc * sa + vc * ca;
      // 집 사이에 틈 (작은 집일수록 동글동글 떨어져 보이게)
      w = Math.max(3, w * 0.86 - 0.6);
      d = Math.max(3, d * 0.86 - 0.6);
      const raw = Math.max(3, b[0]);
      // 높은 건물은 낮게 눌러 아기자기하게 (동화풍은 3~6층 옛 시가지처럼 더 낮게)
      const h = tale ? (raw <= 12 ? Math.max(6, raw) : Math.min(26, 12 + (raw - 12) * 0.3)) : raw <= 9 ? raw : Math.min(46, 9 + (raw - 9) * 0.5);
      items.push({ x, z, w, d, a, h, base: this.heightAt(x, z) - 0.4, trad: b[1] === 1, i });
    });
    const walls = P.walls.map((t) => new THREE.Color(t));
    if (big.length) {
      const geos: THREE.BufferGeometry[] = [];
      const white = new THREE.Color("#ffffff");
      for (const { b, i, cx, cz } of big) {
        const shape = shapeFrom(b, 2, 0.96, cx, cz);
        if (!shape) continue;
        const raw = Math.max(3, b[0]);
        const h = b[1] === 1 ? Math.min(raw, 5) : tale ? (raw <= 12 ? raw : Math.min(26, 12 + (raw - 12) * 0.3)) : raw <= 9 ? raw : Math.min(46, 9 + (raw - 9) * 0.5);
        const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.6, bevelSegments: 2, curveSegments: 2 });
        g.rotateX(-Math.PI / 2);
        g.translate(0, this.heightAt(cx, cz) - 0.4, 0);
        const c = clean(g);
        const wall = b[1] === 1 ? new THREE.Color(P.tradWall) : walls[Math.floor(hash(i) * walls.length)];
        // 동화풍 큰 건물: 회벽 + 청회색 슬레이트 지붕 빛 옥상
        paint(c, wall, b[1] === 1 ? new THREE.Color(P.tradRoof).lerp(white, 0.25) : tale ? new THREE.Color("#6f7d8c") : wall.clone().lerp(white, 0.5));
        geos.push(c);
      }
      const merged = geos.length ? mergeGeometries(geos) : null;
      geos.forEach((g) => g.dispose());
      if (merged) {
        const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, emissive: "#000000" });
        patchFacade(mat, true);
        const mesh = new THREE.Mesh(merged, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.buildingsGroup.add(mesh);
      }
    }
    if (!items.length) return;
    if (tale) return this.addTaleHouses(items, P);

    const roofs = ["#f28b7d", "#f6a96b", "#7fb2ec", "#72cbb8", "#f29bb4", "#b39ae8", "#f7cf6a", "#92cf86"].map((t) => new THREE.Color(t));
    // 집 지붕: 동네(약 150m 칸)마다 어울리는 2~3가지 색만 써서 색종이처럼 산만하지 않게 (살짝 차분하게)
    const roofSets = [
      ["#e98b76", "#f2a47e", "#f1c98a"], // 기와·벽돌 붉은 동네
      ["#7fa6d6", "#8cc0c9", "#e9c98f"], // 파란 지붕 동네
      ["#86c08f", "#e98b76", "#f1c98a"], // 초록 방수 옥상 + 붉은 지붕
      ["#b49bdc", "#7fa6d6", "#f2a9bc"], // 보랏빛 동네
    ].map((set) => set.map((t) => new THREE.Color(t).lerp(new THREE.Color("#f3ece2"), 0.12)));
    const roofOf = (b: { x: number; z: number; i: number }) => {
      const set = roofSets[Math.floor(hash(Math.floor(b.x / 150) * 31 + Math.floor(b.z / 150) * 7 + 3) * roofSets.length)];
      return set[Math.floor(hash(b.i + 11) * set.length)];
    };
    const tradWall = new THREE.Color(P.tradWall);
    const tradRoof = new THREE.Color(P.tradRoof);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const pos = new THREE.Vector3();
    const sc = new THREE.Vector3();

    // 몸통: 둥근 상자 (아래 기준)
    const bodyGeo = new RoundedBoxGeometry(1, 1, 1, 1, 0.14);
    bodyGeo.translate(0, 0.5, 0);
    const bodyMat = new THREE.MeshStandardMaterial({ roughness: 0.9, emissive: "#000000" });
    patchFacade(bodyMat, true, true);
    const body = new THREE.InstancedMesh(bodyGeo, bodyMat, items.length);
    // 지붕: 낮은 집·한옥에 세모(모임) 지붕
    const pitched = items.filter((b) => b.trad || (b.h < 16 && Math.max(b.w, b.d) < 32));
    const roofGeo = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
    roofGeo.rotateY(Math.PI / 4);
    roofGeo.translate(0, 0.5, 0);
    const roofMat = new THREE.MeshStandardMaterial({ roughness: 0.75, flatShading: true });
    patchFacade(roofMat, false, true);
    const roof = new THREE.InstancedMesh(roofGeo, roofMat, Math.max(1, pitched.length));
    // 높은 건물 옥상: 작은 둥근 탑 (물탱크·옥탑) 하나
    const tops = items.filter((b) => !pitched.includes(b) && b.h >= 16);
    const topGeo = new RoundedBoxGeometry(1, 1, 1, 1, 0.25);
    topGeo.translate(0, 0.5, 0);
    const top = new THREE.InstancedMesh(topGeo, bodyMat, Math.max(1, tops.length));

    items.forEach((b, k) => {
      q.setFromAxisAngle(up, -b.a);
      m.compose(pos.set(b.x, b.base, b.z), q, sc.set(b.w, b.h + 0.4, b.d));
      body.setMatrixAt(k, m);
      body.setColorAt(k, b.trad ? tradWall : walls[Math.floor(hash(b.i) * walls.length)]);
    });
    pitched.forEach((b, k) => {
      q.setFromAxisAngle(up, -b.a);
      const over = b.trad ? 1.22 : 1.1;
      const rh = b.trad ? Math.min(b.w, b.d) * 0.3 : Math.min(5, Math.min(b.w, b.d) * 0.38);
      m.compose(pos.set(b.x, b.base + b.h + 0.4, b.z), q, sc.set(b.w * over, rh, b.d * over));
      roof.setMatrixAt(k, m);
      roof.setColorAt(k, b.trad ? tradRoof : roofOf(b));
    });
    tops.forEach((b, k) => {
      q.setFromAxisAngle(up, -b.a);
      const s0 = Math.min(b.w, b.d) * 0.32;
      m.compose(pos.set(b.x + (hash(b.i) - 0.5) * b.w * 0.2, b.base + b.h + 0.3, b.z), q, sc.set(s0, Math.min(4, s0 * 0.7), s0));
      top.setMatrixAt(k, m);
      top.setColorAt(k, roofs[Math.floor(hash(b.i + 5) * roofs.length)].clone().lerp(new THREE.Color("#ffffff"), 0.35));
    });
    for (const im of [body, roof, top]) {
      im.castShadow = true;
      im.receiveShadow = true;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      this.buildingsGroup.add(im);
    }
    if (!pitched.length) roof.count = 0;
    if (!tops.length) top.count = 0;
  }

  /** 동화풍 유럽 거리: 회벽 몸통 + 박공(세모) 지붕·굴뚝, 높은 건물은 낮은 모임지붕 */
  private addTaleHouses(items: { x: number; z: number; w: number; d: number; a: number; h: number; base: number; trad: boolean; i: number }[], P: ReturnType<typeof palette>) {
    const walls = P.walls.map((t) => new THREE.Color(t));
    // 동네(약 160m)마다 지붕 색 두세 가지: 테라코타 마을 · 슬레이트 마을 · 구리(청록) 섞인 마을
    const roofSets = [
      ["#c4643f", "#b5543a", "#d27b4e"],
      ["#c4643f", "#a94f3b", "#c98a4a"],
      ["#5f6f82", "#6d7d8e", "#c4643f"],
      ["#5f9e8f", "#c4643f", "#b5543a"],
    ].map((set) => set.map((t) => new THREE.Color(t)));
    const roofOf = (b: { x: number; z: number; i: number }) => {
      const set = roofSets[Math.floor(hash(Math.floor(b.x / 160) * 31 + Math.floor(b.z / 160) * 7 + 5) * roofSets.length)];
      return set[Math.floor(hash(b.i + 11) * set.length)];
    };
    const tradWall = new THREE.Color(P.tradWall);
    const tradRoof = new THREE.Color(P.tradRoof);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const pos = new THREE.Vector3();
    const sc = new THREE.Vector3();
    const off = new THREE.Vector3();

    // 몸통: 모서리만 살짝 둥근 상자
    const bodyGeo = new RoundedBoxGeometry(1, 1, 1, 1, 0.05);
    bodyGeo.translate(0, 0.5, 0);
    const bodyMat = new THREE.MeshStandardMaterial({ roughness: 0.92, emissive: "#000000" });
    patchFacade(bodyMat, true, true);
    const body = new THREE.InstancedMesh(bodyGeo, bodyMat, items.length);

    // 박공지붕: 용마루가 x축, 두 경사면 (아래 기준 높이 1)
    const slope = new THREE.BufferGeometry();
    // prettier-ignore
    slope.setAttribute("position", new THREE.Float32BufferAttribute([
      -0.5, 0, -0.5, 0.5, 1, 0, 0.5, 0, -0.5, -0.5, 0, -0.5, -0.5, 1, 0, 0.5, 1, 0,
      -0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 1, 0, -0.5, 0, 0.5, 0.5, 1, 0, -0.5, 1, 0,
    ], 3));
    slope.computeVertexNormals();
    // 박공 벽(세모): 벽 색
    const gable = new THREE.BufferGeometry();
    // prettier-ignore
    gable.setAttribute("position", new THREE.Float32BufferAttribute([
      -0.5, 0, 0.5, -0.5, 1, 0, -0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 1, 0, 0.5, 0, 0.5,
    ], 3));
    gable.computeVertexNormals();
    const hip = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
    hip.rotateY(Math.PI / 4);
    hip.translate(0, 0.5, 0);
    const roofMat = new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true, side: THREE.DoubleSide });
    patchFacade(roofMat, false, true);
    const gableMat = new THREE.MeshStandardMaterial({ roughness: 0.92, flatShading: true, side: THREE.DoubleSide });

    const gabled = items.filter((b) => b.trad || (b.h < 22 && Math.max(b.w, b.d) < 40));
    const hipped = items.filter((b) => !gabled.includes(b));
    const roof = new THREE.InstancedMesh(slope, roofMat, Math.max(1, gabled.length));
    const ends = new THREE.InstancedMesh(gable, gableMat, Math.max(1, gabled.length));
    const hipRoof = new THREE.InstancedMesh(hip, roofMat, Math.max(1, hipped.length));
    const chimneyGeo = new THREE.BoxGeometry(1, 1, 1);
    chimneyGeo.translate(0, 0.5, 0);
    const withChimney = gabled.filter((b) => !b.trad && hash(b.i + 23) < 0.55 && Math.max(b.w, b.d) > 5);
    const chim = new THREE.InstancedMesh(chimneyGeo, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), Math.max(1, withChimney.length));
    const brick = [new THREE.Color("#9a5a44"), new THREE.Color("#a86a4c"), new THREE.Color("#8c7a6a")];

    const wallOf = (b: { trad: boolean; i: number }) => (b.trad ? tradWall : walls[Math.floor(hash(b.i) * walls.length)]);
    items.forEach((b, k) => {
      q.setFromAxisAngle(up, -b.a);
      m.compose(pos.set(b.x, b.base, b.z), q, sc.set(b.w, b.h + 0.4, b.d));
      body.setMatrixAt(k, m);
      body.setColorAt(k, wallOf(b));
    });
    // 용마루는 긴 쪽을 따라
    const ridge = (b: { w: number; d: number; a: number }) => (b.w >= b.d ? { a: -b.a, L: b.w, S: b.d } : { a: -b.a + Math.PI / 2, L: b.d, S: b.w });
    gabled.forEach((b, k) => {
      const r = ridge(b);
      q.setFromAxisAngle(up, r.a);
      const rh = b.trad ? r.S * 0.32 : Math.min(9, r.S * 0.46); // 가파른 지붕
      const top = b.base + b.h + 0.4;
      m.compose(pos.set(b.x, top - 0.05, b.z), q, sc.set(r.L * 1.06, rh, r.S * 1.14));
      roof.setMatrixAt(k, m);
      roof.setColorAt(k, b.trad ? tradRoof : roofOf(b));
      m.compose(pos.set(b.x, top - 0.05, b.z), q, sc.set(r.L * 0.999, rh, r.S * 0.999));
      ends.setMatrixAt(k, m);
      ends.setColorAt(k, wallOf(b));
    });
    withChimney.forEach((b, k) => {
      const r = ridge(b);
      q.setFromAxisAngle(up, r.a);
      const rh = Math.min(9, r.S * 0.46);
      const side = hash(b.i + 3) < 0.5 ? -1 : 1;
      off.set(side * r.L * 0.3, 0, r.S * 0.16).applyQuaternion(q);
      const cs = Math.min(1.3, 0.5 + r.S * 0.06);
      m.compose(pos.set(b.x + off.x, b.base + b.h + 0.4 + rh * 0.5, b.z + off.z), q, sc.set(cs, rh * 0.5 + 1.6, cs));
      chim.setMatrixAt(k, m);
      chim.setColorAt(k, brick[Math.floor(hash(b.i + 9) * brick.length)]);
    });
    hipped.forEach((b, k) => {
      q.setFromAxisAngle(up, -b.a);
      const rh = Math.min(6, Math.min(b.w, b.d) * 0.22);
      m.compose(pos.set(b.x, b.base + b.h + 0.35, b.z), q, sc.set(b.w * 1.04, rh, b.d * 1.04));
      hipRoof.setMatrixAt(k, m);
      hipRoof.setColorAt(k, hash(b.i + 2) < 0.65 ? new THREE.Color("#5f6f82") : new THREE.Color("#5f9e8f"));
    });
    for (const im of [body, roof, ends, hipRoof, chim]) {
      im.castShadow = true;
      im.receiveShadow = true;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      this.buildingsGroup.add(im);
    }
    if (!gabled.length) roof.count = ends.count = 0;
    if (!hipped.length) hipRoof.count = 0;
    if (!withChimney.length) chim.count = 0;
  }

  private hanokGen = 0;
  private addBuildings(list: number[][], P: ReturnType<typeof palette>) {
    const gen = ++this.hanokGen;
    if (this.anime) return this.addBuildingsAnime(list, P);
    if (this.env.style === "toon") return this.addBuildingsAnime(list, P, true);
    const normal: THREE.BufferGeometry[] = [];
    const glass: THREE.BufferGeometry[] = [];
    const walls = P.walls.map((t) => new THREE.Color(t));
    const glassC = P.glass.map((t) => new THREE.Color(t));
    const roofGray = new THREE.Color(this.env.style === "real" ? "#8f8b85" : "#ffffff");
    const tradWall = new THREE.Color(P.tradWall);
    const tradRoof = new THREE.Color(P.tradRoof);
    const clears = this.landmarkClears;
    const real = this.env.style === "real";
    const toonHouse = ["#fff6e3", "#ffe9cc", "#fff0f0", "#eef5ff", "#fdf3c8"].map((t) => new THREE.Color(t));
    const realGeos: THREE.BufferGeometry[] = [];
    const canopies: THREE.BufferGeometry[] = [];
    const canopyC = new THREE.Color(real ? "#a9aaa6" : "#e4e6ea");
    const props = new RoofProps();
    // 전통건축: 블렌더 한옥 지붕 부품(hanokKit)으로. 부품을 받기 전·못 나눈 바닥은 예전 상자 벽 + 납작 지붕
    const hanokIdx: number[] = [];
    const tradBox = (b: number[], base: number, cx: number, cz: number, shape: THREE.Shape) => {
      const out: THREE.BufferGeometry[] = [];
      const wallH = Math.min(Math.max(3, b[0]), 4.5);
      const wg = new THREE.ExtrudeGeometry(shape, { depth: wallH, bevelEnabled: false });
      wg.rotateX(-Math.PI / 2);
      wg.translate(0, base, 0);
      const cw = clean(wg);
      paint(cw, tradWall, tradWall);
      out.push(cw);
      const rs = shapeFrom(b, 2, 1.12, cx, cz);
      if (rs) {
        const rg = new THREE.ExtrudeGeometry(rs, {
          depth: 0.5,
          bevelEnabled: true,
          bevelThickness: 1.8,
          bevelSize: -Math.min(2.5, Math.sqrt(Math.abs(THREE.ShapeUtils.area(rs.getPoints()))) * 0.25),
          bevelSegments: 1,
        });
        rg.rotateX(-Math.PI / 2);
        rg.translate(0, base + wallH + 1.8, 0);
        const cr = clean(rg);
        paint(cr, tradRoof, tradRoof);
        out.push(cr);
      }
      return out;
    };

    list.forEach((b, i) => {
      const h = Math.max(3, b[0]);
      const isTrad = b[1] === 1;
      const [cx, cz] = centroid(b, 2);
      if (clears.some((c) => Math.hypot(c.x - cx, c.z - cz) < c.r)) return;
      const base = this.heightAt(cx, cz) - 0.5;
      // 실사: 겹쳐 그려진 OSM 건물(건물·건물 부분)의 벽이 같은 면에서 깜빡이지 않게 건물마다 몇 cm씩 다르게 안으로
      const shape = real && !isTrad ? shapeFrom(b, 2, 1 - 0.002 - 0.004 * hash(i * 3 + 11), cx, cz) : shapeFrom(b, 2);
      if (!shape) return;

      if (isTrad) {
        hanokIdx.push(i);
        return;
      }
      if (b[1] === 2) {
        // 지붕만 있는 차양(주유소·주차장·승강장 지붕, OSM building=roof): 기둥 위 얇은 판 — 예전엔 꽉 찬 상자였음
        const top = Math.max(3, b[0]);
        const sg = new THREE.ExtrudeGeometry(shape, { depth: 0.45, bevelEnabled: false });
        sg.rotateX(-Math.PI / 2);
        sg.translate(0, base + top - 0.45, 0);
        const cs = clean(sg);
        paint(cs, canopyC, canopyC.clone().multiplyScalar(0.92));
        canopies.push(cs);
        // 모서리 기둥 (긴 변은 9m마다)
        const pts = shape.getPoints();
        for (let k = 0; k < pts.length; k++) {
          const a0 = pts[k], a1 = pts[(k + 1) % pts.length];
          const L = a0.distanceTo(a1);
          const n = Math.max(1, Math.round(L / 9));
          for (let m = 0; m < n; m++) {
            const t = m / n;
            const px = a0.x + (a1.x - a0.x) * t, pz = -(a0.y + (a1.y - a0.y) * t);
            const pg = new THREE.BoxGeometry(0.35, top, 0.35);
            pg.translate(px + (cx - px) * 0.04, base + top / 2, pz + (cz - pz) * 0.04);
            const cp = clean(pg);
            paint(cp, canopyC, canopyC);
            canopies.push(cp);
          }
        }
        return;
      }

      const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      g.translate(0, base, 0);
      const c = clean(g);
      if (real) {
        // 실사: 종류(사무·유리 고층·벽돌 빌라·아파트·저층 상가)별 벽면 + 옥상 계단실·물탱크·실외기
        const pts = shape.getPoints();
        const area = Math.abs(THREE.ShapeUtils.area(pts));
        let perim = 0, sxx = 0, szz = 0, sxz = 0;
        for (let k = 0; k < pts.length; k++) {
          const a0 = pts[k], a1 = pts[(k + 1) % pts.length];
          perim += a0.distanceTo(a1);
          const dx = a0.x - cx, dz = -a0.y - cz;
          sxx += dx * dx;
          szz += dz * dz;
          sxz += dx * dz;
        }
        const kind = buildingKind(h, area, perim, i);
        const { wall, roof } = buildingColors(kind, h, i);
        paint(c, wall, roof);
        tagBuilding(c, kind, base + 0.5, h);
        realGeos.push(c);
        const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz);
        props.add(kind, i, cx, cz, base + h, ang, wall, (x, z) => pointInFlat(b, x, z), area);
        return;
      }
      const isGlass = real && h >= 45;
      if (this.env.style === "toon" && h < 14) {
        // 만화풍 작은 집: 크림색 벽 + 알록달록 지붕
        paint(c, toonHouse[Math.floor(hash(i + 7) * toonHouse.length)], walls[Math.floor(hash(i) * walls.length)]);
        normal.push(c);
        return;
      }
      const tint = isGlass ? glassC[Math.floor(hash(i) * glassC.length)] : walls[Math.floor(hash(i) * walls.length)];
      paint(c, tint, real ? tint.clone().lerp(roofGray, 0.55) : tint.clone().lerp(roofGray, 0.45));
      (isGlass ? glass : normal).push(c);
    });

    const addMerged = (geos: THREE.BufferGeometry[], m: THREE.MeshStandardMaterial) => {
      if (!geos.length) return;
      const merged = mergeGeometries(geos);
      geos.forEach((g) => g.dispose());
      if (!merged) return;
      const mesh = new THREE.Mesh(merged, m);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.buildingsGroup.add(mesh);
    };
    const mNormal = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.86, emissive: "#000000" });
    patchFacade(mNormal, true);
    const mGlass = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.18, metalness: 0.55, envMapIntensity: 1.2 });
    patchFacade(mGlass, true);
    const mTrad = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 });
    patchFacade(mTrad, false);
    addMerged(normal, mNormal);
    addMerged(glass, mGlass);
    addMerged(canopies, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.7, metalness: 0.15 }));
    if (hanokIdx.length) {
      // OSM 건물이 같은 바닥으로 두 번 들어온 것(건물·건물 부분)은 한 번만
      const seen = new Set<string>();
      for (let k = hanokIdx.length - 1; k >= 0; k--) {
        const key = list[hanokIdx[k]].slice(2).map((v) => Math.round(v)).join(",");
        if (seen.has(key)) hanokIdx.splice(k, 1);
        else seen.add(key);
      }
      const hs = this.data?.h ?? [];
      const inH = (x: number, z: number) => hs.some((p) => pointInFlat([0, 0, ...p], x, z));
      const blds: HanokBld[] = hanokIdx.map((i) => {
        const [cx, cz] = centroid(list[i], 2);
        return { pts: list[i].slice(2), palace: inH(cx, cz), seed: i };
      });
      const boxes = (idx: number[]) => {
        const geos: THREE.BufferGeometry[] = [];
        for (const k of idx) {
          const b = list[hanokIdx[k]];
          const [cx, cz] = centroid(b, 2);
          const shape = shapeFrom(b, 2);
          if (shape) geos.push(...tradBox(b, this.heightAt(cx, cz) - 0.5, cx, cz, shape));
        }
        if (!geos.length) return null;
        const merged = mergeGeometries(geos);
        geos.forEach((g) => g.dispose());
        if (!merged) return null;
        const mesh = new THREE.Mesh(merged, mTrad);
        mesh.castShadow = mesh.receiveShadow = true;
        return mesh;
      };
      const place = (parts: GlbPart[]) => {
        const kit = buildHanokKit(blds, parts, (x, z) => this.heightAt(x, z), false);
        this.buildingsGroup.add(kit.group);
        if (SNOW.value > 0) dressSeason(kit.group, season()); // 늦게 받은 지붕에도 눈
        const rest = boxes(kit.fallback);
        if (rest) this.buildingsGroup.add(rest);
      };
      const have = glbCached(HANOK_KIT);
      if (have) place(have);
      else {
        // 부품을 받는 동안은 예전 상자로, 받으면 바꿔 끼움 (그새 지도를 다시 지었으면 그만둠)
        const tmp = boxes(blds.map((_, k) => k));
        if (tmp) this.buildingsGroup.add(tmp);
        loadGlb(HANOK_KIT)
          .then((parts) => {
            if (gen !== this.hanokGen) return;
            if (tmp) {
              this.buildingsGroup.remove(tmp);
              tmp.geometry.dispose();
            }
            place(parts);
            this.wake();
          })
          .catch(() => undefined);
      }
    }
    if (realGeos.length) {
      // 한 덩어리로 합치면 너무 커서 1500채씩 나눠 합침 (화면 밖 묶음은 그리지 않음)
      const mReal = realFacadeMaterial();
      for (let k = 0; k < realGeos.length; k += 1500) addMerged(realGeos.slice(k, k + 1500), mReal);
      for (const o of props.build()) this.buildingsGroup.add(o);
    }
  }

  /** 공원·산의 나무 (인스턴싱: 수천 그루도 그리기 호출 몇 번) */
  private addTrees(green: number[][], water: number[][] = []) {
    const { hw, hd } = this.extent;
    // 물 위(공원 안의 호수 등)에는 나무를 심지 않음
    const inPoly = (x: number, z: number, f: number[]) => {
      let inside = false;
      for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) {
        const xi = f[i], zi = f[i + 1], xj = f[j], zj = f[j + 1];
        if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
      }
      return inside;
    };
    const wbox = water.map((f) => {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < f.length; i += 2) {
        x0 = Math.min(x0, f[i]);
        x1 = Math.max(x1, f[i]);
        z0 = Math.min(z0, f[i + 1]);
        z1 = Math.max(z1, f[i + 1]);
      }
      return { f, x0, x1, z0, z1 };
    });
    const onWater = (x: number, z: number) => wbox.some((w) => x > w.x0 - 3 && x < w.x1 + 3 && z > w.z0 - 3 && z < w.z1 + 3 && inPoly(x, z, w.f));
    // 지도 판 밖으로 삐져나온 나무는 빼기
    const spots = treeSpots(green, this.hills, (x, z) => this.heightAt(x, z) + 0.3).filter((t) => Math.abs(t.x) < hw - 2 && Math.abs(t.z) < hd - 2 && !onWater(t.x, t.z) && (!this.dem || demSlope(this.dem, t.x, t.z) < 0.7) && !this.rockCovers?.(t.x, t.z) && !this.onDioFoot(t.x, t.z) && !this.stream?.inside(t.x, t.z, 3));
    this.treeAt = spots.slice(); // 걸어보기는 제 가로수를 따로 심으니 큰길 가로수는 빼고 넘김
    for (let i = 0; i < this.sideTrees.length; i += 2) {
      const x = this.sideTrees[i], z = this.sideTrees[i + 1];
      if (!this.stream?.inside(x, z, 2)) spots.push({ x, y: this.heightAt(x, z) + 0.3, z, s: 0.62 + hash(i * 3 + 1) * 0.24, pine: false });
    }
    if (!spots.length) return;
    const s = season();
    const n = spots.length;
    const trunkGeo = new THREE.CylinderGeometry(0.35, 0.55, 3.2, 5);
    trunkGeo.translate(0, 1.6, 0);
    const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshStandardMaterial({ color: "#5a4636", roughness: 1 }), n);
    const anime = this.anime;
    let crownGeoLeaf: THREE.BufferGeometry;
    let crownGeoPine: THREE.BufferGeometry;
    if (anime) {
      // 애니풍: 솜사탕처럼 몽글몽글한 공 세 개 + 동그란 끝의 침엽수
      const puffs = [
        [0, 5.8, 0, 2.7],
        [1.5, 4.9, 0.6, 1.9],
        [-1.3, 5.1, -0.8, 1.8],
      ].map(([x, y, z, r]) => {
        const g = new THREE.IcosahedronGeometry(r, 2);
        g.translate(x, y, z);
        return g;
      });
      crownGeoLeaf = mergeGeometries(puffs) ?? new THREE.IcosahedronGeometry(2.9, 2);
      const pine = new THREE.LatheGeometry(
        [[0, 0], [2.4, 0.4], [2.6, 1.2], [2.0, 3.0], [1.3, 5.0], [0.6, 6.6], [0, 7.3]].map(([x, y]) => new THREE.Vector2(x, y)),
        12,
      );
      pine.translate(0, 2.8, 0);
      crownGeoPine = pine;
    } else {
      crownGeoLeaf = new THREE.IcosahedronGeometry(2.9, 0);
      crownGeoLeaf.translate(0, 5.6, 0);
      crownGeoPine = new THREE.ConeGeometry(2.5, 7.5, 6);
      crownGeoPine.translate(0, 6.4, 0);
    }
    const pines = spots.filter((t) => t.pine);
    const leafs = spots.filter((t) => !t.pine);
    const mk = (geo: THREE.BufferGeometry, count: number) => {
      const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: !anime }), Math.max(1, count));
      im.castShadow = true;
      im.receiveShadow = true;
      return im;
    };
    const pineMesh = mk(crownGeoPine, pines.length);
    const leafMesh = mk(crownGeoLeaf, leafs.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    const leafColor = {
      spring: ["#8cc66a", "#a6d47c", "#9bcf72"],
      summer: ["#4f8f3f", "#5e9e48", "#3f7a37"],
      autumn: ["#d08a3c", "#c4582f", "#d9b04a", "#7f9a45"],
      winter: ["#8b7d6d", "#7a6e62", "#9a8b78"],
    }[s].map((c) => new THREE.Color(c));
    if (this.toon && !anime && s !== "winter") {
      // 동화풍: 짙고 촉촉한 초록 (봄꽃·단풍은 살리되 조금 더 진하게)
      leafColor.forEach((c) => c.offsetHSL(0, 0.12, -0.02));
    }
    if (anime) leafColor.forEach((c) => c.lerp(new THREE.Color("#ffffff"), 0.12)); // 파스텔 톤
    // 벚나무: 큰길·공원 한 토막씩 통째로 벚꽃이 피게
    const pink = s === "spring" && seasonFxOn() ? ["#f6bfd0", "#fbd5e0", "#f2abc2"].map((c) => new THREE.Color(c)) : null;
    const leafOf = (x: number, z: number, h: number) => (pink && cherryAt(x, z) ? pink[Math.floor(h * 3)] : leafColor[Math.floor(h * leafColor.length)]);
    const pineColor = (anime ? ["#4fae63", "#5cbd6e", "#46a05a"] : this.toon ? ["#2f6b45", "#3a7a4c", "#2b5f3e"] : ["#2f5d3a", "#35683f", "#28503a"]).map((c) => new THREE.Color(c));
    this.crownBase = [];
    if (this.nature) {
      this.plantModels(spots, leafOf, pineColor);
      return;
    }
    spots.forEach((t, i) => {
      sc.setScalar(t.s);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hash(i) * 6.28);
      m.compose(v.set(t.x, t.y, t.z), q, sc);
      trunks.setMatrixAt(i, m);
    });
    pines.forEach((t, i) => {
      m.compose(v.set(t.x, t.y, t.z), q, sc.setScalar(t.s));
      pineMesh.setMatrixAt(i, m);
      pineMesh.setColorAt(i, pineColor[i % pineColor.length]);
    });
    leafs.forEach((t, i) => {
      const k = s === "winter" ? 0.72 : 1; // 겨울 낙엽수는 앙상하게
      m.compose(v.set(t.x, t.y, t.z), q, sc.set(t.s * k, t.s * (s === "winter" ? 0.85 : 1), t.s * k));
      leafMesh.setMatrixAt(i, m);
      const c = leafOf(t.x, t.z, hash(i * 3));
      leafMesh.setColorAt(i, c);
      this.crownBase.push(c);
    });
    trunks.castShadow = true;
    this.treesGroup.add(trunks, pineMesh, leafMesh);
    this.crowns = leafMesh;
    // 소나무도 눈이 쌓이도록 기본색 기억
    pineMesh.userData.base = pines.map((_, i) => pineColor[i % pineColor.length]);
    leafMesh.userData.base = this.crownBase;
  }

  /** 모델 나무 심기: 종류마다 잎·줄기 InstancedMesh 한 쌍, 잎 색은 계절·화풍 팔레트 */
  private plantModels(spots: { x: number; y: number; z: number; s: number; pine: boolean }[], leafOf: (x: number, z: number, h: number) => THREE.Color, pineColor: THREE.Color[]) {
    const set = treeSet(this.nature!, this.env.style);
    const winter = season() === "winter";
    const trunkMat = new THREE.MeshStandardMaterial({ color: this.anime ? "#8a6448" : "#6b4f3a", roughness: 1, flatShading: true });
    const groups = new Map<TreeModel, number[]>();
    spots.forEach((t, i) => {
      const list = t.pine ? set.pine : set.leaf;
      if (!list.length) return;
      const m = list[Math.floor(hash(i * 7 + 3) * list.length)];
      const g = groups.get(m) ?? [];
      g.push(i);
      groups.set(m, g);
    });
    const mat = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    for (const [model, idx] of groups) {
      const pine = model.kind === "pine";
      const crownMat = new THREE.MeshStandardMaterial({ roughness: 0.92, flatShading: true });
      if (winter || pine) snowCrown(crownMat, pine);
      const crown = new THREE.InstancedMesh(model.crown, crownMat, idx.length);
      const trunk = model.trunk ? new THREE.InstancedMesh(model.trunk, trunkMat, idx.length) : null;
      const base: THREE.Color[] = [];
      idx.forEach((si, k) => {
        const t = spots[si];
        const H = (pine ? 10.5 : 9) * t.s;
        const thin = !pine && winter ? 0.8 : 1; // 겨울 낙엽수는 조금 앙상하게
        q.setFromAxisAngle(up, hash(si) * 6.28);
        mat.compose(v.set(t.x, t.y - 0.2, t.z), q, sc.set(H * thin, H, H * thin));
        crown.setMatrixAt(k, mat);
        trunk?.setMatrixAt(k, mat);
        const c = (pine ? pineColor[si % pineColor.length] : leafOf(t.x, t.z, hash(si * 3))).clone();
        c.offsetHSL(0, 0, (hash(si * 11) - 0.5) * 0.06); // 나무마다 살짝 다른 초록
        crown.setColorAt(k, c);
        base.push(c);
        if (!pine) this.crownBase.push(c);
      });
      crown.castShadow = true;
      crown.receiveShadow = true;
      crown.userData.base = base;
      crown.userData.rime = winter || pine; // 눈은 셰이더가 얹음
      this.treesGroup.add(crown);
      if (trunk) {
        trunk.castShadow = true;
        this.treesGroup.add(trunk);
      }
      if (!pine && !this.crowns) this.crowns = crown;
    }
  }

  /** 나무 모델이 늦게 도착하면 나무만 다시 심기 */
  private replantTrees() {
    if (!this.data) return;
    const old = new Set<THREE.Material>();
    this.treesGroup.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m) (Array.isArray(m) ? m : [m]).forEach((x) => old.add(x));
    });
    this.toonPairs = this.toonPairs.filter((p) => !old.has(p.std) && !old.has(p.toon));
    for (const c of this.treesGroup.children) {
      const mesh = c as THREE.InstancedMesh;
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => m.dispose());
      mesh.dispose?.();
    }
    this.treesGroup.clear();
    this.crowns = undefined;
    this.addTrees(this.data.g, this.data.w);
    if (this.toon) toonify(this.treesGroup, this.toonPairs, "world");
    this.treeSnow = -1;
    this.treesGroup.visible = true;
  }

  /** 애니메이션 보기 전용: 떠가는 구름 (차·사람은 traffic) */
  private addAnimLayer() {
    const cloudMat = new THREE.MeshStandardMaterial({ color: "#ffffff", flatShading: true, transparent: true, opacity: 0.9 });
    const { hw, hd } = this.extent;
    for (let i = 0; i < 7; i++) {
      const parts: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 4; k++) {
        const s = new THREE.IcosahedronGeometry(28 + hash(i * 9 + k) * 26, 0);
        s.translate(k * 34 - 50, hash(i + k) * 12, hash(k * 3 + i) * 20 - 10);
        parts.push(clean(s));
      }
      const g = mergeGeometries(parts);
      parts.forEach((p) => p.dispose());
      if (!g) continue;
      const m = new THREE.Mesh(g, cloudMat);
      m.position.set((hash(i * 31) * 2 - 1) * hw, 320 + hash(i * 17) * 160, (hash(i * 7) * 2 - 1) * hd);
      this.clouds.push(m);
      this.animGroup.add(m);
    }
  }

  private updateTraffic(dt: number) {
    const tr = this.traffic;
    if (!tr) return;
    tr.group.visible = this.trafficOn;
    if (!tr.group.visible) return;
    const h = this.walk ? 160 : this.viewH;
    tr.setNight(Math.max(0, Math.min(1, (0.62 - this.look.dayF) / 0.3)));
    tr.update(dt * (this.view === "anim" ? this.opts.speed : 1), this.walk ? this.walk.pos : this.target, h, this.camera, h / Math.max(1, this.h));
  }

  private updateAnim(dt: number) {
    const sp = this.opts.speed;
    const { hw } = this.extent;
    for (const c of this.clouds) {
      c.position.x += dt * 14 * sp;
      if (c.position.x > hw + 200) c.position.x = -hw - 200;
    }
  }

  // ───────────────────────── 빛·날씨

  /** 해 위치·하늘·안개·젖은 길·눈 쌓임·밤 조명 반영 (1초마다, 설정이 바뀔 때) */
  private applyEnv() {
    const L = envLook(this.env);
    this.look = L;
    const P = this.pal();
    const se = season(), snow = this.env.weather === "snow" || snowing() ? 1 : 0;
    const wet = this.env.weather === "rain" ? 1 : 0;
    const night = 1 - L.lit; // 건물 벽·물빛 어둡게 하는 정도 (밝기 하한 적용)

    this.hemi.color.copy(L.hemiSky);
    this.hemi.groundColor.copy(L.hemiGround);
    this.hemi.intensity = L.hemiI;
    this.sun.color.copy(L.sunColor);
    this.sun.intensity = L.sunI;
    this.avHemi.color.copy(L.hemiSky);
    this.avHemi.groundColor.copy(L.hemiGround);
    this.avHemi.intensity = L.hemiI * 1.15 + 0.35; // 밤에도 아바타는 잘 보이게
    this.avSun.color.copy(L.sunColor);
    this.avSun.intensity = Math.max(0.8, L.sunI);
    this.avSun.position.copy(L.sunDir).multiplyScalar(100);
    this.scene.environmentIntensity = L.envI;
    // 만화풍은 그림자를 옅게 / 해가 지면(보조광만 남으면) 긴 그림자가 어색해서 서서히 옅게
    const shadowK = 0.3 + 0.7 * Math.min(1, Math.max(0, (L.dayF - 0.35) / 0.4));
    this.sun.shadow.intensity = (this.anime ? 0.45 : this.toon ? 0.6 : 1) * shadowK;
    this.miniSat.uniforms["saturation"].value = this.toon ? 0.04 : this.view === "dio" ? 0.05 : 0.38; // 디오라마는 실사 색 그대로
    this.renderer.toneMapping = this.toon ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.toon ? L.exposure * 0.95 : L.exposure;

    if (this.deskLike) {
      this.scene.background = new THREE.Color(P.desk).multiplyScalar(0.35 + 0.65 * L.lit);
    } else {
      this.sky.paint(L.skyTop, L.horizon);
      this.scene.background = this.sky.texture;
    }
    this.fog.color.copy(L.horizon);

    // 창문 불빛은 실제 어두운 정도로 (지도 밝기 하한과 따로)
    const dark = Math.max(night, 1 - L.dayF);
    FACADE.uNight.value = dark * 1.25;
    FACADE.uSnow.value = snow * 0.85;
    SNOW.value = snow * 0.92;
    RIME.value = snow || rimeOn() ? 0.92 : 0;
    FACADE.uWin.value = P.windows * (0.6 + 0.4 * L.lit);

    const m = this.mats;
    const C = (h: string) => new THREE.Color(h);
    const snowC = this.env.weather === "snow" ? "#f3f5f8" : "#bccada"; // 맑은 날 햇볕 아래 눈밭은 하얗게 날아가지 않게 한 단계 낮춤
    if (m.top) m.top.color.copy(C(P.ground).lerp(C(snowC), snow * 0.9).multiplyScalar(1 - wet * 0.25));
    if (m.green) m.green.color.copy(C(P.green).lerp(C(snowC), snow * 0.8));
    for (const g of this.groundTints) g.m.color.copy(g.c).lerp(C(snowC), snow * 0.9).multiplyScalar(1 - wet * 0.25);
    if (m.hill) m.hill.color.copy(C(P.hill).lerp(C("#e8ecf0"), snow * 0.7));
    if (this.fogLand) {
      // 바깥 땅: 지도 땅색을 거의 다 뺀 옅은 회색, 밤엔 어둡게
      // 경계 바로 밖은 지도 땅색으로 이어지는데 빛을 받지 않는 재질이라, 밤엔 지도 땅처럼 어둡게 (안 그러면 밤에 지도 둘레만 하얗게 뜸)
      const edge = (m.top ? m.top.color.clone() : C(P.ground)).multiplyScalar(0.25 + 0.75 * L.lit);
      const far = C(P.ground).lerp(C("#868d95"), 0.82).lerp(C("#d9dde2"), snow * 0.4).multiplyScalar(0.25 + 0.65 * L.lit);
      this.fogLand.setColors(edge, far, L.lit);
      this.fogLand.group.visible = !this.deskLike && !this.walk; // 거리 높이(골목 걷기)에선 경계 안개 벽이 하늘을 가림
      if (this.outerCity) {
        this.outerCity.setColors(far);
        this.outerCity.group.visible = !this.deskLike;
      }
    }
    if (m.roads) {
      m.roads.color.setScalar(1 - wet * 0.3);
      m.roads.roughness = wet ? 0.28 : 0.92;
      m.roads.metalness = wet ? 0.25 : 0;
      m.roads.emissive.set(snow ? "#ffffff" : "#ffc27a");
      m.roads.emissiveIntensity = snow ? 0.18 : 0.1 * (1 - L.dayF); // 밤: 가로등에 은은히 물든 길
    }
    if (m.water) m.water.color.copy(C(P.water).multiplyScalar(0.55 + 0.45 * L.lit));
    if (this.treeSnow !== snow) {
      this.treeSnow = snow;
      // 산·바위·명소·한옥 지붕에도 (재질에 눈 셈을 끼우는 것은 처음 눈이 올 때만)
      if (snow) for (const g of [this.terrain, ...this.rocks, this.landmarksGroup, this.stream?.group, this.buildingsGroup.getObjectByName("hanokKit")]) if (g) dressSeason(g, se);
      const white = C("#f2f4f7");
      for (const mesh of this.treesGroup.children as THREE.InstancedMesh[]) {
        const base = mesh.userData.base as THREE.Color[] | undefined;
        if (!base || !mesh.instanceColor) continue;
        base.forEach((c, i) => mesh.setColorAt(i, mesh.userData.rime ? c : c.clone().lerp(white, snow * 0.6)));
        mesh.instanceColor.needsUpdate = true;
      }
    }

    // 밤이 되면 랜드마크 조명 모델로
    if (this.meta && (L.dayF < 0.4) !== this.litLandmarks) {
      this.buildLandmarks();
      this.landmarksGroup.visible = this.opts.landmarks;
    }

    const kind = this.env.weather === "rain" ? "rain" : snow ? "snow" : "none";
    this.drift.set(seasonFxOn() && kind === "none" ? driftOf(se) : "none", L.lit, L.dayF < 0.45);
    this.precip.set(kind, Math.min(1800, this.viewH * 0.9));
    if (this.street && this.walk) this.street.setEnv(L, this.env);
    this.onDaylight?.(L.dayF);
  }

  // ───────────────────────── 카메라·렌더링

  private clampH(h: number) {
    const { hw, hd } = this.extent;
    return Math.max(this.view === "dio" ? 24 : 110, Math.min(Math.max(hw, hd) * 2.8, h)); // 디오라마는 모형 코앞까지
  }

  private applyGroundThickness() {
    if (!this.ground) return;
    const t = this.view === "mini" ? 70 : 18; // 디오라마도 바깥은 아이소 보기와 같은 회색 땅이라 흙 단면 받침 없음
    this.ground.scale.y = t;
    this.ground.position.y = -t / 2;
  }

  private resize() {
    this.wake();
    const r = this.container.getBoundingClientRect();
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    this.renderer.setSize(this.w, this.h);
    this.composer.setSize(this.w, this.h);
    this.bloom.resolution.set(this.w / 2, this.h / 2);
    const pr = this.renderer.getPixelRatio();
    const lw = pr >= 2 ? 1.6 : 1.1; // 잉크 선 굵기 (화면 픽셀)
    this.ink.uniforms.uTexel.value.set(lw / (this.w * pr), lw / (this.h * pr));
    this.tiltH.uniforms["h"].value = 2.4 / this.w;
    this.tiltV.uniforms["v"].value = 2.4 / this.h;
    this.grade.uniforms.uRes.value.set(this.w * this.renderer.getPixelRatio(), this.h * this.renderer.getPixelRatio());
    this.gtao?.setSize(this.w * this.renderer.getPixelRatio(), this.h * this.renderer.getPixelRatio());
  }

  private updateCamera(dt: number) {
    if (this.walk) {
      this.walkCamera();
      this.updateSunShadow();
      return;
    }
    const k = 1 - Math.pow(0.0015, dt);
    if (this.view === "anim") this.azGoal += dt * 0.07 * this.opts.speed;
    this.az += (this.azGoal - this.az) * k;
    this.viewH += (this.viewHGoal - this.viewH) * k;
    // 실제 지형: 바라보는 점을 땅 높이에 (산 위를 확대하면 해발 0m를 보느라 땅속으로 들어가던 것) — 둘레 평균으로 부드럽게
    if (this.dem) {
      const g = this.targetGoal, r = this.viewHGoal * 0.12;
      g.y = (this.heightAt(g.x, g.z) * 2 + this.heightAt(g.x + r, g.z) + this.heightAt(g.x - r, g.z) + this.heightAt(g.x, g.z + r) + this.heightAt(g.x, g.z - r)) / 6;
    }
    this.target.lerp(this.targetGoal, k);
    this.elev += (this.tiltElev - this.elev) * k;

    const e = (this.elev * Math.PI) / 180;
    const dir = new THREE.Vector3(Math.sin(this.az) * Math.cos(e), Math.sin(e), Math.cos(this.az) * Math.cos(e));
    const aspect = this.w / this.h;
    let dist: number;
    if (this.camera === this.ortho) {
      dist = 6000;
      const hh = this.viewH / 2;
      this.ortho.left = -hh * aspect;
      this.ortho.right = hh * aspect;
      this.ortho.top = hh;
      this.ortho.bottom = -hh;
      this.ortho.near = 1;
      this.ortho.far = 14000;
      this.ortho.updateProjectionMatrix();
    } else {
      const fov = VIEWS[this.view].fov;
      dist = this.viewH / (2 * Math.tan(((fov / 2) * Math.PI) / 180));
      this.persp.fov = fov;
      this.persp.aspect = aspect;
      this.persp.near = Math.max(1, dist * 0.05);
      this.persp.far = this.view === "dio" ? Math.max(dist * 6, 5000) : dist * 6; // 디오라마: 옆에서 보면 먼 거리까지
      this.persp.updateProjectionMatrix();
    }
    this.camera.position.copy(this.target).addScaledVector(dir, dist);
    this.camera.lookAt(this.target);

    // 대기 원근감: 화면 안쪽(먼 곳)일수록 흐릿하게. 미세먼지·비가 많을수록 가깝게
    const fk = this.look.fogK + (this.deskLike ? 2.5 : 0);
    this.fog.near = dist - this.viewH * 0.25;
    this.fog.far = dist + (this.view === "dio" ? Math.max(this.viewH * fk, 500 + 900 * Math.cos((this.elev * Math.PI) / 180)) : this.viewH * fk);

    this.updateSunShadow();
    this.onBearing?.((this.az * 180) / Math.PI);
  }

  /** 해(또는 달)와 그림자 범위 */
  private updateSunShadow() {
    this.sun.position.copy(this.target).addScaledVector(this.look.sunDir, 1500);
    this.sun.target.position.copy(this.target);
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    const half = Math.min(1600, this.viewH * 0.85);
    sc.left = -half;
    sc.right = half;
    sc.top = half;
    sc.bottom = -half;
    sc.near = 10;
    sc.far = 4000;
    sc.updateProjectionMatrix();
  }

  private paused = false;
  /** 앱의 다른 탭을 보는 동안 지도 그리기를 멈춤 (배터리 절약) */
  setPaused(v: boolean) {
    if (v === this.paused) return;
    this.paused = v;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (!v) {
      this.last = performance.now();
      this.wake();
      this.raf = requestAnimationFrame(this.loop);
    }
  }

  // ── 쉬는 동안 덜 그리기: 만지거나 카메라가 움직이는 동안은 매 프레임(60장), 가만히 두면 초당 12장만
  //    (차·물결·비 같은 배경 움직임은 이어지되 휴대폰 발열·배터리를 줄임)
  private activeUntil = 0;
  private lastDraw = 0;
  private camSig = new Float64Array(8);
  /** 지금부터 잠깐(기본 1.5초) 매 프레임 그림 — 입력·화면 크기 변화 때 */
  wake(ms = 1500) {
    this.activeUntil = Math.max(this.activeUntil, performance.now() + ms);
  }
  /** 매 프레임 그려야 매끄러운 움직임이 있는지 (자동 회전·아바타 걷기·불꽃놀이·선물 터짐·미끄러짐·손가락) */
  private busy() {
    return this.view === "anim" || !!this.walk || this.meMoving || this.bursts.length > 0 || !!this.fireworks?.showing || !!(this.fling.vx || this.fling.vy) || this.pointers.size > 0;
  }
  /** 카메라가 지난 프레임과 달라졌으면 깨움 (부드럽게 따라가기·날아들기·focus 등 모든 카메라 이동) */
  private watchCamera(now: number) {
    const c = this.camera.position, q = this.camera.quaternion, s = this.camSig;
    const eps = Math.max(0.01, this.viewH * 2e-5);
    const moved = Math.abs(c.x - s[0]) + Math.abs(c.y - s[1]) + Math.abs(c.z - s[2]) > eps || Math.abs(q.x - s[3]) + Math.abs(q.y - s[4]) + Math.abs(q.z - s[5]) + Math.abs(q.w - s[6]) > 1e-6 || Math.abs(this.viewH - s[7]) > eps;
    if (moved) {
      s.set([c.x, c.y, c.z, q.x, q.y, q.z, q.w, this.viewH]);
      this.activeUntil = Math.max(this.activeUntil, now + 600);
    }
  }

  /** 가만히 둘 때 초당 몇 장: 차·사람이 다니는 게 보이면 부드럽게, 손을 뗀 지 오래면 조금 줄임 */
  private idleFps(now: number) {
    if (this.traffic && this.trafficOn && this.viewH < 1500) return this.env.quality === "low" ? 18 : now - this.activeUntil < 45000 ? 30 : 20;
    return this.precip.falling || this.drift.on ? IDLE_FPS_PRECIP : IDLE_FPS;
  }

  private loop(now: number) {
    if (this.paused) return;
    this.raf = requestAnimationFrame(this.loop);
    if (this.wait && !this.street) {
      this.last = now; // 거리를 받는 동안은 그리지 않음: 마지막 지도 그림이 그대로 남고, 그 위를 준비 화면이 덮음
      return;
    }
    const idle = now > this.activeUntil && !this.busy();
    if (idle && now - this.lastDraw < 1000 / this.idleFps(now) - 4) return;
    this.lastDraw = now;
    const rawDt = (now - this.last) / 1000;
    const dt = Math.min(idle ? 0.12 : 0.05, rawDt);
    this.last = now;
    if (now - this.lastEnv > 1000) {
      this.lastEnv = now;
      this.applyEnv();
    }
    this.updateFling(dt);
    this.updateWalk(now / 1000, Math.min(0.25, rawDt)); // 느린 기기에서도 걷는 속도는 실제 시간대로
    this.updateCamera(dt);
    this.watchCamera(now);
    if (this.view === "anim") this.updateAnim(dt);
    this.updateTraffic(dt);
    this.precip.update(dt, this.target);
    this.drift.update(dt, this.target, this.viewH * 1.25, this.h, this.renderer.getPixelRatio());
    const t = now / 1000;
    for (const a of this.animators) a(t, dt);
    for (const a of this.worldAnimators) a(t);
    if (this.trailLayer) this.trailLayer.update(1 / (this.pxPerMeter() ?? 1), this.look.dayF);
    this.updateAvatar(t, dt);
    this.updateOthers(t, dt);
    this.updateDrops(t, dt);
    this.fireworks?.update(dt, this.look.dayF < 0.45 || this.view === "anim");
    if (this.street && this.walk) {
      if (this.festGroup) this.festGroup.visible = false; // 지도에서 멀리 보라고 세운 빛기둥은 거리에선 숨김
      this.street.render(this.persp, dt);
      this.openStreet(now);
      this.updateRoute();
      if (this.others.size > 0 || this.drops.size > 0 || this.bursts.length > 0 || this.routeRoot.children.length > 0) {
        // 다른 여행자·선물·길 안내선은 거리 위에 겹쳐 그림
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.autoClear = false;
        this.renderer.clearDepth();
        this.renderer.render(this.avScene, this.camera);
        this.renderer.autoClear = true;
      }
      this.onFrame?.();
      return;
    }

    const mini = this.deskLike; // 미니어처(틸트시프트로 주위 흐림)는 미니어처 보기만 — 디오라마 보기는 화면 전체를 또렷하게
    const hi = this.env.quality === "high";
    const fx = hi ? (this.env.fx === "off" ? "off" : "glow") : "off";
    const night = this.look.dayF < 0.55;
    // 밤: 창문·가로등 빛 번짐 / 낮: '은은한 빛'·'수채화'일 때 밝은 곳만 살짝 번짐
    const bloomOn = hi && (night || fx === "glow");
    this.bloom.enabled = bloomOn;
    if (bloomOn) {
      // 낮에는 아주 밝은 곳(하늘·유리·물 반짝임)만 — 장면 전체가 하얗게 뜨지 않게
      this.bloom.strength = night ? 0.22 : 0.3;
      this.bloom.radius = night ? 0.35 : 0.6;
      this.bloom.threshold = night ? 0.9 : 2.2;
    }
    this.miniPasses.forEach((p) => (p.enabled = mini));
    // 화면 효과
    const F = this.fx;
    if (F.tilt && !mini) {
      this.tiltH.enabled = true;
      this.tiltV.enabled = true;
    }
    this.fxTime.value = t;
    const day = this.look.dayF;
    this.sparkleK.value = 0.35 + 0.65 * day;
    this.cloudK.value = day > 0.3 ? 1 : 0.3;
    // 햇살 빛줄기: 해가 낮을 때(아침·노을) 가장 강하고 한낮엔 약하게, 밤엔 없음
    const rays = F.rays && hi ? Math.max(0, Math.min(1, (day - 0.2) / 0.25)) * (1 - 0.55 * Math.max(0, (this.look.sunDir.y - 0.45) / 0.55)) : 0;
    const gradeOn = F.sharp || F.grade !== "none" || rays > 0.01;
    this.grade.enabled = gradeOn;
    if (gradeOn) {
      const gu = this.grade.uniforms;
      gu.uSharp.value = F.sharp ? 1 : 0;
      gu.uGrade.value = ({ none: 0, film: 1, morning: 2, golden: 3 } as const)[F.grade];
      gu.uRays.value = rays;
      gu.uTime.value = t;
      if (rays > 0) {
        const sp = this.target.clone().addScaledVector(this.look.sunDir, 3000).project(this.camera);
        gu.uSun.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5);
      }
    }
    const fxOn = gradeOn || (F.tilt && !mini) || !!this.gtao;
    const toon = this.toon;
    this.ink.enabled = toon;
    this.ink.uniforms.uStrength.value = this.anime ? 0.38 : 0.42; // 동화풍: 연필 선처럼 옅게
    this.ink.uniforms.uSat.value = this.anime ? 1.03 : 1.04;
    if (toon) {
      syncToon(this.toonPairs);
      TOON_WATER.uTime.value = t;
    }
    this.updateRoute();
    const avOn = this.avatarRoot.visible || this.others.size > 0 || this.drops.size > 0 || this.bursts.length > 0 || this.routeRoot.children.length > 0;
    this.avPass.enabled = avOn;
    if (mini || bloomOn || toon || fxOn) this.composer.render();
    else {
      this.renderer.render(this.scene, this.camera);
      if (avOn) {
        this.renderer.autoClear = false;
        this.renderer.clearDepth();
        this.renderer.render(this.avScene, this.camera);
        this.renderer.autoClear = true;
      }
    }
    this.onFrame?.();
  }

  // ───────────────────────── 입력

  // 두 손가락 제스처: 시작할 때 손가락 사이 땅 지점을 기억하고, 그 지점이 계속 손가락 사이에 있도록
  // 확대(벌리기)·회전(비틀기)·이동(같이 끌기)을 한 번에 맞춤 — 지도 앱과 같은 느낌
  // mode: 아직 모름(0) → 확대·돌리기·옮기기(1) 또는 두 손가락 위아래 밀기 = 기울이기(2, 디오라마 보기)
  private gesture: { world: THREE.Vector3; dist: number; angle: number; az: number; h: number; my: number; elev: number; mode: 0 | 1 | 2 } | null = null;
  private fling = { vx: 0, vy: 0 };
  private vel = { vx: 0, vy: 0, t: 0 };
  private lastTap = { t: 0, x: 0, y: 0 };
  private downAt = { t: 0, x: 0, y: 0 };
  private mouseRotate = false;
  private gStart: { x: number; y: number }[] = [];
  private gBase: { x: number; y: number }[] = [];
  private gestureRaf = 0;
  private ray = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  /** 화면 좌표(clientX/Y) 아래의 땅 지점 */
  private groundAt(cx: number, cy: number): THREE.Vector3 | null {
    const r = this.renderer.domElement.getBoundingClientRect();
    tmpNdc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    this.camera.updateMatrixWorld();
    this.ray.setFromCamera(tmpNdc, this.camera);
    this.groundPlane.constant = -this.heightAt(this.target.x, this.target.z);
    return this.ray.ray.intersectPlane(this.groundPlane, new THREE.Vector3());
  }

  /** 지금 값으로 카메라를 바로 맞춤 (부드러운 따라가기 없이) */
  private syncCamera() {
    this.azGoal = this.az;
    this.viewHGoal = this.viewH;
    this.targetGoal.copy(this.target);
    this.updateCamera(0);
    this.camera.updateMatrixWorld();
  }

  private clampTarget(v: THREE.Vector3) {
    const { hw, hd } = this.extent;
    v.x = Math.max(-hw, Math.min(hw, v.x));
    v.z = Math.max(-hd, Math.min(hd, v.z));
  }

  /** 화면 한 점을 중심으로 부드럽게 확대·축소 (f < 1 확대) */
  zoomAt(cx: number, cy: number, f: number) {
    const w = this.groundAt(cx, cy);
    const h0 = this.viewHGoal;
    const h1 = this.clampH(h0 * f);
    this.viewHGoal = h1;
    if (!w) return;
    const k = h1 / h0;
    this.targetGoal.set(w.x + (this.targetGoal.x - w.x) * k, this.targetGoal.y, w.z + (this.targetGoal.z - w.z) * k);
    this.clampTarget(this.targetGoal);
  }

  /**
   * 지도 위에 얹힌 핀·이름표 층에서 시작한 손짓도 지도가 받게 함.
   * (손가락 하나가 핀 위에 닿아도 두 손가락 확대·이동이 되도록) 끌었다 놓았으면 핀이 열리지 않게 클릭을 막음
   */
  attachOverlay(el: HTMLElement) {
    if (!this.input) return () => {};
    const { down, move, up } = this.input;
    const d = (e: PointerEvent) => {
      if (e.isPrimary) this.dragged = false;
      down(e);
    };
    const click = (e: MouseEvent) => {
      if (this.dragged) {
        e.stopPropagation();
        e.preventDefault();
      }
    };
    el.addEventListener("pointerdown", d);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("click", click, true);
    return () => {
      el.removeEventListener("pointerdown", d);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("click", click, true);
    };
  }

  /** 방위 바꾸기 (도). 화면 가운데를 축으로 */
  rotateBy(deg: number) {
    this.azGoal += (deg * Math.PI) / 180;
  }

  private startGesture() {
    const [a, b] = [...this.pointers.values()];
    this.gStart = [
      { x: a.x, y: a.y },
      { x: b.x, y: b.y },
    ];
    this.baseGesture(0);
  }

  /** 지금 손가락 자리를 기준으로 잡음 (모드가 정해질 때 다시 잡아 화면이 튀지 않게) */
  private baseGesture(mode: 0 | 1 | 2) {
    const [a, b] = [...this.pointers.values()];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    this.syncCamera();
    // 손가락 사이가 하늘이면(기울인 보기) 화면 가운데를 축으로
    const world = this.groundAt(mx, my) ?? this.target.clone();
    this.gesture = { world, dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), angle: Math.atan2(b.y - a.y, b.x - a.x), az: this.az, h: this.viewH, my, elev: this.tiltElev, mode };
    this.gBase = [
      { x: a.x, y: a.y },
      { x: b.x, y: b.y },
    ];
  }

  private moveGesture() {
    const g = this.gesture;
    if (!g || this.pointers.size < 2) return;
    const [a, b] = [...this.pointers.values()];
    // 구글 지도처럼: 두 손가락을 나란히 같은 쪽 위아래로 밀면 기울이기, 벌리기·비틀기·같이 끌기는 확대·돌리기·옮기기
    if (g.mode === 0) {
      // 손가락이 충분히 움직인 뒤(한 손가락이 먼저 움직이거나 간격이 조금 흔들려도) 전체 방향으로 판단
      const [sa, sb] = this.gStart;
      const ax = a.x - sa.x, ay = a.y - sa.y, bx = b.x - sb.x, by = b.y - sb.y;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      let da = Math.atan2(b.y - a.y, b.x - a.x) - g.angle;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      const spread = Math.abs(d - g.dist);
      const moved = Math.max(Math.hypot(ax, ay), Math.hypot(bx, by));
      if (moved < 14 && spread < 14 && Math.abs(da) < 0.09) return; // 아직 모름: 조금 더 기다림
      const sy = ay + by, sx = ax + bx;
      const both = ay * by > 0 && Math.min(Math.abs(ay), Math.abs(by)) > Math.max(Math.abs(ay), Math.abs(by)) * 0.35; // 두 손가락이 같은 쪽(위·아래)으로
      const vert = Math.abs(sy) > Math.abs(sx) * 1.6; // 거의 세로로
      const notPinch = spread < Math.abs(sy) * 0.45 + 6 && Math.abs(da) < 0.16; // 벌리거나 비튼 게 아님
      this.baseGesture(both && vert && notPinch ? 2 : 1);
      return; // 기준을 새로 잡았으니 다음 움직임부터 (튀지 않게)
    }
    if (g.mode === 2) {
      const my = (a.y + b.y) / 2;
      this.tiltElev = Math.max(this.tiltMin(), Math.min(86, g.elev + (my - g.my) * 0.3)); // 위로 밀면 낮게 눕혀 멀리 봄
      this.elev = this.tiltElev;
      this.syncCamera();
      return;
    }
    const d = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    let da = Math.atan2(b.y - a.y, b.x - a.x) - g.angle;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    // 확대로 잘못 읽었어도: 벌리거나 비틀지 않고 두 손가락을 같이 위아래로 계속 밀면 기울이기로 바꿈
    {
      const [ba, bb] = this.gBase;
      const ay = a.y - ba.y, by = b.y - bb.y, sx = a.x - ba.x + (b.x - bb.x);
      if (ay * by > 0 && Math.min(Math.abs(ay), Math.abs(by)) > 26 && Math.abs(ay + by) > Math.abs(sx) * 2 && Math.abs(d - g.dist) < 18 && Math.abs(da) < 0.1) {
        this.az = g.az;
        this.viewH = g.h;
        this.syncCamera();
        this.baseGesture(2);
        return;
      }
    }
    // 조금 비튼 것은 무시 (확대만 하려다 돌아가는 것 막기), 넘으면 이어서 부드럽게
    this.az = g.az + (Math.abs(da) < 0.04 ? 0 : da - Math.sign(da) * 0.04);
    this.viewH = this.clampH((g.h * g.dist) / d);
    this.syncCamera();
    const p = this.groundAt((a.x + b.x) / 2, (a.y + b.y) / 2);
    if (p) {
      this.target.x += g.world.x - p.x;
      this.target.z += g.world.z - p.z;
      this.clampTarget(this.target);
      this.syncCamera();
    }
  }

  /** 두 손가락 움직임은 화면 한 장에 한 번만 (손가락마다 따로 오는 신호로 화면이 떨리지 않게) */
  private queueGesture() {
    if (this.gestureRaf) return;
    this.gestureRaf = requestAnimationFrame(() => {
      this.gestureRaf = 0;
      if (!this.walk) this.moveGesture();
    });
  }

  /** 북쪽 가까이(4° 안)면 딱 맞춰 줌 */
  private snapNorth() {
    const full = Math.PI * 2;
    const n = Math.round(this.azGoal / full) * full;
    if (Math.abs(this.azGoal - n) < (4 * Math.PI) / 180) this.azGoal = n;
  }

  private bindInput(cv: HTMLCanvasElement) {
    cv.addEventListener("contextmenu", (e) => e.preventDefault());
    const down = (e: PointerEvent) => {
      this.wake();
      // 새 손짓의 첫 손가락이면, 놓친 손가락 기록(뗀 신호를 못 받은 것)을 비움 → 두 손가락 확대가 꼬이지 않게
      if (e.isPrimary) {
        this.pointers.clear();
        this.gesture = null;
      }
      if (e.currentTarget === cv) cv.setPointerCapture(e.pointerId);
      this.fling.vx = this.fling.vy = 0;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.vel = { vx: 0, vy: 0, t: performance.now() };
      this.downAt = { t: performance.now(), x: e.clientX, y: e.clientY };
      // 마우스: 오른쪽 버튼이나 Shift/Ctrl을 누르고 끌면 회전
      this.mouseRotate = e.pointerType === "mouse" && (e.button === 2 || e.shiftKey || e.ctrlKey);
      if (this.pointers.size === 2) this.startGesture();
      if (this.pointers.size >= 2) this.dragged = true; // 두 손가락이면 핀 누르기로 치지 않음
    };
    const move = (e: PointerEvent) => {
      if (this.pointers.size) this.wake();
      const prev = this.pointers.get(e.pointerId);
      if (!prev) return;
      const cur = { x: e.clientX, y: e.clientY };
      this.pointers.set(e.pointerId, cur);
      if (this.pointers.size >= 2) {
        this.queueGesture();
        return;
      }
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      if (Math.hypot(cur.x - this.downAt.x, cur.y - this.downAt.y) > 10) this.dragged = true;
      if (this.walk) {
        // 걷는 중: 끌면 카메라를 둘러봄
        this.walk.camYaw -= dx * 0.006;
        this.pitchTo = null;
        this.gaze = false;
        this.walk.pitch = Math.max(this.flight ? -0.5 : -0.12, Math.min(this.flight ? 1.25 : 0.75, this.walk.pitch + dy * 0.003));
        return;
      }
      // 모든 보기: 한 손가락·왼쪽 끌기 = 옮기기. 마우스 오른쪽(또는 Shift·Ctrl) 끌기 = 돌리기 + 위아래로 기울이기
      if (this.mouseRotate) {
        this.az += dx * 0.006;
        this.azGoal = this.az;
        this.tiltElev = Math.max(this.tiltMin(), Math.min(86, this.tiltElev + dy * 0.22));
        this.elev = this.tiltElev;
        this.syncCamera();
        return;
      }
      this.pan(dx, dy);
      // 손을 뗄 때 미끄러지도록 속도 기억 (px/초, 부드럽게)
      const now = performance.now();
      const dt = Math.max(1, now - this.vel.t) / 1000;
      this.vel = { vx: this.vel.vx * 0.6 + (dx / dt) * 0.4, vy: this.vel.vy * 0.6 + (dy / dt) * 0.4, t: now };
    };
    const up = (e: PointerEvent) => {
      this.wake();
      if (!this.pointers.has(e.pointerId)) return;
      const was = this.pointers.size;
      this.pointers.delete(e.pointerId);
      if (this.walk) {
        // 걷는 중: 빈 화면을 톡 누르면 메뉴 숨기기/보이기 (끌면 둘러보기)
        const tap = was === 1 && Math.hypot(e.clientX - this.downAt.x, e.clientY - this.downAt.y) < 10 && performance.now() - this.downAt.t < 350;
        if (tap && e.type === "pointerup" && e.button <= 0 && !(e.target as Element | null)?.closest?.("button, a, input, select, label")) this.onTap?.();
        return;
      }
      if (was >= 2) {
        // 두 손가락 → 한 손가락: 남은 손가락으로 이어서 끌기
        this.gesture = null;
        cancelAnimationFrame(this.gestureRaf);
        this.gestureRaf = 0;
        if (this.pointers.size >= 2) this.startGesture();
        this.snapNorth();
        return;
      }
      if (this.mouseRotate) {
        this.mouseRotate = false;
        this.snapNorth();
        return;
      }
      this.mouseRotate = false;
      const now = performance.now();
      const moved = Math.hypot(e.clientX - this.downAt.x, e.clientY - this.downAt.y);
      if (now - this.vel.t < 80 && Math.hypot(this.vel.vx, this.vel.vy) > 250) this.fling = { vx: this.vel.vx, vy: this.vel.vy };
      // 두 번 톡톡: 그 자리 확대
      if (moved < 10 && now - this.downAt.t < 250) {
        if (now - this.lastTap.t < 320 && Math.hypot(e.clientX - this.lastTap.x, e.clientY - this.lastTap.y) < 30) {
          this.zoomAt(e.clientX, e.clientY, 0.5);
          this.lastTap.t = 0;
          clearTimeout(this.tapTimer);
        } else {
          this.lastTap = { t: now, x: e.clientX, y: e.clientY };
          // 핀·버튼이 아닌 지도 바닥을 손가락으로 톡: 메뉴 숨기기/보이기 (네이버 지도처럼)
          const onBtn = (e.target as Element | null)?.closest?.("button, a, input, select, label");
          if (e.pointerType === "touch" && !onBtn) {
            clearTimeout(this.tapTimer);
            this.tapTimer = window.setTimeout(() => this.onTap?.(), 330);
          }
        }
      }
    };
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    this.input = { down, move, up };
    cv.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.wake();
        if (this.walk) {
          this.walk.dist = Math.max(2.5, Math.min(16, this.walk.dist * Math.exp(e.deltaY * 0.0015)));
          return;
        }
        if (e.shiftKey && Math.abs(e.deltaY) > 0) {
          this.rotateBy(e.deltaY > 0 ? 8 : -8);
          return;
        }
        // 트랙패드처럼 작은 값은 조금씩, 마우스 휠은 한 칸씩
        const f = Math.min(1.25, Math.max(0.8, Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))));
        this.zoomAt(e.clientX, e.clientY, f);
      },
      { passive: false },
    );
    window.addEventListener("keyup", (e) => {
      this.walkKeys.delete(e.key.toLowerCase());
      if (e.key === " ") this.jump(false);
    });
    window.addEventListener("blur", () => {
      this.walkKeys.clear();
      this.jump(false);
    });
    // 키보드: Q/E 회전, N 북쪽 (골목 걷기 중엔 WASD·화살표 걷기, Shift 달리기, Esc 끝)
    window.addEventListener("keydown", (e) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (this.walk) {
        const k = e.key.toLowerCase();
        if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(k)) {
          this.walkKeys.add(k);
          if (k.startsWith("arrow")) e.preventDefault();
          this.wake();
        } else if (this.flight && (k === "e" || k === "q")) {
          this.walkKeys.add(k);
          this.wake();
        } else if (/^[+=\-_]$/.test(k) && !e.ctrlKey && !e.metaKey) this.setPace(k === "+" || k === "=" ? 1 : -1);
        else if (k === "f" && !e.repeat && !e.ctrlKey && !e.metaKey) this.fly();
        else if (k === " " && this.street && t?.tagName !== "BUTTON") {
          e.preventDefault();
          if (!e.repeat && !this.pick && !this.talk && !this.nearStreetDrop()) this.jump(); // 쿠폰 앞에서 Space는 줍기 (WalkPick)
        } else if (k === "escape") {
          if (!this.talk) return this.setWalk(false);
          this.endTalk();
        }
        return;
      }
      if (/^[qQeEnN]$/.test(e.key)) this.wake();
      if (e.key === "q" || e.key === "Q") this.rotateBy(-15);
      else if (e.key === "e" || e.key === "E") this.rotateBy(15);
      else if (e.key === "n" || e.key === "N") this.faceNorth();
    });
  }

  /** 손을 뗀 뒤 미끄러짐 (프레임마다) */
  private updateFling(dt: number) {
    const f = this.fling;
    if (!f.vx && !f.vy) return;
    this.pan(f.vx * dt, f.vy * dt);
    const k = Math.exp(-dt * 4.5);
    f.vx *= k;
    f.vy *= k;
    if (Math.hypot(f.vx, f.vy) < 20) f.vx = f.vy = 0;
  }

  private pan(dx: number, dy: number) {
    const wpp = this.viewH / this.h;
    const e = (this.elev * Math.PI) / 180;
    const right = new THREE.Vector3(Math.cos(this.az), 0, -Math.sin(this.az));
    const fwd = new THREE.Vector3(-Math.sin(this.az), 0, -Math.cos(this.az));
    this.targetGoal.addScaledVector(right, -dx * wpp).addScaledVector(fwd, (dy * wpp) / Math.sin(e));
    const { hw, hd } = this.extent;
    this.targetGoal.x = Math.max(-hw, Math.min(hw, this.targetGoal.x));
    this.targetGoal.z = Math.max(-hd, Math.min(hd, this.targetGoal.z));
    this.target.copy(this.targetGoal);
  }
}
