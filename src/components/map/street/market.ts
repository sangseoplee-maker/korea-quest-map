/**
 * 광장시장. 지도에는 한 덩어리 건물이고 그 속으로 통로 선만 지나가므로, 걷는 동안에는
 * - 통로를 따라 건물을 여러 채로 잘라 가게가 마주 보는 시장 길로 만들고 (splitMarket)
 * - 그 위에 둥근 비가림 지붕, 가운데 통로 양옆에 먹거리 좌판, 어귀 간판을 놓음 (buildMarket)
 * 통로 자리는 지도의 보행로 선, 지붕·좌판의 생김새와 치수는 흔한 모습으로 정한 것 (현장 실측 아님).
 */
import * as THREE from "three";
import type { AreaData } from "../areaData";
import { toLocal } from "@/lib/areas";
import { inPoly } from "./field";
import { streetMaterial } from "./lit";

export const MARKET = "gwangjang";
const AT: [number, number] = [37.570206, 126.999787];
const TALL = 12;
/** 통로: 위도·경도 두 점, 너비, 좌판을 놓는지 */
const AISLES: [number, number, number, number, number, boolean][] = [
  [37.570097, 126.9993, 37.570156, 127.000325, 8, true],
  [37.569998, 126.999311, 37.570056, 127.000331, 4.6, false],
  [37.569916, 126.999878, 37.570264, 126.999844, 5.4, false],
];
/** 동쪽 둥근 마당을 가르는 선 (한 덩어리가 마당을 감싸고 있어 먼저 둘로) */
const CUT: [number, number, number, number] = [37.570314, 127.000412, 37.569862, 127.000412];

interface Aisle {
  ax: number;
  az: number;
  /** 진행 방향과 길이 */
  ux: number;
  uz: number;
  L: number;
  w: number;
  stalls: boolean;
}
export interface Market {
  data: AreaData;
  aisles: Aisle[];
}

/** 다각형에서 nx·x + nz·z >= d 쪽만 */
function half(p: number[], nx: number, nz: number, d: number) {
  const out: number[] = [];
  const put = (x: number, z: number) => {
    const n = out.length;
    if (!n || Math.hypot(out[n - 2] - x, out[n - 1] - z) > 0.05) out.push(x, z);
  };
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const a = nx * p[j] + nz * p[j + 1] - d, b = nx * p[i] + nz * p[i + 1] - d;
    if (a >= 0 !== b >= 0) put(p[j] + ((p[i] - p[j]) * a) / (a - b), p[j + 1] + ((p[i + 1] - p[j + 1]) * a) / (a - b));
    if (b >= 0) put(p[i], p[i + 1]);
  }
  return out.length >= 6 ? out : null;
}
const lineOf = (l: readonly number[], o: [number, number]) => {
  const [ax, az] = toLocal(l[0], l[1], o), [bx, bz] = toLocal(l[2], l[3], o), L = Math.hypot(bx - ax, bz - az);
  return { ax, az, ux: (bx - ax) / L, uz: (bz - az) / L, L };
};
const areaOf = (p: number[]) => {
  let a = 0;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1];
  return Math.abs(a) / 2;
};

/** 시장 건물을 통로대로 자른 지도 자료 (원본은 그대로 둠). 이 지역에 시장이 없으면 null */
export function splitMarket(data: AreaData, origin: [number, number]): Market | null {
  const [x, z] = toLocal(AT[0], AT[1], origin);
  const i = data.b.findIndex((b) => inPoly(b, x, z, 2));
  if (i < 0) return null;
  const aisles = AISLES.map(([p, q, r, s, w, stalls]) => ({ ...lineOf([p, q, r, s], origin), w, stalls }));
  let l = [data.b[i].slice(2)];
  const split = (q: { ax: number; az: number; ux: number; uz: number }, w: number) => {
    const nx = -q.uz, nz = q.ux, d = nx * q.ax + nz * q.az;
    l = l.flatMap((p) => [half(p, nx, nz, d + w / 2), half(p, -nx, -nz, -d + w / 2)].filter((v): v is number[] => !!v && areaOf(v) > 8));
  };
  split(lineOf(CUT, origin), 0);
  for (const a of aisles) split(a, a.w);
  const b = data.b.slice(), all = l.map((p) => [TALL, data.b[i][1], ...p]);
  b[i] = all[0];
  b.push(...all.slice(1));
  return { data: { ...data, b }, aisles };
}

/** 시장 통로 안인가 (통로 쪽 벽은 가게로) */
export const inAisle = (m: Market, x: number, z: number) =>
  m.aisles.some((a) => {
    const dx = x - a.ax, dz = z - a.az, t = dx * a.ux + dz * a.uz;
    return t > 0 && t < a.L && Math.abs(-dx * a.uz + dz * a.ux) < a.w / 2;
  });

/** 밤에 통로를 비추는 등 자리 */
export const aisleLamps = (m: Market) =>
  m.aisles.flatMap((a) => Array.from({ length: Math.floor(a.L / 7) }, (_, i) => ({ x: a.ax + a.ux * (i + 0.5) * 7, z: a.az + a.uz * (i + 0.5) * 7 })));

const FOOD: [string, string][] = [["빈대떡", "#b3231b"], ["꼬마김밥", "#1c5f3a"], ["손칼국수", "#b3231b"], ["육회", "#7c1d1d"], ["찹쌀순대", "#23407a"], ["잔치국수", "#c0581a"]];
/** 좌판 현수막 여섯 가지와 어귀 간판 */
function boards(aniso: number) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const g = c.getContext("2d")!;
  g.textAlign = "center";
  g.textBaseline = "middle";
  FOOD.forEach(([t, bg], i) => {
    const y = i * 128;
    g.fillStyle = bg;
    g.fillRect(0, y, 1024, 128);
    g.fillStyle = "#fff6df";
    g.font = '700 84px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    g.fillText(t, 512, y + 68);
    g.fillStyle = "rgba(255,240,200,0.85)";
    g.fillRect(0, y + 6, 1024, 5);
    g.fillRect(0, y + 117, 1024, 5);
  });
  g.fillStyle = "#17335c";
  g.fillRect(0, 768, 1024, 256);
  g.strokeStyle = "#e8c667";
  g.lineWidth = 10;
  g.strokeRect(14, 782, 996, 228);
  g.fillStyle = "#ffffff";
  g.font = '800 150px "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  g.fillText("광장시장", 512, 890);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

type V3 = [number, number, number];
/** 색과 빛남을 꼭짓점에 담아 하나로 묶는 상자들. e = [낮 빛남, 밤 빛남, 거칠기, 금속] */
class Bits {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  ext: number[] = [];
  uv: number[] = [];
  idx: number[] = [];
  quad(p: V3[], c: V3, e: number[], uv?: number[][]) {
    const k = this.pos.length / 3, [a, b, d] = p;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1;
    p.forEach((q, i) => {
      this.pos.push(...q);
      this.nor.push(n[0] / l, n[1] / l, n[2] / l);
      this.col.push(...c);
      this.ext.push(...e);
      this.uv.push(...(uv?.[i] ?? [0, 0]));
    });
    this.idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  geometry() {
    const g = new THREE.BufferGeometry(), a = (d: number[], n: number) => new THREE.Float32BufferAttribute(d, n);
    g.setAttribute("position", a(this.pos, 3));
    g.setAttribute("normal", a(this.nor, 3));
    g.setAttribute("aC", a(this.col, 3));
    g.setAttribute("aE", a(this.ext, 4));
    g.setAttribute("uv", a(this.uv, 2));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}
/** 통로를 따라 잰 자리(s 앞으로, o 옆으로, y 바닥에서) → 거리 좌표 */
const placer = (a: Aisle, floor: (x: number, z: number) => number) => {
  const Y = (s: number) => floor(a.ax + a.ux * s, a.az + a.uz * s);
  return (s: number, o: number, y: number, at = s): V3 => [a.ax + a.ux * s - a.uz * o, Y(at) + y, a.az + a.uz * s + a.ux * o];
};
type Put = ReturnType<typeof placer>;
function box(b: Bits, P: Put, s: number, o: number, y: number, l: number, w: number, h: number, c: V3, e = [0, 0, 0.8, 0], under = false) {
  const q = (i: number, j: number, k: number) => P(s + (i * l) / 2, o + (j * w) / 2, y + k * h, s);
  b.quad([q(-1, 1, 0), q(1, 1, 0), q(1, 1, 1), q(-1, 1, 1)], c, e);
  b.quad([q(1, -1, 0), q(-1, -1, 0), q(-1, -1, 1), q(1, -1, 1)], c, e);
  b.quad([q(1, 1, 0), q(1, -1, 0), q(1, -1, 1), q(1, 1, 1)], c, e);
  b.quad([q(-1, -1, 0), q(-1, 1, 0), q(-1, 1, 1), q(-1, -1, 1)], c, e);
  b.quad([q(-1, 1, 1), q(1, 1, 1), q(1, -1, 1), q(-1, -1, 1)], c, e);
  if (under) b.quad([q(-1, -1, 0), q(1, -1, 0), q(1, 1, 0), q(-1, 1, 0)], c, e);
}
/** 수북이 담은 먹거리 */
function heap(b: Bits, P: Put, s: number, o: number, y: number, r: number, h: number, c: V3) {
  const ring = (k: number, t: number): V3 => P(s + Math.cos(k * 1.0472) * r * t, o + Math.sin(k * 1.0472) * r * t * 0.8, y + h * (1 - t * t), s);
  for (let k = 0; k < 6; k++) {
    const d = 0.82 + 0.3 * ((k * 7) % 3) * 0.5, q: V3 = [c[0] * d, c[1] * d, c[2] * d];
    b.quad([ring(k + 1, 1), ring(k, 1), ring(k, 0.6), ring(k + 1, 0.6)], q, [0, 0, 0.55, 0]);
    b.quad([ring(k + 1, 0.6), ring(k, 0.6), P(s, o, y + h, s), P(s, o, y + h, s)], q, [0, 0, 0.5, 0]);
  }
}

const STEEL: V3 = [0.42, 0.44, 0.45], INOX: V3 = [0.3, 0.31, 0.32], WOOD: V3 = [0.3, 0.17, 0.085], DARK: V3 = [0.05, 0.05, 0.055];
const DISH: V3[] = [[0.5, 0.26, 0.06], [0.035, 0.06, 0.03], [0.42, 0.07, 0.035], [0.09, 0.03, 0.025], [0.62, 0.5, 0.3], [0.5, 0.1, 0.03], [0.2, 0.3, 0.07]];
const SPRING = 8.4, RISE = 2.2; // 지붕이 벽에서 시작하는 높이, 솟은 높이

export function buildMarket(m: Market, floor: (x: number, z: number) => number, aniso: number): THREE.Group {
  const b = new Bits(), sign = new Bits();
  const building = m.data.b;
  const inside = (x: number, z: number) => building.some((p) => Math.abs(p[2] - x) < 140 && inPoly(p, x, z, 2));
  const cross = (a: Aisle, s: number, pad: number) =>
    m.aisles.some((c) => {
      if (c === a) return false;
      const x = a.ax + a.ux * s - c.ax, z = a.az + a.uz * s - c.az, t = x * c.ux + z * c.uz;
      return t > -2 && t < c.L + 2 && Math.abs(-x * c.uz + z * c.ux) < c.w / 2 + pad;
    });
  for (const a of m.aisles) {
    const P = placer(a, floor), W = a.w / 2;
    // 지붕이 덮는 구간: 양쪽에 건물이 있는 데 (다른 통로와 만나는 곳은 이어 감)
    const cover = (s: number) => {
      const on = [1, -1].map((k) => inside(...([a.ax + a.ux * s - a.uz * k * (W + 0.7), a.az + a.uz * s + a.ux * k * (W + 0.7)] as [number, number])));
      return (on[0] && on[1]) || (cross(a, s, 0.6) && s > 2 && s < a.L - 2);
    };
    let s0 = 0, s1 = a.L;
    while (s0 < a.L && !cover(s0)) s0 += 0.25;
    while (s1 > s0 && !cover(s1)) s1 -= 0.25;
    if (s1 - s0 < 6) continue;
    // 둥근 지붕: 우윳빛 판과 쇠 뼈대
    const n = Math.max(2, Math.round((s1 - s0) / 3)), K = 8;
    const arc = (t: number, k = 0): [number, number] => [-Math.cos(Math.PI * t) * (W + 0.3 - k), SPRING + Math.sin(Math.PI * t) * (RISE - k)];
    for (let i = 0; i < n; i++) {
      const u0 = s0 + ((s1 - s0) * i) / n, u1 = s0 + ((s1 - s0) * (i + 1)) / n;
      for (let j = 0; j < K; j++) {
        const [o0, y0] = arc(j / K), [o1, y1] = arc((j + 1) / K), q = 0.62 + 0.06 * ((i * 5 + j * 3) % 4);
        b.quad([P(u0, o0, y0, u0), P(u1, o0, y0, u1), P(u1, o1, y1, u1), P(u0, o1, y1, u0)], [q, q, q * 0.95], [0.75, 0.05, 0.5, 0]);
      }
    }
    for (let i = 0; i <= n; i++) {
      const u = s0 + ((s1 - s0) * i) / n;
      for (let j = 0; j < K; j++) {
        const [o0, y0] = arc(j / K), [o1, y1] = arc((j + 1) / K), [q0, r0] = arc(j / K, 0.2), [q1, r1] = arc((j + 1) / K, 0.2);
        for (const d of [-0.05, 0.05]) b.quad([P(u + d, o0, y0, u), P(u + d, o1, y1, u), P(u + d, q1, r1, u), P(u + d, q0, r0, u)], STEEL, [0, 0, 0.5, 0.3]);
        b.quad([P(u - 0.05, q0, r0, u), P(u + 0.05, q0, r0, u), P(u + 0.05, q1, r1, u), P(u - 0.05, q1, r1, u)], STEEL, [0, 0, 0.5, 0.3]);
      }
      if (cross(a, u, 0.4)) continue;
      box(b, P, u, 0, SPRING - 0.05, 0.08, a.w, 0.09, STEEL, [0, 0, 0.5, 0.3], true);
      box(b, P, u, 0, SPRING - 1.5, 0.5, 0.5, 0.12, [0.95, 0.9, 0.78], [1.4, 1.1, 0.5, 0], true); // 매달린 등
      box(b, P, u, 0, SPRING - 1.38, 0.03, 0.03, 1.35, DARK);
    }
    // 어귀 간판
    for (const [s, k] of [[s0, -1], [s1, 1]] as const) {
      const w = Math.min(a.w - 0.6, 6.4), h = w / 4, y = 5.6;
      if (cross(a, s, 3) || inside(a.ax + a.ux * (s + k * 5), a.az + a.uz * (s + k * 5))) continue;
      const u = s + k * 0.25;
      box(b, P, u - k * 0.13, 0, y - 0.08, 0.2, w + 0.16, h + 0.16, STEEL, [0, 0, 0.5, 0.3], true);
      sign.quad([P(u, k * (w / 2), y, u), P(u, -k * (w / 2), y, u), P(u, -k * (w / 2), y + h, u), P(u, k * (w / 2), y + h, u)], [1, 1, 1], [0, 0, 0, 0], [[0, 0], [1, 0], [1, 0.25], [0, 0.25]]);
    }
    if (!a.stalls) continue;
    // 먹거리 좌판: 가게 앞 두 줄, 사람은 가운데로
    for (const side of [1, -1]) {
      const back = W - 0.75;
      let i = side > 0 ? 0 : 3;
      for (let s = s0 + 2.6; s < s1 - 1.6; s += 2.85, i++) {
        if (cross(a, s, 1.9)) continue;
        const o = side * back, f = side * (back - 0.62), r = (k: number) => ((i * 37 + k * 17) % 11) / 11;
        box(b, P, s, o, 0, 2.4, 0.8, 0.84, INOX, [0, 0, 0.34, 0.55]);
        box(b, P, s, o - side * 0.05, 0.84, 2.5, 0.95, 0.12, [0.34, 0.34, 0.33], [0, 0, 0.4, 0.2]);
        box(b, P, s, f - side * 0.02, 0.9, 2.5, 0.3, 0.06, WOOD, [0, 0, 0.6, 0], true); // 손님 상
        for (let k = 0; k < 4; k++) {
          const u = s - 0.87 + k * 0.58;
          box(b, P, u, o - side * 0.02, 0.96, 0.5, 0.56, 0.05, DARK, [0, 0, 0.35, 0.5]);
          heap(b, P, u, o - side * 0.02, 1.0, 0.24, 0.1 + 0.13 * r(k), DISH[(i * 3 + k * 2) % DISH.length]);
        }
        for (const [du, dv] of [[-1.2, 0.36], [1.2, 0.36], [-1.2, -0.42], [1.2, -0.42]]) box(b, P, s + du, o + side * dv, 0.96, 0.05, 0.05, 1.75, STEEL, [0, 0, 0.5, 0.3]);
        box(b, P, s, o, 2.68, 2.6, 1.05, 0.05, [0.2, 0.19, 0.18], [0, 0, 0.8, 0], true);
        for (const du of [-0.7, 0, 0.7]) {
          box(b, P, s + du, o - side * 0.1, 2.12, 0.012, 0.012, 0.56, DARK);
          box(b, P, s + du, o - side * 0.1, 2.0, 0.11, 0.11, 0.13, [1, 0.78, 0.45], [3.2, 3.6, 0.5, 0], true);
        }
        const t = i % FOOD.length, v0 = 1 - (t + 1) / 8, v1 = 1 - t / 8, y0 = 2.34, y1 = 2.7, z = o - side * 0.53;
        const q: V3[] = [P(s - side * 1.28, z, y0, s), P(s + side * 1.28, z, y0, s), P(s + side * 1.28, z, y1, s), P(s - side * 1.28, z, y1, s)];
        sign.quad(q, [1, 1, 1], [0, 0, 0, 0], [[0.94, v0], [0.06, v0], [0.06, v1], [0.94, v1]]);
        // 긴 나무 의자
        const c = side * (back - 1.12);
        box(b, P, s, c, 0.4, 2.2, 0.27, 0.05, WOOD, [0, 0, 0.6, 0], true);
        for (const du of [-0.9, 0.9]) box(b, P, s + du, c, 0, 0.06, 0.22, 0.4, WOOD, [0, 0, 0.7, 0]);
      }
    }
  }
  const mat = streetMaterial(
    {
      key: "market",
      vertHead: "attribute vec3 aC; attribute vec4 aE; varying vec3 vC; varying vec4 vE;",
      vertEnd: "vC = aC; vE = aE;",
      fragHead: "varying vec3 vC; varying vec4 vE;",
      frag: `
  diffuseColor.rgb = vC * (0.86 + 0.24 * vn(vW.xz * 5.0 + vW.y * 3.0));
  sRough = vE.z; sMetal = vE.w; sAO = 0.75;
  sEmis = vC * mix(vE.x, vE.y, uNight);`,
    },
    { side: THREE.DoubleSide },
  );
  const tex = boards(aniso);
  const sm = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45 });
  const g = new THREE.Group();
  for (const [q, t] of [[b, mat], [sign, sm]] as const) {
    const o = new THREE.Mesh(q.geometry(), t);
    o.receiveShadow = true;
    o.name = t === sm ? "sign" : "market";
    g.add(o);
  }
  g.name = "real:" + MARKET;
  g.userData.free = () => {
    g.children.forEach((c) => (c as THREE.Mesh).geometry.dispose());
    mat.dispose();
    sm.dispose();
    tex.dispose();
  };
  return g;
}
