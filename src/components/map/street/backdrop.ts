/**
 * 지도 밖 배경: 도시마다 실제 자리·높이의 산줄기(모양은 셈으로 만든 것) + 바다·한강이 이어지는 자리 + 둘레 1.1km 실제 건물(상자).
 */
import * as THREE from "three";
import { toLocal } from "@/lib/areas";
import { BUSAN_LAND } from "@/lib/busanShape";
import { HAN } from "@/lib/seoulShape";
import type { RingData } from "../outerCity";
import { streetMaterial } from "./lit";
import { rasterize, WATER_Y, type Mask } from "./shore";

// 위도, 경도, 높이(해발 m), 자락 반경(m), 바위 정도
type Peak = [number, number, number, number, number];
const SEOUL: Peak[] = [
  // 북악·인왕·북한산·안산·남산·낙산
  [37.5931, 126.9737, 342, 620, 0.55], [37.5966, 126.981, 260, 600, 0.2], [37.6005, 126.989, 230, 700, 0.1],
  [37.585, 126.9577, 338, 520, 0.85], [37.5895, 126.9588, 280, 420, 0.6], [37.594, 126.961, 250, 480, 0.3],
  [37.613, 126.9725, 714, 1300, 0.6], [37.6065, 126.9555, 560, 1000, 0.6], [37.616, 126.963, 700, 1200, 0.6], [37.617, 126.986, 640, 1400, 0.5], [37.6588, 126.978, 836, 1700, 0.95], [37.6625, 126.985, 800, 1400, 0.9],
  [37.577, 126.9455, 296, 620, 0.35], [37.5512, 126.9882, 265, 640, 0.1], [37.549, 126.9975, 170, 500, 0.05], [37.5806, 127.0075, 125, 330, 0.25],
  // 도봉·수락·불암, 아차·용마·망우
  [37.6985, 127.0155, 740, 1700, 0.95], [37.6985, 127.0815, 637, 1600, 0.7], [37.662, 127.095, 509, 1100, 0.7], [37.57, 127.103, 296, 700, 0.35], [37.576, 127.096, 348, 750, 0.4], [37.597, 127.112, 281, 800, 0.1], [37.6, 127.046, 140, 500, 0.05],
  // 관악·삼성·우면·청계·구룡·대모, 동쪽 남한산·검단·예봉
  [37.445, 126.964, 632, 1700, 0.75], [37.435, 126.939, 481, 1300, 0.5], [37.47, 127.008, 293, 750, 0.15], [37.418, 127.044, 618, 1700, 0.3], [37.469, 127.056, 306, 700, 0.2], [37.474, 127.079, 293, 700, 0.1], [37.479, 127.183, 480, 1700, 0.2], [37.516, 127.265, 657, 1700, 0.4], [37.548, 127.262, 683, 1700, 0.3], [37.526, 127.184, 210, 700, 0.05],
  // 봉산·앵봉·백련·개화·우장·용왕, 현충원 뒤 서달산
  [37.61, 126.901, 208, 700, 0.05], [37.629, 126.906, 235, 700, 0.05], [37.593, 126.929, 215, 600, 0.1], [37.567, 126.885, 98, 420, 0], [37.581, 126.806, 128, 480, 0.05], [37.552, 126.842, 98, 420, 0], [37.543, 126.878, 78, 300, 0], [37.502, 126.964, 179, 600, 0.05], [37.495, 126.945, 184, 560, 0.05], [37.546, 127.011, 145, 380, 0], [37.548, 127.03, 90, 260, 0.2], [37.551, 126.715, 395, 1100, 0.2],
];
const BUSAN: Peak[] = [
  // 장산·금정산·백양산·황령산(금련산)
  [35.1953, 129.146, 634, 1500, 0.35], [35.206, 129.158, 520, 1100, 0.2], [35.2836, 129.0531, 801, 1500, 0.7], [35.27, 129.057, 640, 1300, 0.7], [35.242, 129.0405, 640, 1400, 0.4], [35.183, 129.017, 642, 1500, 0.2], [35.1577, 129.0826, 427, 1100, 0.2], [35.156, 129.095, 413, 800, 0.15],
  // 엄광·구덕·승학·수정·구봉·천마, 영도 봉래산·태종산, 이기대 장자산
  [35.1375, 129.0125, 504, 1100, 0.1], [35.124, 128.9985, 565, 1100, 0.15], [35.1165, 128.9735, 497, 1100, 0.15], [35.129, 129.031, 315, 600, 0.05], [35.117, 129.022, 330, 560, 0.05], [35.092, 129.015, 324, 620, 0.1], [35.0785, 129.0525, 395, 900, 0.25], [35.056, 129.084, 250, 560, 0.3], [35.116, 129.118, 225, 560, 0.3],
  // 배산·윤산·아홉산·달음산·철마산, 달맞이, 아미산, 가덕도
  [35.181, 129.1, 254, 480, 0.1], [35.231, 129.103, 318, 700, 0.05], [35.255, 129.125, 361, 900, 0.05], [35.311, 129.201, 588, 1500, 0.4], [35.308, 129.117, 605, 1500, 0.2], [35.16, 129.186, 183, 480, 0.05], [35.054, 128.968, 233, 560, 0.05], [35.021, 128.829, 459, 1500, 0.3], [35.2, 129.196, 230, 900, 0.05],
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

export interface BackdropOpt {
  origin: [number, number];
  hw: number;
  hd: number;
  winter: boolean;
  city: string;
  dem: boolean;
  /** 지도 끝에 바로 붙은 높은 산은 벼랑처럼 서지 않게 멀리서부터 올라감 */
  soft: boolean;
  /** 지도 끝에서 땅 높이 (바깥 땅이 이어지게) */
  edgeY: (x: number, z: number) => number;
  /** 물이 있는 지역이면 바깥에서도 바다·강 자리를 비움 */
  water: boolean;
  ring: RingData | null;
}
const FAR = 11500;

export function buildBackdrop(q: BackdropOpt) {
  const { origin: o, hw, hd, winter } = q;
  const P = (q.city === "busan" ? BUSAN : SEOUL).map(([la, lo, h, r, k]) => {
    const [x, z] = toLocal(la, lo, o);
    return { x, z, h: h - 30, r, k };
  });
  // 땅(1)·물(0) 그림: 멀리는 도시 윤곽, 둘레 1.1km는 실제 물 모양
  let mask: Mask | null = null;
  if (q.water) {
    const n = 600, cell = (FAR * 2.1) / n;
    mask = { x0: (-cell * n) / 2, z0: (-cell * n) / 2, cell, n, m: n, v: new Uint8Array(n * n).fill(q.city === "busan" ? 0 : 1) };
    const L = (l: [number, number][]) => l.flatMap(([la, lo]) => toLocal(la, lo, o));
    if (q.city === "busan") {
      rasterize(mask, BUSAN_LAND.map(L), 1);
      rasterize(mask, [L([[35.245, 128.5], [35.6, 128.5], [35.6, 129.33], [35.35, 129.29], [35.32, 129.24], [35.245, 129.21]]), L([[35.1, 128.5], [35.6, 128.5], [35.6, 128.88], [35.2, 128.86], [35.1, 128.81]])], 1); // 시 경계 밖 김해·양산·울주
    } else {
      const C = HAN.map(([la, lo]) => toLocal(la, lo, o));
      for (let i = 0; i + 1 < C.length; i++) {
        const [a, b] = [C[i], C[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * 430, nz = ((b[0] - a[0]) / l) * 430, ex = ((b[0] - a[0]) / l) * 140, ez = ((b[1] - a[1]) / l) * 140;
        rasterize(mask, [[a[0] + nx - ex, a[1] + nz - ez, b[0] + nx + ex, b[1] + nz + ez, b[0] - nx + ex, b[1] - nz + ez, a[0] - nx - ex, a[1] - nz - ez]], 0);
      }
    }
    if (q.ring) {
      const w = hw + q.ring.d, d = hd + q.ring.d;
      rasterize(mask, [[-w, -d, w, -d, w, d, -w, d]], 1);
      rasterize(mask, q.ring.w ?? [], 0);
    }
  }
  const landAt = (x: number, z: number) => {
    if (!mask) return 1;
    const fx = Math.max(0, Math.min(mask.n - 1.001, (x - mask.x0) / mask.cell)), fz = Math.max(0, Math.min(mask.m - 1.001, (z - mask.z0) / mask.cell));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * mask.n + i, V = mask.v;
    const t = (V[k] * (1 - u) + V[k + 1] * u) * (1 - v) + (V[k + mask.n] * (1 - u) + V[k + mask.n + 1] * u) * v;
    const e = Math.max(0, Math.min(1, (t - 0.3) / 0.4));
    return e * e * (3 - 2 * e);
  };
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
  const RAMP = q.dem ? 900 : 260;
  /** 바깥 땅 높이와 바위 정도: 지도 끝 높이에서 시작해 산줄기로 이어짐 */
  const ground = (x: number, z: number): [number, number] => {
    const r = Math.hypot(x, z) || 1, c = x / r, s = z / r;
    const rb = Math.min(hw / Math.max(1e-4, Math.abs(c)), hd / Math.max(1e-4, Math.abs(s))) - 6;
    const [h, rock] = height(x, z);
    const e = Math.max(0, Math.min(1, (r - rb) / (q.soft ? Math.max(RAMP, Math.min(1100, h * 2.4)) : RAMP))), t = e * e * (3 - 2 * e);
    const y = (q.edgeY(c * rb, s * rb) - 0.25) * (1 - t) + (h + 0.3) * t;
    const l = landAt(x, z);
    return [l >= 1 ? y : (WATER_Y - 5) * (1 - l) + Math.max(y, 0.3) * l, rock];
  };
  const A = q.dem ? 900 : 420, R = 54;
  /** 방향: 산 지역은 지도 둘레를 고르게 나눠 (끝 높낮이가 촘촘히 맞아야 틈이 안 보임) */
  const angle = (i: number) => {
    if (!q.dem) return (i / A) * Math.PI * 2;
    let p = ((i % A) / A) * 4 * (hw + hd);
    for (const [ax, az, dx, dz, L] of [[hw, -hd, 0, 1, 2 * hd], [hw, hd, -1, 0, 2 * hw], [-hw, hd, 0, -1, 2 * hd], [-hw, -hd, 1, 0, 2 * hw]]) {
      if (p <= L) return Math.atan2(az + dz * p, ax + dx * p);
      p -= L;
    }
    return 0;
  };
  const pos = new Float32Array((A + 1) * (R + 1) * 3), aK = new Float32Array((A + 1) * (R + 1));
  for (let j = 0; j <= R; j++)
    for (let i = 0; i <= A; i++) {
      const an = angle(i), c = Math.cos(an), s = Math.sin(an);
      const rb = Math.min(hw / Math.max(1e-4, Math.abs(c)), hd / Math.max(1e-4, Math.abs(s))) - 6;
      const d = rb + (FAR - rb) * Math.pow(j / R, 2.1);
      const x = c * d, z = s * d, k = j * (A + 1) + i;
      const [h, rock] = ground(x, z);
      pos.set([x, h, z], k * 3);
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
  const group = new THREE.Group();
  group.add(m);
  const town = q.ring?.b?.length ? buildTown(q.ring.b, hw, hd, (x, z) => ground(x, z)[0]) : null;
  if (town) group.add(town);
  group.userData.dispose = () => {
    mat.dispose();
    (town?.material as THREE.Material | undefined)?.dispose();
  };
  return group;
}

/** 지도 바깥 1.1km 실제 건물: 상자에 창·층 무늬만 (멀리서만 보임) */
function buildTown(b: number[], hw: number, hd: number, y: (x: number, z: number) => number) {
  const L: number[] = [];
  for (let i = 0; i + 5 < b.length; i += 6) {
    const r = Math.max(b[i + 2], b[i + 3]) * 0.5;
    if (Math.abs(b[i]) < hw + r * 0.4 && Math.abs(b[i + 1]) < hd + r * 0.4) continue; // 지도 안 건물과 겹치지 않게
    L.push(i);
  }
  if (!L.length) return null;
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const ix = box.index!.array as Uint16Array;
  box.setIndex([...ix.slice(0, 18), ...ix.slice(24)]); // 밑면 빼기
  const iD = new Float32Array(L.length * 4);
  const mat = streetMaterial({
    key: "town",
    vertHead: "attribute vec4 iD; varying vec3 vO; varying vec3 vNo; flat varying vec4 vD;",
    vertEnd: "vO = position * iD.xyz; vNo = normal; vD = iD;",
    fragHead: "varying vec3 vO; varying vec3 vNo; flat varying vec4 vD;",
    frag: `
  float H = vD.y, s = vD.w;
  bool top = vNo.y > 0.5;
  float u = abs(vNo.x) > 0.5 ? vO.z + vD.z * 0.5 : vO.x + vD.x * 0.5;
  float W = abs(vNo.x) > 0.5 ? vD.z : vD.x;
  vec2 q = vec2(u, vO.y);
  float px = max(length(dFdx(q)), length(dFdy(q)));
  float tall = step(38.0, H), k = fract(s * 7.31);
  vec3 wall = k < 0.24 ? vec3(0.27, 0.115, 0.075) : k < 0.5 ? vec3(0.50, 0.47, 0.41) : k < 0.76 ? vec3(0.42, 0.42, 0.41) : vec3(0.36, 0.31, 0.25);
  wall = mix(wall, mix(vec3(0.56, 0.55, 0.52), vec3(0.13, 0.18, 0.22), step(0.62, k)), tall);
  float fh = 3.1, bw = mix(2.9, 3.4, fract(s * 3.7));
  vec2 c = vec2(fract(u / bw), fract(vO.y / fh)), id = floor(q / vec2(bw, fh));
  float ribbon = step(0.55, fract(s * 5.9)) * tall;
  float wx = mix(smoothstep(0.17, 0.19 + px * 0.4, 0.5 - abs(c.x - 0.5)), 1.0, ribbon), wy = smoothstep(0.24, 0.27 + px * 0.3, c.y) * (1.0 - smoothstep(0.78, 0.81 + px * 0.3, c.y));
  float win = wx * wy * step(vO.y, H - 0.9) * step(1.2, W);
  win = mix(win, 0.36, smoothstep(0.6, 2.4, px));
  vec3 col = mix(wall * (0.8 + 0.35 * fbm(q * 0.09 + s * 40.0)), vec3(0.045, 0.058, 0.07) * (0.7 + 0.9 * h21(id + s * 57.0)), win);
  if (top) col = mix(vec3(0.20, 0.20, 0.19), vec3(0.055, 0.15, 0.085), step(0.6, fract(s * 9.7)) * (1.0 - tall)) * (0.8 + 0.4 * fbm(vW.xz * 0.2));
  col *= 0.7 + 0.3 * smoothstep(0.0, 8.0, vO.y);
  diffuseColor.rgb = mix(col, vec3(0.8, 0.83, 0.88), top ? uSnow * 0.9 : 0.0);
  float lit = top ? 0.0 : win * step(0.66, h21(id * 1.7 + s * 91.0));
  sEmis = vec3(1.0, 0.76, 0.46) * mix(lit, 0.1 * float(!top), smoothstep(0.9, 3.0, px)) * uNight * 0.55;
  sRough = mix(0.9, 0.25, top ? 0.0 : win * (1.0 - smoothstep(0.6, 2.4, px))); sSpec = 0.04; sAO = 0.85;`,
  });
  const m = new THREE.InstancedMesh(box, mat, L.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), S = new THREE.Vector3();
  L.forEach((i, k) => {
    const h = Math.max(3.2, b[i + 5]);
    const w = Math.max(3, b[i + 2] * 0.95), d = Math.max(3, b[i + 3] * 0.95);
    Q.setFromAxisAngle(up, (-b[i + 4] * Math.PI) / 180);
    m.setMatrixAt(k, M.compose(p.set(b[i], y(b[i], b[i + 1]) - 1, b[i + 1]), Q, S.set(w, h + 1, d)));
    iD.set([w, h + 1, d, h2(Math.round(b[i]), Math.round(b[i + 1]))], k * 4);
  });
  box.setAttribute("iD", new THREE.InstancedBufferAttribute(iD, 4));
  m.computeBoundingSphere();
  m.matrixAutoUpdate = false;
  return m;
}
