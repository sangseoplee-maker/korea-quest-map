/** 아바타 사진관: 내 정보·꾸미기의 큰 미리보기. 걸어보기와 같은 사람(human.ts)을 사진관 조명으로 비춤.
 *  얼굴 목록의 작은 사진(public/street/me/p-*.webp)도 이것으로 찍음 (scripts/street/portraits.mjs) */
import * as THREE from "three";
import "../safeShader";
import type { AvatarLook } from "@/lib/avatar";
import { Human, keepFace, pickBody } from "./human";
import { U } from "./lit";

export type View = "face" | "body";
// [거리, 카메라 높이, 보는 높이, 화각]
const CAM: Record<View, number[]> = { face: [1.32, 1.6, 1.565, 20], body: [5.0, 1.12, 0.9, 23] };

/** 부드러운 조명 상자 셋이 있는 방 — 눈동자에 비치는 빛과 머리 윤기가 여기서 옴 */
export function room(r: THREE.WebGLRenderer) {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(20, 32, 16), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 20, k = y > 0 ? 0.62 + 0.5 * y : 0.62 + 0.35 * y;
    c.set([k * 0.98, k, k * 1.04], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [x, y, z, w, h, k] of [[-7, 6, 9, 6, 7, 6], [9, 4, 6, 3, 8, 2.6], [0, 9, -9, 9, 3, 4]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * 0.98, k * 0.95), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 1, 0);
    s.add(m);
  }
  const q = new THREE.PMREMGenerator(r), t = q.fromScene(s, 0.01).texture;
  q.dispose();
  s.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
  });
  return t;
}
function backdrop() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const x = c.getContext("2d")!, g = x.createRadialGradient(32, 46, 4, 32, 58, 92);
  g.addColorStop(0, "#d9dde2");
  g.addColorStop(0.55, "#b3b9c2");
  g.addColorStop(1, "#7f8793");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Portrait {
  private r: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(21, 1, 0.05, 60);
  private key = new THREE.DirectionalLight("#fff0df", 1.9);
  private floor: THREE.Mesh;
  private human: Human | null = null;
  private gen = 0;
  private at = [...CAM.face];
  private yaw = 0.32;
  private raf = 0;
  private last = 0;
  private w = 1;
  private h = 1;
  view: View = "face";
  /** 손으로 돌리지 않을 때 좌우로 천천히 */
  sway = true;

  constructor(canvas: HTMLCanvasElement, private aniso = 8) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false, powerPreference: "low-power" }));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.86;
    const s = this.scene, k = this.key;
    s.background = backdrop();
    s.environment = room(r);
    s.environmentIntensity = 0.62;
    k.position.set(-1.9, 3.5, 3.2);
    k.target.position.set(0, 1.1, 0);
    k.castShadow = true;
    k.shadow.mapSize.set(1024, 1024);
    k.shadow.bias = -0.0004;
    k.shadow.normalBias = 0.006;
    Object.assign(k.shadow.camera, { left: -1.2, right: 1.2, top: 1.3, bottom: -1.4, near: 0.5, far: 9 });
    const fill = new THREE.DirectionalLight("#eaf0ff", 0.55), rim = new THREE.DirectionalLight("#ffeedd", 1.5);
    fill.position.set(3, 1.6, 2.6);
    rim.position.set(1.8, 3, -4);
    this.floor = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.28 }));
    this.floor.receiveShadow = true;
    s.add(k, k.target, fill, rim, this.floor);
  }
  size(w: number, h: number, dpr: number) {
    this.w = w;
    this.h = h;
    this.r.setPixelRatio(dpr);
    this.r.setSize(w, h, false);
  }
  async wear(look: AvatarLook) {
    const gen = ++this.gen;
    const m = await Human.load(look, Math.min(this.aniso, this.r.capabilities.getMaxAnisotropy()));
    if (gen !== this.gen) {
      m.dispose();
      return false;
    }
    this.human?.dispose();
    this.human = m;
    this.scene.add(m.group);
    keepFace(pickBody(look).face);
    for (let i = 0; i < 30; i++) this.step(1 / 30); // 서 있는 자세로 자리 잡은 뒤에 보여 줌
    return true;
  }
  turn(d: number) {
    this.yaw += d;
    this.sway = false;
  }
  private eye = new THREE.Vector2();
  private step(dt: number) {
    // 돌아서지 않았으면 카메라를 봄
    const a = Math.atan2(Math.sin(-this.yaw), Math.cos(-this.yaw));
    if (this.human) this.human.gait.eye = Math.abs(a) < 1.1 ? this.eye.set(a, 0.0) : null;
    this.human?.update(dt, { x: 0, y: 0, z: 0, face: this.yaw }, () => 0, false, this.key.position.clone().sub(this.key.target.position).normalize());
  }
  private draw(view: number[], w: number, h: number) {
    const c = this.cam, [d, y, look, fov] = view;
    c.aspect = w / h;
    // 좁은 화면이면 어깨·발이 잘리지 않게 조금 물러섬
    c.fov = fov * Math.max(1, Math.min(1.35, 0.86 / c.aspect));
    c.position.set(0, y, d);
    c.lookAt(0, look, 0);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    // 거리 재질이 함께 쓰는 값: 그리는 동안만 낮·마른 날로
    const old = [U.uNight.value, U.uWet.value, U.uSnow.value], eye = U.uEye.value.clone();
    U.uNight.value = U.uWet.value = U.uSnow.value = 0;
    U.uEye.value.copy(c.position);
    this.r.render(this.scene, c);
    [U.uNight.value, U.uWet.value, U.uSnow.value] = old;
    U.uEye.value.copy(eye);
  }
  start() {
    const f = (now: number) => {
      this.raf = requestAnimationFrame(f);
      const dt = Math.min(0.05, (now - this.last) / 1000);
      if (now - this.last < 15) return;
      this.last = now;
      if (this.sway) this.yaw += (Math.sin(now / 2600) * 0.42 - this.yaw) * Math.min(1, dt * 1.5);
      const to = CAM[this.view];
      this.at = this.at.map((v, i) => v + (to[i] - v) * Math.min(1, dt * 7));
      this.step(dt);
      if (this.human) this.draw(this.at, this.w, this.h);
    };
    this.stop();
    this.last = performance.now();
    this.raf = requestAnimationFrame(f);
  }
  stop() {
    cancelAnimationFrame(this.raf);
  }
  /** 얼굴 사진 한 장 (작은 그림) */
  shoot(px: number, yaw = 0.3, type = "image/webp", q = 0.86, at: [number, number, number, number] = [1.3, 1.6, 1.592, 16.5]): string {
    if (!this.human) return "";
    const old = this.yaw, dpr = this.r.getPixelRatio();
    this.yaw = yaw;
    for (let i = 0; i < 40; i++) this.step(1 / 30);
    for (let i = 0; i < 9 && this.human.gait.blink > 0.02; i++) this.step(1 / 30); // 눈을 감은 때는 피함
    this.r.setPixelRatio(1);
    this.r.setSize(px, px, false);
    this.draw(at, px, px);
    const u = this.r.domElement.toDataURL(type, q);
    this.yaw = old;
    this.step(0);
    this.size(this.w, this.h, dpr);
    this.draw(this.at, this.w, this.h);
    return u;
  }
  dispose() {
    this.stop();
    this.gen++;
    this.human?.dispose();
    (this.scene.background as THREE.Texture).dispose();
    this.scene.environment?.dispose();
    this.floor.geometry.dispose();
    (this.floor.material as THREE.Material).dispose();
    this.r.dispose();
  }
}
