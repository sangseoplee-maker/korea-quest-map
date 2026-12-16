/**
 * 롯데월드타워 실물 크기 모형 (단위 m, 원점 = 장소 핀 37.51255·127.10266, 북쪽 = -z)
 *
 * 모양은 블렌더(bpy)로 지은 `public/models/lotte-tower.glb` (`scripts/blender/lotte_tower.py`):
 *  OSM 바닥 윤곽(북북동·남남서 둥근 모서리, 서북서·동남동 모서리 이음선 홈), 관광공사 사진 실루엣대로 붓끝처럼 좁아짐,
 *  520m부터 두 쪽으로 갈라진 꼭대기, 505m 위 크림빛 격자 왕관, 피난·설비층 루버 띠.
 * glb 재질 이름(LWT_*)마다 여기서 우리 재질로 바꿈: 은빛 푸른 유리 + 흰 세로살(1.5m)·층 줄(4.2m),
 *  밤엔 켜진 창문만 약하게, 왕관은 격자 무늬(알파)로 속이 비쳐 보임.
 * glb는 처음 쓸 때 한 번 받아 둠(받는 동안은 빈 그룹 + 보이지 않는 크기 상자 → 다 받으면 ready).
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";
export const LWT_H = 554.5;

type Part = { mat: string; geo: THREE.BufferGeometry };
let parts: Part[] | null = null;
let pending: Promise<Part[]> | null = null;

function load(): Promise<Part[]> {
  pending ??= new GLTFLoader()
    .loadAsync(`${BASE}/models/lotte-tower.glb?v=${VER}`)
    .then((gltf) => {
      const out: Part[] = [];
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        const q = Array.isArray(m.material) ? m.material[0] : m.material;
        out.push({ mat: q.name, geo: m.geometry.clone().applyMatrix4(m.matrixWorld) });
      });
      parts = out;
      return out;
    })
    .catch((e) => {
      pending = null;
      throw e;
    });
  return pending;
}

function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** 유리 한 장 = 가로 6m(세로살 4칸) × 2개 층 (glb UV: u = 둘레 m / 6, v = 높이 m / 8.4) */
const COLS = 4, FLOORS = 2;
type Tex = { glass: THREE.CanvasTexture; lit: THREE.CanvasTexture; louver: THREE.CanvasTexture; lattice: THREE.CanvasTexture; skyDay: THREE.CanvasTexture; skyNight: THREE.CanvasTexture };
let texCache: Tex | null = null;
/** 유리가 비출 하늘 (등장방형: 위 = 하늘 꼭대기, 가운데 = 지평선, 아래 = 땅) — 디오라마 창처럼 주변 반사가 없는 곳에서도 은빛 유리로 */
function skyTex(zenith: string, horizon: string, ground: string) {
  const t = canvasTex(64, 128, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, zenith);
    g.addColorStop(0.46, horizon);
    g.addColorStop(0.5, horizon);
    g.addColorStop(0.54, ground);
    g.addColorStop(1, ground);
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 128);
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.anisotropy = 1;
  return t;
}
function textures() {
  if (texCache) return texCache;
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const W = 256, Hh = 256, cw = W / COLS, fh = Hh / FLOORS;
  const glass = canvasTex(W, Hh, (x) => {
    for (let j = 0; j < FLOORS; j++)
      for (let i = 0; i < COLS; i++) {
        // 판마다 하늘 비침이 조금씩 다른 은빛 푸른 유리 (위가 밝음)
        const k = 0.92 + rnd() * 0.14;
        const g = x.createLinearGradient(0, j * fh, 0, (j + 1) * fh);
        g.addColorStop(0, `rgb(${Math.round(150 * k)},${Math.round(184 * k)},${Math.round(214 * k)})`);
        g.addColorStop(1, `rgb(${Math.round(92 * k)},${Math.round(128 * k)},${Math.round(168 * k)})`);
        x.fillStyle = g;
        x.fillRect(i * cw, j * fh, cw, fh);
      }
    // 층 줄(스팬드럴) + 흰 세로살
    x.fillStyle = "#c9d3da";
    for (let j = 0; j < FLOORS; j++) x.fillRect(0, j * fh, W, 7);
    x.fillStyle = "#f2f5f7";
    for (let i = 0; i < COLS; i++) x.fillRect(i * cw, 0, 6, Hh);
  });
  // 밤: 켜진 창만 (나머지는 검정 → 발광 없음)
  const lit = canvasTex(W, Hh, (x) => {
    x.fillStyle = "#000";
    x.fillRect(0, 0, W, Hh);
    for (let j = 0; j < FLOORS; j++)
      for (let i = 0; i < COLS; i++)
        if (rnd() < 0.3) {
          x.fillStyle = rnd() < 0.7 ? "#ffd9a3" : "#e8f0ff";
          x.globalAlpha = 0.45 + rnd() * 0.55;
          x.fillRect(i * cw + 6, j * fh + 9, cw - 8, fh - 14);
          x.globalAlpha = 1;
        }
  });
  // 설비층 루버: 짙은 회색 가로 날개
  const louver = canvasTex(128, 128, (x) => {
    x.fillStyle = "#77818a";
    x.fillRect(0, 0, 128, 128);
    x.fillStyle = "#525c65";
    for (let y = 0; y < 128; y += 8) x.fillRect(0, y, 128, 3);
    x.fillStyle = "#c7ced3";
    for (let i = 0; i < COLS; i++) x.fillRect((i * 128) / COLS, 0, 3, 128);
  });
  // 왕관 격자 (알파): 세로살 + 층마다 굵은 가로 띠, 사이는 비어 속이 보임
  const lattice = canvasTex(W, Hh, (x) => {
    x.fillStyle = "#000";
    x.fillRect(0, 0, W, Hh);
    x.fillStyle = "#fff";
    for (let i = 0; i < COLS * 2; i++) x.fillRect((i * W) / (COLS * 2), 0, 9, Hh);
    for (let j = 0; j < FLOORS * 2; j++) x.fillRect(0, (j * Hh) / (FLOORS * 2), W, 14);
  });
  lattice.colorSpace = THREE.NoColorSpace;
  const skyDay = skyTex("#6f9fd6", "#e4edf4", "#7d8489");
  const skyNight = skyTex("#0a1226", "#26324a", "#0c0f14");
  texCache = { glass, lit, louver, lattice, skyDay, skyNight };
  return texCache;
}

function materials(night: boolean): Record<string, THREE.Material> {
  const T = textures();
  const S = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const glow = (c: string, k: number) => (night ? { emissive: new THREE.Color(c), emissiveIntensity: k } : {});
  const envMap = night ? T.skyNight : T.skyDay;
  return {
    LWT_Glass: S({ color: "#ffffff", map: T.glass, envMap, metalness: 0.6, roughness: 0.14, ...(night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: T.lit, emissiveIntensity: 0.55 } : {}) }),
    LWT_Louver: S({ color: "#ffffff", map: T.louver, envMap, metalness: 0.15, roughness: 0.5 }),
    LWT_SeamFin: S({ color: "#e9edf0", envMap, metalness: 0.35, roughness: 0.3, ...glow("#dfe9f5", 0.25) }),
    LWT_SeamBack: S({ color: "#2e3b48", metalness: 0.4, roughness: 0.3 }),
    LWT_Crown: S({ color: "#efe6d3", alphaMap: T.lattice, alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0.25, roughness: 0.4, ...glow("#fff1d6", 0.45) }),
    LWT_Frame: S({ color: "#f1e9d8", metalness: 0.25, roughness: 0.38, ...glow("#fff1d6", 0.5) }),
    LWT_Core: S({ color: "#b7c6d0", envMap, metalness: 0.45, roughness: 0.2, ...glow("#ffe6bd", 0.3) }),
    LWT_Roof: S({ color: "#8a9096", roughness: 0.75 }),
  };
}

function addParts(g: THREE.Group, list: Part[], night: boolean) {
  const mats = materials(night);
  for (const p of list) {
    const m = new THREE.Mesh(p.geo.clone(), mats[p.mat] ?? mats.LWT_Glass);
    m.castShadow = p.mat !== "LWT_Core";
    m.receiveShadow = true;
    g.add(m);
  }
}

/**
 * 롯데월드타워 그룹. glb를 이미 받았으면 바로 채우고(ready 없음), 아니면 받은 뒤 채움(ready).
 * 받는 동안 보이지 않는 크기 상자를 넣어 둠 — 모형 둘레·높이(핀 자리, 디오라마 창 카메라)를 재는 곳이 바로 쓸 수 있게
 */
export function buildLotteTower(night: boolean): { group: THREE.Group; ready?: Promise<void> } {
  const g = new THREE.Group();
  g.name = "lotteWorldTower";
  const box = new THREE.Mesh(new THREE.BoxGeometry(88, LWT_H, 84).translate(0, LWT_H / 2, 0), new THREE.MeshBasicMaterial());
  box.visible = false;
  box.castShadow = box.receiveShadow = false;
  g.add(box);
  if (parts) {
    addParts(g, parts, night);
    return { group: g };
  }
  const ready = load()
    .then((list) => addParts(g, list, night))
    .catch(() => undefined);
  return { group: g, ready };
}
