/**
 * 강원 동해안 명소 실물 크기 모형 (실제 지형 지역, 단위 m, 위치는 관광공사·OSM 좌표 + 지형 격자 높이)
 *
 * - 정자: 청간정(중층 누각 3×2칸 팔작), 경포대(6×5칸 팔작 누각), 죽도정(3×2칸 팔작),
 *   의상대·하조대·영금정(육각정, 영금정은 바다 바위 위 + 다리)
 * - 석상·불상: 신흥사 통일대불(청동 좌불 14.6m, 대좌 4.3m), 낙산사 해수관음상(화강암 입상 16m, 바다 쪽)
 * - 바위: 흔들바위(약 4.5m 둥근 바위 + 너럭바위 + 계조암 바위), 비선대 너럭바위, 주전골·비선대 계곡 절벽 바위기둥,
 *   하조대 바위 곶과 바위 위 소나무
 * 지붕·기둥·난간은 디오라마 도구(dioramaKit) 그대로. 위치 근처 OSM 건물 상자는 지움(clears).
 */
import * as THREE from "three";
import { Batch, balustrade, eaveY, hall, lathe, makeKit, rectPts, roof, type Kit, type RoofOpt } from "./dioramaKit";
import { graniteTexture } from "./granite";
import { demHeight, demSlope, type Dem } from "./terrain";

type XZ = (lat: number, lon: number) => [number, number];
export interface Sights {
  group: THREE.Group;
  clears: { x: number; z: number; r: number }[];
  covers: (x: number, z: number) => boolean;
  tops: Map<string, THREE.Vector3>; // 장소 핀 id → 모형 꼭대기 (핀을 그 위에)
}

const centered = (ws: number[]) => ws.reduce<number[]>((a, w) => [...a, a[a.length - 1] + w], [-ws.reduce((a, b) => a + b, 0) / 2]);
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** 육각정: 돌 기단 → 마루 → 기둥 6 → 난간 → 오목한 육모 지붕 + 절병통 */
export function hexPavilion(kit: Kit, b: Batch, R: number, floorY: number, colH: number, roofH: number, over = 1.3) {
  const { m } = kit;
  b.add(new THREE.CylinderGeometry(R + 0.8, R + 1.0, floorY + 3, 6).translate(0, (floorY - 3) / 2, 0), m.ashlar);
  b.add(new THREE.CylinderGeometry(R + 0.45, R + 0.45, 0.25, 6).translate(0, floorY + 0.12, 0), m.wood);
  const y0 = floorY + 0.25;
  const P = (i: number, r = R) => [r * Math.sin((i * Math.PI) / 3), r * Math.cos((i * Math.PI) / 3)] as const;
  for (let i = 0; i < 6; i++) {
    const [x, z] = P(i);
    b.add(new THREE.CylinderGeometry(0.17, 0.2, colH, 10).translate(x, y0 + colH / 2, z), m.column);
    const [x2, z2] = P(i + 1);
    const len = Math.hypot(x2 - x, z2 - z), ry = Math.atan2(-(z2 - z), x2 - x);
    if (i !== 0) b.box(len - 0.3, 0.12, 0.1, m.wood, (x + x2) / 2, y0 + 0.62, (z + z2) / 2, ry); // 계자 난간 (앞 한 칸은 드나듦)
    b.box(len, 0.32, 0.22, m.band, (x + x2) / 2, y0 + colH - 0.32, (z + z2) / 2, ry);
  }
  const top = y0 + colH;
  const Rm = R + over;
  const pts: [number, number][] = [];
  for (let k = 0; k <= 10; k++) {
    const s = 1 - k / 10;
    pts.push([top + 0.15 + roofH * (1 - s) * (1 - s) * 0.98 + roofH * 0.02 * (1 - s), Rm * s]);
  }
  b.add(lathe(pts, 6), m.tile);
  b.add(new THREE.CylinderGeometry(Rm - 0.15, Rm - 0.5, 0.3, 6).translate(0, top + 0.05, 0), m.soffit);
  b.add(new THREE.CylinderGeometry(0.16, 0.24, 0.7, 6).translate(0, top + roofH + 0.4, 0), m.ridgeCap);
  b.add(new THREE.SphereGeometry(0.22, 8, 6).translate(0, top + roofH + 0.85, 0), m.ridgeCap);
  return top + roofH + 1;
}

/** 팔작지붕 누각·정자: 돌기둥(누하주) 위 마루 + 난간 + 열린 칸 */
export function rectPavilion(kit: Kit, b: Batch, o: { xw: number[]; zw: number[]; floorY: number; colH: number; roofH: number; over: number; ridge?: number }) {
  const { m } = kit;
  const xs = centered(o.xw), zs = centered(o.zw);
  const W = xs[xs.length - 1], D = zs[zs.length - 1];
  b.box(W * 2 + 2.4, 0.5, D * 2 + 2.4, m.ashlar, 0, -0.5, 0, 0, [W, 1]); // 기단 (땅에 반쯤 묻힘)
  if (o.floorY > 0.3) for (const x of xs) for (const z of zs) b.add(new THREE.CylinderGeometry(0.26, 0.3, o.floorY, 8).translate(x, o.floorY / 2, z), m.stoneLight);
  b.box(W * 2 + 1.0, 0.3, D * 2 + 1.0, m.wood, 0, o.floorY - 0.3, 0);
  balustrade(kit, b, rectPts(W + 0.4, D + 0.4, o.floorY), 0.75, 1.8);
  const top = hall(kit, b, { xs, zs, y: o.floorY, colH: o.colH, colR: 0.24, front: "open", back: "open", sides: "open", bracketH: 0.55 });
  const r: RoofOpt = { A: W + o.over, B: D + o.over, L: W * (o.ridge ?? 0.62), H: o.roofH, type: "hipgable", vg: 0.55, lift: 0.7, flare: o.over * 0.35, t: 0.4, rw: 0.4, japsang: 0 };
  roof(kit, b, r, [0, eaveY(r, D, top), 0]);
  return top + o.roofH + 0.5;
}

/** 앉은 청동 불상 (통일대불: 높이 14.6m, 대좌 4.3m) */
export function seatedBuddha(b: Batch, mat: THREE.Material, stone: THREE.Material) {
  b.add(new THREE.CylinderGeometry(9, 10, 1.4, 8).translate(0, 0.7, 0), stone); // 팔각 기단
  b.add(lathe([[1.4, 7.2], [2.0, 7.6], [2.6, 7.4], [3.2, 6.2], [3.6, 6.8], [4.3, 7.4], [4.5, 6.6]], 40), mat); // 연꽃 대좌
  const y = 4.5;
  // 결가부좌 무릎 (앞으로 넓게) → 몸통 → 어깨 → 목
  const knees = new THREE.SphereGeometry(1, 24, 12);
  knees.scale(6.0, 2.1, 3.6);
  knees.translate(0, y + 1.6, 1.4);
  b.add(knees, mat);
  b.add(lathe([[y + 1.5, 4.4], [y + 3.5, 4.0], [y + 6.5, 3.7], [y + 8.0, 3.9], [y + 8.6, 3.4], [y + 9.1, 1.6], [y + 9.6, 1.3]], 32).translate(0, 0, -0.4), mat);
  const head = new THREE.SphereGeometry(2.0, 24, 18);
  head.scale(1, 1.18, 1.02);
  head.translate(0, y + 11.6, -0.2);
  b.add(head, mat);
  b.add(new THREE.SphereGeometry(1.0, 16, 10).translate(0, y + 13.8, -0.3), mat); // 육계
  for (const sx of [-1, 1]) {
    const ear = new THREE.CapsuleGeometry(0.35, 1.6, 4, 8);
    ear.translate(sx * 2.0, y + 11.2, -0.2);
    b.add(ear, mat);
    const arm = new THREE.CapsuleGeometry(0.95, 4.2, 4, 10);
    arm.rotateZ(sx * 0.35);
    arm.translate(sx * 3.8, y + 5.6, 0.2);
    b.add(arm, mat);
  }
  const hands = new THREE.SphereGeometry(1, 12, 8);
  hands.scale(1.6, 0.6, 1.1);
  hands.translate(0, y + 3.1, 2.4);
  b.add(hands, mat);
  return y + 14.8;
}

/** 선 관음상 (해수관음: 화강암 16m, 기단 포함) — 앞(+z)이 바다 쪽 */
export function standingGuanyin(b: Batch, mat: THREE.Material, stone: THREE.Material) {
  b.add(new THREE.CylinderGeometry(4.8, 5.4, 1.2, 8).translate(0, 0.6, 0), stone);
  b.add(lathe([[1.2, 3.4], [1.8, 3.7], [2.6, 3.3], [3.0, 2.4]], 32), stone); // 연꽃 대좌
  const y = 3.0;
  b.add(lathe([[y, 2.0], [y + 1.0, 1.75], [y + 5, 1.5], [y + 9, 1.45], [y + 10.6, 1.62], [y + 11.0, 1.2], [y + 11.4, 0.55], [y + 11.8, 0.5]], 32), mat);
  const head = new THREE.SphereGeometry(0.95, 20, 14);
  head.scale(1, 1.2, 1);
  head.translate(0, y + 12.7, 0);
  b.add(head, mat);
  b.add(lathe([[y + 13.3, 0.75], [y + 14.0, 0.85], [y + 14.5, 0.5], [y + 14.8, 0.15]], 16), mat); // 보관
  for (const sx of [-1, 1]) {
    const arm = new THREE.CapsuleGeometry(0.42, 3.4, 4, 8);
    arm.rotateX(-0.5);
    arm.rotateZ(sx * 0.12);
    arm.translate(sx * 1.3, y + 8.6, 0.8);
    b.add(arm, mat);
  }
  b.add(lathe([[y + 7.0, 0.05], [y + 7.3, 0.35], [y + 7.9, 0.3], [y + 8.3, 0.12], [y + 8.8, 0.15]], 12).translate(0.7, 0, 2.2), mat); // 감로병
  // 옷자락 (등 뒤 늘어진 천의)
  const robe = new THREE.CylinderGeometry(1.3, 2.1, 8.5, 16, 1, true, Math.PI * 0.6, Math.PI * 0.8);
  robe.translate(0, y + 4.6, -0.2);
  b.add(robe, mat);
  return y + 15;
}

/** 소나무 (바위 위 외로운 소나무) */
export function pine(b: Batch, trunk: THREE.Material, leaf: THREE.Material, h: number, lean: number, y0 = 0) {
  if (b.tree(0, y0, 0, h * 1.18, "pine")) return;
  const t = new THREE.CylinderGeometry(0.22, 0.42, h, 7);
  t.translate(0, h / 2, 0);
  t.rotateZ(lean);
  t.translate(0, y0, 0);
  b.add(t, trunk);
  const tx = -Math.sin(lean) * h, ty = y0 + Math.cos(lean) * h;
  for (const [dx, dy, s] of [[0, 0, 1], [-1.6, -1.2, 0.75], [1.4, -0.8, 0.7], [0.4, 0.9, 0.6]] as const) {
    const c = new THREE.SphereGeometry(1, 10, 6);
    c.scale(3.2 * s, 1.0 * s, 2.8 * s);
    c.translate(tx + dx, ty + dy, 0);
    b.add(c, leaf);
  }
}

export function buildSights(d: Dem, toXZ: XZ): Sights | null {
  const group = new THREE.Group();
  const clears: Sights["clears"] = [];
  const circles: { x: number; z: number; r: number }[] = [];
  const tops = new Map<string, THREE.Vector3>();
  const inside = (x: number, z: number, pad = 30) => Math.abs(x) < d.hw - pad && Math.abs(z) < d.hd - pad;
  const H = (x: number, z: number) => demHeight(d, x, z);
  /** 바닥: 둘레에서 가장 높은 땅 (비탈에 묻히지 않게, 아래는 기단으로 채움) */
  const ground = (x: number, z: number, r: number) => {
    let h = H(x, z);
    for (let k = 0; k < 8; k++) h = Math.max(h, H(x + r * Math.cos((k * Math.PI) / 4), z + r * Math.sin((k * Math.PI) / 4)));
    return h;
  };
  const kit = makeKit(false);
  kit.m.tile.side = THREE.DoubleSide;
  const gTex = graniteTexture(false);
  gTex.wrapS = gTex.wrapT = THREE.RepeatWrapping;
  const granite = new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.95 });
  const graniteFlat = new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.95, flatShading: true });
  const bronze = new THREE.MeshStandardMaterial({ color: "#7d6236", roughness: 0.42, metalness: 0.75 });
  const whiteStone = new THREE.MeshStandardMaterial({ color: "#e6e2d8", roughness: 0.85 });
  const bark = new THREE.MeshStandardMaterial({ color: "#5a4030", roughness: 1 });
  const needle = new THREE.MeshStandardMaterial({ color: "#2f5a35", roughness: 0.95, flatShading: true });
  const rnd = rng(17);

  const place = (id: string | null, lat: number, lon: number, r: number, build: (b: Batch) => number, opts: { ry?: number; y?: number; dx?: number; dz?: number } = {}) => {
    const [x0, z0] = toXZ(lat, lon);
    const x = x0 + (opts.dx ?? 0), z = z0 + (opts.dz ?? 0);
    if (!inside(x, z)) return null;
    const y = opts.y ?? ground(x, z, Math.min(r * 0.6, 8));
    const g = new THREE.Group();
    const b = new Batch();
    const h = build(b);
    b.build(g);
    g.position.set(x, y, z);
    g.rotation.y = opts.ry ?? 0;
    group.add(g);
    clears.push({ x, z, r: r + 4 });
    circles.push({ x, z, r });
    if (id) tops.set(id, new THREE.Vector3(x, y + h + 3, z));
    return { x, y, z };
  };
  /** 바위 덩어리 (찌그러진 공) */
  const rock = (b: Batch, x: number, y: number, z: number, sx: number, sy: number, sz: number, mat = graniteFlat, seed = 1) => {
    const geo = new THREE.IcosahedronGeometry(1, 2);
    const p = geo.getAttribute("position") as THREE.BufferAttribute;
    const r = rng(seed);
    for (let i = 0; i < p.count; i++) {
      const k = 0.86 + r() * 0.26;
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
    }
    geo.scale(sx, sy, sz);
    geo.translate(x, y, z);
    geo.computeVertexNormals();
    b.add(geo, mat);
  };
  /** 바다 쪽(낮은 곳) 방향: 둘레 16방향 중 r m 앞이 가장 낮은 쪽 */
  const seaward = (x: number, z: number, r: number) => {
    let best = 0, bh = Infinity;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const h = H(x + r * Math.sin(a), z + r * Math.cos(a));
      if (h < bh) {
        bh = h;
        best = a;
      }
    }
    return best; // +z에서 시계 방향 각 (rotation.y로 쓰면 앞이 그쪽)
  };

  // ── 정자
  place("cheonggan-jeong", 38.264408, 128.558366, 9, (b) => rectPavilion(kit, b, { xw: [2.6, 2.9, 2.6], zw: [2.4, 2.4], floorY: 2.3, colH: 2.9, roofH: 3.4, over: 1.5 }));
  place("gyeongpodae", 37.795514, 128.896484, 13, (b) => rectPavilion(kit, b, { xw: [2.5, 2.5, 2.7, 2.7, 2.5, 2.5], zw: [2.4, 2.4, 2.4, 2.4, 2.4], floorY: 1.5, colH: 3.3, roofH: 4.6, over: 1.8, ridge: 0.7 }));
  place("jukdojeong", 37.971615, 128.763508, 7, (b) => rectPavilion(kit, b, { xw: [2.3, 2.5, 2.3], zw: [2.2, 2.2], floorY: 0.8, colH: 2.7, roofH: 3.0, over: 1.3 }));
  place(null, 38.1238, 128.6312, 5, (b) => hexPavilion(kit, b, 2.0, 0.6, 2.6, 2.4)); // 의상대
  // 하조대: 바위 곶 위 육각정 + 바다 쪽 바위섬의 소나무
  const hj = place("hajodae", 38.021109, 128.734876, 5, (b) => {
    for (let i = 0; i < 6; i++) rock(b, Math.sin(i) * 4.5, -1.5, Math.cos(i) * 4.5, 4 + rnd() * 2, 3 + rnd() * 2, 4 + rnd() * 2, graniteFlat, 30 + i);
    return hexPavilion(kit, b, 1.9, 1.0, 2.5, 2.3);
  });
  if (hj) {
    const a = seaward(hj.x, hj.z, 60);
    const px = hj.x + Math.sin(a) * 55, pz = hj.z + Math.cos(a) * 55;
    const gy = Math.max(0.2, H(px, pz));
    const g = new THREE.Group();
    const b = new Batch();
    rock(b, 0, 2, 0, 9, 9, 7, graniteFlat, 41);
    rock(b, 6, 0.5, 3, 5, 5, 4, graniteFlat, 42);
    pine(b, bark, needle, 7.5, 0.3, 9.5); // 바위 꼭대기에 선 소나무
    b.build(g);
    g.position.set(px, gy, pz);
    group.add(g);
    circles.push({ x: px, z: pz, r: 10 });
  }
  // 영금정: 바다 바위 위 육각정 + 뭍으로 가는 다리
  const yg = place("yeonggeumjeong", 38.21307, 128.601134, 5, (b) => {
    for (let i = 0; i < 7; i++) rock(b, Math.sin(i * 0.9) * 5, -2.5, Math.cos(i * 0.9) * 5, 4 + rnd() * 2.5, 4, 4 + rnd() * 2.5, graniteFlat, 60 + i);
    return hexPavilion(kit, b, 2.2, 1.6, 2.7, 2.5);
  });
  if (yg && yg.y < 3) {
    // 가장 가까운 높은 땅 쪽으로 다리
    let best: [number, number, number] | null = null;
    for (let r = 10; r < 160 && !best; r += 6)
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        const x = yg.x + r * Math.sin(a), z = yg.z + r * Math.cos(a);
        if (H(x, z) > 3) {
          best = [x, z, H(x, z)];
          break;
        }
      }
    if (best) {
      const [bx, bz] = best;
      const len = Math.hypot(bx - yg.x, bz - yg.z);
      const g = new THREE.Group();
      const b = new Batch();
      const ry = Math.atan2(bx - yg.x, bz - yg.z);
      b.box(2.4, 0.35, len, kit.m.stoneLight, 0, 4.4, len / 2);
      for (const sx of [-1, 1]) b.box(0.12, 0.9, len, kit.m.wood, sx * 1.15, 4.75, len / 2);
      for (let s = 6; s < len - 4; s += 7) b.box(1.2, 4.4, 1.2, kit.m.stoneLight, 0, 0, s);
      b.build(g);
      g.position.set(yg.x, 0, yg.z);
      g.rotation.y = ry;
      group.add(g);
    }
  }

  // ── 불상·관음상
  place(null, 38.1749, 128.4863, 11, (b) => seatedBuddha(b, bronze, kit.m.granite), { ry: Math.PI * 0.75 }); // 신흥사 통일대불 (북서쪽 소공원 길을 봄)
  {
    const [x, z] = toXZ(38.1265, 128.6283);
    if (inside(x, z)) {
      const a = seaward(x, z, 120);
      place(null, 38.1265, 128.6283, 6, (b) => standingGuanyin(b, whiteStone, kit.m.granite), { ry: a }); // 낙산사 해수관음상 (바다를 봄)
    }
  }

  // ── 흔들바위: 너럭바위 위 둥근 바위 + 뒤의 계조암 바위
  place("heundeulbawi", 38.189762, 128.474995, 14, (b) => {
    const slab = new THREE.CylinderGeometry(13, 15, 3, 16);
    slab.scale(1, 1, 0.8);
    slab.translate(0, -1.2, 0);
    b.add(slab, granite);
    rock(b, 0, 2.6, 0, 2.5, 2.35, 2.3, graniteFlat, 7);
    rock(b, -10, 4, -16, 15, 11, 12, graniteFlat, 8); // 계조암 (목탁바위)
    return 5;
  });
  // ── 비선대: 계곡 바닥의 너른 너럭바위 + 바위 덩이
  place("biseondae", 38.164021, 128.467036, 30, (b) => {
    const slab = new THREE.CylinderGeometry(26, 30, 2.4, 20);
    slab.scale(1, 1, 0.55);
    slab.translate(0, -1.6, 0);
    b.add(slab, granite);
    for (let i = 0; i < 9; i++) rock(b, (rnd() - 0.5) * 40, 0.3, (rnd() - 0.5) * 18, 2 + rnd() * 4, 1.2 + rnd() * 2, 2 + rnd() * 3, graniteFlat, 80 + i);
    return 3;
  });

  // ── 계곡 절벽 바위기둥: 주전골·비선대(천불동 입구) 둘레의 가파른 비탈
  const spireSpots: [number, number, number, number][] = [];
  for (const [lat, lon, R, n] of [[38.074, 128.432, 1100, 70], [38.162, 128.462, 700, 45]] as const) {
    const [cx, cz] = toXZ(lat, lon);
    if (!inside(cx, cz, -R)) continue;
    let got = 0;
    for (let t = 0; t < n * 40 && got < n; t++) {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * R;
      const x = cx + Math.sin(a) * rr, z = cz + Math.cos(a) * rr;
      if (!inside(x, z, 10)) continue;
      const s = demSlope(d, x, z);
      if (s < 0.95) continue;
      spireSpots.push([x, z, H(x, z), s]);
      got++;
    }
  }
  if (spireSpots.length) {
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const p = geo.getAttribute("position") as THREE.BufferAttribute;
    const rr = rng(3);
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.85 + rr() * 0.3), p.getY(i) * (0.9 + rr() * 0.2), p.getZ(i) * (0.85 + rr() * 0.3));
    geo.computeVertexNormals();
    const tex = graniteTexture(true);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const inst = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, flatShading: true }), spireSpots.length);
    const o = new THREE.Object3D();
    spireSpots.forEach(([x, z, y, s], i) => {
      // 비탈에 반쯤 묻힌 넓적한 바위 벽 (가파를수록 높게)
      const hgt = 6 + rnd() * 8 + Math.min(10, (s - 0.95) * 10);
      const w = 6 + rnd() * 7;
      o.position.set(x, y + hgt * 0.1, z);
      o.rotation.set((rnd() - 0.5) * 0.3, rnd() * 6.28, (rnd() - 0.5) * 0.3);
      o.scale.set(w, hgt, w * (0.55 + rnd() * 0.4));
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
      circles.push({ x, z, r: w * 1.4 });
    });
    inst.castShadow = inst.receiveShadow = true;
    group.add(inst);
  }

  if (!group.children.length) return null;
  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  const covers = (x: number, z: number) => circles.some((c) => Math.hypot(x - c.x, z - c.z) < c.r);
  return { group, clears, covers, tops };
}
