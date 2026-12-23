/** 지도 밖 배경: 북악산·인왕산·북한산·안산·남산·낙산 능선 (실제 자리와 높이, 모양은 셈으로 만든 것) */
import * as THREE from "three";
import { toLocal } from "@/lib/areas";
import { streetMaterial, NOISE } from "./lit";

// 위도, 경도, 높이(해발 m), 자락 반경(m), 바위 정도
const PEAKS: [number, number, number, number, number][] = [
  [37.5931, 126.9737, 342, 620, 0.55], [37.5966, 126.981, 260, 600, 0.2], [37.6005, 126.989, 230, 700, 0.1],
  [37.585, 126.9577, 338, 520, 0.85], [37.5895, 126.9588, 280, 420, 0.6], [37.594, 126.961, 250, 480, 0.3],
  [37.613, 126.9725, 714, 1300, 0.6], [37.6065, 126.9555, 560, 1000, 0.6], [37.616, 126.963, 700, 1200, 0.6], [37.617, 126.986, 640, 1400, 0.5], [37.6588, 126.978, 836, 1700, 0.95], [37.6625, 126.985, 800, 1400, 0.9],
  [37.577, 126.9455, 296, 620, 0.35], [37.5512, 126.9882, 265, 640, 0.1], [37.549, 126.9975, 170, 500, 0.05], [37.5806, 127.0075, 125, 330, 0.25],
];
const h2 = (x: number, y: number) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const vn = (x: number, y: number) => {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
  const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v;
};

export function buildBackdrop(o: [number, number], hw: number, hd: number, winter: boolean) {
  const P = PEAKS.map(([la, lo, h, r, k]) => {
    const [x, z] = toLocal(la, lo, o);
    return { x, z, h: h - 30, r, k };
  });
  const height = (x: number, z: number) => {
    let h = 0, rock = 0;
    for (const p of P) {
      const d = Math.hypot(p.x - x, p.z - z) / p.r;
      if (d > 2.6) continue;
      const v = p.h * Math.exp(-d * d * 1.05) * 0.72 + p.h * 0.28 * Math.max(0, 1 - d * 1.5);
      if (v > h) rock = p.k * Math.max(0, 1 - d * 1.15);
      h = Math.max(h, v) + Math.min(h, v) * 0.22;
    }
    // 골짜기와 능선
    let a = 1, f = 1 / 420, r = 0;
    for (let i = 0; i < 5; i++) {
      r += (1 - Math.abs(vn(x * f + 31, z * f + 7) * 2 - 1)) * a;
      a *= 0.5;
      f *= 2.1;
    }
    return [h * (0.72 + 0.3 * r) - 6, rock];
  };
  const A = 420, R = 54;
  const pos = new Float32Array((A + 1) * (R + 1) * 3), aK = new Float32Array((A + 1) * (R + 1));
  for (let j = 0; j <= R; j++)
    for (let i = 0; i <= A; i++) {
      const an = (i / A) * Math.PI * 2, c = Math.cos(an), s = Math.sin(an);
      const rb = Math.min(hw / Math.max(1e-4, Math.abs(c)), hd / Math.max(1e-4, Math.abs(s))) - 6;
      const d = rb + (11500 - rb) * Math.pow(j / R, 2.1);
      const x = c * d, z = s * d, k = j * (A + 1) + i;
      const [h, rock] = height(x, z);
      const e = Math.min(1, (d - rb) / 260);
      pos.set([x, h * e * e * (3 - 2 * e) - 0.6, z], k * 3);
      aK[k] = rock;
    }
  const idx: number[] = [];
  for (let j = 0; j < R; j++)
    for (let i = 0; i < A; i++) {
      const a = j * (A + 1) + i;
      idx.push(a, a + 1, a + A + 1, a + 1, a + A + 2, a + A + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aK", new THREE.BufferAttribute(aK, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  void NOISE;
  const mat = streetMaterial(
    {
      key: "backdrop" + (winter ? "w" : "s"),
      vertHead: "attribute float aK; varying float vK;",
      vertEnd: "vK = aK;",
      fragHead: "varying float vK;",
      frag: `
  vec3 nW = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  float n = fbm(vW.xz * 0.009), n2 = vn(vW.xz * 0.045 + vW.y * 0.05), n3 = vn(vec2(vW.x + vW.z, vW.y * 2.2) * 0.022);
  vec3 pine = mix(vec3(0.036, 0.043, 0.028), vec3(0.058, 0.064, 0.042), n2);
  vec3 oak = ${winter ? "mix(vec3(0.115, 0.092, 0.068), vec3(0.165, 0.135, 0.10), n2)" : "mix(vec3(0.050, 0.090, 0.026), vec3(0.10, 0.145, 0.042), n2)"};
  vec3 c = mix(oak, pine, smoothstep(0.46, 0.68, n));
  vec3 gran = mix(vec3(0.17, 0.16, 0.145), vec3(0.29, 0.275, 0.255), n3) * (0.75 + 0.35 * n2);
  float rk = smoothstep(0.66, 0.82, n * 0.55 + vK * 0.36 + (1.0 - nW.y) * 0.36) * 0.85;
  float cn = vn(vW.xz * 0.075 + vW.y * 0.09) * 0.55 + vn(vW.xz * 0.19 + vW.y * 0.2) * 0.45;
  c *= mix(0.42 + 1.15 * cn, 1.0, smoothstep(2500.0, 6000.0, length(vW - uEye))); // 나무 우듬지 결
  c = mix(c, gran, rk * step(0.04, vK));
  float low = smoothstep(26.0, 4.0, vW.y);
  c = mix(c, vec3(0.24, 0.235, 0.23) * (0.7 + 0.6 * vn(vW.xz * 0.05)), low);
  c = mix(c, vec3(0.8, 0.83, 0.88), uSnow * 0.7 * nW.y);
  diffuseColor.rgb = c; sRough = 1.0; sSpec = 0.01; sAO = 0.8;
  sEmis = vec3(1.0, 0.72, 0.4) * low * uNight * 0.35 * step(0.86, h21(floor(vW.xz / 14.0)));`,
    },
    {},
  );
  const m = new THREE.Mesh(g, mat);
  m.matrixAutoUpdate = false;
  return m;
}
