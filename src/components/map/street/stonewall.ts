/** 강원·제주의 담: 구멍 숭숭한 현무암 돌담(1), 시멘트 블록 담(2), 둥근 자연석 담(3). 걷는 곳 둘레만 그때그때 지음 (자리는 rural.ts) */
import * as THREE from "three";
import type { StreetField } from "./field";
import type { Fence } from "./rural";
import { streetMaterial } from "./lit";

export function fenceMaterial() {
  return streetMaterial({
    key: "fence",
    vertHead: "attribute vec4 aW; varying vec4 vWl;", // 담 따라(m), 바닥에서 높이, 담 높이, 종류
    vertEnd: "vWl = aW;",
    fragHead: `varying vec4 vWl;
// 막쌓기 돌: x 돌 가장자리까지, yz 돌 가운데 쪽, w 돌 번호
vec4 stones(vec2 p, float w, float h){
  vec2 q = p / vec2(w, h), g = floor(q), f = q - g; float a = 9.0, b = 9.0, id = 0.0; vec2 to = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j)), c = o + 0.5 + (h22(g + o) - 0.5) * vec2(0.72, 0.62) - f; float d = dot(c, c);
    if (d < a) { b = a; a = d; to = c; id = h21(g + o + 3.3); } else if (d < b) b = d;
  }
  return vec4(sqrt(b) - sqrt(a), to * vec2(w, h), id);
}`,
    frag: `
  float s = vWl.x, y = vWl.y, top = vWl.z, kd = floor(vWl.w + 0.5);
  float px = max(length(vec2(dFdx(s), dFdy(s))), length(vec2(dFdx(y), dFdy(y))));
  vec3 gw = (vec4(normal, 0.0) * viewMatrix).xyz, c;
  bool flatTop = gw.y > 0.6;
  vec2 P = flatTop ? vec2(s, dot(vW.xz, vec2(0.7, 0.7))) : vec2(s, y);
  float n = fbm(P * 1.1), fine = vn(P * 21.0), f = 1.0 - smoothstep(0.03, 0.16, px);
  vec2 bump = vec2(0.0);
  sRough = 0.95; sSpec = 0.03;
  if (kd < 1.5) {
    vec4 k = stones(P + vec2(vn(P * 4.0), vn(P * 4.0 + 9.0)) * 0.05, 0.36, 0.27);
    if (!flatTop && y > top - 0.17 && k.x < 0.10) discard; // 들쭉날쭉한 윗선
    float hole = 1.0 - smoothstep(0.03, 0.13, k.x);
    vec3 st = mix(vec3(0.052, 0.050, 0.049), vec3(0.150, 0.142, 0.133), k.w) * (0.62 + 0.75 * fine);
    st = mix(st, vec3(0.30, 0.30, 0.27), smoothstep(0.62, 0.74, vn(P * 5.3 + 11.0)) * 0.45); // 이끼·지의류
    st *= 1.0 - 0.5 * smoothstep(0.72, 0.8, vn(P * 38.0)) * f; // 기공
    c = mix(st, vec3(0.010, 0.010, 0.010), hole * 0.92 * mix(0.55, 1.0, f));
    bump = -k.yz * 3.4 * f; sAO = 1.0 - 0.6 * hole;
  } else if (kd < 2.5) {
    vec2 q = P / vec2(0.40, 0.20); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 g = fract(q); float e = min(min(g.x, 1.0 - g.x) * 0.40, min(g.y, 1.0 - g.y) * 0.20);
    float jt = 1.0 - smoothstep(0.004, 0.012 + px, e), hu = h21(vec2(floor(s / 60.0), top * 50.0));
    c = (hu < 0.45 ? vec3(0.27, 0.265, 0.25) : hu < 0.75 ? vec3(0.50, 0.47, 0.40) : vec3(0.33, 0.40, 0.40)) * (0.72 + 0.35 * n) * (0.92 + 0.16 * fine);
    c *= 1.0 - (hu < 0.45 ? 0.34 : 0.13) * jt * f;
    c *= 0.72 + 0.28 * smoothstep(0.0, 0.45, y + 0.2 * n); // 밑동 때
    if (y > top - 0.09 || flatTop) c = vec3(0.30, 0.295, 0.28) * (0.75 + 0.4 * n);
  } else {
    vec4 k = stones(P + vec2(vn(P * 4.0), vn(P * 4.0 + 9.0)) * 0.04, 0.30, 0.24); float m = 1.0 - smoothstep(0.05, 0.14, k.x);
    c = mix(mix(vec3(0.23, 0.205, 0.17), vec3(0.42, 0.39, 0.34), k.w) * (0.7 + 0.5 * fine), vec3(0.27, 0.25, 0.22) * (0.8 + 0.3 * n), m);
    bump = -k.yz * 2.6 * f; sAO = 1.0 - 0.3 * m;
  }
  if (!flatTop && f > 0.0) {
    vec3 al = normalize(vec3(-gw.z, 0.0, gw.x) + 1e-5); if (dot(dFdx(vW), al) * dFdx(s) + dot(dFdy(vW), al) * dFdy(s) < 0.0) al = -al;
    normal = normalize(normal + (viewMatrix * vec4(al * bump.x + vec3(0.0, bump.y, 0.0), 0.0)).xyz * 0.9);
  }
  c = mix(c, vec3(0.8, 0.83, 0.88), uSnow * smoothstep(0.5, 0.9, gw.y) * 0.9);
  diffuseColor.rgb = c * (1.0 - 0.32 * uWet); sRough = mix(sRough, 0.45, uWet);`,
  });
}

/** 산 지역의 화강암 봉우리·바위: 지도에서 쓰는 돌 그림은 가까이서 늘어져 보여, 자리(세 방향)로 결을 그림 */
export function rockMaterial(c: [number, number, number]) {
  return streetMaterial(
    {
      key: "crag" + c.join(),
      fragHead: `float r3(vec3 p, vec3 w, float s){ return fbm(p.zy * s) * w.x + fbm(p.xz * s) * w.y + fbm(p.xy * s) * w.z; }
// 절리: 세로로 길게 갈라진 틈과 가로 틈 (x), 물때 줄 (y)
vec2 joint(vec2 q){
  float j1 = abs(fbm(vec2(q.x * 0.16 + q.y * 0.012, q.y * 0.035)) - 0.5), j2 = abs(fbm(vec2(q.x * 0.05, q.y * 0.21 + q.x * 0.03) + 5.0) - 0.5);
  return vec2(max(1.0 - smoothstep(0.006, 0.03, j1), (1.0 - smoothstep(0.004, 0.02, j2)) * 0.7), smoothstep(0.52, 0.68, fbm(vec2(q.x * 0.5, q.y * 0.05))));
}`,
      frag: `
  vec3 gw = normalize((vec4(normal, 0.0) * viewMatrix).xyz), w = pow(abs(gw), vec3(3.0)); w /= w.x + w.y + w.z;
  vec3 p = vW; float dist = length(vW - uEye), nr = 1.0 - smoothstep(25.0, 90.0, dist);
  float big = r3(p, w, 0.045), mid = r3(p + 9.0, w, 0.33), fine = r3(p + 3.0, w, 2.6);
  vec2 jt = joint(p.zy) * w.x + joint(p.xy) * w.z; float crack = jt.x;
  vec3 c = vec3(${c.map((v) => v.toFixed(3)).join()}) * (0.62 + 0.55 * big + 0.28 * mid) * (0.86 + 0.28 * fine);
  c = mix(c, c * vec3(0.55, 0.53, 0.5), jt.y * 0.7); // 물때 줄
  c = mix(c, vec3(0.25, 0.24, 0.17), smoothstep(0.58, 0.72, mid) * 0.35);
  c = mix(c, vec3(0.085, 0.075, 0.045) * (0.7 + 0.8 * fine), smoothstep(0.62, 0.85, gw.y + (mid - 0.5) * 0.35) * 0.75); // 턱에 쌓인 흙·이끼
  c *= 1.0 - 0.62 * crack; sAO = 1.0 - 0.4 * crack; sRough = 0.93; sSpec = 0.03;
  vec3 g = vec3(r3(p + vec3(0.12, 0.0, 0.0) + 3.0, w, 2.6) - fine, r3(p + vec3(0.0, 0.12, 0.0) + 3.0, w, 2.6) - fine, r3(p + vec3(0.0, 0.0, 0.12) + 3.0, w, 2.6) - fine) * 1.6 * nr;
  g += vec3(r3(p + vec3(0.9, 0.0, 0.0) + 9.0, w, 0.33) - mid, r3(p + vec3(0.0, 0.9, 0.0) + 9.0, w, 0.33) - mid, r3(p + vec3(0.0, 0.0, 0.9) + 9.0, w, 0.33) - mid) * 2.2;
  normal = normalize(normal - (viewMatrix * vec4(g - gw * dot(g, gw), 0.0)).xyz);
  c = mix(c, vec3(0.8, 0.83, 0.88), uSnow * smoothstep(0.45, 0.8, gw.y));
  diffuseColor.rgb = c * (1.0 - 0.3 * uWet); sRough = mix(sRough, 0.5, uWet);`,
    },
    { side: THREE.DoubleSide },
  );
}

/** 담 여러 줄을 한 메시로 */
export function buildFences(f: StreetField, list: Fence[], heightAt: (x: number, z: number) => number, y0: number, mat: THREE.Material): THREE.Mesh | null {
  const pos: number[] = [], nor: number[] = [], A: number[] = [], idx: number[] = [];
  for (const w of list) {
    const p = w.p, n = p.length / 2, th = w.k === 1 ? 0.2 : w.k === 2 ? 0.085 : 0.2;
    let s = (Math.abs(p[0] * 7 + p[1] * 3) % 50) + (w.k === 2 ? 60 * Math.floor(Math.abs(p[0] + p[1])) : 0);
    const rows: number[][] = [];
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      const dx = p[b * 2] - p[a * 2], dz = p[b * 2 + 1] - p[a * 2 + 1], L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L;
      const x = p[i * 2], z = p[i * 2 + 1], g = y0 + heightAt(x, z) + f.step(x, z);
      if (i) s += Math.hypot(x - p[i * 2 - 2], z - p[i * 2 - 1]);
      const h = w.k === 1 ? w.h + 0.16 * Math.sin(s * 0.9) * Math.sin(s * 0.37 + 2) : w.h, r: number[] = [];
      for (const sd of [1, -1])
        for (const t of [0, 1]) {
          r.push(pos.length / 3);
          const o = sd * th * (t ? 0.8 : 1.15);
          pos.push(x + nx * o, t ? g + h : g - 0.4, z + nz * o);
          nor.push(nx * sd, 0.05, nz * sd);
          A.push(s * (sd > 0 ? 1 : 1) + (sd > 0 ? 0 : 17), t ? h : -0.4, h, w.k);
        }
      const lid = w.k === 1 ? 0.1 : 0;
      for (const sd of [1, -1]) {
        r.push(pos.length / 3);
        pos.push(x + nx * sd * th * 0.86, g + h - lid, z + nz * sd * th * 0.86);
        nor.push(0, 1, 0);
        A.push(s, h, h, w.k);
      }
      rows.push(r);
    }
    for (let i = 0; i + 1 < n; i++) {
      const a = rows[i], b = rows[i + 1];
      idx.push(a[0], a[1], b[0], b[0], a[1], b[1], a[2], b[2], a[3], b[2], b[3], a[3], a[4], a[5], b[4], b[4], a[5], b[5]);
    }
    for (const [r, e] of [[rows[0], -1], [rows[n - 1], 1]] as [number[], number][]) {
      const v = pos.length / 3, i = e < 0 ? 0 : n - 1, j = e < 0 ? 1 : n - 2;
      const dx = p[i * 2] - p[j * 2], dz = p[i * 2 + 1] - p[j * 2 + 1], L = Math.hypot(dx, dz) || 1;
      for (const k of [r[0], r[1], r[2], r[3]]) {
        pos.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
        nor.push(dx / L, 0, dz / L);
        A.push(k === r[0] || k === r[1] ? 0 : th * 2, A[k * 4 + 1], A[k * 4 + 2], w.k);
      }
      if (e > 0) idx.push(v, v + 1, v + 2, v + 2, v + 1, v + 3);
      else idx.push(v, v + 2, v + 1, v + 2, v + 3, v + 1);
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("aW", new THREE.Float32BufferAttribute(A, 4));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  m.matrixAutoUpdate = false;
  return m;
}
