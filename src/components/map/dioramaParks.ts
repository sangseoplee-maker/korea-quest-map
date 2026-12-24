/**
 * 디오라마 창: 공원·강변·계곡·산·민속마을을 실제 지도에서 네모로 잘라 지은 장면 (사진 대조).
 * 땅 높이는 public/models/dem, 물길은 그 높이에서 뽑은 선. 걸어보기와 같은 거리 도구(town)는 마을에만 씀.
 */
import * as THREE from "three";
import { glassTex, tiledWall } from "./dioramaKit";
import { boulderGeo, rockMaterial } from "./dioramaLook";
import type { DioModel } from "./dioramaModels";
import { templeHall } from "./dioramaModels2";
import { fbm, ferry, isle, lit, V, yacht } from "./dioramaProps";
import { blockLetters, own, ride, ribbon, ring, runs, scatter, walkway } from "./dioramaProps2";
import { SHAPES } from "./dioramaShapes";
import { inside, slice, type SliceCtx } from "./dioramaSlice";
import { cityWall, container, jig, track, type P2 } from "./dioramaTownProps";
import { HOMES, WANGGOK, WANGGOK_STREAM } from "./street/wanggok";

type Scene = (night: boolean) => DioModel;
export const off = ([la, lo]: [number, number], e: number, s: number): [number, number] => [la - s / 110540, lo + e / (111320 * Math.cos((la * Math.PI) / 180))];
/** 자료 좌표가 아닌 '평면도 가운데에서 잰' 점들을 조각 좌표로 */
const ln = (p: number[], e = 0, s = 0): P2[] => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2] - e, p[i * 2 + 1] - s]);
export const clear = (c: SliceCtx, ok: (x: number, z: number) => boolean) => {
  const T = c.spots.trees, k = T.filter(([x, , z]) => ok(x, z));
  T.length = 0;
  T.push(...k);
};
export const toLine = (p: P2[]) => (x: number, z: number) => Math.min(...p.slice(1).map(([bx, bz], i) => {
  const [ax, az] = p[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
}));
/** 부드러운 선 */
export const smooth = (p: P2[], step = 4): P2[] => {
  const C = new THREE.CatmullRomCurve3(p.map(([x, z]) => V(x, 0, z)), false, "centripetal"), n = Math.max(4, Math.round(C.getLength() / step));
  return C.getSpacedPoints(n).map((v): P2 => [v.x, v.z]);
};

/** 바윗덩이 하나 (밑이 땅에 조금 묻힘) */
export function boulder(c: SliceCtx, m: THREE.Material, x: number, z: number, s: number, o: { flat?: number; y?: number; sink?: number; detail?: number; ry?: number; /** 윗면 높이 */ top?: number } = {}) {
  const f = o.flat ?? 0.75, g = boulderGeo(Math.floor(c.rnd() * 999), o.detail ?? (s > 3 ? 3 : 2));
  g.scale(s * (0.85 + c.rnd() * 0.4), s * f, s * (0.8 + c.rnd() * 0.35)).rotateY(o.ry ?? c.rnd() * 6.28);
  c.b.add(g.translate(x, o.top !== undefined ? o.top - s * f * 0.8 : (o.y ?? c.H(x, z)) + s * f * (o.sink ?? 0.35), z), m);
}

/** 산골 물길: 자갈 바닥·흐르는 물·작은 폭포 턱·양옆 바위 */
export function stream(c: SliceCtx, line: P2[], w: number, o: { bed?: string; water?: string; rock: THREE.Material; rocks?: number; size?: [number, number]; flat?: number; bedW?: number }) {
  const { kit, rnd } = c, L = smooth(line), bw = o.bedW ?? 2.4, bed = kit.M(o.bed ?? "#b3aa97", undefined, { roughness: 0.95 }), wt = kit.M(o.water ?? (c.night ? "#24403f" : "#5d7f77"), undefined, { roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.8 });
  const near = toLine(L);
  clear(c, (x, z) => near(x, z) > w * bw * 0.5 + 0.8);
  const strip = (half: (s: number, sd: number) => number, lift: number, m: THREE.Material, K: number) => {
    for (const P of runs(L, 2.4, c.r - 0.2)) {
      const pos: number[] = [], idx: number[] = [];
      P.forEach(([x, z], i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
        const lim = (v: number) => Math.max(-c.r + 0.15, Math.min(c.r - 0.15, v));
        const lo = half(i, -1), hi = half(i, 1), y0 = c.H(x, z);
        for (let k = 0; k <= K; k++) {
          const q = -lo + ((lo + hi) * k) / K, X = lim(x + nx * q), Z = lim(z + nz * q);
          // 물은 가로로 거의 평평하게, 바닥은 땅을 따라
          pos.push(X, (K === 2 ? y0 * 0.75 + c.H(X, Z) * 0.25 : c.H(X, Z)) + lift, Z);
        }
        if (i) for (let k = 0; k < K; k++) {
          const p = (i - 1) * (K + 1) + k, q = i * (K + 1) + k;
          idx.push(p, p + 1, q + 1, p, q + 1, q);
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      if (g.getAttribute("normal").getY(0) < 0) {
        for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
        g.setIndex(idx);
        g.computeVertexNormals();
      }
      c.b.add(g.toNonIndexed(), m);
    }
  };
  const nz = (i: number, sd: number, k: number) => 0.7 + 0.75 * fbm(i * 0.16 * k + sd * 9, sd * 5 + 2);
  strip((i, sd) => (w / 2) * bw * nz(i, sd, 1), 0.16, bed, 6);
  strip((i, sd) => (w / 2) * nz(i, sd + 3, 1.6), 0.36, wt, 2);
  const [s0, s1] = o.size ?? [0.5, 2.4];
  for (const P of runs(L, 2, c.r - 2.5)) P.forEach(([x, z]) => {
    for (let k = 0; k < (o.rocks ?? 1.2); k += 1) {
      if (rnd() > (o.rocks ?? 1.2) - k) continue;
      const t = rnd() * 6.28, q = Math.pow(rnd(), 0.8) * w * bw * 0.62, s = s0 + (s1 - s0) * Math.pow(rnd(), 2.6), X = x + Math.cos(t) * q, Z = z + Math.sin(t) * q;
      if (Math.abs(X) < c.r - s && Math.abs(Z) < c.r - s) boulder(c, o.rock, X, Z, s, { flat: o.flat ?? 0.62 });
    }
  });
}

/** 자전거 탄 사람들 */
const JERSEY = ["#e8472e", "#2f7fd6", "#f2f4f5", "#2b2f36", "#f0b429", "#3aa36a"];
function cyclists(c: SliceCtx, line: P2[], n: number, sp = 5) {
  const { kit } = c, dk = kit.M("#1f2226"), skin = kit.M("#e3b897"), P = smooth(line, 6).filter(([x, z]) => Math.abs(x) < c.r - 2 && Math.abs(z) < c.r - 2);
  if (P.length < 3) return;
  const path = P.map(([x, z]) => V(x, c.H(x, z) + 0.12, z)), L = path.reduce((s, p, i) => s + (i ? p.distanceTo(path[i - 1]) : 0), 0);
  const objs = Array.from({ length: n }, (_, i) => own(c, (b) => {
    const fr = kit.M(JERSEY[(i * 5 + 1) % 6], undefined, { roughness: 0.4, metalness: 0.3 }), top = kit.M(JERSEY[i % 6], undefined, { roughness: 0.8 });
    for (const z of [-0.52, 0.52]) b.add(new THREE.TorusGeometry(0.33, 0.035, 6, 18).rotateY(Math.PI / 2).translate(0, 0.35, z), dk);
    const rod = (y0: number, z0: number, y1: number, z1: number, r: number, m: THREE.Material, x = 0) => {
      const l = Math.hypot(y1 - y0, z1 - z0);
      b.add(new THREE.CylinderGeometry(r, r, l, 6).rotateX(Math.atan2(z1 - z0, y1 - y0)).translate(x, (y0 + y1) / 2, (z0 + z1) / 2), m);
    };
    rod(0.35, -0.52, 0.85, -0.2, 0.03, fr);
    rod(0.35, 0.52, 0.95, 0.4, 0.03, fr);
    rod(0.32, 0, 0.85, -0.2, 0.03, fr);
    rod(0.32, 0, 0.88, 0.4, 0.03, fr);
    rod(0.92, -0.18, 1.42, 0.14, 0.15, top);
    b.add(new THREE.SphereGeometry(0.12, 10, 8).translate(0, 1.62, 0.24), skin);
    b.add(new THREE.SphereGeometry(0.135, 10, 6, 0, 6.3, 0, 1.6).translate(0, 1.65, 0.22), fr);
    for (const x of [-0.1, 0.1]) {
      rod(0.9, -0.16, 0.62, 0.16, 0.07, dk, x);
      rod(0.62, 0.16, 0.24, x > 0 ? 0.08 : -0.06, 0.055, dk, x);
      rod(1.34, 0.1, 0.98, 0.4, 0.045, skin, x * 1.7);
    }
  }));
  objs.forEach((o) => c.g.add(o));
  c.tick.push(ride(path, objs, { sp, gap: L / n }));
}

/** 잔디밭 그늘막 텐트와 돗자리 */
function picnic(c: SliceCtx, n: number, ok: (x: number, z: number) => boolean) {
  const { b, kit, rnd } = c, T = ["#f2c14e", "#4aa3df", "#ef6f53", "#6fbf73", "#f4f1e6", "#b58ad1"].map((v) => kit.M(v, undefined, { roughness: 0.75, side: THREE.DoubleSide })), M = ["#d65a4a", "#e9dfc6", "#5a86b8", "#c9b65a"].map((v) => kit.M(v, undefined, { roughness: 1 })), dk = kit.M("#3b342c");
  for (const [x, z] of scatter(c, n, (a, e) => c.what(a, e) === 4 && ok(a, e), 6)) {
    const a = rnd() * 6.28, y = c.H(x, z);
    if (rnd() < 0.55) {
      b.add(new THREE.SphereGeometry(1.25, 10, 5, 0, 6.29, 0, Math.PI / 2).scale(1, 0.95, 0.85).rotateY(a).translate(x, y, z), T[Math.floor(rnd() * 6)]);
      b.add(new THREE.CircleGeometry(0.55, 10, 0, Math.PI).translate(0, 0.02, 1.075).rotateY(a).translate(x, y, z), dk);
    } else b.box(2, 0.05, 1.5, M[Math.floor(rnd() * 4)], x, y + 0.05, z, a);
    for (let k = 0; k < 1 + rnd() * 2.5; k++) b.folk(x + (rnd() - 0.5) * 3.6, y + 0.06, z + (rnd() - 0.5) * 3.6, rnd() * 6.28);
  }
}

/** 나무 말뚝 울타리 */
function posts(c: SliceCtx, line: P2[], o: { gap?: number; h?: number; rope?: boolean; off?: number } = {}) {
  const w = c.kit.M("#6b5138", undefined, { roughness: 0.95 }), h = o.h ?? 0.95;
  for (const P of runs(line, o.gap ?? 2.6, c.r - 0.6)) P.forEach(([x, z], i) => {
    const y = c.H(x, z);
    c.b.add(new THREE.CylinderGeometry(0.075, 0.085, h + 0.2, 7).translate(x, y + h / 2 - 0.1, z), w);
    const q = P[i + 1];
    if (!q || !o.rope) return;
    const y2 = c.H(q[0], q[1]), L = Math.hypot(q[0] - x, q[1] - z), d = V(q[0] - x, y2 - y, q[1] - z);
    for (const u of [0.92, 0.5]) c.b.add(new THREE.CylinderGeometry(0.028, 0.028, L, 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((x + q[0]) / 2, (y + y2) / 2 + h * u, (z + q[1]) / 2), w);
  });
}
/** 자료의 산책로(k)·보행로(r 폭 3 이하) 가운데 조각에 드는 것 */
const paths = (c: SliceCtx, src: number[][] | undefined, o = 0) => (src ?? []).flatMap((p) => inside(o ? p.slice(1) : p, 0, c.r * 0.98, c.off[0], c.off[1], 5)).map((p) => ln(p));

// ───────── 몽촌토성·올림픽공원
/** 나홀로나무: 넓은 풀밭에 혼자 선 달걀꼴 측백나무 */
const lone: Scene = (night) => slice(night, {
  area: "olympic", dem: "olympic-park", at: [37.5208, 127.1196], r: 96, top: 40, people: 1.4, wood: 1.6, cam: { yaw: 0.35, lift: 0.5, dist: 0.4, at: [0, 0] },
  extra: (c) => {
    clear(c, (x, z) => Math.hypot(x * 0.92, z) > 62 + 14 * fbm(x * 0.03, z * 0.03));
    const y = c.H(0, 0), bark = c.kit.M("#5b4836", undefined, { roughness: 1 });
    c.b.add(new THREE.CylinderGeometry(0.28, 0.42, 1.8, 9).translate(0, y + 0.8, 0), bark);
    // 달걀꼴 속살 + 겉면을 촘촘히 덮은 잎덩이
    const core = new THREE.SphereGeometry(1, 22, 16), cp = core.getAttribute("position");
    for (let i = 0; i < cp.count; i++) {
      const [a, e, f] = [cp.getX(i), cp.getY(i), cp.getZ(i)], k = 1 + 0.14 * Math.sin(a * 9 + e * 5) * Math.sin(f * 8 + e * 7), w = e > 0 ? 1 - e * 0.24 : 1;
      cp.setXYZ(i, a * 3 * k * w, e * 4.1 * k, f * 3 * k * w);
    }
    core.computeVertexNormals();
    c.b.add(core.translate(0, y + 5.1, 0), c.kit.M(c.night ? "#1c2a14" : "#3f5f24", undefined, { roughness: 1 }));
    const N = 90;
    for (let i = 0; i < N; i++) {
      const v = (i + 0.5) / N, e = 1 - 2 * v, q = Math.sqrt(1 - e * e) * (e > 0 ? 1 - e * 0.24 : 1), a = i * 2.39996;
      c.b.tree(Math.cos(a) * q * 2.75, y + 4.4 + e * 3.9, Math.sin(a) * q * 2.75, 1.7, "bush");
    }
    for (const [x, z] of [[5, 7], [-4, 9], [2, 12], [8, 3], [-9, 5]] as P2[]) c.b.folk(x, c.H(x, z), z, c.rnd() * 6);
    for (const p of paths(c, c.data.k)) posts(c, p.map(([x, z]): P2 => [x + 1.6, z + 1.2]), { gap: 3 });
  },
});
const mongchon: Scene = (night) => slice(night, {
  area: "olympic", dem: "olympic-park", at: off([37.5196, 127.1185], -20, -20), r: 225, top: 50, people: 1.4, wood: 1.1, maxTrees: 2200, cam: { yaw: -0.75, lift: 0.72, dist: 0.46, at: [-20, 0] }, water: { deep: "#3c5f55", shallow: "#6d8f78", wave: 0.35 },
  extra: (c) => {
    // 토성 등줄기는 풀밭, 해자 쪽만 숲
    clear(c, (x, z) => c.H(x, z) - c.sea < 9 || fbm(x * 0.024 + 3, z * 0.024) > 0.56);
    for (const p of paths(c, c.data.k)) posts(c, p.map(([x, z]): P2 => [x + 1.5, z + 1]), { gap: 3, rope: true });
    // 목책 (백제 토성의 나무 울타리를 되살린 것)
    const w = c.kit.M("#7a5a3a", undefined, { roughness: 1 });
    for (const P of runs(ln([196, 20, 205, 50, 198, 82, 214, 108], -20, -20), 0.42, c.r - 1)) for (const [x, z] of P) c.b.add(new THREE.CylinderGeometry(0.13, 0.17, 2.5 + c.rnd() * 0.3, 6).translate(x, c.H(x, z) + 1.1, z), w);
    for (const [x, z] of scatter(c, 5, (a, e) => c.d(a, e) < -7, 20)) yacht(c, x, c.sea + 0.1, z, 3, c.rnd() * 6, { mast: false });
  },
});

// ───────── 서울숲: 거울연못·호수·숲·사슴
const deer = (c: SliceCtx, x: number, z: number, a: number) => {
  const J = jig(c, x, z, a), f = c.kit.M("#a8743f", undefined, { roughness: 1 }), w = c.kit.M("#efe3cd", undefined, { roughness: 1 });
  J.geo(new THREE.CapsuleGeometry(0.24, 0.72, 4, 10).rotateZ(Math.PI / 2), f, 0, 0.95, 0);
  for (const px of [-0.38, 0.38]) for (const pz of [-0.12, 0.12]) J.geo(new THREE.CylinderGeometry(0.035, 0.03, 0.8, 6), f, px, 0.4, pz);
  J.geo(new THREE.CylinderGeometry(0.08, 0.12, 0.6, 8).rotateZ(-0.6), f, 0.62, 1.3, 0);
  J.geo(new THREE.SphereGeometry(0.13, 10, 8).scale(1.5, 1, 0.85), f, 0.86, 1.6, 0);
  J.geo(new THREE.SphereGeometry(0.1, 8, 6), w, -0.62, 1.05, 0);
};
const seoulforest: Scene = (night) => slice(night, {
  area: "seongsu", at: off([37.5444, 127.0374], 60, -50), r: 185, top: 60, people: 2, wood: 2.1, maxTrees: 2600, cars: 0.8, cam: { yaw: 0.35, lift: 0.8, dist: 0.46, at: [0, 0] }, water: { deep: "#38605c", shallow: "#7fa693", wave: 0.3 }, park: ["leaf", "leaf", "pine", "leaf"],
  extra: (c) => {
    // 가족마당 넓은 잔디
    clear(c, (x, z) => Math.hypot((x - 105) / 62, (z - 14) / 44) > 1);
    picnic(c, 26, (x, z) => Math.hypot((x - 105) / 58, (z - 14) / 40) < 1);
    for (const [x, z] of scatter(c, 9, (a, e) => a > 40 && a < 150 && e < -80 && e > -165 && c.what(a, e) === 4, 7)) deer(c, x, z, c.rnd() * 6.28);
    blockLetters(c, "SEOUL FOREST", 3, 58, 96, 0.35, ["#f4f1e8"]);
    clear(c, (x, z) => Math.hypot((x - 58) / 24, (z - 100) / 14) > 1);
  },
});

// ───────── 한강공원들
/** 여의도 물빛광장: 층층이 내려가는 얕은 물 계단 */
function waterPlaza(c: SliceCtx, line: P2[], w: number) {
  const st = c.kit.M("#d6cbb4", undefined, { roughness: 0.95 }), wt = c.kit.M(c.night ? "#2f6170" : "#74b7c4", undefined, { roughness: 0.06 });
  clear(c, (x, z) => toLine(line)(x, z) > w * 0.7);
  ribbon(c, line, w, st, { lift: 0.1 });
  for (let k = -2; k <= 2; k++) ribbon(c, line, w * 0.1, k % 2 ? wt : st, { lift: k % 2 ? 0.17 : 0.26, off: k * w * 0.15 });
  for (const P of runs(line, 7, c.r - 3)) P.forEach(([x, z], i) => {
    if (i % 3 === 0) c.b.box(3.2, 0.45, 0.6, st, x + 5, c.H(x + 5, z) + 0.1, z, 0.6);
    for (let k = 0; k < 2; k++) c.b.folk(x + (c.rnd() - 0.5) * w * 0.8, c.H(x, z) + 0.2, z + (c.rnd() - 0.5) * w * 0.8, c.rnd() * 6.28);
  });
}
/** 강 위에 뜬 유리 선착장 건물 (긴 변이 물가와 나란히) */
function pier(c: SliceCtx, x: number, z: number, ry: number, w: number, d: number, fl: number) {
  const J = jig(c, x, z, ry, c.sea), { kit } = c, wh = kit.M("#e9edef", undefined, { roughness: 0.5 }), gl = kit.M("#ffffff", glassTex({ glass: "#6fa3ad", glass2: "#5a8c9b", mullion: "#eef2f2", floors: fl, cols: Math.round(w / 3), lit: "#ffe2a4" }), { roughness: 0.15 });
  J.box(w + 6, 1.4, d + 6, kit.M("#4a555c"), 0, -0.4, 0);
  J.box(w, fl * 3.4, d, gl, 0, 1, 0);
  for (let f = 0; f <= fl; f++) J.box(w + 2.6, 0.42, d + 2.6, wh, 0, 0.9 + f * 3.4, 0);
  for (let i = 0; i < 14; i++) {
    const [px, pz] = J.at((c.rnd() - 0.5) * w * 0.9, (c.rnd() < 0.5 ? -1 : 1) * (d / 2 + 2));
    c.b.folk(px, c.sea + 1, pz, c.rnd() * 6.28);
  }
  return J;
}
const PIER = off([37.5284, 126.934], 45, -70), PIER2: P2 = [37.52498, 126.93903];
const RIVER = { deep: "#2b5560", shallow: "#6f9a96", wave: 0.7 };
/** 자전거길(자료 c)을 붉은 포장으로 + 달리는 사람들 */
const bikeways = (c: SliceCtx, n: number, sp = 5) => {
  const L = paths(c, c.data.c).filter((p) => p.length > 3).sort((a, b) => b.length - a.length);
  L.slice(0, 8).forEach((p, i) => {
    clear(c, (x, z) => toLine(p)(x, z) > 2);
    track(c, p, 3, "#a4564a", 0.09);
    track(c, p, 0.12, "#f1ece2", 0.12);
    if (i < 4) for (const s of [-0.75, 0.75]) {
      const q = p.map(([x, z]): P2 => [x + s * 0.7, z + s * 0.7]);
      cyclists(c, s > 0 ? q : q.reverse(), Math.max(2, Math.round((n * p.length) / 60)), sp);
    }
  });
};
const hangang: Scene = (night) => slice(night, {
  area: "yeouido", at: off([37.5284, 126.934], -10, 40), r: 190, top: 90, people: 2.6, wood: 1.6, maxTrees: 2200, water: RIVER, cam: { yaw: 2.35, lift: 0.8, dist: 0.44, at: [6, -6] }, clear: [[...PIER, 24]],
  extra: (c) => {
    pier(c, 55, -110, -0.72, 40, 14, 2);
    waterPlaza(c, ln([-127, 119, -90, 84, -50, 46, -10, 8], -10, 40), 30);
    picnic(c, 60, (x, z) => c.d(x, z) > 14);
    const [x, z] = [62, -8];
    ["#28b37a", "#4db4dd", "#e24b96"].forEach((k, i) => container(c, x + i * 4.6, z + i * 4.6, -0.78, k, { len: 6 }));
    bikeways(c, 8);
    for (const [a, e] of scatter(c, 3, (p, q) => c.d(p, q) < -30, 40)) yacht(c, a, c.sea + 0.1, e, 9, c.rnd() * 6);
  },
});
const bike: Scene = (night) => slice(night, {
  area: "yeouido", at: off([37.5284, 126.934], -215, -110), r: 150, top: 80, people: 1.8, wood: 1.6, water: RIVER, cam: { yaw: 2.3, lift: 0.66, dist: 0.44, at: [10, 0] },
  extra: (c) => {
    bikeways(c, 22, 6);
    picnic(c, 26, (x, z) => c.d(x, z) > 12);
    // 하늘색 '여의도한강공원' 표지 조형물
    const [x, z] = scatter(c, 1, (a, e) => c.d(a, e) > 12 && c.d(a, e) < 30 && Math.abs(a) < 60 && Math.abs(e) < 60 && c.what(a, e) === 4)[0] ?? [0, 0], J = jig(c, x, z, 2.3), m = c.kit.M("#22b5cf", undefined, { roughness: 0.6 });
    clear(c, (a, e) => Math.hypot(a - x, e - z) > 9);
    const s = new THREE.Shape([[-3.2, 0], [3, 0], [1.9, 4.6], [-2.2, 4.1]].map(([a, e]) => new THREE.Vector2(a, e)));
    J.geo(new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false }), m, 0, 0, 0);
    J.text("여의도한강공원", 3.7, -0.2, 2.9, 0.42, { color: "#ffffff" });
  },
});
const cruise: Scene = (night) => slice(night, {
  area: "yeouido", at: off([37.52594, 126.93853], -45, 40), r: 140, top: 60, people: 2.4, wood: 1.6, water: RIVER, cam: { yaw: 2.2, lift: 0.66, dist: 0.43, at: [20, -14] }, clear: [[37.52596, 126.9385, 26], [...PIER, 24], [...PIER2, 40]],
  extra: (c) => {
    // 물 위 선착장(부교 위 2층 유리 건물) + 큰 유람선 + 강 가운데를 지나는 배
    const J = jig(c, 50, -34, -0.72, c.sea), { kit } = c, w = kit.M("#eef1f2", undefined, { roughness: 0.5 }), gl = lit(kit, c.night, c.night ? "#ffe0a0" : "#6f97a6", 0.7, { roughness: 0.12 }), dk = kit.M("#39444c"), rd = kit.M("#27519a");
    J.box(44, 1.3, 22, dk, 0, -0.3, 0);
    J.box(36, 7.4, 14, gl, 0, 1, 0);
    for (const y of [1, 4.6, 8.2]) J.box(40, 0.5, 18, w, 0, y, 0);
    for (let i = -4; i <= 4; i++) for (const s of [-7.2, 7.2]) J.box(0.4, 7.4, 0.4, w, i * 4.4, 1, s);
    J.box(30, 1.8, 0.4, rd, 0, 8.7, 8.4);
    J.text("한강유람선", 14, 0, 9.6, 8.7, { color: "#ffffff" });
    J.box(30, 1.8, 0.4, rd, 0, 8.7, -8.4);
    J.text("HANGANG CRUISE", 24, 0, 9.6, -8.7, { color: "#ffffff" }, Math.PI);
    const [ax, az] = J.at(-18, 9), [bx, bz] = J.at(-20, 44);
    walkway(c, [[bx, bz], [ax, az]], 4, (_x, _z, t) => (c.H(bx, bz) + 0.4) * (1 - t) + (c.sea + 1.4) * t, { floor: "#8d9499", rail: "#f2f4f5", folk: 0.3 });
    const [px, pz] = J.at(2, -18);
    ferry(c, px, c.sea, pz, 48, -0.72 + Math.PI / 2, { band: "#27519a", decks: 3 });
    const go = own(c, (b) => ferry({ b, kit, night }, 0, 0, 0, 36, Math.PI / 2, { band: "#d6533c", decks: 2 }));
    c.g.add(go);
    const A = J.at(-150, -52), B = J.at(150, -58), P = Array.from({ length: 20 }, (_, i) => V(A[0] + ((B[0] - A[0]) * i) / 19, c.sea, A[1] + ((B[1] - A[1]) * i) / 19)).filter((p) => Math.max(Math.abs(p.x), Math.abs(p.z)) < c.r - 19);
    if (P.length > 2) c.tick.push(ride(P, [go], { sp: 3.2, back: true, gap: 0 }));
    bikeways(c, 10);
  },
});
/** 서울함: 길이 102m 회색 호위함 (퇴역해 강가에 세워 전시관이 된 배) */
function frigate(c: SliceCtx, x: number, z: number, ry: number) {
  const J = jig(c, x, z, ry, c.sea), { kit } = c, gy = kit.M("#8f999f", undefined, { roughness: 0.6 }), lt = kit.M("#a9b2b6", undefined, { roughness: 0.6 }), dk = kit.M("#4a5258", undefined, { roughness: 0.7 }), rd = kit.M("#6d2f2a", undefined, { roughness: 0.8 }), gl = kit.M(c.night ? "#ffe0a0" : "#27323a", undefined, { roughness: 0.15 });
  const N = 26, L = 102, pos: number[] = [], idx: number[] = [], K = 5;
  // 뱃전: 앞은 뾰족하고 높게 솟고 뒤는 네모
  const wd = (t: number) => 5.7 * Math.min(1, Math.pow((1 - t) / 0.42, 0.62)) * (0.86 + 0.14 * Math.min(1, t * 6)), dk0 = (t: number) => 4 + 2.8 * Math.pow(Math.max(0, t - 0.45) / 0.55, 1.6);
  for (let i = 0; i <= N; i++) {
    const t = i / N, X = -L / 2 + t * L;
    for (const s of [-1, 1]) for (let k = 0; k < K; k++) {
      const v = k / (K - 1);
      pos.push(X + (v - 1) * 3 * Math.pow(t, 6), -1.2 + (dk0(t) + 1.2) * v, s * wd(t) * (0.62 + 0.38 * Math.pow(v, 0.7)));
    }
    if (!i) continue;
    const a = (i - 1) * 2 * K, b = i * 2 * K;
    for (let k = 0; k + 1 < K; k++) idx.push(a + k, b + k + 1, b + k, a + k, a + k + 1, b + k + 1, a + K + k, b + K + k, b + K + k + 1, a + K + k, b + K + k + 1, a + K + k + 1);
    idx.push(a + K - 1, a + 2 * K - 1, b + 2 * K - 1, a + K - 1, b + 2 * K - 1, b + K - 1);
  }
  idx.push(...Array.from({ length: K - 1 }, (_, k) => [k, k + K, k + K + 1, k, k + K + 1, k + 1]).flat());
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  const G = g.toNonIndexed();
  G.computeVertexNormals();
  J.geo(G, gy, 0, 0, 0);
  J.box(96, 0.5, 9.4, rd, -2, -0.3, 0);
  J.box(56, 3, 9.6, gy, -8, 4, 0);
  J.box(20, 3, 8.8, lt, 12, 7, 0);
  J.box(10, 2.7, 9.2, lt, 15, 10, 0);
  J.box(0.3, 1, 8.6, gl, 20.1, 11.2, 0);
  J.box(9, 1, 0.2, gl, 15.4, 11.2, 4.65);
  J.box(9, 1, 0.2, gl, 15.4, 11.2, -4.65);
  J.box(8, 5.4, 5, lt, -6, 7, 0);
  J.box(5, 1.2, 4.2, dk, -6.5, 12.4, 0);
  J.box(11, 2.6, 7.6, lt, -24, 7, 0);
  // 격자 돛대·레이더
  for (const a of [-1.2, 1.2]) for (const e of [-1.2, 1.2]) J.geo(new THREE.CylinderGeometry(0.12, 0.2, 13, 6), dk, 7 + a * 0.6, 16.4, e * 0.6);
  for (let k = 0; k < 6; k++) J.box(2.2 - k * 0.12, 0.12, 2.2 - k * 0.12, dk, 7, 11.2 + k * 2.1, 0);
  J.box(0.4, 0.9, 5.4, dk, 7, 21, 0);
  J.box(0.2, 0.2, 9, dk, 7, 18.8, 0);
  J.geo(new THREE.CylinderGeometry(0.06, 0.1, 6, 6), dk, 7, 25, 0);
  // 포탑: 앞 큰 것, 앞·뒤
  for (const [px, py, s, d] of [[33, 5.6, 1.15, 1], [25.5, 7.4, 0.7, 1], [-33, 4.6, 1.15, -1], [-22, 9.8, 0.7, -1]] as const) {
    J.geo(new THREE.SphereGeometry(1.9 * s, 16, 10).scale(1.15, 0.85, 1), lt, px, py + 0.9 * s, 0);
    J.geo(new THREE.CylinderGeometry(0.14 * s, 0.17 * s, 5.4 * s, 8).rotateZ(-d * 1.42), dk, px + d * 3.4 * s, py + 1.5 * s, 0);
  }
  for (const s of [-1, 1]) {
    J.text("952", 5, 34, 3, s * 4.9, { color: "#f4f6f7" }, s > 0 ? 0 : Math.PI);
    for (let i = 0; i < 26; i++) J.box(0.06, 0.95, 0.06, lt, -48 + i * 2, 4.2, s * 5.2);
    J.box(50, 0.06, 0.06, lt, -23, 5.1, s * 5.2);
  }
  for (let i = 0; i < 16; i++) {
    const [a, e] = J.at(-46 + c.rnd() * 14, (c.rnd() - 0.5) * 7);
    c.b.folk(a, c.sea + 4.2, e, c.rnd() * 6.28);
  }
}
const mangwon: Scene = (night) => slice(night, {
  area: "mangwon", at: off([37.5545, 126.896], 20, 45), r: 155, top: 70, people: 2, wood: 1.7, water: RIVER, cam: { yaw: -0.75, lift: 0.7, dist: 0.43, at: [0, 10] }, clear: [[...off([37.5545, 126.896], -168, -20), 30]],
  extra: (c) => {
    frigate(c, ...(ln([42, 118], 20, 45)[0] as P2), -0.72);
    const J = pier(c, ...(ln([-160, -14], 20, 45)[0] as P2), -0.78, 34, 13, 3);
    const [ax, az] = J.at(4, -9), [bx, bz] = J.at(4, -40);
    walkway(c, [[bx, bz], [ax, az]], 3.4, (_x, _z, t) => (c.H(bx, bz) + 0.4) * (1 - t) + (c.sea + 1.4) * t, { floor: "#d9d5ca", rail: "#e9dfa8", folk: 0.25 });
    bikeways(c, 12);
    picnic(c, 34, (x, z) => c.d(x, z) > 14);
    for (const [a, e] of scatter(c, 3, (p, q) => c.d(p, q) < -40, 40)) yacht(c, a, c.sea + 0.1, e, 8, c.rnd() * 6);
  },
});
/** 뚝섬 자벌레: 지하철역에서 강 쪽으로 내려와 끝이 갈고리처럼 말린 은빛 관 (윤곽은 OSM) */
const JABEOLLE: number[] = [-331, -203, -354, -136, -380, -66, -386, -58, -396, -51, -410, -48, -424, -51, -434, -58, -441, -68, -443, -82, -439, -95];
const ttukseom: Scene = (night) => slice(night, {
  area: "ttukseom", at: off([37.5295, 127.07], -385, -75), r: 160, top: 60, people: 2, wood: 1.7, water: RIVER, cam: { yaw: 0.35, lift: 0.72, dist: 0.41, at: [-20, 0] }, clear: [[...off([37.5295, 127.07], -412, -72), 36], [...off([37.5295, 127.07], -356, -130), 24], [...off([37.5295, 127.07], -338, -180), 18]],
  extra: (c) => {
    const L = ln(JABEOLLE, -385, -75), { kit } = c, R = 4.6;
    clear(c, (x, z) => toLine(L)(x, z) > 8);
    const g0 = c.H(...L[4]), P = new THREE.CatmullRomCurve3(L.map(([x, z], i) => V(x, g0 + (i < 3 ? 11.5 - i * 1.2 : 9.2 - (i - 2) * 0.12), z)), false, "centripetal");
    // 은빛 마디진 껍질 + 옆면 둥근 창 띠
    const cv = document.createElement("canvas");
    cv.width = 128;
    cv.height = 256;
    const k = cv.getContext("2d")!;
    k.fillStyle = "#e4e7e8";
    k.fillRect(0, 0, 128, 256);
    k.fillStyle = "#b9c0c4";
    for (let i = 0; i < 128; i += 32) k.fillRect(i, 0, 2, 256);
    for (const y of [0, 128]) {
      k.fillStyle = "#2f4654";
      k.beginPath();
      k.roundRect(8, y + 6, 112, 26, 12);
      k.fill();
    }
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(26, 1);
    const sk = kit.M("#ffffff", tx, { roughness: 0.32, metalness: 0.35, ...(c.night ? { emissive: new THREE.Color("#ffd994"), emissiveMap: tx, emissiveIntensity: 0.25 } : {}) }), tb = new THREE.TubeGeometry(P, 170, R, 26, false);
    c.g.add(Object.assign(new THREE.Mesh(tb, sk), { castShadow: true, receiveShadow: true }));
    // 끝: 비스듬히 잘린 유리 머리
    const e = P.getPoint(1), t = P.getTangent(1), gl = kit.M(c.night ? "#ffe0a0" : "#4d7386", undefined, { roughness: 0.1, metalness: 0.3 });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(R, 26, 14).scale(1, 1, 0.45), gl);
    cap.position.copy(e);
    cap.lookAt(e.clone().add(t));
    c.g.add(cap);
    const lg = kit.M("#cfd4d6", undefined, { roughness: 0.4, metalness: 0.4 });
    for (let i = 0; i < 17; i++) {
      const p = P.getPointAt(0.03 + (0.95 * i) / 16), q = P.getTangentAt(0.03 + (0.95 * i) / 16), gy = c.H(p.x, p.z);
      for (const s of [-1, 1]) {
        const a = V(p.x - q.z * s * 3.4, gy - 0.3, p.z + q.x * s * 3.4), b = V(p.x - q.z * s * 2, p.y - R * 0.82, p.z + q.x * s * 2), d = b.clone().sub(a);
        c.b.add(new THREE.CylinderGeometry(0.26, 0.34, d.length(), 9).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), lg);
      }
    }
    bikeways(c, 14);
    picnic(c, 40, (x, z) => c.d(x, z) > 12 && toLine(L)(x, z) > 14);
    for (const [a, z] of scatter(c, 5, (p, q) => c.d(p, q) < -24, 26)) yacht(c, a, c.sea + 0.1, z, 7, c.rnd() * 6, { color: "#f4f4f0" });
  },
});
/** 부산시민공원: 하야리아 잔디광장·가을 메타세쿼이아·커다란 흰 의자 */
const citizens: Scene = (night) => slice(night, {
  area: "seomyeon", at: off([35.1655, 129.0558], 60, -170), r: 170, top: 40, people: 2.4, wood: 2, maxTrees: 2600, park: ["leaf", "leaf", "yellow", "pine", "leaf", "leaf", "pine"], water: { deep: "#47645a", shallow: "#8a9f86", wave: 0.25 }, cam: { yaw: 0.25, lift: 0.76, dist: 0.45, at: [0, 0] },
  extra: (c) => {
    const big = (x: number, z: number) => Math.hypot((x - 85) / 74, (z + 78) / 82) < 1; // 하야리아 잔디광장
    clear(c, (x, z) => !big(x, z));
    picnic(c, 30, big);
    const w = c.kit.M("#f3f4f2", undefined, { roughness: 0.5 }), C = ["#b8433a", "#3f7f9a", "#d9a53a", "#5b7f4a", "#3a3f46", "#c86f3a"].map((v) => c.kit.M(v, undefined, { roughness: 0.6 }));
    const chair = (x: number, z: number, s: number, m: THREE.Material, a: number) => {
      const J = jig(c, x, z, a);
      for (const px of [-1, 1]) {
        J.box(0.14 * s, 1.9 * s, 0.14 * s, m, px * 0.5 * s, 0, -0.45 * s);
        J.box(0.14 * s, 0.9 * s, 0.14 * s, m, px * 0.5 * s, 0, 0.45 * s);
      }
      J.box(1.14 * s, 0.12 * s, 1.04 * s, m, 0, 0.84 * s, 0);
      for (const y of [1.25, 1.52, 1.8]) J.box(1.14 * s, 0.12 * s, 0.1 * s, m, 0, y * s, -0.45 * s);
    };
    chair(60, -20, 3.2, w, 0.25);
    for (let i = 0; i < 12; i++) if (i !== 6 && i !== 5) chair(60 + (i - 5.5) * 2.6, -19 - (i - 5.5) * 0.66, 0.62, C[i % 6], 0.25);
    blockLetters(c, "BUSAN CITIZENS PARK", 1.5, 40, 74, 0.25, ["#f4f2ea"]);
  },
});

// ───────── 산·계곡
const GRANITE = () => rockMaterial("#cdc2ae", { unit: 2.4, moss: 0.12, crack: 0.2 });
/** 인왕산: 흰 바위 봉우리와 능선을 타고 넘는 한양도성 */
const inwangsan: Scene = (night) => slice(night, {
  area: "inwangsan", dem: "inwangsan", at: [37.58495, 126.9584], r: 265, top: 150, people: 0.6, wood: 3, maxTrees: 3600, craggy: { color: "#cbbfab", unit: 2.4, moss: 0.12, crack: 0.25, lo: 0.68, hi: 0.82 }, grass: "#72874a", tall: (h) => Math.min(h, 12), park: ["pine", "pine", "leaf", "bush"], rockColor: "#cbbfab", cam: { yaw: 0.9, lift: 0.7, dist: 0.5, at: [-95, 70] },
  extra: (c) => {
    const W = [SHAPES.wallInwang0, SHAPES.wallInwang1, SHAPES.wallInwang2, SHAPES.wallInwang3, SHAPES.wallInwang4, SHAPES.wallInwang5].map((p) => ring(c, p)).filter((p) => p.length > 8), rk = GRANITE();
    const steep = (x: number, z: number) => Math.hypot(c.H(x + 6, z) - c.H(x - 6, z), c.H(x, z + 6) - c.H(x, z - 6)) / 12;
    clear(c, (x, z) => steep(x, z) < 0.84 && W.every((p) => toLine(p)(x, z) > 5));
    for (const p of W) cityWall(c, p, { h: 4.2, out: -1 });
    // 비탈진 곳에 크고 둥근 화강암 덩이
    for (const [x, z] of scatter(c, 60, (a, e) => steep(a, e) > 0.8 && W.every((p) => toLine(p)(a, e) > 12), 9)) boulder(c, rk, x, z, 8 + c.rnd() * 12, { flat: 0.5, sink: -0.25, detail: 4 });
  },
});
/** 윤동주문학관: 옅은 회반죽 상자 (물탱크를 고쳐 지음), 뒤로 인왕산 자락 */
const yundongju: Scene = (night) => slice(night, {
  area: "inwangsan", dem: "yundongju", at: [37.5924, 126.9664], r: 58, top: 24, people: 1.6, wood: 1.8, cam: { yaw: 0.62, lift: 0.74, dist: 0.28, at: [2, 0] }, clear: [[37.5924, 126.9664, 22]],
  extra: (c) => {
    clear(c, (x, z) => (Math.abs(x) > 19 || Math.abs(z) > 17) && !(x * 0.58 + z * 0.81 > 6 && x * 0.58 + z * 0.81 < 62 && Math.abs(x * 0.81 - z * 0.58) < 17)); // 시점과 집 사이는 비움
    const { kit } = c, ry = 0.55, y = Math.max(c.H(0, 0), c.H(6, 8)), J = jig(c, 1, -5, ry, y), pl = kit.M("#e6dfd0", undefined, { roughness: 0.95 }), gl = lit(kit, c.night, c.night ? "#ffe2ae" : "#3b474d", 0.6, { roughness: 0.12 }), fr = kit.M("#2c2f31"), sl = kit.M("#5b5a57", undefined, { roughness: 1 }), cc = kit.M("#aaa69b", undefined, { roughness: 1 }), rl = kit.M("#3a3d3f", undefined, { roughness: 0.4, metalness: 0.5 });
    J.box(25, 2.4, 17, sl, 0, -2.2, 2);
    // 앞채: 한쪽이 높은 비탈 지붕
    const s = new THREE.Shape([[-10, 0], [10, 0], [10, 4.4], [-10, 6.2]].map(([a, e]) => new THREE.Vector2(a, e)));
    J.geo(new THREE.ExtrudeGeometry(s, { depth: 8, bevelEnabled: false }), pl, 0, 0.2, -4);
    J.box(20.6, 0.18, 8.6, cc, 0, 5.4, 0, 0);
    J.box(6.4, 3, 0.2, gl, -3.6, 0.3, 4.02);
    for (let i = 0; i <= 4; i++) J.box(0.1, 3, 0.26, fr, -6.8 + i * 1.6, 0.3, 4.04);
    J.box(6.8, 0.12, 0.3, fr, -3.6, 3.3, 4.04);
    J.box(8, 3.4, 0.12, kit.M("#f4f2ec"), 4.6, 0.4, 4.06);
    J.text("윤동주문학관", 5, 5, 4.1, 4.12, { color: "#4a4743" });
    // 열린 우물·닫힌 우물 (노출 콘크리트 물탱크 둘)
    for (const [z, open] of [[-10, true], [-18.5, false]] as const) {
      if (open) for (const [w, d, px, pz] of [[9, 0.4, 0, -3.9], [9, 0.4, 0, 3.9], [0.4, 7.6, -4.3, 0], [0.4, 7.6, 4.3, 0]] as const) J.box(w, 5.2, d, cc, 2 + px, 0, z + pz);
      else J.box(9, 5.2, 7.8, cc, 2, 0, z);
    }
    // 경사로·난간
    J.box(22, 0.25, 3, cc, 0, 0, 6.2);
    for (let i = 0; i <= 18; i++) J.box(0.06, 1.1, 0.06, rl, -10.8 + i * 1.2, 0.2, 7.6);
    for (const u of [0.55, 1.1]) J.box(21.8, 0.05, 0.05, rl, 0, 0.2 + u, 7.6);
  },
});
/** 흔들바위·계조암: 너럭바위 위에 얹힌 둥근 바위, 뒤에 바위굴 절집 */
const heundeul: Scene = (night) => slice(night, {
  area: "ulsanbawi", dem: "heundeulbawi", at: [38.189762, 128.474995], r: 62, top: 34, people: 0.8, wood: 1.4, maxTrees: 700, park: ["pine", "leaf", "pine", "leaf"], cam: { yaw: 0.3, lift: 0.78, dist: 0.31, at: [0, -7] }, tall: () => 0,
  extra: (c) => {
    const rk = GRANITE(), { kit, b } = c, y = c.H(2, 6) + 0.6;
    clear(c, (x, z) => Math.hypot(x - 1, z - 4) > 17 && !(Math.abs(x - 6) < 16 && z > 0 && z < 36) && !(Math.abs(x + 6) < 22 && z > -30 && z < 0));
    // 식당암 (넓고 평평한 바위) 위 흔들바위
    for (const [x, z, s, f, t] of [[1, 6, 11, 0.42, 1.15], [-7, 9, 7, 0.55, 0.7], [9, 9, 6.5, 0.55, 0.8], [3, 14, 7, 0.55, 0.2]] as const) boulder(c, rk, x, z, s, { flat: f, top: y + t, detail: 4, ry: x });
    const sw = new THREE.Group(), g = boulderGeo(5, 4).scale(2.5, 2.25, 2.3);
    sw.add(Object.assign(new THREE.Mesh(g, rk), { castShadow: true, receiveShadow: true }));
    (sw.children[0] as THREE.Mesh).position.y = 1.75;
    sw.position.set(3, y + 1.15, 5);
    c.g.add(sw);
    c.tick.push((t) => (sw.rotation.z = Math.sin(t * 2.2) * 0.012 * Math.max(0, Math.sin(t * 0.35))));
    for (const [x, z] of [[7, 6.4], [0, 8.6], [-3, 5], [8, 9], [-6, 8], [5, 11], [1.4, 11.6]] as P2[]) b.folk(x, y + 1.05, z, Math.atan2(3 - x, 5 - z));
    // 목탁바위: 굴을 품은 큰 바위들과 앞의 절집 두 채
    for (const [x, z, s, f] of [[-20, -19, 10, 0.8], [-8, -24, 11, 0.95], [6, -24, 9, 0.75], [18, -20, 8, 0.8], [-30, -12, 7, 0.8], [26, -10, 6, 0.8]] as const) boulder(c, rk, x, z, s, { flat: f, sink: 0.35, detail: 4 });
    const G: [number, number, number, number][] = [[-14, -10, 9, 0.12], [9, -11, 8, -0.15]];
    for (const [x, z, w, a] of G) {
      const o = new THREE.Group(), q = own(c, (bb) => {
        templeHall(kit, bb, { xw: [w / 3, w / 3, w / 3], zw: [2.4, 2.4], x: 0, z: 0, y: -0.6, colH: 2.9, roofH: 2.8, over: 1.3, type: "hipgable", plat: 1, bracket: 0.5 });
      });
      o.add(q);
      o.position.set(x, c.H(x, z + 3) + 0.6, z);
      o.rotation.y = a;
      c.g.add(o);
    }
    // 절 마당에 건 연등 줄
    const LC = ["#e85a8a", "#f0b429", "#4aa86a", "#4f8fd6", "#f4f1e6"].map((v) => lit(kit, c.night, v, 0.7));
    for (let k = 0; k < 2; k++) for (let i = 0; i < 20; i++) {
      const t = i / 19, x = -20 + 38 * t, z = -5 + k * 5;
      b.add(new THREE.SphereGeometry(0.24, 9, 7).translate(x, c.H(0, -4) + 5.2 - Math.sin(t * Math.PI) * 1.1, z), LC[(i + k * 2) % 5]);
    }
  },
});
/** 비선대: 골짜기를 가득 메운 흰 너럭바위와 못, 뒤로 솟은 장군봉 벼랑 */
const biseondae: Scene = (night) => slice(night, {
  area: "seorak", dem: "biseondae", at: off([38.1637, 128.4668], -20, 60), r: 128, top: 170, people: 0.8, wood: 1.7, maxTrees: 1700, bareRock: 0.8, park: ["pine", "leaf", "pine", "leaf"], rockColor: "#c6b9a4", cam: { yaw: 0.95, lift: 0.72, dist: 0.5, at: [-42, -18] },
  extra: (c) => {
    const rk = GRANITE(), S = ln([236, -172, 164, -108, 92, -52, 44, -4, 20, 44, 4, 92, -12, 132, -60, 142, -108, 180, -156, 212, -204, 244], -20, 60), s = smooth(S);
    stream(c, S, 11, { bed: "#cbbfa9", rock: rk, rocks: 1.7, size: [0.8, 4.6], flat: 0.5, bedW: 2.6 });
    // 와선대~비선대 사이 너럭바위 판
    s.forEach(([x, z], i) => {
      if (i % 3 === 0 && Math.max(Math.abs(x), Math.abs(z)) < c.r - 12) boulder(c, rk, x + (c.rnd() - 0.5) * 14, z + (c.rnd() - 0.5) * 14, 6 + c.rnd() * 5, { flat: 0.14, sink: 0.5, detail: 3 });
    });
    // 장군봉·형제봉·적벽: 세로 결 진 바위기둥 묶음
    const steep = (x: number, z: number) => Math.hypot(c.H(x + 8, z) - c.H(x - 8, z), c.H(x, z + 8) - c.H(x, z - 8)) / 16;
    clear(c, (x, z) => steep(x, z) < 0.82 && toLine(s)(x, z) > 13 && !(x * 0.81 + z * 0.58 > 10 && x * 0.81 + z * 0.58 < 70 && Math.abs(x * 0.58 - z * 0.81) < 22));
    for (const [px, pz, h, w, d] of [[-92, -36, 86, 26, 20], [-62, -66, 70, 20, 17], [-104, -88, 100, 26, 22], [-30, -98, 58, 18, 15]] as const) {
      const n = 11, g0 = c.H(px, pz), R = Array.from({ length: n }, (_, i): P2 => {
        const a = (i / n) * 6.283, k = 0.8 + 0.4 * c.rnd();
        return [Math.max(-c.r + 1, px + Math.cos(a) * w * k), Math.max(-c.r + 1, pz + Math.sin(a) * d * k)];
      });
      isle(c, R, h, { base: g0 - 26, flat: 0.32, steep: 0.34, crag: 0.75, color: "#c6b9a4", moss: 0.15, layer: 0, unit: 4 });
    }
    // 비선교 철다리
    const A: P2 = [s[Math.floor(s.length * 0.5)][0] + 17, s[Math.floor(s.length * 0.5)][1] - 6], B: P2 = [A[0] - 36, A[1] + 9], top = Math.max(c.H(...A), c.H(...B)) + 1.2;
    walkway(c, [A, B], 2.4, () => top, { floor: "#7d8488", rail: "#5c6f63", thick: 0.6, folk: 0.3 });
  },
});
/** 주전골: 붉은 바위 골짜기를 따라가는 나무 잔도, 가을 단풍 */
const jujeongol: Scene = (night) => slice(night, {
  area: "osaek", dem: "jujeongol", at: off([38.0783, 128.4378], -20, 40), r: 150, top: 150, people: 0.5, wood: 1.8, maxTrees: 2600, autumn: true, park: ["leaf", "yellow", "pine", "leaf", "leaf"], bareRock: 0.95, cam: { yaw: 0.95, lift: 0.62, dist: 0.46, at: [0, 0] },
  extra: (c) => {
    const rk = rockMaterial("#c9baa2", { unit: 2.2, moss: 0.14, crack: 0.22 }), S = ln([171, 219, 131, 171, 107, 147, 83, 131, 60, 136, 36, 115, -12, 76, -52, 28, -99, -20, -147, -68, -161, -96], -20, 40), s = smooth(S);
    stream(c, S, 7, { bed: "#c2b69f", rock: rk, rocks: 2.4, size: [0.6, 3.2], bedW: 3.2 });
    const side = s.map(([x, z], i): P2 => {
      const [ax, az] = s[Math.max(0, i - 1)], [bx, bz] = s[Math.min(s.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az) || 1;
      return [x - ((bz - az) / l) * 9.5, z + ((bx - ax) / l) * 9.5];
    });
    clear(c, (x, z) => toLine(side)(x, z) > 2.6);
    walkway(c, side, 1.9, (x, z) => c.H(x, z) + 1.5, { floor: "#8f6b4a", rail: "#9c5a3a", legs: 4, folk: 0.09 });
    for (const [x, z] of scatter(c, 60, (a, e) => Math.hypot(c.H(a + 6, e) - c.H(a - 6, e), c.H(a, e + 6) - c.H(a, e - 6)) / 12 > 0.85 && toLine(s)(a, e) > 16, 8)) boulder(c, rk, x, z, 3 + c.rnd() * 6, { flat: 1.1, sink: 0.25, detail: 3 });
  },
});
/** 오색약수: 붉은 쇳물이 고이는 돌확, 주름진 붉은 암반과 계곡 */
const osaek: Scene = (night) => slice(night, {
  area: "osaek", dem: "osaek-spring", at: off([38.0772, 128.4455], 30, -78), r: 44, top: 26, people: 1, wood: 1.6, maxTrees: 420, cam: { yaw: 2.75, lift: 0.9, dist: 0.24, at: [1, 9] },
  extra: (c) => {
    const red = rockMaterial("#a27866", { unit: 1.1, moss: 0.05, layer: 0.45, crack: 0.3 }), gy = rockMaterial("#b9b1a2", { unit: 1.6, moss: 0.15, crack: 0.25 }), S = ln([124, -44, 100, -44, 76, -46, 52, -66, 28, -84, 4, -100, -20, -124, -44, -118], 30, -78), { kit, b } = c;
    stream(c, S, 6.5, { bed: "#b3a08d", rock: gy, rocks: 2, size: [0.4, 1.8], bedW: 2.8 });
    // 붉은 암반
    const y0 = c.H(1, 12);
    for (const [x, z, s, t] of [[0, 13, 9.5, 0.95], [9, 15, 9, 1.5], [-10, 11, 9, 0.6], [3, 21, 11, 2.6], [-9, 20, 9, 2], [13, 9, 7, 0.4]] as const) boulder(c, red, x, z, s, { flat: 0.42, top: y0 + t, detail: 4 });
    for (const [x, z] of scatter(c, 70, (a, e) => Math.hypot(a - 1, (e - 8) * 1.6) < 13 && e < 11, 0.7)) boulder(c, gy, x, z, 0.35 + c.rnd() * 0.45, { flat: 0.35, y: c.H(x, z), detail: 1 });
    clear(c, (x, z) => Math.hypot(x, z - 14) > 15 && !(Math.abs(x - 6) < 20 && z < 10));
    const y = y0 + 1.25, st = kit.M("#7d8185", undefined, { roughness: 0.75 }), or = kit.M("#c8541f", undefined, { roughness: 0.12 });
    // 돌확 둘 (ㄱ자로 이은 둥근 테) + 붉은 물
    for (const [x, z, r] of [[-0.8, 12, 0.95], [1.5, 11.6, 0.75]] as const) {
      b.add(new THREE.TorusGeometry(r, 0.27, 10, 26).rotateX(Math.PI / 2).translate(x, y, z), st);
      b.add(new THREE.CylinderGeometry(r, r, 0.12, 22).translate(x, y - 0.06, z), or);
    }
    b.box(1.6, 0.4, 0.55, st, 0.4, y - 0.18, 12.9, 0.1);
    const J = jig(c, 3.2, 10.4, 0.3, y - 0.4);
    J.box(0.08, 1.9, 0.08, kit.M("#5b5f62"), 0, 0, 0);
    J.box(1.1, 1.4, 0.08, kit.M("#4a2f22"), 0, 1.4, 0);
    J.text("오색약수", 0.95, 0, 2.3, 0.05, { color: "#f4ead2" });
    for (const [x, z] of [[-2.8, 12.8], [0.4, 14.4], [3.4, 13], [-1.6, 14.8], [5, 15]] as P2[]) b.folk(x, y - 0.3, z, Math.atan2(0.3 - x, 12 - z));
    // 계곡 위 나무 다리
    const s = smooth(S), ki = Math.floor(s.length * 0.7), k = s[ki], q = s[ki + 1], l = Math.hypot(q[0] - k[0], q[1] - k[1]), nx = -(q[1] - k[1]) / l, nz = (q[0] - k[0]) / l, top = c.H(...k) + 3;
    walkway(c, [[k[0] - nx * 13, k[1] - nz * 13], [k[0] + nx * 13, k[1] + nz * 13]], 2.6, () => top, { floor: "#8f6b4a", rail: "#7a4b32", thick: 0.5, folk: 0.3 });
  },
});

// ───────── 민속마을
/** 왕곡마을: 개울 양옆 북방식 겹집, 뒤꼍을 둘러싼 흙돌담, 항아리 얹은 굴뚝 */
const wanggok: Scene = (night) => slice(night, {
  area: "songjiho", dem: "wanggok", at: off(WANGGOK, -10, -10), r: 118, top: 26, people: 1, cars: 0, wood: 1.2, maxTrees: 900, cam: { yaw: 0.55, lift: 0.7, dist: 0.46, at: [0, 0] }, town: { loose: true },
  extra: (c) => {
    const S = WANGGOK_STREAM.map(([x, z]): P2 => [x + 10, z + 10]), rk = rockMaterial("#a89d8b", { moss: 0.2 }), { kit, b } = c;
    stream(c, S, 2.6, { rock: rk, rocks: 0.9, size: [0.25, 0.8], bedW: 1.8 });
    const mud = kit.M("#b08d62", undefined, { roughness: 1 }), jar = kit.M("#4b3024", undefined, { roughness: 0.4 });
    for (const h of HOMES) {
      const x = h.x + 10, z = h.z + 10;
      if (Math.max(Math.abs(x), Math.abs(z)) > c.r - 12) continue;
      const J = jig(c, x, z, h.a, 0), P: P2[] = [];
      // 뒤꼍 담: 뒤로 둥글게
      for (let i = 0; i <= 8; i++) {
        const t = Math.PI * (1 + i / 8);
        P.push([Math.cos(t) * (h.w + 2.6), -0.5 + Math.sin(t) * (h.d + 4)]);
      }
      for (let i = 0; i + 1 < P.length; i++) {
        const [ax, az] = J.at(...P[i]), [ex, ez] = J.at(...P[i + 1]);
        tiledWall(kit, b, V(ax, c.H(ax, az) - 0.2, az), V(ex, c.H(ex, ez) - 0.2, ez), 1.5, 0.45, mud);
      }
      const [gx, gz] = J.at(-h.side * (h.w + 1.1), -h.d * 0.4), y = c.H(gx, gz);
      b.add(new THREE.CylinderGeometry(0.42, 0.6, 2.6, 10).translate(gx, y + 1.2, gz), mud);
      b.add(new THREE.SphereGeometry(0.36, 12, 9).scale(1, 1.15, 1).translate(gx, y + 2.8, gz), jar);
      for (let i = 0; i < 5; i++) {
        const [px, pz] = J.at(-h.side * (h.w - 1.4 - (i % 3) * 0.75), -h.d - 1.5 - Math.floor(i / 3) * 0.8);
        b.add(new THREE.SphereGeometry(0.34, 10, 8).scale(1, 1.2, 1).translate(px, c.H(px, pz) + 0.36, pz), jar);
      }
      clear(c, (a, e) => Math.hypot(a - x, e - z) > h.w + 4.5);
    }
  },
});
/** 성읍민속마을: 현무암 돌담 안 초가들과 큰 느티나무 */
const seongeup: Scene = (night) => slice(night, {
  area: "seongeup", at: off([33.3874, 126.8016], -70, 40), r: 105, top: 24, people: 1.6, cars: 0.2, wood: 1.1, cam: { yaw: 0.5, lift: 0.7, dist: 0.42, at: [0, 0] }, town: { loose: true },
});

export const BUILD16: Record<string, Scene> = {
  "olympic-park": lone, mongchon, seoulforest, "hangang-park": hangang, "yeouido-bike": bike, "hangang-cruise": cruise, "mangwon-park": mangwon, "ttukseom-park": ttukseom, "busan-citizens-park": citizens, inwangsan, yundongju, heundeulbawi: heundeul, biseondae, jujeongol, "osaek-spring": osaek, wanggok, "seongeup-village": seongeup,
};
