/**
 * 18차: 제주 — 실제 지도·지형 조각(dioramaSlice) 위에 관광공사 사진과 대조해 다시 지은 것.
 * 바닷가 윤곽·못·길은 OpenStreetMap, 땅 높이는 public/models/dem. 높이 자료가 뭉갠 벼랑·골짜기·분화구 테는 `sculpt`·`edge`로 다시 깎고,
 * 주상절리·지층·폭포·돌하르방은 dioramaNature.ts 도구로 지음. 자리는 모두 조각 가운데(at)에서 잰 [동, 남] m.
 */
import * as THREE from "three";
import { JEJU_BUILT } from "./dioramaJejuBuilt";
import { rockMaterial } from "./dioramaLook";
import type { DioModel } from "./dioramaModels";
import { cascade, columns, contour, even, foam, haru, mix, pts, puffed, ridge, rockWall, rows, sm, spires, toPath, toRing, type P2, type RockLook } from "./dioramaNature";
import { boulder, clear, stream } from "./dioramaParks";
import { fbm, lighthouse, V } from "./dioramaProps";
import { own, ribbon, ride, scatter, walkway } from "./dioramaProps2";
import { shoreRocks, slice, type SliceCtx } from "./dioramaSlice";
import { jig } from "./dioramaTownProps";

type Scene = (night: boolean) => DioModel;

const JEJU = { deep: "#0b5876", shallow: "#3aa6a8", wave: 1.15 };
const steep = (c: SliceCtx, x: number, z: number, e = 5) => Math.hypot(c.H(x + e, z) - c.H(x - e, z), c.H(x, z + e) - c.H(x, z - e)) / (2 * e);
/** 땅 높이를 그대로 따라 벼랑을 세움: 뒤로 inl m, 앞으로 fr m 자리의 높이 */
const face = (c: SliceCtx, line: P2[], out: 1 | -1, inl: number, fr: number, o: RockLook & Omit<Parameters<typeof rockWall>[4], "out" | keyof RockLook>) =>
  rockWall(c, line, (x, z, _t, nx, nz) => Math.min(c.H(x, z), c.H(x + nx * fr, z + nz * fr)) - 0.9, (x, z, _t, nx, nz) => Math.max(c.H(x, z), c.H(x - nx * inl, z - nz * inl)) + 0.1, { ...o, out });

// ───────── 성산일출봉: 바다에서 솟은 응회구, 바위 봉우리가 둘러선 넓은 풀밭 분화구

const RIM = pts("-131,-110 -121,-170 -76,-215 14,-245 124,-240 214,-215 279,-170 319,-100 336,-20 336,60 319,140 269,205 184,262 74,290 -16,275 -86,215 -126,140 -151,60 -151,-20");
const seongsan: Scene = (night) => {
  const ring = toRing(RIM), line = toPath(RIM, true), LEN = 1560;
  const west = (x: number, z: number) => sm(30, -90, x) * sm(250, 110, z);
  const top = (x: number, z: number) => 122 + 52 * sm(230, -70, x + z * 0.12) * sm(330, 60, z) + 9 * fbm(x / 60, z / 60);
  return slice(night, {
    area: "seongsan", dem: "seongsan", at: [33.4586, 126.9412], r: 520, top: 190, water: JEJU, noBridge: true, bare: "#838b52", grass: "#6d8040", maxTrees: 3200, wood: 1.6, park: ["bush", "bush", "leaf", "pine"], paint: () => ["#e4dfd2", "#8b8f90"], cam: { yaw: 0.55, lift: 0.66, dist: 0.44, at: [120, 10] },
    tint: [["#6f665b", (_x, _z, q) => q < 12]], craggy: { color: "#7d7164", unit: 6, moss: 0.5, layer: 0.8, crack: 0.3, lo: 0.6, hi: 0.86, n: 340 },
    sculpt: (x, z, e) => {
      const q = line(x, z), s = q.d * (ring(x, z) > 0 ? 1 : -1), u = q.s * LEN, R = top(x, z), w = west(x, z);
      // 테에 늘어선 뾰족 봉우리
      const tooth = (15 + 12 * fbm(u / 40, 3)) * Math.pow(ridge(u / 17, 7), 1.2) * (0.5 + 1.1 * fbm(u / 60, 21)) + 6 * ridge(u / 6, 2), crown = tooth * Math.max(0, 1 - Math.abs(s + 3) / 15);
      if (s > 0) {
        const t = s + 9 * (ridge(u / 20, 11) - 0.4);
        return mix(R, 89 + 5 * fbm(x / 60, z / 60) + 9 * sm(150, 0, s), Math.pow(sm(0, 84, t), 0.62)) + crown + 3.5 * ridge(x / 17, z / 17) * sm(75, 20, s);
      }
      // 바깥: 바다 쪽은 골이 진 벼랑, 서쪽은 풀 비탈에 바위
      const o = Math.max(0, -s), rib = (1 - w) * (24 * (fbm(u / 70, 5) - 0.5) + 15 * (ridge(u / 26 + o / 60, 5) - 0.35) * (0.3 + fbm(u / 50, 31)) + 9 * (fbm(x / 14, z / 14) - 0.5)) * sm(0, 16, o) + 4 * (1 - w) * (ridge(u / 8, 9 + o / 30) - 0.3) * sm(4, 14, o);
      const p = sm(0, 46 + 106 * w, Math.max(0, o - rib)), step = (1 - w) * 3.2 * Math.sin(p * 26 + 3 * fbm(u / 40, 1));
      return Math.max(0, mix(R, mix(Math.min(e, 9), e, w), Math.pow(p, 0.66)) + crown + step * sm(0.05, 0.2, p) * sm(1, 0.8, p) + w * 9 * Math.pow(ridge(x / 22, z / 22), 2.4) * sm(0, 30, o) * sm(140, 70, o));
    },
    extra: (c) => {
      const look = { color: "#70655a", unit: 5, moss: 0.3, layer: 0.5 };
      clear(c, (x, z) => { const s = ring(x, z); return s > 0 ? s < 110 && fbm(x / 26, z / 26) > mix(0.36, 0.6, sm(20, 100, s)) : steep(c, x, z, 7) < 0.95 && s < -14; });
      for (const [x, z] of scatter(c, 700, (x, z) => { const s = ring(x, z), g = steep(c, x, z, 5); return (s > 10 && s < 84 ? fbm(x / 20, z / 20) > 0.45 : s < -5 && s > -56 && c.d(x, z) > 4 && fbm(x / 16, z / 16) > 0.46) && g < 1.7; }, 6)) c.b.tree(x, c.H(x, z) - 0.4, z, 2.4 + c.rnd() * 3, "bush");
      shoreRocks(c, { per: 0.5, size: [2, 7], color: "#5f554b", band: [-12, 4] });
      foam(c, { band: 13, st: 4, k: 0.8 });
      // 동남쪽 바다로 뻗은 바위섬
      spires(c, pts("395,150 412,166 430,176 452,188 470,206 455,216 402,190").map(([x, z]) => ({ x, z, y: c.sea + 1, h: 10 + c.rnd() * 9, w: 11 + c.rnd() * 6, ry: c.rnd() * 6 })), look);
      // 정상으로 오르는 나무 계단과 사람들
      for (const p of c.data.k ?? []) {
        const P: P2[] = Array.from({ length: p.length / 2 }, (_, i): P2 => [p[i * 2] - c.off[0], p[i * 2 + 1] - c.off[1]]);
        if (P.length > 6) walkway(c, even(P, 5), 4, (x, z) => c.H(x, z) + 1.4, { floor: "#8a6a4c", rail: "#6b4c36", post: 6, high: 1.6, folk: 0.35 });
      }
    },
  });
};

// ───────── 한라산 백록담

const LAKE = pts("-60,-95 -30,-112 0,-108 28,-92 48,-60 52,-20 46,16 20,20 14,-12 -4,-34 -34,-52 -56,-72");
const baengnokdam: Scene = (night) => {
  const lake = toRing(LAKE);
  return slice(night, {
    area: "hallasan", dem: "baengnokdam", at: [33.3617, 126.5333], r: 470, top: 230, bare: "#85834a", grass: "#7d7f42", maxTrees: 3400, wood: 1, forest: (x, z) => { const r = Math.hypot(x + 60, z - 20); return lake(x, z) < -26 && fbm(x / 46 + 5, z / 46) + 0.12 * fbm(x / 9, z / 9) > mix(0.66, 0.5, sm(170, 240, r)); }, water: { deep: "#2c4a50", shallow: "#6b7f74", wave: 0.35 }, people: 0, cam: { yaw: 0.35, lift: 0.86, dist: 0.52, at: [-30, -20] },
    craggy: { color: "#84807a", unit: 5, moss: 0.35, layer: 0.2, crack: 0.5, lo: 0.6, hi: 0.8, n: 340 },
    sculpt: (x, z, e, raw) => {
      const q = lake(x, z), g = sm(0.6, 1.05, Math.hypot(raw(x + 12, z) - raw(x - 12, z), raw(x, z + 12) - raw(x, z - 12)) / 24);
      e += g * (17 * Math.pow(ridge(x / 24, z / 24), 1.6) + 7 * ridge(x / 9, z / 9) - 6) + 1.2 * fbm(x / 14, z / 14);
      return q > -34 ? mix(Math.min(e, 1841.5), e, sm(8, 34, -q)) : e;
    },
    extra: (c) => {
      const rk = rockMaterial("#8b8781", { unit: 2.4, moss: 0.2, crack: 0.3 }), rim = (x: number, z: number) => Math.hypot(x + 60, z - 20);
      for (const [x, z] of scatter(c, 420, (x, z) => { const g = steep(c, x, z); return g > 0.4 && g < 1.3 && lake(x, z) < -20 && fbm(x / 30, z / 30) > 0.45; }, 4)) boulder(c, rk, x, z, 1 + 3.4 * Math.pow(c.rnd(), 2), { flat: 0.9, detail: 1 });
      // 못 둘레: 마른 물가의 붉은 흙
      const red = c.kit.M("#8d6e55", undefined, { roughness: 1 }), P: P2[] = LAKE.map(([x, z]): P2 => [x, z]);
      for (const [w, off, m] of [[10, 3, red], [6, -1, c.kit.M("#75655a", undefined, { roughness: 1 })]] as const) ribbon(c, even([...P, P[0]], 5, 2), w, m, { off, lift: 0.3, step: 4 });
      // 테 안팎의 구상나무·눈향나무 덤불
      for (const t of c.spots.trees) {
        const pine = c.rnd() < 0.25 && rim(t[0], t[2]) > 170;
        t[4] = pine ? "pine" : "bush";
        t[3] = pine ? 4 + c.rnd() * 3 : 2.6 + c.rnd() * 2.6;
        t[1] -= 0.5;
      }
      clear(c, (x, z) => steep(c, x, z, 6) < 1.15);
      for (const p of c.data.k ?? []) {
        const Q: P2[] = Array.from({ length: p.length / 2 }, (_, i): P2 => [p[i * 2] - c.off[0], p[i * 2 + 1] - c.off[1]]);
        walkway(c, even(Q, 5, 1), 2.6, (x, z) => c.H(x, z) + 0.9, { floor: "#85694d", rail: "#6b4f3a", post: 7, high: 1.3, folk: 0.12 });
      }
    },
  });
};

// ───────── 대포 주상절리: 검은 육각 기둥이 층층이 선 바닷가 벼랑

const JC = toPath(pts("-217,-73 -198,-49 -176,-40 -165,-43 -158,-47 -146,-57 -125,-66 -117,-68 -106,-65 -103,-59 -104,-51 -107,-44 -105,-37 -99,-31 -85,-28 -82,-25 -80,-22 -79,-11 -75,4 -56,21 -50,19 -41,27 -27,25 -10,6 6,-7 20,-13 48,-15 74,-2 92,22 97,60 84,86 66,104 62,150"));
/** 벼랑 안쪽(+)·바다 쪽(-) 거리 */
const jc = (x: number, z: number) => { const q = JC(x, z); return -q.side * q.d; };
const jcTop = (x: number, z: number) => mix(18.5, 8, sm(20, 80, x)) + 2.5 * fbm(x / 26, z / 26);
const jusang: Scene = (night) => slice(night, {
  area: "jungmun", dem: "jusangjeolli", at: [33.237, 126.4262], r: 130, top: 42, water: { deep: "#0a5570", shallow: "#45b3ad", wave: 1.7 }, noBridge: true, bare: "#7f8a50", grass: "#6f8445", craggy: { color: "#57504a", unit: 1.8, moss: 0.2, crack: 0.5 }, tint: [["#4a443f", (x, z) => jc(x, z) < 3]], maxTrees: 900, wood: 2, park: ["pine", "pine", "bush", "leaf"], paint: () => ["#ded8cb", "#8d8f8c"], cam: { yaw: 0.42, lift: 0.46, dist: 0.38, at: [-46, 10] },
  edge: (x, z, e) => mix(0.9, Math.max(e, jcTop(x, z)), sm(1.2, 4.5, jc(x, z))),
  extra: (c) => {
    const S = c.sea;
    columns(c, {
      box: [-129, -90, 116, 129], size: 0.92, color: "#5a544f",
      top: (x, z) => {
        const q = c.d(x, z), k = jc(x, z), lo = q > 0 ? c.H(x, z) + 0.15 : -9;
        if (q < -8 || k > 3.4) return null;
        const n = fbm(x / 7 + 3, z / 7) * 9 - 4.5, j = fbm(x / 2.1, z / 2.1 + 9), T = jcTop(x, z), g = sm(-15, 1.5, k + n);
        return Math.max(lo, S - 0.7 + 0.5 * sm(-8, 0, q) + (T + 1) * (k > 0.5 ? 1 : Math.pow(Math.round(g * 8) / 8, 1.35) * (0.82 + 0.3 * fbm(x / 22, z / 22))) + j * (k > 0.5 ? 0.5 : 2) + 2.6 * sm(-6, 6, q) * fbm(x / 11, z / 11));
      },
    });
    shoreRocks(c, { per: 1, size: [0.7, 2.4], color: "#4d4640", band: [-12, 0] });
    foam(c, { band: 14 });
    clear(c, (x, z) => jc(x, z) > 7);
    // 벼랑 끝 전망 데크
    const L = contour((x, z) => jc(x, z) - 6, [-124, -100, 60, 90], 3).sort((a, b) => b.length - a.length)[0];
    if (L) walkway(c, even(L, 3, 5), 2.6, (x, z) => c.H(x, z) + 0.5, { floor: "#8b6a4c", rail: "#5f4432", folk: 0.16 });
    for (const [x, z] of [[-90, -66], [-78, -60], [-112, -84], [-52, -20], [-40, 4], [-20, -8]] as P2[]) if (jc(x, z) > 9) c.b.tree(x, c.H(x, z), z, 7 + c.rnd() * 3, "palm");
  },
});

// ───────── 천지연폭포: 숲에 싸인 22m 폭포와 짙푸른 못

const JY = { wall: pts("96,16 62,4 36,-9 20,-14 8,-20 -6,-33 -18,-41 -30,-47 -43,-51 -56,-51 -67,-43 -72,-30 -73,-12 -68,4 -58,17 -44,27"), river: pts("-45,-40 -46,-16 -28,6 -4,24 22,46 52,58 90,58 130,54"), up: pts("-43,-52 -42,-62 -46,-76 -40,-92 -44,-110") };
const JYT = 35.4;
const cheonjiyeon: Scene = (night) => {
  const basin = toRing([...JY.wall, ...pts("-26,38 -8,52 14,70 44,82 90,84 140,82 140,22 92,20 60,8 34,-6")]), river = toPath(JY.river), wall = toPath(JY.wall), up = toPath(JY.up), path = toPath(pts("12,4 24,18 44,31 74,38 104,38"));
  return slice(night, {
    area: "seogwipo", dem: "cheonjiyeon", at: [33.2465, 126.5551], r: 96, top: 46, forest: (x, z) => basin(x, z) < -1 || (basin(x, z) > 0 && path(x, z).d > 9), maxTrees: 1700, wood: 1.2, bare: "#8d8a72", grass: "#5b7638", water: { deep: "#153f38", shallow: "#4a7f6b", wave: 0.45 }, people: 0.3, cars: 0, cam: { yaw: 0.5, lift: 0.46, dist: 0.36, at: [-36, -22] },
    craggy: { color: "#8c8272", unit: 2.2, moss: 0.5, crack: 0.45, lo: 0.5, hi: 0.75 }, tall: () => 0,
    sculpt: (x, z, e) => {
      const s = basin(x, z), f = mix(14, 11.5, sm(0.1, 0.8, river(x, z).s)), w = wall(x, z).d < 8;
      if (s > 0) return f + 0.4 + 0.8 * sm(3, 12, river(x, z).d - 14);
      const h = mix(f + 1, Math.max(e, 30, JYT + 1.6 * fbm(x / 9, z / 9) - 6 * sm(8, 40, wall(x, z).d) - 9 * sm(20, 90, x)), sm(0, w ? 4 : 24, -s)), u = up(x, z).d;
      return u < 9 && s < -1 ? mix(JYT - 0.9, h, sm(4, 9, u)) : h;
    },
    extra: (c) => {
      const y0 = c.H(-46, -30), oy = c.H(-46, -76) + 0.9 - JYT, yt = JYT + oy, look = { color: "#8f8576", unit: 2, moss: 0.45, crack: 0.5 };
      // 폭포 둘레의 바위 벼랑: 폭포 밑은 움푹 파임
      face(c, even(JY.wall, 2, 3), -1, 6, 4, { ...look, col: 2.6, amp: 1.7, hollow: (t) => 3 * sm(0.52, 0.6, t) * sm(0.8, 0.74, t), step: 1 });
      cascade(c, { at: [-42, -49.5], dir: [0.1, 1], y1: yt, y0, strands: [[3.6, 5], [-1.6, 3], [-6.2, 4.6]], out: 2.6, mist: 100, pool: 15 });
      cascade(c, { at: [-62, -45.5], dir: [0.55, 0.8], y1: yt - 1.5, y0, strands: [[0, 1.8]], out: 1.8, mist: 18, pool: 5 });
      ribbon(c, JY.up, 11, c.kit.M(c.night ? "#1d3835" : "#6f938a", undefined, { roughness: 0.1 }), { y: () => yt - 0.25, thick: 0.3 });
      // 못가 바위와 전망 마당
      const rk = rockMaterial("#8d8578", { unit: 1.4, moss: 0.25, crack: 0.3 }), dark = rockMaterial("#5b544c", { unit: 1.2, moss: 0.3 });
      for (const [x, z] of scatter(c, 150, (x, z) => c.d(x, z) > -3 && c.d(x, z) < 2.4 && x < 60, 1.5)) boulder(c, c.rnd() < 0.5 ? rk : dark, x, z, 0.5 + c.rnd() * c.rnd() * 2.6, { flat: 0.7, y: y0 });
      for (const [x, z] of scatter(c, 34, (x, z) => Math.hypot(x + 43, z + 44) < 15 && c.d(x, z) > -5, 1.6)) boulder(c, dark, x, z, 0.8 + c.rnd() * 1.8, { y: y0 });
      const J = jig(c, 12, 2, -1.1), pave = c.kit.M("#a8a091", undefined, { roughness: 0.95 });
      J.geo(new THREE.CylinderGeometry(12, 12, 0.5, 40).scale(1, 1, 0.75), pave, 0, 0, 0);
      boulder(c, rk, 3, -8, 1.7, { flat: 1.9, sink: 0.6, detail: 4 });
      for (let i = 0; i < 7; i++) haru(c, 18 + i * 1.9, c.H(18 + i * 1.9, -6 + i * 1.5), -6 + i * 1.5, 1.9, -0.9);
      for (let i = 0; i < 24; i++) c.b.folk(3 + c.rnd() * 18, J.y + 0.27, -5 + c.rnd() * 14, 3.6 + c.rnd());
      // 물가 산책길
      const P = even(pts("12,4 24,18 44,31 74,38 104,38"), 3, 3);
      ribbon(c, P, 4.6, pave, { lift: 0.14 });
      for (let i = 0; i < P.length; i += 2) c.b.folk(P[i][0] + c.rnd() * 2 - 1, c.H(...P[i]) + 0.14, P[i][1] + c.rnd() * 2 - 1, c.rnd() * 6);
      clear(c, (x, z) => c.d(x, z) > 1.5 && Math.hypot(x - 12, z - 2) > 14 && path(x, z).d > 4 && up(x, z).d > 6.5 && !(wall(x, z).d < 3) && !(x < 14 && z < 6 && x > -30 && basin(x, z) > 0));
      for (const t of c.spots.trees) if (basin(t[0], t[2]) > 0) t[3] *= 0.8;
      for (const [x, z] of scatter(c, 180, (x, z) => { const s = basin(x, z); return ((s < 0 && wall(x, z).d > 2.6 && wall(x, z).d < 9) || (s > 0 && c.d(x, z) > 2 && c.d(x, z) < 8 && x < 0)) && up(x, z).d > 7; }, 2)) c.b.tree(x, c.H(x, z) - 0.3, z, 1.6 + c.rnd() * 2.6, "bush");
    },
  });
};

// ───────── 정방폭포: 바다로 바로 떨어지는 23m 폭포, 기둥 결 벼랑과 큰 자갈밭

const JB = pts("-150,36 -126,34 -96,24 -76,14 -68,2 -65,-14 -66,-32 -66,-46 -60,-53 -51,-54 -44,-48 -39,-40 -28,-39 -14,-42 8,-40 34,-36 62,-26 86,-10 114,12 150,30");
const JBP = toPath(pts("-56,-48 -52,-34 -44,-16 -34,4")), toPathJ = (x: number, z: number) => JBP(x, z).d;
const JBU = pts("-56,-53 -57,-62 -62,-76 -58,-92 -62,-110");
const jeongbang: Scene = (night) => {
  const cliff = toPath(JB), up = toPath(JBU);
  return slice(night, {
    area: "seogwipo", dem: "jeongbang", at: [33.2446, 126.572], r: 105, top: 42, water: { ...JEJU, wave: 1.5 }, noBridge: true, craggy: { color: "#a1937f", unit: 2.2, moss: 0.3, crack: 0.45 }, tint: [["#8f8576", (x, z) => cliff(x, z).side > 0]], bare: "#7f8a55", grass: "#66803f", paint: () => ["#e6dfd0", "#7f8a86"], forest: (x, z) => cliff(x, z).side < 0 && cliff(x, z).d > 2 && cliff(x, z).d < 40, maxTrees: 1100, wood: 1.6, cam: { yaw: 0.3, lift: 0.4, dist: 0.36, at: [-36, -22] },
    sculpt: (x, z, e) => {
      const { d, side } = cliff(x, z);
      if (side > 0) return Math.min(e, 1.2 + 1.9 * sm(26, 2, d));
      const h = mix(3, Math.max(e, 25 - 5 * sm(20, 90, x)), sm(-2, 4, d)), u = up(x, z).d;
      return u < 8 ? mix(23.6, h, sm(3.6, 8, u)) : h;
    },
    extra: (c) => {
      face(c, even(JB, 2, 2), 1, 6, 5, { color: "#a1937f", unit: 2.4, moss: 0.3, crack: 0.5, col: 3, amp: 1.4, step: 1.1, hollow: (t) => 1.8 * sm(0.36, 0.41, t) * sm(0.52, 0.47, t) });
      const yt = c.H(-62, -76) + 0.8, y0 = c.sea + 0.3;
      cascade(c, { at: [-55.5, -51.6], dir: [0.16, 1], y1: yt, y0, strands: [[-3.8, 3.4], [0, 4.2], [3.6, 2.8]], out: 2.4, mist: 110, pool: 15 });
      ribbon(c, JBU, 9, c.kit.M(c.night ? "#22403f" : "#7c9f9a", undefined, { roughness: 0.1 }), { y: () => yt - 0.25, thick: 0.3 });
      // 큰 자갈·바위밭
      const rk = rockMaterial("#a89d8e", { unit: 1.5, moss: 0.05, crack: 0.25, wet: c.sea + 0.6 }), rk2 = rockMaterial("#8b8176", { unit: 1.3, moss: 0.05, wet: c.sea + 0.6 });
      const beach = (x: number, z: number) => cliff(x, z).side > 0 && cliff(x, z).d > 1 && c.d(x, z) > -9 && toPathJ(x, z) > 7.5 && x > -64;
      for (const [x, z] of scatter(c, 560, beach, 1.5)) boulder(c, c.rnd() < 0.6 ? rk : rk2, x, z, 0.7 + 2.5 * Math.pow(c.rnd(), 2.2), { flat: 0.68, y: Math.max(c.sea - 0.2, c.H(x, z)), detail: 2 });
      shoreRocks(c, { per: 1.2, size: [0.8, 3.4], color: "#7d7368", band: [-8, 1], ok: (x) => x < -56 || x > 70 });
      for (const [x, z] of scatter(c, 20, (x, z) => beach(x, z) && x > -30 && x < 40 && c.d(x, z) > 3, 2.5)) c.b.folk(x, c.H(x, z) + 1.3, z, Math.atan2(-55 - x, -50 - z));
      // 매표소에서 내려오는 돌계단
      const S = pts("70,-34 62,-28 52,-28 44,-24 30,-22 18,-22"), D = toPath(S);
      walkway(c, S, 2.2, (x, z) => mix(c.H(72, -38), c.H(18, -22) + 1, sm(0, 1, D(x, z).s)) + 0.2, { floor: "#8d8577", rail: "#7b4a35", legs: 6, folk: 0.2 });
      clear(c, (x, z) => cliff(x, z).side < 0 && cliff(x, z).d > 3 && up(x, z).d > 6.5);
      foam(c, { band: 11 });
    },
  });
};

// ───────── 천제연폭포: 깊은 골짜기, 에메랄드빛 못, 칠선녀 다리(선임교)

const CJ = { c: pts("95,-157 80,-132 62,-102 38,-72 14,-46 -12,-20 -28,10 -34,40 -36,76 -34,112 -20,165"), h: [58, 57.5, 57, 56.6, 41, 39, 36, 33, 31, 29, 25], w: [25, 11, 10, 11, 27, 16, 14, 14, 14, 14, 14] };
const cheonjeyeon: Scene = (night) => {
  const P = toPath(CJ.c), cum = [0];
  CJ.c.slice(1).forEach(([x, z], i) => cum.push(cum[i] + Math.hypot(x - CJ.c[i][0], z - CJ.c[i][1])));
  const at = (T: number[], s: number) => {
    const L = s * cum[cum.length - 1];
    let i = 0;
    while (i < T.length - 2 && cum[i + 1] < L) i++;
    return mix(T[i], T[i + 1], (L - cum[i]) / (cum[i + 1] - cum[i]));
  };
  // 폭포 턱: 못 가장자리에서 뚝 떨어짐
  const floor = (x: number, z: number, s: number) => (Math.hypot(x - 12, z + 45) < 34 ? 41 : at(CJ.h, s));
  return slice(night, {
    area: "jungmun", dem: "cheonjeyeon", at: [33.2523, 126.4172], r: 138, top: 74, forest: (x, z) => x < 46 || z < -60, maxTrees: 2600, wood: 1.1, craggy: { color: "#857c6d", unit: 2.2, moss: 0.5, crack: 0.45, lo: 0.42, hi: 0.66 }, paint: () => ["#dcd6ca", "#8a8f8c"], bare: "#7f8850", grass: "#5f7b3b", water: { deep: "#0c4f57", shallow: "#2f9a98", wave: 0.5 }, park: ["leaf", "leaf", "pine", "palm"], people: 0.6, cam: { yaw: -0.42, lift: 0.84, dist: 0.4, at: [8, -18] },
    sculpt: (x, z, e) => {
      const q = P(x, z), w = at(CJ.w, q.s);
      return mix(floor(x, z, q.s), Math.max(e, 70), sm(w * 0.7, w + 15, q.d));
    },
    extra: (c) => {
      const look = { color: "#8a8172", unit: 2.4, moss: 0.45, crack: 0.5, col: 2.4, amp: 1.5, step: 1.1 }, dark = rockMaterial("#726a5f", { unit: 1.4, moss: 0.3 }), rk = rockMaterial("#a39a8b", { unit: 1.5, moss: 0.15 });
      stream(c, [[-6, -27], ...CJ.c.slice(6)], 6, { bed: "#8d8576", rock: rk, rocks: 1.8, size: [0.5, 2.6], bedW: 2.6, water: c.night ? "#1d3d3d" : "#3b6f69" });
      stream(c, CJ.c.slice(0, 4), 5, { bed: "#8d8576", rock: rk, rocks: 1.4, size: [0.5, 2], bedW: 2.2, water: c.night ? "#1d3d3d" : "#3b6f69" });
      // 못 둘레의 병풍 벼랑과 폭포
      const arc = (x: number, z: number, r: number, a0: number, a1: number): P2[] => Array.from({ length: 22 }, (_, i): P2 => [x + Math.cos(a0 + ((a1 - a0) * i) / 21) * r, z + Math.sin(a0 + ((a1 - a0) * i) / 21) * r]);
      for (const [x, z, r, a0, a1, h] of [[12, -44, 33, -2.7, 0.75, 27], [94, -156, 27, -2.6, 0.9, 20]] as const) {
        const A = arc(x, z, r, a0, a1), y0 = c.H(x, z);
        rockWall(c, A, () => y0 - 0.6, (px, pz) => Math.min(y0 + h, Math.max(y0 + 12, c.H(x + (px - x) * 1.35, z + (pz - z) * 1.35))), { ...look, out: 1 });
      }
      const yp = c.H(12, -44);
      cascade(c, { at: [33.5, -66.5], dir: [-0.7, 0.72], y1: yp + 15.8, y0: yp, strands: [[-5.4, 3], [-1.2, 4.6], [3.4, 3.8], [7.4, 2]], out: 2.6, mist: 110, pool: 15 });
      clear(c, (x, z) => Math.hypot(x - 12, z + 44) > 35 && Math.hypot(x - 94, z + 156) > 29 && P(x, z).d > 10 && Math.hypot(x - 35, z + 68) > 8);
      for (const [x, z] of scatter(c, 70, (x, z) => c.d(x, z) > -2 && c.d(x, z) < 5 && z > -90, 1.8)) boulder(c, c.rnd() < 0.5 ? dark : rk, x, z, 0.6 + c.rnd() * 1.8, { flat: 0.6 });
      seonim(c, [-101, 74], [38, 70]);
      // 천제루: 다리 건너 언덕 위 2층 누각
      temple(c, -118, 34, -0.35);
    },
  });
};
/** 선임교: 무지개처럼 솟은 흰 아치 다리, 옆구리마다 날아오르는 칠선녀 */
function seonim(c: SliceCtx, a: P2, e: P2) {
  const { b, kit } = c, w = kit.M("#eef0ea", undefined, { roughness: 0.55 }), st = kit.M("#d5d2c8", undefined, { roughness: 0.85 }), ya = c.H(...a), ye = c.H(...e), L = Math.hypot(e[0] - a[0], e[1] - a[1]), ux = (e[0] - a[0]) / L, uz = (e[1] - a[1]) / L, nx = -uz, nz = ux, ry = -Math.atan2(uz, ux);
  const deck = (t: number) => mix(ya, ye, t) + 1.2 + 8.5 * 4 * t * (1 - t), rib = (t: number) => mix(ya, ye, t) - 13 + 17.5 * 4 * t * (1 - t);
  const at = (t: number, s: number, y: number) => V(a[0] + ux * L * t + nx * s, y, a[1] + uz * L * t + nz * s), N = 44;
  const bar = (p: THREE.Vector3, q: THREE.Vector3, wd: number, h: number, m: THREE.Material) => {
    const d = q.clone().sub(p), l = d.length(), g = new THREE.BoxGeometry(wd, h, l), o = new THREE.Matrix4().lookAt(q, p, V(0, 1, 0)).setPosition(p.clone().add(q).multiplyScalar(0.5));
    b.add(g.applyMatrix4(o), m);
  };
  for (let i = 0; i < N; i++) {
    const t = i / N, u = (i + 1) / N;
    bar(at(t, 0, deck(t) - 0.35), at(u, 0, deck(u) - 0.35), 5, 0.7, st);
    for (const s of [-2.4, 2.4]) {
      bar(at(t, s, deck(t) + 1.05), at(u, s, deck(u) + 1.05), 0.26, 0.2, st);
      bar(at(t, s, deck(t) + 0.35), at(u, s, deck(u) + 0.35), 0.16, 0.5, st);
      const p = at(t, s, deck(t));
      b.box(0.3, 1.3, 0.3, st, p.x, p.y, p.z, ry);
      if (i % 3 === 0) {
        // 돌등
        b.box(0.5, 0.18, 0.5, st, p.x, p.y + 1.3, p.z, ry);
        b.box(0.36, 0.42, 0.36, c.night ? kit.M("#ffd890", undefined, { emissive: new THREE.Color("#ffc870"), emissiveIntensity: 0.9 }) : st, p.x, p.y + 1.48, p.z, ry);
        b.add(new THREE.ConeGeometry(0.52, 0.36, 4).rotateY(ry + Math.PI / 4).translate(p.x, p.y + 2.08, p.z), st);
      }
      bar(at(t, s, rib(t)), at(u, s, rib(u)), 0.7, 1.5, w);
      if (i % 2 === 0) {
        const lo = rib(t), hi = deck(t) - 0.7;
        if (hi - lo > 0.6) bar(at(t, s, lo), at(t, s, hi).add(V(0, 0, 0.001)), 0.32, 0.32, w);
      }
    }
    if (i % 2 === 0) bar(at(t, -2.4, rib(t)), at(t, 2.4, rib(t)), 0.35, 0.35, w);
    if (i % 4 === 1) b.folk(at(t, (c.rnd() - 0.5) * 3, 0).x, deck(t) + 0.02, at(t, (c.rnd() - 0.5) * 3, 0).z, ry + (c.rnd() < 0.5 ? 1.57 : -1.57));
  }
  // 옆구리의 선녀 부조 (한쪽에 일곱): 몸 + 뒤로 길게 날리는 옷자락
  for (const s of [-2.95, 2.95]) for (let k = 0; k < 7; k++) {
    const t = 0.2 + k * 0.1, y = (deck(t) + rib(t)) / 2 + 0.4, F = new THREE.Shape();
    F.moveTo(0, -1.2);
    F.bezierCurveTo(1, -0.7, 1.2, 0.4, 0.5, 1.2);
    F.bezierCurveTo(-0.6, 1, -1.4, 0.3, -5.2, 1.3);
    F.bezierCurveTo(-3.6, -0.1, -2, -0.5, -4.4, -1.5);
    F.bezierCurveTo(-2.4, -1.5, -1, -1.7, 0, -1.2);
    const p = at(t, s, y), hd = at(t, s, y), body = new THREE.ExtrudeGeometry(F, { depth: 0.3, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.15).rotateZ(0.15).rotateY(ry);
    b.add(body.translate(p.x, p.y, p.z), w);
    b.add(new THREE.SphereGeometry(0.42, 14, 10).translate(hd.x + ux * 0.75, hd.y + 1.75, hd.z + uz * 0.75), w);
    b.add(new THREE.CapsuleGeometry(0.13, 1.5, 4, 8).rotateZ(-0.9).rotateY(ry).translate(p.x + ux * 1.4, p.y + 1.1, p.z + uz * 1.4), w);
  }
  for (const [q, y] of [[a, ya], [e, ye]] as const) b.box(6, 9, 9, st, q[0], y - 8, q[1], ry);
}
/** 2층 누각 (천제루) */
function temple(c: SliceCtx, x: number, z: number, ry: number) {
  const J = jig(c, x, z, ry), { kit } = c, red = kit.M("#8c3427", undefined, { roughness: 0.7 }), gr = kit.M("#2f6f62", undefined, { roughness: 0.7 }), st = kit.M("#b5ada0", undefined, { roughness: 0.9 }), til = kit.M("#2f6e60", undefined, { roughness: 0.55 });
  J.box(18, 3, 14, st, 0, -1.6, 0);
  const hip = (w: number, d: number, h: number, y: number) => {
    const g = new THREE.CylinderGeometry(0.42, 1, h, 4, 5).rotateY(Math.PI / 4), p = g.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const t = 0.5 - p.getY(i) / h, k = 1 + 0.18 * (t * t - t);
      const px = p.getX(i) * Math.SQRT2, pz = p.getZ(i) * Math.SQRT2, corner = Math.min(1, Math.abs(px * pz) / (t * 0.58 + 0.42) ** 2);
      p.setXYZ(i, px * (w / 2) * k, p.getY(i) + 0.9 * corner * t * t, pz * (d / 2) * k);
    }
    g.computeVertexNormals();
    J.geo(g, til, 0, y + h / 2, 0);
  };
  for (const [y, w, d, h] of [[1.4, 13, 9.4, 3.8], [6.6, 11.4, 8, 3]] as const) {
    for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) if (i % 4 === 0 || k % 3 === 0) J.geo(new THREE.CylinderGeometry(0.24, 0.26, h, 10), red, (i / 4 - 0.5) * w, y + h / 2, (k / 3 - 0.5) * d);
    J.box(w + 0.8, 0.8, d + 0.8, gr, 0, y + h - 0.4, 0);
    J.box(w + 1.4, 0.35, d + 1.4, red, 0, y - 0.35, 0);
    for (const s of [-1, 1]) {
      J.box(w + 1.2, 0.9, 0.1, red, 0, y, (s * (d + 1.2)) / 2);
      J.box(0.1, 0.9, d + 1.2, red, (s * (w + 1.2)) / 2, y, 0);
    }
    hip(w + 5, d + 5, y > 5 ? 3.6 : 1.7, y + h + 0.3);
  }
  J.box(7.6, 0.7, 0.6, kit.M("#33373a"), 0, 13.4, 0);
}

// ───────── 섭지코지: 붉은오름과 등대, 선돌, 풀밭 언덕

const HILL: P2 = [44, -78], STACK: P2 = [101, -58];
const seopjikoji: Scene = (night) => slice(night, {
  area: "seopjikoji", dem: "seopjikoji", at: [33.42545, 126.93175], r: 170, top: 48, water: { ...JEJU, wave: 1.4 }, craggy: { color: "#5d4a40", unit: 2.2, moss: 0.25, layer: 0.3, crack: 0.5 }, tint: [["#4d4640", (_x, _z, q) => q < 6]], bare: "#80874a", grass: "#74863f", maxTrees: 420, wood: 0.5, park: ["bush", "bush", "bush", "pine"], cars: 0.4, paint: (_x, _z, a) => (a > 500 ? ["#b9bdbb", "#6f7674"] : ["#e2ddd0", "#8b8f8d"]), cam: { yaw: 0.5, lift: 0.42, dist: 0.36, at: [34, -40] },
  sculpt: (x, z, e) => {
    const q = Math.hypot((x - HILL[0]) * 0.86, z - HILL[1]);
    return Math.max(e, 33 * Math.pow(sm(56, 0, q), 0.85) + 4 * fbm(x / 16, z / 16) * sm(56, 30, q));
  },
  edge: (x, z, e, q) => mix(0.6 + 1.6 * ridge(x / 7, z / 7), Math.max(e, 9 + 3 * fbm(x / 20, z / 20)), sm(4, 11, q + 7 * (fbm(x / 15, z / 15) - 0.5))),
  extra: (c) => {
    shoreRocks(c, { per: 1.5, size: [0.7, 3.4], color: "#3f3a36", band: [-10, 4] });
    foam(c, { band: 11 });
    // 선돌: 바다에서 솟은 뾰족한 바위와 곁바위들
    const m = rockMaterial("#4c443d", { unit: 1.6, moss: 0.1, crack: 0.5, wet: c.sea + 2 }), sd = puffed(pts("-6,-2 -5,3 -3.6,7 -3,12 -1.4,15.5 0.6,17 1.8,14 2.6,9 4,4.5 5.6,1 6.6,-2"), { thick: 3, rough: 1, step: 0.35, jag: 0.35, m, seed: 3 });
    sd.position.set(STACK[0], c.sea, STACK[1]);
    sd.rotation.y = 0.6;
    c.g.add(sd);
    spires(c, [[-7, 4, 8, 4.4], [-10, 8, 5, 5], [6, 4, 7, 4], [10, 9, 4.5, 5], [13, -5, 5, 4.4], [22, 4, 3.6, 4], [-14, 16, 3, 4], [30, 14, 3, 3.4], [18, 20, 2.6, 4]].map(([x, z, h, w]) => ({ x: STACK[0] + x, z: STACK[1] + z, y: c.sea, h, w, ry: x })), { color: "#4c443d", unit: 1.6, moss: 0.05 });
    // 방두포등대와 나무 계단
    const y = c.H(...HILL);
    lighthouse(c, HILL[0], y, HILL[1], 6.4, 1.5, { body: "#f4f5f2" });
    c.b.box(6, 0.5, 6, c.kit.M("#d9d5cb"), HILL[0], y - 0.3, HILL[1], 0.4);
    const S = even(pts("-14,-34 -4,-46 8,-54 20,-62 32,-70 41,-76"), 2, 3);
    walkway(c, S, 2.2, (x, z) => c.H(x, z) + 0.35, { floor: "#8a6b4e", rail: "#5f4331", folk: 0.2 });
    // 벼랑을 따라가는 돌길과 나무 울타리
    const W = contour((x, z) => c.d(x, z) - 17, [-60, -160, 100, 120], 3).sort((a, b) => b.length - a.length)[0];
    if (W) walkway(c, even(W, 3, 6).filter(([x, z]) => Math.hypot(x - HILL[0], z - HILL[1]) > 34), 3, (x, z) => c.H(x, z) + 0.22, { floor: "#9c968b", rail: "#5d4433", high: 1.1, folk: 0.16, post: 2.4 });
    house(c, -52, 34);
    // 유채밭
    rows(c, pts("-20,-6 14,-14 26,6 22,34 -4,44 -26,24"), { ry: 0.5, gap: 1.25, w: 1.2, h: 1, colors: ["#e6c21f", "#f0d23a", "#d9bb24", "#a9b43a"], jag: 0.5, ok: (x, z) => c.what(x, z) !== 5 && c.d(x, z) > 22 });
    clear(c, (x, z) => steep(c, x, z) < 0.8 && c.d(x, z) > 12 && Math.hypot(x + 52, z - 34) > 20 && !(x > -28 && x < 28 && z > -16 && z < 46));
    for (const [x, z] of scatter(c, 260, (x, z) => c.d(x, z) > 12 && c.what(x, z) === 4 && fbm(x / 24, z / 24) > 0.52, 3)) c.b.tree(x, c.H(x, z), z, 0.9 + c.rnd() * 1.2, "bush");
  },
});
/** 바닷가 언덕의 흰 예배당 모양 집 (비늘 지붕, 네모 종탑) */
function house(c: SliceCtx, x: number, z: number) {
  const J = jig(c, x, z, 0.35), { kit } = c, w = kit.M("#e6dfd2", undefined, { roughness: 0.85 }), rf = kit.M("#b9aca0", undefined, { roughness: 0.8 }), dk = kit.M("#4a5258", undefined, { roughness: 0.4 }), st = kit.M("#8f857a", undefined, { roughness: 0.95 });
  J.box(26, 1.6, 15, st, 0, -1.2, 0);
  const wing = (px: number, pz: number, L: number, D: number, h: number, a: number) => {
    const S = new THREE.Shape(pts(`${-D / 2},0 ${D / 2},0 ${D / 2},${h} 0,${h + D * 0.42} ${-D / 2},${h}`).map(([u, v]) => new THREE.Vector2(u, v)));
    J.geo(new THREE.ExtrudeGeometry(S, { depth: L, bevelEnabled: false }).translate(0, 0, -L / 2).rotateY(a), w, px, 0, pz);
    for (const s of [-1, 1]) {
      const l = Math.hypot(D / 2 + 0.5, D * 0.42 + 0.42), g = new THREE.BoxGeometry(l, 0.22, L + 0.8).rotateZ(-s * Math.atan2(D * 0.42, D / 2)).translate((s * (D / 2 + 0.4)) / 2, h + D * 0.21 + 0.1, 0);
      J.geo(g.rotateY(a), rf, px, 0, pz);
      for (let k = 0; k < Math.floor(L / 2.4); k++) {
        const u = -L / 2 + 1.4 + k * 2.4, q = new THREE.BoxGeometry(0.1, 1.7, 0.9).translate(s * (D / 2 + 0.03), h * 0.52, u);
        J.geo(q.rotateY(a), dk, px, 0, pz);
      }
    }
  };
  wing(-6, 0, 13, 7.4, 4.2, Math.PI / 2);
  wing(8, 1, 11, 6.6, 3.8, Math.PI / 2);
  wing(-6.5, 4.4, 5, 5.4, 4, 0);
  J.box(4, 9.6, 4, w, 1.6, 0, 0);
  J.box(4.7, 0.4, 4.7, rf, 1.6, 9.6, 0);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    J.geo(new THREE.BoxGeometry(1, 1.8, 0.1).translate(0, 0, 2.03).rotateY(a), dk, 1.6, 7.6, 0);
  }
  J.geo(new THREE.CylinderGeometry(1.5, 1.7, 2, 8), w, 1.6, 11, 0);
  J.geo(new THREE.ConeGeometry(2.2, 3, 8), rf, 1.6, 13.5, 0);
  J.geo(new THREE.SphereGeometry(0.3, 10, 8), w, 1.6, 15.1, 0);
}

// ───────── 용머리해안: 물결처럼 쌓인 응회암 벼랑과 물가 너럭바위 길

const yongmeori: Scene = (night) => slice(night, {
  area: "sanbang", dem: "yongmeori", at: [33.2322, 126.3146], r: 165, top: 62, water: { ...JEJU, wave: 1.3 }, noBridge: true, tint: [["#8a7350", (_x, z, q) => q < 12 && z > -80]], craggy: { color: "#a58b64", unit: 1.1, moss: 0.1, layer: 1, crack: 0.15, lo: 0.62, hi: 0.84 }, paint: () => ["#e2dccf", "#8c8f8c"], bare: "#838550", grass: "#738243", maxTrees: 700, wood: 0.7, park: ["bush", "bush", "pine"], cars: 0.4, cam: { yaw: 0.6, lift: 0.36, dist: 0.32, at: [12, 34] },
  sculpt: (x, z, e) => {
    // 산방산 쪽에서 바다로 숙이는 용머리: 등마루 + 어깨
    const u = (x - 6 - 0.16 * z) / 58, q = Math.hypot(u, z > 0 ? z / 112 : z / 74), w = sm(1.2, 0.1, q);
    return Math.max(e, 42 * Math.pow(w, 0.8) * (0.82 + 0.36 * fbm(x / 40, z / 40)) + 5 * ridge(x / 26, z / 26) * w);
  },
  edge: (x, z, e, q) => {
    if (z < -86) return e;
    // 층층이 물러나는 응회암 벼랑: 물결 모양 골 + 가로 턱
    const g = q + 8 * (fbm(x / 17, z / 17) - 0.5) + 3 * (ridge(x / 9, z / 9) - 0.4), t = sm(9, 17, g), T = Math.max(e, 19 + 8 * fbm(x / 26, z / 26)) * sm(-86, -46, z) + e * (1 - sm(-86, -46, z));
    return mix(1.4 + 0.8 * fbm(x / 6, z / 6), T, t) + 1.3 * Math.sin(t * 15 + 2 * fbm(x / 20, z / 20)) * sm(0.03, 0.2, t) * sm(1, 0.85, t);
  },
  extra: (c) => {
    const L = contour((x, z) => c.H(x, z) - c.sea - 7, [-130, -84, 130, 160], 2).filter((l) => l.length > 30);
    for (const l of L) rockWall(c, even(l, 1.8, 2), (x, z, _t, nx, nz) => Math.min(c.H(x, z), c.H(x + nx * 5, z + nz * 5)) - 0.8, (x, z, _t, nx, nz) => Math.max(c.H(x, z), c.H(x - nx * 5, z - nz * 5)) - 1.5, { out: -1, color: "#b0956b", unit: 0.8, moss: 0, layer: 1.2, crack: 0.1, shelf: 1.3, amp: 1.7, lean: 2.2, step: 0.8, hollow: (t) => 1.6 * ridge(t * 14, 3) });
    // 너럭바위 위 낮은 턱과 물웅덩이
    const m = rockMaterial("#8c7553", { unit: 1.4, moss: 0, layer: 0.9, crack: 0.2, wet: c.sea + 0.9 });
    for (const [x, z] of scatter(c, 170, (x, z) => z > -70 && c.d(x, z) > -4 && c.d(x, z) < 8, 4)) boulder(c, m, x, z, 2 + c.rnd() * 3.4, { flat: 0.2, y: Math.max(c.sea, c.H(x, z)) - 0.2, detail: 3 });
    shoreRocks(c, { per: 0.9, size: [0.7, 2.6], color: "#5a4d3c", band: [-9, 1] });
    foam(c, { band: 11 });
    for (const [x, z] of scatter(c, 46, (x, z) => z > -70 && c.d(x, z) > 2.5 && c.d(x, z) < 7, 3)) c.b.folk(x, c.H(x, z) + 0.15, z, c.rnd() * 6);
    clear(c, (x, z) => c.d(x, z) > 18 && steep(c, x, z) < 1);
    for (const [x, z] of scatter(c, 420, (x, z) => c.d(x, z) > 17 && z > -80 && fbm(x / 18, z / 18) > 0.44 && steep(c, x, z) < 1.2, 2.6)) c.b.tree(x, c.H(x, z), z, 1 + c.rnd() * 1.7, "bush");
  },
});

// ───────── 쇠소깍: 솔숲 벼랑 사이 짙푸른 물, 검은 모래

const BAR = pts("10,-14 28,-24 50,-26 72,-14 78,2 66,18 44,32 26,46 4,66 -22,84 -44,88 -30,64 -4,38 6,12");
const RIVER = pts("-44,-225 -40,-190 -42,-150 -40,-114 -28,-85 -16,-55 6,-30 40,-18 82,2");
const soesokkak: Scene = (night) => {
  const near = toPath(RIVER), bar = toRing(BAR);
  return slice(night, {
    area: "soesokkak", dem: "soesokkak", at: [33.2523, 126.6235], r: 128, top: 26, water: { deep: "#083a45", shallow: "#1f7a72", wave: 0.8 }, craggy: { color: "#aaa091", unit: 1.8, moss: 0.35, crack: 0.45, lo: 0.55, hi: 0.78 }, paint: () => ["#e5dfd2", "#7f8d93"], bare: "#80865a", grass: "#66803f", forest: (x, z) => z < -4 && near(x, z).d < 50, maxTrees: 1500, cars: 0.5, cam: { yaw: 0.3, lift: 0.62, dist: 0.33, at: [-10, -42] },
    edge: (x, z, e, q) => mix(e, mix(0.8, Math.max(e, 9 + 2.4 * fbm(x / 14, z / 14)), sm(0.6, 6, q + 3 * (fbm(x / 8, z / 8) - 0.5))), sm(14, -4, z)),
    extra: (c) => {
      for (const l of contour((x, z) => c.d(x, z) - 3.4, [-126, -126, 126, 2], 2.5).filter((l) => l.length > 12)) face(c, even(l, 1.8, 3), -1, 6, 5, { color: "#b0a798", unit: 1.8, moss: 0.3, crack: 0.45, amp: 1.7, lean: 1.6, step: 0.95 });
      shoreRocks(c, { per: 1.3, size: [0.7, 3], color: "#a89f91", band: [-3.5, 1.5], ok: (_x, z) => z < 0 });
      foam(c, { band: 10, ok: (x, z) => z > 0 && bar(x, z) < 1 });
      // 물 위로 기운 솔숲
      for (const [x, z] of scatter(c, 170, (x, z) => z < -2 && c.d(x, z) > 5.5 && c.d(x, z) < 15, 3.4)) c.b.tree(x, c.H(x, z) - 0.2, z, 8 + c.rnd() * 5, c.rnd() < 0.6 ? "pine" : "leaf");
      sandbar(c, bar);
      // 산책 데크 (서쪽 벼랑 위)
      const W = contour((x, z) => c.d(x, z) - 8, [-126, -120, 20, 8], 2.5).filter((l) => l.some(([x, z]) => x < -20 && z > -80)).sort((a, b) => b.length - a.length)[0];
      if (W) walkway(c, even(W, 3, 6), 2.2, (x, z) => c.H(x, z) + 0.5, { floor: "#7b5a42", rail: "#4b3428", folk: 0.14 });
      // 테우(뗏목)와 나무배들
      const y = c.sea + 0.05, wood = c.kit.M("#8d6b45", undefined, { roughness: 0.85 }), raft = own(c, (b) => {
        for (let i = 0; i < 11; i++) b.add(new THREE.CylinderGeometry(0.24, 0.26, 8.4 - Math.abs(i - 5) * 0.12, 9).rotateX(Math.PI / 2).translate((i - 5) * 0.46, 0.12, 0), wood);
        b.box(4.6, 0.16, 6.4, c.kit.M("#a98758"), 0, 0.4, 0);
        for (const s of [-1, 1]) {
          b.box(0.4, 0.5, 5.6, wood, s * 1.9, 0.5, 0);
          for (const k of [-1, 1]) b.box(0.09, 2.6, 0.09, wood, s * 2, 0.5, k * 2.6);
        }
        b.add(new THREE.CylinderGeometry(3.1, 3.1, 5.8, 16, 1, true, -0.75, 1.5).rotateX(Math.PI / 2).rotateZ(Math.PI / 2 - Math.PI / 2).translate(0, 0.9, 0), c.kit.M("#1f6fd0", undefined, { roughness: 0.7, side: THREE.DoubleSide }));
      });
      const RP = even(pts("-36,-108 -26,-84 -16,-60 2,-36 24,-28"), 2, 4).map(([x, z]) => V(x, y, z));
      c.g.add(raft);
      c.tick.push(ride(RP, [raft], { sp: 0.7, back: true }));
      for (let i = 0; i < 7; i++) {
        const t = 0.12 + i * 0.12, p = RP[Math.floor(t * (RP.length - 1))], a = c.rnd() * 6, x = p.x + (c.rnd() - 0.5) * 9, z = p.z + (c.rnd() - 0.5) * 9;
        if (c.d(x, z) > -3) continue;
        const h = c.kit.M(["#c9782e", "#b5542a", "#d8a03a"][i % 3], undefined, { roughness: 0.55 });
        c.b.add(new THREE.SphereGeometry(1, 16, 10, 0, 6.3, Math.PI / 2, Math.PI / 2).scale(0.55, 0.5, 2.1).rotateY(a).translate(x, y + 0.35, z), h);
        c.b.add(new THREE.TorusGeometry(1, 0.05, 6, 24).rotateX(Math.PI / 2).scale(0.55, 1, 2.1).rotateY(a).translate(x, y + 0.35, z), h);
        for (const s of [-0.7, 0.5]) {
          c.b.add(new THREE.CapsuleGeometry(0.2, 0.4, 4, 8).translate(x + Math.sin(a) * s, y + 0.75, z + Math.cos(a) * s), c.kit.M("#e2552b", undefined, { roughness: 0.8 }));
          c.b.add(new THREE.SphereGeometry(0.14, 10, 8).translate(x + Math.sin(a) * s, y + 1.25, z + Math.cos(a) * s), c.kit.M("#3a2b22"));
        }
      }
      clear(c, (x, z) => c.d(x, z) > 4.4);
    },
  });
};
/** 검은 모래톱 */
function sandbar(c: SliceCtx, f: (x: number, z: number) => number) {
  const st = 2, pos: number[] = [], h = (x: number, z: number) => c.sea - 0.5 + 2.1 * Math.pow(sm(-3, 16, f(x, z)), 0.8) + 0.12 * fbm(x / 4, z / 4);
  for (let x = -100; x < 100; x += st) for (let z = -60; z < 110; z += st) {
    if (f(x + 1, z + 1) < -5 || Math.max(Math.abs(x), Math.abs(z)) > c.r - 3) continue;
    const v = [[x, z], [x, z + st], [x + st, z + st], [x + st, z]].map(([a, b]) => [a, h(a, b), b]);
    pos.push(...v[0], ...v[1], ...v[2], ...v[0], ...v[2], ...v[3]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, rockMaterial("#5b5754", { unit: 6, moss: 0, crack: 0, wet: c.sea + 0.45 }));
  m.receiveShadow = true;
  c.g.add(m);
  for (const [x, z] of scatter(c, 26, (x, z) => f(x, z) > 6, 4)) c.b.folk(x, h(x, z), z, c.rnd() * 6);
}

// ───────── 용두암: 용머리를 닮은 용암 바위와 검은 갯바위

const yongduam: Scene = (night) => slice(night, {
  area: "jeju-oldtown", dem: "yongduam", at: [33.5159, 126.5116], r: 92, top: 24, water: JEJU, noBridge: true, craggy: { color: "#5f5851", unit: 1.1, moss: 0.05, crack: 0.5, lo: 0.7, hi: 0.86 }, tint: [["#554e47", (x, z) => z + 3 * Math.sin(x * 0.1) < 1]], bare: "#76824b", grass: "#66803f", forest: (x, z) => z > 8 && z < 24 && x < 60, wood: 0.8, maxTrees: 260, cars: 0.6, paint: (_x, _z, _a, _h, i) => [["#e9e6dd", "#d9d4c6", "#c9cdd0", "#e3d8c4"][i % 4], ["#8a8f92", "#5f6f7a"][i % 2]], cam: { yaw: -1.35, lift: 0.2, dist: 0.17, at: [34, -29] },
  edge: (x, z, e, q) => mix(0.4 + (3.4 * Math.pow(ridge(x / 9, z / 9), 1.3) + 1.5 * ridge(x / 3.1, z / 3.1)) * sm(-1, 5, q), Math.max(e, 11), sm(-2, 13, z + 3 * Math.sin(x * 0.1) + 5 * (fbm(x / 10, z / 10) - 0.5))),
  extra: (c) => {
    const m = rockMaterial("#6b645c", { unit: 0.9, moss: 0.04, crack: 0.55, wet: c.sea + 0.7 });
    // 용머리: 관광공사 사진의 옆모습 (왼쪽 = 북쪽 바다)
    const D = pts("240,345 258,322 298,298 318,278 337,252 323,247 331,232 334,216 318,211 302,220 291,204 297,184 320,174 344,165 372,155 408,153 430,148 436,134 452,128 474,131 480,148 468,164 457,176 470,186 482,190 484,177 494,182 506,184 516,194 518,206 536,206 541,224 530,240 516,256 506,280 500,302 522,324 530,345").map(([x, y]): P2 => [(x - 400) * 0.056, (330 - y) * 0.056]);
    const g = puffed(D, { thick: 1.9, step: 0.2, rough: 0.75, round: 2.4, jag: 0.22, m, seed: 7 }), y = c.H(34, -31) - 0.3;
    g.position.set(34, y, -31);
    g.rotation.y = -Math.PI / 2;
    c.g.add(g);
    const back = puffed(pts("-4,-1 -3.6,1.4 -2.2,2.6 -0.4,2 0.2,2.9 3,3 4.6,1.8 4.4,-1"), { thick: 1.9, rough: 0.8, jag: 0.25, m, seed: 2, step: 0.22 });
    back.position.set(33, y, -42);
    back.rotation.y = -Math.PI / 2;
    c.g.add(back);
    // 거칠게 굳은 용암밭
    for (const [x, z] of scatter(c, 300, (x, z) => c.d(x, z) > -5 && z < 3 && Math.hypot(x - 34, z + 31) > 3.6, 1.7)) boulder(c, m, x, z, 0.5 + 1.5 * Math.pow(c.rnd(), 2), { flat: 0.75, y: Math.max(c.sea - 0.1, c.H(x, z)), detail: 2 });
    for (const [x, z] of scatter(c, 30, (x, z) => c.d(x, z) > -9 && c.d(x, z) < 6 && z < -4, 6)) boulder(c, m, x, z, 1.6 + c.rnd() * 1.8, { flat: 0.8, y: c.sea, detail: 3 });
    foam(c, { band: 9 });
    // 언덕 산책로 울타리와 풀숲
    const W = even(pts("-88,16 -60,12 -40,14 -20,10 0,12 18,6 40,8 62,12 88,10"), 3, 3);
    walkway(c, W, 2.4, (x, z) => c.H(x, z) + 0.3, { floor: "#a39c90", rail: "#a4502c", folk: 0.2 });
    const S = pts("6,9 10,2 18,-4 22,-12"), P = toPath(S);
    walkway(c, S, 1.8, (x, z) => mix(c.H(6, 9), c.H(22, -12) + 0.4, P(x, z).s) + 0.3, { floor: "#8b6a4c", rail: "#a4502c", folk: 0.25, legs: 5 });
    for (const [x, z] of scatter(c, 260, (x, z) => z > 0 && z < 14 && c.d(x, z) > 6 && toPath(W)(x, z).d > 1.8, 1.6)) c.b.tree(x, c.H(x, z), z, 0.9 + c.rnd() * 1.4, "bush");
    for (const [x, z] of [[14, 14], [22, 14]] as P2[]) haru(c, x, c.H(x, z), z, 2.2, Math.PI);
    clear(c, (x, z) => z > -1 || c.H(x, z) > c.sea + 6);
  },
});

export const BUILD18: Record<string, Scene> = {
  ...JEJU_BUILT,
  "seongsan-ilchulbong": seongsan, baengnokdam, jusangjeolli: jusang, "cheonjiyeon-falls": cheonjiyeon, "jeongbang-falls": jeongbang, "cheonjeyeon-falls": cheonjeyeon, seopjikoji, yongmeori, soesokkak, yongduam,
};
