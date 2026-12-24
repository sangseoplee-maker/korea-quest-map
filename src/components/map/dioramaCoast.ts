/**
 * 디오라마 14차: 바닷가 — 실제 지도 조각(dioramaSlice) 위에 해변·항구·벼랑의 명물을 실제 자리에.
 * 선로·잔도·방파제 윤곽은 OpenStreetMap(dioramaShapes), 생김새는 관광공사 사진 대조.
 */
import * as THREE from "three";
import { beam } from "./dioramaKit";
import { boulderGeo, rockMaterial } from "./dioramaLook";
import type { DioModel } from "./dioramaModels";
import { droneShapes } from "./dioramaModels6";
import { along, beachgoers, ferry, isle, letters, lighthouse, parasols, V, yacht } from "./dioramaProps";
import { beachTram, blockLetters, crag, fisher, frame, gondola, inward, mole, pos, railway, ribbon, ride, ring, ropeway, runs, scatter, skyCapsule, slab, strawParasols, surf, tetrapods, walkway } from "./dioramaProps2";
import { SHAPES } from "./dioramaShapes";
import { shoreRocks, slice, type SliceCtx } from "./dioramaSlice";
import { buildGwanganMap, gwanganFrame } from "./gwanganBridge";
import { buildLct, LCT_AT } from "./lct";
import { lmInto } from "./landmarkGlb";
import { hexPavilion } from "./sights";

type Build = (night: boolean) => DioModel;
type P2 = [number, number];

const SEA = { deep: "#0f5270", shallow: "#3f9fa6" };
const EAST = { deep: "#0a5e86", shallow: "#3fb5b4" };

/** 광안대교를 실제 자리에 (지도와 같은 모형) */
function gwangan(c: SliceCtx) {
  const f = gwanganFrame((la, lo) => c.at(la, lo), c.r - 4, c.r - 4);
  if (!f) return;
  const m = buildGwanganMap(f, c.night, (x, z) => (c.d(x, z) < 0 ? 0 : c.H(x, z) - c.sea));
  m.group.position.y = c.sea - 0.45;
  c.g.add(m.group);
  if (m.update) c.tick.push(m.update);
  return m.ready;
}

/** 스카이워크: 실제 윤곽 판 + 난간 + 물속 기둥 */
function skyDeck(c: SliceCtx, R: P2[], y: number, o: { floor?: string; rail?: string; legs?: number; glass?: boolean } = {}) {
  const { b, kit } = c, fl = kit.M(o.floor ?? "#9a8468", undefined, { roughness: 0.85 }), rl = kit.M(o.rail ?? "#e8ecee", undefined, { roughness: 0.4 }), con = kit.M("#c3c0b8", undefined, { roughness: 0.9 });
  slab(c, R, y - 0.5, y, fl);
  const P = along([...R, R[0]], 2);
  P.forEach(([x, z], i) => {
    const q = P[i + 1];
    if (!q) return;
    b.box(0.1, 1.2, 0.1, rl, x, y, z);
    for (const h of [1.2, 0.8, 0.4]) b.add(beam(V(x, y + h, z), V(q[0], y + h, q[1] + 0.001), h > 1 ? 0.11 : 0.05, h > 1 ? 0.09 : 0.05), rl);
  });
  const every = Math.round((o.legs ?? 26) / 2);
  P.forEach(([x, z], i) => {
    if (i % every !== 3) return;
    const a = P[Math.max(0, i - 1)], e = P[Math.min(P.length - 1, i + 1)], dx = e[0] - a[0], dz = e[1] - a[1], l = Math.hypot(dx, dz) || 1;
    // 판 안쪽으로 조금 들여 세움
    const s = R.reduce((q, p, k) => q + p[0] * R[(k + 1) % R.length][1] - R[(k + 1) % R.length][0] * p[1], 0) > 0 ? 1 : -1, px = x - (dz / l) * s * 1.6, pz = z + (dx / l) * s * 1.6, gy = c.d(px, pz) < 0 ? c.sea - 2 : c.H(px, pz) - 0.5;
    if (y - gy > 1.5) b.add(new THREE.CylinderGeometry(0.55, 0.62, y - 0.5 - gy, 12).translate(px, (y - 0.5 + gy) / 2, pz), con);
  });
  for (let i = 5; i < P.length; i += 9) b.folk(P[i][0], y + 0.02, P[i][1], i);
}

/** 선로에서 R 넘게 떨어진 곳만 (빈터에 집을 세울 때) */
function away(at: [number, number], lines: readonly (readonly number[])[], R: number) {
  const kx = 111320 * Math.cos((at[0] * Math.PI) / 180), S: number[] = [];
  for (const L of lines) for (let i = 2; i + 1 < L.length; i += 2) S.push((L[i - 2] - at[1]) * kx, (at[0] - L[i - 1]) * 110950, (L[i] - at[1]) * kx, (at[0] - L[i + 1]) * 110950);
  return (x: number, z: number) => {
    for (let i = 0; i < S.length; i += 4) {
      const dx = S[i + 2] - S[i], dz = S[i + 3] - S[i + 1], t = Math.max(0, Math.min(1, ((x - S[i]) * dx + (z - S[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(S[i] + dx * t - x, S[i + 1] + dz * t - z) < R) return false;
    }
    return true;
  };
}

/** 해변열차(실제 선로)와 스카이캡슐(그 위 고가 선로) */
function blueline(c: SliceCtx, o: { capsule?: boolean } = {}) {
  const T = ring(c, SHAPES.beachtrain), cols = ["#c8352f", "#2f6fb0", "#2f8f6a", "#e0b23a"];
  railway(c, T);
  const M = ring(c, SHAPES.skycapsule), wide = [...runs(T, 8, c.r), ...(o.capsule === false ? [] : runs(M, 8, c.r))].flat();
  c.spots.trees = c.spots.trees.filter(([x, , z]) => !wide.some((p) => Math.abs(p[0] - x) < 15 && Math.hypot(p[0] - x, p[1] - z) < 15));
  for (const L of runs(T, 6, c.r - 14)) {
    if (L.length < 12) continue;
    const p = L.map(([x, z]) => V(x, c.H(x, z) + 0.45, z)), cars = [0, 1].map(() => beachTram(c, cols[0]));
    cars.forEach((q) => c.g.add(q));
    c.tick.push(ride(p, cars, { sp: 4, gap: 13.6, back: true }));
    const cars2 = [0, 1].map(() => beachTram(c, cols[1]));
    if (p.length > 90) {
      cars2.forEach((q) => c.g.add(q));
      c.tick.push(ride([...p].reverse(), cars2, { sp: 4, gap: 13.6, back: true }));
    }
  }
  if (o.capsule === false) return;
  const con = c.kit.M("#d9dad6", undefined, { roughness: 0.8 }), st = c.kit.M("#eef0ee", undefined, { roughness: 0.5 });
  const Yc = (x: number, z: number) => {
    // 선로 높이: 둘레 땅보다 7~10m 위로 고르게
    let m = 0;
    for (const u of [-24, -12, 0, 12, 24]) for (const v of [-24, 0, 24]) m = Math.max(m, c.d(x + u, z + v) > 0 ? c.H(x + u, z + v) * 0.55 + c.H(x, z) * 0.45 : 0);
    return m + 7;
  };
  for (const s of [-0.8, 0.8]) ribbon(c, M, 0.5, st, { y: Yc, lift: 0, off: s, thick: 0.7 });
  ribbon(c, M, 0.9, c.kit.M("#9da3a4"), { y: Yc, lift: -0.5, thick: 0.12, off: 2 });
  for (const P of runs(M, 26, c.r - 3))
    P.forEach(([x, z]) => {
      const y = Yc(x, z), gy = c.H(x, z);
      c.b.add(new THREE.CylinderGeometry(0.42, 0.55, y - gy - 2.4, 12).translate(x, gy + (y - gy - 2.4) / 2, z), con);
      for (const s of [-1, 1]) c.b.add(beam(V(x, y - 2.6, z), V(x + s * 0.8, y - 0.7, z + s * 0.8), 0.5, 0.5), con);
      c.b.box(2.6, 0.35, 2.6, con, x, y - 1.05, z, Math.PI / 4);
    });
  for (const L of runs(M, 6, c.r - 6)) {
    if (L.length < 8) continue;
    const p = L.map(([x, z]) => V(x, Yc(x, z) + 0.05, z)), len = L.length * 6, n = Math.floor(len / 58), K = ["#e8b92e", "#2f6fc0", "#d2433a", "#3f9a5a", "#7a4fa8"];
    const cars = Array.from({ length: n }, (_, i) => skyCapsule(c, K[i % K.length]));
    cars.forEach((q) => c.g.add(q));
    c.tick.push(ride(p, cars, { sp: 1.6, gap: len / n }));
  }
}

const drones = (c: SliceCtx, x: number, y: number, z: number, ry: number, k: number) => {
  if (!c.night) return;
  const N = 700, S = droneShapes(N), geo = new THREE.BufferGeometry(), P = new Float32Array(N * 3), C = new Float32Array(N * 3), q = new THREE.Color();
  geo.setAttribute("position", new THREE.BufferAttribute(P, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(C, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 4.5, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  pts.position.set(x, y, z);
  pts.rotation.y = ry;
  pts.scale.setScalar(k);
  pts.frustumCulled = false;
  c.g.add(pts);
  c.tick.push((t) => {
    const T = 7, i0 = Math.floor(t / T), f = Math.min(1, ((t % T) / T) * 3.2), A = S[i0 % S.length], B = S[(i0 + 1) % S.length], e = f * f * (3 - 2 * f);
    for (let i = 0; i < N; i++) {
      P[i * 3] = A[i].x + (B[i].x - A[i].x) * e;
      P[i * 3 + 1] = A[i].y + (B[i].y - A[i].y) * e + Math.sin(t * 2 + i) * 0.3;
      P[i * 3 + 2] = Math.sin(i * 1.7) * 2;
      q.setHSL(((i0 % S.length) * 0.22 + (i / N) * 0.15 + 0.55) % 1, 0.9, 0.65).toArray(C, i * 3);
    }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
  });
};

// ───────── 부산

const gwangalli: Build = (night) =>
  slice(night, {
    area: "gwangalli", at: [35.149, 129.1243], r: 700, top: 150, cam: { yaw: 0.86, lift: 0.62, dist: 0.46, at: [30, 20] }, water: SEA, people: 1.3, fill: { h: [10, 26], p: 0.8, w: [11, 18] }, noBridge: true,
    extra: async (c) => {
      parasols(c, { ry: -0.75, near: 18, far: 36, block: 88, colors: [["#2f7fd0", "#ffffff"], ["#e7a23a", "#ffffff"], ["#2f7fd0", "#ffffff"], ["#e8603a", "#ffffff"]] });
      beachgoers(c, 240);
      surf(c, [], 34, [-20, -70]);
      mole(c, ring(c, SHAPES.gwangalliMole).slice(0, 9), 9, { y: 3.2, out: -1 });
      const [x, z] = c.at(35.1497, 129.1222);
      drones(c, x, 40, z, 0.75, 1.5);
      for (const [la, lo, a] of [[35.1478, 129.1212, 0.4], [35.1492, 129.1246, 2.3], [35.1467, 129.1244, 1.2]] as const) yacht(c, ...pos(c, la, lo), 15, a, { cat: true });
      await gwangan(c);
    },
  });

/** 민락수변공원: 바다로 내려가는 색색 계단과 큰 바위, 뒤로 광안대교 */
const millak: Build = (night) =>
  slice(night, {
    area: "gwangalli", at: [35.1535, 129.1338], r: 360, open: true, top: 80, cam: { yaw: 0.35, lift: 0.7, dist: 0.44, at: [-70, -40] }, water: SEA, people: 1.6, fill: { h: [8, 20], p: 0.8, w: [10, 16] }, noBridge: true,
    extra: async (c) => {
      // 물가를 따라 넷으로 층진 스탠드 (칸마다 알록달록한 그림 바닥)
      const [x0, z0] = c.at(35.1546, 129.1318), [x1, z1] = c.at(35.1553, 129.1343), L: P2[] = [];
      for (let i = 0; i <= 40; i++) {
        let x = x0 + ((x1 - x0) * i) / 40, z = z0 + ((z1 - z0) * i) / 40;
        for (let k = 0; k < 90; k++) {
          const d = c.d(x, z) - 3, n = inward(c, x, z);
          if (Math.abs(d) < 0.5 || Math.abs(d) > 58) break;
          x -= n[0] * d * 0.6;
          z -= n[1] * d * 0.6;
        }
        if (Math.abs(c.d(x, z) - 3) < 4) L.push([x, z]);
      }
      const K = ["#4a97b8", "#c96a58", "#e0b45a", "#5fa58a", "#8f7fb8", "#d8d2c4"];
      if (L.length > 4) {
        const n0 = inward(c, ...L[Math.floor(L.length / 2)]), a = L[0], e = L[L.length - 1], s = (e[1] - a[1]) * n0[0] - (e[0] - a[0]) * n0[1] > 0 ? 1 : -1;
        for (let k = 0; k < 5; k++) ribbon(c, L, 3.2, c.kit.M(K[k]), { y: () => c.sea + 1.2 + k * 0.55, lift: 0, off: s * (k * 3.2 - 3), thick: 2 });
      }
      const rk = rockMaterial("#8f8a80", { unit: 1.4, moss: 0 });
      scatter(c, 9, (x, z) => c.d(x, z) > 4 && c.d(x, z) < 26 && c.what(x, z) !== 1 && Math.abs(z - z0) < 90, 12).forEach(([x, z], i) => crag(c, rk, x, c.H(x, z), z, [2.2 + c.rnd() * 1.6, 1.6 + c.rnd(), 2 + c.rnd()], c.rnd() * 6, boulderGeo(i + 3, 2)));
      for (const k of ["millakMole0", "millakMole1"] as const) slab(c, ring(c, SHAPES[k]), c.sea - 1, c.sea + 3, c.kit.M("#bdb8ac", undefined, { roughness: 0.95 }));
      const [lx, lz] = c.at(35.1526, 129.131);
      lighthouse(c, lx, c.sea + 3, lz, 8, 1.3, { body: "#d03b2f" });
      for (let i = 0; i < 14; i++) {
        const [x, z] = scatter(c, 1, (x, z) => c.d(x, z) < -3.5 && c.d(x, z) > -9)[0] ?? [0, 0], n = inward(c, x, z);
        if (x) fisher(c, x, z, 10 + c.rnd() * 5, Math.atan2(-n[1], n[0]), i);
      }
      await gwangan(c);
    },
  });

const songdoBeach: Build = (night) =>
  slice(night, {
    area: "songdo", at: [35.0758, 129.0204], r: 350, dem: "songdo-beach", port: 1.2, top: 120, water: { deep: "#0f5f6c", shallow: "#4aae9c" }, cam: { yaw: 0.75, lift: 0.75, dist: 0.5, at: [100, -10] }, people: 1.2, fill: { h: [9, 34], p: 0.85, w: [12, 20] }, noBridge: true, bare: "#a5a198",
    extra: (c) => {
      parasols(c, { ry: -0.9, near: 14, far: 32, block: 70, colors: [["#2f6fd0", "#ffffff"], ["#e8583a", "#ffffff"], ["#2f6fd0", "#ffffff"], ["#e9a23a", "#ffffff"]] });
      beachgoers(c, 190);
      // 거북섬과 스카이워크 (실제 윤곽)
      const [ix, iz] = c.at(35.07538, 129.02224);
      isle(c, Array.from({ length: 16 }, (_, i) => [ix + Math.cos(i / 2.546) * (24 + 7 * Math.sin(i * 1.9)), iz + Math.sin(i / 2.546) * (19 + 5 * Math.sin(i * 2.7))] as P2), 6, { flat: 0.5, crag: 0.8, color: "#a08f76", steep: 0.7 });
      for (const k of ["songdoWalkA", "songdoWalkB"] as const) skyDeck(c, ring(c, SHAPES[k]), c.sea + 7.5, { floor: "#a58a68", rail: "#e9edef" });
      slab(c, ring(c, SHAPES.songdoMole), c.sea - 2, c.sea + 3, c.kit.M("#bdb8ac", undefined, { roughness: 0.95 }));
      tetrapods(c, along(ring(c, SHAPES.songdoMole).slice(5, 18), 2).flatMap(([x, z]) => [[x, c.sea + 1.6, z + 1], [x + 1, c.sea + 0.4, z + 2.6]] as [number, number, number][]), 1.9);
      // 해상케이블카
      const S = ([[35.07633, 129.02354, 16], [35.07369, 129.02301, 56], [35.0683, 129.0219, 60]] as const).map(([la, lo, h]) => [...pos(c, la, lo), h] as [number, number, number, number]);
      const loop = ropeway(c, S, { bare: [0] });
      station(c, ...pos(c, 35.07633, 129.02354), 0.2);
      const cars = Array.from({ length: 14 }, (_, i) => gondola(c, i % 4 ? "#3a2f2b" : "#d8dadc"));
      cars.forEach((q) => c.g.add(q));
      c.tick.push(ride(loop, cars, { sp: 4, gap: 110 }));
      const [lx, lz] = c.at(35.0774, 129.0196);
      blockLetters(c, "SONGDO", 3.4, lx, lz, 0.7, ["#e07b2e", "#c8d23a", "#2f7f8f", "#2f7f6a", "#3fa05a", "#8fbf3a"]);
      for (const [la, lo, a] of [[35.0748, 129.0206, 0.8], [35.0741, 129.0222, 2.2]] as const) yacht(c, ...pos(c, la, lo), 11, a);
    },
  });

/** 삭도 승강장: 흰 상자 건물에 큰 둥근 지붕 */
function station(c: SliceCtx, x: number, y: number, z: number, ry: number, h = 13) {
  const w = c.kit.M("#eceeec", undefined, { roughness: 0.6 }), gl = c.kit.M(c.night ? "#ffdf9c" : "#3f5a66", undefined, c.night ? { emissive: new THREE.Color("#ffcf80"), emissiveIntensity: 0.8 } : { roughness: 0.15, metalness: 0.4 });
  c.b.box(26, h, 34, w, x, y - 1, z, ry);
  for (const [d, s] of [[34.2, 26.4]] as const) for (const u of [0.18, 0.52]) c.b.box(s, h * 0.22, d, gl, x, y - 1 + h * u, z, ry);
  c.b.add(new THREE.CylinderGeometry(15, 15, 38, 28, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.42, 1).rotateY(ry).translate(x, y - 1 + h, z), c.kit.M("#b9c6cc", undefined, { roughness: 0.4, metalness: 0.3 }));
}

const songdoCable: Build = (night) =>
  slice(night, {
    area: "songdo", at: [35.0692, 129.0207], r: 800, dem: "songdo-cablecar", top: 170, open: true, cliff: 22, water: { deep: "#0d5566", shallow: "#3a9a94" }, cam: { yaw: 1.1, lift: 0.7, dist: 0.36, at: [120, -260] }, fill: { h: [9, 34], p: 0.8, w: [12, 20] }, noBridge: true, forest: (x, z) => z > -300, maxTrees: 3400, cars: 0.6, people: 0.5, bareRock: 1.4, rockColor: "#a6977f",
    extra: (c) => {
      const T = ([[35.0763, 129.02354, 16], [35.07369, 129.02301, 60], [35.0693, 129.0221, 74], [35.0647, 129.02112, 62], [35.0622, 129.0205, 15]] as const).map(([la, lo, h]) => [...pos(c, la, lo), h] as [number, number, number, number]);
      const loop = ropeway(c, T, { bare: [0, 4], gap: 9 });
      station(c, ...pos(c, 35.07633, 129.02354), 0.2);
      station(c, ...pos(c, 35.0619, 129.0205), 0.2, 11);
      const cars = Array.from({ length: 26 }, (_, i) => gondola(c, i % 4 ? "#3a2f2b" : "#d8dadc"));
      cars.forEach((q) => {
        q.scale.setScalar(1.6);
        c.g.add(q);
      });
      c.tick.push(ride(loop, cars, { sp: 5, gap: 122 }));
      for (const k of ["songdoWalkA", "songdoWalkB"] as const) skyDeck(c, ring(c, SHAPES[k]), c.sea + 7.5, { floor: "#a58a68", rail: "#e9edef" });
      slab(c, ring(c, SHAPES.songdoMole), c.sea - 2, c.sea + 3, c.kit.M("#bdb8ac", undefined, { roughness: 0.95 }));
      parasols(c, { ry: -0.9, near: 14, far: 32, block: 70, colors: [["#2f6fd0", "#ffffff"], ["#e8583a", "#ffffff"]] });
      shoreRocks(c, { per: 0.3, size: [1.4, 5], color: "#97897a" });
      for (const [la, lo, a, n] of [[35.0702, 129.0262, 0.5, 90], [35.0668, 129.0271, 1.1, 120], [35.0725, 129.0249, 2.2, 40]] as const) ferry(c, ...pos(c, la, lo), n, a, { decks: n > 60 ? 1 : 2, hull: n > 60 ? "#a8382f" : undefined, band: "#2a5ca8" });
    },
  });

const bluelinePark: Build = (night) =>
  slice(night, {
    area: "dalmaji", also: "haeundae", at: [35.157, 129.1734], r: 480, dem: "blueline-park", port: 3, top: 300, cam: { yaw: 0.62, lift: 0.6, dist: 0.22, at: [150, 40] }, water: SEA, clear: [[...LCT_AT, 85]], forest: (x, z) => x > -60 && z > -330, maxTrees: 3200, bareRock: 1.4, bare: "#9c988a", fill: { h: [6, 16], p: 0.7, shore: 58, ok: away([35.157, 129.1734], [SHAPES.skycapsule, SHAPES.beachtrain], 17) }, noBridge: true,
    extra: (c) => {
      const lct = buildLct(night), [x, z] = c.at(...LCT_AT);
      lct.position.set(x, c.H(x - 60, z) - 0.2, z);
      c.g.add(lct);
      blueline(c);
      shoreRocks(c, { per: 0.7, size: [1, 3.6], ok: (px) => px > -180 });
      ferry(c, ...pos(c, 35.1571, 129.1712), 40, 2.6, { band: "#2a5ca8" });
      const [mx, my, mz] = pos(c, 35.15814, 129.17289);
      c.b.box(26, 6, 14, c.kit.M("#e9e4da"), mx, my, mz, 0.6);
      c.b.box(27, 0.6, 15, c.kit.M("#3f6f9a"), mx, my + 6, mz, 0.6);
    },
  });

const cheongsapo: Build = (night) =>
  slice(night, {
    gable: 0.3, area: "dalmaji", also: "songjeong", at: [35.1613, 129.193], r: 420, dem: "cheongsapo", port: 3, top: 110, cam: { yaw: 0.5, lift: 0.72, dist: 0.38, at: [-60, -20] }, water: SEA, forest: (x, z) => z < 40 - x * 0.2, maxTrees: 3000, bareRock: 1.4, bare: "#9c988a", fill: { h: [4, 11], p: 0.8, ok: away([35.1613, 129.193], [SHAPES.skycapsule, SHAPES.beachtrain], 14) }, noBridge: true,
    extra: (c) => {
      blueline(c);
      const con = c.kit.M("#c2bdb0", undefined, { roughness: 0.95 }), A = ring(c, SHAPES.cheongsapoMoleA), B = ring(c, SHAPES.cheongsapoMoleB), y = c.sea + 3.4;
      slab(c, A, c.sea - 3, y, con);
      slab(c, B, c.sea - 3, y, con);
      // 큰 방파제 바깥에 테트라포드
      tetrapods(c, along(A.slice(1, 7), 1.9).flatMap(([x, z]) => [[x + 0.5, y - 1, z + 1.4], [x + 1, y - 2.6, z + 3.2], [x + 1.4, y - 3.6, z + 5]] as [number, number, number][]), 2);
      // 쌍둥이 등대: 흰 등대(큰 방파제 끝)·붉은 등대(작은 방파제 끝)
      const [wx, wz] = c.at(35.15871, 129.19212), [rx, rz] = c.at(35.15936, 129.19152);
      lighthouse(c, wx, y, wz, 9, 1.5, { body: "#f4f5f3" });
      c.b.add(new THREE.CylinderGeometry(2.6, 3, 1.4, 16).translate(wx, y + 0.7, wz), c.kit.M("#3f8fb8"));
      lighthouse(c, rx, y, rz, 9, 1.5, { body: "#d0382c" });
      c.b.add(new THREE.CylinderGeometry(2.4, 2.8, 1.2, 16).translate(rx, y + 0.6, rz), con);
      // 다릿돌전망대: 푸른 용 비늘 난간, 유리 바닥
      const [dx, , dz] = pos(c, 35.16412, 129.19615);
      skyDeck(c, ring(c, SHAPES.dareutdol), Math.max(c.H(dx, dz), c.sea + 14) + 1, { floor: "#cfd8da", rail: "#2f7fb0" });
      let i = 0;
      for (const [x, z] of scatter(c, 26, (x, z) => c.d(x, z) < -3.5 && c.d(x, z) > -9 && Math.abs(x) < 190 && z > -40, 9)) {
        const n = inward(c, x, z);
        fisher(c, x, z, 8 + c.rnd() * 5, Math.atan2(-n[1], n[0]), i++);
      }
      shoreRocks(c, { per: 0.7, size: [0.9, 3.2] });
    },
  });

const igidae: Build = (night) =>
  slice(night, {
    area: "igidae", at: [35.1185, 129.1285], r: 320, dem: "igidae", open: true, cliff: 30, top: 100, cam: { yaw: 0.9, lift: 0.7, dist: 0.46, at: [-50, 0] }, water: { deep: "#0d4660", shallow: "#2f8a94", wave: 1.3 }, forest: () => true, maxTrees: 3000, bareRock: 1.5, rockColor: "#a69277", cars: 0.3, noBridge: true, bare: "#8d8f66",
    extra: (c) => {
      coastWalk(c, "#8a5f42");
      shoreRocks(c, { per: 1.6, size: [1.6, 6.5], color: "#a08d74" });
      for (const [la, lo, a] of [[35.1203, 129.1308, 0.6], [35.1176, 129.1311, 2]] as const) yacht(c, ...pos(c, la, lo), 13, a);
    },
  });

/** 물가를 따라가는 산책로(지도의 산길 k)를 나무 잔도로: 가파른 곳은 다리로 떠 있음 */
function coastWalk(c: SliceCtx, floor: string, w = 2.2, reach = 42) {
  for (const p of c.data.k ?? []) {
    const L: P2[] = [];
    const [ox, oz] = c.off;
    let cur: P2[] = [];
    const flush = () => {
      if (cur.length > 2) {
        const Y = level(c, cur);
        walkway(c, cur, w, Y, { floor, rail: "#6d4a36", legs: 6, folk: 0.035 });
      }
      cur = [];
    };
    for (let i = 0; i + 1 < p.length; i += 2) L.push([p[i] - ox, p[i + 1] - oz]);
    for (const [x, z] of along(L, 5)) {
      const d = c.d(x, z);
      if (Math.abs(x) < c.r - 2 && Math.abs(z) < c.r - 2 && d < reach && d > 1) cur.push([x, z]);
      else flush();
    }
    flush();
  }
}
/** 길이 방향으로 고른 높이 (땅보다 늘 위) */
function level(c: SliceCtx, L: P2[]) {
  const P = along(L, 5), h = P.map(([x, z]) => Math.max(c.H(x, z), c.sea + 1.5) + 0.5);
  for (let k = 0; k < 6; k++) for (let i = 1; i + 1 < h.length; i++) h[i] = Math.max(h[i], (h[i - 1] + h[i + 1]) / 2);
  return (_x: number, _z: number, t: number) => {
    const u = t * (h.length - 1), i = Math.min(h.length - 2, Math.floor(u));
    return h.length < 2 ? h[0] : h[i] + (h[i + 1] - h[i]) * (u - i);
  };
}

const dadaepo: Build = (night) =>
  slice(night, {
    area: "dadaepo", at: [35.0452, 128.9655], r: 520, dem: "dadaepo-beach", port: 1.5, top: 90, cam: { yaw: -0.3, lift: 0.78, dist: 0.42, at: [100, -180] }, water: { deep: "#2a6470", shallow: "#7fae9f" }, forest: (x, z) => z > 180 && x > 80, maxTrees: 3000, wood: 2, park: ["pine", "pine", "leaf", "bush"], bareRock: 1.4, noBridge: true, fill: { h: [12, 40], p: 0.5, w: [16, 26], ok: (x, z) => z < -230 },
    extra: async (c) => {
      // 꿈의 낙조분수: 지름 60m 둥근 물판, 고리마다 물줄기
      const [x, y, z] = pos(c, 35.04716, 128.96732), rimM = c.kit.M("#cfc9bd"), wet = c.kit.M("#6f97a3", undefined, { roughness: 0.08, metalness: 0.2 });
      c.b.add(new THREE.CylinderGeometry(31, 31.6, 0.5, 72).translate(x, y + 0.2, z), rimM);
      c.b.add(new THREE.CylinderGeometry(29.6, 29.6, 0.1, 72).translate(x, y + 0.46, z), wet);
      const { fountainJets } = await import("./banpoBridge");
      for (const [L, sc] of [[[[27, 72], [20, 54]], 1.3], [[[13, 40], [6, 18]], 2], [[[1, 6]], 3.4]] as [number[][], number][]) {
        const N = L.flatMap(([R, n]) =>
          Array.from({ length: n }, (_, i) => {
            const a = (i / n) * 6.2832;
            return { x: x + Math.cos(a) * R, y: y + 0.5, z: z + Math.sin(a) * R, ox: -Math.cos(a) * 0.06, oz: -Math.sin(a) * 0.06, s: i / n, floor: y + 0.4 };
          }),
        );
        const j = fountainJets(N, night, 30, sc, 0.55);
        c.g.add(j.points);
        c.tick.push((t) => void j.update(t));
      }
      parasols(c, { ry: 0.1, near: 40, far: 58, block: 60, colors: [["#e8583a", "#ffffff"], ["#e9b23a", "#ffffff"]], ok: (px) => px > -160 && px < 120 });
      beachgoers(c, 130);
      // 갈대 습지 데크
      const D = ring(c, [128.96177, 35.04879, 128.96152, 35.04824, 128.9625, 35.04794, 128.9634, 35.04793, 128.9642, 35.0481]);
      walkway(c, D, 2.4, (px, pz) => Math.max(c.H(px, pz), c.sea) + 1, { floor: "#a08b6c", legs: 5, folk: 0.06 });
      reeds(c, scatter(c, 2600, (px, pz) => Math.abs(c.d(px, pz)) < 40 && pz < -210 && pz > -400 && px < 120 && c.what(px, pz) !== 2 && c.what(px, pz) !== 1), "#b59a5a");
      shoreRocks(c, { per: 0.6, size: [1, 4], ok: (_px, pz) => pz > 200 });
    },
  });

/** 갈대·억새 포기 */
function reeds(c: SliceCtx, pts: P2[], col = "#b59a5a") {
  const g: number[] = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257, x = Math.cos(a) * 0.5, z = Math.sin(a) * 0.5, u = Math.cos(a + 1.4) * 0.12, v = Math.sin(a + 1.4) * 0.12;
    g.push(x * 0.3 - u, 0, z * 0.3 - v, x * 0.3 + u, 0, z * 0.3 + v, x * 1.3, 1.5 + (i % 3) * 0.3, z * 1.3);
  }
  const q = new THREE.BufferGeometry();
  q.setAttribute("position", new THREE.Float32BufferAttribute(g, 3));
  q.computeVertexNormals();
  const im = new THREE.InstancedMesh(q, new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), pts.length), m = new THREE.Matrix4(), k = new THREE.Color();
  pts.forEach(([x, z], i) => {
    im.setMatrixAt(i, m.makeRotationY(i).setPosition(x, Math.max(c.H(x, z), c.sea) - 0.05, z));
    im.setColorAt(i, k.set(col).multiplyScalar(0.8 + c.rnd() * 0.4));
  });
  c.g.add(im);
}

const molundae: Build = (night) =>
  slice(night, {
    area: "dadaepo", at: [35.0385, 128.9718], r: 470, dem: "molundae", open: true, cliff: 24, top: 100, cam: { yaw: 0.55, lift: 0.7, dist: 0.5, at: [40, 60] }, water: { deep: "#0f5a72", shallow: "#3a9a9c", wave: 1.2 }, forest: () => true, maxTrees: 3400, bareRock: 1.5, rockColor: "#9d8f7c", cars: 0.4, noBridge: true, bare: "#8d8f66",
    extra: (c) => {
      // 앞바다 바위섬: 소나무 숲 봉우리와 꼭대기 등주, 옆의 뾰족 바위
      const [x, z] = c.at(35.0354, 128.97483), R = Array.from({ length: 18 }, (_, i) => [x + Math.cos(i / 2.865) * (46 + 9 * Math.sin(i * 1.7)), z + Math.sin(i / 2.865) * (33 + 7 * Math.sin(i * 2.3))] as P2);
      const I = isle(c, R, 40, { flat: 0.12, crag: 0.6, color: "#a39a8c", moss: 0.9, steep: 0.62 });
      scatter(c, 90, (px, pz) => Math.hypot((px - x) / 36, (pz - z) / 25) < 1, 2.4, [x - 40, z - 30, x + 40, z + 30]).forEach(([px, pz]) => c.b.tree(px, I.top(px, pz) - 0.3, pz, 5 + c.rnd() * 3, "pine"));
      lighthouse(c, I.peak[0], I.top(...I.peak) - 0.6, I.peak[1], 7, 1.1);
      isle(c, Array.from({ length: 9 }, (_, i) => [x + 70 + Math.cos(i / 1.43) * 11, z + 8 + Math.sin(i / 1.43) * 9] as P2), 17, { crag: 0.9, color: "#9d9488", steep: 0.7 });
      // 붉은 등표
      const [bx, bz] = c.at(35.0348, 128.9716);
      c.b.add(new THREE.CylinderGeometry(3, 3.6, 5, 14).translate(bx, c.sea, bz), c.kit.M("#b9b4a8"));
      lighthouse(c, bx, c.sea + 2.5, bz, 9, 1.2, { body: "#cf3a2c" });
      coastWalk(c, "#8a6a4c");
      shoreRocks(c, { per: 1.1, size: [1.4, 6], color: "#94866f" });
      // 다대포객사 (팔작 정자)
      const [px, py, pz] = pos(c, 35.03919, 128.96879);
      c.b.box(16, 0.8, 9, c.kit.M("#b9b2a4"), px, py, pz);
    },
  });

const songjeong: Build = (night) =>
  slice(night, {
    area: "songjeong", at: [35.179, 129.2022], r: 430, dem: "songjeong-beach", port: 1.5, top: 70, cam: { yaw: 0.55, lift: 0.72, dist: 0.44, at: [70, -130] }, water: EAST, forest: (x, z) => (x > 250 && z > -210) || (x < -250 && z > 40), maxTrees: 2600, bareRock: 1.4, fill: { h: [7, 22], p: 0.8, w: [11, 18] }, noBridge: true, people: 1.2,
    extra: (c) => {
      const S = scatter(c, 7, (x, z) => c.sand(x, z) > 0.8 && c.d(x, z) > 34 && c.d(x, z) < 52, 40);
      surf(c, S, 90, [-12, -60]);
      beachgoers(c, 170);
      parasols(c, { ry: -0.75, near: 26, far: 36, block: 120, colors: [["#e8d23a", "#ffffff"], ["#3aa0c8", "#ffffff"]] });
      blueline(c, { capsule: false });
      // 죽도 끝 송일정 (붉은 기둥 육각정)
      const [x, y, z] = pos(c, 35.17905, 129.20672), g = new THREE.Group(), q = new (c.b.constructor as new () => typeof c.b)();
      hexPavilion(c.kit, q, 4.2, 0.8, 3.2, 3);
      q.build(g);
      g.position.set(x, y, z);
      c.g.add(g);
      shoreRocks(c, { per: 0.8, size: [1, 4], ok: (px) => px > 230 });
    },
  });

const huinnyeoul: Build = (night) =>
  slice(night, {
    gable: 0.3, area: "yeongdo", at: [35.078, 129.0447], r: 290, dem: "huinnyeoul", cliff: 34, top: 140, cam: { yaw: -0.85, lift: 0.68, dist: 0.4, at: [-10, 0] }, water: { deep: "#0f5670", shallow: "#3a98a0" }, rockColor: "#a79c8a", bareRock: 1.2, bare: "#8f9270", fill: { h: [3, 9], p: 1, w: [6, 10] }, noBridge: true, people: 1.4,
    paint: (x, z, _a, h, i) => (h < 13 ? [["#f3f2ec", "#eceae2", "#f6f4ee", "#dfe8ea", "#f1e6d2"][i % 5], ["#3f78a8", "#a9aaa4", "#c9c6bc", "#4f8a78"][i % 4]] : null),
    extra: (c) => {
      // 절영해안산책로: 벼랑 아래 물가를 따라가는 파랑·모래빛 길과 낮은 난간
      const L: P2[] = [];
      for (let k = 0; k <= 70; k++) {
        const z = -c.r + (k / 70) * 2 * c.r;
        let x = -c.r;
        while (x < c.r && c.d(x, z) < 1.5) x += 1.5;
        if (x < c.r - 4 && x > -c.r + 2 && (!L.length || Math.hypot(x - L[L.length - 1][0], z - L[L.length - 1][1]) < 34)) L.push([x, z]);
      }
      const y = () => c.sea + 3;
      if (L.length > 6) {
        ribbon(c, L, 5, c.kit.M("#c9a86e", undefined, { roughness: 0.9 }), { y, lift: 0, off: -10, thick: 5 });
        ribbon(c, L, 1.3, c.kit.M("#3f9fd0", undefined, { roughness: 0.8 }), { y, lift: 0.05, off: -11.4, thick: 0.1 });
        ribbon(c, L, 0.35, c.kit.M("#e9ebe8"), { y, lift: 0.8, off: -12.3, thick: 0.8 });
        // 절벽 위로 오르는 지그재그 계단
        for (const f of [0.35, 0.62]) {
          const [x, z] = L[Math.floor(L.length * f)], n = inward(c, x, z), t: P2 = [-n[1], n[0]], P: P2[] = [];
          for (let k = 0; k <= 5; k++) P.push([x - n[0] * 8 + n[0] * k * 5.6 + t[0] * (k % 2 ? 9 : -9), z - n[1] * 8 + n[1] * k * 5.6 + t[1] * (k % 2 ? 9 : -9)]);
          walkway(c, P, 1.8, (px, pz) => Math.max(c.sea + 3, c.H(px, pz)) + 0.5, { floor: "#8f7a62", rail: "#b7503f", folk: 0.06, legs: 5 });
        }
        for (let i = 3; i < L.length; i += 3) c.b.folk(L[i][0] - 10, c.sea + 3, L[i][1], i);
      }
      shoreRocks(c, { per: 1.6, size: [0.9, 3], color: "#6d675e", band: [-19, -12.5] });
      // 앞바다에 닻을 내린 배들 (묘박지)
      for (const [la, lo, a, n, h] of [[35.0768, 129.0428, 0.4, 70, "#2c4f7a"], [35.0786, 129.0418, 1.2, 60, "#a83a30"], [35.0796, 129.0424, 0.2, 46, "#3a5f4a"]] as const) ferry(c, ...pos(c, la, lo), n, a, { decks: 1, hull: h });
    },
  });

// ───────── 강원

const sodol: Build = (night) =>
  slice(night, {
    gable: 0.6, area: "jumunjin", at: [37.9064, 128.8299], r: 190, port: 2.5, top: 40, cam: { yaw: 0.6, lift: 0.7, dist: 0.46, at: [20, -5] }, water: EAST, rockColor: "#b59a72", noBridge: true, bare: "#a9a59b", fill: { h: [4, 13], p: 0.8 },
    extra: (c) => {
      // 물결처럼 파인 황토빛 큰 바위 무리 (아들바위): 물가 앞 바위섬 자리
      const m = rockMaterial("#b6986c", { unit: 1.8, moss: 0.05, layer: 0.25, wet: c.sea + 1.2 });
      for (const [la, lo, s] of [[37.90667, 128.82962, 1], [37.90623, 128.8303, 1.2], [37.90703, 128.83142, 0.8], [37.9064, 128.8299, 0.7], [37.9069, 128.8304, 0.6]] as const) {
        const [x, z] = c.at(la, lo);
        for (let i = 0; i < 9; i++) {
          const a = i * 0.7 + c.rnd(), q = 3 + i * 1.4, w = (5.5 - i * 0.35) * s;
          crag(c, m, x + Math.cos(a) * q * s, c.sea - 1, z + Math.sin(a) * q * s, [w, w * (0.7 + c.rnd() * 0.7), w * (0.7 + c.rnd() * 0.4)], a, boulderGeo(i * 3 + 1, 3));
        }
      }
      shoreRocks(c, { per: 1.4, size: [1, 4.2], color: "#b0936a" });
      const [x, y, z] = pos(c, 37.9059, 128.8295);
      frame(c, x - 6, y, z, 5.5, 0.7, { heart: true });
      frame(c, x + 14, y, z + 4, 5, 0.5, { color: "#dfe2e2" });
      blockLetters(c, "SODOL", 1.6, x + 4, z + 2, 0.6, ["#cf2f2a", "#3f6fb0", "#e0a02a", "#3f8f5a", "#cf2f2a"]);
      // 흰 등대 전망대
      const [tx, ty, tz] = pos(c, 37.9054, 128.8302);
      lighthouse(c, tx, ty, tz, 11, 2.2, { body: "#f3f4f2" });
      for (const [h, q] of [[7.4, 3.5], [10.4, 2.9]] as const) c.b.add(new THREE.CylinderGeometry(q, q * 0.9, 0.5, 26).translate(tx, ty + h, tz), c.kit.M("#f3f4f2"));
      const A = [c.at(37.9049, 128.8307), c.at(37.9056, 128.8315), c.at(37.9068, 128.8319)];
      const e = mole(c, A, 6, { out: -1, tetra: 3 });
      lighthouse(c, e.x, e.y, e.z, 7, 1.1, { body: "#d0382c" });
    },
  });

const jeongdongjin: Build = (night) =>
  slice(night, {
    gable: 0.6, area: "jeongdongjin", at: [37.6909, 129.0341], r: 270, port: 5, top: 60, cam: { yaw: 0.95, lift: 0.72, dist: 0.4, at: [-80, -30] }, water: EAST, clear: [[37.69136, 129.03258, 16]], fill: { h: [4, 12], p: 0.7 }, people: 1.1, bare: "#a9a48f",
    extra: (c) => {
      const P = ring(c, SHAPES.yeongdongLine), rx = c.at(37.69136, 129.03258), T: P2[] = P.sort((a, b) => a[1] - b[1]);
      const near = along(T, 3).reduce((m, p) => (Math.hypot(p[0] - rx[0], p[1] - rx[1]) < Math.hypot(m[0] - rx[0], m[1] - rx[1]) ? p : m)), i0 = along(T, 3).findIndex((p) => p[0] === near[0] && p[1] === near[1]), D = along(T, 3), a = D[Math.max(0, i0 - 6)], e = D[Math.min(D.length - 1, i0 + 6)], l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1;
      const u: P2 = [(e[0] - a[0]) / l, (e[1] - a[1]) / l], n: P2 = (rx[0] - near[0]) * -u[1] + (rx[1] - near[1]) * u[0] > 0 ? [-u[1], u[0]] : [u[1], -u[0]], ry = -Math.atan2(u[1], u[0]);
      railway(c, T, { bed: 4, poles: true });
      const side: P2[] = D.filter((_, i) => Math.abs(i - i0) < 60).map(([x, z], i, A) => {
        const k = Math.min(1, Math.min(i, A.length - 1 - i) / 14);
        return [x + n[0] * 5 * k, z + n[1] * 5 * k];
      });
      railway(c, side, { bed: 4 });
      const at = (s: number, o: number): [number, number, number] => {
        const x = near[0] + u[0] * s + n[0] * o, z = near[1] + u[1] * s + n[1] * o;
        return [x, c.H(near[0], near[1]), z];
      };
      // 승강장: 노란 줄·파란 점자 블록
      const pf = c.kit.M("#b9b7b0", undefined, { roughness: 0.95 });
      for (const o of [-4.6, 9.6]) {
        const [x, y, z] = at(0, o);
        c.b.box(170, 1, 4.6, pf, x, y, z, ry);
        const [x2, , z2] = at(0, o + (o < 0 ? 1.8 : -1.8));
        c.b.box(170, 0.03, 0.4, c.kit.M("#e7b72e"), x2, y + 1, z2, ry);
        for (let i = -16; i <= 16; i++) if (i % 3) c.b.folk(...at(i * 5, o - 0.6 + ((i * 7) % 3) * 0.5).map((v, k) => (k === 1 ? v + 1 : v)) as [number, number, number], i);
      }
      // 역사: 하늘색 단층 벽(아래 짙은 파랑 띠), 주황 기와 맞배지붕, 파란 역 이름판
      const [sx, sy, sz] = at(0, 18), wall = c.kit.M("#a9d8dd", undefined, { roughness: 0.8 }), rf = c.kit.M("#e0633f", undefined, { roughness: 0.7 }), tr = c.kit.M("#f1f3f2"), gl = c.kit.M(night ? "#ffdf9c" : "#3a5560", undefined, night ? { emissive: new THREE.Color("#ffcf80"), emissiveIntensity: 1 } : { roughness: 0.2 });
      const lo = (lx: number, lz: number): P2 => [sx + u[0] * lx + n[0] * lz, sz + u[1] * lx + n[1] * lz];
      const B = (w: number, h: number, d: number, m: THREE.Material, lx: number, ly: number, lz: number) => c.b.box(w, h, d, m, lo(lx, lz)[0], sy + ly, lo(lx, lz)[1], ry);
      B(30, 3.6, 8, wall, 0, 0, 0);
      B(30.1, 0.9, 8.1, c.kit.M("#5f9fb4"), 0, 0, 0);
      B(30.6, 0.3, 8.6, tr, 0, 3.6, 0);
      for (const s of [-1, 1]) {
        const g = new THREE.BoxGeometry(31, 0.3, 5).translate(0, 0, s * 2.3).rotateX(s * 0.42);
        g.rotateY(ry).translate(sx, sy + 5.1, sz);
        c.b.add(g, rf);
      }
      for (const x of [-15.2, 15.2]) B(0.3, 1.6, 6, wall, x, 3.8, 0);
      for (const s of [-1, 1]) for (const x of [-12, -8, -4, 4, 8, 12]) B(2, 1.3, 0.12, gl, x, 1.4, s * 4.02);
      for (const s of [-1, 1]) B(2.4, 2.5, 0.12, gl, 0, 0, s * 4.03);
      for (const s of [-1, 1]) {
        B(7, 1.9, 0.25, c.kit.M("#26469a"), 0, 4.2, s * 4.4);
        const [px, pz] = lo(0, s * 4.6);
        letters(c, "정동진역", 5.4, px, sy + 5.15, pz, Math.atan2(n[0] * s, n[1] * s), { color: "#ffffff" });
      }
      // 모래시계 소나무 (철길 옆 휜 소나무)
      const [px, py, pz] = at(26, -9);
      c.b.tree(px, py, pz, 7, "pine");
      // 정차한 열차 (바다열차 빛깔)
      for (let i = 0; i < 4; i++) {
        const q = beachTram(c, i % 2 ? "#2f6fb0" : "#3f8fd0", 21), [x, y, z] = at(-38 + i * 22, 0);
        q.position.set(x, y + 0.5, z);
        q.rotation.y = ry + Math.PI / 2;
        q.scale.set(1.12, 1.15, 1);
        c.g.add(q);
      }
      parasols(c, { ry: ry, near: 16, far: 30, block: 60, colors: [["#3a8fd0", "#ffffff"], ["#e8583a", "#ffffff"]] });
      beachgoers(c, 120);
    },
  });

const anmok: Build = (night) =>
  slice(night, {
    gable: 0.25, area: "anmok", at: [37.7721, 128.9488], r: 330, port: 2.5, top: 50, cam: { yaw: 0.6, lift: 0.72, dist: 0.46, at: [10, -50] }, water: EAST, people: 1.5, noBridge: true, fill: { h: [7, 17], p: 0.9, w: [9, 15] }, park: ["pine", "pine", "pine", "bush"], wood: 2,
    extra: (c) => {
      const [x, z] = scatter(c, 1, (px, pz) => c.sand(px, pz) > 0.8 && c.d(px, pz) > 24 && c.d(px, pz) < 34, 0, [-40, -60, 60, 60])[0] ?? [0, 0], y = c.H(x, z), wh = c.kit.M("#f4f3ef", undefined, { roughness: 0.5 });
      // 커피잔 조형물 (흰 잔·검은 손잡이) + 나무 데크 길
      const n = inward(c, x, z);
      c.b.add(new THREE.LatheGeometry([[0, 0.2], [1.5, 0.2], [2.1, 1], [2.6, 2.2], [2.75, 2.5], [2.6, 2.5], [2.4, 2.2], [0, 2]].map(([a, b]) => new THREE.Vector2(a, b)), 30).translate(x, y, z), wh);
      c.b.add(new THREE.CylinderGeometry(2.4, 2.4, 0.1, 28).translate(x, y + 2.15, z), c.kit.M("#4a2c1c"));
      c.b.add(new THREE.TorusGeometry(0.85, 0.2, 8, 20, 4).rotateZ(-2).translate(x + 3.1, y + 1.4, z), c.kit.M("#26282a"));
      walkway(c, [[x + n[0] * 4, z + n[1] * 4], [x + n[0] * 40, z + n[1] * 40]], 3.4, (px, pz) => c.H(px, pz) + 0.3, { floor: "#9a6a52", folk: 0.15 });
      parasols(c, { ry: 0.7, near: 16, far: 28, block: 70, colors: [["#e7a23a", "#e8c04a"], ["#3aa0c8", "#ffffff"]] });
      beachgoers(c, 150);
      // 강릉항 방파제 두 갈래: 붉은 등대·흰 등대
      const A = mole(c, [c.at(37.7719, 128.9515), c.at(37.7731, 128.9527), c.at(37.7739, 128.9523)], 8, { out: 1 });
      lighthouse(c, A.x, A.y, A.z, 9, 1.4, { body: "#d0382c" });
      shoreRocks(c, { per: 0.5, size: [1, 2.6], ok: (px) => px > 180 });
    },
  });

const badabuchae: Build = (night) =>
  slice(night, {
    area: "jeongdongjin", at: [37.6838, 129.0452], r: 250, cliff: 26, top: 90, cam: { yaw: 0.85, lift: 0.7, dist: 0.5, at: [60, 0] }, water: { deep: "#0f5a66", shallow: "#3fa39a", wave: 1.3 }, forest: () => true, maxTrees: 2600, bareRock: 1.9, rockColor: "#a8794f", bare: "#8d8f66", cars: 0.3, noBridge: true,
    extra: (c) => {
      coastWalk(c, "#7d5238", 2, 60);
      // 물가의 비스듬히 켜켜이 선 바위
      const m = rockMaterial("#a87f5a", { unit: 1.2, moss: 0.05, layer: 0.8, wet: c.sea + 1.2 });
      scatter(c, 60, (x, z) => c.d(x, z) < 2 && c.d(x, z) > -13, 5).forEach(([x, z], i) => {
        const s = 2 + c.rnd() * 4, o = new THREE.Mesh(boulderGeo(i % 9, 2), m);
        o.scale.set(s * 1.6, s * 0.8, s * 0.7);
        o.rotation.set(0.5, 0.6 + c.rnd() * 0.5, 0.55);
        o.position.set(x, c.sea + s * 0.2, z);
        o.castShadow = o.receiveShadow = true;
        c.g.add(o);
      });
      shoreRocks(c, { per: 1.5, size: [1, 4.4], color: "#a08063" });
    },
  });

const daepo: Build = (night) =>
  slice(night, {
    bare: "#aaa69c", gable: 0.15, area: "sokcho", at: [38.1745, 128.6086], r: 330, port: 2.4, top: 60, cam: { yaw: 0.35, lift: 0.7, dist: 0.48, at: [20, -20] }, water: { deep: "#123f63", shallow: "#3a7f96" }, noBridge: true, fill: { h: [7, 16], p: 0.8, w: [10, 16] }, people: 1.5,
    extra: (c) => {
      let i = 0;
      for (const [x, z] of scatter(c, 44, (x, z) => c.d(x, z) < -3.5 && c.d(x, z) > -9 && Math.hypot(x, z) < 240, 8)) {
        const n = inward(c, x, z);
        fisher(c, x, z, 10 + c.rnd() * 6, Math.atan2(-n[1], n[0]) + (c.rnd() < 0.5 ? 0 : Math.PI), i++);
      }
      // 흰 사장교 보행 다리: 물길을 가로질러
      let best: [number, number, number, number, number] | null = null;
      for (const [x, z] of scatter(c, 60, (x, z) => c.d(x, z) < -24 && Math.hypot(x, z) < 200))
        for (let a = 0; a < 12; a++) {
          const dx = Math.cos((a / 12) * Math.PI), dz = Math.sin((a / 12) * Math.PI);
          let p = 0, q = 0;
          while (p < 160 && c.d(x + dx * p, z + dz * p) < 2) p += 2;
          while (q < 160 && c.d(x - dx * q, z - dz * q) < 2) q += 2;
          if (p < 158 && q < 158 && p + q > 80 && (!best || p + q < best[4])) best = [x + dx * p, z + dz * p, x - dx * q, z - dz * q, p + q];
        }
      if (best) {
        const [ax, az, bx, bz, L] = best, w = c.kit.M("#f1f4f5", undefined, { roughness: 0.45 }), st = c.kit.M("#dfe5e8"), Y = (t: number) => c.sea + 5 + 3.4 * Math.sin(Math.PI * t), n: P2 = [-(bz - az) / L, (bx - ax) / L];
        walkway(c, [[ax, az], [bx, bz]], 4, (_x, _z, t) => Y(t), { floor: "#b9ab94", rail: "#dfe5e8", folk: 0.12, thick: 0.6 });
        for (const f of [0.3, 0.7]) {
          const x = ax + (bx - ax) * f, z = az + (bz - az) * f, lean = f < 0.5 ? -1 : 1, top = V(x + ((bx - ax) / L) * lean * 9, c.sea + 34, z + ((bz - az) / L) * lean * 9);
          for (const s of [-1, 1]) {
            c.b.add(beam(V(x + n[0] * s * 3, c.sea - 1, z + n[1] * s * 3), top, 1.1, 1.1), w);
            for (let k = 1; k <= 9; k++) {
              const u = f - lean * k * 0.034;
              c.b.add(beam(top, V(ax + (bx - ax) * u + n[0] * s * 1.9, Y(u) + 0.2, az + (bz - az) * u + n[1] * s * 1.9), 0.09, 0.09), st);
            }
          }
        }
      }
      const a = scatter(c, 1, (x, z) => c.d(x, z) > 4 && c.d(x, z) < 14 && c.what(x, z) === 0 && x < 40, 0, [-120, -120, 60, 80])[0];
      if (a) letters(c, "대포항", 9, a[0], c.H(...a) + 6, a[1], 0.4, { bg: "#1d4f86", glow: "#ffffff" });
    },
  });

/** 소나무 띠 + 모래사장 + 옥빛 바다 (강원 해수욕장 공통) */
const eastBeach = (o: { area: string; at: [number, number]; r?: number; cam?: DioModel["cam"]; ry: number; colors?: [string, string][]; people?: number; near?: number; far?: number; fill?: Parameters<typeof slice>[1]["fill"]; port?: number; forest?: (x: number, z: number) => boolean; maxTrees?: number; extra?: (c: SliceCtx) => void | Promise<unknown>; top?: number; clear?: [number, number, number][]; tall?: Parameters<typeof slice>[1]["tall"]; cliff?: number }): Build => (night) =>
  slice(night, {
    gable: 0.45, area: o.area, at: o.at, r: o.r ?? 420, port: o.port, cliff: o.cliff, top: o.top ?? 60, water: EAST, open: true, cam: { yaw: 0.8, lift: 0.7, dist: 0.46, ...o.cam }, people: 1.1, park: ["pine", "pine", "pine", "bush"], wood: 3, forest: o.forest, maxTrees: o.maxTrees ?? 2600, noBridge: true, fill: o.fill, clear: o.clear, tall: o.tall, rockColor: "#ac9c84", bareRock: 1.2,
    extra: async (c) => {
      if (o.colors) parasols(c, { ry: o.ry, near: o.near ?? 16, far: o.far ?? 30, block: 76, colors: o.colors });
      beachgoers(c, o.people ?? 150);
      await o.extra?.(c);
    },
  });

const gyeongpo = eastBeach({
  area: "gyeongpo", at: [37.8042, 128.9088], r: 430, ry: 0.85, port: 2, top: 90, cam: { yaw: 0.9, dist: 0.4, at: [0, -60] }, fill: { h: [8, 22], p: 0.7, w: [12, 20] },
  colors: [["#2f7fd0", "#ffffff"], ["#f0c23a", "#ffffff"], ["#e8583a", "#ffffff"]], people: 230, clear: [[37.80427, 128.90775, 46]],
  extra: (c) => {
    // 스카이베이: 나란한 흰 두 탑을 꼭대기 배 모양 스카이덱이 잇는 호텔
    const [x, y, z] = pos(c, 37.80427, 128.90775), ry = 0.86, wh = c.kit.M("#f1f2f0", undefined, { roughness: 0.5 }), gl = c.kit.M(c.night ? "#ffe2a8" : "#5f7f90", undefined, c.night ? { emissive: new THREE.Color("#ffcf80"), emissiveIntensity: 0.55 } : { roughness: 0.12, metalness: 0.45 });
    const B = (w: number, h: number, d: number, m: THREE.Material, u: number, v: number, w0: number) => c.b.box(w, h, d, m, x + u * Math.cos(ry) + w0 * Math.sin(ry), y + v, z - u * Math.sin(ry) + w0 * Math.cos(ry), ry);
    B(92, 11, 34, wh, 0, 0, 0);
    B(92.3, 6, 34.3, gl, 0, 2, 0);
    for (const s of [-1, 1]) {
      B(34, 58, 17, gl, s * 27, 11, 0);
      for (let k = 0; k <= 17; k++) B(35, 0.7, 18.2, wh, s * 27, 11 + k * 3.4, 0);
      for (const e of [-17.4, 17.4]) B(1, 59, 18.4, wh, s * 27 + e, 11, 0);
    }
    const sh = new THREE.Shape();
    sh.moveTo(-54, 0);
    sh.quadraticCurveTo(-30, 13, 0, 13).quadraticCurveTo(30, 13, 54, 0).quadraticCurveTo(30, -13, 0, -13).quadraticCurveTo(-30, -13, -54, 0);
    c.b.add(new THREE.ExtrudeGeometry(sh, { depth: 4, bevelEnabled: true, bevelSize: 1, bevelThickness: 1, bevelSegments: 2, curveSegments: 16 }).rotateX(-Math.PI / 2).rotateY(ry).translate(x, y + 70, z), wh);
    B(70, 0.3, 9, c.kit.M("#4fc3dd", undefined, { roughness: 0.08 }), 0, 75.1, 0);
    // 소나무를 인 거울 공 조형물·그네
    const s0 = scatter(c, 5, (px, pz) => c.sand(px, pz) > 0.6 && c.d(px, pz) > 44 && c.d(px, pz) < 58, 30), mir = c.kit.M("#dfe8ec", undefined, { metalness: 1, roughness: 0.04 }), stl = c.kit.M("#8d979c", undefined, { roughness: 0.4 });
    s0.forEach(([px, pz], i) => {
      const py = c.H(px, pz);
      if (i === 0) {
        c.b.add(new THREE.SphereGeometry(1.5, 32, 20).translate(px, py + 1.5, pz), mir);
        for (const [a, q] of [[1, 0.5], [2.4, 0.7], [4.4, 0.6]]) c.b.add(new THREE.SphereGeometry(q, 20, 14).translate(px + Math.cos(a) * 3.2, py + q, pz + Math.sin(a) * 3.2), mir);
        c.b.tree(px, py + 2.7, pz, 2.6, "pine");
      } else {
        for (const s of [-1, 1]) for (const t of [-1, 1]) c.b.add(beam(V(px + s * 1.7, py, pz + t * 1.1), V(px + s * 1.4, py + 3.2, pz), 0.18, 0.18), stl);
        c.b.box(3, 0.16, 0.16, stl, px, py + 3.1, pz);
        for (const s of [-0.9, 0.9]) c.b.box(0.04, 2.3, 0.04, stl, px + s, py + 0.8, pz);
        c.b.box(2, 0.12, 0.6, c.kit.M("#a5764c"), px, py + 0.7, pz);
      }
    });
  },
});

const jukdo = eastBeach({
  area: "jukdo", at: [37.9739, 128.7607], r: 380, ry: 0.5, port: 3, cam: { yaw: 0.8, dist: 0.48, at: [10, 20] }, fill: { h: [4, 13], p: 0.85, w: [8, 14] }, top: 70,
  forest: (x, z) => z > 160 && x > 90, colors: [["#f2d23a", "#ffffff"], ["#3aa0c8", "#ffffff"]], near: 30, far: 40, people: 130,
  extra: (c) => {
    surf(c, scatter(c, 9, (x, z) => c.sand(x, z) > 0.8 && c.d(x, z) > 38 && c.d(x, z) < 56, 34), 110, [-12, -64]);
    jukdoTower(c);
    shoreRocks(c, { per: 1, size: [1.2, 5], color: "#b5a68c", ok: (_x, z) => z > 120 });
  },
});

/** 죽도전망대: 흰 강관을 비틀어 엮은 원뿔대 탑 + 나선 계단 */
function jukdoTower(c: SliceCtx) {
  const [x, y, z] = pos(c, 37.97156, 128.76408), w = c.kit.M("#eef1f2", undefined, { roughness: 0.4 }), H = 19, N = 18, L = 12;
  const p = (i: number, l: number, s: number) => {
    const t = l / L, r = 6.4 - 2.6 * Math.sin(t * 2.2) * 0.9 + t * 0.9, a = (i / N) * 6.2832 + s * t * 1.5;
    return V(x + Math.cos(a) * r, y + t * H, z + Math.sin(a) * r);
  };
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) for (let l = 0; l < L; l++) c.b.add(beam(p(i, l, s), p(i, l + 1, s), 0.16, 0.16), w);
  for (const l of [3, 6, 9, 12]) for (let i = 0; i < N * 2; i++) c.b.add(beam(p(i / 2, l, 0), p((i + 1) / 2, l, 0), 0.16, 0.16), w);
  for (let i = 0; i < 90; i++) {
    const a = i * 0.26, t = i / 90;
    c.b.box(1.5, 0.1, 0.5, c.kit.M("#b9c0c3"), x + Math.cos(a) * 2.2, y + t * H, z + Math.sin(a) * 2.2, -a);
  }
  for (const h of [H * 0.72, H]) c.b.add(new THREE.CylinderGeometry(4.2, 4.2, 0.3, 30).translate(x, y + h, z), c.kit.M("#d5dadc"));
  c.b.add(new THREE.CylinderGeometry(0.45, 0.5, H, 12).translate(x, y + H / 2, z), w);
}

const jukdojeong: Build = (night) =>
  slice(night, {
    gable: 0.6, area: "jukdo", at: [37.9717, 128.7634], r: 210, cliff: 16, top: 60, water: { ...EAST, wave: 1.2 }, cam: { yaw: 0.75, lift: 0.75, dist: 0.56, at: [10, 0] }, forest: (x, z) => z > -60 && x > -70 && z < 105 - x * 0.35, maxTrees: 1500, bareRock: 1.3, rockColor: "#b9aa8f", bare: "#8d8f66", noBridge: true, fill: { h: [4, 11], p: 0.8 },
    extra: (c) => {
      jukdoTower(c);
      const [x, y, z] = pos(c, 37.9713, 128.7633), g = new THREE.Group(), q = new (c.b.constructor as new () => typeof c.b)();
      hexPavilion(c.kit, q, 4.4, 1, 3.2, 3.2);
      q.build(g);
      g.position.set(x, y, z);
      c.g.add(g);
      coastWalk(c, "#8a6a4c", 2, 40);
      // 파도에 깎인 둥근 흰 화강암
      const m = rockMaterial("#c3b59c", { unit: 1.6, moss: 0.02, wet: c.sea + 1 });
      scatter(c, 70, (px, pz) => c.d(px, pz) < 4 && c.d(px, pz) > -11 && c.sand(px, pz) < 0.1, 4).forEach(([px, pz], i) => {
        const s = 2 + c.rnd() * 3.6;
        crag(c, m, px, c.sea - 0.6, pz, [s * 1.2, s * 0.8, s], c.rnd() * 6, boulderGeo(i % 11, 2));
      });
      surf(c, scatter(c, 2, (px, pz) => c.sand(px, pz) > 0.8 && c.d(px, pz) > 20, 20), 26, [-12, -50]);
    },
  });

const songjiho = eastBeach({
  area: "songjiho", at: [38.3335, 128.5305], r: 470, ry: 0.35, top: 50, cam: { yaw: -0.95, dist: 0.46, at: [20, -40] }, colors: [["#3aa0c8", "#ffffff"], ["#f0c23a", "#ffffff"]], near: 18, far: 28, people: 110, port: 3, cliff: 12,
  extra: (c) => {
    // 죽도: 풀로 덮인 납작한 바위섬
    const [x, z] = c.at(38.33545, 128.53475), R = Array.from({ length: 20 }, (_, i) => [x + Math.cos(i / 3.183) * (118 + 18 * Math.sin(i * 1.3)), z + Math.sin(i / 3.183) * (62 + 11 * Math.sin(i * 2.1))] as P2);
    if (c.d(x, z) < 0) {
      const I = isle(c, R, 26, { flat: 0.35, crag: 0.5, color: "#a49a86", moss: 1, steep: 0.6 });
      scatter(c, 120, (px, pz) => Math.hypot((px - x) / 84, (pz - z) / 40) < 1, 4, [x - 90, z - 44, x + 90, z + 44]).forEach(([px, pz]) => c.b.tree(px, I.top(px, pz) - 0.3, pz, 2.4 + c.rnd() * 3, c.rnd() < 0.6 ? "bush" : "pine"));
    }
    shoreRocks(c, { per: 0.8, size: [1.2, 4.6], ok: (px, pz) => Math.hypot(px - x, pz - z) < 170 });
    // 야영장 나무 데크
    for (const [px, pz] of scatter(c, 34, (px, pz) => c.d(px, pz) > 60 && c.d(px, pz) < 59.9 + 40 && [0, 4].includes(c.what(px, pz)), 9)) c.b.box(5, 0.4, 4, c.kit.M("#a98a66", undefined, { roughness: 0.95 }), px, c.H(px, pz), pz, 0.35);
    lifeguard(c, 4);
  },
});

/** 연두색 안전요원 망루 */
function lifeguard(c: SliceCtx, n: number) {
  const m = c.kit.M("#7fc4a4", undefined, { roughness: 0.6 });
  for (const [x, z] of scatter(c, n, (x, z) => c.sand(x, z) > 0.8 && c.d(x, z) > 12 && c.d(x, z) < 20, 60)) {
    const y = c.H(x, z);
    for (const s of [-1, 1]) for (const t of [-1, 1]) c.b.add(beam(V(x + s * 1.2, y, z + t * 1.2), V(x + s * 0.9, y + 3.6, z + t * 0.9), 0.14, 0.14), m);
    c.b.box(2.2, 0.15, 2.2, m, x, y + 2.2, z);
    c.b.box(2.6, 0.14, 2.6, c.kit.M("#eef2ee"), x, y + 3.6, z);
    c.b.folk(x, y + 2.35, z, 0);
  }
}

const hwajinpo = eastBeach({
  area: "hwajinpo", at: [38.4768, 128.4392], r: 480, ry: 0.55, cam: { yaw: 0.75, dist: 0.48, at: [40, 60] }, top: 60, colors: [["#3aa0c8", "#ffffff"], ["#e8583a", "#ffffff"]], near: 16, far: 26, people: 130, cliff: 14, maxTrees: 3600, port: undefined, clear: [[38.4741, 128.44354, 14]],
  extra: async (c) => {
    // 화진포의 성 (지도와 같은 블렌더 모형)
    const [x, y, z] = pos(c, 38.4741, 128.44354), g = new THREE.Group();
    g.position.set(x, y, z);
    c.g.add(g);
    await lmInto(g, "hwajinpo-castle", c.night, [-42, -42, 42, 9, 32]);
    shoreRocks(c, { per: 0.8, size: [1.2, 4.6], ok: (px, pz) => pz > 240 && px > 120 });
  },
});

const naksanBeach = eastBeach({
  area: "naksan", at: [38.1158, 128.6352], r: 430, ry: 0.55, port: 2.5, cam: { yaw: 0.8, dist: 0.42, at: [60, 0] }, top: 90, fill: { h: [7, 24], p: 0.75, w: [12, 20] }, people: 170,
  extra: (c) => {
    const S: P2[] = [];
    for (const [x, z] of scatter(c, 170, (x, z) => c.sand(x, z) > 0.8 && c.d(x, z) > 18 && c.d(x, z) < 34, 5.4)) S.push([x, z]);
    strawParasols(c, S);
    const e = mole(c, [c.at(38.1191, 128.6349), c.at(38.1189, 128.6372), c.at(38.1181, 128.6385)], 7, { out: 1 });
    lighthouse(c, e.x, e.y, e.z, 8, 1.2, { body: "#d0382c" });
    // 짙은 유리 고층 숙박 건물은 지도 자료 높이 그대로
    lifeguard(c, 3);
  },
});

const hajodaeBeach = eastBeach({
  area: "hajodae", at: [38.0227, 128.7282], r: 380, ry: 0.35, port: 3, cam: { yaw: 0.55, dist: 0.46, at: [50, -40] }, top: 50, colors: [["#3a8fd0", "#ffffff"], ["#f0c23a", "#ffffff"], ["#e8583a", "#ffffff"]], near: 16, far: 28, people: 150, cliff: 14, fill: { h: [4, 12], p: 0.7 },
  extra: (c) => {
    const L = scatter(c, 1, (x, z) => c.sand(x, z) > 0.8 && c.d(x, z) > 34 && c.d(x, z) < 44, 0, [-160, -200, 0, 60])[0];
    if (L) blockLetters(c, "HAJODAE BEACH", 2.4, L[0], L[1], 0.5, [..."HAJODAE "].map(() => "#2f9fd8").concat([..."BEACH"].map(() => "#f2c81e")));
    // 하조대전망대 스카이워크 (실제 윤곽)와 그리로 오르는 데크
    const D = ring(c, SHAPES.hajodaeDeck), y = pos(c, 38.02225, 128.72915)[1];
    const top = Math.max(y, c.sea + 9) + 2;
    skyDeck(c, D, top, { floor: "#c3ccd0", rail: "#e9edef", legs: 8 });
    for (const k of ["hajodaeWalk0", "hajodaeWalk1"] as const) walkway(c, ring(c, SHAPES[k]), 2.4, (px, pz) => Math.max(c.H(px, pz), c.sea) + 1.2, { floor: "#9a7a58", legs: 5, folk: 0.08 });
    shoreRocks(c, { per: 1.1, size: [1.2, 5], color: "#b8a27c", ok: (px) => px > 60 });
    const [lx, ly, lz] = pos(c, 38.0236, 128.7318);
    if (c.d(lx, lz) > 0) lighthouse(c, lx, ly, lz, 9, 1.4);
    lifeguard(c, 3);
  },
});

export const BUILD14: Record<string, Build> = {
  "gwangalli-beach": gwangalli,
  "millak-park": millak,
  "songdo-beach": songdoBeach,
  "songdo-cablecar": songdoCable,
  "blueline-park": bluelinePark,
  cheongsapo,
  igidae,
  "dadaepo-beach": dadaepo,
  molundae,
  "songjeong-beach": songjeong,
  huinnyeoul,
  sodol,
  "jeongdongjin-station": jeongdongjin,
  "anmok-coffee": anmok,
  badabuchae,
  "daepo-port": daepo,
  "gyeongpo-beach": gyeongpo,
  "jukdo-beach": jukdo,
  jukdojeong,
  "songjiho-beach": songjiho,
  "hwajinpo-beach": hwajinpo,
  "naksan-beach": naksanBeach,
  "hajodae-beach": hajodaeBeach,
};
