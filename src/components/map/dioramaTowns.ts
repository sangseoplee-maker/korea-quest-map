/**
 * 골목·시장·공원 장면 (BUILD15): 실제 지도 조각 위에 걸어보기와 같은 거리를 지음 (dioramaSlice town).
 * 자리·길·건물 윤곽은 지도 그대로, 사진과 대조해 명물만 extra에서 얹음.
 */
import * as THREE from "three";
import { tiledWall } from "./dioramaKit";
import type { DioModel } from "./dioramaModels";
import { letters, V } from "./dioramaProps";
import { railway, ribbon, ring, runs } from "./dioramaProps2";
import { SHAPES } from "./dioramaShapes";
import { slice, type SliceCtx, type SliceOpt } from "./dioramaSlice";
import { along, books, cityWall, container, footbath, jig, lanterns, paifang, siteFences, stairs, tables, type P2 } from "./dioramaTownProps";

type Scene = (night: boolean) => DioModel;
/** 위도·경도에서 [동, 남] m 옮긴 자리 */
const off = ([a, b]: [number, number], e: number, s: number): [number, number] => [a - s / 110540, b + e / (111320 * Math.cos((a * Math.PI) / 180))];

/** 시장: 통로 가운데(at에서 [동, 남] m)를 네모로 잘라, 가까운 쪽 지붕을 걷고 통로를 따라 내려다봄 */
const market = (area: string, at: [number, number], by: [number, number], r: number, yaw: number, o: Partial<SliceOpt> & { low?: number; open?: number } = {}): Scene => (night) => {
  const { low = 8.6, open = r * 0.62, ...more } = o, vx = Math.sin(yaw), vz = Math.cos(yaw);
  return slice(night, {
    area,
    at: off(at, ...by),
    r,
    top: low + 6,
    tall: (h, x, z) => Math.min(h, low + (x * vx + z * vz > 0 ? 0 : 3.4)), // 보는 쪽 집은 낮춰 통로가 가리지 않게
    cars: 0.5,
    people: 0.6,
    cam: { yaw, lift: 0.72, dist: 0.5 },
    town: { roof: (x, z) => x * vx + z * vz < -open },
    ...more,
  });
};

/** 골목: 가까운 쪽 집을 낮춰 골목 안이 보이게 */
const alley = (area: string, at: [number, number], r: number, yaw: number, o: Partial<SliceOpt> & { max?: number } = {}): Scene => (night) => {
  const { max = 13, extra, ...more } = o, vx = Math.sin(yaw), vz = Math.cos(yaw);
  return slice(night, {
    area,
    at,
    r,
    top: max + 6,
    tall: (h, x, z) => Math.min(h, max + (x * vx + z * vz > r * 0.25 ? 0 : 4)),
    cars: 0.6,
    people: 2,
    cam: { yaw, lift: 0.78, dist: 0.52 },
    town: {},
    ...more,
    extra: (c) => {
      siteFences(c);
      return extra?.(c);
    },
  });
};
/** 선 [x, z, …]을 [동, 남]만큼 옮겨 점들로 */
const ln = (p: number[], e = 0, s = 0): P2[] => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2] - e, p[i * 2 + 1] - s]);
/** 선 둘레 나무 치우기 */
const clearTrees = (c: SliceCtx, line: P2[], q: number) => {
  const P = along(line, 2), T = c.spots.trees, k = T.filter(([x, , z]) => !P.some(([a, b]) => Math.hypot(a - x, b - z) < q));
  T.length = 0;
  T.push(...k);
};
const toLine = (p: P2[]) => (x: number, z: number) => Math.min(...p.slice(1).map(([bx, bz], i) => {
  const [ax, az] = p[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
}));

/** 노가리 골목: 공사장 가림막 맞은편, 호프집 앞에 늘어선 술상과 줄 전구 */
const nogari = (yaw: number, e: number, r: number): Scene => {
  const L = ln([-80, -14, 10, -21], e, -36);
  return alley("jongno", off([37.5667, 126.9918], e, -36), r, yaw, { people: 2.6, cars: 0.2, extra: (c) => tables(c, L, { off: 4.2, rows: 2 }) });
};
const CHORYANG = ln([9, -7, -32, -7], -12, -7);
const BOOKS = ln([-80, -40, -60, -30, -13, -10, 9, 0, 20, 15], -20, -10);
const AVENUE = ln([-100, -35, -10, -2], -48, -16);
const RAIL = ln([-95, -90, -70, -45, -38, -18, -22, 12, -4, 60, 12, 84], -20, 20);
const DONGMYO = ln([-8.5, -23.8, 30.2, 59.2, 43.9, 86.5], 14, 24);

/** 세운상가: 1~4층은 흰 난간 띠를 두른 넓은 아래채, 그 위로 물러선 갈색 아파트. 양옆 3층 높이 보행 데크가 청계천을 건넘 */
function sewoon(c: SliceCtx, x: number, z: number, ry: number) {
  const { kit, night } = c, J = jig(c, x, z, ry, 0.5), wh = kit.M("#cfccc2", undefined, { roughness: 0.85 }), br = kit.M("#b59c7c", undefined, { roughness: 0.8 }), pale = kit.M("#d8cdb8", undefined, { roughness: 0.8 }), dk = kit.M("#3a4046"), gl = kit.M(night ? "#ffe0a4" : "#46565f", undefined, night ? { emissive: new THREE.Color("#ffd28a"), emissiveIntensity: 0.55 } : { roughness: 0.18 }), glass = kit.M("#bfe0de", undefined, { roughness: 0.1, transparent: true, opacity: 0.45 }), deck = kit.M("#b9b4a8", undefined, { roughness: 0.95 }), wood = kit.M("#9a7350", undefined, { roughness: 0.9 }), gr = kit.M("#6f8f4a", undefined, { roughness: 1 });
  const W = 33, D = 98;
  // 아래채: 층마다 유리 + 흰 난간 띠
  J.box(W - 2.4, 15.2, D - 2.4, gl, 0, 0, 0);
  for (let f = 0; f <= 4; f++) {
    const y = f ? 3.6 + (f - 1) * 3.7 : 0;
    if (f) J.box(W, 1.25, D, wh, 0, y - 0.35, 0);
  }
  J.box(W - 0.6, 0.9, D - 0.6, wh, 0, 14.7, 0);
  for (let i = 0; i <= 27; i++) for (const s of [-1, 1]) J.box(0.4, 14.6, 0.4, wh, s * (W / 2 - 0.5), 0, -D / 2 + 1 + i * 3.55);
  for (let i = 0; i <= 9; i++) for (const s of [-1, 1]) J.box(0.4, 14.6, 0.4, wh, -W / 2 + 1 + i * 3.44, 0, s * (D / 2 - 0.5));
  J.box(12, 2.6, 0.5, dk, 0, 7.6, -D / 2 - 0.1);
  J.text("세운상가 SEWOON", 10.4, 0, 8.9, -D / 2 - 0.4, { color: "#ffffff" }, Math.PI);
  // 위채: 가운데 갈색 세로 띠, 층마다 창
  const w = 17, d = 68, cz = 6;
  J.box(w, 17, d, pale, 0, 15.4, cz);
  for (let f = 0; f < 5; f++) {
    for (const s of [-1, 1]) {
      J.box(0.3, 1.7, d - 2, gl, s * (w / 2 + 0.02), 16.9 + f * 3.2, cz);
      J.box(0.9, 0.7, d, f % 2 ? pale : br, s * (w / 2 + 0.3), 15.9 + f * 3.2, cz);
      for (let i = 0; i <= 17; i++) J.box(0.5, 1.8, 0.28, br, s * (w / 2 + 0.12), 16.9 + f * 3.2, cz - d / 2 + 1 + i * 3.88);
    }
    for (const e of [-1, 1]) for (const px of [-5.6, 5.6]) J.box(3.4, 1.7, 0.3, gl, px, 16.9 + f * 3.2, cz + e * (d / 2 + 0.02));
  }
  for (const e of [-1, 1]) J.box(4.4, 19.4, 0.8, br, 0, 15.4, cz + e * (d / 2 + 0.2));
  // 옥상 (서울옥상): 나무 데크·화단·벤치·난간
  J.box(w - 0.6, 0.12, d - 0.6, wood, 0, 32.4, cz);
  for (let i = 0; i < 7; i++) {
    J.box(3.4, 0.5, 2.2, wh, i % 2 ? 4.2 : -4.2, 32.5, cz - 24 + i * 8);
    J.box(3.1, 0.35, 1.9, gr, i % 2 ? 4.2 : -4.2, 32.85, cz - 24 + i * 8);
    const [tx, tz] = J.at(i % 2 ? 4.2 : -4.2, cz - 24 + i * 8);
    c.b.tree(tx, J.y + 33, tz, 2.4, "bush");
    J.box(2.4, 0.45, 0.6, wood, i % 2 ? -3.4 : 3.4, 32.5, cz - 24 + i * 8);
  }
  for (const s of [-1, 1]) {
    J.box(0.06, 1.1, d, glass, s * (w / 2 - 0.1), 32.5, cz);
    J.box(w, 1.1, 0.06, glass, 0, 32.5, cz + s * (d / 2 - 0.1));
  }
  J.box(6, 3.4, 7, pale, 0, 32.4, cz + 26);
  for (let i = 0; i < 26; i++) {
    const [px, pz] = J.at((c.rnd() - 0.5) * (w - 3), cz + (c.rnd() - 0.6) * (d - 8));
    c.b.folk(px, J.y + 32.55, pz, c.rnd() * 6.28);
  }
  // 양옆 공중 보행 데크 (청계천 다리까지)
  for (const s of [-1, 1]) {
    const px = s * (W / 2 + 3.4), L = 158, z0 = 24;
    J.box(6.2, 0.5, L, deck, px, 6.9, z0);
    J.box(6.6, 0.7, L, wh, px, 6.25, z0);
    for (const e of [-1, 1]) {
      J.box(0.06, 1.15, L, glass, px + e * 3.05, 7.4, z0);
      J.box(0.09, 0.08, L, dk, px + e * 3.05, 8.5, z0);
    }
    for (let i = 0; i < 20; i++) J.box(0.7, 6.3, 0.7, wh, px + s * 1.6, 0, z0 - L / 2 + 2 + i * 8.1);
    for (let i = 0; i < 26; i++) {
      const [qx, qz] = J.at(px + (c.rnd() - 0.5) * 4, z0 + (c.rnd() - 0.5) * L * 0.96);
      c.b.folk(qx, J.y + 7.4, qz, c.rnd() * 6.28);
    }
    // 세운메이커스큐브: 데크 위 작은 유리 상자 가게
    for (let i = 0; i < 6; i++) {
      J.box(2.5, 2.6, 5, i % 2 ? wh : dk, px - s * 1.6, 7.4, -30 + i * 13);
      J.box(0.1, 1.9, 4.2, gl, px - s * 0.32, 7.7, -30 + i * 13);
    }
    // 북쪽 끝 에스컬레이터·계단
    const n = 24;
    for (let i = 0; i < n; i++) J.box(3, 0.32, 0.5, deck, px, (6.8 * i) / n, z0 - L / 2 - 12 + i * 0.5);
  }
}

/** 낙산 구간 한양도성: 북쪽은 지도의 성벽 선, 남쪽(이화동 위)은 성곽길을 따라 이음 */
const naksanWall = (c: SliceCtx) => {
  const N = ring(c, SHAPES.wallNaksan), [x, z] = c.at(37.5803, 127.0072);
  const S = ([[88, 165], [95, 112], [112, 84], [128, 42], [138, 10]] as P2[]).map(([a, b]): P2 => [a + x, b + z]);
  const L = [...S, ...N];
  clearTrees(c, L, 4.5);
  cityWall(c, L, { h: 4.8, out: -1 });
};

export const BUILD15: Record<string, Scene> = {
  ikseondong: alley("gyeongbok", [37.5739, 126.9897], 54, 0.5, { max: 11, people: 3, town: { tone: { hanok: 0.92, maxH: 9 } } }),
  insadong: alley("gyeongbok", [37.5741, 126.9854], 56, 0.35, { people: 3.4 }),
  "seosulla-gil": alley("jongno", off([37.57425, 126.99189], 10, 0), 52, 0.45, { town: { tone: { hanok: 0.55 } }, max: 10 }),
  "nogari-alley": nogari(0.25, -22, 40),
  "euljiro-alley": nogari(1.2, -20, 42),
  garosugil: alley("cheongdam", [37.52063, 127.02318], 62, 0.4, { people: 3 }),
  "seongsu-popup": alley("seongsu", [37.5447, 127.0535], 62, 0.4, { people: 3, town: { tone: { look: "brick" } } }),
  "dongdaemun-fashion": alley("dongdaemun", off([37.5678, 127.0078], 40, 6), 100, 0.75, { max: 110, clear: [[...off([37.5678, 127.0078], 200, 50), 130]], people: 2.4, town: { tone: { look: "glass" } } }),
  seochon: alley("inwangsan", [37.5797, 126.969], 56, 0.4, { max: 10, town: { tone: { hanok: 0.62 } } }),
  bukchon: alley("gyeongbok", [37.5826, 126.983], 60, 0.2, { dem: "bukchon", people: 2.6, town: { tone: { hanok: 0.95 } } }),
  "myeongdong-street": alley("myeongdong", [37.5636, 126.98515], 66, 0.45, { max: 22, people: 4, cars: 0.3 }),
  "hongdae-street": alley("hongdae", off([37.5563, 126.9236], -14, 40), 66, 0.55, { max: 17, people: 3.4 }),
  "seongsu-cafe": alley("seongsu", off([37.5446, 127.0557], 0, 0), 62, 0.4, { people: 2.6, town: { tone: { look: "brick" } } }),
  gamcheon: alley("gamcheon", [35.0969, 129.0097], 105, -0.5, { dem: "gamcheon", max: 8, people: 1.6, cars: 0.3, town: { slope: true }, cam: { yaw: -0.5, lift: 0.62, dist: 0.62 } }),
  haebangchon: alley("haebangchon", [37.5451, 126.9857], 66, 0.4, { dem: "haebangchon", town: { slope: true } }),
  ihwa: alley("dongdaemun", [37.5794, 127.0064], 82, 0.5, { dem: "ihwa", max: 9, people: 2.6, town: { slope: true }, extra: (c) => naksanWall(c) }),
  naksan: (night) => slice(night, { area: "dongdaemun", dem: "naksan", at: off([37.5803, 127.0072], 92, -42), r: 92, top: 50, people: 2, wood: 2, town: { slope: true }, cam: { yaw: 2.2, lift: 0.74, dist: 0.46, at: [12, -14] }, tall: (h) => Math.min(h, 10), extra: (c) => naksanWall(c) }),
  "sewoon-rooftop": alley("jongno", off([37.56949, 126.99516], 0, 20), 90, -2.55, { max: 24, clear: [[...off([37.56949, 126.99516], 11, 24), 24]], top: 46, extra: (c) => sewoon(c, 11, 4, 0.06) }),
  "busan-chinatown": alley("busanstation", off([35.1143, 129.0388], -32, -26), 44, 2.52, { clear: [[...off([35.1143, 129.0388], -19, -67), 9]], people: 3, cars: 0.3, town: { tone: { nocar: true } }, extra: (c) => {
    const [x, z] = ln([-11, -61], -32, -26)[0];
    paifang(c, x, z, 2.53, { w: 8.8 });
    lanterns(c, ln([-85, 62, -62, 28, -45, 0, -25, -40, -15, -56], -32, -26), 6.4, 6);
  } }),
  "choryang-ibagu": alley("busanstation", off([35.117089, 129.035336], -12, -7), 56, 1.35, { dem: "choryang-ibagu", max: 9, town: { slope: true, bare: (x, z) => x > -26 && x < 26 && Math.abs(z) < 7 }, extra: (c) => {
    clearTrees(c, CHORYANG, 7);
    const y = stairs(c, CHORYANG[0], CHORYANG[1], 3.6, { n: 168, lift: 1.4 }), { kit, b } = c, st = kit.M("#8d9599", undefined, { roughness: 0.4, metalness: 0.4 }), [[ax, az], [ex]] = CHORYANG, z = az - 4.2;
    // 나란히 오르는 모노레일: 외줄 레일·기둥·달걀 모양 칸
    const P = Array.from({ length: 25 }, (_, i) => V(ax + ((ex - ax) * i) / 24, y(i / 24) + 1.1, z + 0.0001 * i));
    c.g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 60, 0.22, 8), st));
    for (let i = 0; i < P.length; i += 3) b.box(0.3, 2.6, 0.3, st, P[i].x, P[i].y - 2.7, z);
    const car = new THREE.Mesh(new THREE.CapsuleGeometry(1.05, 1.5, 6, 16).rotateZ(Math.PI / 2), kit.M("#e8742c", undefined, { roughness: 0.35 })), win = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.8, 2.16), kit.M(c.night ? "#ffe2a0" : "#2f3c44", undefined, { roughness: 0.15 }));
    win.position.y = 0.3;
    car.add(win);
    car.castShadow = true;
    c.g.add(car);
    const C = new THREE.CatmullRomCurve3(P);
    c.tick.push((t) => car.position.copy(C.getPointAt(0.08 + 0.84 * (0.5 - 0.5 * Math.cos(t * 0.22)))).add(V(0, 1.35, 0)));
  } }),
  "bosu-books": alley("nampo", off([35.103174, 129.027284], -20, -10), 44, 1.13, { people: 2.6, cars: 0.3, extra: (c) => {
    books(c, BOOKS, { off: 2.6 });
    books(c, BOOKS, { off: -2.6, awn: "#7a3b2c" });
  } }),
  "biff-square": market("nampo", [35.0982, 129.0279], [10, -9], 46, -1.31, { low: 9.5, people: 2, extra: (c) => {
    const m = letters(c, "BIFF", 9, -8, 0.7, 3, 0, { color: "#efe9dc" });
    m.rotation.set(-Math.PI / 2, 0, -1.31);
  } }),
  "dongnae-oncheon": alley("dongnae", off([35.219998, 129.081445], 14, 4), 44, 0.5, { max: 11, people: 2.4, town: { bare: (x, z) => Math.abs(x - 9) < 24 && z > -5 }, extra: (c) => {
    footbath(c, 7, 6, 0.08);
    for (const [x, z] of [[-6, -1], [2, -2], [10, -2], [18, -1], [-8, 15], [26, 15], [28, 4], [-10, 27], [12, 32], [29, 30]] as P2[]) c.b.tree(x, c.H(x, z), z, 5.5, "pine");
  } }),
  understand: alley("seongsu", off([37.5434, 127.0447], -48, -16), 50, 0.7, { people: 2.4, town: { bare: (x, z) => toLine(AVENUE)(x, z) < 24 }, extra: (c) => {
    const ry = -0.352, C = ["#e08a2e", "#2f6b5a", "#e3b43a", "#7f8a90", "#c8452f", "#e08a2e", "#33506b"];
    ribbon(c, AVENUE, 9, c.kit.M("#9a7350", undefined, { roughness: 0.9 }), { lift: 0.1 });
    for (const s of [-1, 1]) {
      const P = runs(AVENUE, 6.6, c.r - 4).flat();
      P.forEach(([x, z], i) => {
        const px = x + 0.345 * 8.2 * s, pz = z - 0.939 * 8.2 * s;
        if (i % 6 === 3) return;
        const col = C[(i * 2 + (s > 0 ? 3 : 0)) % C.length], a = s > 0 ? ry : ry + Math.PI;
        container(c, px, pz, a, col, { open: true, text: i === 2 ? "UNDER STAND AVENUE" : undefined });
        if ((i + (s > 0 ? 1 : 0)) % 3 === 0) container(c, px, pz, a, C[(i + 4) % C.length], { y: 2.62, open: i % 2 === 0 });
      });
    }
    clearTrees(c, AVENUE, 12);
    for (const [x, z] of along(AVENUE, 11)) if (Math.abs(x) < c.r - 2 && Math.abs(z) < c.r - 2) c.b.tree(x, c.H(x, z), z, 5, "leaf");
  } }),
  "dosan-park": alley("cheongdam", [37.52429, 127.03525], 118, 0.35, { max: 20, wood: 1.6, cam: { yaw: 0.35, lift: 0.7, dist: 0.48, at: [0, 10] }, extra: (c) => {
    // 도산 안창호 묘소(둥근 봉분·호석)와 동상
    const { kit, b } = c, x = -2, z = -24, y = c.H(x, z), st = kit.M("#cfc9bb", undefined, { roughness: 0.9 }), gr = kit.M("#7f9a4e", undefined, { roughness: 1 }), bz = kit.M("#4f4a3c", undefined, { roughness: 0.45, metalness: 0.5 });
    clearTrees(c, [[x, z - 6], [x, z + 12]], 9);
    b.box(15, 0.35, 15, st, x, y - 0.1, z);
    b.add(new THREE.CylinderGeometry(3.7, 3.8, 0.8, 28).translate(x, y + 0.6, z - 1.5), st);
    b.add(new THREE.SphereGeometry(3.6, 28, 10, 0, 6.3, 0, Math.PI / 2).scale(1, 0.62, 1).translate(x, y + 0.98, z - 1.5), gr);
    b.box(2, 0.7, 1.2, st, x, y + 0.25, z + 4);
    b.box(0.8, 2.6, 0.4, st, x - 4.4, y + 0.25, z + 4);
    const X = 21, Z = -14, h = c.H(X, Z);
    clearTrees(c, [[X, Z], [X, Z + 8]], 6);
    b.box(3, 2.6, 3, st, X, h, Z);
    b.add(new THREE.CylinderGeometry(0.42, 0.62, 2.5, 12).translate(X, h + 3.85, Z), bz);
    b.add(new THREE.SphereGeometry(0.33, 14, 10).translate(X, h + 5.4, Z), bz);
    for (const s of [-1, 1]) b.add(new THREE.CapsuleGeometry(0.15, 1.1, 4, 8).rotateZ(s * 0.14).translate(X + s * 0.56, h + 4.3, Z), bz);
  } }),
  yeontral: alley("hongdae", off([37.5617, 126.9234], -20, 20), 62, 0.6, { people: 3.2, cars: 0.5, wood: 2.2, extra: (c) => {
    const P = RAIL.map(([x, z]): P2 => [x + 5.6, z - 3.2]);
    clearTrees(c, P, 3.6);
    railway(c, P, { bed: 4.4 });
  } }),
  "gyeongui-path": alley("hongdae", off([37.565, 126.9215], -66, 52), 62, 0.5, { people: 3, cars: 0.5, wood: 2.4, extra: (c) => {
    const P = ln([-125, -60, -95, -5, -75, 50, -45, 100, -10, 140], -66, 52).map(([x, z]): P2 => [x - 6, z + 2.4]);
    clearTrees(c, P, 2.6);
    ribbon(c, P, 2.6, c.kit.M("#b7b0a0", undefined, { roughness: 1 }), { lift: 0.07 });
    ribbon(c, P, 1.7, c.kit.M(c.night ? "#2f5560" : "#6d9ea3", undefined, { roughness: 0.08 }), { lift: 0.11 });
  } }),
  namsangol: alley("myeongdong", off([37.5593, 126.9945], 10, 4), 74, 3.5, { cam: { yaw: 3.5, lift: 0.7, dist: 0.46, at: [8, 0] }, dem: "namsangol", max: 12, people: 1.6, wood: 1.5, town: { hanok: (x, z) => x > -56 && x < 44 && z > -64 && z < 82 }, extra: (c) => {
    for (const [x0, z0, x1, z1] of [[8, -44, 40, -44], [40, -44, 40, -10], [8, -44, 8, -10], [6, -2, 38, -2], [38, -2, 38, 24], [6, -2, 6, 24], [-8, 26, 18, 26], [18, 26, 18, 56], [-8, 26, -8, 56]]) tiledWall(c.kit, c.b, V(x0 - 2, c.H(x0 - 2, z0 - 2), z0 - 2), V(x1 - 2, c.H(x1 - 2, z1 - 2), z1 - 2), 1.7, 0.5);
  } }),
  gwangjang: market("dongdaemun", [37.57012, 126.999799], [-44, -4], 42, 1.75),
  namdaemun: market("myeongdong", [37.559186, 126.977654], [-37, 14], 48, 0.2),
  "tongin-market": market("inwangsan", [37.580767, 126.969948], [14, 9], 38, 1.75),
  "dongmyo-market": market("dongdaemun", [37.5732, 127.0177], [14, 24], 46, 0.42, { wood: 1.6, town: { hanok: (x, z) => toLine(DONGMYO)(x, z) < 90 && x > z * 0.45 + 4 }, extra: (c) => {
    // 동관왕묘 돌담 (난전이 기대어 선 담)
    for (const P of runs(DONGMYO, 5, c.r - 0.5)) for (let i = 0; i + 1 < P.length; i++) {
      const f = ([x, z]: [number, number, number]) => V(x + 0.9 * 6.4, c.H(x + 5.8, z - 2.7), z - 0.43 * 6.4);
      tiledWall(c.kit, c.b, f(P[i]), f(P[i + 1]), 2.6, 0.7);
    }
    clearTrees(c, DONGMYO, 8);
  } }),
  "pungmul-market": market("dongdaemun", [37.5734, 127.024], [134, 71], 52, 1.7),
  "gukje-market": market("nampo", [35.101091, 129.028051], [24, 10], 42, 0.1),
  "bupyeong-market": market("nampo", [35.101559, 129.026021], [-16, 14], 42, 0.1),
  "jumunjin-market": market("jumunjin", [37.89137, 128.827945], [8, 6], 46, 0.3),
  "dongmun-market": market("jeju-oldtown", [33.511531, 126.526046], [-6, -56], 50, 0.35, { water: { deep: "#3e6464", shallow: "#6f8f86", wave: 0.2 } }),
  "sokcho-market": market("abai", [38.203936, 128.590523], [2, -48], 46, 0.28),
  "gangneung-market": market("gangneung", [37.753997, 128.898632], [4, 18], 46, -0.75),
};
