import * as THREE from "three";

/** 재질별로 삼각형을 모아 한 메시로 (위치·법선·uv·색). 건물 수천 채를 몇 번의 그리기로 */
export class Acc {
  p: number[] = [];
  n: number[] = [];
  uv: number[] = [];
  c: number[] = [];
  tri(a: number[], b: number[], d: number[], ua: number[], ub: number[], ud: number[], col: THREE.Color, nrm?: number[]) {
    this.p.push(...a, ...b, ...d);
    let nx: number, ny: number, nz: number;
    if (nrm) [nx, ny, nz] = nrm;
    else {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      nx = uy * vz - uz * vy;
      ny = uz * vx - ux * vz;
      nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l;
      ny /= l;
      nz /= l;
    }
    for (let k = 0; k < 3; k++) {
      this.n.push(nx, ny, nz);
      this.c.push(col.r, col.g, col.b);
    }
    this.uv.push(...ua, ...ub, ...ud);
  }
  quad(a: number[], b: number[], c: number[], d: number[], ua: number[], ub: number[], uc: number[], ud: number[], col: THREE.Color) {
    // a-b-c-d 반시계 (바깥에서 볼 때)
    this.tri(a, b, c, ua, ub, uc, col);
    this.tri(a, c, d, ua, uc, ud, col);
  }
  /** 다른 지오메트리를 행렬·색과 함께 붙임 */
  geo(g: THREE.BufferGeometry, m: THREE.Matrix4, col: THREE.Color) {
    const ng = g.index ? g.toNonIndexed() : g.clone();
    ng.applyMatrix4(m);
    if (!ng.attributes.normal) ng.computeVertexNormals();
    const P = ng.attributes.position.array, N = ng.attributes.normal.array, U = ng.attributes.uv?.array;
    for (let i = 0; i < P.length; i++) {
      this.p.push(P[i]);
      this.n.push(N[i]);
    }
    const cnt = P.length / 3;
    for (let i = 0; i < cnt; i++) {
      this.c.push(col.r, col.g, col.b);
      this.uv.push(U ? U[i * 2] : 0, U ? U[i * 2 + 1] : 0);
    }
    ng.dispose();
  }
  mesh(mat: THREE.Material, shadow = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = shadow;
    m.receiveShadow = true;
    return m;
  }
  get empty() {
    return this.p.length === 0;
  }
}

export type P2 = [number, number];

export function pairs(a: number[], from = 0): P2[] {
  const o: P2[] = [];
  for (let i = from; i + 1 < a.length; i += 2) o.push([a[i], a[i + 1]]);
  return o;
}

export function area2(p: P2[]) {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}

export function centroid(p: P2[]): P2 {
  let x = 0, z = 0;
  for (const q of p) {
    x += q[0];
    z += q[1];
  }
  return [x / p.length, z / p.length];
}

/** 가장 작은 둘러싼 네모 (변 방향 중에서). ang = 장면 rotation.y (지역 x축이 긴 변) */
export function obb(p: P2[]) {
  let best = { area: Infinity, cx: 0, cz: 0, a: 1, b: 1, ang: 0 };
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length];
    const phi = Math.atan2(q[1] - p[i][1], q[0] - p[i][0]);
    const c = Math.cos(phi), s = Math.sin(phi);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of p) {
      const u = x * c + z * s, v = -x * s + z * c;
      if (u < x0) x0 = u;
      if (u > x1) x1 = u;
      if (v < z0) z0 = v;
      if (v > z1) z1 = v;
    }
    const ar = (x1 - x0) * (z1 - z0);
    if (ar < best.area) {
      const um = (x0 + x1) / 2, vm = (z0 + z1) / 2;
      let a = (x1 - x0) / 2, b = (z1 - z0) / 2, ph = phi;
      if (b > a) {
        [a, b] = [b, a];
        ph += Math.PI / 2;
      }
      best = { area: ar, cx: um * c - vm * s, cz: um * s + vm * c, a, b, ang: -ph };
    }
  }
  return best;
}

export function pip(p: P2[], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** 작은 난수 (같은 씨앗이면 늘 같게) */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void, repeat = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** 눈: 위를 보는 면을 하얗게 (uSnow 0~1). 같은 uniform을 여러 재질이 나눠 씀 */
export function addSnow<T extends THREE.Material>(mat: T, snow: { value: number }, thr = 0.5): T {
  if (mat.userData.snow) return mat; // 같은 재질을 여러 번 거쳐도 한 번만
  mat.userData.snow = true;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    sh.uniforms.uSnow = snow;
    sh.fragmentShader = sh.fragmentShader
      .replace("void main() {", "uniform float uSnow;\nvoid main() {")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          float sn = smoothstep(${thr.toFixed(2)}, ${(thr + 0.3).toFixed(2)}, dot(normal, upV)) * uSnow;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.98), sn * 0.92);
        }`,
      );
  };
  mat.customProgramCacheKey = () => `snow${thr}`;
  return mat;
}
