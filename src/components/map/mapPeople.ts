/** 지도 위에 서는 사람(내 아바타·주변 여행자). 걸어보기·내 정보와 같은 사람(street/human.ts)을 작은 사진관에서 그려
 *  지도에는 그 그림을 카메라를 보는 판으로 세움 — 지도 조명·재질은 그대로 두고, 머리카락 가장자리도 부드럽게 나옴.
 *  처음 쓸 때 동적 import로 받음 */
import * as THREE from "three";
import type { AvatarLook } from "@/lib/avatar";
import { Human } from "./street/human";
import { U } from "./street/lit";
import { room } from "./street/portrait";

/** 그림 한 장에 담는 크기 (실제 m)와 가운데 높이 */
const W = 1.5, H = 2.3, MID = 0.95, DIST = 5.4;
/** 그림 높이(px) 단계: 화면에 보이는 크기보다 큰 것 중 가장 작은 것 */
const STEPS = [144, 208, 288, 400, 560, 760];
/** 위에서 내려다보아도 얼굴이 보이게 고개만큼만 (라디안) */
const TILT = 0.5;

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), up = new THREE.Vector3(), clear = new THREE.Color();
const SUN = new THREE.Vector3(-0.42, 0.62, 0.66).normalize();

/** 사람들이 같이 쓰는 사진관: 조명 셋과 둘레 빛 (지도 장면과 따로라 지도 조명 수는 그대로) */
export class Stage {
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera((2 * Math.atan(H / 2 / DIST) * 180) / Math.PI, W / H, 0.5, 20);
  private rig = new THREE.Group();
  constructor(readonly r: THREE.WebGLRenderer) {
    const key = new THREE.DirectionalLight("#fff0df", 2.1), fill = new THREE.DirectionalLight("#eaf0ff", 0.8), rim = new THREE.DirectionalLight("#ffeedd", 1.5);
    key.position.copy(SUN).multiplyScalar(5);
    fill.position.set(3, 1.6, 2.6);
    rim.position.set(1.8, 3, -4);
    this.rig.add(key, key.target, fill, fill.target, rim, rim.target);
    this.scene.add(this.rig);
    this.scene.environment = room(r);
    this.scene.environmentIntensity = 0.75;
  }
  /** 보는 쪽 az(카메라가 있는 방향)·올려다본 각 el에서 rt에 그림. warm이면 셰이더만 미리 준비 */
  shoot(who: THREE.Object3D, rt: THREE.WebGLRenderTarget, az: number, el: number, warm = false): Promise<unknown> | void {
    const r = this.r, c = this.cam, ce = Math.cos(el);
    c.position.set(Math.sin(az) * ce * DIST, MID + Math.sin(el) * DIST, Math.cos(az) * ce * DIST);
    c.lookAt(0, MID, 0);
    c.updateMatrixWorld();
    this.rig.rotation.y = az; // 조명은 늘 보는 쪽을 따라감
    this.scene.add(who);
    // 지도에서 쓰던 그리기 설정과 거리 재질이 함께 쓰는 값은 그리고 나서 그대로 되돌림
    const old = r.getRenderTarget(), a = r.getClearAlpha(), auto = r.autoClear;
    r.getClearColor(clear);
    const n = U.uNight.value, w = U.uWet.value, s = U.uSnow.value;
    v2.copy(U.uEye.value);
    U.uNight.value = U.uWet.value = U.uSnow.value = 0;
    U.uEye.value.copy(c.position);
    r.setRenderTarget(rt);
    r.setClearColor(0, 0);
    r.autoClear = true;
    const done = warm ? r.compileAsync(this.scene, c) : r.render(this.scene, c);
    r.setRenderTarget(old);
    r.setClearColor(clear, a);
    r.autoClear = auto;
    U.uNight.value = n;
    U.uWet.value = w;
    U.uSnow.value = s;
    U.uEye.value.copy(v2);
    this.scene.remove(who);
    return done;
  }
  dispose() {
    this.scene.environment?.dispose();
  }
}

/** 발밑 그림자 */
function blobMaterial() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!, g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, "rgba(0,0,0,.62)");
  g.addColorStop(0.45, "rgba(0,0,0,.34)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
}

export interface Stand {
  /** 발 자리 (지도 좌표) */
  at: THREE.Vector3;
  /** 보는 쪽 */
  face: number;
  /** 지도에서 움직인 빠르기 (m/초) */
  speed: number;
  /** 실제 1m를 지도에서 몇 m로 그릴지 */
  scale: number;
  /** 카메라를 바라봄 */
  greet: boolean;
  /** 그림 밝기 (화면 노출이 바뀌어도 얼굴 밝기는 비슷하게) */
  gain: number;
}

export class MapPerson {
  readonly group = new THREE.Group();
  private rt: THREE.WebGLRenderTarget;
  private quad: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private blob: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private x = 0;
  private z = 0;
  private hopT = 9;
  private step = 0;

  static async load(stage: Stage, look: AvatarLook) {
    const h = await Human.load(look, Math.min(4, stage.r.capabilities.getMaxAnisotropy()));
    const p = new MapPerson(stage, h);
    for (let i = 0; i < 24; i++) p.pose(1 / 30, 0, 0, null); // 서 있는 자세로 자리 잡은 뒤에
    await Promise.resolve(stage.shoot(h.group, p.rt, 0, 0.3, true)).catch(() => 0);
    return p;
  }

  private constructor(private stage: Stage, private human: Human) {
    human.group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      // 머리카락: 거리 화면에서는 화면의 알파를 건드리지 않지만, 여기서는 덮은 만큼 알파도 쌓아야 가장자리가 남음
      if (m?.blending === THREE.CustomBlending) {
        m.blendSrcAlpha = THREE.OneFactor;
        m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
      }
    });
    this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.size(STEPS[2]);
    this.quad = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: { map: { value: this.rt.texture }, uGain: { value: 1 } },
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `uniform sampler2D map; uniform float uGain; varying vec2 vUv;
void main(){ vec4 t = texture2D(map, vUv); if (t.a < 0.01) discard;
  gl_FragColor = vec4(t.rgb / t.a * uGain, min(1.0, t.a));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.quad.renderOrder = 2;
    this.quad.frustumCulled = false;
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blobMaterial());
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.renderOrder = 1;
    this.group.add(this.blob, this.quad);
  }
  private size(h: number) {
    if (h !== this.step) this.rt.setSize(Math.round((h * W) / H), (this.step = h));
  }
  private pose(dt: number, v: number, face: number, eye: THREE.Vector2 | null) {
    this.x += Math.sin(face) * v * dt;
    this.z += Math.cos(face) * v * dt;
    this.human.gait.eye = eye;
    this.human.update(dt, { x: this.x, y: 0, z: this.z, face }, () => 0, false, SUN);
    this.human.group.position.set(0, 0, 0); // 걸음은 간 거리로 셈하고, 그림은 늘 가운데서
  }
  private eye = new THREE.Vector2();
  /** 자세를 셈하고 그림을 새로 그림. 머리 위 이름표 자리를 top에 */
  update(dt: number, cam: THREE.Camera, screenH: number, s: Stand, top?: THREE.Vector3) {
    cam.updateMatrixWorld();
    if ((cam as THREE.OrthographicCamera).isOrthographicCamera) cam.getWorldDirection(v1).negate();
    else v1.setFromMatrixPosition(cam.matrixWorld).sub(s.at).normalize();
    const az = Math.atan2(v1.x, v1.z), real = Math.asin(Math.max(-1, Math.min(1, v1.y))), el = Math.max(-0.1, Math.min(TILT, real));
    const turn = Math.atan2(Math.sin(az - s.face), Math.cos(az - s.face));
    this.pose(dt, Math.min(6, s.speed / s.scale), s.face, s.greet && Math.abs(turn) < 1.1 ? this.eye.set(turn, el * 0.8) : null);
    // 기뻐서 두 번 폴짝
    this.hopT += dt;
    const h = this.hopT < 0.8 ? Math.abs(Math.sin((this.hopT / 0.4) * Math.PI)) * 0.3 : 0;
    up.setFromMatrixColumn(cam.matrixWorld, 1);
    const k = s.scale, ce = Math.cos(el);
    this.quad.position.copy(s.at).addScaledVector(up, (MID + h) * ce * k);
    this.quad.quaternion.setFromRotationMatrix(cam.matrixWorld);
    this.quad.scale.set(W * k, H * k, 1);
    this.quad.material.uniforms.uGain.value = s.gain;
    this.blob.position.copy(s.at);
    this.blob.position.y += 0.4;
    this.blob.scale.setScalar(k * (1.25 - h));
    top?.copy(s.at).addScaledVector(up, ((1.9 + h) * ce + 0.1) * k);
    // 화면에 보일 때만, 보이는 크기에 맞는 그림으로
    v1.copy(this.quad.position).project(cam);
    v2.copy(this.quad.position).addScaledVector(up, H * k).project(cam);
    const px = (Math.abs(v2.y - v1.y) / 2) * screenH, wide = (px / screenH) * 2;
    if (v1.z > 1 || Math.abs(v1.x) > 1 + wide || Math.abs(v1.y) > 1 + wide) return;
    const to = STEPS.find((q) => q >= px) ?? STEPS[STEPS.length - 1];
    if (to > this.step || px < this.step * 0.55) this.size(to); // 조금씩 확대·축소할 때마다 바꾸지 않게
    this.stage.shoot(this.human.group, this.rt, az, el);
  }
  hop() {
    this.hopT = 0;
  }
  dispose() {
    this.group.removeFromParent();
    this.human.dispose();
    this.rt.dispose();
    this.quad.geometry.dispose();
    this.quad.material.dispose();
    this.blob.geometry.dispose();
    this.blob.material.map?.dispose();
    this.blob.material.dispose();
  }
}
