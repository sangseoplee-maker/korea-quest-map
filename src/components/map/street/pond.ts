/**
 * 연못: 지도에서 물인 자리(경회루·향원정·부용지 등)를 땅에서 도려내고, 잔물결이 이는 물과 돌 호안을 넣음.
 * 물 위 반사는 둘레를 찍어 둔 그림(환경 반사)에 더해 화면 공간 반사(wet.ts)가 가까운 전각을 비춰 줌.
 */
import * as THREE from "three";
import type { Band } from "../carve";
import { streetMaterial } from "./lit";

export interface Pond {
  poly: number[];
  band: Band;
  x: number;
  z: number;
  r: number;
}

/** 다각형을 x마다 북쪽·남쪽 끝 두 줄로 (연못은 대개 볼록함) */
export function pondOf(p: number[]): Pond | null {
  let x0 = 1e9, x1 = -1e9, zmin = 1e9, zmax = -1e9, a = 0;
  for (let i = 0, j = p.length - 2; i + 1 < p.length; j = i, i += 2) {
    x0 = Math.min(x0, p[i]);
    x1 = Math.max(x1, p[i]);
    zmin = Math.min(zmin, p[i + 1]);
    zmax = Math.max(zmax, p[i + 1]);
    a += p[j] * p[i + 1] - p[i] * p[j + 1];
  }
  if (Math.abs(a) / 2 < 40 || x1 - x0 < 3) return null;
  const k = Math.min(120, Math.ceil((x1 - x0) / 1.5)), dx = (x1 - x0) / k;
  const n = new Float32Array(k + 1), s = new Float32Array(k + 1);
  for (let i = 0; i <= k; i++) {
    const x = Math.max(x0 + 0.02, Math.min(x1 - 0.02, x0 + i * dx));
    let lo = 1e9, hi = -1e9;
    for (let q = 0, j = p.length - 2; q + 1 < p.length; j = q, q += 2) {
      if (p[q] > x === p[j] > x) continue;
      const z = p[q + 1] + ((p[j + 1] - p[q + 1]) * (x - p[q])) / (p[j] - p[q]);
      lo = Math.min(lo, z);
      hi = Math.max(hi, z);
    }
    n[i] = lo;
    s[i] = hi;
  }
  return { poly: p, band: { x0, dx, n, s, zmin, zmax }, x: (x0 + x1) / 2, z: (zmin + zmax) / 2, r: Math.hypot(x1 - x0, zmax - zmin) / 2 };
}

/** 바닥에서 물까지 */
export const POND = 0.6;

export function pondMaterial() {
  return streetMaterial({
    key: "pond",
    vertHead: "attribute float aE; varying float vE;", // 0 물, 1 호안 돌
    vertEnd: "vE = aE;",
    fragHead: "varying float vE;",
    frag: `
  if (vE > 0.5) {
    float jy = abs(fract(vW.y / 0.34) - 0.5), row = floor(vW.y / 0.34), jx = abs(fract((vW.x + vW.z) / 0.8 + row * 0.5) - 0.5);
    vec3 c = vec3(0.34, 0.33, 0.30) * (0.75 + 0.4 * vn(vec2((vW.x + vW.z) * 1.3, vW.y * 3.0)));
    c *= 1.0 - 0.5 * max(smoothstep(0.46, 0.49, jy), smoothstep(0.485, 0.497, jx));
    diffuseColor.rgb = c; sRough = 0.9; sAO = 0.6;
  } else {
    vec2 P = vW.xz; float t = uTime;
    vec2 g = vec2(vn(P * 1.1 + vec2(t * 0.31, t * 0.12)) - vn(P * 1.3 - vec2(t * 0.22, -t * 0.17) + 9.0), vn(P * 1.2 + vec2(-t * 0.18, t * 0.27) + 21.0) - vn(P * 1.0 + vec2(t * 0.14, t * 0.2) + 33.0));
    float d = length(vW - uEye);
    normal = normalize((viewMatrix * vec4(normalize(vec3(g.x * 0.05, 1.0, g.y * 0.05)), 0.0)).xyz);
    diffuseColor.rgb = mix(vec3(0.030, 0.043, 0.030), vec3(0.046, 0.058, 0.038), vn(P * 0.07)) + 0.02 * smoothstep(0.6, 0.8, fbm(P * 0.5));
    sRough = mix(0.05, 0.16, smoothstep(20.0, 120.0, d)); sSpec = 0.022;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.66, 0.7), uSnow * 0.35 * smoothstep(0.5, 0.62, fbm(P * 0.12 + 3.0)));
    normal = mix(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), smoothstep(30.0, 160.0, d));
  }`,
  });
}

/** 연못들을 메시 하나로 */
export function buildPonds(l: Pond[], levelAt: (p: Pond) => number, mat: THREE.Material) {
  const pos: number[] = [], nor: number[] = [], E: number[] = [], idx: number[] = [];
  const quad = (v: number[][], n: number[], e: number) => {
    const k = pos.length / 3;
    for (const p of v) {
      pos.push(...p);
      nor.push(...n);
      E.push(e);
    }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  for (const p of l) {
    const y = levelAt(p), { x0, dx, n, s } = p.band;
    for (let i = 0; i + 1 < n.length; i++) quad([[x0 + i * dx, y, s[i]], [x0 + (i + 1) * dx, y, s[i + 1]], [x0 + (i + 1) * dx, y, n[i + 1]], [x0 + i * dx, y, n[i]]], [0, 1, 0], 0);
    let a = 0;
    const q = p.poly;
    for (let i = 0, j = q.length - 2; i + 1 < q.length; j = i, i += 2) a += q[j] * q[i + 1] - q[i] * q[j + 1];
    for (let i = 0; i + 1 < q.length; i += 2) {
      const j = (i + 2) % q.length;
      const [ax, az, bx, bz] = a > 0 ? [q[i], q[i + 1], q[j], q[j + 1]] : [q[j], q[j + 1], q[i], q[i + 1]];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 0.05) continue;
      const nx = -(bz - az) / L, nz = (bx - ax) / L; // 안쪽
      quad([[bx, y - 0.3, bz], [ax, y - 0.3, az], [ax, y + POND, az], [bx, y + POND, bz]], [nx, 0, nz], 1);
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("aE", new THREE.Float32BufferAttribute(E, 1));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  m.matrixAutoUpdate = false;
  m.name = "GB_water";
  return m;
}
