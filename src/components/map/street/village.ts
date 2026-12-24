/**
 * 강원·제주의 낮은 집 지붕: 골슬레이트·함석(파랑·주황·초록 칠), 기와, 새끼줄로 얽은 초가.
 * 벽은 facade가 그대로 짓고, 여기서는 벽 위에 비탈지붕과 박공 벽만 얹음. ㄱ·ㄷ자 집은 네모 몇 개로 나눠 지붕을 겹침.
 */
import * as THREE from "three";
import { hanokUnits } from "../hanokKit";
import { hash, type StreetField } from "./field";
import { streetMaterial } from "./lit";
import type { StreetZone } from "./zones";

/** 0 골슬레이트 1 기와 2 초가 3 함석 */
export type Pitch = 0 | 1 | 2 | 3;
/** 이 집이 비탈지붕인가 (아니면 -1) */
export function pitchOf(H: number, A: number, i: number, z: StreetZone, jeju: boolean): Pitch | -1 {
  if (H > 8.6 || A < 18 || A > 460) return -1;
  const r = hash(i * 29 + 13), r2 = hash(i * 43 + 7);
  if (z.look === "choga") return r < 0.9 ? 2 : 0;
  const p = z.look === "village" ? 0.74 : z.look === "jeju" ? 0.72 : z.look === "white" ? 0.3 : z.look === "old" || z.look === "" ? 0.26 : 0.1;
  if (r > p * (A > 260 ? 0.55 : 1)) return -1;
  return jeju ? (r2 < 0.6 ? 0 : r2 < 0.86 ? 1 : 3) : r2 < 0.34 ? 0 : r2 < 0.78 ? 1 : 3;
}

export function villageMaterial() {
  return streetMaterial({
    key: "village",
    vertHead: "attribute vec3 aR; attribute vec4 aQ; varying vec3 vR; varying vec4 vQr;",
    vertEnd: "vR = aR; vQr = aQ;",
    fragHead: "varying vec3 vR; varying vec4 vQr;", // 처마 따라, 비탈 따라(처마 0), 종류, 씨앗
    frag: `
  float k = floor(vQr.z + 0.5), u = vQr.x, v = vQr.y;
  float px = max(length(vec2(dFdx(u), dFdy(u))), length(vec2(dFdx(v), dFdy(v))));
  vec2 S = vec2(u + vQr.w * 37.0, v);
  float n = fbm(S * 0.7), n2 = vn(S * vec2(5.0, 1.3)), fine = vn(S * 17.0);
  vec3 c = vR, up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  vec3 tu = (dFdx(vW) * dFdy(v) - dFdy(vW) * dFdx(v)) * (dFdx(u) * dFdy(v) - dFdy(u) * dFdx(v) < 0.0 ? -1.0 : 1.0); float tl = length(tu); tu = tl > 1e-9 ? tu / tl : vec3(0.0); // u가 늘어나는 쪽
  float nk = 0.0, sh = 1.0;
  sRough = 0.85; sSpec = 0.035;
  if (k < 0.5) { // 골슬레이트
    float w = u / 0.13 * 6.2832, f = 1.0 - smoothstep(0.02, 0.07, px);
    nk = cos(w) * 0.75 * f; sh = mix(0.93, 0.80 + 0.20 * sin(w), f);
    float lap = fract(v / 1.25); sh *= 1.0 - 0.30 * smoothstep(0.03 + px, 0.0, lap) ;
    float old = smoothstep(0.42, 0.75, n + 0.25 * n2 - 0.1 * vQr.w);
    c = mix(c, mix(vec3(0.20, 0.195, 0.185), vec3(0.10, 0.095, 0.085), fine), old * 0.75); // 칠이 벗겨진 회색·이끼
    c *= 0.78 + 0.35 * n2;
  } else if (k < 1.5) { // 기와
    float f = 1.0 - smoothstep(0.03, 0.12, px), a = fract(u / 0.24), b = fract(v / 0.30);
    nk = cos(a * 6.2832) * 0.9 * f; sh = mix(0.86, (0.66 + 0.34 * sin(a * 6.2832)) * (0.62 + 0.38 * smoothstep(0.0, 0.16, b)), f);
    c *= (0.72 + 0.4 * n) * (0.85 + 0.3 * h21(vec2(floor(u / 0.24), floor(v / 0.30)))); sRough = 0.6;
  } else if (k < 2.5) { // 초가: 띠풀 결 + 바둑판으로 얽은 새끼줄
    float st = vn(vec2(u * 26.0, v * 3.0)) * 0.6 + vn(vec2(u * 60.0 + 5.0, v * 7.0)) * 0.4;
    c = mix(vec3(0.185, 0.145, 0.088), vec3(0.42, 0.345, 0.225), st) * (0.68 + 0.6 * n);
    vec2 q = vec2(u, v) / 0.34; vec2 g = abs(fract(q) - 0.5); float d = min(g.x, g.y) * 0.34;
    float rope = 1.0 - smoothstep(0.016, 0.024 + px, abs(d)), sha = 1.0 - smoothstep(0.02, 0.055 + px, d);
    float f = 1.0 - smoothstep(0.05, 0.16, px);
    c *= 1.0 - 0.38 * sha * f; c = mix(c, vec3(0.40, 0.33, 0.21) * (0.6 + 0.6 * fine), rope * f * 0.9);
    sRough = 0.97;
  } else if (k < 3.5) { // 함석 (거멀접기 줄)
    float a = abs(fract(u / 0.42) - 0.5) * 0.42, f = 1.0 - smoothstep(0.03, 0.12, px);
    sh = 1.0 - 0.35 * (1.0 - smoothstep(0.004, 0.014 + px, abs(0.21 - a))) * f; c *= 0.86 + 0.24 * n; sRough = 0.42; sMetal = 0.15; sSpec = 0.05;
  } else if (k < 4.5) { c *= 0.75 + 0.4 * n; sAO = 0.55; } // 처마 밑·마구리
  else { c *= (0.8 + 0.3 * n) * (0.9 + 0.2 * fine); } // 박공 벽
  diffuseColor.rgb = c * sh;
  if (abs(nk) > 0.001) normal = normalize(normal + (viewMatrix * vec4(tu, 0.0)).xyz * nk * 0.55);
  float wy = (vec4(normal, 0.0) * viewMatrix).y;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.83, 0.88), uSnow * 0.9 * smoothstep(0.35, 0.65, wy));
  sRough = mix(sRough, sRough * 0.45, uWet * step(0.3, wy)); diffuseColor.rgb *= 1.0 - 0.25 * uWet;`,
  }, { side: THREE.DoubleSide });
}

const PAINT: [number, number, number][] = [[0.42, 0.13, 0.05], [0.05, 0.15, 0.34], [0.06, 0.20, 0.12], [0.20, 0.19, 0.18], [0.30, 0.10, 0.07], [0.09, 0.24, 0.33], [0.14, 0.135, 0.13], [0.36, 0.17, 0.09]];
const TILE: [number, number, number][] = [[0.075, 0.075, 0.08], [0.26, 0.10, 0.06], [0.055, 0.07, 0.10], [0.30, 0.15, 0.09], [0.10, 0.095, 0.09]];

/** 비탈지붕 집들의 지붕 (H0: 벽 윗선까지 높이) */
export function buildVillage(f: StreetField, ids: number[], heightAt: (x: number, z: number) => number, y0: number, mat: THREE.Material): THREE.Mesh | null {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], Q: number[] = [], idx: number[] = [];
  type V3 = [number, number, number];
  for (const i of ids) {
    const kind = f.pitch.get(i);
    if (kind === undefined) continue;
    const b = f.data.b[i], seed = hash(i * 17 + 5);
    const y = y0 + f.base(i, heightAt) + Math.max(2.6, b[0]) - 0.03;
    const c = kind === 1 ? TILE[Math.floor(seed * TILE.length)] : PAINT[Math.floor(seed * PAINT.length)];
    const units = hanokUnits(b.slice(2));
    units.forEach((u, ui) => {
      const cs = Math.cos(u.ang), sn = Math.sin(u.ang);
      const W = (lx: number, ly: number, lz: number): V3 => [u.cx + lx * cs - lz * sn, y + ly, u.cz + lx * sn + lz * cs];
      const o = kind === 2 ? 0.42 : 0.46, A = u.A + o, B = u.B + o;
      const face = (P: V3[], uv: [number, number][], k: number, cc: V3 = c) => {
        // 면 방향: 모든 꼭짓점으로 (겹친 점이 있어도 0이 되지 않게)
        const n: V3 = [0, 0, 0];
        P.forEach((a, j) => {
          const q = P[(j + 1) % P.length];
          n[0] += (a[1] - q[1]) * (a[2] + q[2]);
          n[1] += (a[2] - q[2]) * (a[0] + q[0]);
          n[2] += (a[0] - q[0]) * (a[1] + q[1]);
        });
        const L = Math.hypot(...n), s = pos.length / 3;
        if (L < 1e-5) return;
        P.forEach((v, j) => {
          pos.push(...v);
          nor.push(n[0] / L, n[1] / L, n[2] / L);
          col.push(...cc);
          Q.push(uv[j][0], uv[j][1], k, seed);
        });
        for (let j = 1; j + 1 < P.length; j++) idx.push(s, s + j, s + j + 1);
      };
      if (kind === 2) {
        // 초가: 둥글게 부푼 지붕 (가장자리는 두툼하게 꺾임)
        const nx = 16, nz = 10, rise = Math.min(1.75, 0.62 + B * 0.33), s = pos.length / 3, th = 0.34, R = A - B;
        const hgt = (x: number, z: number) => {
          const ex = Math.max(0, Math.abs(x) - R) / B, d = Math.min(1, Math.pow(Math.pow(ex, 2.6) + Math.pow(Math.abs(z) / B, 2.6), 1 / 2.6));
          return th + rise * (1 - Math.pow(d, 1.75));
        };
        const E = (t: number) => Math.sign(t) * (1 - Math.pow(1 - Math.abs(t), 1.35)); // 가장자리를 촘촘히
        for (let j = 0; j <= nz; j++)
          for (let k = 0; k <= nx; k++) {
            // 모서리를 둥글린 네모
            let x = E((k / nx) * 2 - 1) * A, z = E((j / nz) * 2 - 1) * B;
            const ax = Math.abs(x) - (A - 0.9), az = Math.abs(z) - (B - 0.9);
            if (ax > 0 && az > 0) {
              const m = Math.max(ax, az), h = Math.hypot(ax, az);
              x -= Math.sign(x) * (ax - (ax * m) / h);
              z -= Math.sign(z) * (az - (az * m) / h);
            }
            const e = 0.05, h = hgt(x, z), gx = (hgt(x + e, z) - h) / e, gz = (hgt(x, z + e) - h) / e, L = Math.hypot(gx, 1, gz);
            pos.push(...W(x, h, z));
            nor.push((-gx * cs + gz * sn) / L, 1 / L, (-gx * sn - gz * cs) / L);
            col.push(1, 1, 1);
            Q.push(x, z, 2, seed);
          }
        const w = nx + 1;
        for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) idx.push(s + j * w + k, s + (j + 1) * w + k, s + j * w + k + 1, s + j * w + k + 1, s + (j + 1) * w + k, s + (j + 1) * w + k + 1);
        // 처마 두께와 밑면
        const rim: number[] = [];
        for (let k = 0; k <= nx; k++) rim.push(k);
        for (let j = 1; j <= nz; j++) rim.push(j * w + nx);
        for (let k = nx - 1; k >= 0; k--) rim.push(nz * w + k);
        for (let j = nz - 1; j >= 0; j--) rim.push(j * w);
        for (let e = 0; e + 1 < rim.length; e++) {
          const p = rim[e] + s, q = rim[e + 1] + s;
          const a: V3 = [pos[p * 3], pos[p * 3 + 1], pos[p * 3 + 2]], d: V3 = [pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]];
          face([a, d, [d[0], y - 0.03, d[2]], [a[0], y - 0.03, a[2]]], [[e * 0.6, 0.17], [e * 0.6 + 0.6, 0.17], [e * 0.6 + 0.6, 0.0], [e * 0.6, 0.0]], 2);
        }
        face([W(-A + 0.2, -0.02, -B + 0.2), W(A - 0.2, -0.02, -B + 0.2), W(A - 0.2, -0.02, B - 0.2), W(-A + 0.2, -0.02, B - 0.2)], [[0, 0], [1, 0], [1, 1], [0, 1]], 4, [0.12, 0.09, 0.06]);
        return;
      }
      const t = kind === 1 ? 0.52 : 0.36, rise = Math.min(kind === 1 ? 2.6 : 1.9, B * t);
      const gable = f.opt.city !== "jeju" ? hash(i * 7 + 91) < 0.55 : hash(i * 7 + 91) < 0.22;
      const r = gable ? A : Math.max(0, A - B), sl = Math.hypot(B, rise), e0 = 0.02 + ui * 0.015;
      const R0 = W(-r, rise + e0, 0), R1 = W(r, rise + e0, 0);
      const a = W(-A, e0, -B), d = W(A, e0, -B), g = W(A, e0, B), h = W(-A, e0, B);
      face([a, R0, R1, d], [[-A, 0], [-r, sl], [r, sl], [A, 0]], kind);
      face([g, R1, R0, h], [[A, 0], [r, sl], [-r, sl], [-A, 0]], kind);
      if (!gable) {
        const s2 = Math.hypot(A - r, rise);
        face([d, R1, g], [[-B, 0], [0, s2], [B, 0]], kind);
        face([h, R0, a], [[B, 0], [0, s2], [-B, 0]], kind);
      } else {
        // 박공 벽 (벽 자리까지 들여서)
        const wc: V3 = [0.5, 0.48, 0.44];
        for (const sg of [-1, 1]) {
          const x = sg * u.A * 0.995, z = u.B, yy = (rise * (B - z)) / B + e0 - 0.02;
          const P = [W(x, 0, z), W(x, 0, -z), W(x, yy, -z), W(x, rise + e0 - 0.03, 0), W(x, yy, z)];
          face(sg > 0 ? P : [...P].reverse(), P.map((_, j) => [j, 0] as [number, number]), 5, wc);
        }
      }
      // 처마 끝판과 밑면
      const T = kind === 1 ? 0.16 : 0.09, q = [a, d, g, h], dark: V3 = [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8];
      for (let e = 0; e < 4; e++) {
        if (gable && e % 2) continue;
        const m = q[e], n = q[(e + 1) % 4];
        face([m, n, [n[0], n[1] - T, n[2]], [m[0], m[1] - T, m[2]]], [[0, 0], [1, 0], [1, 1], [0, 1]], 4, dark);
      }
      if (gable)
        for (const [p, m] of [[a, R0], [R0, h], [g, R1], [R1, d]] as [V3, V3][]) face([p, m, [m[0], m[1] - T, m[2]], [p[0], p[1] - T, p[2]]], [[0, 0], [1, 0], [1, 1], [0, 1]], 4, dark);
      const l = (v: V3): V3 => [v[0], v[1] - T * 0.6, v[2]];
      face([l(a), l(d), l(g), l(h)], [[0, 0], [1, 0], [1, 1], [0, 1]], 4, [0.34, 0.33, 0.31]);
      if (kind === 1) {
        // 용마루
        const w = 0.13, k = 0.12;
        for (const s of [-1, 1]) face(s > 0 ? [W(-r, rise + e0 + k, 0), W(-r, rise + e0 - 0.05, s * w), W(r, rise + e0 - 0.05, s * w), W(r, rise + e0 + k, 0)] : [W(r, rise + e0 + k, 0), W(r, rise + e0 - 0.05, s * w), W(-r, rise + e0 - 0.05, s * w), W(-r, rise + e0 + k, 0)], [[0, 0], [0, 1], [1, 1], [1, 0]], 4, c);
      }
    });
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("aR", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("aQ", new THREE.Float32BufferAttribute(Q, 4));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  m.matrixAutoUpdate = false;
  return m;
}
