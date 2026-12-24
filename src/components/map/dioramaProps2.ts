/** 실제 지도 조각 위에 얹는 물건 2: 선로·해변열차·스카이캡슐·케이블카·잔도·방파제·서핑·글자 조형물·간판·차양 */
import * as THREE from "three";
import { Batch, beam, type Kit } from "./dioramaKit";
import { along, lit, V } from "./dioramaProps";
import type { SliceCtx } from "./dioramaSlice";

type P2 = [number, number];
type Y2 = (x: number, z: number, t: number) => number;
type C0 = { b: Batch; kit: Kit; night: boolean };

/** 네모 안에 드는 이어진 토막들 */
export function runs(line: P2[], step: number, r: number): [number, number, number][][] {
  const out: [number, number, number][][] = [];
  let cur: [number, number, number][] = [];
  for (const p of along(line, step)) {
    if (Math.abs(p[0]) < r && Math.abs(p[1]) < r) cur.push(p);
    else {
      if (cur.length > 1) out.push(cur);
      cur = [];
    }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}
/** 점마다 왼쪽(진행 방향 기준) 단위 벡터 */
const sideOf = (P: [number, number, number][], i: number): P2 => {
  const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
  return [dz / l, -dx / l];
};

/** 땅을 따라 눕힌 띠. off = 옆으로 민 거리, 무늬 v 는 1m = 1 */
export function ribbon(c: SliceCtx, line: P2[], w: number, m: THREE.Material, o: { lift?: number; y?: Y2; off?: number; step?: number; thick?: number } = {}) {
  const Y: Y2 = o.y ?? ((x, z) => c.H(x, z)), lift = o.lift ?? 0.06, f = o.off ?? 0;
  for (const P of runs(line, o.step ?? 3, c.r - 0.3)) {
    const pos: number[] = [], uv: number[] = [], L: number[][] = [];
    let s = 0;
    P.forEach(([x, z, t], i) => {
      const [nx, nz] = sideOf(P, i), a: P2 = [x + nx * (f + w / 2), z + nz * (f + w / 2)], b: P2 = [x + nx * (f - w / 2), z + nz * (f - w / 2)];
      if (i) s += Math.hypot(x - P[i - 1][0], z - P[i - 1][1]);
      const ya = Y(a[0], a[1], t) + lift, yb = Y(b[0], b[1], t) + lift;
      L.push([a[0], ya, a[1], b[0], yb, b[1], s]);
    });
    const quad = (p: number[][], u: number[][]) => {
      for (const k of [0, 1, 2, 0, 2, 3]) {
        pos.push(...p[k]);
        uv.push(...u[k]);
      }
    };
    for (let i = 0; i + 1 < L.length; i++) {
      const A = L[i], B = L[i + 1], a0 = A.slice(0, 3), b0 = A.slice(3, 6), a1 = B.slice(0, 3), b1 = B.slice(3, 6);
      quad([a0, b0, b1, a1], [[0, A[6]], [w, A[6]], [w, B[6]], [0, B[6]]]);
      if (o.thick) {
        const dn = (p: number[]) => [p[0], p[1] - o.thick!, p[2]];
        quad([dn(a0), a0, a1, dn(a1)], [[0, 0], [0, 1], [1, 1], [1, 0]]);
        quad([b0, dn(b0), dn(b1), b1], [[0, 1], [0, 0], [1, 0], [1, 1]]);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    c.b.add(g, m);
  }
}

/** 철길: 자갈 둔덕·침목·레일 두 줄 (전철화 구간은 전차선 기둥) */
export function railway(c: SliceCtx, line: P2[], o: { y?: Y2; bed?: number; poles?: boolean } = {}) {
  const Y: Y2 = o.y ?? ((x, z) => c.H(x, z)), k = c.kit;
  const grav = k.M("#8b8378", undefined, { roughness: 1 }), tie = k.M("#5d5148", undefined, { roughness: 1 }), st = k.M("#a9a29a", undefined, { roughness: 0.35, metalness: 0.7 }), gal = k.M("#aeb4b6", undefined, { roughness: 0.5, metalness: 0.4 });
  ribbon(c, line, o.bed ?? 3.4, grav, { lift: 0.18, thick: 0.4, y: Y });
  for (const s of [-0.74, 0.74]) ribbon(c, line, 0.1, st, { lift: 0.42, off: s, thick: 0.16, y: Y });
  for (const P of runs(line, 0.9, c.r - 1)) P.forEach(([x, z, t], i) => {
    const [nx, nz] = sideOf(P, i);
    c.b.add(new THREE.BoxGeometry(2.5, 0.16, 0.26).rotateY(-Math.atan2(nz, nx)).translate(x, Y(x, z, t) + 0.22, z), tie);
  });
  if (o.poles)
    for (const P of runs(line, 42, c.r - 4)) P.forEach(([x, z, t], i) => {
      const [nx, nz] = sideOf(P, i), y = Y(x, z, t), px = x + nx * 2.9, pz = z + nz * 2.9;
      c.b.add(new THREE.CylinderGeometry(0.11, 0.14, 7, 8).translate(px, y + 3.5, pz), gal);
      c.b.add(beam(V(px, y + 6.4, pz), V(x, y + 6.1, z + 0.001), 0.08, 0.08), gal);
      const q = P[i + 1];
      if (q) for (const h of [5.6, 6.3]) c.b.add(beam(V(x, y + h, z), V(q[0], Y(q[0], q[1], q[2]) + h, q[1] + 0.001), 0.035, 0.035), k.M("#55585a"));
    });
}

/** 높이 y(t) 로 가는 길·잔도·스카이워크: 바닥판 + 난간 + 다리 */
export function walkway(c: SliceCtx, line: P2[], w: number, y: Y2, o: { floor?: string; rail?: string; glass?: boolean; legs?: number; leg?: string; post?: number; thick?: number; mat?: THREE.Material; high?: number; roof?: boolean; folk?: number } = {}) {
  const { b, kit } = c, fl = o.mat ?? kit.M(o.floor ?? "#8b6d50", undefined, { roughness: 0.9 }), rl = kit.M(o.rail ?? "#6e4a34", undefined, { roughness: 0.6 }), lg = kit.M(o.leg ?? "#9aa0a2", undefined, { roughness: 0.7 }), h = o.high ?? 1.15, th = o.thick ?? 0.28;
  ribbon(c, line, w, fl, { lift: 0, y, thick: th, step: 2 });
  for (const P of runs(line, o.post ?? 2, c.r - 0.6)) {
    let last = 0;
    P.forEach(([x, z, t], i) => {
      const [nx, nz] = sideOf(P, i), yy = y(x, z, t);
      for (const s of [-1, 1]) {
        const e = (s * (w - 0.1)) / 2, px = x + nx * e, pz = z + nz * e;
        b.add(new THREE.BoxGeometry(0.09, h, 0.09).translate(px, yy + h / 2, pz), rl);
        const q = P[i + 1];
        if (!q) continue;
        const [mx, mz] = sideOf(P, i + 1), qx = q[0] + mx * e, qz = q[1] + mz * e, qy = y(q[0], q[1], q[2]);
        for (const u of o.glass ? [1] : [1, 0.66, 0.33]) b.add(beam(V(px, yy + h * u, pz), V(qx, qy + h * u, qz + 0.001), u === 1 ? 0.1 : 0.055, u === 1 ? 0.08 : 0.055), rl);
      }
      last += o.post ?? 2;
      if (o.legs && last >= o.legs) {
        last = 0;
        const gy = c.d(x, z) < 0 ? c.sea - 2 : c.H(x, z) - 0.5;
        if (yy - th - gy > 0.6)
          for (const s of w > 3 ? [-1, 1] : [0]) b.add(new THREE.CylinderGeometry(w > 3 ? 0.28 : 0.2, w > 3 ? 0.34 : 0.24, yy - th - gy, 8).translate(x + nx * s * w * 0.32, (yy - th + gy) / 2, z + nz * s * w * 0.32), lg);
      }
      if (o.folk && c.rnd() < o.folk) b.folk(x + nx * (c.rnd() - 0.5) * w * 0.6, yy + 0.02, z + nz * (c.rnd() - 0.5) * w * 0.6, c.rnd() * 6.28);
    });
  }
}

/** 다각형 판 (방파제·선착장·다리 상판) */
export function slab(c: C0, ring: P2[], y0: number, y1: number, m: THREE.Material) {
  const s = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
  c.b.add(new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0), m);
}

/** 테트라포드 하나 (네 다리) */
function tetraGeo() {
  const g: number[] = [], n: number[] = [], D = [V(0, 1, 0), V(0.943, -0.333, 0), V(-0.471, -0.333, 0.816), V(-0.471, -0.333, -0.816)], q = new THREE.Quaternion();
  for (const d of D) {
    const k = new THREE.CylinderGeometry(0.3, 0.46, 1.05, 7).toNonIndexed().translate(0, 0.5, 0).applyQuaternion(q.setFromUnitVectors(V(0, 1, 0), d));
    g.push(...k.getAttribute("position").array);
    n.push(...k.getAttribute("normal").array);
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute("position", new THREE.Float32BufferAttribute(g, 3));
  o.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
  return o;
}
export function tetrapods(c: SliceCtx, pts: [number, number, number][], size = 1.9, color = "#b1ab9e") {
  pts = pts.filter(([x, , z]) => Math.abs(x) < c.r - 2 && Math.abs(z) < c.r - 2);
  if (!pts.length) return;
  const im = new THREE.InstancedMesh(tetraGeo(), new THREE.MeshStandardMaterial({ roughness: 0.95 }), pts.length), m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), k = new THREE.Color();
  pts.forEach(([x, y, z], i) => {
    const s = size * (0.85 + c.rnd() * 0.3);
    im.setMatrixAt(i, m.compose(V(x, y, z), q.setFromEuler(e.set(c.rnd() * 6, c.rnd() * 6, c.rnd() * 6)), V(s, s, s)));
    im.setColorAt(i, k.set(color).multiplyScalar(0.82 + c.rnd() * 0.3));
  });
  im.castShadow = im.receiveShadow = true;
  c.g.add(im);
}

/** 방파제: 콘크리트 길 + 바다 쪽 파라펫 + 테트라포드. out = 바다 쪽 (+1 왼쪽 / -1 오른쪽 / 0 양쪽) */
export function mole(c: SliceCtx, line: P2[], w: number, o: { y?: number; out?: number; tetra?: number; size?: number; color?: string; wall?: string } = {}) {
  const y = c.sea + (o.y ?? 3), con = c.kit.M(o.color ?? "#bdb8ac", undefined, { roughness: 0.95 }), T: [number, number, number][] = [], sides = o.out ? [o.out] : [-1, 1];
  ribbon(c, line, w, con, { lift: 0, y: () => y, thick: (o.y ?? 3) + 3, step: 4 });
  if (o.out) ribbon(c, line, 0.6, o.wall ? c.kit.M(o.wall) : con, { lift: 1.5, y: () => y, off: o.out * (w / 2 - 0.3), thick: 1.6, step: 4 });
  const rows = o.tetra ?? 3, sz = o.size ?? 1.9;
  if (rows)
    for (const P of runs(line, sz * 1.15, c.r)) {
      P.forEach(([x, z], i) => {
        const [nx, nz] = sideOf(P, i);
        for (const s of sides) for (let k = 0; k < rows; k++) {
          const e = s * (w / 2 + sz * (0.55 + k * 0.95));
          T.push([x + nx * e + (c.rnd() - 0.5), y - sz * (0.35 + k * 0.72), z + nz * e + (c.rnd() - 0.5)]);
        }
      });
      // 끝머리
      const [x, z] = P[P.length - 1], a = P[Math.max(0, P.length - 2)], an = Math.atan2(z - a[1], x - a[0]);
      for (let i = -4; i <= 4; i++) for (let k = 0; k < rows; k++) {
        const e = w * 0.5 + sz * (0.5 + k * 0.9), u = an + (i / 4) * 1.4;
        T.push([x + Math.cos(u) * e, y - sz * (0.4 + k * 0.7), z + Math.sin(u) * e]);
      }
    }
  tetrapods(c, T, sz);
  const L = along(line, 4), last = L[L.length - 1];
  return { x: last[0], y, z: last[1] };
}

/** 선을 따라 오가는(또는 한 방향으로 도는) 탈것 */
export function ride(line: THREE.Vector3[], objs: THREE.Object3D[], o: { sp: number; gap?: number; start?: number; back?: boolean }) {
  const cum = [0];
  for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + line[i].distanceTo(line[i - 1]));
  const L = cum[cum.length - 1], p = V(0, 0, 0), q = V(0, 0, 0);
  const at = (s: number, out: THREE.Vector3) => {
    s = Math.max(0, Math.min(L - 0.01, s));
    let a = 0, b = cum.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (cum[m] <= s) a = m;
      else b = m;
    }
    return out.lerpVectors(line[a], line[b], (s - cum[a]) / (cum[b] - cum[a] || 1));
  };
  return (t: number) =>
    objs.forEach((g, i) => {
      let s = (o.start ?? 0) + t * o.sp + i * (o.gap ?? 12);
      if (o.back) {
        // 끝에서 잠깐 서고 되돌아옴
        const n = objs.length * (o.gap ?? 12), T = 2 * (L - n), u = (((t * o.sp) % T) + T) % T, h = u < T / 2 ? u : T - u;
        s = h + i * (o.gap ?? 12);
      } else s = ((s % L) + L) % L;
      at(s, p);
      at(s + 1.5, q);
      if (q.distanceToSquared(p) < 0.01) q.copy(p).add(at(s - 1.5, V(0, 0, 0)).sub(p).negate());
      g.position.copy(p);
      g.rotation.set(0, Math.atan2(q.x - p.x, q.z - p.z), 0);
    });
}

/** 한 덩어리 탈것: b 에 모은 조각으로 새 무리를 만듦 */
export function own(c: C0, make: (b: Batch) => void) {
  void c;
  const g = new THREE.Group(), b = new Batch();
  make(b);
  b.build(g);
  return g;
}
/** 스카이캡슐 (길이 z, 아래가 0): 네 가지 원색 상자에 흰 지붕·큰 창 */
export function skyCapsule(c: C0, color: string) {
  const m = c.kit.M(color, undefined, { roughness: 0.4 }), w = c.kit.M("#eef0ee", undefined, { roughness: 0.5 }), gl = c.kit.M(c.night ? "#ffe2a0" : "#33474f", undefined, c.night ? { emissive: new THREE.Color("#ffd27a"), emissiveIntensity: 1 } : { roughness: 0.12, metalness: 0.4 });
  return own(c, (b) => {
    b.box(1.9, 0.4, 2.7, c.kit.M("#3a3d40"), 0, 0, 0);
    b.box(2, 1, 2.9, m, 0, 0.4, 0);
    b.box(1.86, 1.1, 2.76, gl, 0, 1.4, 0);
    for (const x of [-0.95, 0.95]) for (const z of [-1.4, -0.45, 0.45, 1.4]) b.box(0.1, 1.1, 0.12, m, x, 1.4, z);
    for (const x of [-0.5, 0.5]) for (const z of [-1.4, 1.4]) b.box(0.1, 1.1, 0.1, m, x, 1.4, z);
    b.box(2.1, 0.22, 3, m, 0, 2.5, 0);
    b.box(1.8, 0.2, 2.6, w, 0, 2.72, 0);
  });
}
/** 해변열차 한 칸: 앞이 둥근 붉은(파랑·초록) 전차, 크림색 창 띠 */
export function beachTram(c: C0, color: string, len = 13) {
  const m = c.kit.M(color, undefined, { roughness: 0.4 }), cr = c.kit.M("#f3ead2", undefined, { roughness: 0.5 }), gl = c.kit.M(c.night ? "#ffe2a0" : "#2f4048", undefined, c.night ? { emissive: new THREE.Color("#ffd27a"), emissiveIntensity: 1 } : { roughness: 0.12, metalness: 0.4 }), dk = c.kit.M("#34373a");
  return own(c, (b) => {
    b.box(2.3, 0.5, len - 1, dk, 0, 0.2, 0);
    b.box(2.6, 1.15, len, m, 0, 0.65, 0);
    b.box(2.52, 1.05, len - 0.1, gl, 0, 1.8, 0);
    for (let i = 0; i <= 8; i++) for (const x of [-1.29, 1.29]) b.box(0.06, 1.05, 0.22, cr, x, 1.8, -len / 2 + 0.15 + (i * (len - 0.3)) / 8);
    b.box(2.62, 0.32, len, cr, 0, 2.85, 0);
    b.box(2.2, 0.3, len - 0.8, m, 0, 3.15, 0);
    for (const z of [-1, 1]) {
      b.add(new THREE.CylinderGeometry(1.28, 1.28, 2.5, 18, 1, false, 0, Math.PI).rotateY(z > 0 ? -Math.PI / 2 : Math.PI / 2).scale(1, 1, 0.45).translate(0, 1.9, (z * len) / 2), m);
      b.add(new THREE.SphereGeometry(0.2, 10, 8).translate(0, 1.15, z * (len / 2 + 0.55)), lit(c.kit, c.night, "#fff0b8", 2));
    }
  });
}
/** 케이블카 객차: 매다는 팔까지 (줄이 y=0) */
export function gondola(c: C0, color = "#3a2f2b") {
  const m = c.kit.M(color, undefined, { roughness: 0.4 }), gl = c.kit.M(c.night ? "#ffe2a0" : "#3a4d55", undefined, c.night ? { emissive: new THREE.Color("#ffd27a"), emissiveIntensity: 0.9 } : { roughness: 0.1, metalness: 0.4 }), st = c.kit.M("#b9bfc2", undefined, { metalness: 0.5, roughness: 0.4 });
  return own(c, (b) => {
    b.box(0.5, 0.35, 1, st, 0, -0.2, 0);
    b.box(0.14, 2, 0.14, st, 0, -2.1, 0);
    b.box(2, 0.2, 2.3, m, 0, -2.3, 0);
    b.box(1.96, 1.2, 2.26, gl, 0, -3.5, 0);
    for (const x of [-1, 1]) for (const z of [-1.15, 0, 1.15]) b.box(0.1, 1.2, 0.12, m, x, -3.5, z);
    b.box(2.06, 0.95, 2.36, m, 0, -4.45, 0);
  });
}

/** 삭도: 기둥 [x, 바닥 y, z, 높이] 사이로 처지는 줄 두 쌍. 돌아오는 고리 선을 돌려줌 */
export function ropeway(c: SliceCtx, T: [number, number, number, number][], o: { gap?: number; color?: string; sag?: number; bare?: number[]; /** 줄 굵기 배수 (넓은 장면에서 보이게) */ fat?: number } = {}) {
  const st = c.kit.M(o.color ?? "#9fb0b8", undefined, { roughness: 0.5, metalness: 0.2 }), wire = c.kit.M("#3b4043"), g = (o.gap ?? 7) / 2, a = T[0], e = T[T.length - 1], L0 = Math.hypot(e[0] - a[0], e[2] - a[2]), nx = -(e[2] - a[2]) / L0, nz = (e[0] - a[0]) / L0;
  const line = (s: number) => {
    const P: THREE.Vector3[] = [];
    for (let i = 0; i + 1 < T.length; i++) {
      const A = T[i], B = T[i + 1], L = Math.hypot(B[0] - A[0], B[2] - A[2]), n = Math.max(6, Math.round(L / 14)), sag = L * (o.sag ?? 0.035);
      for (let k = i ? 1 : 0; k <= n; k++) {
        const t = k / n;
        P.push(V(A[0] + (B[0] - A[0]) * t + nx * g * s, A[1] + A[3] + (B[1] + B[3] - A[1] - A[3]) * t - 4 * sag * t * (1 - t), A[2] + (B[2] - A[2]) * t + nz * g * s));
      }
    }
    return P;
  };
  const p = line(1), q = line(-1).reverse();
  for (const L of [p, q]) for (let i = 0; i + 1 < L.length; i++) if (Math.max(Math.abs(L[i].x), Math.abs(L[i].z), Math.abs(L[i + 1].x), Math.abs(L[i + 1].z)) < c.r) c.b.add(beam(L[i], L[i + 1].clone().add(V(0, 0, 0.001)), 0.09 * (o.fat ?? 1), 0.09 * (o.fat ?? 1)), wire);
  T.forEach(([x, y, z, h], i) => {
    if (o.bare?.includes(i)) return;
    // 네 다리 철탑
    const f = Math.min(6, h * 0.12) + 1.6, lv = Math.max(3, Math.round(h / 8)), ry = Math.atan2(nx, nz);
    const at = (u: number, v: number, t: number) => {
      const k = f * (1 - t) + 1.1 * t, lx = u * k, lz = v * k;
      return V(x + lx * Math.cos(ry) + lz * Math.sin(ry), y + h * t, z - lx * Math.sin(ry) + lz * Math.cos(ry));
    };
    const C: P2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let j = 0; j < 4; j++) {
      const [u, v] = C[j], [u2, v2] = C[(j + 1) % 4];
      for (let l = 0; l < lv; l++) {
        c.b.add(beam(at(u, v, l / lv), at(u, v, (l + 1) / lv), 0.42, 0.42), st);
        c.b.add(beam(at(u, v, l / lv), at(u2, v2, (l + 1) / lv), 0.18, 0.18), st);
        c.b.add(beam(at(u2, v2, l / lv), at(u, v, (l + 1) / lv), 0.18, 0.18), st);
        c.b.add(beam(at(u, v, (l + 1) / lv), at(u2, v2, (l + 1) / lv), 0.16, 0.16), st);
      }
    }
    c.b.add(beam(V(x + nx * (g + 1.6), y + h + 0.5, z + nz * (g + 1.6)), V(x - nx * (g + 1.6), y + h + 0.5, z - nz * (g + 1.6) + 0.001), 0.8, 0.9), st);
    for (const s of [-1, 1]) c.b.add(new THREE.BoxGeometry(0.6, 0.5, 5).rotateY(Math.atan2(e[0] - a[0], e[2] - a[2])).translate(x + nx * g * s, y + h + 0.05, z + nz * g * s), c.kit.M("#4a5054"));
  });
  return [...p, ...q, p[0].clone()];
}

/** 하트·둥근 고리 포토존 (면이 ry 쪽을 봄) */
export function frame(c: C0, x: number, y: number, z: number, h: number, ry: number, o: { heart?: boolean; color?: string } = {}) {
  const m = c.kit.M(o.color ?? "#d2232a", undefined, { roughness: 0.4 }), P: THREE.Vector3[] = [], n = 48;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832;
    if (o.heart) P.push(V((16 * Math.sin(a) ** 3) / 34 * h, ((13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 17) / 30) * h, 0));
    else P.push(V((Math.sin(a) * h) / 2, ((1 - Math.cos(a)) * h) / 2, 0));
  }
  c.b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true), 72, h * 0.045, 8, true).rotateY(ry).translate(x, y, z), m);
  c.b.box(h * 0.8, 0.25, h * 0.3, c.kit.M("#b8b3a8"), x, y - 0.05, z, ry);
}

/** 글자 조형물: 한 글자씩 두께 있게 서 있음 */
export function blockLetters(c: SliceCtx, text: string, h: number, x: number, z: number, ry: number, colors: string[], o: { y?: number; gap?: number } = {}) {
  const N = 96, step = h * 0.86 + (o.gap ?? h * 0.12), all = [...text], W = step * all.length, y0 = o.y ?? c.H(x, z);
  const cv = document.createElement("canvas");
  cv.width = cv.height = N;
  const k = cv.getContext("2d", { willReadFrequently: true })!;
  all.forEach((ch, i) => {
    if (ch === " ") return;
    k.clearRect(0, 0, N, N);
    k.font = `900 ${N * 0.98}px Arial, 'Noto Sans KR', sans-serif`;
    k.textAlign = "center";
    k.textBaseline = "alphabetic";
    k.fillStyle = "#fff";
    k.fillText(ch, N / 2, N * 0.86, N);
    const d = k.getImageData(0, 0, N, N).data, q = 2, u = h / (N * 0.72), m = c.kit.M(colors[i % colors.length], undefined, { roughness: 0.45 });
    // 줄마다 이어진 칸을 상자로
    for (let j = 0; j < N; j += q)
      for (let a = 0; a < N; ) {
        if (d[((j + 1) * N + a) * 4 + 3] < 128) {
          a++;
          continue;
        }
        let e = a;
        while (e < N && d[((j + 1) * N + e) * 4 + 3] >= 128) e++;
        const lx = -W / 2 + step * (i + 0.5) + ((a + e) / 2 - N / 2) * u, ly = (N * 0.86 - j - q / 2) * u;
        c.b.add(new THREE.BoxGeometry((e - a) * u, q * u * 1.02, h * 0.22).translate(lx, ly, 0).rotateY(ry).translate(x, y0 + 0.2, z), m);
        a = e;
      }
  });
  c.b.box(W + h * 0.4, 0.3, h * 0.5, c.kit.M("#c9c5bb"), x, y0 - 0.08, z, ry);
}

/** 서핑: 보드 거치대와 바다 위 서퍼·보드 */
export function surf(c: SliceCtx, racks: P2[], n: number, far: [number, number] = [-14, -46]) {
  const cols = ["#f2f4f3", "#e8583a", "#3aa0c8", "#f4c33a", "#5fb39a", "#f2f4f3"], bd = new THREE.CapsuleGeometry(0.28, 2.1, 4, 10).scale(1, 1, 0.16);
  const im = new THREE.InstancedMesh(bd, new THREE.MeshStandardMaterial({ roughness: 0.35 }), racks.length * 12 + n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), k = new THREE.Color(), one = V(1, 1, 1);
  let i = 0;
  const wood = c.kit.M("#9a6b43", undefined, { roughness: 0.9 }), suit = c.kit.M("#1d2228"), skin = c.kit.M("#d3a07c");
  for (const [x, z] of racks) {
    const y = c.H(x, z), ry = c.rnd() * 6;
    for (const s of [-1, 1]) {
      c.b.box(4.4, 0.1, 0.1, wood, x + Math.sin(ry) * s * 0.5, y + 1.3, z + Math.cos(ry) * s * 0.5, ry);
      for (const u of [-2.1, 0, 2.1]) c.b.box(0.1, 1.4, 0.1, wood, x + Math.cos(ry) * u + Math.sin(ry) * s * 0.5, y, z - Math.sin(ry) * u + Math.cos(ry) * s * 0.5, ry);
    }
    for (let j = 0; j < 12; j++) {
      const u = -1.95 + j * 0.355;
      im.setMatrixAt(i, m.compose(V(x + Math.cos(ry) * u, y + 1.4, z - Math.sin(ry) * u), q.setFromEuler(e.set(0.12, ry + Math.PI / 2, 0, "YXZ")), one));
      im.setColorAt(i++, k.set(cols[Math.floor(c.rnd() * 6)]));
    }
  }
  for (let t = 0, j = 0; t < n * 80 && j < n; t++) {
    const x = (c.rnd() * 2 - 1) * (c.r - 6), z = (c.rnd() * 2 - 1) * (c.r - 6), d = c.d(x, z);
    if (d > far[0] || d < far[1]) continue;
    j++;
    const a = c.rnd() * 6.28, stand = c.rnd() < 0.3;
    im.setMatrixAt(i, m.compose(V(x, c.sea + 0.12, z), q.setFromEuler(e.set(Math.PI / 2, 0, a, "YXZ")), one));
    im.setColorAt(i++, k.set(cols[Math.floor(c.rnd() * 6)]));
    const y = c.sea + 0.2;
    c.b.add(new THREE.CapsuleGeometry(0.2, stand ? 1 : 0.5, 3, 8).translate(x, y + (stand ? 0.7 : 0.4), z), suit);
    c.b.add(new THREE.SphereGeometry(0.13, 8, 6).translate(x, y + (stand ? 1.55 : 0.98), z), skin);
  }
  im.count = i;
  im.castShadow = true;
  c.g.add(im);
}

/** 짚 파라솔 줄 */
export function strawParasols(c: SliceCtx, pts: P2[]) {
  const straw = new THREE.MeshStandardMaterial({ color: "#b8925a", roughness: 1 }), pole = new THREE.MeshStandardMaterial({ color: "#8a6a48" }), a = new THREE.InstancedMesh(new THREE.ConeGeometry(1.7, 0.95, 14).translate(0, 2.5, 0), straw, pts.length), b = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.07, 2.2, 6).translate(0, 1.1, 0), pole, pts.length), m = new THREE.Matrix4();
  pts.forEach(([x, z], i) => {
    m.makeTranslation(x, c.H(x, z), z);
    a.setMatrixAt(i, m);
    b.setMatrixAt(i, m);
  });
  a.castShadow = b.castShadow = true;
  c.g.add(a, b);
}

/** 조건에 맞는 자리 n 곳 (서로 gap m 떨어지게) */
export function scatter(c: SliceCtx, n: number, ok: (x: number, z: number) => boolean, gap = 0, box?: [number, number, number, number]): P2[] {
  const out: P2[] = [], [x0, z0, x1, z1] = box ?? [-c.r + 3, -c.r + 3, c.r - 3, c.r - 3];
  for (let i = 0; i < n * 80 && out.length < n; i++) {
    const x = x0 + c.rnd() * (x1 - x0), z = z0 + c.rnd() * (z1 - z0);
    if (ok(x, z) && (!gap || !out.some((p) => Math.hypot(p[0] - x, p[1] - z) < gap))) out.push([x, z]);
  }
  return out;
}

/** 하늘 바위: 울퉁불퉁한 큰 바위 하나 (밑이 y) */
export function crag(c: SliceCtx, m: THREE.Material, x: number, y: number, z: number, s: [number, number, number], ry: number, geo: THREE.BufferGeometry) {
  const o = new THREE.Mesh(geo, m);
  o.scale.set(...s);
  o.rotation.y = ry;
  o.position.set(x, y + s[1] * 0.35, z);
  o.castShadow = o.receiveShadow = true;
  c.g.add(o);
}

/** [경도, 위도, …] → 조각 좌표 */
export const ring = (c: SliceCtx, p: readonly number[]) => {
  const o: P2[] = [];
  for (let i = 0; i + 1 < p.length; i += 2) o.push(c.at(p[i + 1], p[i]));
  return o;
};
/** 물가에서 뭍 쪽 방향 */
export const inward = (c: SliceCtx, x: number, z: number): P2 => {
  const gx = c.d(x + 3, z) - c.d(x - 3, z), gz = c.d(x, z + 3) - c.d(x, z - 3), l = Math.hypot(gx, gz) || 1;
  return [gx / l, gz / l];
};
export const pos = (c: SliceCtx, la: number, lo: number): [number, number, number] => {
  const [x, z] = c.at(la, lo);
  return [x, c.d(x, z) < 0 ? c.sea : c.H(x, z), z];
};
/** 물가 거리가 q 가 되는 곳까지 (남북으로) 옮김 */
export const off = (c: SliceCtx, [x, z]: P2, q: number): P2 => {
  let lo = -c.r, hi = c.r;
  for (let i = 0; i < 26; i++) {
    const m = (lo + hi) / 2;
    if (c.d(x, m) > q) lo = m;
    else hi = m;
  }
  void z;
  return [x, lo];
};

/** 작은 고깃배: 흰 조타실·돛대 등, 선체 색 번갈아 */
export function fisher(c: SliceCtx, x: number, z: number, len: number, ry: number, i: number) {
  const { b, kit } = c, H = kit.M(["#f0f2f3", "#2c6fae", "#f0f2f3", "#2f8f8a", "#c7473a"][i % 5], undefined, { roughness: 0.5 }), w = kit.M("#f4f5f6"), gl = kit.M("#26343f", undefined, { roughness: 0.2 }), st = kit.M("#c4c9cc");
  const s = new THREE.Shape(), wd = len * 0.26;
  s.moveTo(-wd / 2, -len / 2);
  s.lineTo(-wd / 2, len * 0.2);
  s.quadraticCurveTo(-wd * 0.4, len * 0.42, 0, len / 2);
  s.quadraticCurveTo(wd * 0.4, len * 0.42, wd / 2, len * 0.2);
  s.lineTo(wd / 2, -len / 2);
  const put = (g: THREE.BufferGeometry, m: THREE.Material) => b.add(g.rotateY(ry).translate(x, c.sea, z), m);
  put(new THREE.ExtrudeGeometry(s, { depth: 1.3, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, -0.35, 0), H);
  put(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2).rotateY(Math.PI).scale(1.02, 1, 1.01).translate(0, 0.95, 0), kit.M("#d9dcd8"));
  put(new THREE.BoxGeometry(wd * 0.62, 2, len * 0.2).translate(0, 2, len * 0.12), w);
  put(new THREE.BoxGeometry(wd * 0.64, 0.7, len * 0.202).translate(0, 2.4, len * 0.12), gl);
  put(new THREE.CylinderGeometry(0.06, 0.08, 4.4, 6).translate(0, 4.2, len * 0.02), st);
  put(new THREE.BoxGeometry(wd * 0.8, 0.06, 0.06).translate(0, 5.4, len * 0.02), st);
  put(new THREE.BoxGeometry(wd * 0.5, 0.5, len * 0.18).translate(0, 1.3, -len * 0.25), kit.M(i % 2 ? "#e07b2e" : "#4a7f52"));
}

