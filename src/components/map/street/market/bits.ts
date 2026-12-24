/** 시장 물건 뼈대(판·상자·통·기둥·천)를 한 덩어리로 모으는 통. 자리는 놓인 곳(가게 앞) 기준: x 옆, y 위, z 손님 쪽 */
import * as THREE from "three";
import { streetMaterial } from "../lit";

/** 재질 번호 */
export const M = { paint: 0, steel: 1, wood: 2, plastic: 3, foam: 4, stripe: 5, lamp: 6, tank: 7, iron: 8, skylight: 9, panel: 10, paper: 11, led: 12, cloth: 13, stone: 14, tile: 15, wicker: 16, broth: 17, crate: 18 } as const;
export type V3 = [number, number, number];

const HEX = new Map<string, V3>();
/** #rrggbb → 0~255 */
export const rgb = (h: string): V3 => {
  let c = HEX.get(h);
  if (!c) HEX.set(h, (c = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]));
  return c;
};
export interface At {
  x: number;
  y: number;
  z: number;
  ry: number;
}

export class Bits {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private uv: number[] = [];
  private idx: number[] = [];
  private o: At = { x: 0, y: 0, z: 0, ry: 0 };
  private c = 1;
  private s = 0;
  at(o: At) {
    this.o = o;
    this.c = Math.cos(o.ry);
    this.s = Math.sin(o.ry);
  }
  world(x: number, y: number, z: number): V3 {
    const { o, c, s } = this;
    return [o.x + x * c + z * s, o.y + y, o.z - x * s + z * c];
  }
  private v(p: V3, n: V3, c: V3, m: number, u: number, v: number) {
    const w = this.world(p[0], p[1], p[2]), k = this.pos.length / 3;
    this.pos.push(w[0], w[1], w[2]);
    this.nor.push(n[0] * this.c + n[2] * this.s, n[1], n[2] * this.c - n[0] * this.s);
    this.col.push(c[0], c[1], c[2], m);
    this.uv.push(u, v);
    return k;
  }
  get size() {
    return this.pos.length / 3;
  }
  /** a b c d: 밖에서 볼 때 반시계. 넓이 0이면 넣지 않음 */
  quad(a: V3, b: V3, c: V3, d: V3, col: string, m: number, uv: [number, number, number, number] = [0, 0, 1, 1], both = false) {
    const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
    const n: V3 = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(n[0], n[1], n[2]);
    if (l < 1e-7) return;
    n[0] /= l;
    n[1] /= l;
    n[2] /= l;
    const k = rgb(col);
    const put = (N: V3, flip: boolean) => {
      const i = this.v(a, N, k, m, uv[0], uv[1]);
      this.v(b, N, k, m, uv[2], uv[1]);
      this.v(c, N, k, m, uv[2], uv[3]);
      this.v(d, N, k, m, uv[0], uv[3]);
      if (flip) this.idx.push(i, i + 2, i + 1, i, i + 3, i + 2);
      else this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    };
    put(n, false);
    if (both) put([-n[0], -n[1], -n[2]], true);
  }
  /** 상자: 가운데 x·z, 바닥 y. ry로 돌리고 bottom이면 밑면도 */
  box(x: number, y: number, z: number, w: number, h: number, d: number, col: string, m: number = M.paint, bottom = false, ry = 0) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const P = (i: number, j: number, k: number): V3 => {
      const a = (i * w) / 2, b = (k * d) / 2;
      return [x + a * c + b * s, y + (j ? h : 0), z - a * s + b * c];
    };
    this.quad(P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1), col, m, [0, 0, w, h]);
    this.quad(P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1), col, m, [0, 0, w, h]);
    this.quad(P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1), col, m, [0, 0, d, h]);
    this.quad(P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1), col, m, [0, 0, d, h]);
    this.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), col, m, [0, 0, w, d]);
    if (bottom) this.quad(P(-1, 0, -1), P(1, 0, -1), P(1, 0, 1), P(-1, 0, 1), col, m, [0, 0, w, d]);
  }
  /** 통·원뿔 토막 (r0 아래, r1 위). open이면 속이 빈 대야 (바닥 두께 t) */
  cyl(x: number, y: number, z: number, r0: number, r1: number, h: number, col: string, m: number = M.paint, n = 10, open = false, top?: string) {
    const k = rgb(col), sl = (r0 - r1) / Math.max(h, 1e-3), l = Math.hypot(1, sl);
    const ring = (r: number, yy: number, N: (a: number) => V3, u: number, c = k) => {
      const i0 = this.size;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * 6.2832;
        this.v([x + Math.sin(a) * r, yy, z + Math.cos(a) * r], N(a), c, m, (i / n) * 6.28 * r, u);
      }
      return i0;
    };
    const wall = (ra: number, ya: number, rb: number, yb: number, N: (a: number) => V3, flip = false) => {
      const a = ring(ra, ya, N, 0), b = ring(rb, yb, N, h);
      for (let i = 0; i < n; i++) {
        if (flip) this.idx.push(a + i, b + i + 1, a + i + 1, a + i, b + i, b + i + 1);
        else this.idx.push(a + i, a + i + 1, b + i + 1, a + i, b + i + 1, b + i);
      }
    };
    wall(r0, y, r1, y + h, (a) => [Math.sin(a) / l, sl / l, Math.cos(a) / l]);
    const cap = (r: number, yy: number, c: V3) => {
      if (r < 1e-3) return;
      const i0 = ring(r, yy, () => [0, 1, 0], 0, c), o = this.v([x, yy, z], [0, 1, 0], c, m, 0, 0);
      for (let i = 0; i < n; i++) this.idx.push(o, i0 + i, i0 + i + 1);
    };
    if (open) {
      const t = 0.012;
      wall(r0 - t, y + 0.015, r1 - t, y + h, (a) => [-Math.sin(a), 0, -Math.cos(a)], true);
      cap(r0 - t, y + 0.015, top ? rgb(top) : k);
      const a = ring(r1, y + h, () => [0, 1, 0], 0), b = ring(r1 - t, y + h, () => [0, 1, 0], 0);
      for (let i = 0; i < n; i++) this.idx.push(a + i, a + i + 1, b + i + 1, a + i, b + i + 1, b + i);
    } else cap(r1, y + h, top ? rgb(top) : k);
  }
  /** 두 점을 잇는 네모 막대 */
  bar(a: V3, b: V3, r: number, col: string, m: number = M.steel) {
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]);
    if (l < 1e-4) return;
    d[0] /= l;
    d[1] /= l;
    d[2] /= l;
    const h: V3 = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let u: V3 = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]];
    const q = Math.hypot(u[0], u[1], u[2]);
    u = [(u[0] / q) * r, (u[1] / q) * r, (u[2] / q) * r];
    const v: V3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const P = (p: V3, i: number, j: number): V3 => [p[0] + u[0] * i + v[0] * j, p[1] + u[1] * i + v[1] * j, p[2] + u[2] * i + v[2] * j];
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) {
      const [i0, j0] = C[i], [i1, j1] = C[(i + 1) % 4];
      this.quad(P(a, i0, j0), P(a, i1, j1), P(b, i1, j1), P(b, i0, j0), col, m, [0, 0, r * 2, l]);
    }
  }
  /** 처진 줄 */
  wire(a: V3, b: V3, sag: number, r: number, col = "#17181a", n = 6) {
    let p = a;
    for (let i = 1; i <= n; i++) {
      const t = i / n, q: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
      this.bar(p, q, r, col, M.paint);
      p = q;
    }
  }
  /** 전구 */
  bulb(x: number, y: number, z: number, r = 0.045, col = "#ffd79a") {
    const n = 7, k = rgb(col), R = [[0, 1], [0.7, 0.72], [1, 0.1], [0.72, -0.62], [0, -0.95]];
    const i0 = this.size;
    for (const [q, h] of R) for (let i = 0; i <= n; i++) {
      const a = (i / n) * 6.2832, l = Math.hypot(q, h);
      this.v([x + Math.sin(a) * q * r, y + h * r, z + Math.cos(a) * q * r], [(Math.sin(a) * q) / l, h / l, (Math.cos(a) * q) / l], k, M.lamp, 0, 0);
    }
    for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) {
      const b = i0 + j * (n + 1) + i, a = b + n + 1;
      if (j < 3) this.idx.push(a, a + 1, b + 1);
      if (j > 0 && j <= 3) this.idx.push(a, b + 1, b);
      if (j === 3) this.idx.push(b, a, b + 1);
    }
  }
  geometry() {
    if (!this.idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(this.nor.map((v) => Math.round(v * 127))), 3, true));
    g.setAttribute("aC", new THREE.BufferAttribute(new Uint8Array(this.col), 4, false));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

export function bitsMaterial() {
  return streetMaterial(
    {
      key: "mkbits",
      vertHead: "attribute vec4 aC; varying vec3 vC; flat varying float vM; varying vec2 vU; varying vec3 vNw;",
      vertEnd: "vC = pow(aC.rgb / 255.0, vec3(2.2)); vM = floor(aC.a + 0.5); vU = uv; vNw = objectNormal;",
      fragHead: "varying vec3 vC; flat varying float vM; varying vec2 vU; varying vec3 vNw;",
      frag: `
  vec3 c = vC; float d = length(vW - uEye);
  float n = vn(vW.xz * 7.0 + vW.y * 5.0), fine = vn(vU * 60.0);
  sAO = 0.85; sRough = 0.75;
  if (vM < 0.5) { c *= 0.84 + 0.26 * n; sRough = 0.6; }
  else if (vM < 1.5) { // 스텐
    float br = vn(vec2(vU.x * 6.0, vU.y * 240.0)); c *= 0.8 + 0.3 * br; sMetal = 0.85; sRough = 0.24 + 0.16 * br + 0.12 * n;
  } else if (vM < 2.5) { float g = vn(vec2(vU.x * 3.0, vU.y * 70.0)) * 0.6 + vn(vec2(vU.x * 9.0, vU.y * 190.0)) * 0.4; c *= 0.55 + 0.75 * g; sRough = 0.7; }
  else if (vM < 3.5) { c *= 0.9 + 0.16 * n; sRough = 0.34; sSpec = 0.05; }
  else if (vM < 4.5) { c *= 0.88 + 0.14 * fine; sRough = 0.85; }
  else if (vM < 5.5) { // 줄무늬 차양
    float k = step(0.5, fract(vU.x / 0.36)); c = mix(c, vec3(0.82, 0.8, 0.75), k) * (0.75 + 0.3 * n); sRough = 0.7;
    sEmis = c * 0.22 * (1.0 - uNight);
  } else if (vM < 6.5) { sEmis = c * mix(3.0, 2.4, uNight); c *= 0.2; }
  else if (vM < 7.5) { // 수조: 푸른 물속에 물고기 그림자와 공기방울
    vec2 p = vU; float t = uTime;
    c = mix(vec3(0.02, 0.08, 0.12), vec3(0.09, 0.29, 0.36), smoothstep(0.0, 0.7, p.y)) * (0.8 + 0.4 * vn(vec2(p.x * 5.0 + t * 0.3, p.y * 9.0 - t * 0.2)));
    for (int i = 0; i < 7; i++) {
      float fi = float(i), sp = (0.03 + 0.03 * h21(vec2(fi, 3.0))) * (mod(fi, 2.0) * 2.0 - 1.0);
      vec2 q = p - vec2(mod(fi * 0.23 + floor(vC.r * 90.0) * 0.37 + t * sp, 1.3) - 0.15, 0.10 + 0.07 * fi + 0.015 * sin(t * 1.3 + fi));
      q.x *= sign(sp); q /= vec2(0.13, 0.034);
      float bd = 1.0 - smoothstep(0.75, 1.0, length(q)); float tl = step(-1.5, q.x) * step(q.x, -0.85) * step(abs(q.y), (-q.x - 0.75) * 1.1);
      c = mix(c, mix(vec3(0.05, 0.05, 0.045), vec3(0.5, 0.5, 0.42), smoothstep(0.2, -0.7, q.y)), max(bd, tl) * 0.9);
    }
    vec2 b = vec2(p.x * 26.0, p.y * 26.0 - t * 5.0); float br = length(fract(b) - 0.5 - 0.2 * (h22(floor(b)) - 0.5)); c += vec3(0.5, 0.6, 0.65) * step(h21(floor(b) + 7.0), 0.12) * (1.0 - smoothstep(0.1, 0.22, br)) * step(0.8, fract(p.x * 1.7 + 0.1));
    sEmis = c * (0.75 + 0.6 * uNight); c *= 0.3; sRough = 0.06; sSpec = 0.05;
  } else if (vM < 8.5) { c *= 0.6 + 0.8 * vn(vU * 9.0); sRough = 0.25 + 0.3 * n; sMetal = 0.4; sSpec = 0.07; }
  else if (vM < 9.5) { // 비치는 지붕판: 낮엔 하늘빛이 스며 환함
    float rib = smoothstep(0.42, 0.5, abs(fract(vU.x / 0.21) - 0.5)); float dirt = fbm(vW.xz * 0.7);
    c *= (0.86 - 0.12 * rib) * (0.8 + 0.3 * dirt); c *= vec3(1.0, 0.97, 0.88); sEmis = c * (1.0 - uNight) * mix(0.42, 0.22, clamp(uWet, 0.0, 1.0)) * step(vNw.y, 0.35); sRough = 0.5;
  } else if (vM < 10.5) { // 천장·벽 판
    vec2 g = abs(fract(vU / vec2(0.6, 0.3)) - 0.5); c *= (0.92 + 0.1 * n) * (1.0 - 0.3 * smoothstep(0.48, 0.5, max(g.x, g.y))); sRough = 0.4; }
  else if (vM < 11.5) { // 골판지 상자: 테이프·인쇄 띠
    float tp = 1.0 - smoothstep(0.022, 0.03, abs(vU.x - 0.24)); c *= 0.78 + 0.3 * n + 0.1 * fine; c = mix(c, vec3(0.42, 0.33, 0.2), tp * 0.55);
    float pr = step(0.09, vU.y) * step(vU.y, 0.17) * step(0.06, vU.x) * step(vU.x, 0.2) * step(0.45, h21(floor(vU * vec2(70.0, 24.0)))); c *= 1.0 - 0.6 * pr; sRough = 0.95;
  }
  else if (vM < 12.5) { sEmis = c * mix(1.5, 1.3, uNight); c *= 0.3; }
  else if (vM < 13.5) { c *= 0.72 + 0.4 * n; c *= 0.94 + 0.12 * vn(vU * 400.0); sRough = 0.9; }
  else if (vM < 14.5) { vec2 g = fract(vU / vec2(0.9, 0.45)); c *= (0.82 + 0.3 * n) * (0.9 + 0.2 * h21(floor(vU / vec2(0.9, 0.45)))) * (1.0 - 0.35 * step(min(g.x * 2.0, g.y), 0.025)); sRough = 0.45; sSpec = 0.05; }
  else if (vM < 15.5) { vec2 g = fract(vU / 0.1); c *= (0.86 + 0.24 * h21(floor(vU / 0.1))) * (1.0 - 0.4 * step(min(g.x, g.y), 0.06)); sRough = 0.22; sSpec = 0.05; }
  else if (vM < 16.5) { float w = sin(vU.x * 190.0) * sin(vU.y * 190.0); c *= 0.7 + 0.35 * w * smoothstep(9.0, 2.0, d) + 0.2 * n; sRough = 0.8; }
  else if (vM > 17.5) { // 플라스틱 상자: 구멍 난 옆면
    vec2 g = fract(vU / vec2(0.055, 0.075)); float hole = step(0.18, g.x) * step(g.x, 0.82) * step(0.2, g.y) * step(g.y, 0.8) * step(0.03, vU.y) * smoothstep(11.0, 5.0, d); c *= (0.8 + 0.25 * n) * (1.0 - 0.72 * hole) * (1.0 - 0.2 * smoothstep(5.0, 11.0, d)); sRough = 0.45; }
  else { c *= 0.75 + 0.5 * vn(vU * 11.0 + uTime * 0.35); sRough = 0.08; sSpec = 0.05; }
  diffuseColor.rgb = c;
  sRough = mix(sRough, sRough * 0.8, uWet * 0.5);`,
    },
  );
}
