/**
 * 거리에 뿌려진 쿠폰: 작은 선물 상자에 금빛 쿠폰이 꽂혀 있음. 새로 뿌려지면 낙하산을 타고 내려오고,
 * 아바타가 집으면(gait.ts의 줍기 몸짓) 쿠폰은 손으로 옮겨 가고 상자는 색종이로 터짐.
 * 상자·빛은 모두 한 번에 그리고(인스턴싱), 가까운 것만 놓음.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { streetMaterial, U } from "./lit";

export interface CouponSpot {
  id: string;
  x: number;
  z: number;
  /** 같은 쿠폰끼리 같은 그림 */
  coupon: number;
  title: string;
  shop: string;
}
interface Item extends CouponSpot {
  px: number;
  pz: number;
  y: number;
  ry: number;
  set: boolean; // 자리를 찾았나
  fall: number; // 남은 높이 (m), 0이면 땅에
  land: number; // 내려앉은 뒤 지난 때
  seed: number;
  gone: number; // 집은 뒤 지난 때 (음수 = 그대로)
}

const TW = 0.2, TH = 0.1; // 쿠폰 크기
const BOX_H = 0.185;
const SHOW = 130, MAX = 40, P = 260;

function tint(g: THREE.BufferGeometry, c: string, m = 0) {
  const n = g.getAttribute("position").count, k = new THREE.Color(c), a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b, m], i * 4);
  g.setAttribute("aC", new THREE.BufferAttribute(a, 4));
  g.deleteAttribute("uv");
  return g.index ? g.toNonIndexed() : g;
}
/** 크라프트 상자 + 붉은 뚜껑 + 금빛 리본 */
function boxGeo() {
  const L: THREE.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, m = 0) => L.push(tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, m));
  box(0.3, 0.15, 0.22, 0, 0.075, 0, "#c0392f");
  box(0.318, 0.05, 0.238, 0, 0.16, 0, "#d64a3c");
  box(0.034, 0.152, 0.2235, 0, 0.076, 0, "#e8b64c", 1);
  box(0.3035, 0.152, 0.03, 0, 0.076, 0, "#e8b64c", 1);
  box(0.036, 0.0525, 0.2415, 0, 0.1605, 0, "#f0c766", 1);
  box(0.3215, 0.0525, 0.032, 0, 0.1605, 0, "#f0c766", 1);
  // 매듭: 고리 둘과 꼬리
  for (const s of [-1, 1]) {
    const t = new THREE.TorusGeometry(0.034, 0.0085, 5, 16).scale(1.35, 0.8, 1.7).rotateZ(s * 0.5).translate(s * 0.045, 0.205, 0.035);
    L.push(tint(t, "#f2cb6c", 1));
    L.push(tint(new THREE.BoxGeometry(0.018, 0.002, 0.075).rotateY(s * 0.55).translate(s * 0.03, 0.188, 0.078), "#f2cb6c", 1));
  }
  L.push(tint(new THREE.SphereGeometry(0.014, 8, 6).translate(0, 0.202, 0.035), "#f7d785", 1));
  return mergeGeometries(L)!;
}
/** 양옆이 둥글게 패인 표 (u, v는 그림 그대로) */
function ticketGeo() {
  const s = new THREE.Shape(), w = TW / 2, h = TH / 2, r = 0.011;
  s.moveTo(-w, -h);
  s.lineTo(w, -h);
  s.lineTo(w, -r);
  s.absarc(w, 0, r, -Math.PI / 2, Math.PI / 2, true);
  s.lineTo(w, h);
  s.lineTo(-w, h);
  s.lineTo(-w, r);
  s.absarc(-w, 0, r, Math.PI / 2, -Math.PI / 2, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.0016, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -0.0008);
  const p = g.getAttribute("position"), n = g.getAttribute("normal"), uv = g.getAttribute("uv");
  for (let i = 0; i < p.count; i++) uv.setXY(i, (n.getZ(i) < -0.5 ? -p.getX(i) : p.getX(i)) / TW + 0.5, p.getY(i) / TH + 0.5);
  return g;
}
function ticketTex(title: string, shop: string) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 384;
  const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 768, 384);
  g.addColorStop(0, "#f6d27a");
  g.addColorStop(0.45, "#fff0bf");
  g.addColorStop(1, "#e9b54c");
  x.fillStyle = g;
  x.fillRect(0, 0, 768, 384);
  x.strokeStyle = "#9c6a1c";
  x.lineWidth = 6;
  x.strokeRect(20, 20, 728, 344);
  x.lineWidth = 2;
  x.strokeRect(32, 32, 704, 320);
  // 오른쪽 뜯는 자리
  x.setLineDash([12, 10]);
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(590, 40);
  x.lineTo(590, 344);
  x.stroke();
  x.setLineDash([]);
  x.fillStyle = "#b8322a";
  x.textAlign = "center";
  x.textBaseline = "middle";
  const font = (px: number, w = 800) => `${w} ${px}px Pretendard, "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`;
  const fit = (t: string, px: number, w: number, y: number, max: number, wt = 800) => {
    do x.font = font(px, wt);
    while (x.measureText(t).width > max && (px -= 3) > 18);
    x.fillText(t, w, y);
  };
  fit(title, 78, 312, 196, 500);
  x.fillStyle = "#6b4412";
  fit(shop, 40, 312, 96, 480, 700);
  fit("COUPON", 34, 312, 300, 480, 700);
  x.save();
  x.translate(664, 192);
  x.rotate(-Math.PI / 2);
  x.fillStyle = "#b8322a";
  x.font = font(52);
  x.fillText("쿠폰", 0, 4);
  x.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function fadeTex(kind: "ring" | "beam" | "spark") {
  const c = document.createElement("canvas");
  c.width = kind === "beam" ? 4 : 128;
  c.height = 128;
  const x = c.getContext("2d")!;
  const g = kind === "beam" ? x.createLinearGradient(0, 0, 0, 128) : x.createRadialGradient(64, 64, 0, 64, 64, 64);
  const st: [number, number][] = kind === "beam" ? [[0, 0], [0.35, 0.05], [1, 0.75]] : kind === "ring" ? [[0, 0.5], [0.35, 0.28], [0.62, 0.12], [0.72, 0.75], [0.8, 0.12], [1, 0]] : [[0, 1], [0.2, 0.7], [0.5, 0.14], [1, 0]];
  for (const [k, a] of st) g.addColorStop(k, `rgba(255,255,255,${a})`);
  x.fillStyle = g;
  x.fillRect(0, 0, c.width, 128);
  return new THREE.CanvasTexture(c);
}

const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), e0 = new THREE.Euler();
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

export class Coupons {
  readonly group = new THREE.Group();
  private items = new Map<string, Item>();
  private box: THREE.InstancedMesh;
  private ring: THREE.InstancedMesh;
  private beam: THREE.InstancedMesh;
  private chute: THREE.InstancedMesh;
  private tk = new Map<number, { mesh: THREE.InstancedMesh; mat: THREE.MeshStandardMaterial; tex: THREE.Texture }>();
  private tGeo = ticketGeo();
  private boxMat: THREE.MeshStandardMaterial;
  private glow: THREE.MeshBasicMaterial[];
  private hand: THREE.Mesh | null = null;
  // 반짝이·색종이
  private pts: THREE.Points;
  private pv = new Float32Array(P * 4); // 속도, 남은 때
  private pn = 0;
  private emit = 0;
  /** 처음 온 것은 가까운 몇 개만 낙하산으로 */
  private shower = 6;
  private t = 0;

  constructor(
    /** 사람이 갈 수 있고 차도가 아닌 자리인가 */
    private free: (x: number, z: number) => boolean,
    private floor: (x: number, z: number) => number,
  ) {
    this.boxMat = streetMaterial({
      key: "coupon-box",
      vertHead: "attribute vec4 aC; varying vec4 vC; varying vec3 vP;",
      vert: "vC = aC; vP = position;",
      fragHead: "varying vec4 vC; varying vec3 vP;",
      frag: "diffuseColor.rgb = vC.rgb * (0.9 + 0.2 * vn(vP.xz * 160.0 + vP.y * 90.0)); sMetal = vC.a * 0.55; sRough = mix(0.62, 0.3, vC.a); sAO = 0.55 + 0.45 * smoothstep(0.0, 0.08, vP.y); sEmis = diffuseColor.rgb * uNight * 0.05;",
    });
    this.box = this.inst(boxGeo(), this.boxMat, true);
    const add = (t: THREE.Texture) => new THREE.MeshBasicMaterial({ map: t, color: "#ffcf5a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    this.glow = [add(fadeTex("ring")), add(fadeTex("beam"))];
    this.ring = this.inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.glow[0], false);
    this.beam = this.inst(new THREE.CylinderGeometry(0.05, 0.17, 1, 14, 1, true).translate(0, 0.5, 0), this.glow[1], false);
    // 낙하산: 여덟 쪽 천 + 줄
    const can = new THREE.SphereGeometry(0.46, 24, 6, 0, Math.PI * 2, 0, 1.15).scale(1, 0.8, 1).translate(0, 0.62, 0);
    const nI = tint(can, "#ffffff");
    const pos = nI.getAttribute("position"), col = nI.getAttribute("aC");
    for (let i = 0; i < pos.count; i += 3) {
      const a = Math.atan2(pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2), pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2));
      const red = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 8) % 2;
      for (let k = 0; k < 3; k++) col.setXYZW(i + k, red ? 0.72 : 0.9, red ? 0.08 : 0.86, red ? 0.07 : 0.78, 0);
    }
    const L = [nI];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, top = v0.set(Math.cos(a) * 0.42, 0.77, Math.sin(a) * 0.42), d = v1.set(Math.cos(a) * 0.06, 0.2, Math.sin(a) * 0.06).sub(top), l = d.length();
      const g = new THREE.CylinderGeometry(0.0022, 0.0022, l, 3).translate(0, l / 2, 0);
      g.applyQuaternion(q0.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(top.x, top.y, top.z);
      L.push(tint(g, "#d8d2c4"));
    }
    this.chute = this.inst(mergeGeometries(L)!, this.boxMat.clone() as THREE.MeshStandardMaterial, true);
    const cm = this.chute.material as THREE.MeshStandardMaterial;
    cm.onBeforeCompile = this.boxMat.onBeforeCompile;
    cm.customProgramCacheKey = this.boxMat.customProgramCacheKey;
    cm.side = THREE.DoubleSide;
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(P * 3).fill(-999), 3));
    pg.setAttribute("color", new THREE.BufferAttribute(new Float32Array(P * 3), 3));
    this.pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.055, map: fadeTex("spark"), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.pts.frustumCulled = false;
    this.group.add(this.pts);
    this.group.name = "coupons";
  }
  private inst(g: THREE.BufferGeometry, m: THREE.Material, shadow: boolean) {
    const o = new THREE.InstancedMesh(g, m, MAX);
    o.frustumCulled = false;
    o.count = 0;
    o.castShadow = o.receiveShadow = shadow;
    this.group.add(o);
    return o;
  }
  private kind(i: CouponSpot) {
    let k = this.tk.get(i.coupon);
    if (!k) {
      const tex = ticketTex(i.title, i.shop);
      const mat = streetMaterial({ key: "coupon-ticket", frag: "sRough = 0.34; sSpec = 0.07; sMetal = 0.12; sEmis = diffuseColor.rgb * mix(0.10, 0.06, uNight);" }, { map: tex, side: THREE.DoubleSide });
      const mesh = this.inst(this.tGeo, mat, true);
      this.tk.set(i.coupon, (k = { mesh, mat, tex }));
    }
    return k;
  }

  get count() {
    return this.items.size;
  }
  set(list: CouponSpot[]) {
    const keep = new Set(list.map((l) => l.id));
    for (const [id, i] of this.items) if (!keep.has(id) && i.gone < 0) this.items.delete(id);
    const late = this.t > 6; // 걷는 도중 새로 뿌려진 것
    for (const l of list) {
      if (this.items.has(l.id)) continue;
      let s = 0;
      for (const ch of l.id) s = (s * 31 + ch.charCodeAt(0)) % 9973;
      this.items.set(l.id, { ...l, px: l.x, pz: l.z, y: 0, ry: s, set: false, fall: late ? 15 : -1, land: 0, seed: s / 9973, gone: -1 });
    }
  }
  /** 사람 발 닿는 빈자리 찾기 (보도·광장 먼저) */
  private place(i: Item) {
    for (let k = 0; k < 700; k++) {
      const a = k * 2.39996 + i.seed * 6, r = 1.5 * Math.sqrt(k), x = i.x + Math.cos(a) * r, z = i.z + Math.sin(a) * r;
      if (!this.free(x, z)) continue;
      let near = false;
      for (const o of this.items.values()) if (o !== i && o.set && Math.hypot(o.px - x, o.pz - z) < 2.5) near = true;
      if (near) continue;
      i.px = x;
      i.pz = z;
      break;
    }
    i.y = this.floor(i.px, i.pz);
    i.set = true;
  }
  /** 걷는 사람 앞으로 낙하산을 태워 보냄 */
  bring(id: string, x: number, z: number) {
    const i = this.items.get(id);
    if (!i) return;
    i.px = x;
    i.pz = z;
    i.y = this.floor(x, z);
    i.set = true;
    i.fall = 5;
    i.land = 0;
  }
  at(id: string): { x: number; y: number; z: number; fall: number } | null {
    const i = this.items.get(id);
    return i && i.set && i.gone < 0 ? { x: i.px, y: i.y, z: i.pz, fall: Math.max(0, i.fall) } : null;
  }
  /** 손이 닿을 만큼 가까운 쿠폰 */
  near(x: number, z: number, R = 2.6): string | null {
    let best: string | null = null, bd = R;
    for (const i of this.items.values()) {
      if (!i.set || i.gone >= 0 || i.fall > 0.2) continue;
      const d = Math.hypot(i.px - x, i.pz - z);
      if (d < bd) [best, bd] = [i.id, d];
    }
    return best;
  }
  /** 미니맵에 찍을 자리 */
  spots() {
    return [...this.items.values()].filter((i) => i.gone < 0).map((i) => (i.set ? [i.px, i.pz] : [i.x, i.z]));
  }
  /** 바닥에서 집음: 상자는 터지고 쿠폰은 손으로 */
  take(id: string) {
    const i = this.items.get(id);
    if (!i) return;
    i.gone = 0;
    const k = this.kind(i);
    this.drop();
    this.hand = new THREE.Mesh(this.tGeo, k.mat);
    this.hand.castShadow = true;
    this.burst(i.px, i.y + 0.2, i.pz, 70, 1.7, true);
  }
  /** 사람 손에서 받는 쿠폰 한 장 */
  hold(c: Pick<CouponSpot, "coupon" | "title" | "shop">) {
    this.drop();
    this.hand = new THREE.Mesh(this.tGeo, this.kind(c as CouponSpot).mat);
    this.hand.castShadow = true;
    return this.hand;
  }
  /** 손에 든 쿠폰 (아바타 묶음에 붙임) */
  get held() {
    return this.hand;
  }
  drop() {
    this.hand?.removeFromParent();
    this.hand = null;
  }
  burst(x: number, y: number, z: number, n: number, v: number, paper = false) {
    const pos = this.pts.geometry.getAttribute("position"), col = this.pts.geometry.getAttribute("color");
    const g = 0.35 + 2.4 * (1 - U.uNight.value);
    for (let k = 0; k < n; k++) {
      const i = (this.pn = (this.pn + 1) % P), a = Math.random() * 6.283, s = v * (0.35 + 0.65 * Math.random());
      pos.setXYZ(i, x + Math.cos(a) * 0.05, y, z + Math.sin(a) * 0.05);
      const c = paper ? [[1, 0.75, 0.25], [1, 0.3, 0.25], [1, 0.95, 0.7], [0.35, 0.75, 1]][k % 4] : [1, 0.78, 0.32];
      col.setXYZ(i, c[0] * g, c[1] * g, c[2] * g);
      this.pv.set([Math.cos(a) * s * 0.7, s * (0.7 + Math.random() * 0.6), Math.sin(a) * s * 0.7, 0.7 + Math.random() * 0.7], i * 4);
    }
    pos.needsUpdate = col.needsUpdate = true;
  }

  update(t: number, dt: number, x: number, z: number, busy?: string) {
    this.t += dt;
    const day = 1 - U.uNight.value;
    this.glow[0].color.setRGB(1, 0.74, 0.26).multiplyScalar(0.3 + 1.5 * day);
    this.glow[1].color.setRGB(1, 0.8, 0.4).multiplyScalar(0.12 + 0.42 * day);
    let n = 0, made = 0, near: Item | null = null, nd = 14;
    const cnt = new Map<number, number>();
    const list = [...this.items.values()].map((i) => ({ i, d: Math.hypot((i.set ? i.px : i.x) - x, (i.set ? i.pz : i.z) - z) })).sort((a, b) => a.d - b.d);
    for (const { i, d } of list) {
      if (i.gone >= 0) {
        i.gone += dt;
        if (i.gone > 0.5) this.items.delete(i.id);
      }
      if (d > SHOW || n >= MAX) continue;
      if (!i.set) {
        if (made++ > 1) continue;
        this.place(i);
      }
      if (i.fall < 0) {
        // 처음엔 가까운 몇 개만 하늘에서 내려옴
        i.fall = this.shower > 0 && d > 5 ? 9 + (6 - this.shower--) * 2.4 : 0;
        if (!i.fall) i.land = 9;
      }
      if (i.fall > 0) {
        i.fall = Math.max(0, i.fall - dt * 2.7);
        if (!i.fall) this.burst(i.px, i.y + 0.05, i.pz, 12, 0.7);
      } else i.land += dt;
      if (d < nd && !i.fall && i.gone < 0) [near, nd] = [i, d];
      const sw = i.fall > 0 ? Math.min(1, i.fall / 2) : 0, a = Math.sin(t * 1.9 + i.seed * 9) * 0.22 * sw, b = Math.cos(t * 1.5 + i.seed * 5) * 0.16 * sw;
      // 내려앉으며 한 번 통, 그 뒤엔 가끔 들썩여 눈에 띄게
      const hop = i.land < 0.9 ? Math.abs(Math.sin(i.land * 7)) * 0.09 * Math.exp(-i.land * 4) : i.land > 3 ? Math.max(0, Math.sin(t * 5 + i.seed * 40)) * 0.02 * Math.max(0, Math.sin(t * 0.9 + i.seed * 6)) : 0;
      const k = i.gone >= 0 ? Math.max(0, 1 - i.gone * 3.4) * (1 + i.gone * 1.4) : 1;
      const y = i.y + i.fall + hop;
      q0.setFromEuler(e0.set(a, i.ry, b));
      this.box.setMatrixAt(n, k ? m4.compose(v0.set(i.px, y, i.pz), q0, v1.setScalar(1.12 * k)) : ZERO);
      // 상자에 꽂힌 쿠폰: 살짝 뒤로 기대어
      const tk = this.kind(i), c = cnt.get(i.coupon) ?? 0;
      if (i.gone < 0) {
        q1.setFromEuler(e0.set(-0.24, 0, 0.1)).premultiply(q0);
        tk.mesh.setMatrixAt(c, m4.compose(v0.set(0, BOX_H + 0.055, -0.045).multiplyScalar(1.12).applyQuaternion(q0).add(v1.set(i.px, y, i.pz)), q1, v1.setScalar(1)));
        cnt.set(i.coupon, c + 1);
      }
      const on = i.gone >= 0 || i.fall > 0.5 ? 0 : 1, far = i.id === busy ? 0 : Math.min(1, Math.max(0, (d - 1.2) / 3)); // 바로 앞에선 빛기둥을 걷음
      const pulse = 0.94 + 0.08 * Math.sin(t * 2.4 + i.seed * 7);
      this.ring.setMatrixAt(n, on ? m4.compose(v0.set(i.px, i.y + 0.025, i.pz), q0.identity(), v1.set(1.35 * pulse, 1, 1.35 * pulse)) : ZERO);
      this.beam.setMatrixAt(n, on && far > 0.02 ? m4.compose(v0.set(i.px, i.y + 0.02, i.pz), q0.identity(), v1.set(far, (2.6 + d * 0.06) * far, far)) : ZERO);
      // 낙하산: 내려앉으면 한쪽으로 스러짐
      const f = Math.max(0, 1 - i.land / 1.3);
      if (i.fall > 0 || f > 0) {
        q0.setFromEuler(e0.set(a + (1 - f) * 1.1, i.ry, b));
        this.chute.setMatrixAt(n, m4.compose(v0.set(i.px, y + 0.02 - (1 - f) * 0.12, i.pz), q0, v1.set(1.5 * (0.5 + 0.5 * f), 1.5 * Math.max(0.05, f), 1.5 * (0.5 + 0.5 * f))));
      } else this.chute.setMatrixAt(n, ZERO);
      n++;
    }
    for (const o of [this.box, this.ring, this.beam, this.chute]) {
      o.count = n;
      o.visible = n > 0;
      o.instanceMatrix.needsUpdate = true;
    }
    for (const [k, v] of this.tk) {
      v.mesh.count = cnt.get(k) ?? 0;
      v.mesh.visible = v.mesh.count > 0;
      v.mesh.instanceMatrix.needsUpdate = true;
    }
    // 가까운 상자 위로 금빛 먼지
    if (near) {
      this.emit += dt * 7;
      while (this.emit > 1) {
        this.emit--;
        const a = Math.random() * 6.28, r = 0.1 + Math.random() * 0.35;
        this.burst(near.px + Math.cos(a) * r, near.y + 0.05 + Math.random() * 0.2, near.pz + Math.sin(a) * r, 1, 0.22);
      }
    }
    const pos = this.pts.geometry.getAttribute("position"), col = this.pts.geometry.getAttribute("color"), V = this.pv;
    for (let i = 0; i < P; i++) {
      if (V[i * 4 + 3] <= 0) continue;
      V[i * 4 + 3] -= dt;
      V[i * 4 + 1] -= dt * 1.5;
      const dr = Math.exp(-dt * 1.6);
      V[i * 4] *= dr;
      V[i * 4 + 2] *= dr;
      pos.setXYZ(i, pos.getX(i) + V[i * 4] * dt, V[i * 4 + 3] <= 0 ? -999 : pos.getY(i) + V[i * 4 + 1] * dt, pos.getZ(i) + V[i * 4 + 2] * dt);
      const f = V[i * 4 + 3] < 0.4 ? Math.exp(-dt * 7) : 1;
      if (f < 1) col.setXYZ(i, col.getX(i) * f, col.getY(i) * f, col.getZ(i) * f);
    }
    pos.needsUpdate = col.needsUpdate = true;
  }
  dispose() {
    this.drop();
    for (const v of this.tk.values()) {
      v.mat.dispose();
      v.tex.dispose();
    }
    this.boxMat.dispose();
    (this.chute.material as THREE.Material).dispose();
    for (const m of this.glow) {
      m.map?.dispose();
      m.dispose();
    }
    const pm = this.pts.material as THREE.PointsMaterial;
    pm.map?.dispose();
    pm.dispose();
    this.pts.geometry.dispose();
    this.tGeo.dispose();
  }
}
