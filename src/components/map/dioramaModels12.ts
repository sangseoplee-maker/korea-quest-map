/**
 * 디오라마 13차: 실제 지도 조각(dioramaSlice — OSM 건물·길·물 + 실제 지형)에 명물만 얹은 장면.
 * 예전엔 거리를 압축해 지어냈던 해변·공원·골목·벼랑을 실제 배치 그대로. 창에서만 씀(지도에는 이미 실제 배치가 있음).
 * 섬·선착장·다리 자리는 OpenStreetMap(Overture Maps 2026-12) 좌표, 생김새는 관광공사 사진 대조.
 */
import * as THREE from "three";
import { beam } from "./dioramaKit";
import type { DioModel } from "./dioramaModels";
import { along, archRibs, beachgoers, ferry, isle, letters, lighthouse, lit, parasols, V, viaduct, yacht } from "./dioramaProps";
import { fisher, inward, off, pos, ring } from "./dioramaProps2";
import { shoreRocks, slice, type SliceCtx } from "./dioramaSlice";
import { buildLct, LCT_AT } from "./lct";
import { buildLotteTower } from "./lotteTower";

type Build = (night: boolean) => DioModel;

// ───────── 부산

const haeundae: Build = (night) =>
  slice(night, {
    area: "haeundae", also: "dalmaji", at: [35.1583, 129.1652], r: 470, top: 330, cam: { yaw: -0.5, lift: 0.62, dist: 0.5, at: [60, -90] },
    clear: [[...LCT_AT, 85]], people: 1.3,
    extra: (c) => {
      const lct = buildLct(night), [x, z] = c.at(...LCT_AT);
      lct.position.set(x, c.H(x - 60, z) - 0.2, z);
      c.g.add(lct);
      parasols(c, { ry: -0.23, near: 17, far: 40, gap: 3.4, block: 74, colors: [["#f08a2c", "#ffffff"], ["#1f8f7c", "#ffffff"], ["#2f6fc0", "#ffffff"], ["#e9563f", "#f6d25a"], ["#48a9d6", "#ffffff"]] });
      beachgoers(c, 260);
      // 인어상 부표: 앞바다의 노란 배 모양 받침 + 하얀 조형물
      const [bx, bz] = c.at(35.1563, 129.1628), Y = c.kit.M("#d9b83a", undefined, { roughness: 0.5 }), k = c.kit.M("#33383c");
      c.b.add(new THREE.CylinderGeometry(3.2, 2.4, 2.2, 10).translate(bx, c.sea + 0.8, bz), Y);
      c.b.add(new THREE.CylinderGeometry(3.4, 3.4, 0.5, 10).translate(bx, c.sea + 0.1, bz), k);
      c.b.add(new THREE.ConeGeometry(1.7, 4.4, 4).translate(bx, c.sea + 4, bz), c.kit.M("#b9493c"));
      c.b.add(new THREE.CapsuleGeometry(0.35, 1.3, 4, 8).translate(bx, c.sea + 7, bz), c.kit.M("#5d5148"));
      ferry(c, ...pos(c, 35.1571, 129.1706), 44, 2.6, { decks: 2, band: "#2a5ca8" });
      for (const [la, lo, a] of [[35.1561, 129.1606, 1.2], [35.1553, 129.1672, 2.4]] as const) yacht(c, ...pos(c, la, lo), 9, a, { mast: false, color: "#d3392f" });
      for (let i = 0; i < 70; i++) {
        // 수영 구역 부표 줄
        const q = c.at(35.1584 - 0.0002, 129.1575 + i * 0.00016), [ux, uz] = off(c, q, -62);
        if (Math.abs(ux) < c.r) c.b.add(new THREE.SphereGeometry(0.55, 8, 6).translate(ux, c.sea + 0.1, uz), c.kit.M(i % 2 ? "#f2742e" : "#ffffff"));
      }
    },
  });
/** 더베이101: 바다로 내민 나무 부두·흰 세로 핀 건물·요트, 건너편은 마린시티 */
const bay101: Build = (night) =>
  slice(night, {
    area: "haeundae", at: [35.1569, 129.1497], r: 330, top: 200, cam: { yaw: 0.95, lift: 0.6, dist: 0.6, at: [20, 0] },
    clear: [[35.15662, 129.15213, 22]],
    extra: (c) => {
      const { b, kit } = c, w = kit.M("#efefea", undefined, { roughness: 0.6 }), gl = kit.M(night ? "#ffdf9c" : "#3d4c55", undefined, night ? { emissive: new THREE.Color("#ffcf80"), emissiveIntensity: 0.9 } : { roughness: 0.15, metalness: 0.4 }), gr = kit.M("#777a7a");
      const [x, y, z] = pos(c, 35.15662, 129.15213), ry = 0.5;
      const B = (sx: number, sy: number, sz: number, m: THREE.Material, px: number, py: number, pz: number) => {
        const ca = Math.cos(ry), sa = Math.sin(ry);
        b.box(sx, sy, sz, m, x + px * ca + pz * sa, y + py, z - px * sa + pz * ca, ry);
      };
      // 유리 상자 2층 + 앞면을 감싼 흰 세로 핀 + 평지붕, 옆 낮은 채
      B(44, 9.4, 17, gl, 0, 0, 0);
      B(45.4, 0.7, 18.6, w, 0, 9.4, 0);
      B(45, 0.4, 18.2, w, 0, 4.5, 0);
      for (let i = 0; i <= 34; i++) for (const s of [-1, 1]) B(0.42, 9.4, 1.1, w, -22.4 + i * 1.318, 0, s * 9.1);
      for (let i = 1; i < 13; i++) for (const s of [-1, 1]) B(1.1, 9.4, 0.42, w, s * 22.6, 0, -8.6 + i * 1.32);
      B(16, 5, 12, gr, -33, 0, 2);
      B(17, 0.5, 13, w, -33, 5, 2);
      const lb = letters(c, "THE BAY 101", 13, x - Math.sin(ry) * -10.4 * -1, y + 7, z - Math.cos(ry) * 10.4, ry + Math.PI, { color: "#1d7a5c", glow: "#7dffca" });
      lb.position.set(x - Math.sin(ry) * 10.2, y + 7.2, z - Math.cos(ry) * 10.2);
      // 요트 계류장: 떠 있는 부두에 줄지어 선 요트
      const wood = kit.M("#8d6f52", undefined, { roughness: 0.95 }), p0 = c.at(35.15651, 129.1511), n = inward(c, ...p0);
      const T: [number, number] = [-n[1], n[0]];
      for (let k = 0; k < 2; k++) {
        const ox = p0[0] - n[0] * (8 + k * 34), oz = p0[1] - n[1] * (8 + k * 34);
        b.box(96, 0.5, 2.6, wood, ox, c.sea + 0.35, oz, -Math.atan2(T[1], T[0]));
        for (let i = -5; i <= 5; i++) {
          if ((i * 7 + k * 3) % 5 === 0) continue;
          for (const s of [-1, 1]) {
            const px = ox + T[0] * i * 8.4 + n[0] * s * 8, pz = oz + T[1] * i * 8.4 + n[1] * s * 8;
            if (c.d(px, pz) < -5) yacht(c, px, c.sea, pz, 10 + ((i * 13 + k * 5 + 40) % 5), Math.atan2(-n[0] * s, -n[1] * s), { cat: (i + k + 20) % 4 === 0, mast: (i + s + 20) % 5 !== 0 });
          }
        }
      }
      for (const [la, lo, a] of [[35.1555, 129.1492, 0.6], [35.1549, 129.1505, 2.2]] as const) yacht(c, ...pos(c, la, lo), 15, a, { cat: true });
    },
  });

const ISLES: [string, number, number, number[]][] = [
  // 이름, 높이(m), 봉우리 치우침, 윤곽 [경도·위도 …] (OSM)
  ["방패섬", 24, 0, [129.12424, 35.09798, 129.12428, 35.0981, 129.12405, 35.09822, 129.12415, 35.09832, 129.1238, 35.09832, 129.12363, 35.09825, 129.12362, 35.0981, 129.12364, 35.09799, 129.12383, 35.09783, 129.12389, 35.09794]],
  ["솔섬", 30, 0, [129.12433, 35.09789, 129.12398, 35.09785, 129.12383, 35.09775, 129.12378, 35.09761, 129.12394, 35.09733, 129.12387, 35.09713, 129.12403, 35.09708, 129.12413, 35.09716, 129.12464, 35.0974, 129.12455, 35.09756, 129.12473, 35.09769, 129.12461, 35.09794, 129.12443, 35.09796]],
  ["수리섬", 33, 0, [129.12649, 35.09452, 129.12625, 35.09417, 129.12617, 35.09399, 129.12633, 35.09391, 129.12619, 35.09382, 129.12626, 35.09363, 129.12614, 35.09351, 129.126, 35.09338, 129.12619, 35.09322, 129.12646, 35.09334, 129.12657, 35.09349, 129.12669, 35.09373, 129.12676, 35.09383, 129.12666, 35.09408, 129.12667, 35.09439]],
  ["송곳섬", 37, 0, [129.12661, 35.09301, 129.12644, 35.0929, 129.12653, 35.09281, 129.12682, 35.09276, 129.12708, 35.09283, 129.12719, 35.09293, 129.12731, 35.0931, 129.1273, 35.09319, 129.12701, 35.09314, 129.12693, 35.09307, 129.12677, 35.09301]],
  ["굴섬", 68, 0, [129.12745, 35.09246, 129.12702, 35.09243, 129.12675, 35.09249, 129.12634, 35.09228, 129.12623, 35.09216, 129.12638, 35.09206, 129.1262, 35.09179, 129.12632, 35.09166, 129.1265, 35.0916, 129.12682, 35.09152, 129.12697, 35.09163, 129.12713, 35.09178, 129.12752, 35.09189, 129.12763, 35.09198, 129.12767, 35.09217, 129.12746, 35.09228]],
  ["등대섬", 28, 1, [129.1274, 35.09152, 129.12719, 35.09142, 129.12697, 35.09146, 129.12665, 35.09127, 129.12648, 35.09123, 129.12638, 35.09106, 129.12657, 35.09097, 129.12665, 35.09093, 129.12686, 35.09097, 129.12701, 35.09096, 129.12715, 35.09099, 129.12724, 35.09128, 129.12736, 35.09133, 129.12746, 35.09139]],
];
/** 오륙도: 여섯 바위섬(실제 윤곽·높이)과 벼랑 끝 유리 스카이워크 */
const oryukdo: Build = (night) =>
  slice(night, {
    area: "igidae", at: [35.0961, 129.1254], r: 590, dem: "oryukdo-skywalk", open: true, cliff: 16, port: undefined, top: 90, people: 0.6,
    cam: { yaw: 0.45, lift: 0.5, dist: 0.42, at: [0, 60] }, rockColor: "#a1937f", noBridge: true, bare: "#8f9468",
    water: { deep: "#0f4d5c", shallow: "#2f8a8c" }, maxTrees: 2200,
    forest: () => true,
    extra: (c) => {
      for (const [name, H, light, p] of ISLES) {
        const R = ring(c, p), I = isle(c, R, H, { crag: name === "등대섬" ? 0.5 : 1.1, flat: name === "등대섬" ? 0.3 : 0.05, steep: name === "굴섬" ? 0.4 : 0.46, color: name === "등대섬" ? "#a69a8a" : "#a5a09a", moss: name === "굴섬" || name === "솔섬" ? 0.5 : 0.25, layer: 0.1, unit: 1.1 });
        if (light) {
          // 흰 등대와 ㄱ자 관리동
          const [x, z] = I.peak, y = I.top(x, z) - 1, w = c.kit.M("#f2f3f1", undefined, { roughness: 0.6 }), g = c.kit.M("#5f7a84", undefined, { roughness: 0.2, metalness: 0.3 });
          c.b.box(24, 7, 9, w, x - 8, y - 2, z + 1, 0.3);
          c.b.box(24.4, 0.6, 9.6, w, x - 8, y + 5, z + 1, 0.3);
          c.b.box(24.1, 1.5, 9.1, g, x - 8, y + 2.4, z + 1, 0.3);
          c.b.box(9, 10, 9, w, x + 5, y - 2, z - 3, 0.3);
          lighthouse(c, x + 5, y + 8, z - 3, 17, 2.6, { body: "#f4f5f3" });
          for (let i = 0; i < 9; i++) c.b.box(2.4, 0.5, 1.1, c.kit.M("#d6d3cb"), x - 20 - i * 1.6, I.top(x - 20 - i * 1.6, z + 9 + i) + 0.1, z + 9 + i, 0.6);
        }
      }
      // 스카이워크: 벼랑에서 바다로 내민 말굽 모양 유리 바닥, 청회색 난간
      const [x0, z0] = c.at(35.10057, 129.12473), n = inward(c, x0, z0);
      let [x, z] = [x0, z0];
      for (let i = 0; i < 60 && c.d(x, z) > 5; i++) {
        x -= n[0];
        z -= n[1];
      }
      const y = c.H(x + n[0] * 3, z + n[1] * 3) + 0.4, t: [number, number] = [-n[1], n[0]], fr = c.kit.M("#2f74b8", undefined, { roughness: 0.4 }), rl = c.kit.M("#5e737c", undefined, { roughness: 0.4, metalness: 0.3 });
      const gl = new THREE.MeshStandardMaterial({ color: "#a9d6e2", transparent: true, opacity: 0.55, roughness: 0.08, metalness: 0.1 });
      const U: [number, number][] = [];
      for (let k = 0; k <= 20; k++) {
        const a = (k / 20) * Math.PI, u = Math.cos(a) * 5.5, v = k < 1 || k > 19 ? 0 : 11 + Math.sin(a) * 5;
        U.push([x + t[0] * u - n[0] * v, z + t[1] * u - n[1] * v]);
      }
      const P = along(U, 1.3);
      for (let i = 0; i + 1 < P.length; i++) {
        const [ax, az] = P[i], [bx, bz] = P[i + 1], ry = -Math.atan2(bz - az, bx - ax), L = Math.hypot(bx - ax, bz - az) + 0.1, mx = (ax + bx) / 2, mz = (az + bz) / 2, sx = Math.sin(ry), cz = Math.cos(ry);
        c.b.box(L, 0.08, 3, gl, mx, y, mz, ry);
        for (const s of [-1, 1]) {
          c.b.box(L, 0.45, 0.25, fr, mx + sx * s * 1.6, y - 0.4, mz + cz * s * 1.6, ry);
          c.b.box(L, 0.07, 0.07, rl, mx + sx * s * 1.55, y + 1.25, mz + cz * s * 1.55, ry);
          c.b.box(L, 0.04, 0.04, rl, mx + sx * s * 1.55, y + 0.7, mz + cz * s * 1.55, ry);
          c.b.box(0.12, 1.3, 0.12, rl, ax + sx * s * 1.55, y, az + cz * s * 1.55, ry);
        }
        if (i % 3 === 1) c.b.folk(mx, y + 0.1, mz, i);
      }
      ferry(c, ...pos(c, 35.0966, 129.1232), 26, 0.8, { decks: 1, band: "#d8422f" });
      shoreRocks(c, { per: 0.35, size: [1.2, 5], color: "#96897a", ok: (_x, zz) => zz < c.at(35.0985, 129)[1] });
    },
  });

/** 태종대: 층층 벼랑 위 영도등대(흰 탑·관리동)와 전망대 */
const taejongdae: Build = (night) =>
  slice(night, {
    area: "taejongdae", at: [35.0517, 129.0904], r: 250, dem: "taejongdae", cliff: 46, bareRock: 1.5, top: 110, people: 0.8,
    cam: { yaw: 0.95, lift: 0.6, dist: 0.62, at: [30, 20] }, rockColor: "#b8a183", clear: [[35.05235, 129.09194, 26]], maxTrees: 2600, forest: () => true, bare: "#8d8f66", cars: 0,
    water: { deep: "#0c3f63", shallow: "#2b8a9b", wave: 1.4 },
    extra: (c) => {
      const { b, kit } = c, w = kit.M("#f3f4f2", undefined, { roughness: 0.6 }), gl = kit.M(night ? "#ffdf9c" : "#3f5a66", undefined, night ? { emissive: new THREE.Color("#ffcf80"), emissiveIntensity: 0.8 } : { roughness: 0.15, metalness: 0.4 });
      const [x, y, z] = pos(c, 35.05235, 129.09194), n = inward(c, x, z);
      // 등대: 네모난 흰 탑, 위쪽에 둥근 원반 전망층 둘
      lighthouse(c, x, y, z, 30, 3.1, { body: "#f5f6f4" });
      for (const [h, q] of [[20, 5.4], [24.4, 4.6]] as const) {
        b.add(new THREE.CylinderGeometry(q, q * 0.86, 0.9, 32).translate(x, y + h, z), w);
        b.add(new THREE.CylinderGeometry(q * 0.82, q * 0.82, 2.4, 32).translate(x, y + h + 1.6, z), gl);
      }
      b.box(20, 7.5, 11, w, x + n[0] * 12, y - 0.5, z + n[1] * 12, 0.6);
      b.box(20.1, 1.6, 11.1, gl, x + n[0] * 12, y + 3.4, z + n[1] * 12, 0.6);
      // 바다 쪽으로 층층 내려가는 흰 둥근 테라스
      for (let k = 0; k < 3; k++) {
        const e = 10 + k * 13, px = x - n[0] * e, pz = z - n[1] * e, py = c.H(px, pz) + 1.4;
        b.add(new THREE.CylinderGeometry(8 - k, 8 - k, 0.7, 28).translate(px, py, pz), w);
        b.add(new THREE.CylinderGeometry(6 - k, 6 - k, 3, 28).translate(px, py - 1.6, pz), gl);
        b.add(new THREE.TorusGeometry(7.8 - k, 0.08, 6, 36).rotateX(Math.PI / 2).translate(px, py + 1.3, pz), w);
        for (let i = 0; i < 26; i++) b.add(new THREE.BoxGeometry(0.07, 1.1, 0.07).translate(px + Math.cos((i / 26) * 6.283) * (7.8 - k), py + 0.8, pz + Math.sin((i / 26) * 6.283) * (7.8 - k)), w);
      }
      // 붉은 고리 조형물
      const [ax, ay, az] = pos(c, 35.05209, 129.09091);
      b.add(new THREE.TorusGeometry(3, 0.35, 10, 36).rotateY(0.9).translate(ax, ay + 3.4, az), kit.M("#c8372d", undefined, { roughness: 0.4 }));
      // 전망대: 벼랑 끝 둥근 접시 지붕 2층
      const [ox, oy, oz] = pos(c, 35.05039, 129.08829);
      b.add(new THREE.CylinderGeometry(13, 13, 4, 40).translate(ox, oy + 1.6, oz), w);
      b.add(new THREE.CylinderGeometry(11, 11, 4, 40).translate(ox, oy + 5.4, oz), gl);
      b.add(new THREE.CylinderGeometry(17, 13.5, 1.6, 40).translate(ox, oy + 8.2, oz), w);
      b.add(new THREE.CylinderGeometry(9, 16.6, 1.8, 40).translate(ox, oy + 9.9, oz), kit.M("#cfd3d2"));
      b.add(new THREE.CylinderGeometry(7, 7, 3, 32).translate(ox, oy + 12, oz), gl);
      b.add(new THREE.CylinderGeometry(8.4, 8.4, 0.6, 32).translate(ox, oy + 13.7, oz), w);
      ferry(c, ...pos(c, 35.0512, 129.0925), 24, 2.4, { decks: 1, band: "#2a69b5" });
      shoreRocks(c, { per: 0.8, size: [1, 4.6], color: "#a3917a" });
    },
  });

// ───────── 강원

/** 아바이마을: 갯배와 청초호 물길, 파란 아치 설악대교·붉은 아치 금강대교 */
const abai: Build = (night) => {
  const boats: THREE.Object3D[] = [];
  const run: { a: THREE.Vector3; b: THREE.Vector3 }[] = [];
  return slice(night, {
    area: "abai", at: [38.2025, 128.5927], r: 310, port: 0.7, fill: { h: [4, 10], p: 0.85 }, top: 70, bare: "#a9a59b", noBridge: true, cam: { yaw: 0.5, lift: 0.7, dist: 0.58, at: [10, 10] },
    water: { deep: "#17485a", shallow: "#3a7f86" },
    extra: (c) => {
      const { kit } = c;
      const S = ring(c, [128.5942156, 38.1994317, 128.5939144, 38.2003171, 128.5936886, 38.2010433, 128.5934496, 38.2016835, 128.5932328, 38.2024084, 128.5931745, 38.2028375, 128.5931769, 38.2031973, 128.5932499, 38.2036251, 128.5933776, 38.2042664, 128.5936653, 38.2054677, 128.5938419, 38.2062851]);
      const pre: [number, number][] = [c.at(38.1975, 128.59478), ...S], L = along(pre, 4), hi = 13;
      const Y = (t: number) => {
        const z = L[Math.round(t * (L.length - 1))][1], a = c.at(38.1986, 128)[1];
        return Math.min(hi, 2.6 + Math.max(0, a - z) * 0.09) + 1.2;
      };
      // 물길 폭에 맞춘 아치 구간 찾기
      const span = (la: number): [number, number] => {
        // 그 둘레에서 물이 가장 깊은 곳
        const zc = c.at(la, 128.593)[1], k = L.reduce((m, p, i) => (Math.abs(p[1] - zc) < 95 && c.d(p[0], p[1]) < c.d(L[m][0], L[m][1]) ? i : m), L.findIndex((p) => Math.abs(p[1] - zc) < 8));
        let i = k, j = k;
        while (i > 0 && c.d(L[i][0], L[i][1]) < -2) i--;
        while (j < L.length - 1 && c.d(L[j][0], L[j][1]) < -2) j++;
        return i < j ? [i, j] : [Math.max(0, k - 12), Math.min(L.length - 1, k + 12)];
      };
      const s1 = span(38.2008), s2 = span(38.2042), inS = (x: number, z: number) => [s1, s2].some(([i, j]) => z < L[i][1] - 3 && z > L[j][1] + 3 && Math.abs(x) < 400);
      viaduct(c, pre, 14, Y, { pier: 30, skip: inS, girder: "#5b93c4", rail: "#f2f4f4", cars: 0.8 });
      for (const [[i, j], col] of [[s1, "#2f7fc6"], [s2, "#c8433a"]] as const) archRibs(c, [L[i][0], L[i][1]], [L[j][0], L[j][1]], hi + 1.4, Math.hypot(L[j][0] - L[i][0], L[j][1] - L[i][1]) * 0.2, 14, col, { lean: 0.7 });
      // 갯배: 파란 뗏목 배, 스테인리스 난간·주황 튜브·노란 줄 나무 바닥·물 위 쇠줄
      const A = c.at(38.2029, 128.5911), N: [number, number][] = [];
      let best: [number, number, number, number, number] | null = null;
      for (let k = -10; k <= 10; k++)
        for (let an = 0; an < 12; an++) {
          const x = A[0] + k * 6, z = A[1], dx = Math.cos((an / 12) * Math.PI), dz = Math.sin((an / 12) * Math.PI);
          if (c.d(x, z) > -4) continue;
          let p = 0, q = 0;
          while (p < 200 && c.d(x + dx * p, z + dz * p) < 0) p += 2;
          while (q < 200 && c.d(x - dx * q, z - dz * q) < 0) q += 2;
          if (p < 198 && q < 198 && p + q > 30 && (!best || p + q < best[4])) best = [x + dx * p, z + dz * p, x - dx * q, z - dz * q, p + q];
        }
      if (best) {
        const [ax, az, bx, bz] = best, ry = Math.atan2(bx - ax, bz - az), y = c.sea;
        for (const o of [-6, 6]) {
          const ox = Math.cos(ry) * o, oz = -Math.sin(ry) * o;
          c.b.add(beam(V(ax + ox, y + 0.9, az + oz), V(bx + ox, y + 0.9, bz + oz), 0.07, 0.07), kit.M("#5b4636"));
          const g = gaetbae(kit, night);
          g.rotation.y = ry;
          c.g.add(g);
          boats.push(g);
          run.push({ a: V(ax + ox, y, az + oz).lerp(V(bx + ox, y, bz + oz), 0.12), b: V(ax + ox, y, az + oz).lerp(V(bx + ox, y, bz + oz), 0.88) });
        }
        N.push([ax, az], [bx, bz]);
        for (const [px, pz] of N) {
          const n = inward(c, px, pz);
          c.b.box(18, 0.8, 7, kit.M("#b9b4a9"), px + n[0] * 1, y + 0.2, pz + n[1] * 1, Math.atan2(n[0], n[1]));
          // 매표소 지붕
          const hx = px + n[0] * 10, hz = pz + n[1] * 10, hy = c.H(hx, hz), r1 = Math.atan2(n[0], n[1]);
          c.b.box(12, 0.25, 6, kit.M("#2f77b5"), hx, hy + 3.6, hz, r1);
          for (const u of [-5.5, 5.5]) for (const v of [-2.6, 2.6]) c.b.box(0.16, 3.6, 0.16, kit.M("#dfe3e5"), hx + Math.cos(r1) * u + Math.sin(r1) * v, hy, hz - Math.sin(r1) * u + Math.cos(r1) * v);
          letters(c, "갯배 타는 곳", 9, hx - n[0] * 3.1, hy + 4.6, hz - n[1] * 3.1, r1 + Math.PI, { bg: "#1f5f9e", glow: "#ffffff" });
        }
      }
      // 부두를 따라 묶인 고깃배
      let k = 0;
      for (let x = -c.r + 12; x < c.r - 12; x += 9)
        for (let z = -c.r + 12; z < c.r - 12; z += 9) {
          const q = c.d(x, z);
          if (q > -3.4 || q < -7.5 || k > 46 || c.rnd() < 0.55 || (best && Math.hypot(x - (best[0] + best[2]) / 2, z - (best[1] + best[3]) / 2) < best[4] / 2 + 10)) continue;
          const n = inward(c, x, z);
          fisher(c, x, z, 11 + c.rnd() * 7, Math.atan2(-n[1], n[0]) + (c.rnd() < 0.5 ? 0 : Math.PI), k++);
        }
    },
    update: (t) =>
      boats.forEach((o, i) => {
        const s = 0.5 - 0.5 * Math.cos(t * 0.16 + i * Math.PI), e = s * s * (3 - 2 * s);
        o.position.lerpVectors(run[i].a, run[i].b, e);
        o.position.y += Math.sin(t * 1.3 + i) * 0.04;
      }),
  });
};

/** 갯배 한 척 (길이 방향 = z) */
function gaetbae(kit: SliceCtx["kit"], night: boolean) {
  const g = new THREE.Group(), blue = kit.M("#1f78c1", undefined, { roughness: 0.45 }), wood = kit.M("#8a7a69", undefined, { roughness: 0.95 }), yel = kit.M("#e7b92e", undefined, { roughness: 0.8 }), st = kit.M("#c9ced1", undefined, { metalness: 0.6, roughness: 0.3 }), org = kit.M("#ee5a24", undefined, { roughness: 0.5 });
  const add = (q: THREE.BufferGeometry, m: THREE.Material) => {
    const o = new THREE.Mesh(q, m);
    o.castShadow = true;
    g.add(o);
  };
  add(new THREE.BoxGeometry(5, 1, 10).translate(0, 0.45, 0), blue);
  add(new THREE.BoxGeometry(5.2, 0.14, 10.2).translate(0, 0.98, 0), kit.M("#e9ecee"));
  add(new THREE.BoxGeometry(4.6, 0.06, 9.8).translate(0, 1.08, 0), wood);
  for (const s of [-0.7, 0.7]) add(new THREE.BoxGeometry(0.45, 0.02, 9.8).translate(s, 1.12, 0), yel);
  for (const s of [-1, 1]) {
    for (const y of [1.5, 1.85, 2.2]) add(new THREE.BoxGeometry(0.05, 0.05, 9.6).translate(s * 2.3, y, 0), st);
    for (let i = 0; i <= 8; i++) add(new THREE.BoxGeometry(0.06, 1.1, 0.06).translate(s * 2.3, 1.65, -4.8 + i * 1.2), st);
    for (const z of [-3, 0, 3]) add(new THREE.TorusGeometry(0.36, 0.1, 8, 18).rotateY(Math.PI / 2).translate(s * 2.4, 1.85, z), org);
  }
  add(new THREE.CylinderGeometry(0.05, 0.05, 4, 6).translate(2.1, 3, -4.4), st);
  add(new THREE.SphereGeometry(0.16, 8, 6).translate(2.1, 5.1, -4.4), lit(kit, night, "#e23a2e", 1.5));
  // 타고 있는 사람
  const cols = ["#2f3f57", "#d8892f", "#e6e1d6", "#7a2f38", "#5f7fa0", "#26282c"];
  for (let i = 0; i < 9; i++) {
    const x = ((i * 37) % 30) / 10 - 1.5, z = ((i * 53) % 70) / 10 - 3.5;
    add(new THREE.CapsuleGeometry(0.2, 0.85, 3, 8).translate(x, 1.75, z), kit.M(cols[i % 6]));
    add(new THREE.SphereGeometry(0.13, 8, 6).translate(x, 2.55, z), kit.M("#d7a684"));
  }
  return g;
}

// ───────── 서울

/** 석촌호수: 실제 호수 모양·산책로 벚꽃, 매직아일랜드 성과 롯데월드타워 */
const seokchon: Build = (night) =>
  slice(night, {
    area: "jamsil", at: [37.5103, 127.1008], r: 400, top: 230, cam: { yaw: 0.35, lift: 0.6, dist: 0.55, at: [-40, 0] }, park: ["blossom", "blossom", "leaf", "blossom", "pine"], wood: 4.5, maxTrees: 3200,
    clear: [[37.5126, 127.1025, 48]], water: { deep: "#1c5a4e", shallow: "#3f8a76", wave: 0.35 },
    extra: async (c) => {
      const tower = buildLotteTower(night), [x, z] = c.at(37.5126, 127.1025);
      tower.group.position.set(x, c.H(x, z), z);
      c.g.add(tower.group);
      await tower.ready;
      const { BUILD } = await import("./dioramaModels");
      const isl = BUILD["magic-island"]?.(night);
      if (isl) {
        const l = (c.data.l ?? []).map((p) => p).filter((p) => p.length > 8);
        void l;
        const [ix, iz] = c.at(37.5095, 127.0997);
        isl.group.position.set(ix, c.sea + 0.1, iz);
        isl.group.rotation.y = 2.5;
        c.g.add(isl.group);
        await isl.ready;
      }
    },
  });

export const BUILD13: Record<string, Build> = {
  "haeundae-beach": haeundae,
  "the-bay-101": bay101,
  "oryukdo-skywalk": oryukdo,
  taejongdae,
  "abai-village": abai,
  seokchon,
};
