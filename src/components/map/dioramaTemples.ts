/**
 * 19차(이어서): 절·고택·정자·성곽 — 전각마다 OSM에서 이름으로 확인한 실제 자리·방향에 세움.
 * 이름난 전각·불상은 예전 모형에서 하나씩 떼어 쓰고(compose), 둘레 전각은 지도 자료의 한옥(hanokKit)이 채움.
 * 강원의 정자·불상은 지도와 같은 모형(sights.ts)을 그대로 씀. 자리는 모두 핀에서 [동, 남] m
 */
import * as THREE from "three";
import { areaExtent, getArea } from "@/lib/areas";
import { BUILD, type DioModel } from "./dioramaModels";
import { BUILD2, stonePagoda } from "./dioramaModels2";
import { BUILD3 } from "./dioramaModels3";
import { BUILD4 } from "./dioramaModels4";
import { BUILD6 } from "./dioramaModels6";
import { compose, made, placed, type Build, type P2 } from "./dioramaPlaced";
import { lighthouse } from "./dioramaProps";
import { ribbon } from "./dioramaProps2";
import type { SliceCtx } from "./dioramaSlice";
import { cityWall } from "./dioramaTownProps";
import { buildSights, standingGuanyin } from "./sights";
import { demHeight, makeDem } from "./terrain";

/** 지도에는 핀만 (정자·불상은 sights.ts 가, 전각은 지도 자료가 이미 세움) */
export const none: Build = () => ({ group: new THREE.Group(), noMap: true, clears: [] });

/** 둥근 터를 고르게: 가운데 [x, z] 높이로, 반지름 r 까지 평평하고 그 밖 절반 폭에서 이어짐 (조각 좌표) */
const level = (...L: [number, number, number][]) => (x: number, z: number, e: number, raw: (x: number, z: number) => number) => {
  for (const [px, pz, r] of L) {
    const t = Math.min(1, Math.max(0, (Math.hypot(x - px, z - pz) - r) / (r * 0.5))), q = t * t * (3 - 2 * t);
    e = e * q + raw(px, pz) * (1 - q);
  }
  return e;
};

/** 강원 명소 모형(sights.ts)을 조각 위에: 지도와 같은 자리·같은 모형 */
function sights(c: SliceCtx, area: string) {
  const { hw, hd } = areaExtent(getArea(area)), dm = makeDem(c.data.e, hw, hd), [ox, oz] = c.off;
  const sg = dm && buildSights(dm, (la, lo) => {
    const [x, z] = c.at(la, lo);
    return [x + ox, z + oz];
  });
  if (!dm || !sg) return;
  const inn = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z)) < c.r - 6;
  for (const o of [...sg.group.children]) {
    const x = o.position.x - ox, z = o.position.z - oz;
    if ((o as THREE.InstancedMesh).isInstancedMesh || !inn(x, z)) {
      o.removeFromParent();
      continue;
    }
    o.position.set(x, o.position.y + c.H(x, z) - demHeight(dm, o.position.x, o.position.z), z);
    o.updateMatrixWorld(true);
    // 각진 소나무는 거리용 소나무로
    const bb = new THREE.Box3();
    let pine = false;
    o.traverse((q) => {
      const m = q as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = m.receiveShadow = true;
      const q0 = m.material as THREE.MeshStandardMaterial;
      if (q0.flatShading && q0.map) q0.color.set("#b3a389");
      if ((m.material as THREE.Material).name === "blobPine") {
        bb.expandByObject(m);
        pine = true;
        m.visible = false;
      }
    });
    if (pine) c.b.tree((bb.min.x + bb.max.x) / 2, bb.min.y, (bb.min.z + bb.max.z) / 2, Math.min(9, bb.max.y - bb.min.y), "pine");
  }
  c.g.add(sg.group);
  // 모형이 선 자리의 나무는 치움
  const T = c.spots.trees, hit = sg.clears.map((q) => [q.x - ox, q.z - oz, q.r]);
  for (let i = T.length - 1; i >= 0; i--) if (hit.some(([x, z, r]) => Math.hypot(T[i][0] - x, T[i][2] - z) < r)) T.splice(i, 1);
}
/** 나무를 비움: 잔디 능침·전각 앞 (조각 좌표) */
export const glade = (c: SliceCtx, ...L: [number, number, number][]) => {
  const T = c.spots.trees;
  for (let i = T.length - 1; i >= 0; i--) if (L.some(([x, z, r]) => Math.hypot(T[i][0] - x, T[i][2] - z) < r)) T.splice(i, 1);
};
/** 전통건축 둘레 마당은 나무를 비움 */
export const yards = (c: SliceCtx, pad: number) => {
  const [ox, oz] = c.off, L: [number, number, number][] = [];
  for (const v of c.data.b) {
    if (v[1] !== 1) continue;
    let x = 0, z = 0, R = 0;
    const n = (v.length - 2) / 2;
    for (let i = 2; i + 1 < v.length; i += 2) {
      x += v[i] / n;
      z += v[i + 1] / n;
    }
    if (Math.max(Math.abs(x - ox), Math.abs(z - oz)) > c.r) continue;
    for (let i = 2; i + 1 < v.length; i += 2) R = Math.max(R, Math.hypot(v[i] - x, v[i + 1] - z));
    L.push([x - ox, z - oz, R + pad]);
  }
  glade(c, ...L);
};
/** 바닷가 갯바위 빛깔: 물가에서 w m 까지, 들쭉날쭉하게 */
const reef = (col: string, w: number): [string, (x: number, z: number, q: number) => boolean] => [col, (x, z, q) => q < w * (0.75 + 0.25 * Math.sin(x * 0.17 + 1.3 * Math.sin(z * 0.11)) + 0.2 * Math.sin(z * 0.43 + x * 0.29))];

// ───────── 돌 조각 도구
const WHITE = "#e9e6de";
const guan = (size: number) => made((kit, b, n, g) => {
  void n;
  standingGuanyin(b, kit.M(WHITE, undefined, { roughness: 0.85 }), kit.m.granite);
  g.scale.setScalar(size);
});
/** 석등 */
const stoneLamp = made((kit, b) => {
  const s = kit.m.stoneLight;
  b.box(1.5, 0.35, 1.5, s, 0, 0, 0);
  b.add(new THREE.CylinderGeometry(0.22, 0.28, 1.3, 8).translate(0, 1.0, 0), s);
  b.add(new THREE.CylinderGeometry(0.62, 0.45, 0.3, 8).translate(0, 1.8, 0), s);
  b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.75, 8).translate(0, 2.32, 0), s);
  b.add(new THREE.CylinderGeometry(0.12, 0.95, 0.45, 8).translate(0, 2.92, 0), s);
});
const pagoda = (n: number, w: number) => made((kit, b) => {
  stonePagoda(b, kit.m.stoneLight, 0, 0, n, w);
});
/** 십이지신상 하나: 네모 받침 위에 선 돌 신장상 */
const zodiac = made((kit, b) => {
  const s = kit.M("#b9b4a8", undefined, { roughness: 0.95 });
  b.box(1.1, 0.7, 1.1, kit.m.granite, 0, 0, 0);
  b.add(new THREE.CylinderGeometry(0.3, 0.46, 1.15, 10).scale(1, 1, 0.8).translate(0, 1.27, 0), s);
  b.add(new THREE.CylinderGeometry(0.26, 0.38, 0.6, 10).scale(1.15, 1, 0.8).translate(0, 2.05, 0), s);
  b.add(new THREE.SphereGeometry(0.27, 12, 9).translate(0, 2.55, 0.05), s);
  for (const k of [-1, 1]) {
    b.add(new THREE.SphereGeometry(0.08, 6, 5).translate(k * 0.18, 2.8, 0), s);
    b.add(new THREE.CapsuleGeometry(0.1, 0.45, 3, 7).rotateX(-0.7).rotateZ(k * 0.35).translate(k * 0.36, 1.95, 0.18), s);
  }
});
/** 봉은사 미륵광장: 대불 양옆으로 벌어지는 흰 돌벽(부조 칸)과 판석 마당 */
const maitreyaWings = made((kit, b) => {
  const w = kit.M(WHITE, undefined, { roughness: 0.8 }), pn = kit.M("#cfcac0", undefined, { roughness: 0.9 });
  b.box(44, 0.5, 40, kit.m.paving, 0, -0.36, 16, 0, [11, 10]);
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const t = i / 8, a = 0.25 + t * 0.75, x = s * (10 + 15 * Math.sin(a) * t + t * 3), z = -2 + t * 24, ry = -s * (0.95 - t * 0.55) + (s > 0 ? Math.PI / 2 : -Math.PI / 2);
      b.box(3.5, 5.6 - t * 1.2, 0.7, w, x, 0, z, ry);
      b.box(3.75, 0.35, 1.0, w, x, 5.6 - t * 1.2, z, ry);
      for (let k = 0; k < 2; k++) b.box(1.35, 3.4 - t, 0.1, pn, x + Math.cos(ry) * (k - 0.5) * 1.6 - s * Math.abs(Math.sin(ry)) * 0.4, 1, z - Math.sin(ry) * (k - 0.5) * 1.6 + Math.cos(ry) * 0.02 * s, ry);
    }
});
/** 오죽: 검은 대나무 숲 */
function bamboo(c: SliceCtx, ring: [number, number, number, number][], n: number) {
  const culm = new THREE.CylinderGeometry(0.022, 0.03, 1, 5).translate(0, 0.5, 0), leaf = new THREE.PlaneGeometry(0.5, 0.16).translate(0.25, 0, 0);
  const M = c.kit.M("#2b2622", undefined, { roughness: 0.6 }), L = c.kit.M("#ffffff", undefined, { roughness: 0.9, side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(culm, M, n), lm = new THREE.InstancedMesh(leaf, L, n * 16), o = new THREE.Object3D(), q = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const [x0, z0, x1, z1] = ring[i % ring.length], x = x0 + (x1 - x0) * c.rnd(), z = z0 + (z1 - z0) * c.rnd(), h = 4.2 + c.rnd() * 2.6, y = c.H(x, z);
    o.position.set(x, y, z);
    o.rotation.set((c.rnd() - 0.5) * 0.12, 0, (c.rnd() - 0.5) * 0.12);
    o.scale.set(1, h, 1);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
    for (let k = 0; k < 16; k++) {
      o.position.set(x + (c.rnd() - 0.5) * 0.5, y + h * (0.4 + c.rnd() * 0.62), z + (c.rnd() - 0.5) * 0.5);
      o.rotation.set((c.rnd() - 0.5) * 1.2, c.rnd() * 6.28, -0.5 + c.rnd() * 0.5);
      o.scale.setScalar(0.8 + c.rnd() * 0.9);
      o.updateMatrix();
      lm.setMatrixAt(i * 16 + k, o.matrix);
      lm.setColorAt(i * 16 + k, q.set(["#5d7a3f", "#4c6737", "#71884a", "#435a34"][k % 4]));
    }
  }
  im.castShadow = lm.castShadow = lm.receiveShadow = true;
  c.g.add(im, lm);
}
/** 연잎 뜬 못 */
function lotus(c: SliceCtx, x0: number, z0: number, x1: number, z1: number, n: number) {
  const im = new THREE.InstancedMesh(new THREE.CircleGeometry(0.5, 9).rotateX(-Math.PI / 2), c.kit.M("#ffffff", undefined, { roughness: 0.7 }), n), fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 7, 5), c.kit.M("#f3b6c8", undefined, { roughness: 0.7 }), Math.ceil(n / 9)), o = new THREE.Object3D(), q = new THREE.Color();
  let i = 0, f = 0;
  for (let t = 0; t < n * 12 && i < n; t++) {
    const x = x0 + (x1 - x0) * c.rnd(), z = z0 + (z1 - z0) * c.rnd();
    if (c.d(x, z) > -0.8 || (Math.sin(x * 0.31) + Math.cos(z * 0.37) < -0.2)) continue;
    const up = c.rnd() < 0.5 ? c.rnd() * 0.45 : 0.03;
    o.position.set(x, c.sea + up, z);
    o.rotation.set((c.rnd() - 0.5) * 0.3, c.rnd() * 6, (c.rnd() - 0.5) * 0.3);
    o.scale.setScalar(0.6 + c.rnd() * 0.7);
    o.updateMatrix();
    im.setColorAt(i, q.set(["#5d8f4a", "#6fa056", "#4c7d3f"][i % 3]));
    im.setMatrixAt(i++, o.matrix);
    if (i % 9 === 0 && f < fl.count) {
      o.position.y += 0.5;
      o.updateMatrix();
      fl.setMatrixAt(f++, o.matrix);
    }
  }
  im.count = i;
  fl.count = f;
  c.g.add(im, fl);
}

// ───────── 서울
const jogyesa = placed({
  old: compose([{ old: BUILD2.jogyesa, box: [-26, -27, 26, 24], at: [22.7 + 0.6, -100.3 + 10.5], turn: -3, clr: 0, drop: /^GB_(pine|leaf|bark|paving|grass|lawn|soil)$/ }], { clears: [[22.7, -100.3, 9]] }),
  at: [37.573, 126.9816], mid: [30, -84], area: "jongno", r: 76, top: 26, cam: { yaw: 0.45, lift: 0.85, dist: 0.6 },
  extra: (c) => {
    const p = (e: number, s: number): P2 => [e - 30, s + 84];
    const [a, b] = p(46, -72), [u, v] = p(46.6, -100.4);
    c.b.tree(a, c.H(a, b), b, 20, "leaf"); // 회화나무
    c.b.tree(u, c.H(u, v), v, 11, "pine"); // 백송
  },
});
const tapgol = placed({
  old: compose([
    { old: BUILD4["tapgol-park"], box: [-8, -22, 8, -6], at: [-7.4, -45.3], turn: -22 },
    { old: BUILD4["tapgol-park"], box: [-8, 2, 8, 18], at: [3.9, -18.3], turn: 25 },
    { old: BUILD4["tapgol-park"], box: [-9, 27, 9, 39], at: [27.9, 73.3], turn: -7 },
    { old: BUILD4["tapgol-park"], box: [-22, -16, -12, -8], at: [30.2, 15.1], turn: -16 },
  ]),
  at: [37.57116, 126.98827], mid: [0, 8], area: "jongno", r: 92, top: 20, wood: 1.2, tall: (h, x, z) => (Math.abs(x) < 42 && z > -80 && z < 70 ? 4 : h), cam: { yaw: 0.3, lift: 0.85, dist: 0.6 },
});
const bongParts = compose([
  { old: BUILD.bongeunsa, box: [-14, -19, 14, 15], at: [1 + 2.9, -17.5 + 5.2], turn: -29, clr: 0 },
  { old: BUILD6["bongeunsa-maitreya"], box: [-12, -26, 12, -4], at: [-97.9, -11.1], turn: -50 },
  { old: maitreyaWings, at: [-97.9, -11.1], turn: -50, clr: 0 },
], { clears: [[1, -17.5, 9], [-97.9, -11.1, 9]] });
const PB: [number, number] = [37.5154, 127.0573];
const bongeunsa = placed({ old: bongParts, at: PB, mid: [-18, 34], area: "coex", dem: "bongeunsa", terrace: 7, bareRock: 9, sculpt: level([-80, -45, 24]), r: 128, top: 30, wood: 1.5, cam: { yaw: 0.5, lift: 0.85, dist: 0.6 } });
const maitreya = placed({ old: bongParts, at: PB, mid: [-78, 4], area: "coex", dem: "bongeunsa", terrace: 7, bareRock: 9, sculpt: level([-20, -15, 24]), r: 64, top: 32, wood: 1.6, cam: { yaw: 0.87, lift: 0.75, dist: 0.62 } });
const SJ = BUILD3.seonjeongneung;
const seonjeongneung = placed({
  old: compose([
    { old: SJ, box: [-9, -7, 9, 13], at: [-223.5, 95.6], turn: -11 },
    { old: SJ, box: [-6, 48, 6, 52], at: [-203.1, 168.3], turn: -15, clr: 0 },
    { old: SJ, box: [-13, -42, 13, -14], down: 9, at: [-240, 8], turn: -11, clr: 0 }, // 능침 자리는 지형으로 어림
  ]),
  at: [37.50898, 127.04894], mid: [-215, 72], area: "coex", dem: "seonjeongneung", r: 128, top: 40, wood: 1.5, maxTrees: 2200, tall: (h, x, z) => (x > -75 && z > -110 && z < 118 && x < 128 && h > 5 ? (Math.abs(x) < 70 && z < 40 ? 4.5 : h) : h),
  sculpt: level([-240 + 215, 8 - 72, 17]), cam: { yaw: 0.35, lift: 0.85, dist: 0.6 },
  extra: (c) => {
    ribbon(c, [[11.5, 95], [9, 84], [-4, 38]], 3.4, c.kit.m.paving, { lift: 0.14 });
    glade(c, [-25, -64, 26], [-20, -40, 24], [-14, -14, 24], [-9, 12, 25], [0, 40, 24], [6, 66, 18], [11, 90, 12]);
  },
});

// ───────── 부산
const beomeosa = placed({
  old: compose([
    { old: BUILD2.beomeosa, box: [-10, 10, 10, 22], at: [-51, 10.8], turn: -88 },
    { old: pagoda(3, 1.7), at: [-165, -21.3], turn: -80, clr: 0 },
    { old: stoneLamp, at: [-170.4, 1.1], clr: 0 },
  ]),
  at: [35.28383, 129.070247], mid: [-128, 5], area: "beomeosa", dem: "beomeosa", terrace: 8, r: 130, top: 30, bare: "#b6a88c", bareRock: 9, wood: 1.6, maxTrees: 2600, tall: (h) => Math.min(h, 8), cam: { yaw: 1.1, lift: 0.8, dist: 0.5, at: [-20, -10] },
  extra: (c) => void c.b.tree(-80.4 + 128, c.H(47.6, -111.3), -106.3 - 5, 25, "leaf"), // 은행나무 (높이 25m)
});
const YG: P2[] = Array.from({ length: 12 }, (_, i): P2 => [-105.8 - i * 1.39, -85.5 - i * 1.31]);
const yonggungsa = placed({
  old: compose([
    { old: BUILD2.yonggungsa, box: [-9.6, -23, 10, -8.5], down: 5, at: [-39.2, -19.5], turn: -128, size: 1.08 },
    { old: guan(0.62), at: [-28.2, 21], turn: -150, clr: 0 }, // 해수관음상 (북북동을 봄)
    { old: pagoda(9, 2.3), at: [-91.7, -77.1], turn: 40, clr: 0 }, // 교통안전기원탑
    ...YG.map((at) => ({ old: zodiac, at, turn: 40, clr: 0 })),
  ]),
  at: [35.188243, 129.22353], mid: [-42, -22], area: "osiria", dem: "yonggungsa", terrace: 5, r: 108, top: 26, wood: 1.5, bare: "#a39c8c", tint: [reef("#8f7f6a", 21)], tall: (h) => Math.min(h, 7),
  edge: (x, z, e, q) => (q < 20 ? Math.max(0.7, Math.min(e, 1 + q * 0.3 + 1.6 * Math.sin(x * 0.5 + Math.sin(z * 0.37)) * Math.sin(z * 0.45) * Math.min(1, q / 5))) : e),
  craggy: { color: "#a2937f", unit: 2.4, crack: 0.8, lo: 0.7, hi: 0.93 }, rocks: 0.9, rockColor: "#97866f", cam: { yaw: 2.3, lift: 0.6, dist: 0.5, at: [6, -4] },
});
const WALL: P2[] = [[540, 297], [526, 278], [515, 266], [512, 262], [509, 254], [500, 227], [489, 173], [473, 135], [464, 116], [444, 94], [399, 63], [373, 45], [334, -20], [268, -53], [253, -59], [232, -67], [206, -77], [170, -91], [146, -100], [122, -106], [108, -111], [97, -110], [90, -104], [83, -92], [75, -79], [67, -64], [60, -49], [42, -26], [35, -21], [24, -24], [8, -25], [-35, -31], [-56, -31], [-97, -26], [-127, -23], [-149, -22], [-160, -19], [-170, -12], [-199, 17], [-204, 23], [-206, 31], [-207, 39], [-212, 51], [-216, 57], [-270, 72], [-334, 104], [-340, 176], [-346, 205], [-351, 230], [-380, 252], [-422, 283], [-430, 290]];
const dongnae = placed({
  old: compose([{ old: BUILD3["dongnae-eupseong"], box: [-13, -16, 13, 0], down: 0, at: [40.2, -20.9], turn: 151, clr: 0 }]),
  at: [35.209522, 129.089586], mid: [50, -20], area: "dongnae", dem: "dongnae-eupseong", r: 175, top: 40, wood: 1.1, maxTrees: 2600, cam: { yaw: 2.75, lift: 0.55, dist: 0.3, at: [-12, -2] },
  extra: (c) => cityWall(c, WALL.map(([e, s]): P2 => [e - 50, s + 20]), { h: 4.4, out: -1, gap: (x, z) => Math.hypot(x + 9.8, z + 0.9) < 9 }),
});
const dongbaek = placed({
  old: compose([
    { old: BUILD3.dongbaekseom, box: [-39, -47, 14.5, 5], down: 9.6, at: [-71.4, 176.7], turn: 0, clr: 26 },
    { old: BUILD3.dongbaekseom, box: [15.5, -7, 21, -1], down: 9.6, at: [39.5, 197.7], clr: 0 },
  ]),
  at: [35.153951, 129.152152], mid: [-10, 90], area: "haeundae", dem: "dongbaekseom", r: 200, top: 45, wood: 1.6, maxTrees: 3600, bare: "#a59d8c", tint: [reef("#96846d", 24)],
  edge: (x, z, e, q) => (q < 24 ? Math.max(0.8, Math.min(e, 1.2 + q * 0.32 + 1.8 * Math.sin(x * 0.4 + Math.sin(z * 0.31)) * Math.sin(z * 0.37) * Math.min(1, q / 6))) : e),
  craggy: { color: "#a39079", unit: 2.6, crack: 0.8, lo: 0.7, hi: 0.93 }, rocks: 1, rockColor: "#95836c", cam: { yaw: -0.5, lift: 0.6, dist: 0.44, at: [-25, 40] },
});

// ───────── 강원
const naksansa = placed({ old: none, still: true, at: [38.124799, 128.627327], mid: [170, -80], area: "naksan", clear: [[38.12538, 128.63079, 8], [38.12649, 128.62847, 9]], terrace: 6, r: 205, top: 75, wood: 1.1, park: ["pine", "leaf", "pine"], maxTrees: 3000, tall: (h) => Math.min(h, 9), cliff: 5, craggy: { color: "#a3937f", unit: 3.4, crack: 0.8, lo: 0.6, hi: 0.88 }, tint: [reef("#8f7f6a", 12)], rocks: 0.7, rockColor: "#96866f", cam: { yaw: 1.05, lift: 0.62, dist: 0.5, at: [20, 0] }, extra: (c) => (sights(c, "naksan"), yards(c, 9), glade(c, [-70, -107, 24], [133, 16, 14])) });
const sinheungsa = placed({ old: none, still: true, at: [38.176067, 128.484754], mid: [96, 92], area: "seorak", terrace: 7, r: 168, top: 40, wood: 0.75, park: ["pine", "leaf", "leaf"], bare: "#a2957a", bareRock: 9, maxTrees: 2400, tall: (h) => Math.min(h, 7), cam: { yaw: 0.75, lift: 0.75, dist: 0.6 }, extra: (c) => (sights(c, "seorak"), yards(c, 10), glade(c, [100, 96, 26], [-98, -78, 26])) });
const gyeongpodae = placed({ old: none, still: true, at: [37.795016, 128.896643], area: "gyeongpo", clear: [[37.795016, 128.896643, 9]], r: 78, top: 28, wood: 1.0, park: ["pine", "pine", "leaf"], cam: { yaw: 0.7, lift: 0.75, dist: 0.6 }, extra: (c) => sights(c, "gyeongpo") });
const cheonggan = placed({ old: none, still: true, at: [38.264408, 128.558366], mid: [8, 6], area: "cheonggan", r: 88, top: 28, wood: 0.5, park: ["pine"], maxTrees: 260, cliff: 4, craggy: { color: "#a3937f", unit: 3, crack: 0.8, lo: 0.6, hi: 0.88 }, tint: [reef("#8f7f6a", 7)], rocks: 0.6, rockColor: "#96866f", cam: { yaw: 0.6, lift: 0.62, dist: 0.52 }, extra: (c) => (sights(c, "cheonggan"), glade(c, [-8, -6, 17], [2, 12, 14], [10, 22, 12])) });
const hajodae = placed({
  old: none, still: true, at: [38.021109, 128.734876], mid: [25, -20], area: "hajodae", r: 150, top: 45, wood: 0.8, park: ["pine", "pine", "leaf"], maxTrees: 1500, cliff: 8, craggy: { color: "#a08f7a", unit: 3.6, crack: 0.9, lo: 0.6, hi: 0.88 }, tint: [reef("#8f7f6a", 13)], rocks: 0.9, rockColor: "#96866f", cam: { yaw: 0.95, lift: 0.5, dist: 0.17, at: [-22, 22, 30] },
  extra: (c) => {
    sights(c, "hajodae");
    glade(c, [-25, 20, 17], [-10, 30, 18], [6, 40, 18], [22, 50, 16], [-34, 2, 10]);
    const x = 66.9 - 25, z = -101.6 + 20;
    lighthouse(c, x, c.H(x, z) - 0.3, z, 9, 1.5, { body: "#f4f3ef", cap: "#f4f3ef" }); // 기사문등대
  },
});
const yeonggeumjeong = placed({
  old: none, still: true, at: [38.21205, 128.60208], mid: [-45, -70], area: "abai", tall: (h) => Math.min(h, 17), clear: [[38.21205, 128.60208, 9]], r: 138, top: 40, craggy: { color: "#a08f7a", unit: 3.2, crack: 0.9, lo: 0.6, hi: 0.88 }, tint: [reef("#8f7f6a", 15)], rocks: 0.9, rockColor: "#96866f", cam: { yaw: 0.9, lift: 0.45, dist: 0.2, at: [38, 62, 8] },
  extra: (c) => {
    sights(c, "abai");
    const [x, z] = c.at(38.21307 + 62.9 / 110540, 128.601134 - 74.9 / 87470);
    lighthouse(c, x, c.H(x, z) - 0.3, z, 14, 2.2, { body: "#f4f3ef", cap: "#f4f3ef" }); // 속초등대
  },
});
const ojukheon = placed({
  old: compose([{ old: BUILD2.ojukheon, box: [-8.6, -13, 8, -0.6], at: [-189.1, -6.6], turn: -62, size: 0.82, clr: 7 }], { noMap: true }),
  at: [37.779139, 128.879662], mid: [-186, 6], area: "gyeongpo", terrace: 5, r: 72, top: 18, wood: 1.2, cam: { yaw: 0.75, lift: 0.85, dist: 0.6 },
  extra: (c) => bamboo(c, [[-17, -24, -9, -4], [-15, -27, 0, -20]], 170),
});
const seongyojang = placed({
  old: compose([{ old: BUILD2.seongyojang, box: [-15, -1, 3.5, 13], at: [52.1, 148.4], turn: -16, clr: 8 }], { noMap: true }),
  at: [37.787305, 128.88453], mid: [28, 98], area: "gyeongpo", terrace: 5, r: 104, top: 24, wood: 1.4, water: { deep: "#3b5140", shallow: "#6b7f5f", wave: 0.1 }, cam: { yaw: 0.25, lift: 0.85, dist: 0.6 },
  extra: (c) => lotus(c, 20 - 28, 142 - 98, 53 - 28, 175 - 98, 420),
});

export const TEMPLES: Record<string, (night: boolean) => DioModel> = {
  jogyesa, "tapgol-park": tapgol, bongeunsa, "bongeunsa-maitreya": maitreya, seonjeongneung, beomeosa, yonggungsa, "dongnae-eupseong": dongnae, dongbaekseom: dongbaek,
  naksansa, sinheungsa, gyeongpodae, "cheonggan-jeong": cheonggan, hajodae, yeonggeumjeong, ojukheon, seongyojang,
};
