/**
 * 블렌더로 지은 glb 모형 불러오기 (scripts/blender/*.py → public/models/*.glb)
 *
 * glb는 모양(조각마다 재질 이름)만 쓰고, 재질은 부르는 쪽이 이름마다 제 three.js 재질로 바꿔 씀.
 * 파일마다 처음 쓸 때 한 번 받아 조각(재질 이름·노드 이름·월드 좌표로 옮긴 geometry)을 캐시해 둠.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const VER = process.env.NEXT_PUBLIC_BUILD_ID || "";

/** mat = glb 재질 이름, node = 맨 위 노드(블렌더 오브젝트) 이름 */
export type GlbPart = { mat: string; node: string; geo: THREE.BufferGeometry };

const cache = new Map<string, GlbPart[]>();
const pending = new Map<string, Promise<GlbPart[]>>();

export function glbCached(file: string): GlbPart[] | null {
  return cache.get(file) ?? null;
}

export function loadGlb(file: string): Promise<GlbPart[]> {
  let p = pending.get(file);
  if (p) return p;
  p = new GLTFLoader()
    .loadAsync(`${BASE}/models/${file}?v=${VER}`)
    .then((gltf) => {
      const out: GlbPart[] = [];
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        let top: THREE.Object3D = m;
        while (top.parent && top.parent !== gltf.scene) top = top.parent;
        const q = Array.isArray(m.material) ? m.material[0] : m.material;
        out.push({ mat: q.name, node: top.name, geo: m.geometry.clone().applyMatrix4(m.matrixWorld) });
      });
      cache.set(file, out);
      return out;
    })
    .catch((e) => {
      pending.delete(file);
      throw e;
    });
  pending.set(file, p);
  return p;
}

/**
 * 그룹을 glb 조각으로 채움: 이미 받았으면 바로 채우고 undefined, 아니면 받은 뒤 채우는 promise(ready).
 * 받는 동안 그룹에 보이지 않는 크기 상자(bounds: [너비, 높이, 깊이], 바닥 y=0)를 넣어 둠 — 둘레·높이를 재는 곳이 바로 쓸 수 있게
 */
export function fillFromGlb(g: THREE.Group, file: string, bounds: [number, number, number], add: (parts: GlbPart[]) => void): Promise<void> | undefined {
  const [w, h, d] = bounds;
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), new THREE.MeshBasicMaterial());
  box.visible = false;
  box.castShadow = box.receiveShadow = false;
  g.add(box);
  const have = glbCached(file);
  if (have) {
    add(have);
    return undefined;
  }
  return loadGlb(file)
    .then(add)
    .catch(() => undefined);
}

export function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, flipY = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = flipY;
  return t;
}

/** 유리가 비출 하늘 (등장방형: 위 = 하늘 꼭대기, 가운데 = 지평선, 아래 = 땅) — 디오라마 창처럼 주변 반사가 없는 곳에서도 은빛 유리로 */
/** 밤에 유리·금속 외벽에 비치는 하늘: 도시 불빛에 물든 짙은 파랑 (까만 하늘을 비추면 유리 건물이 통째로 까맣게 보임) */
export const nightSky = () => skyTex("#26396a", "#7f8fb8", "#565a66");
export function skyTex(zenith: string, horizon: string, ground: string) {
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
