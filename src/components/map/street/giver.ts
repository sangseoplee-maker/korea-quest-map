/**
 * 쿠폰 나눠 주는 사람: 풍선 단 팻말을 들고 보도 한쪽에 서 있음 (한 번에 둘).
 * 가까이 가면 돌아보고, 말을 걸면 가위바위보 한 판(components/WalkGift.tsx). 이기면 쿠폰을 손으로 건넴.
 * 사람은 crowd.ts의 행인 가운데 맡은 일(job)이 있는 사람이라 비켜 가기·부딪힘·말 걸기가 그대로 됨. 여기서는 설 자리와 팻말·풍선만.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Life, Ped } from "./crowd";
import { streetMaterial } from "./lit";

export const HOSTS = 2;
const BW = 0.64, BH = 0.42, BY = 0.875; // 팻말 크기, 손에서 팻말 가운데까지
const ROD = 0.0125, TAIL = 0.24; // 막대 반지름(감아쥔 손 griphand.py RHO와 같게), 손 아래로 남는 길이
const TIE = BY + BH / 2 + 0.03, FACE = 0.016; // 풍선 묶는 데, 판은 막대 앞쪽에

function tint(g: THREE.BufferGeometry, c: string, m = 0) {
  const n = g.getAttribute("position").count, k = new THREE.Color(c), a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b, m], i * 4);
  g.setAttribute("aC", new THREE.BufferAttribute(a, 4));
  g.deleteAttribute("uv");
  return g.index ? g.toNonIndexed() : g;
}
/** 나무 막대와 팻말 테두리 (가운데 = 손아귀, 막대가 그 한가운데를 지남) */
function poleGeo() {
  const L = [tint(new THREE.CylinderGeometry(ROD, ROD, TIE + TAIL, 12, 1, true).translate(0, (TIE - TAIL) / 2, 0), "#a87a48"), tint(new THREE.SphereGeometry(ROD, 12, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, -TAIL, 0), "#a87a48")];
  const bar = (w: number, h: number, x: number, y: number) => L.push(tint(new THREE.BoxGeometry(w, h, 0.03).translate(x, BY + y, FACE), "#c8322b"));
  bar(BW + 0.03, 0.024, 0, BH / 2);
  bar(BW + 0.03, 0.024, 0, -BH / 2);
  bar(0.024, BH, BW / 2, 0);
  bar(0.024, BH, -BW / 2, 0);
  return mergeGeometries(L)!;
}
/** 앞뒤가 같은 글씨 판 */
function boardGeo() {
  return mergeGeometries([new THREE.PlaneGeometry(BW, BH).translate(0, BY, FACE + 0.008), new THREE.PlaneGeometry(BW, BH).rotateY(Math.PI).translate(0, BY, FACE - 0.03)])!;
}
/** 풍선 다섯 (가운데 = 묶은 자리) */
function balloonGeo() {
  const L: THREE.BufferGeometry[] = [], up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  const put: [number, number, number, number, string][] = [[0, 0.62, 0.02, 0.15, "#e23b36"], [-0.23, 0.45, 0.04, 0.135, "#f6c02f"], [0.22, 0.47, -0.05, 0.14, "#21a18d"], [-0.09, 0.43, -0.21, 0.13, "#f3efe6"], [0.1, 0.4, 0.2, 0.128, "#3a78d8"]];
  for (const [x, y, z, r, c] of put) {
    const g = new THREE.SphereGeometry(r, 20, 14), p = g.getAttribute("position");
    // 아래로 갈수록 갸름하게
    for (let i = 0; i < p.count; i++) {
      const v = p.getY(i) / r, k = v < 0 ? 1 - 0.2 * v * v : 1;
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * (v < 0 ? 1.26 : 1.06), p.getZ(i) * k);
    }
    g.computeVertexNormals();
    L.push(tint(g.translate(x, y, z), c, 1));
    const b = new THREE.Vector3(x, y - r * 1.26, z), l = b.length();
    L.push(tint(new THREE.ConeGeometry(0.016, 0.026, 8).translate(x, y - r * 1.27, z), c, 1));
    L.push(tint(new THREE.CylinderGeometry(0.0016, 0.0016, l, 3).translate(0, l / 2, 0).applyQuaternion(q.setFromUnitVectors(up, b.normalize())), "#d9d4c8"));
  }
  return mergeGeometries(L)!;
}

const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), e0 = new THREE.Euler();

export class Givers {
  readonly group = new THREE.Group();
  private pole: THREE.InstancedMesh;
  private board: THREE.InstancedMesh;
  private bal: THREE.InstancedMesh;
  private cv = document.createElement("canvas");
  private tex: THREE.CanvasTexture;
  private said = "";
  private retry = 0;
  private pop = [0, 0];

  constructor(
    private life: Life,
    /** 둘레 한 걸음이 비어 있는 보도인가 */
    private roomy: (x: number, z: number) => boolean,
  ) {
    this.cv.width = 768;
    this.cv.height = 504;
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    const body = streetMaterial({
      key: "giver",
      vertHead: "attribute vec4 aC; varying vec4 vC;",
      vert: "vC = aC;",
      fragHead: "varying vec4 vC;",
      frag: "diffuseColor.rgb = vC.rgb; sRough = mix(0.7, 0.2, vC.a); sSpec = mix(0.04, 0.07, vC.a); sEmis = vC.rgb * vC.a * mix(0.05, 0.03, uNight);",
    });
    const face = streetMaterial({ key: "giver-board", frag: "sRough = 0.6; sEmis = diffuseColor.rgb * mix(0.03, 0.05, uNight);" }, { map: this.tex });
    this.pole = this.inst(poleGeo(), body);
    this.board = this.inst(boardGeo(), face);
    this.bal = this.inst(balloonGeo(), body);
    this.group.name = "givers";
    this.text("🎟️", "");
  }
  private inst(g: THREE.BufferGeometry, m: THREE.Material) {
    const o = new THREE.InstancedMesh(g, m, HOSTS);
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = true;
    o.count = 0;
    this.group.add(o);
    return o;
  }
  /** 팻말 글씨 두 줄 */
  text(a: string, b: string) {
    if (this.said === a + "|" + b) return;
    this.said = a + "|" + b;
    const x = this.cv.getContext("2d")!, W = 768, H = 504;
    x.fillStyle = "#fff6d8";
    x.fillRect(0, 0, W, H);
    x.fillStyle = "#c8322b";
    x.fillRect(0, H * 0.56, W, H * 0.44);
    x.textAlign = "center";
    x.textBaseline = "middle";
    const line = (t: string, px: number, y: number, c: string) => {
      do x.font = `800 ${px}px Pretendard, "Noto Sans KR", "Noto Sans CJK KR", "Apple SD Gothic Neo", sans-serif`;
      while (x.measureText(t).width > W - 84 && (px -= 4) > 30);
      x.fillStyle = c;
      x.fillText(t, W / 2, y);
    };
    line(a, 132, H * 0.3, "#23242a");
    line(b, 124, H * 0.785, "#fff3c4");
    this.tex.needsUpdate = true;
  }
  /** 이겼을 때 풍선이 들썩 */
  cheer(p: Ped) {
    const i = this.life.hosts.indexOf(p);
    if (i >= 0) this.pop[i] = 1.4;
  }
  spots() {
    return this.life.hosts.filter((p) => p.job!.on && !p.job!.done).map((p) => [p.x, p.z]);
  }

  update(t: number, dt: number, x: number, z: number, yaw: number) {
    const H = this.life.hosts, fx = Math.sin(yaw), fz = Math.cos(yaw);
    this.retry -= dt;
    if (this.retry <= 0) {
      this.retry = 0.5;
      for (const [i, p] of H.entries()) {
        const j = p.job!, dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
        if (j.busy || (j.on && !(d > 135 || (j.done && d > 45 && dx * fx + dz * fz < 0)))) continue;
        // 처음 한 사람은 걷는 앞쪽 가까이, 그 뒤로는 저만치 앞에 (눈앞에서 불쑥 생기지 않게)
        const near = !j.on && !i && j.n === 0, o = H[1 - i];
        const s = this.life.curb(x, z, near ? 11 : 46, near ? 34 : 105, (u, v) => (!near || ((u - x) * fx + (v - z) * fz) / Math.hypot(u - x, v - z) > (j.miss < 2 ? 0.7 : 0)) && (!o?.job!.on || Math.hypot(o.x - u, o.z - v) > 40) && this.roomy(u, v));
        if (s) this.life.station(p, s.x, s.z, s.ry);
        else if (near && ++j.miss > 5) j.n = 1; // 앞이 막힌 골목이면 다른 데라도
        break;
      }
    }
    let n = 0;
    for (const [i, p] of H.entries()) {
      if (!p.job!.on || Math.hypot(p.x - x, p.z - z) > 150) continue;
      const [gx, gy, gz] = this.life.grip(p, t), d = Math.hypot(p.x - x, p.z - z);
      this.pop[i] = Math.max(0, this.pop[i] - dt);
      // 손님이 가까우면 팻말을 살랑살랑
      const w = Math.max(0, Math.min(1, (26 - d) / 10)) * (p.job!.busy ? 0.3 : 1) + this.pop[i], a = Math.sin(t * 2.6 + i * 2) * 0.05 * w, b = Math.sin(t * 1.7 + i) * 0.03 * w;
      q0.setFromEuler(e0.set(b + 0.03, p.ry, a, "YXZ"));
      m4.compose(v0.set(gx, gy, gz), q0, one);
      this.pole.setMatrixAt(n, m4);
      this.board.setMatrixAt(n, m4);
      v1.set(0, TIE, 0).applyQuaternion(q0).add(v0);
      q0.setFromEuler(e0.set(Math.sin(t * 0.9 + i * 3) * 0.09 + Math.sin(t * 7) * 0.05 * this.pop[i], p.ry + Math.sin(t * 0.37 + i) * 0.5, Math.cos(t * 1.13 + i * 5) * 0.1, "YXZ"));
      this.bal.setMatrixAt(n, m4.compose(v1, q0, one));
      n++;
    }
    for (const o of [this.pole, this.board, this.bal]) {
      o.count = n;
      o.visible = n > 0;
      o.instanceMatrix.needsUpdate = true;
    }
  }
  dispose() {
    for (const o of [this.pole, this.board, this.bal]) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
      o.dispose();
    }
    this.tex.dispose();
  }
}
