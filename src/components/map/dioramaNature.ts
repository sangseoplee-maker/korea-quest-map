/**
 * 디오라마 창의 자연물 도구: 주상절리 기둥, 바위 벼랑, 폭포(흘러내리는 물·물보라), 등고선, 윤곽대로 부풀린 바위, 밭고랑(차밭·유채), 돌하르방.
 * 모두 그 자리에서 셈하는 도형·셰이더라 그림 파일이 없음. 조명도 늘리지 않음.
 */
import * as THREE from "three";
import { boulderGeo, rockMaterial } from "./dioramaLook";
import { along, fbm, V } from "./dioramaProps";
import type { SliceCtx } from "./dioramaSlice";

export type P2 = [number, number];
export const sm = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const pts = (s: string): P2[] => s.trim().split(/\s+/).map((q) => q.split(",").map(Number) as P2);

/** 선까지 거리와 그 자리(0~1), 오른쪽(+)·왼쪽(-) */
export function toPath(p: P2[], closed = false) {
  const n = closed ? p.length : p.length - 1, cum = [0];
  for (let i = 0; i < n; i++) cum.push(cum[i] + Math.hypot(p[(i + 1) % p.length][0] - p[i][0], p[(i + 1) % p.length][1] - p[i][1]));
  const L = cum[n] || 1;
  return (x: number, z: number) => {
    let d = 1e9, s = 0, side = 1;
    for (let i = 0; i < n; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const q = Math.hypot(ax + dx * t - x, az + dz * t - z);
      if (q < d) {
        d = q;
        s = (cum[i] + (cum[i + 1] - cum[i]) * t) / L;
        side = dx * (z - az) - dz * (x - ax) > 0 ? 1 : -1;
      }
    }
    return { d, s, side };
  };
}
/** 닫힌 윤곽까지 거리 (안쪽 +) */
export function toRing(p: P2[]) {
  const f = toPath(p, true);
  return (x: number, z: number) => {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    return f(x, z).d * (c ? 1 : -1);
  };
}

/** f = 0 인 선들 (안쪽 f > 0 이 가는 쪽 왼쪽) */
export function contour(f: (x: number, z: number) => number, box: [number, number, number, number], st = 3): P2[][] {
  const [x0, z0, x1, z1] = box, nx = Math.round((x1 - x0) / st), nz = Math.round((z1 - z0) / st), W = nx + 1, F = new Float32Array(W * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) F[j * W + i] = f(x0 + i * st, z0 + j * st) || 1e-6;
  const next = new Map<string, string>(), pos = new Map<string, P2>();
  const cut = (a: number, b: number) => {
    const [p, q] = a < b ? [a, b] : [b, a], k = p + "_" + q;
    if (!pos.has(k)) {
      const t = F[p] / (F[p] - F[q]), g = (n: number): P2 => [x0 + (n % W) * st, z0 + Math.floor(n / W) * st], [ax, az] = g(p), [bx, bz] = g(q);
      pos.set(k, [ax + (bx - ax) * t, az + (bz - az) * t]);
    }
    return k;
  };
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++)
      for (const T of [[0, 1, W + 1], [0, W + 1, W]]) {
        const v = T.map((k) => j * W + i + k);
        let a = "", b = "";
        for (let k = 0; k < 3; k++) {
          const p = v[k], q = v[(k + 1) % 3];
          if (F[p] > 0 && F[q] <= 0) a = cut(p, q);
          else if (F[p] <= 0 && F[q] > 0) b = cut(p, q);
        }
        if (a && b) next.set(b, a);
      }
  const out: P2[][] = [], into = new Set(next.values());
  const go = (k0: string) => {
    const L: P2[] = [];
    let k: string | undefined = k0;
    while (k) {
      L.push(pos.get(k)!);
      const n: string | undefined = next.get(k);
      next.delete(k);
      k = n;
    }
    if (L.length > 3) out.push(L);
  };
  for (const k of [...next.keys()]) if (!into.has(k)) go(k);
  while (next.size) go(next.keys().next().value!);
  return out;
}
/** 들쭉날쭉한 등고선을 고르게 */
export function even(L: P2[], step: number, soft = 2): P2[] {
  let p = along(L, step).map(([x, z]): P2 => [x, z]);
  for (let k = 0; k < soft; k++) p = p.map((q, i) => (i && i < p.length - 1 ? [(p[i - 1][0] + q[0] * 2 + p[i + 1][0]) / 4, (p[i - 1][1] + q[1] * 2 + p[i + 1][1]) / 4] : q));
  return p;
}

/** 자리 표를 삼각형 메시로 (각진 법선과 부드러운 법선을 섞어 깨진 바위 면이 보이게) */
function mesh(pos: number[], idx: number[], m: THREE.Material, flat = 0.6) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const soft = g.toNonIndexed(), q = soft.clone();
  q.computeVertexNormals();
  const s = soft.getAttribute("normal"), f = q.getAttribute("normal") as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < f.count; i++) {
    v.set(f.getX(i) * flat + s.getX(i) * (1 - flat), f.getY(i) * flat + s.getY(i) * (1 - flat), f.getZ(i) * flat + s.getZ(i) * (1 - flat));
    if (v.lengthSq() < 1e-8) v.set(0, 1, 0);
    f.setXYZ(i, ...v.normalize().toArray());
  }
  const o = new THREE.Mesh(q, m);
  o.castShadow = o.receiveShadow = true;
  return o;
}

export interface RockLook {
  color: string;
  unit?: number;
  moss?: number;
  layer?: number;
  crack?: number;
}
const rk = (c: SliceCtx, o: RockLook) => rockMaterial(o.color, { unit: o.unit ?? 2, moss: o.moss ?? 0.15, layer: o.layer ?? 0, crack: o.crack ?? 0.4, wet: c.sea + 0.8 });

/** 벼랑 윗선의 자리·비율·앞쪽 방향 → 높이 */
export type Edge = (x: number, z: number, t: number, nx: number, nz: number) => number;
/**
 * 바위 벼랑: 윗선(line)을 따라 y0 에서 y1 까지. out = 앞쪽(+1 가는 쪽 오른쪽 / -1 왼쪽)
 * col: 세로 기둥 결의 너비(m, 0 = 없음), shelf: 가로 지층이 들쭉날쭉한 정도(m), lean: 밑동이 앞으로 나온 거리(m), hollow: 밑이 파인 정도(m)
 */
export function rockWall(c: SliceCtx, line: P2[], y0: Edge, y1: Edge, o: RockLook & { out?: 1 | -1; col?: number; shelf?: number; lean?: number; amp?: number; hollow?: (t: number) => number; step?: number; back?: number; ends?: boolean }) {
  const st = o.step ?? 1.3, L = along(line, st), n = L.length, s = o.out ?? 1, amp = o.amp ?? 1.6;
  const N = L.map((_, i): P2 => {
    const a = L[Math.max(0, i - 2)], b = L[Math.min(n - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(-(b[1] - a[1]) / l) * s, ((b[0] - a[0]) / l) * s];
  });
  const soft = (f: Edge) => {
    let v = L.map(([x, z, t], i) => f(x, z, t, ...N[i]));
    for (let k = 0; k < 3; k++) v = v.map((q, i) => (v[Math.max(0, i - 1)] + 2 * q + v[Math.min(n - 1, i + 1)]) / 4);
    return v;
  };
  const LO = soft(y0), HI = soft(y1), K = Math.max(3, Math.min(46, Math.round(Math.max(...HI.map((h, i) => h - LO[i])) / st))), pos: number[] = [], idx: number[] = [];
  L.forEach(([x, z, t], i) => {
    const [nx, nz] = N[i], lo = LO[i], hi = HI[i], u = i * st, edge = o.ends === false ? 1 : Math.min(1, i / 4, (n - 1 - i) / 4);
    for (let k = -2; k <= K; k++) {
      // k < 0: 윗면을 안쪽 땅에 묻음
      const q = Math.max(0, k) / K, y = hi + (lo - hi) * q;
      let e = (fbm(u / 9 + 3, y / 7) - 0.5) * 2 * amp + (fbm(u / 2.6, y / 2.2 + 7) - 0.5) * amp * 0.55 + (o.lean ?? 0) * Math.pow(q, 1.6);
      if (o.col) {
        const w = u / o.col + fbm(u / 30, 2) * 1.5, h = Math.floor(w), r = Math.sin(h * 91.7) * 43758.5;
        e += (r - Math.floor(r) - 0.5) * o.col * 0.8 + 0.28 * o.col * Math.abs(Math.sin((w - h) * Math.PI));
      }
      if (o.shelf) {
        const b2 = Math.floor(y * 0.75 + fbm(u / 26, 5) * 3), r = Math.sin(b2 * 57.3) * 9341.7;
        e += (r - Math.floor(r) - 0.5) * 2 * o.shelf * (0.6 + 0.8 * fbm(u / 12, b2 * 3.1));
      }
      if (o.hollow) e -= o.hollow(t) * sm(0.35, 0.8, q) * (1 - 0.3 * sm(0.9, 1, q));
      e *= edge;
      const back = k < 0 ? -(o.back ?? 3) * (-k / 2) : 0;
      pos.push(x + nx * (e + back), y + (k < 0 ? 0.15 * k + 0.3 + (fbm(x / 3, z / 3) - 0.5) * 0.8 : 0), z + nz * (e + back));
    }
    const R = K + 3;
    if (i) for (let k = 0; k < R - 1; k++) {
      const p = (i - 1) * R + k, q = i * R + k;
      if (s < 0) idx.push(p, q, p + 1, q, q + 1, p + 1);
      else idx.push(p, p + 1, q, q, p + 1, q + 1);
    }
  });
  const m = mesh(pos, idx, rk(c, o), 0.62);
  c.g.add(m);
  return m;
}

/** 주상절리: 육각 기둥을 빽빽이. top = 윗면 높이(장면), foot = 밑 높이 */
export function columns(c: SliceCtx, o: { box: [number, number, number, number]; top: (x: number, z: number) => number | null; foot?: (x: number, z: number) => number; size?: number; color?: string; unit?: number }) {
  const R = o.size ?? 0.8, w = R * Math.sqrt(3), L: [number, number, number, number, number][] = [], [x0, z0, x1, z1] = o.box, col = new THREE.Color(o.color ?? "#4a4541");
  for (let j = 0, z = z0; z < z1; z += R * 1.5, j++)
    for (let x = x0 + (j % 2 ? w / 2 : 0); x < x1; x += w) {
      if (Math.abs(x) > c.r - R || Math.abs(z) > c.r - R) continue;
      const y = o.top(x, z);
      if (y === null) continue;
      const f = o.foot?.(x, z) ?? c.sea - 1;
      if (y - f > 0.2) L.push([x, z, f, y, 0.72 + c.rnd() * 0.5]);
    }
  if (!L.length) return;
  const g = new THREE.CylinderGeometry(R * 0.95, R * 0.99, 1, 6, 1).toNonIndexed();
  g.computeVertexNormals();
  const im = new THREE.InstancedMesh(g, rockMaterial("#ffffff", { unit: o.unit ?? 1.3, moss: 0.05, crack: 0.35, wet: c.sea + 1.2 }), L.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), k = new THREE.Color();
  L.forEach(([x, z, f, y, v], i) => {
    im.setMatrixAt(i, m.compose(V(x, (f + y) / 2, z), q.setFromEuler(e.set((c.rnd() - 0.5) * 0.05, 0, (c.rnd() - 0.5) * 0.05)), V(1, y - f, 1)));
    im.setColorAt(i, k.copy(col).multiplyScalar(v));
  });
  im.castShadow = im.receiveShadow = true;
  c.g.add(im);
}

// ───────── 폭포

const T = { value: 0 };
const now = () => {
  T.value = (performance.now() / 1000) % 3600;
};
const NOISE = `float h2(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }`;

/** 흘러내리는 물: 가닥마다 물띠 + 밑의 물보라·거품 */
export function cascade(c: SliceCtx, o: { at: P2; /** 떨어지는 쪽 */ dir: P2; y1: number; y0: number; /** [가운데에서 옆으로, 너비] */ strands: [number, number][]; out?: number; mist?: number; pool?: number }) {
  const l = Math.hypot(...o.dir), dx = o.dir[0] / l, dz = o.dir[1] / l, px = -dz, pz = dx, H = o.y1 - o.y0, thr = o.out ?? 1.6, lit = c.night ? 0.42 : 1;
  const sheet = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: T, uL: { value: lit } },
    vertexShader: "attribute vec3 iS; varying vec2 vU; varying vec3 vS; void main(){ vU = uv; vS = iS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 vU; varying vec3 vS; uniform float uT, uL; ${NOISE}
void main(){ float y = vU.y * vS.y; float v = 1.6 + vU.y * 2.2; float t = uT * (4.5 + vS.z * .6);
  float a = n2(vec2(vU.x * vS.x * 3.2 + vS.z * 9., y * .22 - t * .36)) * .55 + n2(vec2(vU.x * vS.x * 9. + vS.z * 3., y * .5 - t)) * .45;
  float e = smoothstep(0., .22, vU.x) * smoothstep(1., .78, vU.x);
  float k = smoothstep(.24, .62, a + .22 * e + .1 * (1. - vU.y)) * e * smoothstep(0., .02, vU.y);
  vec3 col = mix(vec3(.72, .82, .88), vec3(1.), smoothstep(.35, .7, a)) * uL;
  gl_FragColor = vec4(col, k * (.94 - .15 * vU.y)); #include <colorspace_fragment>
}`.replace("; #include", ";\n#include"),
  });
  const P: number[] = [], U: number[] = [], S: number[] = [], I: number[] = [], M = 14;
  o.strands.forEach(([off, w], si) => {
    for (const lay of [0, 1]) {
      const b0 = P.length / 3, ww = w * (lay ? 0.8 : 1), th = thr * (lay ? 1.35 : 1);
      for (let k = 0; k <= M; k++) {
        const t = k / M, fall = Math.max(0, (t - 0.06) / 0.94), out = -0.9 + (t < 0.06 ? (t / 0.06) * 0.9 : 0.9) + th * Math.sqrt(fall);
        for (let i = 0; i <= 4; i++) {
          const u = i / 4, q = off + (u - 0.5) * ww * (1 + 0.22 * fall), bulge = 0.35 * Math.sin(u * Math.PI);
          P.push(o.at[0] + px * q + dx * (out + bulge), o.y1 - H * fall + 0.15, o.at[1] + pz * q + dz * (out + bulge));
          U.push(u, t);
          S.push(w, H, si * 1.7 + lay * 0.6);
        }
        if (k) for (let i = 0; i < 4; i++) {
          const a = b0 + (k - 1) * 5 + i, e = b0 + k * 5 + i;
          I.push(a, e, a + 1, a + 1, e, e + 1);
        }
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute("iS", new THREE.Float32BufferAttribute(S, 3));
  g.setIndex(I);
  const f = new THREE.Mesh(g, sheet);
  f.onBeforeRender = now;
  f.renderOrder = 3;
  c.g.add(f);
  // 물보라
  const n = o.mist ?? 60, span = Math.max(...o.strands.map(([a, w]) => Math.abs(a) + w / 2)), mp = new Float32Array(n * 3), ms = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const q = (c.rnd() * 2 - 1) * span * 1.1, e = thr * 1.2 + c.rnd() * 3.5;
    mp.set([o.at[0] + px * q + dx * e, o.y0 + 0.2, o.at[1] + pz * q + dz * e], i * 3);
    ms.set([c.rnd(), 0.7 + c.rnd() * 0.8], i * 2);
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  mg.setAttribute("iM", new THREE.BufferAttribute(ms, 2));
  const mist = new THREE.Points(mg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT: T, uL: { value: lit }, uH: { value: Math.min(7, 1.5 + H * 0.22) } },
    vertexShader: `attribute vec2 iM; uniform float uT, uH; varying float vA; void main(){ float t = fract(iM.x + uT * .16 * iM.y); vec3 p = position; p.y += t * uH * iM.y; p.x += sin(iM.x * 40.) * t * 2.; p.z += cos(iM.x * 31.) * t * 2.;
  vA = smoothstep(0., .15, t) * (1. - t); vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = min(260., (1.6 + t * 3.4) * iM.y * projectionMatrix[1][1] * 420. / -m.z); }`,
    fragmentShader: "varying float vA; uniform float uL; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.95, .98, 1.) * uL, smoothstep(1., 0., d) * vA * .26);\n#include <colorspace_fragment>\n}",
  }));
  mist.frustumCulled = false;
  mist.renderOrder = 4;
  c.g.add(mist);
  // 못에 이는 흰 거품
  if (o.pool) {
    const cx = o.at[0] + dx * thr * 1.3, cz = o.at[1] + dz * thr * 1.3, d = new THREE.Mesh(
      new THREE.CircleGeometry(o.pool, 40).rotateX(-Math.PI / 2).translate(cx, o.y0 + 0.06, cz),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { uT: T, uL: { value: lit }, uC: { value: new THREE.Vector3(cx, cz, o.pool) }, uD: { value: new THREE.Vector4(px, pz, span, 0) } },
        vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
        fragmentShader: `varying vec3 vP; uniform float uT, uL; uniform vec3 uC; uniform vec4 uD; ${NOISE}
void main(){ vec2 q = vP.xz - uC.xy; float a = clamp(dot(q, uD.xy), -uD.z, uD.z); float r = length(q - uD.xy * a) / (uC.z - uD.z * .6); vec2 e = normalize(q + 1e-4);
  float k = n2(vP.xz * .9 - e * uT * 1.2) * .55 + n2(vP.xz * 2.7 - e * uT * 2.1) * .45; float w = (1. - smoothstep(.05, .95, r));
  gl_FragColor = vec4(vec3(.94, .98, 1.) * uL, w * smoothstep(.32, .72, k + w * .42) * .9);
#include <colorspace_fragment>
}`,
      }));
    d.renderOrder = 2;
    c.g.add(d);
  }
}

/** 갯바위에 부서지는 흰 파도: 물가에서 band m 안쪽 물 위에 깔린 거품 결 */
export function foam(c: SliceCtx, o: { band?: number; k?: number; st?: number; box?: [number, number, number, number]; ok?: (x: number, z: number) => boolean } = {}) {
  const st = o.st ?? Math.max(1.2, c.r / 110), B = o.band ?? 8, [x0, z0, x1, z1] = o.box ?? [-c.r + 1, -c.r + 1, c.r - 1, c.r - 1], P: number[] = [], Q: number[] = [];
  for (let x = x0; x < x1 - st; x += st)
    for (let z = z0; z < z1 - st; z += st) {
      const m = c.d(x + st / 2, z + st / 2);
      if (m > 1.5 + st || m < -B - st || (o.ok && !o.ok(x, z))) continue;
      const v = [[x, z], [x, z + st], [x + st, z + st], [x + st, z]], d = v.map(([a, b]) => c.d(a, b));
      for (const k of [0, 1, 2, 0, 2, 3]) {
        P.push(v[k][0], c.sea + 0.07, v[k][1]);
        Q.push(-d[k]);
      }
    }
  if (!P.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("iQ", new THREE.Float32BufferAttribute(Q, 1));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT: T, uL: { value: c.night ? 0.32 : 1 }, uB: { value: B }, uK: { value: o.k ?? 1 } },
    vertexShader: "attribute float iQ; varying float vQ; varying vec3 vP; void main(){ vQ = iQ; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying float vQ; varying vec3 vP; uniform float uT, uL, uB, uK; ${NOISE}
void main(){ float big = n2(vP.xz * .045 + uT * .02), n = n2(vP.xz * .32 + vec2(uT * .12, -uT * .09)) * .6 + n2(vP.xz * 1.1 - uT * .16) * .4, f = n2(vP.xz * 3.1 + uT * .3);
  float q = vQ / uB; float near = 1. - smoothstep(0., 1., q);
  float crest = smoothstep(.62, 1., sin(vQ * 1.05 + uT * .7 + n * 5. + big * 6.)) * (1. - smoothstep(.35, 1., q));
  float edge = 1. - smoothstep(.04, .34, q + (n - .5) * .5);
  float a = clamp(edge * (.45 + .9 * f) + crest * .75 * smoothstep(.3, .65, f + n * .4), 0., 1.) * (.45 + .75 * big) * uK;
  gl_FragColor = vec4(vec3(.95, .985, 1.) * uL, min(.94, a * near * 1.6));
#include <colorspace_fragment>
}`,
  }));
  m.onBeforeRender = now;
  m.renderOrder = 2;
  m.userData.foam = false;
  c.g.add(m);
}

/** 산등성처럼 뾰족한 잡음 0~1 */
export const ridge = (x: number, z: number) => Math.max(0, 1 - Math.abs(2 * fbm(x, z) - 1) * 2.1);

// ───────── 바위 모양

/** 옆모습 윤곽(가로·세로 m)을 앞뒤로 부풀린 울퉁불퉁한 바위. 두께 T, 결 rough */
export function puffed(shape: P2[], o: { thick: number; step?: number; rough?: number; round?: number; m: THREE.Material; seed?: number; /** 윤곽을 들쭉날쭉하게 (m) */ jag?: number }) {
  const st = o.step ?? 0.45, f0 = toRing(shape), jg = o.jag ?? 0, f = jg ? (x: number, y: number) => f0(x, y) + (fbm(x / 0.9 + 31, y / 0.9) - 0.5) * 2.2 * jg + (fbm(x / 0.35, y / 0.35 + 17) - 0.5) * jg : f0, X = shape.map((p) => p[0]), Y = shape.map((p) => p[1]), x0 = Math.min(...X) - st - jg * 2, y0 = Math.min(...Y) - st - jg * 2, nx = Math.ceil((Math.max(...X) + jg * 2 - x0) / st) + 2, ny = Math.ceil((Math.max(...Y) + jg * 2 - y0) / st) + 2, sd = o.seed ?? 0;
  const out: number[] = [], R = o.round ?? o.thick * 1.1, rg = o.rough ?? 0.5;
  const jig = (x: number, y: number, k: number) => (fbm(x * 0.9 + sd + k * 5, y * 0.9 + 3) - 0.5) * 2 * rg + (fbm(x * 2.4 + k, y * 2.4 + sd) - 0.5) * rg * 0.9;
  const dep = (x: number, y: number, s: number) => {
    const d = f(x, y), t = Math.min(1, Math.max(0, d) / R);
    return s * o.thick * Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t))) + jig(x, y, s) * Math.min(1, Math.max(0, d) * 1.6);
  };
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const P: P2[] = [[x0 + i * st, y0 + j * st], [x0 + (i + 1) * st, y0 + j * st], [x0 + (i + 1) * st, y0 + (j + 1) * st], [x0 + i * st, y0 + (j + 1) * st]], F = P.map(([x, y]) => f(x, y) || 1e-5), q: P2[] = [];
      if (F.every((v) => v < 0)) continue;
      for (let a = 0; a < 4; a++) {
        const b = (a + 1) % 4;
        if (F[a] > 0) q.push(P[a]);
        if (F[a] > 0 !== F[b] > 0) {
          const t = F[a] / (F[a] - F[b]);
          q.push([P[a][0] + (P[b][0] - P[a][0]) * t, P[a][1] + (P[b][1] - P[a][1]) * t]);
        }
      }
      for (let a = 1; a + 1 < q.length; a++) {
        const tri = [q[0], q[a], q[a + 1]], ar = (tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) - (tri[2][0] - tri[0][0]) * (tri[1][1] - tri[0][1]);
        if (Math.abs(ar) < 1e-5) continue;
        for (const [x, y] of tri) out.push(x, y, dep(x, y, 1));
        for (const [x, y] of [tri[0], tri[2], tri[1]]) out.push(x, y, dep(x, y, -1));
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3));
  g.computeVertexNormals();
  const n = g.getAttribute("normal") as THREE.BufferAttribute;
  for (let i = 0; i < n.count; i++) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 0.5) n.setXYZ(i, 0, 1, 0);
  const me = new THREE.Mesh(g, o.m);
  me.castShadow = me.receiveShadow = true;
  return me;
}

/** 뾰족하게 솟은 바윗덩이들 (분화구 테의 봉우리) */
export function spires(c: SliceCtx, L: { x: number; z: number; y: number; h: number; w: number; ry: number }[], o: RockLook) {
  const m = rk(c, o);
  for (let k = 0; k < 6; k++) {
    const Q = L.filter((_, i) => i % 6 === k);
    if (!Q.length) continue;
    const im = new THREE.InstancedMesh(boulderGeo(k * 3 + 2, 3), m, Q.length), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    Q.forEach((p, i) => im.setMatrixAt(i, mt.compose(V(p.x, p.y, p.z), q.setFromEuler(e.set((c.rnd() - 0.5) * 0.3, p.ry, (c.rnd() - 0.5) * 0.3)), V(p.w, p.h, p.w * (0.6 + c.rnd() * 0.4)))));
    im.castShadow = im.receiveShadow = true;
    c.g.add(im);
  }
}

/** 고랑 지어 심은 것 (차나무 이랑·유채): 윤곽 안을 dir 쪽으로 나란히 */
export function rows(c: SliceCtx, ring: P2[], o: { ry: number; gap: number; w: number; h: number; colors: string[]; seg?: number; jag?: number; ok?: (x: number, z: number) => boolean }) {
  const f = toRing(ring), ca = Math.cos(o.ry), sa = Math.sin(o.ry), seg = o.seg ?? 1.7, cx = ring.reduce((a, p) => a + p[0], 0) / ring.length, cz = ring.reduce((a, p) => a + p[1], 0) / ring.length, R = Math.max(...ring.map((p) => Math.hypot(p[0] - cx, p[1] - cz)));
  const L: [number, number, number][] = [];
  for (let v = -R; v < R; v += o.gap)
    for (let u = -R; u < R; u += seg) {
      const x = cx + u * ca - v * sa, z = cz + u * sa + v * ca;
      if (Math.max(Math.abs(x), Math.abs(z)) < c.r - o.w && f(x, z) > o.w * 0.6 && (!o.ok || o.ok(x, z))) L.push([x, z, c.H(x, z)]);
    }
  if (!L.length) return;
  const g = new THREE.SphereGeometry(0.5, 10, 7), p = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (o.jag ?? 0.1) * (fbm(x * 9 + 3, z * 9 + y * 7) - 0.5) * 2, sq = (v: number) => Math.sign(v) * Math.pow(Math.abs(v) * 2, 0.55) * 0.5;
    p.setXYZ(i, sq(x) * k, sq(y) * k, sq(z) * k);
  }
  g.computeVertexNormals();
  const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.95 }), L.length), m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -o.ry), k = new THREE.Color();
  L.forEach(([x, z, y], i) => {
    const s = 0.9 + c.rnd() * 0.2;
    im.setMatrixAt(i, m.compose(V(x, y + o.h * 0.42 * s, z), q, V(seg * 1.12, o.h * s, o.w * s)));
    im.setColorAt(i, k.set(o.colors[Math.floor(c.rnd() * o.colors.length)]).multiplyScalar(0.86 + c.rnd() * 0.28));
  });
  im.castShadow = im.receiveShadow = true;
  c.g.add(im);
}

/** 돌하르방 (앞이 +z) */
export function haru(c: SliceCtx, x: number, y: number, z: number, h: number, ry: number) {
  const m = rockMaterial("#5e5a55", { unit: 0.35, moss: 0.1, crack: 0.2 }), k = h / 2, put = (g: THREE.BufferGeometry) => c.b.add(g.scale(k, k, k).rotateY(ry).translate(x, y, z), m);
  put(new THREE.CylinderGeometry(0.3, 0.38, 1.15, 14).scale(1, 1, 0.82).translate(0, 0.57, 0));
  put(new THREE.SphereGeometry(0.33, 16, 12).scale(1, 1.2, 0.95).translate(0, 1.42, 0));
  put(new THREE.CylinderGeometry(0.42, 0.44, 0.1, 18).translate(0, 1.68, 0));
  put(new THREE.SphereGeometry(0.32, 14, 8, 0, 6.3, 0, 1.6).scale(1, 0.95, 1).translate(0, 1.7, 0));
  for (const s of [-1, 1]) {
    put(new THREE.SphereGeometry(0.085, 10, 8).scale(1, 0.8, 0.6).translate(s * 0.13, 1.5, 0.28));
    put(new THREE.CapsuleGeometry(0.09, 0.36, 4, 8).rotateZ(s * 1.15).translate(s * 0.14, s > 0 ? 0.92 : 0.72, 0.28));
    put(new THREE.CapsuleGeometry(0.1, 0.5, 4, 8).rotateZ(-s * 0.12).translate(s * 0.34, 0.85, 0.04));
  }
  put(new THREE.SphereGeometry(0.075, 10, 8).scale(1, 2, 1).translate(0, 1.38, 0.31));
  put(new THREE.BoxGeometry(0.2, 0.035, 0.05).translate(0, 1.2, 0.29));
}
