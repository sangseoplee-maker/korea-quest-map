// 벙커 연대기 — 3D 벙커 단면 모형 (인형의 집처럼 앞면을 잘라 보여 줌)
// 웹툰 배경 느낌: 툰 셰이딩 + 검은 잉크 외곽선 + 웹툰풍 인물 스프라이트
import * as THREE from "three";
import { spriteSVG, svgUrl, voidSVG, type Pose } from "./portrait";
import type { CharId } from "./data";
import type { G, Plan } from "./state";

export type SceneMode = "title" | "morning" | "day" | "acting" | "evening" | "night";
type Room = "airlock" | "stairs" | "work" | "bed" | "living" | "storage" | "gen" | "grow" | "outside";

const FLOOR_Y = [0, -3.8, -7.6, -11.4]; // 0 = 지상, 1~3 = 지하 1~3층 바닥
const ROOM_H = 3.2;
const D = 3.6; // 방 깊이 반
const STAIR_X = -4.8;
const ROOMS: Record<Room, { f: number; x0: number; x1: number }> = {
  outside: { f: 0, x0: -13, x1: 13 },
  airlock: { f: 1, x0: -12, x1: -6 },
  stairs: { f: 1, x0: -6, x1: -3.6 },
  work: { f: 1, x0: -3.6, x1: 12 },
  bed: { f: 2, x0: -12, x1: -6 },
  living: { f: 2, x0: -3.6, x1: 12 },
  storage: { f: 3, x0: -12, x1: -6 },
  gen: { f: 3, x0: -3.6, x1: 4 },
  grow: { f: 3, x0: 4, x1: 12 },
};

const INK = 0x1a1515;

function gradientMap(): THREE.DataTexture {
  const t = new THREE.DataTexture(new Uint8Array([70, 150, 230, 255]), 4, 1, THREE.RedFormat);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}

interface Actor {
  id: CharId;
  sp: THREE.Sprite;
  tex: Partial<Record<Pose, THREE.Texture>>;
  pos: THREE.Vector3;
  path: THREE.Vector3[];
  pose: "stand" | "work" | "sleep";
  hidden: boolean;
  hideAtEnd: boolean;
  walkT: number;
  bubble?: { el: HTMLDivElement; until: number };
  slot: number;
}

export class BunkerScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private root: HTMLElement;
  private overlay: HTMLDivElement;
  private grad = gradientMap();
  private mats = new Map<string, THREE.Material>();
  private lineMat = new THREE.LineBasicMaterial({ color: INK });
  private dyn = new THREE.Group();
  private actors = new Map<CharId, Actor>();
  private voids: { sp: THREE.Sprite; x: number; z: number; v: number; ph: number }[] = [];
  private voidTex: THREE.Texture[] = [];
  private roomLights: THREE.PointLight[] = [];
  private emerg: THREE.PointLight[] = [];
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private spores: THREE.Points;
  private sky = new THREE.Color("#c9c2b4");
  private raf = 0;
  private last = 0;
  private mode: SceneMode = "title";
  private dark = false;
  private dynKey = "";
  private target = new THREE.Vector3(0, -5.8, 0);
  private camT = new THREE.Vector3(0, -5.8, 0);
  private dist = 42;
  private distT = 42;
  private ro: ResizeObserver;
  private ray = new THREE.Raycaster();
  onPick?: (id: CharId) => void;
  private disposed = false;
  private inset = { x: 0, y: 0 };
  private focusOn: "all" | 1 | 2 | 3 = "all";
  private topPx = 0;

  constructor(root: HTMLElement) {
    this.root = root;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    root.appendChild(this.renderer.domElement);
    this.overlay = document.createElement("div");
    this.overlay.className = "bk-bubbles";
    root.appendChild(this.overlay);
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.5, 600);
    this.scene.background = this.sky;
    this.scene.fog = new THREE.Fog(this.sky, 60, 140);
    this.hemi = new THREE.HemisphereLight(0xfff3e0, 0x4a4038, 1.2);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff0d8, 1.6);
    this.sun.position.set(-12, 30, 22);
    this.scene.add(this.sun);
    this.build();
    this.scene.add(this.dyn);
    this.spores = this.makeSpores();
    this.scene.add(this.spores);
    for (let i = 0; i < 2; i++) {
      const tex = this.loadTex(voidSVG(i), 96, 240);
      this.voidTex.push(tex);
    }
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(root);
    this.resize();
    this.renderer.domElement.addEventListener("pointerdown", this.onDown);
    this.renderer.domElement.addEventListener("wheel", this.onWheel, { passive: false });
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  /* ---------- 재료 ---------- */
  private mat(color: string | number, opt: { emissive?: string; side?: THREE.Side; map?: THREE.Texture; flat?: boolean } = {}): THREE.Material {
    const key = `${color}|${opt.emissive || ""}|${opt.side || 0}|${opt.map ? opt.map.uuid : ""}|${opt.flat ? 1 : 0}`;
    let m = this.mats.get(key);
    if (!m) {
      if (opt.flat) m = new THREE.MeshBasicMaterial({ color, map: opt.map || null, side: opt.side || THREE.FrontSide });
      else m = new THREE.MeshToonMaterial({ color, gradientMap: this.grad, emissive: opt.emissive ? new THREE.Color(opt.emissive) : new THREE.Color(0), side: opt.side || THREE.FrontSide, map: opt.map || null });
      this.mats.set(key, m);
    }
    return m;
  }
  private ink(mesh: THREE.Mesh, angle = 30) {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, angle), this.lineMat);
    mesh.add(e);
    return mesh;
  }
  private box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, parent: THREE.Object3D = this.scene, ink = true): THREE.Mesh {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.mat(color));
    m.position.set(x, y + h / 2, z);
    if (ink) this.ink(m);
    parent.add(m);
    return m;
  }
  private cyl(r: number, h: number, color: string, x: number, y: number, z: number, parent: THREE.Object3D = this.scene, seg = 12, ink = true): THREE.Mesh {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), this.mat(color));
    m.position.set(x, y + h / 2, z);
    if (ink) this.ink(m, 40);
    parent.add(m);
    return m;
  }
  private canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const c = cv.getContext("2d") as CanvasRenderingContext2D;
    draw(c);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  private loadTex(svg: string, w: number, h: number): THREE.Texture {
    const cv = document.createElement("canvas");
    cv.width = w * 2; cv.height = h * 2;
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    const img = new Image();
    img.onload = () => {
      const c = cv.getContext("2d");
      if (!c) return;
      c.clearRect(0, 0, cv.width, cv.height);
      c.drawImage(img, 0, 0, cv.width, cv.height);
      t.needsUpdate = true;
    };
    img.src = svgUrl(svg);
    return t;
  }

  /* ---------- 정적 모형 ---------- */
  private build() {
    const S = this.scene;
    // 땅의 단면 (지층)
    const earthTex = this.canvasTex(512, 512, (c) => {
      const bands = ["#6b5443", "#5c4636", "#735a45", "#4f3b2e", "#5e4838", "#46352a"];
      for (let i = 0; i < 16; i++) { c.fillStyle = bands[i % bands.length]; c.fillRect(0, i * 32, 512, 34); }
      c.strokeStyle = "rgba(20,12,8,.5)"; c.lineWidth = 2;
      for (let i = 1; i < 16; i++) { c.beginPath(); c.moveTo(0, i * 32); for (let x = 0; x <= 512; x += 32) c.lineTo(x, i * 32 + Math.sin(x * 0.05 + i) * 4); c.stroke(); }
      for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(${i % 2 ? "230,210,180" : "30,20,14"},.35)`; c.beginPath(); c.ellipse(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 6, 1.5 + Math.random() * 3, Math.random() * 3, 0, 7); c.fill(); }
      c.fillStyle = "rgba(0,0,0,.18)";
      for (let y = 0; y < 512; y += 6) for (let x = (y / 6) % 2 ? 3 : 0; x < 512; x += 6) { c.beginPath(); c.arc(x, y, 1.1, 0, 7); c.fill(); }
    });
    earthTex.wrapS = earthTex.wrapT = THREE.RepeatWrapping;
    earthTex.repeat.set(1 / 12, 1 / 12);
    const shape = new THREE.Shape();
    shape.moveTo(-60, -40); shape.lineTo(60, -40); shape.lineTo(60, 0); shape.lineTo(-60, 0); shape.lineTo(-60, -40);
    for (let f = 1; f <= 3; f++) {
      const y0 = FLOOR_Y[f], y1 = y0 + ROOM_H;
      const h = new THREE.Path();
      h.moveTo(-12.4, y0 - 0.1); h.lineTo(12.4, y0 - 0.1); h.lineTo(12.4, y1 + 0.1); h.lineTo(-12.4, y1 + 0.1); h.lineTo(-12.4, y0 - 0.1);
      shape.holes.push(h);
    }
    const earth = new THREE.Mesh(new THREE.ShapeGeometry(shape), this.mat("#ffffff", { map: earthTex }));
    earth.position.z = D + 0.02;
    S.add(earth);
    // 콘크리트 테두리 (층 사이 슬래브 단면)
    for (let f = 1; f <= 3; f++) {
      const y0 = FLOOR_Y[f];
      this.box(25.2, 0.6, 0.3, "#9a958c", 0, y0 - 0.6, D - 0.1);
      if (f === 1) this.box(25.2, 0.6, 0.3, "#9a958c", 0, y0 + ROOM_H, D - 0.1);
      this.box(0.6, ROOM_H, 0.3, "#9a958c", -12.7, y0, D - 0.1);
      this.box(0.6, ROOM_H, 0.3, "#9a958c", 12.7, y0, D - 0.1);
    }
    // 방: 바닥·뒷벽·천장
    const wallCol: Record<Room, string> = { outside: "#000", airlock: "#8d9497", stairs: "#a39d92", work: "#b9a98e", bed: "#a7b4b9", living: "#d8c6a6", storage: "#9c9488", gen: "#8f938c", grow: "#a9bba0" };
    const floorCol: Record<Room, string> = { outside: "#000", airlock: "#5d6366", stairs: "#6e675d", work: "#6f5b45", bed: "#6c5a4b", living: "#8a6a4c", storage: "#5f5a52", gen: "#55595a", grow: "#5d6a55" };
    for (const k of Object.keys(ROOMS) as Room[]) {
      if (k === "outside") continue;
      const r = ROOMS[k];
      const y = FLOOR_Y[r.f];
      const w = r.x1 - r.x0, cx = (r.x0 + r.x1) / 2;
      this.box(w, 0.15, D * 2, floorCol[k], cx, y - 0.15, 0, S, false);
      const back = this.box(w, ROOM_H, 0.3, wallCol[k], cx, y, -D - 0.15, S);
      back.renderOrder = 0;
      this.box(w, 0.25, D * 2, "#7a756c", cx, y + ROOM_H - 0.25, 0, S, false);
      // 벽 아래 걸레받이 + 웹툰 배경 같은 벽 줄무늬
      this.box(w, 0.25, 0.1, "#3e3a35", cx, y, -D + 0.02, S, false);
    }
    // 칸막이 (문 구멍 포함)
    const parts = [-6, -3.6, 4];
    for (let f = 1; f <= 3; f++) {
      for (const x of parts) {
        if (x === 4 && f !== 3) continue;
        const y = FLOOR_Y[f];
        this.box(0.3, ROOM_H, 2.2, "#8a857b", x, y, -D + 1.1);
        this.box(0.3, ROOM_H, 1.6, "#8a857b", x, y, D - 0.8);
        this.box(0.3, 0.8, 3.2, "#8a857b", x, y + ROOM_H - 0.8, 0.2);
      }
      this.box(0.3, ROOM_H, D * 2, "#7d786f", -12.15, FLOOR_Y[f], 0);
      this.box(0.3, ROOM_H, D * 2, "#7d786f", 12.15, FLOOR_Y[f], 0);
    }
    // 계단 (각 층 사이)
    for (let f = 1; f <= 2; f++) {
      const top = FLOOR_Y[f], bot = FLOOR_Y[f + 1];
      for (let i = 0; i < 9; i++) {
        const t = i / 9;
        this.box(2.2, 0.22, 0.9, "#7b7369", STAIR_X, bot + (top - bot) * t, -2.4 + t * 1.6);
      }
      // 슬래브에 계단 구멍처럼 보이게 하는 어두운 띠
      this.box(2.3, 0.62, 2.6, "#2b2622", STAIR_X, top - 0.62, -2.0, this.scene, false);
    }
    // 에어락 사다리 → 지상 해치
    for (let i = 0; i < 9; i++) this.box(1.0, 0.08, 0.1, "#c8c2b6", -10.5, FLOOR_Y[1] + 0.4 + i * 0.4, -D + 0.5);
    this.box(0.08, 3.8, 0.1, "#c8c2b6", -11.0, FLOOR_Y[1], -D + 0.5);
    this.box(0.08, 3.8, 0.1, "#c8c2b6", -10.0, FLOOR_Y[1], -D + 0.5);
    // 금고문 (에어락 → 계단실)
    const vault = this.cyl(1.25, 0.35, "#7d8790", -6.35, FLOOR_Y[1] + 1.4, 0.6, S, 24);
    vault.rotation.z = Math.PI / 2;
    this.cyl(0.35, 0.5, "#c9b27a", -6.55, FLOOR_Y[1] + 1.5, 0.6, S, 12).rotation.z = Math.PI / 2;
    // 작업실
    this.box(4.6, 1.0, 1.4, "#7a5a3c", 3.5, FLOOR_Y[1], -2.6);
    this.box(4.8, 0.12, 1.5, "#a88052", 3.5, FLOOR_Y[1] + 1.0, -2.6);
    this.box(5.0, 1.6, 0.1, "#55524c", 3.5, FLOOR_Y[1] + 1.4, -D + 0.08);
    for (let i = 0; i < 6; i++) this.box(0.12, 0.6, 0.08, ["#c33", "#ddd", "#e7b23a"][i % 3], 1.6 + i * 0.7, FLOOR_Y[1] + 1.7, -D + 0.18);
    this.box(1.2, 1.8, 1.0, "#5f6a72", -1.8, FLOOR_Y[1], -2.8);
    this.box(1.6, 0.9, 1.2, "#8b7a5a", 9.5, FLOOR_Y[1], -2.6);
    // 침실 (2층 침대 2개)
    for (const bx of [-10.4, -7.6]) {
      this.box(2.2, 0.5, 1.2, "#5a4a3c", bx, FLOOR_Y[2], -2.6);
      this.box(2.1, 0.25, 1.1, "#d9d2c3", bx, FLOOR_Y[2] + 0.5, -2.6);
      this.box(2.2, 0.15, 1.2, "#5a4a3c", bx, FLOOR_Y[2] + 1.7, -2.6);
      this.box(2.1, 0.25, 1.1, "#c7b8d8", bx, FLOOR_Y[2] + 1.85, -2.6);
      for (const ex of [-1.05, 1.05]) this.box(0.12, 2.4, 0.12, "#3f342b", bx + ex, FLOOR_Y[2], -2.0);
    }
    // 거실·식당
    this.box(3.6, 0.12, 1.8, "#9a6b3f", 4.5, FLOOR_Y[2] + 0.9, -0.6);
    for (const lx of [-1.6, 1.6]) for (const lz of [-0.7, 0.7]) this.box(0.12, 0.9, 0.12, "#5c3e24", 4.5 + lx, FLOOR_Y[2], -0.6 + lz);
    for (let i = 0; i < 4; i++) this.box(0.6, 0.55, 0.6, "#6e4a2c", 3.2 + i * 0.9, FLOOR_Y[2], -1.9);
    this.box(3.0, 0.7, 1.1, "#6f4d63", -0.6, FLOOR_Y[2], -2.8);
    this.box(3.0, 0.9, 0.3, "#6f4d63", -0.6, FLOOR_Y[2] + 0.7, -3.25);
    this.box(1.8, 1.1, 0.2, "#22252a", 9.8, FLOOR_Y[2] + 1.3, -D + 0.15);
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), this.mat("#a5443d"));
    rug.rotation.x = -Math.PI / 2; rug.position.set(4.5, FLOOR_Y[2] + 0.01, -0.4); this.scene.add(rug);
    // 포스터 (웹툰 소품)
    const poster = this.canvasTex(128, 180, (c) => {
      c.fillStyle = "#e8364f"; c.fillRect(0, 0, 128, 180); c.fillStyle = "#fff"; c.font = "bold 30px sans-serif"; c.fillText("DEEP", 18, 60); c.fillText("HOME", 14, 96);
      c.font = "14px sans-serif"; c.fillText("당신의 안전한 내일", 8, 140); c.strokeStyle = "#111"; c.lineWidth = 6; c.strokeRect(0, 0, 128, 180);
    });
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.4), this.mat("#ffffff", { map: poster, flat: true }));
    pm.position.set(1.2, FLOOR_Y[2] + 1.9, -D + 0.02); this.scene.add(pm);
    // 창고 선반
    for (const sx of [-11.2, -8.6]) {
      for (let k = 0; k < 4; k++) this.box(2.2, 0.08, 1.0, "#6b6155", sx + 1.1, FLOOR_Y[3] + 0.1 + k * 0.75, -2.9);
      this.box(0.1, 2.9, 1.0, "#4d463d", sx, FLOOR_Y[3], -2.9);
      this.box(0.1, 2.9, 1.0, "#4d463d", sx + 2.2, FLOOR_Y[3], -2.9);
    }
    // 발전기
    const gen = this.box(2.6, 1.4, 1.6, "#4e6a52", -0.2, FLOOR_Y[3], -2.4);
    gen.name = "gen";
    this.cyl(0.25, 1.6, "#6c7478", 1.0, FLOOR_Y[3] + 1.4, -2.8);
    this.box(0.2, 0.2, 5.0, "#6c7478", 1.0, FLOOR_Y[3] + 2.9, -0.5);
    // 지상
    const groundTex = this.canvasTex(512, 512, (c) => {
      c.fillStyle = "#8c8478"; c.fillRect(0, 0, 512, 512);
      c.strokeStyle = "rgba(40,34,28,.55)"; c.lineWidth = 2;
      for (let i = 0; i < 40; i++) { c.beginPath(); let x = Math.random() * 512, y = Math.random() * 512; c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (Math.random() - 0.5) * 60; y += (Math.random() - 0.5) * 60; c.lineTo(x, y); } c.stroke(); }
      c.fillStyle = "rgba(0,0,0,.12)"; for (let y = 0; y < 512; y += 5) for (let x = (y / 5) % 2 ? 2.5 : 0; x < 512; x += 5) { c.beginPath(); c.arc(x, y, 0.9, 0, 7); c.fill(); }
    });
    groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping; groundTex.repeat.set(8, 8);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 90), this.mat("#ffffff", { map: groundTex }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, D - 45); S.add(ground);
    this.box(80, 0.25, 0.3, "#6b6358", 0, -0.25, D - 0.05, S, true);
    // 지상 해치
    this.box(2.0, 0.3, 2.0, "#6e7a80", -10.5, 0, -D + 0.6);
    this.cyl(0.55, 0.2, "#9aa4a8", -10.5, 0.3, -D + 0.6, S, 16);
    // 폐허 도시 (뒤 배경)
    const rnd = (a: number) => { const x = Math.sin(a * 999) * 43758.5453; return x - Math.floor(x); };
    const winTex = this.canvasTex(64, 128, (c) => {
      c.fillStyle = "#9f9789"; c.fillRect(0, 0, 64, 128);
      for (let y = 6; y < 128; y += 16) for (let x = 6; x < 64; x += 14) { c.fillStyle = Math.random() < 0.25 ? "#3a3530" : "#56504a"; c.fillRect(x, y, 8, 9); }
      c.strokeStyle = "#1a1515"; c.lineWidth = 2; c.strokeRect(1, 1, 62, 126);
    });
    for (let i = 0; i < 26; i++) {
      const w = 3 + rnd(i) * 5, h = 5 + rnd(i + 30) * 18, x = -60 + i * 4.8 + rnd(i + 7) * 2, z = -18 - rnd(i + 3) * 26;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), [this.mat("#958d80"), this.mat("#958d80"), this.mat("#a49c8f"), this.mat("#958d80"), this.mat("#ffffff", { map: winTex }), this.mat("#958d80")]);
      b.position.set(x, h / 2, z);
      if (rnd(i + 11) < 0.35) b.rotation.z = (rnd(i) - 0.5) * 0.12;
      this.ink(b);
      S.add(b);
    }
    // 부서진 차, 마른 나무, 가로등
    const car = this.box(3.2, 0.9, 1.6, "#7a3f37", 6, 0, -5.5); car.rotation.y = 0.4;
    this.box(1.8, 0.7, 1.4, "#6a3530", 6.2, 0.9, -5.4).rotation.y = 0.4;
    for (const [tx, tz] of [[-4, -7], [11, -9], [-15, -6]]) {
      this.cyl(0.18, 3.0, "#3f3128", tx, 0, tz, S, 6);
      const br = this.cyl(0.08, 1.6, "#3f3128", tx + 0.4, 2.2, tz, S, 5); br.rotation.z = -0.7;
      const br2 = this.cyl(0.07, 1.3, "#3f3128", tx - 0.4, 2.0, tz, S, 5); br2.rotation.z = 0.8;
    }
    this.cyl(0.08, 4.6, "#3b3f44", -2, 0, -4.5, S, 6);
    this.box(1.2, 0.15, 0.3, "#3b3f44", -1.6, 4.5, -4.5);
    // 방 조명
    const lights: [number, number, number][] = [[-9, 1, 0], [4, 1, 0], [-9, 2, 0], [4, 2, 0], [-9, 3, 0], [0, 3, 0], [8, 3, 0], [STAIR_X, 2, 0]];
    for (const [x, f] of lights) {
      const pl = new THREE.PointLight(0xffd59a, 14, 11, 1.6);
      pl.position.set(x, FLOOR_Y[f] + ROOM_H - 0.5, 0.8);
      S.add(pl);
      this.roomLights.push(pl);
      this.box(0.8, 0.12, 0.4, "#f8e8b8", x, FLOOR_Y[f] + ROOM_H - 0.37, -0.5, S, true);
      const em = new THREE.PointLight(0xff2a1a, 0, 9, 1.6);
      em.position.set(x, FLOOR_Y[f] + ROOM_H - 0.6, 0.5);
      S.add(em);
      this.emerg.push(em);
    }
  }

  private makeSpores(): THREE.Points {
    const n = 380;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 1] = Math.random() * 9; pos[i * 3 + 2] = -Math.random() * 30 + 2; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const dot = this.canvasTex(32, 32, (c) => { const gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(220,220,215,1)"); gr.addColorStop(1, "rgba(220,220,215,0)"); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); });
    const m = new THREE.PointsMaterial({ size: 0.35, map: dot, transparent: true, depthWrite: false, opacity: 0.0, color: 0xbfc0bb });
    return new THREE.Points(geo, m);
  }

  /* ---------- 상태에 맞춘 소품 ---------- */
  private rebuildDyn(g: G) {
    const key = [Math.ceil(g.res.food), Math.ceil(g.res.water), Math.ceil(g.res.fuel / 3), g.res.meds, g.res.parts, g.defense, JSON.stringify(g.built), g.hydroAge, g.res.filter].join("|");
    if (key === this.dynKey) return;
    this.dynKey = key;
    for (const c of [...this.dyn.children]) { this.dyn.remove(c); c.traverse((o) => { if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose(); }); }
    const P = this.dyn;
    // 식량 캔 (창고 선반)
    const food = Math.min(32, Math.ceil(g.res.food));
    for (let i = 0; i < food; i++) {
      const shelf = Math.floor(i / 8) % 4, col = i % 8, rack = Math.floor(i / 32);
      const x = -11.0 + (col % 4) * 0.5 + (col >= 4 ? 2.6 : 0) + rack * 0.1;
      this.cyl(0.18, 0.36, ["#c9463d", "#d9a13a", "#3f7f5a"][i % 3], x, FLOOR_Y[3] + 0.18 + shelf * 0.75, -2.7, P, 8);
    }
    const water = Math.min(16, Math.ceil(g.res.water));
    for (let i = 0; i < water; i++) {
      const m = this.cyl(0.16, 0.6, "#6fb4d9", -8.0 + (i % 4) * 0.42, FLOOR_Y[3] + 2.35 - 0.75 * Math.floor(i / 4) * 0 + (i >= 8 ? -2.25 : 0), -2.6 + (i % 2) * 0.1, P, 8);
      (m.material as THREE.Material).transparent = false;
    }
    for (let i = 0; i < Math.min(6, g.res.meds); i++) {
      const b = this.box(0.45, 0.32, 0.35, "#f2f2ee", -11.2 + i * 0.5, FLOOR_Y[3] + 2.35, -2.6, P);
      this.box(0.2, 0.06, 0.02, "#d33", -11.2 + i * 0.5, FLOOR_Y[3] + 2.48, -2.42, P, false);
      b.rotation.y = 0;
    }
    for (let i = 0; i < Math.min(8, g.res.parts); i++) this.box(0.6, 0.45, 0.5, "#8a6f45", -11.4 + (i % 4) * 0.7, FLOOR_Y[3], -1.2 + Math.floor(i / 4) * 0.7, P);
    // 연료 드럼
    const drums = Math.min(10, Math.ceil(g.res.fuel / 3));
    for (let i = 0; i < drums; i++) this.cyl(0.38, 1.0, "#b8432f", -2.6 + (i % 5) * 0.82, FLOOR_Y[3], -0.4 + Math.floor(i / 5) * 0.85, P, 14);
    // 필터
    for (let i = 0; i < Math.min(4, g.res.filter); i++) this.cyl(0.3, 0.5, "#e4e1d2", 2.6, FLOOR_Y[3] + i * 0.52, 1.0, P, 12);
    // 방어 보강판
    for (let i = 0; i < Math.min(10, g.defense); i++) {
      const m = this.box(0.12, 1.1, 1.6, i % 2 ? "#5d646a" : "#4b5157", -6.55 - (i % 3) * 0.14, FLOOR_Y[1] + 0.1 + Math.floor(i / 3) * 0.7, 2.4 - (i % 2) * 0.3, P);
      m.rotation.x = (i % 2 ? 0.08 : -0.06);
    }
    if (g.built.trap) for (let i = 0; i < Math.min(3, g.built.trap); i++) this.box(0.7, 0.15, 0.5, "#6c6c6c", -9 + i * 1.1, FLOOR_Y[1], 2.4, P);
    // 수경재배
    if (g.built.hydro) {
      const gr = Math.min(1, 0.25 + g.hydroAge * 0.2);
      for (let r = 0; r < 3; r++) {
        this.box(6.4, 0.1, 0.9, "#c8d0d3", 8, FLOOR_Y[3] + 0.5 + r * 0.9, -2.6, P);
        for (let k = 0; k < 9; k++) {
          const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5 * gr, 6), this.mat(k % 2 ? "#4e9c4a" : "#6cbf55"));
          leaf.position.set(5.2 + k * 0.7, FLOOR_Y[3] + 0.6 + r * 0.9 + 0.25 * gr, -2.6);
          this.ink(leaf, 50);
          P.add(leaf);
        }
        const glow = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.05, 0.3), this.mat("#ff9ad8", { emissive: "#ff5fc0" }));
        glow.position.set(8, FLOOR_Y[3] + 1.3 + r * 0.9, -2.9);
        P.add(glow);
      }
    } else {
      for (let i = 0; i < 4; i++) this.box(0.8, 0.6, 0.8, "#7a6b55", 6 + i * 1.2, FLOOR_Y[3], -2.8, P);
    }
    if (g.built.purifier) {
      this.cyl(0.7, 1.8, "#7fb6cf", 10.6, FLOOR_Y[3], 1.0, P, 16);
      this.box(0.15, 0.15, 3.0, "#6c7478", 10.6, FLOOR_Y[3] + 1.8, -0.6, P);
    }
    if (g.built.radio) {
      this.box(1.0, 0.6, 0.6, "#3c4a3e", 7.5, FLOOR_Y[1] + 1.12, -2.6, P);
      this.cyl(0.03, 1.4, "#ddd", 7.8, FLOOR_Y[1] + 1.7, -2.6, P, 4);
      this.box(0.3, 0.12, 0.02, "#ffcf3a", 7.3, FLOOR_Y[1] + 1.4, -2.29, P, false);
    }
    if (g.built.camera) {
      this.box(0.4, 0.3, 0.5, "#2f3438", -7, FLOOR_Y[1] + 2.7, -1, P);
      this.box(0.6, 0.45, 0.06, "#7fd6a8", 1.0, FLOOR_Y[1] + 2.2, -D + 0.12, P);
    }
    if (g.built.lock) this.box(0.4, 0.6, 0.15, "#3fa66a", -6.6, FLOOR_Y[1] + 1.2, 2.6, P);
    if (g.built.fence) {
      for (let i = 0; i < 10; i++) this.cyl(0.06, 1.4, "#555", -13 + i * 2.8, 0, 2.6, P, 5);
      for (let k = 0; k < 3; k++) this.box(26, 0.03, 0.03, "#e8d24a", 0, 0.35 + k * 0.4, 2.6, P, false);
    }
    if (g.built.solar) for (let i = 0; i < 3; i++) { const s = this.box(2.2, 0.08, 1.4, "#2a3f6a", 2 + i * 2.6, 0.9, -2.8, P); s.rotation.x = -0.5; }
  }

  /* ---------- 인물 ---------- */
  private actor(id: CharId, slot: number): Actor {
    let a = this.actors.get(id);
    if (a) return a;
    const tex: Partial<Record<Pose, THREE.Texture>> = {};
    for (const pose of ["stand", "walkA", "walkB", "work"] as Pose[]) tex[pose] = this.loadTex(spriteSVG(id, pose), 100, 250);
    const m = new THREE.SpriteMaterial({ map: tex.stand, transparent: true, alphaTest: 0.1 });
    const sp = new THREE.Sprite(m);
    sp.center.set(0.5, 0.02);
    sp.scale.set(0.98, 2.45, 1);
    sp.userData.id = id;
    const start = this.spot("living", slot);
    sp.position.copy(start);
    this.scene.add(sp);
    a = { id, sp, tex, pos: start.clone(), path: [], pose: "stand", hidden: false, hideAtEnd: false, walkT: Math.random() * 10, slot };
    this.actors.set(id, a);
    return a;
  }

  private spot(room: Room, slot: number): THREE.Vector3 {
    const r = ROOMS[room];
    const w = r.x1 - r.x0;
    const t = ((slot * 0.37 + 0.2) % 1) * 0.7 + 0.15;
    const z = 1.3 + ((slot * 0.53) % 1) * 1.1;
    if (room === "living") return new THREE.Vector3(2.6 + (slot % 5) * 1.25, FLOOR_Y[2], slot % 2 ? 2.0 : 1.5);
    if (room === "bed") return new THREE.Vector3(-10.4 + (slot % 2) * 2.8, FLOOR_Y[2] + (slot >= 2 ? 1.95 : 0.75), -2.6);
    if (room === "outside") return new THREE.Vector3(-10.5, 0.3, -D + 0.6);
    return new THREE.Vector3(r.x0 + w * t, FLOOR_Y[r.f], z);
  }

  private planPath(a: Actor, dest: THREE.Vector3, viaHatch = false) {
    const path: THREE.Vector3[] = [];
    const fOf = (v: THREE.Vector3) => (v.y > -1 ? 0 : v.y > FLOOR_Y[1] - 1 ? 1 : v.y > FLOOR_Y[2] - 1 ? 2 : 3);
    let cur = a.pos.clone();
    const sleeping = a.pose === "sleep";
    if (sleeping) { cur = new THREE.Vector3(cur.x + 1.4, FLOOR_Y[2], 1.4); path.push(cur.clone()); }
    let f0 = fOf(cur);
    const f1 = viaHatch ? 0 : fOf(dest);
    if (f0 === 0 && f1 !== 0) {
      path.push(new THREE.Vector3(-10.5, 0.3, -D + 0.6), new THREE.Vector3(-10.5, FLOOR_Y[1], -D + 1.0));
      f0 = 1;
    }
    while (f0 !== f1 && f1 !== 0) {
      const dir = f1 > f0 ? 1 : -1;
      path.push(new THREE.Vector3(STAIR_X, FLOOR_Y[f0], dir > 0 ? -0.8 : -2.4 + 0.4));
      path.push(new THREE.Vector3(STAIR_X, FLOOR_Y[f0 + dir], dir > 0 ? -2.4 : -0.8));
      f0 += dir;
    }
    if (f1 === 0) {
      while (f0 > 1) { path.push(new THREE.Vector3(STAIR_X, FLOOR_Y[f0], -2.4), new THREE.Vector3(STAIR_X, FLOOR_Y[f0 - 1], -0.8)); f0 -= 1; }
      path.push(new THREE.Vector3(-10.5, FLOOR_Y[1], -D + 1.0), new THREE.Vector3(-10.5, 0.3, -D + 0.6));
    }
    path.push(dest.clone());
    a.path = path;
  }

  private setActorGoal(a: Actor, room: Room, pose: "stand" | "work" | "sleep", hideAtEnd = false, slotOverride?: number) {
    const dest = this.spot(room, slotOverride ?? a.slot);
    if (a.hidden && room !== "outside") { a.hidden = false; a.sp.visible = true; a.pos.set(-10.5, 0.3, -D + 0.6); }
    this.planPath(a, dest, room === "outside");
    a.hideAtEnd = hideAtEnd;
    a.pose = "stand";
    a.sp.userData.goalPose = pose;
  }

  /** 게임 상태에 맞춰 장면 갱신 */
  update(g: G, mode: SceneMode) {
    this.mode = mode;
    this.rebuildDyn(g);
    this.dark = g.res.fuel <= 0;
    const ms = (Object.keys(g.people) as CharId[]).filter((id) => (id === g.player || g.people[id].stage === "member") && g.people[id].stage !== "dead");
    // 사라진 사람 정리
    for (const [id, a] of this.actors) if (!ms.includes(id)) { this.scene.remove(a.sp); a.bubble?.el.remove(); this.actors.delete(id); }
    ms.forEach((id, i) => {
      const a = this.actor(id, i);
      a.slot = i;
      const plans: Plan[] = g.plan[id] || [];
      let room: Room = "living";
      let pose: "stand" | "work" | "sleep" = "stand";
      let hide = false;
      if (mode === "night") {
        if (g.night.guards.includes(id)) { room = "airlock"; }
        else { room = "bed"; pose = "sleep"; }
      } else if (mode === "acting") {
        const p0 = plans[0];
        if (p0) {
          switch (p0.kind) {
            case "explore": case "visit": case "scout": room = "outside"; hide = true; break;
            case "craft": case "radio": room = "work"; pose = "work"; break;
            case "fortify": room = "airlock"; pose = "work"; break;
            case "tend": room = g.built.hydro || g.built.purifier ? "grow" : "storage"; pose = "work"; break;
            case "rest": room = "bed"; pose = "sleep"; break;
            case "teach": room = "living"; break;
            case "watch": room = "living"; break;
          }
        }
      }
      const key = `${mode}|${room}|${pose}|${hide}`;
      if (a.sp.userData.key !== key) { a.sp.userData.key = key; this.setActorGoal(a, room, pose, hide); }
    });
    // 바깥 공허체
    const want = mode === "night" ? Math.min(14, 3 + Math.floor(g.day / 3)) : mode === "title" ? 3 : g.day > 20 ? 2 : 1;
    while (this.voids.length < want) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.voidTex[this.voids.length % 2], transparent: true, alphaTest: 0.1 }));
      sp.center.set(0.5, 0.02);
      sp.scale.set(0.95, 2.37, 1);
      const x = (Math.random() - 0.5) * 40, z = -2 - Math.random() * 14;
      sp.position.set(x, 0, z);
      this.scene.add(sp);
      this.voids.push({ sp, x, z, v: 0.3 + Math.random() * 0.6, ph: Math.random() * 6 });
    }
    while (this.voids.length > want) { const v = this.voids.pop(); if (v) this.scene.remove(v.sp); }
    // 하늘·빛
    const skyCol = mode === "night" ? "#1c2236" : mode === "evening" ? "#e59a7a" : mode === "morning" ? "#d9cbb0" : mode === "title" ? "#3a2f3f" : "#c9c4b8";
    this.sky.set(skyCol);
    (this.scene.fog as THREE.Fog).color.set(skyCol);
    this.sun.intensity = mode === "night" ? 0.16 : mode === "title" ? 0.6 : 1.5;
    this.sun.color.set(mode === "evening" ? "#ffb07a" : mode === "night" ? "#7f95d6" : "#fff0d8");
    this.hemi.intensity = mode === "night" ? 0.32 : 1.1;
    (this.spores.material as THREE.PointsMaterial).opacity = mode === "night" ? 0.75 : mode === "title" ? 0.5 : 0.08;
  }

  emote(id: CharId, text: string, ms = 2600) {
    const a = this.actors.get(id);
    if (!a) return;
    if (!a.bubble) { const el = document.createElement("div"); el.className = "bk-bub"; this.overlay.appendChild(el); a.bubble = { el, until: 0 }; }
    a.bubble.el.textContent = text;
    a.bubble.until = performance.now() + ms;
  }

  focus(f: "all" | 1 | 2 | 3) {
    this.focusOn = f;
    if (f === "all") { this.camT.set(0, -5.6, 0); this.distT = this.fitDist(26, 17); }
    else { this.camT.set(0, FLOOR_Y[f] + 1.6, 0); this.distT = this.fitDist(16, 5); }
  }
  /** 가리지 않은 화면 영역에 가로 ww·세로 hh(월드 단위)가 들어오는 거리 */
  private fitDist(ww: number, hh: number) {
    const w = this.root.clientWidth || 1, h = this.root.clientHeight || 1;
    const fullH = h + this.inset.y;
    const k = 2 * Math.tan((this.camera.fov / 2) * (Math.PI / 180));
    const portrait = w < h;
    const wantW = portrait ? ww * 0.82 : ww;
    return Math.max((wantW * fullH) / Math.max(200, w - this.inset.x), (hh * fullH) / Math.max(200, h - this.inset.y - this.topPx)) / k;
  }
  zoom(d: number) { this.distT = Math.max(10, Math.min(this.fitDist(26, 17) * 1.4, this.distT * (d > 0 ? 1.12 : 0.89))); }

  private onWheel = (e: WheelEvent) => { e.preventDefault(); this.zoom(e.deltaY); };
  private onDown = (e: PointerEvent) => {
    const r = this.renderer.domElement.getBoundingClientRect();
    const v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(v, this.camera);
    const hits = this.ray.intersectObjects([...this.actors.values()].map((a) => a.sp));
    if (hits[0] && this.onPick) this.onPick(hits[0].object.userData.id as CharId);
  };

  /** 옆 패널(데스크톱)·아래 시트(모바일)에 가리지 않게 화면 중심을 옮김 */
  setInset(x: number, y: number, top = 0) { this.inset = { x, y }; this.topPx = top; this.resize(); }

  private resize() {
    const w = this.root.clientWidth, h = this.root.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    if (this.inset.x || this.inset.y) this.camera.setViewOffset(w + this.inset.x, h + this.inset.y, 0, this.inset.y, w, h);
    else this.camera.clearViewOffset();
    if (this.focusOn === "all") this.distT = this.fitDist(26, 17);
    this.camera.updateProjectionMatrix();
  }

  private loop(t: number) {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden) return;
    const dt = Math.min(0.05, (t - this.last) / 1000 || 0.016);
    this.last = t;
    // 카메라 (고정된 비스듬한 시점)
    this.target.lerp(this.camT, 0.06);
    this.dist += (this.distT - this.dist) * 0.06;
    const dir = new THREE.Vector3(0.36, 0.17, 1).normalize();
    const sway = this.mode === "title" ? Math.sin(t / 4000) * 0.08 : 0;
    dir.x += sway;
    // 위쪽 HUD에 가리는 만큼 장면을 아래로
    const lift = this.topPx ? (this.topPx / 2) * (2 * Math.tan((this.camera.fov / 2) * (Math.PI / 180)) * this.dist) / ((this.root.clientHeight || 1) + this.inset.y) : 0;
    const look = this.target.clone();
    look.y += lift;
    this.camera.position.copy(look).addScaledVector(dir, this.dist);
    this.camera.lookAt(look);
    const fog = this.scene.fog as THREE.Fog;
    fog.near = this.dist + 22;
    fog.far = this.dist + 100;
    // 조명
    const tt = t / 1000;
    const flick = this.dark ? 0 : 1;
    this.roomLights.forEach((l, i) => { l.intensity = flick * (13 + (this.mode === "night" ? -5 : 0) + (Math.sin(tt * 13 + i * 3) > 0.985 ? -8 : 0)); });
    this.emerg.forEach((l, i) => { l.intensity = this.dark ? 6 + Math.sin(tt * 3 + i) * 4 : 0; });
    // 포자
    const pos = this.spores.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) - dt * 0.25;
      if (y < 0) y = 9;
      pos.setY(i, y);
      pos.setX(i, pos.getX(i) + Math.sin(tt + i) * dt * 0.2);
    }
    pos.needsUpdate = true;
    // 공허체 배회
    for (const v of this.voids) {
      v.ph += dt * v.v;
      v.sp.position.x = v.x + Math.sin(v.ph * 0.4) * 4;
      v.sp.position.z = v.z + Math.cos(v.ph * 0.3) * 1.5;
      v.sp.position.y = Math.abs(Math.sin(v.ph * 3)) * 0.06;
      (v.sp.material as THREE.SpriteMaterial).rotation = Math.sin(v.ph * 2) * 0.06;
    }
    // 인물 이동
    const sz = new THREE.Vector3();
    for (const a of this.actors.values()) {
      const m = a.sp.material as THREE.SpriteMaterial;
      if (a.path.length) {
        const nx = a.path[0];
        const d = nx.clone().sub(a.pos);
        const len = d.length();
        const step = dt * 3.2;
        if (len <= step) { a.pos.copy(nx); a.path.shift(); }
        else a.pos.addScaledVector(d.normalize(), step);
        a.walkT += dt * 8;
        const f = Math.floor(a.walkT) % 2 ? "walkA" : "walkB";
        if (m.map !== a.tex[f]) { m.map = a.tex[f] || null; m.needsUpdate = true; }
        m.rotation = 0;
        a.sp.position.set(a.pos.x, a.pos.y + Math.abs(Math.sin(a.walkT * Math.PI)) * 0.06, a.pos.z);
        if (!a.path.length) {
          a.pose = (a.sp.userData.goalPose as Actor["pose"]) || "stand";
          if (a.hideAtEnd) { a.hidden = true; a.sp.visible = false; }
        }
      } else {
        a.walkT += dt;
        const pose: Pose = a.pose === "work" ? "work" : "stand";
        if (m.map !== a.tex[pose]) { m.map = a.tex[pose] || null; m.needsUpdate = true; }
        if (a.pose === "sleep") { m.rotation = Math.PI / 2; a.sp.position.set(a.pos.x + 0.9, a.pos.y + 0.2, a.pos.z); }
        else {
          m.rotation = 0;
          const bob = a.pose === "work" ? Math.abs(Math.sin(a.walkT * 6)) * 0.05 : Math.sin(a.walkT * 2) * 0.015;
          a.sp.position.set(a.pos.x, a.pos.y + bob, a.pos.z);
        }
      }
      // 말풍선
      if (a.bubble) {
        const vis = a.bubble.until > performance.now() && a.sp.visible;
        a.bubble.el.style.display = vis ? "block" : "none";
        if (vis) {
          sz.copy(a.sp.position); sz.y += 2.5;
          sz.project(this.camera);
          a.bubble.el.style.left = `${(sz.x * 0.5 + 0.5) * this.root.clientWidth}px`;
          a.bubble.el.style.top = `${(-sz.y * 0.5 + 0.5) * this.root.clientHeight}px`;
        }
      }
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.renderer.domElement.removeEventListener("pointerdown", this.onDown);
    this.renderer.domElement.removeEventListener("wheel", this.onWheel);
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); });
    for (const m of this.mats.values()) m.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.overlay.remove();
  }
}
