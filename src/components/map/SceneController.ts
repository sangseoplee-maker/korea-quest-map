import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { HorizontalTiltShiftShader } from "three/examples/jsm/shaders/HorizontalTiltShiftShader.js";
import { VerticalTiltShiftShader } from "three/examples/jsm/shaders/VerticalTiltShiftShader.js";
import { HueSaturationShader } from "three/examples/jsm/shaders/HueSaturationShader.js";
import { VignetteShader } from "three/examples/jsm/shaders/VignetteShader.js";
import { BrightnessContrastShader } from "three/examples/jsm/shaders/BrightnessContrastShader.js";
import { areaExtent, areaOrigin, toLocal, type AreaMeta } from "@/lib/areas";
import type { LandmarkKind } from "@/lib/places";

/** 지도에 올릴 지점 (큐레이션 관광지 + TourAPI 장소) */
export interface MapPoint {
  id: string;
  lat: number;
  lon: number;
  landmark?: LandmarkKind;
}
import type { AreaData } from "./areaData";
import { buildLandmark } from "./landmarks";

export type ViewMode = "iso" | "bird" | "anim" | "mini";
export interface SceneOptions {
  buildings: boolean;
  landmarks: boolean;
  shadows: boolean;
  speed: number;
}

interface ViewPreset {
  elev: number; // 카메라 고도각 (도)
  persp: boolean;
  fov: number;
}

const VIEWS: Record<ViewMode, ViewPreset> = {
  iso: { elev: 35.264, persp: false, fov: 0 }, // 정통 아이소메트릭
  bird: { elev: 62, persp: false, fov: 0 }, // 위에서 내려다보는 조감도
  anim: { elev: 36, persp: true, fov: 38 }, // 천천히 도는 카메라 + 움직이는 차·구름
  mini: { elev: 40, persp: true, fov: 18 }, // 망원 + 틸트시프트 = 미니어처
};

const PAL = {
  day: {
    bg: "#bfe4f7",
    desk: "#d8c39e",
    ground: "#f1ead6",
    side: "#c9b48c",
    road: "#fdfbf6",
    roadMajor: "#ffeac2",
    water: "#7cc4ea",
    green: "#a9dc9c",
    hill: "#8fcf8a",
    tints: ["#f7d6c4", "#f9e7b5", "#cfe3f2", "#d8d1f0", "#f2c9d4", "#cdebd7", "#f4dfcf", "#ebe6dc"],
    tradWall: "#f3eee2",
    tradRoof: "#4b5563",
    car: ["#ff6b6b", "#4dabf7", "#ffd43b", "#ffffff", "#69db7c"],
    hemi: [0xffffff, 0xd8c9a8, 1.15] as const,
    sun: [0xfff2dc, 1.7] as const,
  },
  night: {
    bg: "#141a33",
    desk: "#3a2f25",
    ground: "#2c3350",
    side: "#1d2238",
    road: "#5b6488",
    roadMajor: "#9a8a5e",
    water: "#203d6b",
    green: "#2c5646",
    hill: "#2b5a44",
    tints: ["#4a4f6e", "#565b7d", "#3f4b6a", "#5a5270", "#4b5a73", "#605a7a"],
    tradWall: "#8b8478",
    tradRoof: "#2a303c",
    car: ["#ffe08a", "#ff8787"],
    hemi: [0x8fa3ff, 0x2a2440, 0.55] as const,
    sun: [0x9db4ff, 0.45] as const,
  },
};

type Palette = (typeof PAL)["day"] | (typeof PAL)["night"];

const tmpV = new THREE.Vector3();

function hash(i: number) {
  let x = (i + 1) * 2654435761;
  x ^= x >>> 15;
  return (x >>> 0) / 4294967295;
}

function shapeFrom(c: number[], start: number, scale = 1, cx = 0, cz = 0): THREE.Shape | null {
  const pts: THREE.Vector2[] = [];
  for (let i = start; i + 1 < c.length; i += 2) {
    const x = cx + (c[i] - cx) * scale;
    const z = cz + (c[i + 1] - cz) * scale;
    pts.push(new THREE.Vector2(x, -z)); // shape y = -z (rotateX(-90°) 후 z가 됨)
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
    else mat?.dispose();
  });
}

interface CarPath {
  pts: number[];
  cum: number[];
  len: number;
}

export class SceneController {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 20000);
  private persp = new THREE.PerspectiveCamera(30, 1, 1, 20000);
  private camera: THREE.Camera = this.ortho;
  private composer: EffectComposer;
  private renderPass: RenderPass;
  private tiltH: ShaderPass;
  private tiltV: ShaderPass;

  private hemi = new THREE.HemisphereLight();
  private sun = new THREE.DirectionalLight();
  private world = new THREE.Group();
  private ground?: THREE.Mesh;
  private buildingsGroup = new THREE.Group();
  private landmarksGroup = new THREE.Group();
  private animGroup = new THREE.Group();
  private cars?: THREE.InstancedMesh;
  private carState: { path: number; s: number; v: number }[] = [];
  private carPaths: CarPath[] = [];
  private clouds: THREE.Mesh[] = [];

  private container: HTMLElement;
  private ro: ResizeObserver;
  private raf = 0;
  private last = performance.now();
  private w = 1;
  private h = 1;

  private view: ViewMode = "iso";
  private night = false;
  private opts: SceneOptions = { buildings: true, landmarks: true, shadows: true, speed: 1 };

  private target = new THREE.Vector3();
  private targetGoal = new THREE.Vector3();
  private az = Math.PI / 4;
  private azGoal = Math.PI / 4;
  private elev = VIEWS.iso.elev;
  private viewH = 1200;
  private viewHGoal = 1200;
  private extent = { hw: 1000, hd: 1000 };

  private meta?: AreaMeta;
  private data?: AreaData;
  private places: MapPoint[] = [];
  private anchors = new Map<string, THREE.Vector3>();
  private hills: { x: number; z: number; r: number; h: number }[] = [];

  private pointers = new Map<number, { x: number; y: number }>();
  private pinchStart = 0;
  private pinchH = 0;

  onFrame?: () => void;
  onBearing?: (deg: number) => void;

  constructor(container: HTMLElement) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const cv = this.renderer.domElement;
    cv.style.display = "block";
    cv.style.touchAction = "none";
    container.appendChild(cv);

    this.scene.add(this.hemi, this.sun, this.sun.target, this.world);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.6;
    this.world.add(this.buildingsGroup, this.landmarksGroup, this.animGroup);

    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    // 미니어처: 장난감처럼 진한 색 + 높은 대비
    const sat = new ShaderPass(HueSaturationShader);
    sat.uniforms["saturation"].value = 0.42;
    this.composer.addPass(sat);
    const bc = new ShaderPass(BrightnessContrastShader);
    bc.uniforms["brightness"].value = -0.04;
    bc.uniforms["contrast"].value = 0.16;
    this.composer.addPass(bc);
    this.tiltH = new ShaderPass(HorizontalTiltShiftShader);
    this.tiltV = new ShaderPass(VerticalTiltShiftShader);
    this.tiltH.uniforms["r"].value = 0.52;
    this.tiltV.uniforms["r"].value = 0.52;
    this.composer.addPass(this.tiltH);
    this.composer.addPass(this.tiltV);
    const vig = new ShaderPass(VignetteShader);
    vig.uniforms["offset"].value = 0.95;
    vig.uniforms["darkness"].value = 1.25;
    this.composer.addPass(vig);
    this.composer.addPass(new OutputPass());

    this.bindInput(cv);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.resize();
    this.applyLights();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  // ───────────────────────── 공개 API

  setArea(meta: AreaMeta, data: AreaData, places: MapPoint[]) {
    this.meta = meta;
    this.data = data;
    this.places = places;
    this.extent = areaExtent(meta);
    const o = areaOrigin(meta);
    this.hills = meta.hills.map((h) => {
      const [x, z] = toLocal(h.lat, h.lon, o);
      return { x, z, r: h.r, h: h.h };
    });
    this.rebuild();
    this.resetCamera(true);
  }

  setView(v: ViewMode) {
    if (v === "mini" && this.view !== "mini") this.viewHGoal = this.clampH(Math.min(this.viewHGoal, 760)); // 미니어처는 가까이
    this.view = v;
    this.camera = VIEWS[v].persp ? this.persp : this.ortho;
    this.renderPass.camera = this.camera;
    this.animGroup.visible = v === "anim";
    this.applyGroundThickness();
    this.applyBackground();
  }

  setNight(night: boolean) {
    if (night === this.night) return;
    this.night = night;
    this.applyLights();
    if (this.data) this.rebuild();
  }

  setOptions(o: Partial<SceneOptions>) {
    this.opts = { ...this.opts, ...o };
    this.buildingsGroup.visible = this.opts.buildings;
    this.landmarksGroup.visible = this.opts.landmarks;
    this.sun.castShadow = this.opts.shadows;
  }

  rotate(dir: 1 | -1) {
    this.azGoal += (dir * Math.PI) / 2;
  }

  zoomBy(f: number) {
    this.viewHGoal = this.clampH(this.viewHGoal * f);
  }

  faceNorth() {
    // 가장 가까운 '북쪽이 위' 각도로
    this.azGoal = Math.round(this.azGoal / (Math.PI * 2)) * Math.PI * 2;
  }

  resetCamera(instant = false) {
    const aspect = this.w / this.h;
    const { hw, hd } = this.extent;
    this.targetGoal.set(0, 0, 0);
    this.azGoal = Math.PI / 4;
    this.viewHGoal = this.clampH(Math.max(hd * 2, (hw * 2) / aspect) * 0.62);
    if (instant) {
      this.target.copy(this.targetGoal);
      this.az = this.azGoal;
      this.viewH = this.viewHGoal;
    }
  }

  focus(id: string) {
    const a = this.anchors.get(id);
    if (!a) return;
    this.targetGoal.set(a.x, 0, a.z);
    this.viewHGoal = this.clampH(Math.min(this.viewHGoal, 700));
  }

  /** 화면 세로에 보이는 범위(미터). 작을수록 확대된 상태 */
  get zoomMeters() {
    return this.viewH;
  }

  getAnchor(id: string) {
    return this.anchors.get(id);
  }

  /** 3D 위치 → 화면 좌표. 화면 밖이면 null */
  project(p: THREE.Vector3): { x: number; y: number } | null {
    tmpV.copy(p).project(this.camera);
    if (tmpV.z > 1 || tmpV.x < -1.2 || tmpV.x > 1.2 || tmpV.y < -1.2 || tmpV.y > 1.2) return null;
    return { x: ((tmpV.x + 1) / 2) * this.w, y: ((1 - tmpV.y) / 2) * this.h };
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    disposeTree(this.world);
    this.composer.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  // ───────────────────────── 지도 만들기

  private heightAt(x: number, z: number) {
    let y = 0;
    for (const h of this.hills) {
      const d = Math.hypot(x - h.x, z - h.z) / h.r;
      if (d < 1) y = Math.max(y, h.h * Math.cos((d * Math.PI) / 2) ** 2);
    }
    return y;
  }

  private pal(): Palette {
    return this.night ? PAL.night : PAL.day;
  }

  private clearWorld() {
    for (const g of [this.buildingsGroup, this.landmarksGroup, this.animGroup]) {
      disposeTree(g);
      g.clear();
    }
    for (const c of [...this.world.children]) {
      if (c !== this.buildingsGroup && c !== this.landmarksGroup && c !== this.animGroup) {
        disposeTree(c);
        this.world.remove(c);
      }
    }
    this.cars = undefined;
    this.clouds = [];
    this.anchors.clear();
  }

  private rebuild() {
    if (!this.meta || !this.data) return;
    this.clearWorld();
    const P = this.pal();
    const { hw, hd } = this.extent;
    const data = this.data;
    const o = areaOrigin(this.meta);

    // 받침판 (윗면 = 지면, 옆면 = 디오라마 단면)
    const side = new THREE.MeshStandardMaterial({ color: P.side, flatShading: true, roughness: 0.9 });
    const top = new THREE.MeshStandardMaterial({ color: P.ground, roughness: 0.95 });
    this.ground = new THREE.Mesh(new THREE.BoxGeometry(hw * 2, 1, hd * 2), [side, side, top, side, side, side]);
    this.ground.receiveShadow = true;
    this.world.add(this.ground);
    this.applyGroundThickness();

    // 언덕 (남산 등)
    for (const h of this.hills) {
      const prof: THREE.Vector2[] = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        prof.push(new THREE.Vector2(h.r * t, h.h * Math.cos((t * Math.PI) / 2) ** 2));
      }
      const g = new THREE.LatheGeometry(prof, 28);
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: P.hill, flatShading: true, roughness: 0.9 }));
      m.position.set(h.x, 0, h.z);
      m.receiveShadow = true;
      m.castShadow = true;
      this.world.add(m);
    }

    this.addFlat(data.w, P.water, 0.25);
    this.addFlat(data.g, P.green, 0.4);
    this.addRoads(data.r, P);

    // 랜드마크 (주변 OSM 건물은 비움)
    const clears: { x: number; z: number; r: number }[] = [];
    for (const p of this.places) {
      const [x, z] = toLocal(p.lat, p.lon, o);
      const base = this.heightAt(x, z);
      if (p.landmark) {
        const lm = buildLandmark(p.landmark, this.night);
        lm.group.position.set(x, base, z);
        this.landmarksGroup.add(lm.group);
        clears.push({ x, z, r: lm.clear });
        this.anchors.set(p.id, new THREE.Vector3(x, base + lm.height, z));
      } else {
        this.anchors.set(p.id, new THREE.Vector3(x, base + 6, z));
      }
    }

    this.addBuildings(data.b, P, clears);
    this.addAnimLayer(data.r, P);
    this.setOptions({});
    this.animGroup.visible = this.view === "anim";
    this.applyBackground();
  }

  private addFlat(polys: number[][], color: string, y: number) {
    const geos: THREE.BufferGeometry[] = [];
    for (const p of polys) {
      const s = shapeFrom(p, 0);
      if (!s) continue;
      const g = new THREE.ShapeGeometry(s);
      g.rotateX(-Math.PI / 2);
      g.translate(0, y, 0);
      geos.push(clean(g));
    }
    if (!geos.length) return;
    const merged = mergeGeometries(geos);
    geos.forEach((g) => g.dispose());
    if (!merged) return;
    const m = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
    m.receiveShadow = true;
    this.world.add(m);
  }

  private addRoads(lines: number[][], P: Palette) {
    const pos: number[] = [];
    const col: number[] = [];
    const cMin = new THREE.Color(P.road);
    const cMaj = new THREE.Color(P.roadMajor);
    const { hw, hd } = this.extent;
    for (const l of lines) {
      const w = l[0];
      const major = w >= 12;
      const c = major ? cMaj : cMin;
      const y = major ? 0.62 : 0.55;
      for (let i = 1; i + 3 < l.length; i += 2) {
        let x1 = l[i], z1 = l[i + 1], x2 = l[i + 2], z2 = l[i + 3];
        const dx = x2 - x1, dz = z2 - z1;
        const len = Math.hypot(dx, dz);
        if (len < 0.01) continue;
        const ux = dx / len, uz = dz / len;
        // 이음새가 벌어지지 않게 양끝을 반폭만큼 늘림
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
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
    m.receiveShadow = true;
    this.world.add(m);
  }

  private addBuildings(list: number[][], P: Palette, clears: { x: number; z: number; r: number }[]) {
    const normal: THREE.BufferGeometry[] = [];
    const lit: THREE.BufferGeometry[] = [];
    const trad: THREE.BufferGeometry[] = [];
    const tints = P.tints.map((t) => new THREE.Color(t));
    const white = new THREE.Color("#ffffff");
    const tradWall = new THREE.Color(P.tradWall);
    const tradRoof = new THREE.Color(P.tradRoof);

    list.forEach((b, i) => {
      const h = Math.max(3, b[0]);
      const isTrad = b[1] === 1;
      const [cx, cz] = centroid(b, 2);
      if (clears.some((c) => Math.hypot(c.x - cx, c.z - cz) < c.r)) return;
      const base = this.heightAt(cx, cz) - 0.5;
      const shape = shapeFrom(b, 2);
      if (!shape) return;

      if (isTrad) {
        const wallH = Math.min(h, 4.5);
        const wg = new THREE.ExtrudeGeometry(shape, { depth: wallH, bevelEnabled: false });
        wg.rotateX(-Math.PI / 2);
        wg.translate(0, base, 0);
        const cw = clean(wg);
        paint(cw, tradWall, tradWall);
        trad.push(cw);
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
          trad.push(cr);
        }
        return;
      }

      const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      g.translate(0, base, 0);
      const c = clean(g);
      const tint = tints[Math.floor(hash(i) * tints.length)];
      paint(c, tint, this.night ? tint.clone().multiplyScalar(0.8) : tint.clone().lerp(white, 0.45));
      if (this.night && hash(i * 7 + 3) < 0.22) lit.push(c);
      else normal.push(c);
    });

    const addMerged = (geos: THREE.BufferGeometry[], m: THREE.Material) => {
      if (!geos.length) return;
      const merged = mergeGeometries(geos);
      geos.forEach((g) => g.dispose());
      if (!merged) return;
      const mesh = new THREE.Mesh(merged, m);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.buildingsGroup.add(mesh);
    };
    addMerged(normal, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 }));
    addMerged(lit, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, emissive: "#ffcf7a", emissiveIntensity: 0.35 }));
    addMerged(trad, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }));
  }

  /** 애니메이션 뷰 전용: 도로를 달리는 차, 떠가는 구름 */
  private addAnimLayer(lines: number[][], P: Palette) {
    this.carPaths = [];
    for (const l of lines) {
      if (l[0] < 9 || l.length < 5) continue;
      const pts = l.slice(1);
      const cum = [0];
      for (let i = 2; i + 1 < pts.length; i += 2) cum.push(cum[cum.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
      const len = cum[cum.length - 1];
      if (len > 120) this.carPaths.push({ pts, cum, len });
    }
    const n = Math.min(70, this.carPaths.length * 3);
    if (n > 0) {
      const geo = new THREE.BoxGeometry(4.2, 2.4, 8);
      this.cars = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true }), n);
      this.cars.castShadow = true;
      const colors = P.car.map((c) => new THREE.Color(c));
      this.carState = [];
      for (let i = 0; i < n; i++) {
        const path = i % this.carPaths.length;
        this.carState.push({ path, s: hash(i * 13) * this.carPaths[path].len, v: (9 + hash(i * 5) * 7) * (hash(i * 3) < 0.5 ? 1 : -1) });
        this.cars.setColorAt(i, colors[i % colors.length]);
      }
      this.animGroup.add(this.cars);
    }
    const cloudMat = new THREE.MeshStandardMaterial({ color: this.night ? "#6c7398" : "#ffffff", flatShading: true, transparent: true, opacity: 0.92 });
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

  private updateAnim(dt: number) {
    const sp = this.opts.speed;
    if (this.cars) {
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const up = new THREE.Vector3(0, 1, 0);
      const pos = new THREE.Vector3();
      const one = new THREE.Vector3(1, 1, 1);
      this.carState.forEach((c, i) => {
        const p = this.carPaths[c.path];
        c.s = (c.s + c.v * dt * sp * 3 + p.len) % p.len;
        let k = 1;
        while (k < p.cum.length - 1 && p.cum[k] < c.s) k++;
        const a = p.cum[k - 1], b = p.cum[k];
        const t = b > a ? (c.s - a) / (b - a) : 0;
        const x1 = p.pts[(k - 1) * 2], z1 = p.pts[(k - 1) * 2 + 1], x2 = p.pts[k * 2], z2 = p.pts[k * 2 + 1];
        const ang = Math.atan2(x2 - x1, z2 - z1);
        const off = c.v > 0 ? 2.5 : -2.5; // 차선
        const x = x1 + (x2 - x1) * t + Math.cos(ang) * off;
        const z = z1 + (z2 - z1) * t - Math.sin(ang) * off;
        pos.set(x, 1.9 + this.heightAt(x, z), z);
        q.setFromAxisAngle(up, ang);
        m.compose(pos, q, one);
        this.cars!.setMatrixAt(i, m);
      });
      this.cars.instanceMatrix.needsUpdate = true;
    }
    const { hw } = this.extent;
    for (const c of this.clouds) {
      c.position.x += dt * 14 * sp;
      if (c.position.x > hw + 200) c.position.x = -hw - 200;
    }
  }

  // ───────────────────────── 카메라·렌더링

  private clampH(h: number) {
    const { hw, hd } = this.extent;
    return Math.max(110, Math.min(Math.max(hw, hd) * 2.8, h));
  }

  private applyGroundThickness() {
    if (!this.ground) return;
    const t = this.view === "mini" ? 70 : 18;
    this.ground.scale.y = t;
    this.ground.position.y = -t / 2;
  }

  private applyBackground() {
    const P = this.pal();
    this.scene.background = new THREE.Color(this.view === "mini" ? P.desk : P.bg);
  }

  private applyLights() {
    const P = this.pal();
    this.hemi.color.set(P.hemi[0]);
    this.hemi.groundColor.set(P.hemi[1]);
    this.hemi.intensity = P.hemi[2];
    this.sun.color.set(P.sun[0]);
    this.sun.intensity = P.sun[1];
    this.applyBackground();
  }

  private resize() {
    const r = this.container.getBoundingClientRect();
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    this.renderer.setSize(this.w, this.h);
    this.composer.setSize(this.w, this.h);
    this.tiltH.uniforms["h"].value = 2.4 / this.w;
    this.tiltV.uniforms["v"].value = 2.4 / this.h;
  }

  private updateCamera(dt: number) {
    const k = 1 - Math.pow(0.0015, dt); // 부드럽게 따라가기
    if (this.view === "anim") this.azGoal += dt * 0.07 * this.opts.speed;
    this.az += (this.azGoal - this.az) * k;
    this.viewH += (this.viewHGoal - this.viewH) * k;
    this.target.lerp(this.targetGoal, k);
    this.elev += (VIEWS[this.view].elev - this.elev) * k;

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
      this.persp.far = dist * 6;
      this.persp.updateProjectionMatrix();
    }
    this.camera.position.copy(this.target).addScaledVector(dir, dist);
    this.camera.lookAt(this.target);

    // 해: 남동쪽 위에서 비춤, 그림자 범위는 화면에 맞춤
    this.sun.position.copy(this.target).add(new THREE.Vector3(500, 1100, 650));
    this.sun.target.position.copy(this.target);
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    const half = Math.min(1600, this.viewH * 0.85);
    sc.left = -half;
    sc.right = half;
    sc.top = half;
    sc.bottom = -half;
    sc.near = 10;
    sc.far = 3500;
    sc.updateProjectionMatrix();

    // 화면에서 북쪽이 가리키는 방향(시계방향 각도)
    this.onBearing?.((this.az * 180) / Math.PI);
  }

  private loop(now: number) {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.updateCamera(dt);
    if (this.view === "anim") this.updateAnim(dt);
    if (this.view === "mini") this.composer.render();
    else this.renderer.render(this.scene, this.camera);
    this.onFrame?.();
  }

  // ───────────────────────── 입력

  private bindInput(cv: HTMLCanvasElement) {
    cv.addEventListener("pointerdown", (e) => {
      cv.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
        this.pinchH = this.viewHGoal;
      }
    });
    cv.addEventListener("pointermove", (e) => {
      const prev = this.pointers.get(e.pointerId);
      if (!prev) return;
      const cur = { x: e.clientX, y: e.clientY };
      this.pointers.set(e.pointerId, cur);
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinchStart > 0) this.viewHGoal = this.viewH = this.clampH((this.pinchH * this.pinchStart) / d);
        return;
      }
      this.pan(cur.x - prev.x, cur.y - prev.y);
    });
    const up = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.pinchStart = 0;
    };
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        this.zoomBy(e.deltaY > 0 ? 1.12 : 1 / 1.12);
      },
      { passive: false },
    );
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
