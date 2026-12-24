/**
 * 17차: 홀로 선 이름난 건물을 관광공사 사진과 대조해 다시 지은 것.
 * 건물은 실물 크기·실제 OSM 윤곽(핀에서 잰 [동, 남] m)으로 한 번만 짓고(`Put`),
 * 지도(디오라마 보기)에는 건물만, '디오라마로 보기' 창에는 실제 지도 조각(dioramaSlice) 위에 얹어 둘레 동네까지 보여 줌.
 */
import * as THREE from "three";
import { Batch, dioCtx, makeKit, rng, strut, type Kit } from "./dioramaKit";
import { patched } from "./dioramaLook";
import type { DioModel } from "./dioramaModels";
import { along, ferry, letters, lit, V } from "./dioramaProps";
import { fisher } from "./dioramaProps2";
import { slice, type SliceCtx, type SliceOpt } from "./dioramaSlice";

export type P2 = [number, number];
type Build = (night: boolean) => DioModel;

export interface Put {
  g: THREE.Group;
  b: Batch;
  kit: Kit;
  night: boolean;
  /** 핀 둘레 땅 높이 (핀 자리 = 0) */
  H: (x: number, z: number) => number;
  tick: ((t: number) => void)[];
  /** 창에서만: 지도 조각 (지도에 놓을 땐 없음) */
  c?: SliceCtx;
}

/** 지도엔 건물만, 창엔 지도 조각 위에 */
export function both(at: P2, make: (p: Put) => void, win: Omit<SliceOpt, "at"> & { at?: P2 }, map: Partial<DioModel>): Build {
  return (night) => {
    if (dioCtx.map) {
      const g = new THREE.Group(), b = new Batch(), tick: Put["tick"] = [];
      const h = dioCtx.H, [ox, oz] = map.off ?? [0, 0]; // 실제 지형 지역: 모형 가운데(핀 + off)를 0으로 본 땅 높이
      make({ g, b, kit: makeKit(night), night, H: h ? (x, z) => h(x + ox, z + oz) : () => 0, tick });
      b.build(g);
      g.traverse((o) => (o.userData.lmPart = true)); // 넓고 납작한 조각(다리 상판 등)을 땅판으로 보고 걷어내지 않게
      return { group: g, path: 0, ...(tick.length ? { update: (t: number) => tick.forEach((f) => f(t)) } : {}), ...map };
    }
    return slice(night, {
      ...win,
      at: win.at ?? at,
      extra: async (c) => {
        const [x, z] = c.at(...at), y = c.H(x, z), g = new THREE.Group(), b = new Batch();
        g.position.set(x, y, z);
        c.g.add(g);
        make({ g, b, kit: c.kit, night, H: (a, e) => c.H(a + x, e + z) - y, tick: c.tick, c });
        b.build(g);
        await win.extra?.(c);
      },
    });
  };
}

// ───────── 윤곽 도구

const pts = (s: string): P2[] => s.split(" ").map((q) => q.split(",").map(Number) as P2);
const areaOf = (p: P2[]) => p.reduce((a, [x, z], i) => a + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * z, 0) / 2;
/** 위에서 볼 때(x 오른쪽, z 아래) 시계 방향으로: 바깥 법선 = (dz, -dx) */
const cw = (p: P2[]) => (areaOf(p) > 0 ? p : [...p].reverse());
const inP2 = (x: number, z: number, p: P2[]) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
};
/** 둥근 윤곽: 꼭짓점 사이를 매끈하게 */
const smooth = (p: P2[], step: number): P2[] => {
  const c = new THREE.CatmullRomCurve3(p.map(([x, z]) => V(x, 0, z)), true, "centripetal");
  return c.getSpacedPoints(Math.round(c.getLength() / step)).slice(0, -1).map((v) => [v.x, v.z]);
};
/** 윤곽을 덮는 네모 띠들 (걸어보기에서 비울 바닥) */
export function feetOf(p: P2[], step = 14): [number, number, number, number][] {
  const z0 = Math.min(...p.map((q) => q[1])), z1 = Math.max(...p.map((q) => q[1])), n = Math.max(1, Math.round((z1 - z0) / step)), out: [number, number, number, number][] = [];
  for (let k = 0; k < n; k++) {
    const a = z0 + ((z1 - z0) * k) / n, e = z0 + ((z1 - z0) * (k + 1)) / n, X: number[] = [];
    p.forEach(([ax, az], i) => {
      const [bx, bz] = p[(i + 1) % p.length];
      for (const z of [a, (a + e) / 2, e]) if (az > z !== bz > z) X.push(ax + ((bx - ax) * (z - az)) / (bz - az));
      if (az >= a && az <= e) X.push(ax);
    });
    if (X.length) out.push([Math.min(...X), a, Math.max(...X), e]);
  }
  return out;
}
/** 윤곽을 바깥(+)·안(-)으로 물림 */
export function off(p: P2[], d: number): P2[] {
  const n = p.length;
  return p.map(([x, z], i) => {
    const a = p[(i + n - 1) % n], c = p[(i + 1) % n], l1 = Math.hypot(x - a[0], z - a[1]) || 1, l2 = Math.hypot(c[0] - x, c[1] - z) || 1;
    const n1 = [(z - a[1]) / l1, -(x - a[0]) / l1], n2 = [(c[1] - z) / l2, -(c[0] - x) / l2], k = Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [x + ((n1[0] + n2[0]) / k) * d, z + ((n1[1] + n2[1]) / k) * d];
  });
}
/** 윤곽을 따라 선 벽 (무늬 좌표 = 미터) */
export function wall(p: P2[], y0: number, y1: number, top: P2[] = p): THREE.BufferGeometry {
  const P: number[] = [], U: number[] = [];
  let s = 0;
  p.forEach(([ax, az], i) => {
    const j = (i + 1) % p.length, [bx, bz] = p[j], [cx, cz] = top[j], [dx, dz] = top[i], L = Math.hypot(bx - ax, bz - az);
    if (L < 0.01) return;
    P.push(bx, y0, bz, ax, y0, az, dx, y1, dz, bx, y0, bz, dx, y1, dz, cx, y1, cz);
    U.push(s + L, y0, s, y0, s, y1, s + L, y0, s, y1, s + L, y1);
    s += L;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U.map((q) => q), 2));
  g.computeVertexNormals();
  return g;
}
export function cap(p: P2[], y: number, down = false): THREE.BufferGeometry {
  const g = new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z))));
  g.rotateX(down ? Math.PI / 2 : -Math.PI / 2);
  if (down) g.scale(1, 1, -1);
  if (down) {
    const ix = g.index!.array as Uint16Array;
    for (let k = 0; k < ix.length; k += 3) [ix[k + 1], ix[k + 2]] = [ix[k + 2], ix[k + 1]];
    g.computeVertexNormals();
  }
  g.translate(0, y, 0);
  return g;
}
/** 막힌 덩어리: 벽 + 윗면(+ 아랫면) */
export function block(b: Batch, p: P2[], y0: number, y1: number, m: THREE.Material, o: { top?: THREE.Material; under?: boolean } = {}) {
  b.add(wall(p, y0, y1), m);
  b.add(cap(p, y1), o.top ?? m);
  if (o.under) b.add(cap(p, y0, true), m);
}
/** 벽을 따라 세로살 */
export function fins(b: Batch, p: P2[], y0: number, y1: number, step: number, w: number, d: number, m: THREE.Material, ok: (x: number, z: number) => boolean = () => true) {
  p.forEach(([ax, az], i) => {
    const [bx, bz] = p[(i + 1) % p.length], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / step)), ry = -Math.atan2(bz - az, bx - ax);
    for (let k = 0; k < n; k++) {
      const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      if (ok(x, z)) b.box(w, y1 - y0, d, m, x, y0, z, ry);
    }
  });
}
export function canvas(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** 둥근 덩어리: f > 0 이 안쪽인 함수의 겉면 (surface nets) */
export function skin(f: (x: number, y: number, z: number) => number, box: [number, number, number, number, number, number], s: number, sy = s) {
  const [x0, y0, z0, x1, y1, z1] = box, nx = Math.ceil((x1 - x0) / s) + 1, ny = Math.ceil((y1 - y0) / sy) + 1, nz = Math.ceil((z1 - z0) / s) + 1;
  const F = new Float32Array(nx * ny * nz), id = (i: number, j: number, k: number) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id(i, j, k)] = f(x0 + i * s, y0 + j * sy, z0 + k * s);
  const vi = new Int32Array(nx * ny * nz).fill(-1), P: number[] = [], I: number[] = [];
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let m = 0;
        const v: number[] = [];
        for (let c = 0; c < 8; c++) {
          const q = F[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
          v.push(q);
          if (q > 0) m |= 1 << c;
        }
        if (m === 0 || m === 255) continue;
        let n = 0, X = 0, Y = 0, Z = 0;
        for (const [a, b] of E) {
          if (v[a] > 0 === v[b] > 0) continue;
          const t = v[a] / (v[a] - v[b]);
          X += (a & 1) + ((b & 1) - (a & 1)) * t;
          Y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
          Z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
          n++;
        }
        vi[id(i, j, k)] = P.length / 3;
        P.push(x0 + (i + X / n) * s, y0 + (j + Y / n) * sy, z0 + (k + Z / n) * s);
      }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) I.push(a, c, b, a, d, c);
    else I.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const q = F[id(i, j, k)] > 0;
        if (q !== F[id(i + 1, j, k)] > 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], !q);
        if (q !== F[id(i, j + 1, k)] > 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], !q);
        if (q !== F[id(i, j, k + 1)] > 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], !q);
      }
  return { P, I };
}

// ───────── DDP

const DDP: P2[] = cw(pts("-50.8,21.5 -50.8,26 -48.8,36 -43.3,44 -32.8,55 -20.3,64.5 -11.8,69.5 -2.8,72.5 1.7,73.5 11.2,74 23.7,72.5 31.2,70.5 45.7,65 114.7,34.5 129.7,25 133.7,20.5 134.2,15.5 132.7,11.5 127.7,4.5 123.2,2.5 17.7,12 15.7,12 14.7,10.5 14.7,9 16.2,7.5 68.2,-20 74.7,-26 80.7,-33.5 85.2,-42 88.2,-51 89.7,-60 90.7,-69.5 90.7,-152 79.7,-190 77.7,-194 74.7,-197.5 70.2,-199.5 65.7,-199.5 61.2,-198 57.2,-195.5 54.2,-191.5 47.7,-181.5 42.2,-170 19.2,-85 19.2,-80.5 20.7,-76.5 23.7,-73 32.7,-65.5 33.7,-64 33.2,-63 32.2,-62 28.7,-61 10.7,-56.5 2.2,-53 -5.3,-48.5 -12.8,-42 -19.8,-35 -35.8,-13 -42.3,-3.5 -49.3,11.5"));

/** 알루미늄 판: 크기가 조금씩 다른 판, 판마다 살짝 다른 빛깔·기울기, 몇 판은 작은 구멍 점 무늬. 16m 한 장 */
function panels(night: boolean) {
  const S = 1024, R = rng(21), rows: { y: number; h: number; c: { x: number; w: number; l: number; dot: number; nx: number; ny: number }[] }[] = [];
  for (let j = 0; j < 12; j++) {
    const c = [];
    for (let x = 0; x < S; ) {
      let w = 62 + R() * 74;
      if (S - x - w < 50) w = S - x;
      c.push({ x, w, l: 0.93 + R() * 0.1, dot: R() < 0.2 + 0.32 * (0.5 + 0.5 * Math.sin(x * 0.0123 * 0.997 + Math.sin(j * 1.05) * 2.2)) ? 0.3 + R() * 0.7 : 0, nx: (R() - 0.5) * 0.05, ny: (R() - 0.5) * 0.05 });
      x += w;
    }
    rows.push({ y: (j * S) / 12, h: S / 12, c });
  }
  const map = canvas(S, S, (x) => {
    x.fillStyle = "#83888e";
    x.fillRect(0, 0, S, S);
    for (const r of rows)
      for (const c of r.c) {
        const l = Math.round(202 * c.l);
        x.fillStyle = `rgb(${l},${l + 3},${l + 8})`;
        x.fillRect(c.x + 1.5, r.y + 1.5, c.w - 3, r.h - 3);
        if (c.dot)
          for (let u = 7; u < c.w - 5; u += 7)
            for (let v = 7; v < r.h - 5; v += 7) {
              const q = c.dot * (0.35 + (0.65 * (u + v)) / (c.w + r.h));
              x.fillStyle = `rgba(52,56,62,${(q * 0.85).toFixed(2)})`;
              x.fillRect(c.x + u, r.y + v, 3, 3);
            }
      }
  });
  const nor = canvas(S / 2, S / 2, (x) => {
    x.scale(0.5, 0.5);
    for (const r of rows)
      for (const c of r.c) {
        x.fillStyle = `rgb(${Math.round(127.5 + c.nx * 127.5)},${Math.round(127.5 + c.ny * 127.5)},254)`;
        x.fillRect(c.x, r.y, c.w, r.h);
      }
  }, false);
  const glow = night
    ? canvas(S / 2, S / 2, (x) => {
        x.scale(0.5, 0.5);
        x.fillStyle = "#000";
        x.fillRect(0, 0, S, S);
        for (const r of rows)
          for (const c of r.c)
            if (c.dot > 0.55)
              for (let u = 7; u < c.w - 5; u += 7)
                for (let v = 7; v < r.h - 5; v += 7) {
                  const q = (c.dot - 0.4) * (0.25 + (0.75 * (u + v)) / (c.w + r.h));
                  x.fillStyle = `rgba(214,226,255,${Math.min(1, q * 1.5).toFixed(2)})`;
                  x.fillRect(c.x + u, r.y + v, 3, 3);
                }
      })
    : null;
  return { map, nor, glow };
}

function ddp(p: Put) {
  const { g, b, kit, night } = p, ring = smooth(DDP, 2), n = ring.length;
  // 윤곽 안쪽 거리 (2m 격자)와 가장 가까운 둘레 자리
  const S = 1.6, X0 = -58, Z0 = -207, NX = 128, NZ = 182, D = new Float32Array(NX * NZ);
  const near = (x: number, z: number) => {
    let m = 1e9, at = 0;
    for (let i = 0; i < n; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % n], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), q = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2;
      if (q < m) {
        m = q;
        at = i + t;
      }
    }
    return [Math.sqrt(m), at * 2];
  };
  for (let k = 0; k < NZ; k++)
    for (let i = 0; i < NX; i++) {
      const x = X0 + i * S, z = Z0 + k * S;
      D[k * NX + i] = near(x, z)[0] * (inP2(x, z, ring) ? 1 : -1);
    }
  const dist = (x: number, z: number) => {
    const u = Math.max(0, Math.min(NX - 1.001, (x - X0) / S)), v = Math.max(0, Math.min(NZ - 1.001, (z - Z0) / S)), i = u | 0, k = v | 0, a = u - i, e = v - k, o = k * NX + i;
    return (D[o] * (1 - a) + D[o + 1] * a) * (1 - e) + (D[o + NX] * (1 - a) + D[o + NX + 1] * a) * e;
  };
  // 자리마다 가장 높은 곳: 남서 큰 덩어리가 가장 높고 남동 꼬리·북쪽 끝으로 낮아짐
  const K: [number, number, number][] = [[-12, 28, 30], [20, 48, 29], [66, 34, 21], [124, 15, 12], [20, -28, 28], [58, -46, 23], [70, -95, 21], [66, -150, 19], [66, -196, 12]];
  const high = (x: number, z: number) => {
    let a = 0, w = 0;
    for (const [kx, kz, h] of K) {
      const q = 1 / (((x - kx) ** 2 + (z - kz) ** 2) / 900 + 0.12) ** 1.5;
      a += h * q;
      w += q;
    }
    return a / w;
  };
  const sm = (a: number, c: number, k: number) => {
    const h = Math.max(k - Math.abs(a - c), 0) / k;
    return Math.min(a, c) - h * h * k * 0.25;
  };
  // 두 덩어리 사이 밑을 지나는 길 (미래로 다리 밑)
  const A: P2 = [36, -66], C: P2 = [14, 12], ax = C[0] - A[0], az = C[1] - A[1], al = Math.hypot(ax, az);
  const pass = (x: number, y: number, z: number) => {
    const u = ((x - A[0]) * ax + (z - A[1]) * az) / al, v = ((x - A[0]) * az - (z - A[1]) * ax) / al;
    const w = 7 + 3 * Math.pow(Math.abs((u / al) * 2 - 1), 2);
    return Math.max(Math.abs(v) - w, y - 7.6 - 1.2 * Math.abs((u / al) * 2 - 1), Math.abs(u - al / 2) - al / 2 - 6) + 0.8;
  };
  const f = (x: number, y: number, z: number) => {
    const d = dist(x, z);
    if (d < -4) return d;
    const h = high(x, z), r = 0.56 * h, e = Math.min(1, Math.max(0, d) / 25), top = h * (0.56 + 0.44 * Math.sqrt(1 - (1 - e) ** 2)) + 0.5 * Math.sin(x / 19 + z / 27);
    const t = Math.max(0, 1 - y / r), inset = (6.4 + 2.2 * Math.sin(x / 26 - z / 33)) * Math.pow(t, 1.5) + 0.4;
    return Math.min(sm(d - inset, (top - y) * 0.85, 5), pass(x, y, z));
  };
  const { P, I } = skin(f, [-56, -1.6, -204, 140, 33, 80], 1.7, 1.5);
  // 삼각형마다 벽(둘레 자리 × 높이)·지붕(위에서 본 자리) 무늬 좌표
  const N = P.length / 3, nv = new Float32Array(P.length), arc = new Float32Array(N), e = 0.6;
  for (let i = 0; i < N; i++) {
    const [x, y, z] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], q = V(f(x - e, y, z) - f(x + e, y, z), f(x, y - e, z) - f(x, y + e, z), f(x, y, z - e) - f(x, y, z + e)).normalize();
    nv.set([q.x, q.y, q.z], i * 3);
    arc[i] = near(x, z)[1];
  }
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], gr: number[] = [], per = n * 2;
  // 지붕 위 잔디밭 (북쪽 긴 등·남동 꼬리 위): 길쭉한 잎 모양
  const leaves: [number, number, number, number, number][] = [[74, -122, 52, 5.2, 1.52], [58, -140, 34, 3.6, 1.36], [70, -52, 30, 5.6, 1.2], [84, 29, 38, 4.2, -0.4], [34, 50, 26, 5, -0.36], [-2, -14, 30, 5.4, -0.98], [-26, 22, 22, 4.4, 1.3]];
  const lawn = (x: number, z: number) => {
    let m = 9;
    for (const [cx, cz, L, W, r] of leaves) {
      const u = (x - cx) * Math.cos(r) + (z - cz) * Math.sin(r), v = -(x - cx) * Math.sin(r) + (z - cz) * Math.cos(r), k = u / L;
      m = Math.min(m, Math.abs(k) >= 1 ? 4 + Math.abs(v) * 0.1 : Math.abs(v) - W * (1 - k * k) + 0.6 * Math.sin(u * 0.3));
    }
    return m;
  };
  for (let t = 0; t < I.length; t += 3) {
    const T = [I[t], I[t + 1], I[t + 2]], y = T.reduce((a, i) => a + nv[i * 3 + 1], 0) / 3, a0 = arc[T[0]];
    for (const i of T) {
      const x = P[i * 3], h = P[i * 3 + 1], z = P[i * 3 + 2];
      pos.push(x, h, z);
      nor.push(nv[i * 3], nv[i * 3 + 1], nv[i * 3 + 2]);
      if (y > 0.8) {
        uv.push((x * 0.86 + z * 0.5) / 16, (z * 0.86 - x * 0.5) / 16);
        gr.push(lawn(x, z));
      } else {
        let s = arc[i];
        if (s - a0 > per / 2) s -= per;
        if (a0 - s > per / 2) s += per;
        if (Math.abs(s - a0) > 9) s = a0;
        uv.push((s + h * 0.22) / 16, (h * 1.25) / 16);
        gr.push(9);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("aLawn", new THREE.Float32BufferAttribute(gr, 1));
  const T = panels(night);
  const alu = new THREE.MeshStandardMaterial({ map: T.map, normalMap: T.nor, color: "#dfe3e8", roughness: 0.3, metalness: 0.7, ...(T.glow ? { emissive: new THREE.Color("#ffffff"), emissiveMap: T.glow, emissiveIntensity: 0.55 } : {}) });
  patched(alu, "ddp-skin" + (night ? "n" : ""), (s) => {
    s.vertexShader = "attribute float aLawn; varying float vLawn; varying vec2 vLp;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vLawn = aLawn; vLp = position.xz;");
    s.fragmentShader =
      "varying float vLawn; varying vec2 vLp;\nfloat lh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\nfloat ln(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(lh(i), lh(i + vec2(1, 0)), f.x), mix(lh(i + vec2(0, 1)), lh(i + vec2(1, 1)), f.x), f.y); }\n" +
      s.fragmentShader
        .replace("#include <color_fragment>", `#include <color_fragment>
  float lw = 1.0 - smoothstep(-0.25, 0.25, vLawn), kerb = (1.0 - smoothstep(0.5, 0.75, vLawn)) * (1.0 - lw);
  float gn = ln(vLp * 0.35) * 0.55 + ln(vLp * 2.3) * 0.45;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.6, 0.55), kerb);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.10, 0.17, 0.05), vec3(0.24, 0.30, 0.10), gn), lw);`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.96, max(lw, kerb));")
        .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n  metalnessFactor *= 1.0 - max(lw, kerb);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  totalEmissiveRadiance *= 1.0 - max(lw, kerb);");
  });
  const me = new THREE.Mesh(geo, alu);
  me.castShadow = me.receiveShadow = true;
  me.userData.lmPart = true; // 지도에서 '넓은 땅판'으로 걷어내지 않게
  g.add(me);
  // 밑동: 안으로 물린 노출 콘크리트 벽과 짙은 유리 문 칸
  const conc = kit.M("#a9a7a1", undefined, { roughness: 0.92 }), glass = kit.M(night ? "#ffdfae" : "#26323a", undefined, night ? { emissive: new THREE.Color("#ffd296"), emissiveIntensity: 0.7 } : { roughness: 0.12, metalness: 0.5 }), foot = off(ring, -7.6).filter((_, i) => i % 2 === 0);
  const run = foot.length;
  for (let i = 0; i < run; i++) {
    const [ax1, az1] = foot[i], [bx, bz] = foot[(i + 1) % run], L = Math.hypot(bx - ax1, bz - az1);
    if (L < 0.5 || L > 9 || pass(ax1, 2, az1) < 1 || pass(bx, 2, bz) < 1 || dist(ax1, az1) < 5 || dist(bx, bz) < 5) continue;
    const door = i % 13 < 5;
    b.box(L + 0.3, door ? 4.6 : 3.4, 0.5, door ? glass : conc, (ax1 + bx) / 2, 0, (az1 + bz) / 2, -Math.atan2(bz - az1, bx - ax1));
    if (door) b.box(0.14, 4.6, 0.62, kit.M("#d5d8da", undefined, { roughness: 0.3, metalness: 0.5 }), ax1, 0, az1, -Math.atan2(bz - az1, bx - ax1));
  }
  if (!p.c) return;
  // ── 창에서만: 네거리 광장의 금빛 사람 조각, 둘레 난간벽, 옛 동대문운동장 조명탑 둘
  const gold = kit.M("#b98f3c", undefined, { roughness: 0.35, metalness: 0.75 }), st = kit.M("#8d9498", undefined, { roughness: 0.5, metalness: 0.4 });
  const [sx, sz] = [-62, 52];
  b.box(3.4, 0.5, 3.4, conc, sx, 0, sz);
  b.add(new THREE.LatheGeometry([[0, 0.4], [0.7, 0.5], [0.55, 2], [0.4, 3.4], [0.72, 4.8], [0.8, 5.8], [0.6, 6.6], [0.25, 7], [0.24, 7.3], [0.5, 7.8], [0.48, 8.5], [0, 8.9]].map(([r, y]) => new THREE.Vector2(r, y)), 14).scale(1, 1, 0.62).translate(sx, 0, sz), gold);
  for (const [x, z, r] of [[118, -52, 0.5], [128, -128, -0.4]] as const) {
    const y = p.H(x, z), H = 27, u = [Math.cos(r), -Math.sin(r)];
    for (const [a, e2] of [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]]) strut(b, st, x + a, y, z + e2, x + a * 0.35, y + H, z + e2 * 0.35, 0.28);
    for (let h = 2; h < H; h += 2.6) for (const q of [0, 1]) strut(b, st, x - 1.5 * (1 - h / H * 0.65), y + h, z + (q ? 1.4 : -1.4) * (1 - h / H * 0.65), x + 1.5 * (1 - h / H * 0.65), y + h + 1.6, z + (q ? 1.4 : -1.4) * (1 - h / H * 0.65), 0.12);
    for (let j = 0; j < 4; j++)
      for (let i = -4; i <= 4; i++) b.box(1, 0.9, 0.4, lit(kit, night, "#eef2f4", 1.4), x + u[0] * i * 1.25, y + H + j * 1.2, z + u[1] * i * 1.25, r);
    b.box(12, 0.2, 1.4, st, x, y + H - 0.4, z, r);
  }
  letters(p, "DDP", 7, -44.5, 5, 45.5, -0.95, { color: "#e9edf0", glow: "#ffffff" });
}

const ddpBuild = both([37.5665, 127.0092], ddp, {
  area: "dongdaemun", at: [37.56706, 127.00963], r: 150, top: 70, bare: "#b9b6ae", people: 1.3, cars: 1.2,
  clear: [[37.56685, 127.00962, 20]],
  cam: { yaw: -0.62, lift: 0.3, dist: 0.6, at: [-20, 60] },
}, { keep: [135, 200], feet: feetOf(DDP), clears: DDP.filter((_, i) => i % 2 === 0).map(([x, z]) => [x * 0.96 + 1, z * 0.96, 9] as [number, number, number]).concat([[-10, 25, 40], [30, 40, 34], [80, 28, 26], [25, -25, 34], [60, -50, 28], [65, -95, 26], [66, -140, 26], [66, -175, 18]]) });

// ───────── 유리 벽 무늬

/** 커튼월 한 장 (가로 cols칸 × 세로 floors층): 유리 빛깔이 칸마다 조금씩 다르고 층마다 띠 */
function curtain(o: { cols: number; floors: number; glass: string[]; mull: string; band?: string; bandH?: number; night: boolean; lit?: string[]; on?: number; seed?: number; sub?: number }) {
  const W = 64, Hh = 96, R = rng(o.seed ?? 5), G = Array.from({ length: o.cols * o.floors }, () => [R(), R()]), sub = o.sub ?? 1;
  const cell = (x: CanvasRenderingContext2D, fill: (i: number, j: number, q: number[]) => string | null, line: string | null, band: string | null) => {
    for (let j = 0; j < o.floors; j++)
      for (let i = 0; i < o.cols; i++) {
        const c = fill(i, j, G[j * o.cols + i]);
        if (c) {
          x.fillStyle = c;
          x.fillRect(i * W, j * Hh, W, Hh);
        }
      }
    if (line) {
      x.fillStyle = line;
      for (let i = 0; i < o.cols; i++) x.fillRect(i * W, 0, 4, o.floors * Hh);
      for (let j = 0; j < o.floors; j++) for (let k = 0; k <= sub; k++) x.fillRect(0, j * Hh + (k * Hh) / (sub + 1), o.cols * W, k ? 2.5 : 5);
    }
    if (band) {
      x.fillStyle = band;
      for (let j = 0; j < o.floors; j++) x.fillRect(0, (j + 1) * Hh - (o.bandH ?? 0.2) * Hh, o.cols * W, (o.bandH ?? 0.2) * Hh);
    }
  };
  const map = canvas(o.cols * W, o.floors * Hh, (x) => cell(x, (_i, _j, q) => o.glass[Math.floor(q[0] * o.glass.length)], o.mull, o.band ?? null));
  const em = o.night ? canvas(o.cols * W, o.floors * Hh, (x) => {
    x.fillStyle = "#000";
    x.fillRect(0, 0, o.cols * W, o.floors * Hh);
    cell(x, (_i, _j, q) => (q[1] < (o.on ?? 0.5) ? (o.lit ?? ["#ffdf9f"])[Math.floor(q[0] * (o.lit ?? [""]).length)] : null), "#000", o.band ? "#000" : null);
  }) : null;
  return { map, em };
}
const curtainMat = (t: ReturnType<typeof curtain>, unit: [number, number], o: THREE.MeshStandardMaterialParameters & { glow?: number } = {}) => {
  const { glow, ...q } = o;
  for (const x of [t.map, t.em]) x?.repeat.set(1 / unit[0], 1 / unit[1]);
  return new THREE.MeshStandardMaterial({ map: t.map, roughness: 0.16, metalness: 0.45, ...(t.em ? { emissive: new THREE.Color("#ffffff"), emissiveMap: t.em, emissiveIntensity: glow ?? 0.7 } : {}), ...q });
};

// ───────── 자갈치시장: 바다 쪽 청록 유리 층층 테라스, 길 쪽 줄무늬 회색 석재, 갈매기 날개 지붕 셋

const JG: P2[] = cw(pts("22,1 74,-2 73,-18 78,-19 78,-25 19,-23 -67,2 -66,6 -73,8 -69,23 -62,21 -61,23 -54,21 -53,23"));

/** 갈매기 날개: 가운데가 낮고 두 날개가 솟았다 끝에서 살짝 내려오는 흰 지붕. s = 날개 편 길이 절반, d = 가운데 깊이 */
function gull(b: Batch, m: THREE.Material, rib: THREE.Material, at: [number, number, number], ry: number, s: number, d: number, rise: number) {
  const N = 40, M = 6, pos: number[] = [], uv: number[] = [], idx: number[] = [], M4 = new THREE.Matrix4().makeRotationY(ry).setPosition(...at);
  const Y = (a: number) => rise * (1.32 * Math.sin(Math.min(1, a * 1.28) * Math.PI * 0.5) - 0.62 * Math.max(0, a - 0.55) ** 1.35 * 2);
  const chord = (a: number) => d * (1 - 0.55 * a ** 1.6), shift = (a: number) => a * a * d * 0.16, thick = (a: number) => 1.15 * (1 - 0.7 * a);
  for (const side of [1, -1])
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= M; j++) {
        const u = (i / N) * 2 - 1, a = Math.abs(u), v = (j / M) * 2 - 1, bow = (1 - v * v) * 1.5;
        pos.push(u * s, Y(a) + bow + (side > 0 ? thick(a) * 0.5 : -thick(a) * 0.5 * (1 - v * v * 0.6)), v * chord(a) * 0.5 + shift(a));
        uv.push((u * s) / 6, (v * chord(a)) / 12);
      }
  const o = (N + 1) * (M + 1), at2 = (i: number, j: number) => i * (M + 1) + j;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const [p, q, r, t] = [at2(i, j), at2(i + 1, j), at2(i + 1, j + 1), at2(i, j + 1)];
      idx.push(p, r, q, p, t, r, o + p, o + q, o + r, o + p, o + r, o + t);
    }
  for (let i = 0; i < N; i++) for (const j of [0, M]) {
    const [p, q] = [at2(i, j), at2(i + 1, j)];
    if (j) idx.push(p, o + p, q, q, o + p, o + q);
    else idx.push(p, q, o + p, q, o + q, o + p);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.applyMatrix4(M4);
  b.add(g, m);
  // 날개를 받치는 기둥과 살
  const w = (x: number, y: number, z: number) => V(x, y, z).applyMatrix4(M4);
  for (let i = -3; i <= 3; i++) {
    const u = i / 3.6, a = Math.abs(u);
    for (const v of [-0.62, 0.62]) {
      const t = w(u * s, Y(a) - 0.2, v * chord(a) * 0.5 + shift(a)), f = w(u * s * 0.86, -3.5, v * d * 0.34);
      strut(b, rib, f.x, f.y, f.z, t.x, t.y, t.z, 0.42);
    }
  }
}

function jagalchi(p: Put) {
  const { b, kit, night, g } = p, H = p.H;
  const teal = curtainMat(curtain({ cols: 12, floors: 4, glass: ["#5f9fa3", "#4d8c94", "#6fb0b0", "#3f7d88", "#58979c"], mull: "#dfe6e6", band: "#e4e7e5", bandH: 0.16, night, lit: ["#ffe2a8", "#ffd27a", "#cfe9ff"], on: 0.42, seed: 9 }), [24, 18], { metalness: 0.35 });
  const blue = curtainMat(curtain({ cols: 8, floors: 4, glass: ["#7fc0c4", "#93cfcf", "#69aeb6"], mull: "#eef2f2", band: "#23499a", bandH: 0.3, night, lit: ["#dff3ff"], on: 0.5, seed: 4 }), [12, 18], { metalness: 0.3 });
  const stripe = canvas(256, 256, (x) => {
    for (let j = 0; j < 8; j++) {
      x.fillStyle = j % 2 ? "#a9a49a" : "#d8d4ca";
      x.fillRect(0, j * 32, 256, 32);
      x.fillStyle = "rgba(90,86,78,.35)";
      x.fillRect(0, j * 32, 256, 1.5);
      for (let i = 0; i < 4; i++) x.fillRect(i * 64 + (j % 2) * 32, j * 32, 1.5, 32);
    }
  });
  stripe.repeat.set(1 / 9, 1 / 7.2);
  const stone = kit.M("#ffffff", stripe, { roughness: 0.85 }), slabM = kit.M("#d9dad6", undefined, { roughness: 0.85 }), dark = kit.M("#23292d", undefined, { roughness: 0.4 }), rail = kit.M("#e9eceb", undefined, { roughness: 0.4, metalness: 0.3 });
  const y0 = H(0, 0), F = 4.5, n = JG.length;
  // 바다 쪽(남)은 층마다 조금씩 물러나는 테라스, 길 쪽(북)은 곧은 벽
  const step = (k: number): P2[] => off(JG, 0).map(([x, z], i) => {
    const south = z > -0.29 * Math.max(-70, Math.min(x, 20)) - 8 + (x > 20 ? 0 : 0);
    void i;
    return [x, south ? z - k : z] as P2;
  });
  // 1층: 트인 활어장 — 짙은 안쪽 + 기둥 + 넓은 차양
  block(b, off(JG, -1.6), y0, y0 + 5, dark);
  fins(b, off(JG, -0.4), y0, y0 + 5, 7.5, 0.9, 0.9, slabM);
  for (let k = 0; k < 6; k++) {
    const P = step(k * 1.05), a = y0 + 5 + k * F;
    b.add(cap(off(P, 0.9), a - 0.05, true), slabM);
    block(b, off(P, 0.9), a - 0.05, a + 0.55, slabM);
    // 벽: 남·동·서는 청록 유리, 북쪽은 줄무늬 돌 (어귀 칸만 유리)
    P.forEach(([ax, az], i) => {
      const [bx, bz] = P[(i + 1) % n], L = Math.hypot(bx - ax, bz - az), nz = -(bx - ax) / (L || 1);
      if (L < 0.3) return;
      const seg = (u: number, v: number, m: THREE.Material) => {
        const q = wall([[ax + (bx - ax) * u, az + (bz - az) * u], [ax + (bx - ax) * v, az + (bz - az) * v]], a + 0.5, a + F), c = q.toNonIndexed(), pick = new THREE.BufferGeometry();
        // wall()은 닫힌 고리라 되돌아오는 면은 뺌
        for (const [K, A] of Object.entries(c.attributes)) pick.setAttribute(K, new THREE.BufferAttribute((A.array as Float32Array).slice(0, A.itemSize * 6), A.itemSize));
        b.add(pick, m);
      };
      if (nz < -0.5 && L > 30) {
        for (const [u, v, m] of [[0, 0.16, stone], [0.16, 0.27, blue], [0.27, 0.62, stone], [0.62, 0.76, blue], [0.76, 1, stone]] as const) seg(u, v, m);
      } else seg(0, 1, L < 9 ? stone : teal);
    });
    // 테라스 난간
    if (k) {
      const R = off(step((k - 1) * 1.05), 0.6);
      R.forEach(([ax, az], i) => {
        const [bx, bz] = R[(i + 1) % n];
        if (Math.hypot(bx - ax, bz - az) > 30 && bx < ax) for (const h of [0.6, 1.1]) strut(b, rail, ax, a + h, az, bx, a + h, bz, 0.07);
      });
    }
  }
  const top = y0 + 5 + 6 * F, TP = step(6.3);
  block(b, off(TP, 0.5), top, top + 1.2, slabM, { top: kit.M("#8f948f", undefined, { roughness: 0.95 }) });
  // 옥상 격자 난간 틀 (길 쪽 모서리)
  fins(b, off(TP, 0.1), top + 1.2, top + 3.4, 3.2, 0.18, 0.18, rail, (x, z) => z < -0.29 * Math.min(x, 20) - 8);
  // 갈매기 날개 지붕 셋: 서쪽일수록 높음
  const mem = canvas(256, 256, (x) => {
    x.fillStyle = "#f4f6f5";
    x.fillRect(0, 0, 256, 256);
    x.strokeStyle = "rgba(150,160,164,.75)";
    x.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      x.beginPath();
      x.moveTo(i * 64, 0);
      x.lineTo(i * 64, 256);
      x.moveTo(0, i * 64);
      x.lineTo(256, i * 64);
      x.stroke();
    }
    x.lineWidth = 1.5;
    x.beginPath();
    for (let i = -4; i <= 4; i++) {
      x.moveTo(i * 64, 0);
      x.lineTo(i * 64 + 256, 256);
    }
    x.stroke();
  });
  const wing = kit.M("#ffffff", mem, { roughness: 0.42, side: THREE.DoubleSide, ...(night ? { emissive: new THREE.Color("#3b7dff"), emissiveIntensity: 0.55 } : {}) });
  const ax = -Math.atan2(-25, 86); // 서쪽 토막 방향
  gull(b, wing, rail, [-47, top + 5.6, 3], -ax * 0 + 0.283, 25, 30, 7.4);
  gull(b, wing, rail, [-3, top + 4.2, -9.6], 0.283, 23, 27, 6.6);
  gull(b, wing, rail, [42, top + 3, -14], 0.04, 24, 26, 5.8);
  // 글자·큰 화면 (길 쪽)
  const nv: P2 = [-0.279, -0.96], at = (t: number, o: number): P2 => [-67 + 86 * t + nv[0] * o, 2 - 25 * t + nv[1] * o], ryN = Math.atan2(nv[0], nv[1]);
  const [lx, lz] = at(0.42, 1.2);
  letters(p, "자갈치시장", 15, lx, top - 3.2, lz, ryN, { color: "#1d4fa8", glow: "#bfe0ff" });
  const [qx, qz] = at(0.5, 1.4);
  b.box(13, 9, 0.5, dark, qx, y0 + 13, qz, ryN);
  b.box(12.2, 8.2, 0.2, lit(kit, night, night ? "#7fb6ff" : "#aeb9d8", 1), qx + nv[0] * 0.35, y0 + 13.4, qz + nv[1] * 0.35, ryN);
  letters(p, "JAGALCHI", 14, -36.3, y0 + 2.2, 24.2, 0.283, { color: "#ffffff", glow: "#ffffff" });
  void g;
}

const parasol = (b: Batch, kit: Kit, x: number, y: number, z: number, r: number, h: number, c1: string, c2: string) => {
  for (let i = 0; i < 8; i++) {
    const q = new THREE.ConeGeometry(r, r * 0.36, 1, 1, true, (i * Math.PI) / 4, Math.PI / 4);
    b.add(q.translate(x, y + h, z), kit.M(i % 2 ? c1 : c2, undefined, { roughness: 0.8, side: THREE.DoubleSide }));
  }
  b.add(new THREE.CylinderGeometry(0.04, 0.04, h, 5).translate(x, y + h / 2, z), kit.M("#cfd3d4"));
};

const jagalchiBuild = both([35.096611, 129.030576], jagalchi, {
  area: "nampo", at: [35.09642, 129.03045], r: 118, port: 1.6, top: 60, bare: "#a9a69d", people: 1.6, cars: 0.9, clear: [[35.09665, 129.0304, 30]],
  cam: { yaw: -0.42, lift: 0.42, dist: 0.62, at: [0, 6] }, water: { deep: "#14434d", shallow: "#2f7573", wave: 0.5 },
  extra: (c) => {
    const { b, kit } = c, R = c.rnd, cols = [["#d8372e", "#f3f1ea"], ["#2f74b8", "#f3f1ea"], ["#e0a92c", "#f3f1ea"], ["#2f8a5b", "#f3f1ea"]];
    // 물가 친수공간: 파라솔 노점과 활어 대야, I ♥ JAGALCHI 글자, 묶인 고깃배
    let k = 0;
    for (let x = -110; x < 110; x += 5.2)
      for (let z = 0; z < 80; z += 1) {
        if (c.d(x, z) > 7.5 || c.d(x, z) < 6.4) continue;
        const y = c.H(x, z), [a, e] = cols[k++ % 4];
        if (Math.abs(x + 20) > 14) {
          parasol(b, kit, x, y, z, 1.7, 2.4, a, e);
          for (let i = 0; i < 4; i++) {
            const u = x - 1.2 + (i % 2) * 1.3, v = z + 0.9 - Math.floor(i / 2) * 1.2;
            b.add(new THREE.CylinderGeometry(0.5, 0.38, 0.34, 12, 1).translate(u, y + 0.2, v), kit.M(["#c8372d", "#2566b0", "#d9d6cf", "#2566b0"][i], undefined, { roughness: 0.5 }));
            b.add(new THREE.CylinderGeometry(0.44, 0.44, 0.02, 12).translate(u, y + 0.35, v), kit.M(i % 2 ? "#7b8b92" : "#a9795e", undefined, { roughness: 0.3 }));
          }
          if (R() < 0.8) b.folk(x + 0.3, y, z - 1.6, Math.PI);
        }
        break;
      }
    let f = 0;
    for (let x = -108; x < 110; x += 13)
      for (let z = 0; z < 100; z += 1) {
        if (c.d(x, z) > -3.6) continue;
        const q = (c.d(x + 2, z) - c.d(x - 2, z)) / 4, w = (c.d(x, z + 2) - c.d(x, z - 2)) / 4;
        if (f % 6 !== 4) fisher(c, x, z, 12 + R() * 6, Math.atan2(-w, q) + Math.PI / 2 + (R() < 0.5 ? 0 : Math.PI), f);
        f++;
        break;
      }
    ferry(c, 66, c.sea, 74, 30, 0.12, { decks: 2, band: "#1d4fa8" });
  },
}, { keep: [80, 40], feet: feetOf(JG), clears: [[-55, 14, 20], [-30, 4, 18], [0, -9, 18], [28, -13, 16], [58, -13, 18]] });

// ───────── 세빛섬: 기운 청록 유리 조각을 맞댄 떠 있는 섬 셋 + 다리

const SB = {
  gavit: cw(pts("18,-14 17,-3 19,1 25,5 30,6 41,1 50,-10 60,-17 68,-22 74,-27 78,-39 80,-56 79,-63 75,-66 66,-69 60,-70 45,-65 34,-54 30,-46 25,-36")),
  chavit: cw(pts("126,-97 120,-100 116,-109 118,-118 121,-125 127,-132 134,-136 142,-137 151,-136 159,-131 162,-125 162,-118 158,-110 154,-104 144,-97 133,-95")),
  solvit: cw(pts("29,-115 24,-118 23,-128 26,-133 33,-136 40,-137 47,-136 52,-134 55,-131 56,-126 54,-122 47,-116 41,-114 36,-113")),
};

function floating(p: Put, ring: P2[], o: { h: number; floors: number; lean: number; dome: [number, number, number, number]; seed: number; facets: number }) {
  const { b, kit, night } = p, R = rng(o.seed), y0 = 0.6;
  // 윤곽을 몇 개의 큰 유리 조각으로 (조각마다 기울기·꼭대기 높이가 다름)
  const c = new THREE.CatmullRomCurve3(ring.map(([x, z]) => V(x, 0, z)), true, "centripetal"), F: P2[] = c.getSpacedPoints(o.facets).slice(0, -1).map((v) => [v.x, v.z]);
  const deck = off(smooth(ring, 4), 5.5), wood = kit.M("#8b7a66", undefined, { roughness: 0.9 }), steel = kit.M("#dfe5e6", undefined, { roughness: 0.35, metalness: 0.45 }), hull = kit.M("#6d7478", undefined, { roughness: 0.7 });
  block(b, deck, -1.2, y0, hull, { top: wood });
  for (const h of [0.55, 1.1]) deck.forEach(([ax, az], i) => {
    const [bx, bz] = deck[(i + 1) % deck.length];
    strut(b, steel, ax, y0 + h, az, bx, y0 + h, bz, 0.06);
  });
  fins(b, deck, y0, y0 + 1.1, 2, 0.06, 0.06, steel);
  const glass = curtainMat(curtain({ cols: 10, floors: 4, glass: ["#5f8f90", "#6fa19f", "#4e7d82", "#7fb0ab", "#587f86"], mull: "#cfdad9", night, sub: 1, lit: ["#1fd6b8", "#17bfa8", "#38e6c6", "#12a894"], on: 0.93, seed: o.seed }), [15, 16.8], { roughness: 0.1, metalness: 0.55, side: THREE.DoubleSide, glow: 0.85 });
  const foot = off(F, -3.2), lean = F.map(() => o.lean * (0.55 + R() * 0.9)), top = F.map(([x, z], i) => {
    const n = F.length, a = F[(i + n - 1) % n], q = F[(i + 1) % n], l = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1;
    return [x + ((q[1] - a[1]) / l) * lean[i], z - ((q[0] - a[0]) / l) * lean[i]] as P2;
  }), hi = F.map((_, i) => o.h * (0.74 + 0.26 * Math.sin(i * 2.4 + o.seed) ** 2));
  let s = 0;
  F.forEach((_, i) => {
    const j = (i + 1) % F.length, A = foot[i], B = foot[j], C = top[j], D = top[i], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    // 이웃 조각과 어긋나게: 조각마다 앞뒤로 조금 밀고 꼭대기 높이가 다름
    const ha = Math.max(hi[i], hi[j]), g = new THREE.BufferGeometry(), y1 = y0 + ha;
    const n = [(B[1] - A[1]) / L, -(B[0] - A[0]) / L], pu = (i % 2) * 0.9, q = ([x, z]: P2): P2 => [x + n[0] * pu, z + n[1] * pu], [a, e, f, d] = [A, B, C, D].map(q);
    g.setAttribute("position", new THREE.Float32BufferAttribute([e[0], y0, e[1], a[0], y0, a[1], d[0], y1, d[1], e[0], y0, e[1], d[0], y1, d[1], f[0], y1, f[1]], 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([s + L, 0, s, 0, s, ha, s + L, 0, s, ha, s + L, ha], 2));
    g.computeVertexNormals();
    b.add(g, glass);
    for (const [P, Q, u, v] of [[a, d, y0, y1], [e, f, y0, y1], [d, f, y1, y1], [a, e, y0 + 0.1, y0 + 0.1]] as const) strut(b, steel, P[0], u, P[1], Q[0], v, Q[1], 0.34);
    s += L;
  });
  // 층 바닥과 옥상 정원
  const low = Math.min(...hi);
  for (let k = 1; k < o.floors; k++) {
    const t = (k * o.h) / o.floors / o.h;
    if (t * o.h > low + 1) break;
    b.add(cap(foot.map(([x, z], i) => [x + (top[i][0] - x) * t * 0.96, z + (top[i][1] - z) * t * 0.96] as P2), y0 + t * o.h), kit.M("#9aa3a3"));
  }
  const roofR = foot.map(([x, z], i) => [x + (top[i][0] - x) * (low / o.h) * 0.95, z + (top[i][1] - z) * (low / o.h) * 0.95] as P2), ry = y0 + low - 0.6;
  b.add(cap(roofR, ry), kit.M("#77905a", undefined, { roughness: 1 }));
  roofR.forEach(([x, z], i) => {
    if (i % 2 === 0) b.tree(x + (o.dome[0] - x) * 0.16, ry, z + (o.dome[1] - z) * 0.16, 3.4 + R() * 1.6, "bush");
  });
  // 유리 원통 속층 + 흰 강철 그물 돔
  const [dx, dz, rx, rz] = o.dome, inner = curtainMat(curtain({ cols: 10, floors: 2, glass: ["#7ea6a6", "#8fb7b4", "#6b9296"], mull: "#e6eceb", night, lit: ["#d8fff4", "#8ff0dc"], on: 0.8, seed: 3 }), [15, 8], { roughness: 0.12, side: THREE.DoubleSide });
  const cyl = new THREE.CylinderGeometry(1, 1, 5.4, 40, 1, true);
  scaleTo(cyl, 2 * Math.PI * ((rx + rz) / 2), 5.4);
  b.add(cyl.scale(rx * 0.92, 1, rz * 0.92).translate(dx, ry + 2.7, dz), inner);
  b.add(new THREE.SphereGeometry(1, 40, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(rx * 0.9, 3, rz * 0.9).translate(dx, ry + 5.3, dz), kit.M("#8fb0b0", undefined, { roughness: 0.15, metalness: 0.4, transparent: true, opacity: 0.75 }));
  const nS = 26, nR = 6, D = (i: number, k: number) => {
    const a = (i / nS) * Math.PI * 2, e = (k / nR) * Math.PI * 0.5;
    return V(dx + Math.cos(a) * Math.cos(e) * rx * 1.04, ry + 1 + Math.sin(e) * 10.4 * 0.86, dz + Math.sin(a) * Math.cos(e) * rz * 1.04);
  };
  for (let k = 0; k < nR; k++)
    for (let i = 0; i < nS; i++) {
      const a = D(i, k), q = D(i + 0.5, k + 0.5), e = D(i + 1, k), f = D(i, k + 1);
      if (k < nR - 1) for (const [u, v] of [[a, e], [a, q], [e, q], [q, f], [a, f]]) strut(b, steel, u.x, u.y, u.z, v.x, v.y, v.z, 0.13);
    }
}
const scaleTo = (g: THREE.BufferGeometry, w: number, h: number) => {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
};

function sebit(p: Put) {
  const { b, kit, night } = p;
  floating(p, SB.gavit, { h: 21, floors: 5, lean: 4.6, dome: [52, -36, 17, 17], seed: 3, facets: 15 });
  floating(p, SB.chavit, { h: 14.5, floors: 3, lean: 3.6, dome: [139, -116, 13, 11.5], seed: 8, facets: 12 });
  floating(p, SB.solvit, { h: 9.5, floors: 2, lean: 2.6, dome: [40, -125, 10, 7.6], seed: 12, facets: 10 });
  // 섬과 둔치·섬끼리 잇는 다리 (OSM 보행로 자리)
  const steel = kit.M("#c9b27a", undefined, { roughness: 0.45, metalness: 0.4 }), floor = kit.M("#8f867a", undefined, { roughness: 0.9 }), white = kit.M("#f1f4f4", undefined, { roughness: 0.4 });
  const span = (l: P2[], w: number, y: (t: number) => number) => {
    const L = along(l, 3), n = L.length - 1;
    for (let i = 0; i < n; i++) {
      const [ax, az] = L[i], [bx, bz] = L[i + 1], ya = y(i / n), yb = y((i + 1) / n), ry = -Math.atan2(bz - az, bx - ax), sx = Math.sin(ry), cz = Math.cos(ry);
      strut(b, floor, ax, ya, az, bx, yb, bz, w, 0.45);
      for (const s of [-1, 1]) {
        const o = (s * w) / 2;
        for (const h of [0.7, 1.25]) strut(b, h > 1 ? steel : white, ax + sx * o, ya + h, az + cz * o, bx + sx * o, yb + h, bz + cz * o, 0.08);
        b.box(0.09, 1.3, 0.09, white, ax + sx * o, ya, az + cz * o, ry);
        if (night && i % 2 === 0) b.box(0.3, 0.2, 0.12, lit(kit, night, "#ffb648", 2.2), ax + sx * o, ya + 0.35, az + cz * o, ry);
      }
      if (i % 4 === 1) b.folk(ax, ya + 0.24, az, ry + (i % 8 === 1 ? 1.57 : -1.57));
    }
  };
  span([[77, -21], [88, 5], [102, 34], [108, 48]], 7, (t) => 1 + Math.sin(t * Math.PI) * 1.4 + t * 1.2);
  span([[84, -60], [98, -73], [112, -86]], 3.4, () => 1.1);
  span([[49, -76], [44, -93], [40, -107]], 3.2, () => 1);
  span([[61, -130], [84, -127], [110, -124]], 3.2, () => 1);
  span([[166, -106], [192, -97], [224, -90]], 4, (t) => 1 + t * 1.6);
  // 다리 어귀의 휜 흰 기둥 한 쌍
  for (const [x, z] of [[73, -16], [82, -19.5]]) {
    let q = V(x, 1, z);
    for (let i = 1; i <= 6; i++) {
      const e = V(x + Math.sin(i / 6) * 2.4, 1 + i * 1.6, z + i * 0.18);
      strut(b, lit(kit, night, "#f4f7f7", 0.7), q.x, q.y, q.z, e.x, e.y, e.z, 1.5 - i * 0.16, 0.7);
      q = e;
    }
  }
}

const sebitBuild = both([37.5114, 126.9944], sebit, {
  area: "banpo", at: [37.51165, 126.99525], r: 165, top: 60, people: 0.9, cars: 0.6, clear: [[37.51168, 126.9949, 40], [37.51243, 126.99598, 25], [37.51252, 126.99485, 25]],
  cam: { yaw: 0.35, lift: 0.4, dist: 0.6, at: [-6, -18] }, water: { deep: "#23464c", shallow: "#4a7573", wave: 0.35 },
  extra: (c) => {
    // 튜브스터: 흰 둥근 배에 주황·자주 파라솔
    const { b, kit } = c, R = rng(31), w = kit.M("#f2f3f1", undefined, { roughness: 0.4 }), o = kit.M("#e8641f", undefined, { roughness: 0.6 }), pr = [["#ef7f1f", "#f29a3c"], ["#8c1f55", "#a83a6d"]];
    const boat = (x: number, z: number, k: number) => {
      const y = c.sea;
      b.add(new THREE.TorusGeometry(1.5, 0.42, 8, 22).rotateX(Math.PI / 2).translate(x, y + 0.3, z), w);
      b.add(new THREE.CylinderGeometry(1.45, 1.2, 0.3, 20).translate(x, y + 0.15, z), kit.M("#9ba2a4"));
      b.add(new THREE.TorusGeometry(0.33, 0.09, 6, 14).translate(x + 1.7, y + 0.8, z), o);
      parasol(b, kit, x, y + 0.2, z, 1.6, 2.1, pr[k % 2][0], pr[k % 2][1]);
      if (k % 3 === 0) b.folk(x + 0.5, y + 0.2, z, k);
    };
    const [px, pz] = c.at(37.5114, 126.9944), D = off(smooth(SB.gavit, 4), 8.6);
    D.forEach(([x, z], i) => {
      if (i % 2 === 0 && z > -30 && !(x > 62 && x < 96)) boat(x + px, z + pz, i / 2);
    });
    for (let i = 0; i < 12; i++) {
      const x = -150 + R() * 200, z = -120 + R() * 200;
      if (c.d(x, z) < -12 && Math.hypot(x - px - 48, z - pz + 32) > 62 && Math.hypot(x - px - 139, z - pz + 116) > 36 && Math.hypot(x - px - 40, z - pz + 125) > 30) boat(x, z, i);
    }
    // 물놀이 구역 부표
    for (let i = 0; i < 40; i++) {
      const x = px - 80 + i * 5.4, z = pz + 52 - i * 0.6;
      if (c.d(x, z) < -4) b.box(0.6, 0.7, 0.6, kit.M("#2b2f33"), x, c.sea - 0.1, z);
    }
  },
}, { keep: [165, 145], feet: [...feetOf(SB.gavit), ...feetOf(SB.chavit), ...feetOf(SB.solvit)], clears: [[48, -32, 36], [139, -116, 26], [40, -125, 20]] });

export const BUILD17: Record<string, Build> = {
  ddp: ddpBuild,
  jagalchi: jagalchiBuild,
  sebitseom: sebitBuild,
};
