/**
 * 18차: 제주의 이름난 건축물 — 관광공사 사진과 대조해 실물 크기로 다시 지음.
 * 자리·윤곽은 OpenStreetMap (말등대 두 곳·새연교·풍력발전기·오설록·관덕정·방주교회 점). 방주교회의 방향은 자료가 없어 어림.
 * `both`: 지도에는 건물만, '디오라마로 보기' 창에는 실제 지도 조각 위에.
 */
import * as THREE from "three";
import { both, feetOf, type Put } from "./dioramaBuildings";
import { eaveY, hall, rng, roof, steps, strut, type RoofOpt } from "./dioramaKit";
import { rockMaterial } from "./dioramaLook";
import { centered, type DioModel } from "./dioramaModels";
import { foam, haru, mix, pts, rows, sm, type P2 } from "./dioramaNature";
import { boulder, clear } from "./dioramaParks";
import { along, lit, V, yacht } from "./dioramaProps";
import { fisher, scatter, tetrapods } from "./dioramaProps2";
import { shoreRocks, type SliceCtx } from "./dioramaSlice";

type Build = (night: boolean) => DioModel;
type V3 = [number, number, number];

// ───────── 도구

/** 고리(같은 점 수)들을 차례로 잇는 각진 덩어리. 앞뒤 뚜껑 */
function shell(R: V3[][], cap: [boolean, boolean] = [true, true]) {
  const T: V3[] = [], n = R[0].length;
  for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < n; i++) {
    const a = R[k][i], b = R[k][(i + 1) % n], c = R[k + 1][(i + 1) % n], d = R[k + 1][i];
    T.push(a, b, c, a, c, d);
  }
  const lid = (r: V3[], f: boolean) => {
    const m = r.reduce<V3>((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0]);
    for (let i = 0; i < n; i++) T.push(...((f ? [m, r[i], r[(i + 1) % n]] : [m, r[(i + 1) % n], r[i]]) as V3[]));
  };
  if (cap[0]) lid(R[0], false);
  if (cap[1]) lid(R[R.length - 1], true);
  return tris(T, true);
}
/** 삼각형 점들 → 모양 (넓이 없는 면은 뺌, solid 면 바깥을 보게 뒤집음) */
function tris(T: V3[], solid = false, uv?: (p: V3, n: THREE.Vector3) => [number, number]) {
  let vol = 0;
  const pos: number[] = [], a = V(0, 0, 0), b = V(0, 0, 0), n = V(0, 0, 0), U: number[] = [], keep: V3[][] = [];
  for (let i = 0; i < T.length; i += 3) {
    const [p, q, r] = [T[i], T[i + 1], T[i + 2]];
    n.crossVectors(a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]), b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]));
    if (n.lengthSq() < 1e-9) continue;
    vol += n.x * p[0] + n.y * p[1] + n.z * p[2];
    keep.push([p, q, r]);
  }
  for (const [p, q, r] of keep) {
    const t = solid && vol < 0 ? [p, r, q] : [p, q, r];
    n.crossVectors(a.set(t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]), b.set(t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2])).normalize();
    for (const v of t) {
      pos.push(...v);
      U.push(...(uv ? uv(v, n) : ([Math.abs(n.x) > Math.abs(n.z) ? v[2] : v[0], Math.abs(n.y) > 0.7 ? v[2] : v[1]] as [number, number])));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}
/** 자리·방향을 정한 자: u = 앞(+x), v = 옆(+z) */
const frameAt = (p: Put, x: number, y: number, z: number, ry: number) => {
  const cs = Math.cos(ry), sn = Math.sin(ry), at = (u: number, v: number): P2 => [x + u * cs + v * sn, z - u * sn + v * cs];
  return {
    y,
    at,
    add: (g: THREE.BufferGeometry, m: THREE.Material) => p.b.add(g.rotateY(ry).translate(x, y, z), m),
    box: (w: number, h: number, d: number, m: THREE.Material, u: number, py: number, v: number, a = 0) => {
      const [X, Z] = at(u, v);
      p.b.box(w, h, d, m, X, y + py, Z, ry + a);
    },
    bar: (m: THREE.Material, a: V3, b: V3, w: number, h = w) => {
      const [ax, az] = at(a[0], a[2]), [bx, bz] = at(b[0], b[2]);
      strut(p.b, m, ax, y + a[1], az, bx, y + b[1], bz, w, h);
    },
  };
};
type Frame = ReturnType<typeof frameAt>;
/** 난간: 점들을 잇는 기둥 + 가로대 */
const rail = (f: Frame, L: V3[], post: THREE.Material, bar: THREE.Material, h: number, n: number, gap = 1.8, w = 0.09) => {
  L.slice(1).forEach((b, i) => {
    const a = L[i], q = Math.hypot(b[0] - a[0], b[2] - a[2]), k = Math.max(1, Math.round(q / gap));
    for (let j = 0; j <= k; j++) {
      const t = j / k, x = mix(a[0], b[0], t), y = mix(a[1], b[1], t), z = mix(a[2], b[2], t);
      f.bar(post, [x, y, z], [x, y + h, z], w);
    }
    for (let j = 1; j <= n; j++) f.bar(j === n ? bar : post, [a[0], a[1] + (h * j) / n, a[2]], [b[0], b[1] + (h * j) / n, b[2]], j === n ? w * 1.2 : w * 0.55);
  });
};

// ───────── 이호테우 말등대: 방파제 끝에 마주 선 빨간 말·하얀 말 (OSM 바닥 8×5.6m, 키 15m)

/** 팔각 단면: 앞뒤 u0~u1, 옆 반너비 v, 모서리 깎기 k */
const oct = (y: number, u0: number, u1: number, v: number, k: number): V3[] => [[u0 + k, y, v], [u1 - k, y, v], [u1, y, v - k], [u1, y, -v + k], [u1 - k, y, -v], [u0 + k, y, -v], [u0, y, -v + k], [u0, y, v - k]];

function horse(p: Put, x: number, y: number, z: number, ry: number, color: string) {
  const { kit, night } = p, B = 3.5, f = frameAt(p, x, y + B, z, ry), m = kit.M(color, undefined, { roughness: 0.55 }), con = kit.M("#b3aa97", undefined, { roughness: 0.95 }), dk = kit.M("#2b2422", undefined, { roughness: 0.6 }), brown = kit.M("#5d4433", undefined, { roughness: 0.7 }), gl = lit(kit, night, night ? "#ffe2a0" : "#9fb4ba", 0.9, { roughness: 0.15 });
  // 콘크리트 단과 뭍 쪽 계단
  f.add(shell([oct(-B - 2.5, -6.6, 6.2, 5.9, 1.6), oct(0, -5.6, 5.4, 4.9, 1.5)]), con);
  const n = 12, run = 0.42;
  for (let i = 0; i < n; i++) f.box(run, B - (i * B) / n + 1, 3.2, con, 5.5 + (i + 0.5) * run, -B - 1, -1.6);
  for (const s of [-1, 1]) rail(f, [[5.4, 0, -1.6 + s * 1.6], [5.4 + n * run, -B + 0.2, -1.6 + s * 1.6]], brown, brown, 1.15, 2, 1.4, 0.13);
  rail(f, [[5.4, 0, 0.1], [5.4, 0, 3.4], [3.9, 0, 4.8], [-4, 0, 4.8], [-5.4, 0, 3.4], [-5.4, 0, -3.4], [-4, 0, -4.8], [3.9, 0, -4.8], [5.4, 0, -3.3]], brown, brown, 1.2, 2, 1.7, 0.14);
  // 몸통과 다리: 옆모습을 두께만큼 뽑음 (앞다리는 아래로 좁아지는 큰 덩어리, 뒷다리 사이는 트임)
  const side = new THREE.Shape(([[-4, 5.35], [-4, 4], [-3.5, 2.4], [-3.3, 0], [-1.75, 0], [-1.85, 1.5], [-1.5, 2.45], [-0.85, 2.75], [-0.1, 2.75], [0.45, 2.2], [0.75, 0], [3.2, 0], [3.9, 3.8], [4, 5.35]] as P2[]).map(([a, b]) => new THREE.Vector2(a, b)));
  f.add(new THREE.ExtrudeGeometry(side, { depth: 4.6, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.4, bevelSegments: 1 }).translate(0, 0, -2.3), m);
  for (const s of [-1, 1]) f.box(0.95, 1.95, 0.1, dk, 2, 0.02, s * 2.73);
  // 등: 난간 두른 평평한 단
  f.box(4.6, 0.25, 5, m, -1.8, 5.45, 0);
  rail(f, [[0.4, 5.7, 2.35], [-3.95, 5.7, 2.35], [-3.95, 5.7, -2.35], [0.4, 5.7, -2.35]], m, m, 1.05, 3, 0.75, 0.08);
  // 목: 위로 갈수록 좁아지는 팔각 기둥, 앞으로 내민 머리
  f.add(shell([oct(5.4, -0.4, 4.1, 2.5, 0.7), oct(6.6, 0, 4.05, 2.15, 0.65), oct(10.2, 1.05, 3.55, 1.45, 0.45), oct(10.75, 0.85, 4.15, 1.6, 0.5), oct(11.7, 0.85, 4.35, 1.6, 0.5), oct(12, 1.05, 4.05, 1.4, 0.45)]), m);
  for (const s of [-1, 1]) {
    f.add(new THREE.CylinderGeometry(0.33, 0.33, 0.12, 18).rotateX(Math.PI / 2).translate(2.35, 8.9, s * 1.72), dk);
    f.add(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 16).rotateX(Math.PI / 2).translate(2.35, 8.9, s * 1.75), gl);
    f.add(shell([oct(11.9, 1.1, 1.6, 0.2, 0.08), oct(12.7, 1.15, 1.35, 0.06, 0.02)]).translate(0, 0, s * 1.05), m); // 귀
  }
  // 등롱
  const L = 2.5;
  f.add(new THREE.CylinderGeometry(1.45, 1.35, 0.25, 16).translate(L, 12.12, 0), m);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.2832, b = ((i + 1) / 12) * 6.2832, P = (q: number, h: number, r = 1.32): V3 => [L + Math.cos(q) * r, h, Math.sin(q) * r];
    f.bar(m, P(a, 12.2), P(a, 13.05), 0.06);
    f.bar(m, P(a, 13.05), P(b, 13.05), 0.07);
    f.bar(m, P(a, 12.65), P(b, 12.65), 0.05);
    if (i % 2) f.bar(dk, P(a, 12.2, 0.78), P(a, 13.9, 0.78), 0.08);
  }
  f.add(new THREE.CylinderGeometry(0.72, 0.72, 1.6, 16).translate(L, 13.05, 0), gl);
  f.add(new THREE.CylinderGeometry(0.5, 0.86, 0.3, 16).translate(L, 13.98, 0), m);
  f.add(new THREE.SphereGeometry(0.62, 16, 6, 0, 6.2832, 0, 1.5708).scale(1, 0.75, 1).translate(L, 14.1, 0), m);
  f.add(new THREE.CylinderGeometry(0.05, 0.07, 1, 6).translate(L, 14.9, 0), m);
  return f;
}
/** 지도에 놓을 땐 조각이 없으니 테트라포드에 꼭 필요한 것만 */
const stub = (p: Put) => p.c ?? ({ r: 999, rnd: rng(5), g: p.g } as unknown as SliceCtx);

const RED: P2 = [33.5018455, 126.4520345];
const horses = (p: Put) => {
  const W: P2 = [8.8, -86.1], T: V3[] = [], R = rng(9);
  horse(p, 0, p.H(0, 0), 0, 0.27, "#b52f36");
  horse(p, W[0], p.H(...W), W[1], 0.85, "#eef0ee");
  // 등대 단을 둘러싼 테트라포드 (계단 쪽은 비움)
  for (const [cx, cz, ry] of [[0, 0, 0.27], [W[0], W[1], 0.85]]) for (let k = 0; k < 4; k++) for (let i = 0; i < 22 + k * 5; i++) {
    const a = (i / (22 + k * 5)) * 6.2832 + R() * 0.1, d = Math.atan2(Math.sin(a + ry), Math.cos(a + ry)), q = 7.4 + k * 2.1 + R() * 0.8;
    if (Math.abs(d) < 0.62) continue;
    const x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q;
    T.push([x, p.H(cx, cz) + 1.9 - k * 0.95 + R() * 0.4, z]);
  }
  tetrapods(stub(p), T, 1.75, "#bcb09a");
};
const iho = both(RED, horses, {
  area: "iho", dem: "iho", at: [33.5021, 126.45235], r: 118, port: 2.6, top: 24, noBridge: true, people: 1.2, bare: "#c6c1b5", water: { deep: "#0f6a8c", shallow: "#47b3b4", wave: 1.1 }, cam: { yaw: 2.5, lift: 0.3, dist: 0.3, at: [-22, -4] },
  extra: (c) => {
    // 바깥 바다 쪽 물가를 따라 쌓은 테트라포드
    const T: V3[] = [], R = c.rnd, hb = (x: number, z: number) => x > -20 && z > -62 && z < 22 && x + z * 0.6 < 40;
    for (let x = -c.r + 2; x < c.r; x += 1.75) for (let z = -c.r + 2; z < c.r; z += 1.75) {
      const d = c.d(x, z);
      if (d > 1.2 || d < -5 || hb(x, z)) continue;
      T.push([x + (R() - 0.5), c.sea + 1.5 + d * 0.42 + (R() - 0.5) * 0.5, z + (R() - 0.5)]);
    }
    tetrapods(c, T, 1.7, "#b9ae99");
    // 항구 안 고깃배
    scatter(c, 13, (x, z) => hb(x, z) && c.d(x, z) < -6 && c.d(x, z) > -15, 9).forEach(([x, z], i) => (i % 4 ? fisher(c, x, z, 9 + R() * 4, 0.6 + R() * 0.4, i) : yacht(c, x, c.sea, z, 11, 0.7)));
    foam(c, { band: 5, k: 0.7 });
  },
}, { off: [-2.9, 4.3], feet: [[-6, -6, 6, 6], [2.8, -92, 14.8, -80]], keep: [70, 100], clears: [[0, 0, 12], [8.8, -86.1, 12]], pin: 17 });

// ───────── 새연교: 테우의 돛을 닮은 주탑과 외줄 케이블 (서귀포항 — 새섬, 다리 자리 OSM)

const YEON: P2 = [33.237649, 126.559595];
const cat = (P: P2[]) => (h: number) => {
  let i = 1;
  while (i < P.length - 1 && h > P[i][0]) i++;
  const [a, va] = P[i - 1], [b, vb] = P[i], p0 = P[Math.max(0, i - 2)], p3 = P[Math.min(P.length - 1, i + 1)], t = Math.max(0, Math.min(1, (h - a) / (b - a))), m1 = ((vb - p0[1]) / (b - p0[0])) * (b - a), m2 = ((p3[1] - va) / (p3[0] - a)) * (b - a), t2 = t * t, t3 = t2 * t;
  return va * (2 * t3 - 3 * t2 + 1) + m1 * (t3 - 2 * t2 + t) + vb * (3 * t2 - 2 * t3) + m2 * (t3 - t2);
};
const SAIL = cat([[0, 4.4], [6, 5.4], [12, 5.8], [18, 5.8], [24, 4.7], [30, 2.3], [35, -1], [39, -4.6], [43, -9.4]]), LENS = cat([[0, 2.3], [8, 3.1], [16, 3.5], [24, 3.1], [31, 2.1], [36, 1.1], [43, 0.25]]);
const saeyeon = (p: Put) => {
  // 자: u = 새섬 쪽, v = 항구(동북동) 쪽이 +
  const { kit, night, H } = p, ry = Math.atan2(-0.837, 0.5475), f = frameAt(p, 0, 0, 0, ry), S = -1; // 돌린 자의 +v 는 바다(서) 쪽
  const w = kit.M("#f1f2f0", undefined, { roughness: 0.42 }), deckM = kit.M("#8f3f30", undefined, { roughness: 0.85 }), hand = kit.M("#a9552f", undefined, { roughness: 0.6 }), wood = kit.M("#7c4a35", undefined, { roughness: 0.9 }), con = kit.M("#cfccc4", undefined, { roughness: 0.9 }), dk = kit.M("#4a3f3a", undefined, { roughness: 0.9 }), cable = kit.M("#dfe2e2", undefined, { roughness: 0.4, metalness: 0.4 });
  const glow = new THREE.MeshStandardMaterial({ color: night ? "#0c1440" : "#eef0ee", roughness: 0.4, emissive: new THREE.Color(night ? "#2a3cff" : "#000000"), emissiveIntensity: night ? 2.4 : 0 }), lamp = lit(kit, night, night ? "#fff0c8" : "#e9e6da", 1.4);
  const U0 = -94, U1 = 60, top = 9.6, end = H(...f.at(U1, 0)), y = (u: number) => (u < 0 ? mix(top, 0.25, Math.pow(u / U0, 1.75)) : mix(top, Math.max(1.5, end + 0.5), Math.pow(u / U1, 1.7))), half = (u: number) => 2.1 + 1.4 * Math.exp(-((u / 20) ** 2));
  // 상판: 붉은 마루 + 흰 옆 보, 밑은 세모 트러스
  const N = 62, us = Array.from({ length: N + 1 }, (_, i) => mix(U0, U1, i / N));
  for (let i = 0; i < N; i++) {
    const a = us[i], b = us[i + 1], A = half(a), B = half(b), ya = y(a), yb = y(b), d = 0.35;
    f.add(shell([[[a, ya, -A], [a, ya, A], [a, ya - d, A], [a, ya - d, -A]], [[b, yb, -B], [b, yb, B], [b, yb - d, B], [b, yb - d, -B]]], [i === 0, i === N - 1]), deckM);
    for (const s of [-1, 1]) {
      f.bar(w, [a, ya - 0.2, s * (A + 0.16)], [b, yb - 0.2, s * (B + 0.16)], 0.34, 0.62);
      for (let k = 1; k <= 5; k++) f.bar(k === 5 ? hand : w, [a, ya + 0.24 * k, s * (A + 0.12 + 0.1 * Math.sin(k * 0.6))], [b, yb + 0.24 * k, s * (B + 0.12 + 0.1 * Math.sin(k * 0.6))], k === 5 ? 0.13 : 0.045);
      for (const t of [0, 0.5]) {
        const u = mix(a, b, t), q = mix(A, B, t) + 0.12;
        f.bar(w, [u, y(u), s * q], [u, y(u) + 0.6, s * (q + 0.12)], 0.09);
        f.bar(w, [u, y(u) + 0.6, s * (q + 0.12)], [u, y(u) + 1.2, s * q], 0.09);
      }
      if (i % 2) f.box(0.5, 0.1, 0.06, lamp, (a + b) / 2, y((a + b) / 2) + 1.02, s * (A + 0.02));
    }
    const dp = (u: number) => 1.9 * sm(U0 + 14, U0 + 40, u) * sm(U1 - 4, U1 - 22, u) + 0.45;
    f.bar(w, [a, ya - dp(a), 0], [b, yb - dp(b), 0], 0.34);
    for (const s of [-1, 1]) {
      f.bar(w, [a, ya - 0.4, s * A * 0.92], [(a + b) / 2, (ya + yb) / 2 - dp((a + b) / 2), 0], 0.15);
      f.bar(w, [(a + b) / 2, (ya + yb) / 2 - dp((a + b) / 2), 0], [b, yb - 0.4, s * B * 0.92], 0.15);
    }
    if (i % 3 === 0) f.bar(lamp, [a, ya - 0.5, 0], [b, yb - 0.5, 0], 0.09);
  }
  // 둥근 받침 기둥
  for (const u of [-48, 38]) {
    const g = H(...f.at(u, 0)), t = y(u) - 2.3;
    if (t - g < 1.5) continue;
    f.add(new THREE.CylinderGeometry(1.7, 0.95, 1.5, 20).translate(u, t - 0.75, 0), con);
    f.add(new THREE.CylinderGeometry(0.9, 0.95, t - g + 0.6, 20).translate(u, (t + g) / 2 - 0.9, 0), con);
  }
  // 주탑 받침: 항구 쪽으로 내민 나무 마루와 계단식 단
  f.box(24, 0.5, 20, wood, -1, 0.35, S * 2);
  for (let k = 0; k < 7; k++) for (const s of [-9, 0, 9]) f.bar(dk, [-11 + k * 3.6, 0.4, S * 2 + s], [-11 + k * 3.6, -4.5, S * 2 + s], 0.45);
  for (let k = 0; k < 3; k++) f.box(9.4 - k * 1.4, 0.34, 14.6 - k * 1.4, dk, 0, 0.85 + k * 0.34, 0);
  rail(f, [[-13, 0.85, S * -8], [-13, 0.85, S * 12], [11, 0.85, S * 12], [11, 0.85, S * -8]], w, hand, 1.1, 3, 2, 0.08);
  const Y = 1.8, mv = S * -4.7;
  // 곧은 기둥 (바다 쪽), 꼭대기는 바늘처럼
  f.add(new THREE.LatheGeometry([[1.02, 0], [0.98, 16], [0.8, 34], [0.55, 39], [0.05, 47], [0.001, 47]].map(([r, h]) => new THREE.Vector2(r, h)), 24).translate(0, Y, mv), w);
  // 돛: 렌즈꼴로 벌어진 두 다리가 휘어 올라 기둥을 스쳐 지나감
  const M = 34, hs = Array.from({ length: M + 1 }, (_, i) => (i / M) * 43);
  for (const s of [-1, 1]) {
    const ring = (h: number): V3[] => {
      const t = h / 43, v = S * SAIL(h), u = s * LENS(h), dv = SAIL(Math.min(43, h + 0.4)) - SAIL(Math.max(0, h - 0.4)), l = Math.hypot(dv, 0.8), nx = 0.8 / l, ny = -dv / l, a = mix(0.95, 0.42, t) * (h > 38 ? mix(1, 0.12, (h - 38) / 5) : 1), b = mix(0.42, 0.2, t);
      return ([[-a, -b], [a, -b], [a, b], [-a, b]] as P2[]).map(([q, r]): V3 => [u + r, Y + h + ny * q, v + S * nx * q]);
    };
    f.add(shell(hs.map(ring)), w);
    // 안쪽 면의 불빛 띠
    for (let i = 0; i < M - 5; i++) f.bar(glow, [s * (LENS(hs[i]) - 0.42), Y + hs[i], S * SAIL(hs[i])], [s * (LENS(hs[i + 1]) - 0.42), Y + hs[i + 1], S * SAIL(hs[i + 1])], 0.16, 0.5);
  }
  // 돛살: 바깥으로 둥글게 부푼 가로 판 13개
  for (let k = 0; k < 13; k++) {
    const h = 4.2 + k * 2.55, L = LENS(h), v0 = SAIL(h), th = mix(0.5, 0.26, k / 12), Q = 8, C = Array.from({ length: Q + 1 }, (_, i): [number, number] => [mix(-L - 0.3, L + 0.3, i / Q), v0 + 0.7 + 1.15 * (1 - (2 * i / Q - 1) ** 2)]);
    f.add(shell(C.map(([u, v]): V3[] => [[u, Y + h, S * (v - 0.55)], [u, Y + h, S * (v + 0.3)], [u, Y + h + th, S * (v + 0.3)], [u, Y + h + th, S * (v - 0.55)]])), w);
    if (h < 34) f.add(shell(C.map(([u, v]): V3[] => [[u, Y + h - 0.12, S * (v - 0.5)], [u, Y + h - 0.12, S * (v + 0.2)], [u, Y + h - 0.02, S * (v + 0.2)], [u, Y + h - 0.02, S * (v - 0.5)]])), glow);
  }
  for (const h of [13.4, 19.4, 25, 30]) for (const s of [-1, 1]) f.bar(w, [0, Y + h, mv], [s * LENS(h), Y + h + 0.5, S * SAIL(h)], 0.34, 0.26);
  // 외줄 케이블 (기둥 쪽 난간으로만)
  [18, 27, 36, 46, 57].forEach((d, i) => {
    for (const s of [-1, 1]) {
      const u = s < 0 ? -d * 1.28 : Math.min(52, d * 0.92);
      f.bar(cable, [0, Y + 26 + i * 2.2, mv], [u, y(u) + 0.1, S * -(half(u) + 0.2)], 0.11);
    }
  });
  // 기둥을 감아 오르는 계단
  for (let i = 0; i < 34; i++) {
    const a = i * 0.36, h = Y + (i / 34) * (top - Y), R = 1.75, x = Math.cos(a) * R, z = Math.sin(a) * R;
    f.add(new THREE.BoxGeometry(1.5, 0.12, 0.62).rotateY(-a).translate(x, h, mv + z), w);
    f.bar(w, [Math.cos(a) * 2.45, h, mv + Math.sin(a) * 2.45], [Math.cos(a) * 2.45, h + 1.05, mv + Math.sin(a) * 2.45], 0.06);
    f.bar(hand, [Math.cos(a) * 2.45, h + 1.05, mv + Math.sin(a) * 2.45], [Math.cos(a + 0.36) * 2.45, h + 1.05 + (top - Y) / 34, mv + Math.sin(a + 0.36) * 2.45], 0.08);
  }
  if (night) p.tick.push((t) => {
    // 파랑 → 보라 → 청록으로 천천히
    const q = 0.63 + 0.07 * Math.sin(t * 0.25);
    glow.emissive.setHSL(q, 1, 0.52);
  });
  // 다리 위 사람들
  if (p.c) for (let i = 0; i < 26; i++) {
    const u = mix(U0 + 6, U1 - 4, p.c.rnd()), [x, z] = f.at(u, (p.c.rnd() - 0.5) * 2.8);
    p.b.folk(x, y(u), z, p.c.rnd() * 6.28);
  }
  return { f, y, U0 };
};
const saeyeongyo = both(YEON, saeyeon, {
  area: "seogwipo", dem: "saeyeongyo", at: [33.2378, 126.5594], r: 150,
  sculpt: (x, z, e) => mix(Math.min(e, 2.6), Math.max(e, 3 + 7 * sm(66, 96, z + x * 0.12)), sm(58, 74, z + x * 0.12) * (1 - sm(14, 4, Math.hypot(Math.max(0, Math.abs(x - 33) - 24), Math.max(0, Math.abs(z - 122) - 24))))),
  forest: (x, z) => z + x * 0.12 > 72 && !(Math.abs(x - 42) < 9 && z < 100), top: 52, noBridge: true, bare: "#aaa598", water: { deep: "#0d5b78", shallow: "#3c9fa3", wave: 1.05 }, wood: 1.2, park: ["pine", "bush", "leaf"], cam: { yaw: 2.5, lift: 0.26, dist: 0.32, at: [8, 24] },
  tint: [["#8b8578", (_x, _z, q) => q < 2.5]],
  extra: (c) => {
    const p: Put = { g: c.g, b: c.b, kit: c.kit, night: c.night, H: c.H, tick: c.tick, c }, [tx, tz] = c.at(...YEON), f = frameAt(p, tx, 0, tz, Math.atan2(-0.837, 0.5475));
    // 어귀 둥근 광장: 바큇살 무늬 바닥
    const [px, pz] = f.at(-107, 0), y = c.H(px, pz) + 0.08, A = c.kit.M("#b9b4a8", undefined, { roughness: 0.9 }), B = c.kit.M("#77736b", undefined, { roughness: 0.9 });
    const wedge = (r0: number, r1: number, a0: number, a1: number, m: THREE.Material, up: number) => {
      const P = (r: number, a: number): V3 => [px + Math.cos(a) * r, y + up, pz + Math.sin(a) * r], T: V3[] = [];
      for (let i = 0; i < 3; i++) {
        const u = mix(a0, a1, i / 3), v = mix(a0, a1, (i + 1) / 3);
        T.push(P(r0, u), P(r1, v), P(r1, u), P(r0, u), P(r0, v), P(r1, v));
      }
      c.b.add(tris(T), m);
    };
    for (let i = 0; i < 24; i++) for (let k = 0; k < 4; k++) wedge(1.2 + k * 2.9, 1.2 + (k + 1) * 2.9, (i / 24) * 6.2832, ((i + 1) / 24) * 6.2832, (i + k) % 2 ? A : B, 0);
    c.b.add(new THREE.CylinderGeometry(1.2, 1.3, 0.3, 24).translate(px, y + 0.1, pz), B);
    clear(c, (x, z) => { const u = (x - tx) * 0.5475 + (z - tz) * 0.837, v = (x - tx) * 0.837 - (z - tz) * 0.5475; return Math.hypot(x - px, z - pz) > 15 && !(u > -112 && u < 64 && Math.abs(v) < 12); });
    // 방파제 위 물결 의자와 가로등
    const st = c.kit.M("#d8d2c4", undefined, { roughness: 0.9 }), pole = c.kit.M("#2f3436", undefined, { roughness: 0.5 }), lamp = lit(c.kit, c.night, c.night ? "#ffe0a0" : "#efe9d8", 1.2);
    const W = Array.from({ length: 41 }, (_, i): P2 => [-78 + i * 1.5, -7 + 1.6 * Math.sin(i * 0.52)]);
    W.slice(1).forEach(([u, v], i) => {
      const [a, b] = f.at(...W[i]), [x, z] = f.at(u, v), g = c.H(x, z);
      if (c.d(x, z) > 1) strut(c.b, st, a, g + 0.3, b, x, g + 0.3, z, 0.9, 0.55);
    });
    for (let u = -84; u < -14; u += 11) {
      const [x, z] = f.at(u, -10), g = c.H(x, z);
      if (c.d(x, z) < 0.5) continue;
      c.b.add(new THREE.CylinderGeometry(0.06, 0.09, 4.2, 8).translate(x, g + 2.1, z), pole);
      c.b.add(new THREE.SphereGeometry(0.24, 10, 8).translate(x, g + 4.3, z), lamp);
    }
    // 방파제 밑동의 자갈·바위, 새섬 갯바위
    shoreRocks(c, { per: 1.1, size: [0.5, 1.7], color: "#6d675e", band: [-4, 1.5] });
    shoreRocks(c, { per: 0.7, size: [1.5, 4], color: "#6a5f54", band: [-4, 4], ok: (_x, z) => z > 78 });
    foam(c, { band: 5, k: 0.6 });
    scatter(c, 9, (x, z) => c.d(x, z) < -9 && x > 24 && z < 40, 16).forEach(([x, z], i) => fisher(c, x, z, 10 + c.rnd() * 5, c.rnd() * 6, i));
  },
}, { off: [109.1, 171.6], feet: [[-14, -14, 14, 14]], keep: [80, 110], clears: [[0, 0, 14]], free: true, pin: 50 });

// ───────── 신창 풍차해안: 얕은 갯벌에 선 풍력발전기 (OSM 발전기 자리)

const MILL: P2 = [33.343536, 126.172572];
/** 둘레 발전기: 가까운 기에서 잰 [동, 남] m */
const MILLS: P2[] = [[0, 0], [-288, -15], [-124, -210], [509, 124], [-203, 355], [-601, 217], [-584, 526], [-554, 887], [-312, 949], [-846, 714], [-451, -1138]];
/** 날개 한 장 (y 위로): s0~s1 토막 */
function blade(s0: number, s1: number, L = 44) {
  const n = Math.max(2, Math.round((s1 - s0) * 14)), ring = (t: number): V3[] => {
    const r = 1.6 + t * L, ch = t < 0.18 ? mix(1.5, 3.3, sm(0.02, 0.18, t)) : mix(3.3, 0.5, Math.pow((t - 0.18) / 0.82, 0.8)), th = mix(1.4, 0.16, Math.pow(t, 0.35)) * (t < 0.05 ? 1 : 0.62), tw = mix(0.34, 0.02, t), c = Math.cos(tw), s = Math.sin(tw), pre = 1.4 * t * t;
    return ([[-0.3, 0], [-0.12, 0.42], [0.18, 0.5], [0.48, 0.24], [0.7, 0], [0.48, -0.16], [0.18, -0.34], [-0.12, -0.36]] as P2[]).map(([a, b]): V3 => [a * ch * c - b * th * s, r, a * ch * s + b * th * c + pre]);
  };
  return shell(Array.from({ length: n + 1 }, (_, i) => ring(mix(s0, s1, i / n))));
}
const mills = (p: Put) => {
  const { kit, night, H, c } = p, w = kit.M("#eef1f1", undefined, { roughness: 0.4 }), red = kit.M("#d23b32", undefined, { roughness: 0.45 }), con = kit.M("#a9a499", undefined, { roughness: 0.95 }), dk = kit.M("#5b6266", undefined, { roughness: 0.6 });
  const beacon = lit(kit, night, night ? "#ff4030" : "#b8433a", 2);
  const parts = (list: [number, number][]) => {
    const gs: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 3; k++) for (const [a, b] of list) gs.push(blade(a, b).rotateZ((k * 2 * Math.PI) / 3));
    const pos: number[] = [], nor: number[] = [];
    for (const g of gs) {
      pos.push(...g.attributes.position.array);
      nor.push(...g.attributes.normal.array);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    return g;
  };
  const wg = parts([[0, 0.62], [0.72, 0.84], [0.95, 1]]), rg = parts([[0.62, 0.72], [0.84, 0.95]]), hub = new THREE.SphereGeometry(1.7, 18, 12).scale(1, 1, 1.25), rot: THREE.Group[] = [], HUB = 68;
  const lim = c ? c.r - 6 : Infinity, [ox, oz] = c ? c.at(...MILL) : [0, 0];
  MILLS.forEach(([x, z], i) => {
    if (Math.abs(x + ox) > lim || Math.abs(z + oz) > lim) return;
    const y = Math.max(H(x, z), c ? -3 : 0), ry = 2.6 + (i % 3) * 0.06, f = frameAt(p, x, y, z, ry - Math.PI / 2);
    p.b.add(new THREE.CylinderGeometry(4.2, 5, 5, 24).translate(x, y - 1.2, z), con);
    p.b.add(new THREE.LatheGeometry([[2.15, 0], [2.05, 12], [1.75, 40], [1.35, HUB - 1.6], [0.01, HUB - 1.6]].map(([r, h]) => new THREE.Vector2(r, h)), 26).translate(x, y + 1.2, z), w);
    p.b.add(new THREE.CylinderGeometry(2.2, 2.25, 0.35, 26).translate(x, y + 1.5, z), dk);
    f.box(0.2, 2.3, 1.1, dk, -2.1, 2.1, 0);
    // 기관실: 앞(회전축) 쪽이 둥근 긴 상자
    f.add(shell([oct(-1.7, -6.2, 2.4, 1.6, 0.4), oct(-1, -6.6, 2.7, 1.95, 0.5), oct(1.3, -6.6, 2.7, 1.95, 0.5), oct(2, -5.8, 2.2, 1.5, 0.4)]).translate(0, HUB, 0), w);
    f.box(0.3, 1.2, 0.3, dk, -5, HUB + 2, 0.6);
    f.add(new THREE.SphereGeometry(0.35, 10, 8).translate(-4, HUB + 2.3, 0), beacon);
    const g = new THREE.Group(), [hx, hz] = f.at(4.2, 0);
    for (const [q, m] of [[wg, w], [rg, red], [hub, w]] as [THREE.BufferGeometry, THREE.Material][]) {
      const me = new THREE.Mesh(q, m);
      me.castShadow = true;
      me.userData.lmPart = true;
      g.add(me);
    }
    g.position.set(hx, y + HUB, hz);
    g.rotation.set(0, ry, i * 0.7, "YXZ");
    p.g.add(g);
    rot.push(g);
  });
  p.tick.push((t) => rot.forEach((g, i) => (g.rotation.z = -(t * (0.85 + (i % 3) * 0.06) + i * 0.7))));
};
const sinchang = both(MILL, mills, {
  area: "sinchang", dem: "sinchang", at: [33.34455, 126.17125], r: 236, port: 2, top: 118, noBridge: true, bare: "#7a7a55", grass: "#6f8a45", water: { deep: "#0e6384", shallow: "#56b9b0", wave: 0.9 }, wood: 0.4, cam: { yaw: 0.5, lift: 0.2, dist: 0.36, at: [-20, -10] },
  tint: [["#4c4742", (x, z, q) => q < 26 + 12 * Math.sin(x / 23) * Math.cos(z / 19)]],
  extra: (c) => {
    const m = rockMaterial("#4a453f", { unit: 0.9, moss: 0.06, crack: 0.45, wet: c.sea + 0.3 }), R = c.rnd;
    shoreRocks(c, { per: 1.5, size: [0.6, 3], color: "#443f3a", band: [-14, 8] });
    // 물 빠진 용암 너럭바위
    for (const [x, z] of scatter(c, 300, (x, z) => c.d(x, z) > -22 && c.d(x, z) < 5 && z > -120, 4)) boulder(c, m, x, z, 1 + 3.4 * R() ** 2, { flat: 0.32, y: Math.max(c.sea - 0.2, c.H(x, z)), detail: 2 });
    // 원담: 얕은 물에 둥글게 쌓은 돌담
    for (const L of [pts("-30,20 -22,-8 -2,-26 24,-30 44,-18 54,4"), pts("-120,24 -112,-6 -92,-22 -66,-22 -48,-4 -42,18"), pts("-138,-60 -118,-52 -108,-32")]) for (const [x, z] of along(L, 0.75)) for (let k = 0; k < 2; k++) if (c.d(x, z) < 0.5) boulder(c, m, x + (R() - 0.5) * 1.3, z + (R() - 0.5) * 1.3, 0.55 + R() * 0.35, { flat: 0.9, y: c.sea - 0.1 + k * 0.45, detail: 1 });
    // 바다 위 산책로: 지도의 가느다란 땅을 따라 발전기까지, 흰 난간
    const p: Put = { g: c.g, b: c.b, kit: c.kit, night: c.night, H: c.H, tick: c.tick, c }, f = frameAt(p, 0, 0, 0, 0), fl = c.kit.M("#c9c2b2", undefined, { roughness: 0.9 }), wh = c.kit.M("#f2f4f3", undefined, { roughness: 0.45 }), leg = c.kit.M("#8f8a80", undefined, { roughness: 0.9 });
    const [ax, az] = c.at(33.3440, 126.1730), P = along(pts("-332,20 -335,-30 -330,-80 -334,-130 -324,-168 -290,-174 -235,-174 -205,-184 -188,-190 -176,-182 -166,-170").map(([x, z]): P2 => [x + ax, z + az]).filter(([x, z]) => Math.abs(x) < c.r - 2 && Math.abs(z) < c.r - 2), 4), y = c.sea + 2.6;
    P.slice(1).forEach(([x, z], i) => {
      const [a, b] = P[i];
      strut(c.b, fl, a, y, b, x, y, z, 3.2, 0.35);
      const l = Math.hypot(x - a, z - b) || 1, nx = -(z - b) / l, nz = (x - a) / l;
      for (const s of [-1, 1]) rail(f, [[a + nx * s * 1.5, y + 0.17, b + nz * s * 1.5], [x + nx * s * 1.5, y + 0.17, z + nz * s * 1.5]], wh, wh, 1.1, 3, 2, 0.08);
      if (i % 2) for (const s of [-1, 1]) f.bar(leg, [x + nx * s, y, z + nz * s], [x + nx * s, c.sea - 2.5, z + nz * s], 0.4);
      if (R() < 0.3) c.b.folk(x + nx * (R() - 0.5) * 2, y + 0.18, z + nz * (R() - 0.5) * 2, R() * 6.28);
    });
    foam(c, { band: 8, k: 0.7 });
  },
}, { off: [-123, -13], feet: MILLS.map(([x, z]) => [x - 4, z - 4, x + 4, z + 4]), clears: MILLS.map(([x, z]) => [x, z, 7]), free: true, pin: 82 });

// ───────── 오설록 티뮤지엄: 찻잔처럼 둥근 벽돌담과 유리 전망탑 (OSM 윤곽)

const OSUL = pts("-20.4,15.1 -19.9,21.1 -17.4,26.6 -13.4,31.1 -8.4,34.6 -2.4,36.1 2.1,36.6 8.1,35.1 9.6,34.6 9.1,33.6 17.1,32.6 11.6,25.1 13.1,25.1 15.6,22.6 17.1,19.1 17.6,15.6 17.6,11.1 12.6,9.6 8.1,4.6 12.1,-3.4 10.6,-3.9 6.1,-5.4 0.1,-5.9 -5.9,-4.4 -9.9,-2.4 -14.9,1.1 -17.4,4.6 -19.4,9.1");
const TEA = ["-131,-93 -117,-64 -93,-78 -82,-80 -69,-79 -50,-85 -57,-98 -70,-104 -79,-105 -115,-99", "-76,-69 -60,-41 -43,-49 -44,-57 -39,-67 -47,-81 -70,-75", "-62,-34 -58,-22 -50,-23 -48,-18 -42,-18 -42,-45", "-131,1 -97,-28 -124,-60 -142,-44 -144,-36 -142,-23", "-108,30 -83,8 -81,2 -87,-18 -94,-25 -131,7", "-80,66 -66,55 -58,31 -76,10 -104,29 -102,41", "76,138 96,196 137,181 107,105 84,122", "41,170 49,202 60,209 92,198 72,145", "114,102 144,179 181,166 152,88", "148,57 168,103 176,99 164,50", "-92,-56 -83,-63 -76,-64 -71,-54 -84,-45", "-135,-55 -121,-64 -135,-91 -146,-85", "181,-99 161,-70 159,-23 152,19 228,-8 223,-105 205,-105"];
/** 옅은 황토 벽돌 (6.4×4.8m 한 장) */
function brickTan() {
  const c = document.createElement("canvas"), k = c.getContext("2d")!, R = rng(31);
  c.width = c.height = 1024;
  k.fillStyle = "#a69482";
  k.fillRect(0, 0, 1024, 1024);
  const H = 1024 / 48, W = 1024 / 24;
  for (let y = 0; y < 48; y++) for (let x = -1; x < 24; x++) {
    const t = R();
    k.fillStyle = `hsl(${20 + t * 8}, ${17 + R() * 9}%, ${53 + (R() - 0.5) * 16}%)`;
    k.fillRect((x + (y % 2) * 0.5) * W + 1.4, y * H + 1.4, W - 2.8, H - 2.8);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const osul = (p: Put) => {
  const { kit, night, H } = p, base = Math.max(...OSUL.map(([x, z]) => H(x, z))) - 0.2, br = kit.M("#ffffff", brickTan(), { roughness: 0.92 }), roofM = kit.M("#8d8a80", undefined, { roughness: 1 }), dk = kit.M("#2c2f31", undefined, { roughness: 0.5 }), gl = lit(kit, night, night ? "#ffd693" : "#3d5458", 0.75, { roughness: 0.12, metalness: 0.45 }), teal = lit(kit, night, night ? "#ffdca0" : "#7fa9ab", 0.6, { roughness: 0.1, metalness: 0.5 }), cop = kit.M("#8f6648", undefined, { roughness: 0.6 }), deck = kit.M("#6f5442", undefined, { roughness: 0.9 }), stone = kit.M("#4d4a47", undefined, { roughness: 0.95 });
  const f = frameAt(p, 0, base, 0, 0), uv = (l: number, y: number): [number, number] => [l / 6.4, y / 4.8];
  // 벽: 입구(남동)로 갈수록 높아지는 곡면 벽돌담
  const hy = (x: number, z: number) => 5.2 + 2.4 * sm(-18, 12, x) * sm(-10, 30, z);
  const R0 = [...along([...OSUL, OSUL[0]], 1.4)], P = R0.slice(0, -1), out: V3[] = [], tuv: number[] = [];
  let l = 0;
  const C: P2 = [-1.5, 15.5], inn = (q: readonly number[], d: number): P2 => { const a = q[0] - C[0], b = q[1] - C[1], r = Math.hypot(a, b) || 1; return [q[0] - (a / r) * d, q[1] - (b / r) * d]; };
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], q = Math.hypot(b[0] - a[0], b[1] - a[1]), y0 = -3, ya = hy(a[0], a[1]), yb = hy(b[0], b[1]);
    if (q < 0.05) continue;
    const u0 = l, u1 = (l += q), A = (h: number): V3 => [a[0], h, a[1]], B = (h: number): V3 => [b[0], h, b[1]], ia = inn(a, 0.5), ib = inn(b, 0.5), Ai = (h: number): V3 => [ia[0], h, ia[1]], Bi = (h: number): V3 => [ib[0], h, ib[1]];
    out.push(A(y0), B(yb), B(y0), A(y0), A(ya), B(yb), A(ya), Ai(ya), B(yb), Ai(ya), Bi(yb), B(yb), Ai(ya), Ai(4.4), Bi(yb), Ai(4.4), Bi(4.4), Bi(yb));
    for (const [u, h] of [[u0, y0], [u1, yb], [u1, y0], [u0, y0], [u0, ya], [u1, yb], [u0, ya], [u0, ya + 0.5], [u1, yb], [u0, ya + 0.5], [u1, yb + 0.5], [u1, yb], [u0, ya], [u0, 4.4], [u1, yb], [u0, 4.4], [u1, 4.4], [u1, yb]]) tuv.push(...uv(u, h));
  }
  // 고리의 감긴 방향에 따라 면을 바깥으로
  const S = P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), flip = S > 0, pos: number[] = [], UV: number[] = [];
  for (let i = 0; i < out.length; i += 3) for (const k of flip ? [0, 1, 2] : [0, 2, 1]) {
    pos.push(...out[i + k]);
    UV.push(tuv[(i + k) * 2], tuv[(i + k) * 2 + 1]);
  }
  const wall = new THREE.BufferGeometry();
  wall.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  wall.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
  wall.computeVertexNormals();
  f.add(wall, br);
  const lid = new THREE.ShapeGeometry(new THREE.Shape(P.map((q) => { const [x, z] = inn(q, 0.4); return new THREE.Vector2(x, -z); }))).rotateX(-Math.PI / 2);
  f.add(lid.translate(0, 4.5, 0), roofM);
  // 가운데 둥근 천창과 옥상 설비
  f.add(new THREE.CylinderGeometry(5.4, 5.4, 1.3, 40).translate(-3, 5, 15), dk);
  f.add(new THREE.SphereGeometry(5.2, 36, 8, 0, 6.2832, 0, 1.5708).scale(1, 0.22, 1).translate(-3, 5.65, 15), teal);
  for (const [x, z] of [[-13, 12], [-11, 24], [3, 28]] as P2[]) f.box(2.2, 1.2, 1.6, stone, x, 4.5, z, 0.4);
  // 벽에 낸 가로 유리창 (찻집 쪽)
  for (const [a, n] of [[2.5, 5], [3.5, 4], [1.55, 3]]) for (let i = 0; i < n; i++) {
    const t = a + i * 0.13, q = V(Math.cos(t), 0, Math.sin(t));
    let r = 5;
    while (r < 40 && inside(OSUL, C[0] + q.x * r, C[1] + q.z * r)) r += 0.1;
    f.add(new THREE.BoxGeometry(2.2, 1.9, 0.3).rotateY(Math.PI / 2 - t).translate(C[0] + q.x * r, 2.1, C[1] + q.z * r), gl);
  }
  // 입구: 곡면 담과 담 사이, 짙은 유리와 뾰족하게 내민 처마
  f.add(shell([[[7.4, 3.6, 34.6], [19.6, 3.9, 33.2], [12.6, 3.6, 22.8], [6, 3.6, 26]], [[7.4, 3.95, 34.6], [19.6, 4.15, 33.2], [12.6, 3.95, 22.8], [6, 3.95, 26]]]), dk);
  f.box(9.4, 3.6, 0.25, gl, 12.6, 0, 29.4, Math.atan2(7.6, 5.4));
  for (let i = 0; i < 7; i++) f.bar(dk, [9.7 + i * 0.95, 0, 33.4 - i * 1.34], [9.7 + i * 0.95, 3.6, 33.4 - i * 1.34], 0.12);
  f.bar(dk, [17.6, 0, 32.2], [17.6, 3.8, 32.2], 0.3);
  // 전망탑: 벽돌 심 옆에 붙은 유리 상자, 꼭대기는 비스듬한 벽돌
  const tx = 9.4, tz = 14.6, tw = 6.4;
  const face = (P4: V3[], u: number) => tris([P4[0], P4[1], P4[2], P4[0], P4[2], P4[3]], false, (v) => uv((u ? v[2] : v[0]) , v[1]));
  const x0 = tx - tw / 2, x1 = tx + tw / 2, z0 = tz - tw / 2, z1 = tz + tw / 2, hl = 17.6, hr = 14.4, yb = 4.4;
  f.add(face([[x0, yb, z1], [x1, yb, z1], [x1, hr, z1], [x0, hl, z1]], 0), br);
  f.add(face([[x1, yb, z0], [x0, yb, z0], [x0, hl, z0], [x1, hr, z0]], 0), br);
  f.add(face([[x1, yb, z1], [x1, yb, z0], [x1, hr, z0], [x1, hr, z1]], 1), br);
  f.add(face([[x0, yb, z0], [x0, yb, z1], [x0, hl, z1], [x0, hl, z0]], 1), br);
  f.add(tris([[x0, hl, z1], [x1, hr, z1], [x1, hr, z0], [x0, hl, z1], [x1, hr, z0], [x0, hl, z0]]), roofM);
  const gx = tx + 0.9, gz = tz + 0.9, gw = 7.2, g0 = 7.6, g1 = 12.6;
  f.box(gw, g1 - g0, gw, teal, gx, g0, gz);
  for (const y of [g0, (g0 + g1) / 2, g1]) f.box(gw + 0.12, 0.12, gw + 0.12, dk, gx, y - 0.06, gz);
  for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) {
    f.box(0.09, g1 - g0, 0.09, dk, gx - gw / 2 + (i * gw) / 4, g0, gz + (s * gw) / 2);
    f.box(0.09, g1 - g0, 0.09, dk, gx + (s * gw) / 2, g0, gz - gw / 2 + (i * gw) / 4);
  }
  // 앞뜰: 나무 마루길과 검은 돌계단
  for (let i = 0; i < 5; i++) f.box(9 - i * 0.5, 0.3, 1.1, stone, 19.5 + i * 0.75, -0.18 - i * 0.16, 36.4 + i * 0.8, 0.75);
  f.box(16, 0.2, 5, deck, 25, -0.95, 42, -0.82);
  f.box(3.4, 1.1, 0.35, cop, 20.4, 0, 27.6, 0.95);
  return base;
};
const inside = (p: P2[], x: number, z: number) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
};
const OPIN: P2 = [33.306082, 126.289392];
const osulloc = both(OPIN, osul, {
  area: "osulloc", at: [33.30610, 126.28925], r: 150, top: 22, bare: "#8a9a58", grass: "#6f9444", clear: [[33.305945, 126.28938, 24]], wood: 1.3, park: ["bush", "pine", "leaf"], cars: 1.2, people: 1.6, paint: () => ["#8b6a4c", "#5b5f5e"], cam: { yaw: 0.8, lift: 0.3, dist: 0.25, at: [2, -4] },
  extra: (c) => {
    const [ox, oz] = c.at(...OPIN), T = TEA.map((s) => pts(s).map(([x, z]): P2 => [x + ox, z + oz]));
    clear(c, (x, z) => !T.some((t) => inside(t, x, z)) && Math.hypot(x - ox + 1, z - oz - 15) > 27);
    // 차밭: 둥글게 다듬은 이랑
    for (const [i, t] of T.entries()) rows(c, t, { ry: [0.35, 0.35, 0.4, 0.75, 0.75, 0.7, 1.2, 1.2, 1.2, 1.2, 0.35, 0.35, 0.3][i], gap: 1.75, w: 1.35, h: 0.95, colors: ["#4f7a32", "#5c8a39", "#47702d", "#689443"], ok: (x, z) => c.what(x, z) !== 1 && c.what(x, z) !== 2 });
    for (const [x, z] of scatter(c, 40, (x, z) => T.some((t) => inside(t, x, z)), 7)) c.b.folk(x, c.H(x, z), z, c.rnd() * 6);
    // 건물 둘레 정원: 키 작은 나무와 억새, 드문드문 큰 나무
    const near = (x: number, z: number) => Math.hypot(x - ox + 1, z - oz - 15), free = (x: number, z: number) => { const n = near(x, z), k = c.what(x, z); return n > 23 && n < 42 && k !== 2 && k !== 5 && k !== 1 && !(x - ox > 8 && z - oz > 24 && x - ox < 46); };
    for (const [x, z] of scatter(c, 210, free, 1.6)) c.b.tree(x, c.H(x, z), z, 0.8 + c.rnd() * 1.3, "bush");
    for (const [x, z] of scatter(c, 16, free, 7)) c.b.tree(x, c.H(x, z), z, 5 + c.rnd() * 4, c.rnd() < 0.5 ? "pine" : "leaf");
    for (const [x, z] of [[26, 34], [30, 38]] as P2[]) haru(c, x + ox, c.H(x + ox, z + oz), z + oz, 1.9, 2.2);
  },
}, { feet: feetOf(OSUL), keep: [22, 38], clears: [[-1, 15, 22]], pin: 21 });

// ───────── 방주교회: 물 위에 뜬 배 — 뱃머리 유리 정면·은빛 세모 지붕 (자리 OSM, 방향은 어림)

function scaleTex(a: string[], seed: number) {
  const c = document.createElement("canvas"), k = c.getContext("2d")!, R = rng(seed), N = 16;
  c.width = c.height = 1024;
  const s = 1024 / N, col = () => a[Math.floor(R() * a.length)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const t of [0, 1]) {
    k.beginPath();
    k.moveTo(x * s + (t ? s : 0), y * s + (t ? s : 0));
    k.lineTo(x * s + s, y * s);
    k.lineTo(x * s, y * s + s);
    k.closePath();
    k.fillStyle = col();
    k.fill();
    k.strokeStyle = "rgba(60,72,84,.35)";
    k.lineWidth = 2;
    k.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
function plankTex() {
  const c = document.createElement("canvas"), k = c.getContext("2d")!, R = rng(12);
  c.width = c.height = 512;
  for (let i = 0; i < 16; i++) {
    const l = 50 + (R() - 0.5) * 16;
    k.fillStyle = `hsl(${26 + R() * 8}, ${9 + R() * 9}%, ${l}%)`;
    k.fillRect(i * 32, 0, 32, 512);
    for (let j = 0; j < 26; j++) {
      k.fillStyle = `rgba(50,40,32,${0.04 + R() * 0.1})`;
      k.fillRect(i * 32 + R() * 30, R() * 400, 1 + R() * 1.6, 60 + R() * 200);
    }
    k.fillStyle = "rgba(20,16,12,.65)";
    k.fillRect(i * 32, 0, 2.5, 512);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
/** 거울처럼 잔잔한 못: 하늘빛에 건물 그림자가 비친 물 (못 전체에 한 장, 긴 쪽 68m) */
function pondMat(night: boolean) {
  const c = document.createElement("canvas"), k = c.getContext("2d")!, R = rng(8);
  c.width = 1024;
  c.height = 632;
  const g = k.createLinearGradient(0, 0, 1024, 632);
  g.addColorStop(0, night ? "#2c4254" : "#7d9aa6");
  g.addColorStop(1, night ? "#1c2e3d" : "#55757f");
  k.fillStyle = g;
  k.fillRect(0, 0, 1024, 632);
  const px = 1024 / 68, box = (u0: number, v0: number, u1: number, v1: number, col: string, blur: number) => {
    k.filter = `blur(${blur}px)`;
    k.fillStyle = col;
    k.fillRect((u0 + 34) * px, (v0 + 21) * px, (u1 - u0) * px, (v1 - v0) * px);
  };
  box(-33, -9, 21, 9, night ? "#0d1820" : "#2d4544", 26);
  box(-19, -11, 17, 13, night ? "rgba(90,62,28,.35)" : "rgba(74,66,54,.55)", 18);
  box(18, -5, 31, 5, night ? "rgba(255,214,140,.55)" : "rgba(178,214,206,.75)", 12); // 앞 유리가 비친 자리
  k.filter = "blur(1px)";
  for (let i = 0; i < 420; i++) {
    k.fillStyle = `rgba(${night ? "120,150,180" : "225,238,240"},${0.03 + R() * 0.07})`;
    k.fillRect(R() * 1024, R() * 632, 20 + R() * 90, 1 + R() * 1.6);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.12, metalness: 0.1, envMapIntensity: 0.5 });
}
const BANG: P2 = [33.305697, 126.387237], BRY = -0.75;
const bangju = (p: Put) => {
  const { kit, night, H } = p, R = 34, D = 21;
  // 비탈에 물을 채울 평평한 단: 둘레에서 가장 높은 땅에 맞춤
  let y0 = -99;
  const f0 = frameAt(p, 0, 0, 0, BRY);
  for (let u = -R; u <= R; u += 6.8) for (let v = -D; v <= D; v += 7) y0 = Math.max(y0, H(...f0.at(u, v)));
  const f = frameAt(p, 0, y0, 0, BRY);
  const wood = kit.M("#ffffff", plankTex(), { roughness: 0.9 }), warm = kit.M("#8a5f3e", undefined, { roughness: 0.7 }), con = kit.M("#c9c6bd", undefined, { roughness: 0.9 }), mint = lit(kit, night, night ? "#ffe6b4" : "#9cc9c2", 0.7, { roughness: 0.16, metalness: 0.2 }), mull = kit.M("#c3cbc6", undefined, { roughness: 0.5 }), dark = lit(kit, night, night ? "#ffcf86" : "#2f4d50", 0.6, { roughness: 0.1, metalness: 0.4 }), gold = lit(kit, night, night ? "#ffb84a" : "#c98a2a", 0.8, { roughness: 0.4 }), grass = kit.M(p.c ? "#7f9c4c" : "#5d7a40", undefined, { roughness: 1 });
  const silver = kit.M("#ffffff", scaleTex(["#c9d2d9", "#dfe5e9", "#aebac4", "#eef1f3", "#bcc7d0"], 4), { roughness: 0.32, metalness: 0.35 }), check = kit.M("#ffffff", scaleTex(["#8fa5bd", "#e9eef2", "#6f8aa8", "#dbe3ea"], 7), { roughness: 0.3, metalness: 0.3 });
  const water = pondMat(night);
  // 단·물·갓돌, 바깥은 잔디 비탈
  f.add(shell([[[-R, -9, -D], [R, -9, -D], [R, -9, D], [-R, -9, D]], [[-R, 0.32, -D], [R, 0.32, -D], [R, 0.32, D], [-R, 0.32, D]]], [false, false]), con);
  f.add(new THREE.PlaneGeometry(R * 2 - 0.6, D * 2 - 0.6, 1, 1).rotateX(-Math.PI / 2).translate(0, 0.2, 0), water);
  for (const s of [-1, 1]) {
    f.box(R * 2, 0.6, 0.5, con, 0, -0.2, s * (D - 0.25));
    f.box(0.5, 0.6, D * 2 - 1, con, s * (R - 0.25), -0.2, 0);
  }
  // 잔디 비탈: 네모 갓돌에서 둥글게 풀려 땅으로
  const bank: V3[] = [], W = p.c ? 13 : 8, Q = (t: number): [P2, P2] => {
    const L = 2 * (R + D), s = (((t % 1) + 1) % 1) * 2 * L, w = R * 2, h = D * 2;
    const [u, v] = s < w ? [-R + s, -D] : s < w + h ? [R, -D + s - w] : s < 2 * w + h ? [R - (s - w - h), D] : [-R, D - (s - 2 * w - h)];
    const x = Math.max(-R + 9, Math.min(R - 9, u)), z = Math.max(-D + 9, Math.min(D - 9, v)), l = Math.hypot(u - x, v - z) || 1, k = (l + W * (0.85 + 0.3 * Math.sin(t * 37) * Math.sin(t * 23))) / l;
    return [[u, v], [x + (u - x) * k, z + (v - z) * k]];
  }, K = 96;
  for (let i = 0; i < K; i++) {
    const [a, A] = Q(i / K), [b, B] = Q((i + 1) / K), g = (q: P2) => H(...f0.at(...q)) - y0 - 0.3;
    bank.push([a[0], 0.3, a[1]], [B[0], g(B), B[1]], [A[0], g(A), A[1]], [a[0], 0.3, a[1]], [b[0], 0.3, b[1]], [B[0], g(B), B[1]]);
  }
  f.add(tris(bank), grass);
  // 배: 뱃머리 u=18 … 꼬리 u=-18. 용마루는 뱃머리에서 솟고 가운데가 낮아졌다 꼬리에서 다시 조금 오름
  const ridge = (u: number) => (u > -5 ? mix(5.6, 12.4, Math.pow((u + 5) / 23, 1.08)) : mix(5.6, 6.8, (-5 - u) / 13)), eave = (u: number) => (u > -5 ? mix(3.3, 6, Math.pow((u + 5) / 23, 1.1)) : 3.3), hw = (u: number) => 4.8 - 0.35 * sm(0, -18, u), bow = 1.5; // 뱃머리 가운데가 앞으로 접힘
  const us = Array.from({ length: 25 }, (_, i) => -18 + i * 1.5), over = (u: number) => 0.35 + 1.5 * sm(-1, -4, u);
  for (const s of [-1, 1]) {
    const T: V3[] = [], W: V3[] = [];
    us.slice(1).forEach((b, i) => {
      const a = us[i], e = (u: number): V3 => { const o = over(u), h = hw(u), k = (ridge(u) - eave(u)) / h; return [u, eave(u) - o * k * 0.5, s * (h + o)]; }, r = (u: number): V3 => [u + (u === 18 ? bow : 0), ridge(u), 0], w = (u: number, y: number): V3 => [u, y, s * hw(u)];
      const q: V3[] = [e(a), e(b), r(b), e(a), r(b), r(a)], k: V3[] = [w(a, 0), w(b, 0), w(b, eave(b)), w(a, 0), w(b, eave(b)), w(a, eave(a))];
      T.push(...(s > 0 ? q : [q[0], q[2], q[1], q[3], q[5], q[4]]));
      if (a >= -3.5) W.push(...(s > 0 ? k : [k[0], k[2], k[1], k[3], k[5], k[4]]));
    });
    f.add(tris(T, false, (v) => [v[0] / 9, (Math.abs(v[2]) * 1.45) / 9]), silver);
    f.add(tris(T.map(([x, y, z]): V3 => [x, y - 0.22, z]).reduce<V3[]>((o, _v, i, A) => (i % 3 ? o : [...o, A[i], A[i + 2], A[i + 1]]), [])), warm);
    f.add(tris(W, false, (v) => [v[0] / 3.2, v[1] / 6]), wood);
    // 앞쪽 옆벽: 나무 살 사이 좁은 창
    for (let u = -3; u < 17.6; u += 1.15) {
      f.box(0.34, eave(u) - 0.25, 0.34, wood, u, 0, s * (hw(u) + 0.12));
      if (Math.round(u * 10) % 3) f.box(0.42, eave(u) - 1.6, 0.06, mint, u + 0.58, 0.9, s * (hw(u) + 0.04));
    }
    // 뒤쪽: 깊은 처마 밑 유리벽, 나무 창틀
    f.box(13.4, 2.7, 0.12, dark, -10.6, 0.35, s * 4.1);
    for (let u = -17.2; u <= -4; u += 1.32) f.box(0.16, 2.9, 0.2, warm, u, 0.3, s * 4.18);
    f.box(13.6, 0.18, 0.3, warm, -10.6, 3.05, s * 4.15);
    f.box(14, 0.25, 2.2, warm, -10.6, 0.25, s * 5.3);
    for (const u of [-17.4, -13, -8.6, -4.4]) f.box(0.2, 2.9, 0.2, warm, u, 0.4, s * 6.05);
  }
  // 뱃머리: 옅은 옥빛 유리 두 면이 가운데서 접힘
  const wEnd = hw(18), yR = ridge(18), yE = eave(18), X = (v: number) => 18 + bow * (1 - Math.abs(v) / wEnd), yT = (v: number) => mix(yR, yE, Math.abs(v) / wEnd) - 0.12;
  for (const s of [-1, 1]) {
    const q: V3[] = [[X(0), 0.2, 0], [18, 0.2, s * wEnd], [18, yE, s * wEnd], [X(0), 0.2, 0], [18, yE, s * wEnd], [X(0), yR, 0]];
    f.add(tris(s < 0 ? q : [q[0], q[2], q[1], q[3], q[5], q[4]]), mint);
    for (let i = 0; i <= 5; i++) {
      const v = (s * wEnd * i) / 5;
      f.bar(mull, [X(v) + 0.05, 0.2, v], [X(v) + 0.05, yT(v), v], 0.09);
    }
    for (const h of [1.7, 5.6, 8.8]) {
      const lim = h < yE ? wEnd : wEnd * (1 - (h - yE) / (yR - yE));
      f.bar(mull, [X(0) + 0.06, h, 0], [X(lim) + 0.06, h, s * lim], 0.09);
    }
    f.bar(mull, [X(0) + 0.05, yR, 0], [18.05, yE, s * wEnd], 0.16);
  }
  // 아래 가로로 긴 창과 꼭대기 금빛 아치창
  f.box(0.3, 1.25, 4.6, dark, X(0.8) + 0.02, 0.35, 0.8, 0);
  f.add(new THREE.ExtrudeGeometry((() => { const q = new THREE.Shape(); q.moveTo(-0.5, 0); q.lineTo(0.5, 0); q.lineTo(0.5, 1); q.absarc(0, 1, 0.5, 0, Math.PI, false); q.lineTo(-0.5, 0); return q; })(), { depth: 0.4, bevelEnabled: false }).rotateY(Math.PI / 2).translate(X(0) - 0.12, 8.95, 0), gold);
  f.box(0.45, 1.25, 0.6, dark, X(0) + 0.02, 9.1, 0);
  // 꼬리 박공 벽
  const e = -18, h1 = hw(e);
  f.add(tris([[e, 0, h1], [e, eave(e), h1], [e, ridge(e), 0], [e, 0, h1], [e, ridge(e), 0], [e, 0, -h1], [e, 0, -h1], [e, ridge(e), 0], [e, eave(e), -h1]].reverse() as V3[], false, (v) => [v[2] / 3.2, v[1] / 6]), wood);
  // 지붕 위 기울어진 세모 무늬 채광탑
  f.add(shell([[[-8.2, 5, -1.1], [-5.2, 5, -1.1], [-5.2, 5, 1.1], [-8.2, 5, 1.1]], [[-7.5, 8.6, -0.6], [-6.3, 9.2, -0.6], [-6.3, 9.2, 0.6], [-7.5, 8.6, 0.6]]]), check);
  // 입구 옆 나무 상자, 유리 이음채와 낮은 나무 담
  f.box(4.6, 3.4, 3.2, wood, -2.2, 0, 6.2);
  f.box(5.5, 2.5, 2.4, dark, -21, 0.3, 0);
  f.box(6, 0.25, 3.2, con, -21, 2.8, 0);
  f.box(13, 2.6, 0.4, wood, -27, 0.2, -4.5);
  f.box(9, 2.9, 6.4, wood, -28, 0, 3.4);
  f.box(9.8, 0.25, 7.2, con, -28, 2.9, 3.4);
  // 물 위 징검돌
  for (let i = 0; i < 9; i++) f.box(1.5, 0.34, 0.95, con, -10.6, 0.1, 7.2 + i * 1.5);
  for (let i = 0; i < 9; i++) f.box(1.5, 0.34, 0.95, con, -10.6, 0.1, -7.2 - i * 1.5);
};
const bangjuB = both(BANG, bangju, {
  area: "bangju", at: BANG, r: 66, top: 16, bare: "#7f9c4c", grass: "#86a64e", wood: 1.2, park: ["pine", "bush", "leaf"], clear: [[...BANG, 38]], people: 0.7, cam: { yaw: 0.3, lift: 0.28, dist: 0.31, at: [0, -16] },
  sculpt: (x, z, e, raw) => mix(raw(0, 0) + 1.6, e, sm(44, 64, Math.hypot(x, z))),
  extra: (c) => {
    // 잔디 둘레의 소나무·삼나무와 억새
    const n = (x: number, z: number) => Math.hypot(x, z) > 50 && c.what(x, z) !== 2;
    for (const [x, z] of scatter(c, 150, (x, z) => n(x, z) && x - z > 58, 3.4)) c.b.tree(x, c.H(x, z), z, 7 + c.rnd() * 5, c.rnd() < 0.7 ? "pine" : "leaf");
    for (const [x, z] of scatter(c, 90, (x, z) => Math.hypot(x, z) > 41 && Math.hypot(x, z) < 60, 3)) c.b.tree(x, c.H(x, z), z, 0.7 + c.rnd(), "bush");
  },
}, { feet: [[-34, -32, 34, 32]], keep: [38, 38], clears: [[0, 0, 40]], pin: 17 });

// ───────── 관덕정: 제주목관아 앞 활터 정자 (정면 5칸·측면 4칸, 동향) + 창에는 목관아 외대문까지

const GWAN: P2 = [33.513345, 126.521486], GRY = Math.PI / 2 - 0.13;
const gwandeok = (p: Put) => {
  const { kit, b, H } = p, { m } = kit, g = new THREE.Group(), y = H(0, 0), k = { ...p, g, b: new (b.constructor as new () => Put["b"])() }, B = k.b;
  // 낮은 돌단: 앞에 넓은 계단 셋
  for (let i = 0; i < 3; i++) B.box(26.5 - i * 1.1, 0.3, 21.5 - i * 1.1, m.ashlar, 0, i * 0.3 - 0.1, 0, 0, [9, 0.4]);
  for (let i = 0; i < 3; i++) B.box(31 - i, 0.16, 2.2, m.stoneLight, 0, 0.32 - i * 0.16 - 0.08, 11.6 + i * 1.6);
  const xs = centered([3.5, 3.6, 4.2, 3.6, 3.5]), zs = centered([3.4, 3.6, 3.6, 3.4]), W = xs[5], D = zs[4], F = 0.85, basalt = kit.M("#5a5650", undefined, { roughness: 0.95 });
  B.box(W * 2 + 2, 0.2, D * 2 + 2, m.paving, 0, F - 0.25, 0, 0, [8, 6]);
  for (const x of xs) for (const z of zs) B.box(0.95, 0.24, 0.95, basalt, x, F - 0.05, z);
  const h = 3.7, top = hall(kit, B, { xs, zs, y: F + 0.15, colH: h, colR: 0.25, front: "open", back: "open", sides: "open", bracketH: 0.75 });
  for (const x of xs.slice(1, -1)) for (const z of zs.slice(1, -1)) B.add(new THREE.CylinderGeometry(0.25, 0.28, h + 0.6, 12).translate(x, F + (h + 0.9) / 2, z), m.column);
  // 천장과 들보
  B.box(W * 2 - 0.3, 0.15, D * 2 - 0.3, m.soffit, 0, top - 0.75, 0, 0, [8, 6]);
  for (const x of xs) B.box(0.34, 0.45, D * 2, m.band, x, top - 1.35, 0);
  // 기둥 머리 사이 흰 물결 꽃판(낙양각)
  const nak = kit.M("#e9e2d2", undefined, { roughness: 0.8 }), nr = kit.M("#a8372b", undefined, { roughness: 0.75 });
  for (const s of [-1, 1]) for (let i = 0; i + 1 < xs.length; i++) for (const e of [0, 1]) {
    const c0 = e ? xs[i + 1] - 0.3 : xs[i] + 0.3, dir = e ? -1 : 1, yT = F + 0.15 + h - 0.46;
    for (let j = 0; j < 5; j++) {
      B.add(new THREE.SphereGeometry(0.17 - j * 0.012, 8, 6).scale(1, 1, 0.35).translate(c0 + dir * j * 0.26, yT - 0.08 - 0.2 * (4 - j) * 0.6, s * D), nak);
      B.box(0.26, 0.2 * (5 - j) * 0.6, 0.1, nr, c0 + dir * j * 0.26, yT - 0.2 * (5 - j) * 0.6, s * D);
    }
  }
  const r: RoofOpt = { A: W + 2.55, B: D + 2.55, L: W * 0.62, H: 5.1, type: "hipgable", vg: 0.52, lift: 0.75, flare: 0.8, t: 0.42, rw: 0.44, japsang: 0 };
  roof(kit, B, r, [0, eaveY(r, D, top), 0]);
  B.build(g);
  const sign = plate("觀德亭", p.night);
  sign.position.set(0, F + h + 0.15, D + 0.75);
  sign.rotation.x = 0.2;
  g.add(sign);
  g.position.set(0, y, 0);
  g.rotation.y = GRY;
  p.g.add(g);
};
/** 옛 현판: 흰 바탕 검은 글씨, 짙은 테 */
function plate(text: string, night: boolean, w = 3) {
  const c = document.createElement("canvas"), k = c.getContext("2d")!;
  c.width = 640;
  c.height = 256;
  k.fillStyle = "#2d3a34";
  k.fillRect(0, 0, 640, 256);
  k.fillStyle = "#e7dfca";
  k.fillRect(22, 22, 596, 212);
  k.fillStyle = "#1b1a18";
  k.font = "900 168px 'Noto Serif KR', 'Noto Serif CJK KR', 'Noto Sans CJK KR', serif";
  k.textAlign = "center";
  k.textBaseline = "middle";
  [...text].reverse().forEach((t, i) => k.fillText(t, 122 + i * 198, 136)); // 오른쪽에서 왼쪽으로
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  void night;
  return new THREE.Mesh(new THREE.BoxGeometry(w, w * 0.4, 0.12), [1, 1, 1, 1, 0, 1].map((q) => new THREE.MeshStandardMaterial(q ? { color: "#2d3a34", roughness: 0.8 } : { map: t, roughness: 0.8 })));
}
/** 목관아 외대문: 아래는 삼문, 위는 난간 두른 누각 (진해루) */
const seaGate = (p: Put, x: number, z: number, ry: number) => {
  const { kit } = p, { m } = kit, g = new THREE.Group(), B = new (p.b.constructor as new () => Put["b"])(), xs = centered([4, 4.4, 4]), zs = centered([3.2, 3.2]), W = xs[3], D = zs[2];
  B.box(W * 2 + 2.6, 0.7, D * 2 + 2.4, m.ashlar, 0, -0.15, 0, 0, [5, 0.6]);
  steps(kit, B, 0, 0, D + 1.2, 0.55, 5, 1);
  for (const q of xs) for (const v of zs) B.add(new THREE.CylinderGeometry(0.27, 0.3, 3.9, 12).translate(q, 0.55 + 1.95, v), m.column);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) B.box(1.85, 3.1, 0.14, m.door, (xs[i] + xs[i + 1]) / 2 + s * 1.65, 0.6, s > 0 ? 0.75 : 0.75, s * 1.15);
  for (const s of [-1, 1]) B.box(0.2, 3.3, D, m.plaster, s * W, 0.55, -D / 2);
  for (const v of zs) B.box(W * 2 + 0.6, 0.55, 0.36, m.band, 0, 4, v, 0, [4, 1]);
  for (const q of xs) B.box(0.34, 0.5, D * 2, m.band, q, 4, 0);
  B.box(W * 2 + 2.2, 0.28, D * 2 + 2.2, m.wood, 0, 4.5, 0);
  for (const [u, v, l, a] of [[0, D + 1, W * 2 + 2, 0], [0, -D - 1, W * 2 + 2, 0], [W + 1, 0, D * 2 + 2, 1], [-W - 1, 0, D * 2 + 2, 1]] as const) {
    B.box(l, 0.09, 0.09, m.column, u, 5.62, v, a ? Math.PI / 2 : 0);
    B.box(l, 0.3, 0.06, m.band, u, 4.8, v, a ? Math.PI / 2 : 0, [l / 2, 1]);
    for (let i = 0; i <= l / 0.9; i++) B.box(0.08, 0.9, 0.08, m.column, a ? u : -l / 2 + i * 0.9, 4.78, a ? -l / 2 + i * 0.9 : v);
  }
  const top = hall(kit, B, { xs, zs, y: 4.78, colH: 2.8, colR: 0.24, front: "open", back: "open", sides: "open", bracketH: 0.6 });
  B.box(W * 2 - 0.3, 0.12, D * 2 - 0.3, m.soffit, 0, top - 0.5, 0, 0, [6, 3]);
  const r: RoofOpt = { A: W + 2.1, B: D + 2.1, L: W * 0.66, H: 3.8, type: "hipgable", vg: 0.5, lift: 0.7, flare: 0.7, t: 0.4, rw: 0.4, japsang: 0 };
  roof(kit, B, r, [0, eaveY(r, D, top), 0]);
  B.build(g);
  const s = plate("鎭海樓", p.night, 2.4);
  s.position.set(0, 7.35, D + 0.6);
  s.rotation.x = 0.18;
  g.add(s);
  g.position.set(x, p.H(x, z), z);
  g.rotation.y = ry;
  p.g.add(g);
};
const gwandeokjeong = both(GWAN, gwandeok, {
  area: "jeju-oldtown", at: [33.51367, 126.52176], r: 58, top: 18, cars: 0.8, people: 1.6, clear: [[33.513345, 126.521486, 13], [33.513463, 126.521936, 6]], tall: (h) => Math.min(h, 12), cam: { yaw: 0.6, lift: 0.34, dist: 0.4, at: [-6, 14] },
  town: { bare: (x, z) => z > -30 && x > -42 && x < 40, tone: { hanok: 0.1 } },
  extra: (c) => {
    const p: Put = { g: c.g, b: c.b, kit: c.kit, night: c.night, H: c.H, tick: c.tick, c }, [gx, gz] = c.at(33.513463, 126.521936), [px, pz] = c.at(...GWAN);
    seaGate(p, gx, gz, -0.16);
    // 깃발 둘과 돌하르방, 마당 소나무
    const red = c.kit.M("#8f2f24", undefined, { roughness: 0.7 }), fl = c.kit.M("#e2b23a", undefined, { roughness: 0.8, side: THREE.DoubleSide });
    for (const [x, z] of [[gx - 9, gz + 9], [gx + 9, gz + 12], [px + 15, pz - 13]] as P2[]) {
      const y = c.H(x, z);
      c.b.box(0.9, 1.6, 0.35, c.kit.m.stoneLight, x, y, z, 0.3);
      c.b.add(new THREE.CylinderGeometry(0.07, 0.11, 9.5, 8).translate(x, y + 4.75, z), red);
      const q = new THREE.PlaneGeometry(1.5, 2.6, 6, 4), a = q.attributes.position;
      for (let i = 0; i < a.count; i++) a.setZ(i, 0.16 * Math.sin(a.getX(i) * 4));
      q.computeVertexNormals();
      c.b.add(q.translate(0.8, 0, 0).rotateY(0.5).translate(x, y + 7.6, z), fl);
    }
    for (const [x, z, a] of [[px + 13.5, pz - 5, 1.45], [px + 13.8, pz + 6, 1.45], [gx - 3.8, gz + 8, -0.16], [gx + 3.8, gz + 9, -0.16]] as V3[]) haru(c, x, c.H(x, z), z, 2.2, a);
    for (const [x, z] of [[px - 6, pz - 19], [px + 8, pz - 19], [gx + 13, gz + 9]] as P2[]) c.b.tree(x, c.H(x, z), z, 8, "pine");
    clear(c, (x, z) => z < 26 || x < -44);
  },
}, { off: [-43.8, -9], feet: [[-10.5, -12.5, 10.5, 12.5]], keep: [14, 14], clears: [[0, 0, 13]], pin: 14 });

export const JEJU_BUILT: Record<string, Build> = {
  "iho-horse-lighthouse": iho, saeyeongyo, "sinchang-windmills": sinchang, osulloc, "bangju-church": bangjuB, gwandeokjeong,
};
