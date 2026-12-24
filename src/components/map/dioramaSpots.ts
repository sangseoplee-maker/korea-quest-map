/**
 * 19차(셋째): 광장·동상·미술관·한강·놀이공원·케이블카·바위산 — 줄여 꾸민 옛 받침 대신 실제 지도 조각 위 실제 자리에.
 * 건물 윤곽·케이블카 선·성벽 선은 OSM, 산 높이는 지형 자료. 자리는 모두 핀에서 [동, 남] m
 */
import * as THREE from "three";
import { areaExtent, getArea } from "@/lib/areas";
import { banpoFrame, buildBanpoMap } from "./banpoBridge";
import { block, both, canvas, feetOf, off as inset, type Put } from "./dioramaBuildings";
import { beam } from "./dioramaKit";
import { BUILD, type DioModel } from "./dioramaModels";
import { BUILD3 } from "./dioramaModels3";
import { BUILD6 } from "./dioramaModels6";
import { BUILD7 } from "./dioramaModels7";
import { BUILD8 } from "./dioramaModels8";
import { off } from "./dioramaParks";
import { compose, guest, made, placed, PAVED, type Build, type P2, type Piece } from "./dioramaPlaced";
import { letters, V } from "./dioramaProps";
import { gondola, ride, ropeway, slab } from "./dioramaProps2";
import type { SliceCtx } from "./dioramaSlice";
import { none, glade } from "./dioramaTemples";
import { cityWall } from "./dioramaTownProps";
import { buildGranite } from "./granite";
import { buildNSeoulTower } from "./nseoulTower";
import { demHeight, makeDem } from "./terrain";

// ───────── 서울 도심

/** 서울광장·시청: 옛 청사(서울도서관)와 뒤의 물결 유리 새 청사 — 새 청사는 실제 너비 107m */
const cityHall: Piece[] = [
  { old: BUILD3["seoul-plaza"], box: [-33, -14, 33, 12], at: [-6, 0], size: [1.16, 1, 1], clr: 30, drop: PAVED },
  { old: BUILD3["seoul-plaza"], box: [-36, -54, 37, -8.2], at: [45, -43], size: [1.46, 1, 1.04], clr: 44, drop: PAVED },
];
const seoulPlaza = placed({
  old: compose(cityHall, { clears: [[-6, 0, 30], [20, -43, 26], [45, -43, 26], [75, -43, 26], [95, -43, 16], [-34, -20, 12]] }),
  at: [37.5663, 126.9779], mid: [14, 14], area: "myeongdong", r: 118, top: 56, people: 1.6, cam: { yaw: 0.35, lift: 0.75, dist: 0.6 },
  extra: (c) => glade(c, [-6, 54, 40], [14, 66, 30]),
});

/** 광화문광장: 세종대왕·이순신 동상 (자리는 OSM), 서쪽에 세종문화회관 */
const SEJONG: P2 = [37.57288, 126.97691], YI: P2 = [37.571, 126.9769];
const SQUARE = { area: "gyeongbok", top: 40, people: 1.8 };
const statueS: Piece = { old: BUILD8.t1364932, box: [-7.6, -6, 7.6, 14.5], at: [0, 0], turn: 3, flat: 16, clr: 9, drop: PAVED };
const statueY: Piece = { old: BUILD8.t1364975, box: [-13.5, -14.5, 13.5, 26.5], at: [0, 0], turn: 3, flat: 20, clr: 9, drop: PAVED };
const hall = (c: SliceCtx) => guest(c, [{ old: BUILD8.t129735, at: [0, 0], drop: PAVED, flat: 60, clr: 0 }], off([37.57201, 126.976307], -62, -30));
const HALL: [number, number, number][] = [[-70, -40], [-70, 0], [-95, -40], [-95, 0], [-50, -40], [-50, -5]].map(([e, s]) => [...off([37.57201, 126.976307], e, s), 24]);
const sejong = placed({ old: compose([statueS]), at: SEJONG, mid: [-18, 22], ...SQUARE, r: 92, clear: HALL, cam: { yaw: 0.5, lift: 0.5, dist: 0.3, at: [16, -18] }, extra: hall });
const yi = placed({ old: compose([statueY]), at: YI, mid: [4, -8], ...SQUARE, r: 84, cam: { yaw: 0.45, lift: 0.5, dist: 0.3, at: [-4, 10] } });

// ───────── 리움미술관: 세 건축가의 세 건물 (OSM 윤곽)
const pt = (s: string): P2[] => s.split(" ").map((q) => q.split(",").map(Number) as P2);
const M2 = pt("66.8,-7 38.3,-19.5 37.8,-43 54.8,-41 61.8,-58 83.8,-49"), CEN = pt("-33.2,13.5 -28.7,17 16.3,15 23.8,15.5 29.8,-11 17.8,-18 4.8,-20.5 -4.2,-19 -27.2,-11 -31.2,-6.5"), BAR = pt("-18,-41.5 20.5,-55.5 23,-49 -14.5,-33");
function leeum({ g, b, kit, night, H }: Put) {
  const brick = kit.M("#ffffff", canvas(256, 256, (x) => {
    x.fillStyle = "#5e3626";
    x.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 16; r++)
      for (let c = 0; c < 8; c++) {
        const l = ((r * 5 + c * 3) % 5) * 7;
        x.fillStyle = `rgb(${122 + l},${70 + l / 2},${50 + l / 3})`;
        x.fillRect(c * 32 + (r % 2) * 16 - 16, r * 16 + 1, 30, 14);
      }
  }), { roughness: 0.92 });
  brick.map!.wrapS = brick.map!.wrapT = THREE.RepeatWrapping;
  brick.map!.repeat.set(0.4, 0.4);
  const slit = kit.M("#20262b", undefined, { roughness: 0.25, metalness: 0.4, ...(night ? { emissive: new THREE.Color("#ffc97a"), emissiveIntensity: 0.5 } : {}) });
  const rust = kit.M("#6d4632", undefined, { roughness: 0.5, metalness: 0.55 }), dark = kit.M("#23282c", undefined, { roughness: 0.35, metalness: 0.5 });
  const glass = kit.M("#87a3ae", undefined, { roughness: 0.08, metalness: 0.55, ...(night ? { emissive: new THREE.Color("#ffdf9f"), emissiveIntensity: 0.55 } : {}) });
  const ston = kit.M("#c9c4b8", undefined, { roughness: 0.95 }), roof = kit.M("#8d8a84", undefined, { roughness: 1 });
  const low = (p: P2[]) => Math.min(...p.map(([x, z]) => H(x, z))) - 0.6, high = (p: P2[]) => Math.max(...p.map(([x, z]) => H(x, z)));
  // 뮤지엄 1 (마리오 보타): 아래가 좁은 원통 — 테라코타 벽돌, 총안 같은 꼭대기와 유리 돔, 옆의 네모 덩어리
  {
    const cx = 20.5, cz = -41.5, y = low([[cx, cz], [cx + 9, cz], [cx - 9, cz], [cx, cz + 9]]), t = high([[cx, cz], [cx, cz - 11]]) + 15;
    const cone = new THREE.CylinderGeometry(11.6, 7.8, t - y, 56, 1, true).translate(cx, (t + y) / 2, cz), uv = cone.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 62, uv.getY(i) * (t - y));
    b.add(cone, brick);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      b.add(new THREE.BoxGeometry(1.5, 1.3, 0.8).rotateY(a).translate(cx + Math.sin(a) * 11.2, t + 0.65, cz + Math.cos(a) * 11.2), brick);
    }
    b.add(new THREE.CylinderGeometry(11, 11, 0.3, 48).translate(cx, t - 0.1, cz), roof);
    b.add(new THREE.SphereGeometry(6.4, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.42, 1).translate(cx, t, cz), glass);
    for (const lv of [0.34, 0.6])
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + lv, q = 7.8 + (11.6 - 7.8) * lv + 0.05;
        b.add(new THREE.BoxGeometry(0.7, 1.7, 0.3).rotateY(a).translate(cx + Math.sin(a) * q, y + (t - y) * lv, cz + Math.cos(a) * q), slit);
      }
    const yb = low(BAR), tb = high(BAR) + 13;
    block(b, BAR, yb, tb, brick, { top: roof });
    for (let i = 1; i < 9; i++) {
      const k = i / 9, x = -14.5 + 37.5 * k, z = -33 - 16 * k;
      b.box(0.6, 3.6, 0.25, slit, x + 0.12, tb - 5.6, z + 0.12, 0.4);
    }
  }
  // 뮤지엄 2 (장 누벨): 유리 위에 크기가 다른 녹슨 스테인리스 상자들이 튀어나옴
  {
    const y = low(M2), t = high(M2) + 12;
    block(b, inset(M2, -1.2), y, t - 7, glass, { top: roof });
    block(b, M2, t - 7, t, rust, { top: dark, under: true });
    M2.forEach(([ax, az], i) => {
      const [bx, bz] = M2[(i + 1) % M2.length], L = Math.hypot(bx - ax, bz - az), ry = -Math.atan2(bz - az, bx - ax), nx = (bz - az) / L, nz = -(bx - ax) / L;
      for (let k = 0, s = 2.4; s < L - 3; k++) {
        const w = 2.6 + ((k * 7 + i * 3) % 4) * 0.9, h = 2.4 + ((k * 5 + i) % 3) * 1.1, d = 0.8 + ((k * 3 + i * 5) % 4) * 0.55, u = (s + w / 2) / L;
        b.box(w, h, d, (k + i) % 3 ? rust : dark, ax + (bx - ax) * u + (nx * d) / 2, t - 6.3 + ((k * 5) % 3) * 1.0, az + (bz - az) * u + (nz * d) / 2, ry);
        s += w + 0.9;
      }
    });
  }
  // 아동교육문화센터 (렘 콜하스): 비스듬히 휜 유리 벽 안에 뜬 검은 콘크리트 상자
  {
    const y = low(CEN), t = high(CEN) + 9;
    block(b, CEN, y, t - 1.2, glass, { top: roof });
    CEN.forEach(([ax, az], i) => {
      const [bx, bz] = CEN[(i + 1) % CEN.length], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2.4));
      for (let k = 0; k < n; k++) b.add(beam(V(ax + ((bx - ax) * k) / n, y, az + ((bz - az) * k) / n), V(ax + ((bx - ax) * k) / n + 0.01, t - 1.2, az + ((bz - az) * k) / n), 0.16, 0.22), dark);
    });
    block(b, inset(CEN, 0.5), t - 1.2, t, ston, { under: true });
    const box: P2[] = [[-21, -9], [14, -14], [17, 8], [-18, 10]];
    block(b, box, t, t + 5, dark, { top: roof });
  }
  // 데크 광장
  const deck: P2[] = [[-14, -31], [22, -28], [36, -20], [35, -12], [18, -19], [4, -21.5], [-4, -20], [-14, -17]], yd = high(deck) + 0.1;
  block(b, deck, yd - 1.4, yd, kit.m.wood);
  if (night) letters({ g, night }, "LEEUM", 7, 0, high(CEN) + 5, 16.6, 0.05, { color: "#ffffff" });
}
const hannamLeeum = both([37.53817, 126.99865], leeum, {
  area: "hannam", dem: "hannam-leeum", at: off([37.53817, 126.99865], 22, -16), r: 84, top: 26, clear: ([[21, -42, 13], [57, -36, 14], [-3, -2, 14], [2, -44, 9]] as const).map(([e, s, r]) => [...off([37.53817, 126.99865], e, s), r]), cam: { yaw: 0.35, lift: 0.85, dist: 0.6 },
}, { keep: [84, 58], feet: [...feetOf(M2), ...feetOf(CEN), ...feetOf(BAR), [9, -53, 32, -30]], clears: [[21, -42, 13], [57, -36, 14], [-3, -2, 14], [2, -44, 9]] });

// ───────── 뚝섬 자벌레: 전철역에서 한강 쪽으로 기어 내려와 끝이 도르르 말린 은빛 원통 (OSM 윤곽의 가운데 선)
const JB: [number, number, number, number][] = [[-77.4, -70, 12.6, 4.4], [-83.5, -52, 12.4, 4.5], [-90.5, -32, 12.1, 4.6], [-98, -11, 11.7, 4.7], [-106, 12, 11.2, 4.8], [-114, 34, 10.6, 4.9], [-121.5, 54, 10, 5.1], [-127.5, 69, 9.6, 5.3], [-135.5, 78.6, 9.2, 5.6], [-146, 83.8, 8.8, 5.9], [-157, 84.4, 8.4, 6.2], [-168, 81.6, 8, 6.5], [-177.4, 74.8, 7.6, 6.8], [-183, 65, 7.4, 7], [-185, 54, 7.2, 6.8], [-183, 43, 6.9, 6.2], [-179.5, 36, 6.4, 5.4]];
const JB0: P2 = [-120, 40];
function jbug({ g, b, kit, night, H }: Put) {
  const P = JB.map(([x, z, y]) => V(x - JB0[0], y, z - JB0[1])), cv = new THREE.CatmullRomCurve3(P, false, "centripetal"), N = 260, M = 26, L = cv.getLength();
  const pos: number[] = [], uv: number[] = [], ix: number[] = [], up = V(0, 1, 0);
  const at = (t: number) => {
    const c = cv.getPointAt(t), d = cv.getTangentAt(t), s = V(0, 0, 0).crossVectors(up, d).normalize(), n = V(0, 0, 0).crossVectors(d, s).normalize(), u = cv.getUtoTmapping(t, 0) * (JB.length - 1), i = Math.min(JB.length - 2, Math.floor(u));
    // 마디: 자벌레처럼 살짝 잘록함, 끝은 둥글게 오므라듦
    const end = Math.min(1, Math.sqrt(Math.max(0, 1 - ((t - 0.965) / 0.035) ** 2 * (t > 0.965 ? 1 : 0)))), r = (JB[i][3] + (JB[i + 1][3] - JB[i][3]) * (u - i)) * (0.985 + 0.03 * Math.abs(Math.sin((t * L * Math.PI) / 11))) * Math.max(0.02, end);
    return { c, s, n, r };
  };
  for (let i = 0; i <= N; i++) {
    const { c, s, n, r } = at(i / N);
    for (let j = 0; j <= M; j++) {
      const a = (j / M) * Math.PI * 2, x = Math.sin(a) * r * 1.06, y = Math.cos(a) * r * 0.9;
      pos.push(c.x + s.x * x + n.x * y, c.y + s.y * x + n.y * y, c.z + s.z * x + n.z * y);
      uv.push((i / N) * (L / 11), j / M);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * (M + 1) + j, e = a + M + 1;
    ix.push(a, a + 1, e, a + 1, e + 1, e);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  // 은빛 판: 마디마다 이음매, 양옆으로 큰 타원 창
  const win = night ? "#ffe2a4" : "#33434e";
  const draw = (x: CanvasRenderingContext2D, glow: boolean) => {
    x.fillStyle = glow ? "#000" : "#cfd3d5";
    x.fillRect(0, 0, 512, 512);
    if (!glow)
      for (let i = 0; i < 16; i++) {
        x.fillStyle = i % 8 ? "rgba(96,106,112,.35)" : "rgba(70,78,84,.75)";
        x.fillRect(i * 32, 0, i % 8 ? 1.5 : 4, 512);
      }
    for (const v of [0.25, 0.75]) {
      x.fillStyle = glow ? "#fff" : "#eef0f1";
      x.beginPath();
      if (!glow) {
        x.ellipse(256, v * 512, 128, 47, 0, 0, 7);
        x.fill();
      }
      x.fillStyle = glow ? "#ffdf9f" : win;
      x.beginPath();
      x.ellipse(256, v * 512, 112, 37, 0, 0, 7);
      x.fill();
    }
  };
  const T = canvas(512, 512, (x) => draw(x, false));
  T.wrapS = T.wrapT = THREE.RepeatWrapping;
  const skin = new THREE.MeshStandardMaterial({ map: T, roughness: 0.38, metalness: 0.35 });
  if (night) {
    const E = canvas(512, 512, (x) => draw(x, true));
    E.wrapS = E.wrapT = THREE.RepeatWrapping;
    skin.emissive.set("#ffffff");
    skin.emissiveMap = E;
    skin.emissiveIntensity = 0.75;
  }
  const tube = new THREE.Mesh(geo, skin);
  tube.castShadow = tube.receiveShadow = true;
  g.add(tube);
  // 앞머리(전철역 쪽) 막음 + 다리: 곧은 구간은 벌어진 콘크리트 기둥, 말린 끝은 땅에 앉음
  const conc = kit.M("#c4c1ba", undefined, { roughness: 0.85 }), gl = kit.M(night ? "#ffe0a0" : "#5a6d78", undefined, { roughness: 0.15, metalness: 0.4 });
  const h = at(0), f = cv.getTangentAt(0);
  b.add(new THREE.CylinderGeometry(4.2, 4.2, 0.4, 28).rotateX(Math.PI / 2).rotateY(Math.atan2(f.x, f.z)).translate(h.c.x, h.c.y, h.c.z), gl);
  for (let d = 9; d < L - 14; d += 17) {
    const { c, s, r } = at(d / L), lo = c.y - r * 0.82;
    for (const k of [-1, 1]) {
      const bx = c.x + s.x * k * 1.3, bz = c.z + s.z * k * 1.3, y0 = H(bx, bz) - 0.6;
      if (lo - y0 > 1) b.add(beam(V(bx, y0, bz), V(c.x + s.x * k * 3.3, lo + 1.4, c.z + s.z * k * 3.3), 1.5, 1.2), conc);
    }
  }
  // 말린 끝 아래층 (유리 두른 입구)
  const [ex, ez] = [-184 - JB0[0], 56 - JB0[1]];
  b.add(new THREE.CylinderGeometry(5.6, 5.9, 4, 32).translate(ex, H(ex, ez) + 1.6, ez), gl);
}
const JBAT = off([37.5307, 127.0671], ...JB0);
const jabeolle = both(JBAT, jbug, {
  area: "ttukseom", at: off(JBAT, 6, -8), r: 128, top: 26, noBridge: false, water: { deep: "#28505a", shallow: "#5d8378", wave: 0.5 }, wood: 0.7,
  clear: JB.map(([x, z]) => [...off([37.5307, 127.0671], x, z), 9]), tall: (h, x, z, a) => (a > 3000 && a < 3700 ? 0 : a > 3700 ? 21 : h), cam: { yaw: -0.6, lift: 0.6, dist: 0.55 },
}, { keep: [72, 116], feet: JB.map(([x, z, , r]) => [x - JB0[0] - r, z - JB0[1] - r, x - JB0[0] + r, z - JB0[1] + r]), clears: [...JB.map(([x, z]) => [x - JB0[0], z - JB0[1], 9] as [number, number, number]), [-31, 4, 6]] });

// ───────── 여의도·홍대·코엑스
const seoulDal = placed({ old: compose([{ old: BUILD["seoul-dal"], at: [0, 0], turn: 40, clr: 24 }]), at: [37.526158, 126.922435], area: "yeouido", r: 92, top: 52, wood: 0.9, cam: { yaw: 0.7, lift: 0.5, dist: 0.52 } });
const sangsang = placed({
  old: compose([{ old: BUILD7.sangsang, box: [-5.5, -17.5, 17.5, 4.5], at: [5.5, -9.6], turn: -86, size: [0.95, 0.86, 1], flat: 30, clr: 12 }]),
  at: [37.5509, 126.921], mid: [10, -2], area: "hongdae", r: 58, top: 34, cars: 0.8, people: 2.4, tall: (h) => Math.min(h, 20), town: {}, cam: { yaw: 1.05, lift: 0.75, dist: 0.55 },
});
const coexWave = placed({
  old: compose([{ old: BUILD6["coex-wave"], box: [-67, -67, 1.5, 1.5], at: [62 - 21, -42 + 25], turn: -109, size: [0.62, 1, 0.92], flat: 40, clr: 0 }], { noMap: true }),
  at: [37.5118, 127.0596], mid: [66, -44], area: "coex", r: 88, top: 60, tall: (h) => Math.min(h, 60), people: 2, cam: { yaw: 2.3, lift: 0.4, dist: 0.36, at: [-6, 0] },
});

// ───────── 매직아일랜드: 석촌호수 서호의 섬 (탈것·건물 자리는 OSM, 섬 둘레는 그 바깥을 이은 어림)
const ISLE: P2[] = [[-152, 66], [-149, 46], [-138, 40], [-96, 18], [-50, -6], [-22, -28], [-2, -33], [14, -16], [34, 18], [44, 42], [36, 76], [12, 104], [-10, 122], [-34, 131], [-80, 143], [-110, 124], [-144, 82]];
const smoothRing = (p: P2[], n: number): P2[] => new THREE.CatmullRomCurve3(p.map(([x, z]) => V(x, 0, z)), true, "centripetal").getSpacedPoints(n).slice(0, -1).map((v) => [v.x, v.z]);
const island = made((kit, b) => {
  const R = smoothRing(ISLE, 120);
  slab({ b, kit } as Parameters<typeof slab>[0], R, -1.6, 0.95, kit.m.granite);
  slab({ b, kit } as Parameters<typeof slab>[0], inset(R[0] && area2(R) > 0 ? R : [...R].reverse(), -1.4), 0.9, 1.05, kit.m.paving);
});
const area2 = (p: P2[]) => p.reduce((a, [x, z], i) => a + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * z, 0);
const ISLE_DROP = /^GB_(pine|leaf|bark|grass|sea2?|sand2?|sand|rock|rockDark|lawn|soil|granite|teal|conc)$/;
const magic = placed({
  old: compose([
    { old: island, at: [0, 0], clr: 0 },
    { old: BUILD["magic-island"], box: [-15, -25, 15, 18], down: 0.95, at: [-51, 56], turn: -21, clr: 17, drop: ISLE_DROP },
    { old: BUILD["magic-island"], box: [15.2, -4.5, 24.5, 4.5], down: 0.95, at: [-5.4, 75.6], clr: 9, drop: ISLE_DROP },
  ]),
  at: [37.5094, 127.1006], mid: [-50, 48], area: "jamsil", r: 150, top: 76, noBridge: false, water: { deep: "#1c5a4e", shallow: "#3f8a76", wave: 0.35 }, park: ["blossom", "leaf", "blossom", "leaf"], wood: 1.8, tall: (h, x, z) => (Math.hypot(x, z) < 104 ? 7 : Math.min(h, 60)), cam: { yaw: -0.5, lift: 0.75, dist: 0.6 },
  paint: (x, z, _a, _h, i) => (Math.hypot(x, z) < 104 ? ([["#e9dcc0", "#3f74a8"], ["#e6c9b2", "#a8483c"], ["#d9e0dc", "#3d8a80"], ["#efe6d2", "#c98a2e"]] as [string, string][])[i % 4] : null),
  extra: (c) => {
    // 섬 위 나무
    const R = smoothRing(ISLE, 120), inn = (x: number, z: number) => {
      let q = false;
      for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > z !== R[j][1] > z && x < ((R[j][0] - R[i][0]) * (z - R[i][1])) / (R[j][1] - R[i][1]) + R[i][0]) q = !q;
      return q;
    };
    for (let i = 0, k = 0; i < 900 && k < 90; i++) {
      const x = -150 + c.rnd() * 195, z = -30 + c.rnd() * 172;
      if (!inn(x, z) || inn(x, z) !== inn(x + 5, z + 5) || c.what(x + 50, z - 48) === 1 || c.what(x + 50, z - 48) === 5 || Math.hypot(x + 51, z - 56) < 20 || Math.hypot(x + 5.4, z - 75.6) < 9) continue;
      c.b.tree(x + 50, c.sea + 1.1, z - 48, 5 + c.rnd() * 4, c.rnd() < 0.6 ? "leaf" : "blossom");
      k++;
    }
    for (let i = 0, k = 0; i < 500 && k < 70; i++) {
      const x = -140 + c.rnd() * 180, z = -20 + c.rnd() * 150;
      if (!inn(x, z) || c.what(x + 50, z - 48) === 1) continue;
      c.b.folk(x + 50, c.sea + 1.15, z - 48, c.rnd() * 6.28);
      k++;
    }
  },
});

// ───────── 반포 달빛무지개분수: 지도와 같은 실물 크기 다리·분수
const rainbow = placed({
  old: none, still: true, at: [37.5111, 126.9983], mid: [-150, -330], area: "banpo", also: "yongsan", r: 350, top: 80, noBridge: true, water: { deep: "#234a57", shallow: "#527a72", wave: 0.7 }, cars: 0.7, tall: (h) => Math.min(h, 95), cam: { yaw: 1.15, lift: 0.42, dist: 0.46 },
  extra: (c) => {
    const f = banpoFrame((la, lo) => c.at(la, lo), c.r, c.r);
    if (!f) return;
    const m = buildBanpoMap(f, c.night), G = new THREE.Group();
    G.position.y = c.sea - 0.3;
    m.group.traverse((o) => (o.castShadow = o.receiveShadow = !!(o as THREE.Mesh).isMesh));
    G.add(m.group);
    c.g.add(G);
    c.tick.push(m.update);
  },
});

// ───────── 속초아이·화진포의 성
const sokcho = placed({
  old: compose([{ old: BUILD3["sokcho-beach"], box: [-44, -40, 24, -12], down: 0.7, at: [88.6, -43.4], turn: -28, flat: 100, clr: 18, drop: /^GB_(pine|leaf|bark|grass|sea2?|sand2?|lawn|soil)$/ }]),
  at: [38.190549, 128.601933], mid: [120, -40], area: "sokcho", r: 150, top: 72, people: 1.8, water: { deep: "#0d5a78", shallow: "#46b0b4", wave: 1.1 }, port: 2.5, tall: (h) => Math.min(h, 45), cam: { yaw: 1.25, lift: 0.6, dist: 0.58 },
});
const castle = placed({
  old: none, still: true, at: [38.4741, 128.44354], mid: [-6, 4], area: "hwajinpo", r: 125, top: 45, wood: 1.1, park: ["pine", "pine", "pine", "leaf"], maxTrees: 1700, cliff: 9, clear: [[38.4741, 128.44354, 12]],
  water: { deep: "#0d5a78", shallow: "#46b0b4", wave: 1.1 }, craggy: { color: "#a3937f", unit: 3, crack: 0.8, lo: 0.6, hi: 0.88 }, rocks: 0.7, rockColor: "#96866f", cam: { yaw: -1.25, lift: 0.5, dist: 0.26, at: [0, 0] },
  extra: async (c) => {
    const [x, z] = c.at(38.4741, 128.44354);
    glade(c, [x, z, 13], [x - 14, z + 2, 12], [x - 28, z + 5, 11]);
    await guest(c, [{ old: BUILD3["hwajinpo-castle"], box: [-13, -15.5, 11, -3.4], down: 16, at: [0, 0], turn: 81, size: 0.86, drop: PAVED }], [38.4741, 128.44354]);
  },
});

// ───────── 케이블카·바위산
const WALL2: P2[] = [[-67, 407], [12, 433], [54, 477], [81, 499], [130, 518], [190, 510], [220, 490], [282, 455], [321, 473], [346, 503], [398, 594], [417, 622], [450, 689], [486, 700], [606, 707], [623, 709], [696, 719], [736, 748]];
const namsan = placed({
  old: none, still: true, at: [37.5578, 126.9824], mid: [300, 375], area: "myeongdong", dem: "namsan-cable", r: 435, top: 330, wood: 3, forest: (x, z) => z > -210 && x > -330, maxTrees: 5200, tall: (h) => Math.min(h, 90), clear: [[...off([37.5512, 126.9882], -67.8, 2.6), 16]], cam: { yaw: -2.75, lift: 0.42, dist: 0.5, at: [-40, -90] },
  extra: async (c) => {
    const P = (e: number, s: number, h: number): [number, number, number, number] => [e - 300, c.H(e - 300, s - 375), s - 375, h];
    const loop = ropeway(c, [P(145.3, 133.7, 8), P(292.6, 363.2, 24), P(431.7, 599.9, 6)], { bare: [0, 2], gap: 8, sag: 0.03, fat: 5 });
    for (const [e, s, w, d, ry] of [[148, 126, 24, 15, 0.55], [436, 606, 16, 15, 0.5]] as const) c.b.box(w, 8, d, c.kit.M("#d9d5cb", undefined, { roughness: 0.8 }), e - 300, c.H(e - 300, s - 375) - 1, s - 375, ry);
    const cars = [gondola(c, "#c8352c"), gondola(c, "#c8352c")];
    for (const q of cars) {
      q.scale.set(1.9, 1.3, 1.9);
      c.g.add(q);
    }
    c.tick.push(ride(loop, cars, { sp: 3.2, gap: loop.length > 2 ? 545 : 1 }));
    const t = buildNSeoulTower(c.night), [x, z] = c.at(37.5512, 126.9882);
    t.group.position.set(x, c.H(x, z), z);
    c.g.add(t.group);
    cityWall(c, WALL2.map(([e, s]): P2 => [e - 300, s - 375]), { h: 4.2 });
    glade(c, [x, z, 40]);
    await t.ready;
  },
});

/** 지도와 같은 화강암 봉우리(granite.ts)를 조각 위에 */
function granite(c: SliceCtx, area: string) {
  const { hw, hd } = areaExtent(getArea(area)), dm = makeDem(c.data.e, hw, hd), [ox, oz] = c.off;
  const gr = dm && buildGranite(dm, (la, lo) => {
    const [x, z] = c.at(la, lo);
    return [x + ox, z + oz];
  });
  if (!dm || !gr) return;
  const dy = c.H(0, 0) - demHeight(dm, ox, oz), o = new THREE.Object3D(), m4 = new THREE.Matrix4();
  gr.group.position.set(-ox, dy, -oz);
  for (const q of [...gr.group.children]) {
    const im = q as THREE.InstancedMesh;
    if (im.isInstancedMesh) {
      for (let i = 0; i < im.count; i++) {
        im.getMatrixAt(i, m4);
        m4.decompose(o.position, o.quaternion, o.scale);
        if (Math.max(Math.abs(o.position.x - ox), Math.abs(o.position.z - oz)) < c.r - 10) continue;
        o.scale.setScalar(0.0001);
        o.updateMatrix();
        im.setMatrixAt(i, o.matrix);
      }
      continue;
    }
    const bb = new THREE.Box3().setFromObject(q);
    if (bb.max.x - ox < -c.r || bb.min.x - ox > c.r || bb.max.z - oz < -c.r || bb.min.z - oz > c.r) q.removeFromParent();
    q.castShadow = q.receiveShadow = true;
  }
  c.g.add(gr.group);
  const T = c.spots.trees;
  for (let i = T.length - 1; i >= 0; i--) if (gr.covers(T[i][0] + ox, T[i][2] + oz)) T.splice(i, 1);
}
const PEAK = { wood: 1.6, park: ["pine", "leaf", "pine"] as ("pine" | "leaf")[], forest: () => true, people: 0.5, craggy: { color: "#b9ab95", unit: 9, crack: 0.7, moss: 0.3, lo: 0.5, hi: 0.72 } };
const gwongeumseong = placed({
  old: none, still: true, at: [38.164092, 128.488156], mid: [-60, -440], area: "seorak", ...PEAK, r: 600, top: 560, maxTrees: 6500, cam: { yaw: 2.75, lift: 0.4, dist: 0.5, at: [20, -40] },
  extra: (c) => {
    granite(c, "seorak");
    const P = (e: number, s: number, h: number): [number, number, number, number] => [e + 60, c.H(e + 60, s + 440), s + 440, h];
    const loop = ropeway(c, [P(83.4, -1001.3, 9), P(39.2, -783.4, 38), P(-122.7, 14.2, 8)], { bare: [0, 2], gap: 9, sag: 0.03, fat: 8 });
    for (const [e, s, w, d] of [[86, -1010, 30, 18], [-122, 22, 22, 16]] as const) c.b.box(w, 9, d, c.kit.M("#d9d5cb", undefined, { roughness: 0.8 }), e + 60, c.H(e + 60, s + 440) - 1, s + 440, 0.2);
    const cars = [gondola(c, "#c8352c"), gondola(c, "#2f5f9e")];
    for (const q of cars) {
      q.scale.set(2.2, 1.6, 2.4);
      c.g.add(q);
    }
    c.tick.push(ride(loop, cars, { sp: 5, gap: 1030 }));
  },
});
const ulsanbawi = placed({ old: none, still: true, at: [38.194264, 128.474536], mid: [-330, -120], area: "ulsanbawi", ...PEAK, r: 800, top: 520, maxTrees: 6500, cam: { yaw: 0.55, lift: 0.45, dist: 0.6 }, extra: (c) => granite(c, "ulsanbawi") });

export const BUILD20: Record<string, (night: boolean) => DioModel> = {
  "seoul-plaza": seoulPlaza, t1364932: sejong, t1364975: yi, "hannam-leeum": hannamLeeum, jabeolle, "seoul-dal": seoulDal, sangsang, "coex-wave": coexWave, "magic-island": magic,
  "rainbow-fountain": rainbow, "sokcho-beach": sokcho, "hwajinpo-castle": castle, "namsan-cable": namsan, gwongeumseong, ulsanbawi,
} satisfies Record<string, Build>;
