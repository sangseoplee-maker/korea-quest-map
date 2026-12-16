import * as THREE from "three";
import { Batch, beam, dioCtx, glassTex, makeKit, rng, type Kit } from "./dioramaKit";
import { V, addLights, ctex, hanokHouse, houseMats, placed, sign, water, type DioModel } from "./dioramaModels";
import { bigTree, rock, stoneMats, templeHall } from "./dioramaModels2";
import { cableCars, keepFor, ribbon, smooth, soilSide, terrain } from "./dioramaModels4";
import { COLS, beach, glowM, lighthouse, litWall, seaPlane, shopRow, stalls, surfers } from "./dioramaModels6";
import { hexPavilion, pine, standingGuanyin } from "./sights";

/**
 * 디오라마 8차: 아쿠아리움(롯데월드·코엑스)·여의도 한강공원·뚝섬 자벌레·청계천·이화 벽화마을·서촌(통인시장)·도산공원·해방촌 루프탑·
 * 성수 붉은 벽돌 거리·언더스탠드에비뉴(컨테이너)·녹사평역 지하예술정원·동묘 벼룩시장·KT&G 상상마당,
 * 부산(민락수변공원·송도 구름산책로·부산시민공원), 강원(속초·강릉 시장, 화진포·낙산·하조대 해수욕장). 단위 m, 앞 = +z.
 */

/** 서 있는 사람 (색 옷) */
function folk(b: Batch, kit: Kit, x: number, y: number, z: number, c: string) {
  b.add(new THREE.CylinderGeometry(0.2, 0.26, 1.1, 6).translate(x, y + 0.55, z), kit.M(c));
  b.add(new THREE.SphereGeometry(0.17, 8, 6).translate(x, y + 1.3, z), kit.M("#f1c9a5"));
}
/** 둥글게 모인 사람들 (버스킹·줄) */
function crowd(b: Batch, kit: Kit, x: number, y: number, z: number, r: number, n: number, seed: number) {
  const q = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 1.6 + Math.PI * 0.2 + q() * 0.2, d = r + q() * 1.2;
    folk(b, kit, x + Math.sin(a) * d, y, z + Math.cos(a) * d, COLS[Math.floor(q() * COLS.length)]);
  }
}
/** 줄 선 사람들 */
function queue(b: Batch, kit: Kit, x0: number, z0: number, dx: number, dz: number, n: number, y: number, seed: number) {
  const q = rng(seed);
  for (let i = 0; i < n; i++) folk(b, kit, x0 + dx * i + (q() - 0.5) * 0.2, y, z0 + dz * i, COLS[Math.floor(q() * COLS.length)]);
}
/** 자전거 탄 사람들 (x 방향으로 달림) */
function bikers(g: THREE.Group, kit: Kit, n: number, x0: number, x1: number, z: number, y: number, seed: number) {
  const q = rng(seed);
  const list: { o: THREE.Group; off: number; v: number; lane: number }[] = [];
  const wheel = new THREE.TorusGeometry(0.33, 0.05, 6, 14);
  for (let i = 0; i < n; i++) {
    const o = new THREE.Group();
    const b = new Batch();
    const frame = kit.M(COLS[i % COLS.length], undefined, { metalness: 0.4 });
    for (const sx of [-0.55, 0.55]) b.add(wheel.clone().translate(sx, 0.36, 0), kit.M("#222"));
    b.add(beam(V(-0.55, 0.36, 0), V(0.1, 0.8, 0), 0.06, 0.06), frame);
    b.add(beam(V(0.55, 0.36, 0), V(0.1, 0.8, 0), 0.06, 0.06), frame);
    b.add(new THREE.CylinderGeometry(0.17, 0.2, 0.7, 6).rotateZ(-0.35).translate(0.05, 1.2, 0), kit.M(COLS[(i + 3) % COLS.length]));
    b.add(new THREE.SphereGeometry(0.16, 8, 6).translate(0.2, 1.65, 0), kit.M("#f1c9a5"));
    b.build(o);
    const dir = i % 2 ? -1 : 1;
    o.rotation.y = dir > 0 ? 0 : Math.PI;
    g.add(o);
    list.push({ o, off: q() * (x1 - x0), v: dir * (3 + q() * 2), lane: dir > 0 ? -0.8 : 0.8 });
  }
  return (t: number) => {
    for (const k of list) {
      const L = x1 - x0;
      const s = (((k.off + k.v * t) % L) + L) % L;
      k.o.position.set(x0 + s, y, z + k.lane);
    }
  };
}
/** 둥근 그늘막 텐트 */
function tents(b: Batch, kit: Kit, pts: [number, number][], y: number, seed: number) {
  const q = rng(seed);
  for (const [x, z] of pts) {
    b.add(new THREE.SphereGeometry(1.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.8, 1).translate(x, y, z), kit.M(COLS[Math.floor(q() * COLS.length)], undefined, { roughness: 0.7 }));
    b.box(2.2, 0.03, 1.8, kit.M(["#f4f1ea", "#a8d8ea", "#ffd6a5"][Math.floor(q() * 3)]), x, y, z + 1.6);
  }
}
/** 반원 아케이드 지붕 (z 방향) */
function arcade(g: THREE.Group, b: Batch, kit: Kit, night: boolean, x: number, z0: number, z1: number, w: number, h: number) {
  const L = z1 - z0;
  const cg = new THREE.CylinderGeometry(w / 2 + 0.6, w / 2 + 0.6, L, 20, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.5, 1).translate(x, h, (z0 + z1) / 2);
  g.add(new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: "#f4e9c8", transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, emissive: new THREE.Color(night ? "#ffd99a" : "#000"), emissiveIntensity: night ? 0.3 : 0 })));
  for (let z = z0; z <= z1; z += 5) for (const sx of [-1, 1]) b.box(0.25, h, 0.25, kit.M("#5f6870"), x + sx * (w / 2 + 0.5), 0, z);
}
/** 광안대교 실루엣 (주탑 둘 + 케이블 + 상판) */
function gwanganSil(b: Batch, kit: Kit, night: boolean, BZ: number, half = 120) {
  if (dioCtx.map) return; // 지도엔 실물 크기 광안대교가 따로 있음
  const m = glowM(kit, night, "#e6e9ec", 0.6);
  b.box(half * 2, 2.2, 8, m, 0, 16, BZ);
  for (const x of [-60, 60]) {
    for (const sz of [-3, 3]) b.box(1.6, 44, 1.6, m, x, 0, BZ + sz);
    b.box(1.6, 1.6, 8, m, x, 40, BZ);
  }
  const cab = glowM(kit, night, "#9ec7ff", 1.4);
  const cy = (x: number) => (Math.abs(x) <= 60 ? 18 + 26 * (x / 60) ** 2 : 44 - (Math.abs(x) - 60) * 0.35);
  for (let x = -half; x < half; x += 6) b.add(beam(V(x, cy(x), BZ), V(x + 6, cy(x + 6), BZ), 0.3, 0.3), cab);
}
const bulbM = (kit: Kit, night: boolean) => kit.M("#fff3c4", undefined, night ? { emissive: new THREE.Color("#ffd98a"), emissiveIntensity: 2.2 } : {});

// ═════════════════ 서울 ═════════════════

// ───────────────── 아쿠아리움 (롯데월드·코엑스): 앞을 잘라 본 큰 수조 + 아크릴 해저 터널 + 헤엄치는 물고기 떼·상어·가오리 ─────────────────
function aquarium(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const W = 26, D = 15, H = 12, TZ = 3;
  b.box(66, 0.1, 52, kit.m.paving, 0, 0, 2, 0, [7, 5]);
  const wall = kit.M("#17304a", undefined, { roughness: 0.8 });
  b.box(W * 2 + 2, H + 2, 1, wall, 0, 0, -D - 0.5);
  for (const sx of [-1, 1]) b.box(1, H + 2, D * 2 + 1, wall, sx * (W + 0.5), 0, 0);
  // 물 + 모래 바닥 + 바위·산호·해초
  b.box(W * 2, 0.5, D * 2, sm.sand, 0, 0, 0);
  g.add(new THREE.Mesh(new THREE.BoxGeometry(W * 2, H, D * 2).translate(0, 0.5 + H / 2, 0), new THREE.MeshStandardMaterial({ color: "#2a8fc4", transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false, emissive: new THREE.Color(night ? "#0a4f7a" : "#06324d"), emissiveIntensity: 0.4 })));
  const q = rng(7);
  const rockM = kit.M("#6f6a62", undefined, { flatShading: true });
  for (let i = 0; i < 16; i++) rock(b, rockM, -W + 3 + q() * (W * 2 - 6), 0.6, -D + 2 + q() * 7, 1.5 + q() * 2, 1 + q() * 2.5, 1.2 + q() * 1.5, 200 + i);
  const coral = ["#ff7e6b", "#ffb347", "#d96fd1", "#f2e85c", "#ff5e8a"];
  for (let i = 0; i < 40; i++) {
    const x = -W + 2 + q() * (W * 2 - 4), z = q() < 0.7 ? -D + 1 + q() * 8 : TZ + 4 + q() * 6;
    b.add(new THREE.ConeGeometry(0.3 + q() * 0.4, 0.8 + q() * 1.6, 6).translate(x, 1.1, z), kit.M(coral[i % coral.length], undefined, { flatShading: true }));
  }
  for (let i = 0; i < 30; i++) b.box(0.25, 3 + q() * 5, 0.08, kit.M("#3f8f4a"), -W + 2 + q() * (W * 2 - 4), 0.5, -D + 1 + q() * 6, q() * 3);
  // 아크릴 터널 + 바닥 + 앞 유리벽
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, W * 2, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 0.6, TZ), new THREE.MeshStandardMaterial({ color: "#e8f8ff", transparent: true, opacity: 0.22, roughness: 0.02, side: THREE.DoubleSide, depthWrite: false })));
  b.box(W * 2, 0.3, 4.6, kit.M("#3a4250"), 0, 0.5, TZ);
  for (let x = -W + 2; x < W; x += 4) b.box(0.4, 0.05, 4.4, glowM(kit, night, "#7fd7ff", 1.2), x, 0.81, TZ);
  b.box(W * 2, H, 0.2, new THREE.MeshStandardMaterial({ color: "#cfeeff", transparent: true, opacity: 0.12, depthWrite: false }), 0, 0.5, D);
  b.box(W * 2 + 2, 1.2, 1, wall, 0, H + 0.5, D);
  sign(g, "아쿠아리움", false, 12, 0, H + 1.1, D + 0.6);
  b.build(g);
  // 물고기 떼 (InstancedMesh, 수조 안을 맴돎)
  const N = 180;
  const fish = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 8, 6).scale(0.6, 1, 2), new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 }), N);
  const fc = ["#ffd23f", "#ff8c42", "#3bceac", "#c0c0c8", "#5aa9e6", "#ff6392", "#ffffff"];
  const info = Array.from({ length: N }, (_, i) => ({ cx: (q() - 0.5) * W, cz: -4 + (q() - 0.5) * 8, rx: 6 + q() * 14, rz: 3 + q() * 6, y: 2 + q() * (H - 3), v: (0.15 + q() * 0.25) * (i % 2 ? 1 : -1), a: q() * 6.28 }));
  const col = new THREE.Color();
  for (let i = 0; i < N; i++) fish.setColorAt(i, col.set(fc[Math.floor(i / 26) % fc.length]));
  g.add(fish);
  const shark = new THREE.Group();
  const shb = new Batch();
  const grey = kit.M("#7b8794", undefined, { roughness: 0.5 });
  shb.add(new THREE.SphereGeometry(0.6, 12, 8).scale(1, 0.8, 4.5), grey);
  shb.add(new THREE.ConeGeometry(0.4, 1.1, 4).scale(0.3, 1, 1).translate(0, 0.8, 0), grey);
  shb.add(new THREE.ConeGeometry(0.5, 1.3, 4).scale(0.25, 1, 1).rotateX(0.6).translate(0, 0.2, -2.9), grey);
  shb.build(shark);
  g.add(shark);
  const ray = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0).scale(1.6, 0.18, 1), kit.M("#8a7a68"));
  g.add(ray);
  const dm = new THREE.Object3D();
  addLights(g, night, [[0, H + 6, 20, 0, 4, 0]], "#9fd8ff", 1.4);
  return {
    group: g,
    keep: [W + 4, D + 8],
    walk: [[-W + 2, TZ - 1.2, W - 2, TZ + 1.2, 0.8], [-W, D + 2, W, D + 8, 0.1]],
    path: 10,
    cam: { yaw: 0.25, lift: 0.8 },
    update: (t) => {
      for (let i = 0; i < N; i++) {
        const f = info[i], a = f.a + t * f.v;
        dm.position.set(Math.max(-W + 1, Math.min(W - 1, f.cx + Math.cos(a) * f.rx)), f.y + Math.sin(t + i) * 0.3, Math.max(-D + 1, Math.min(D - 1, f.cz + Math.sin(a) * f.rz)));
        dm.rotation.set(0, Math.atan2(-Math.sin(a) * f.rx * f.v, Math.cos(a) * f.rz * f.v), 0);
        dm.updateMatrix();
        fish.setMatrixAt(i, dm.matrix);
      }
      fish.instanceMatrix.needsUpdate = true;
      const sa = t * 0.18;
      shark.position.set(Math.cos(sa) * 18, 7.5, -3 + Math.sin(sa) * 8);
      shark.rotation.y = Math.atan2(-Math.sin(sa) * 18, Math.cos(sa) * 8);
      const ra = -t * 0.12 + 2;
      ray.position.set(Math.cos(ra) * 14, 4.2 + Math.sin(t) * 0.4, -6 + Math.sin(ra) * 5);
      ray.rotation.set(Math.sin(t * 2) * 0.15, -ra, 0);
    },
  };
}

// ───────────────── 여의도 한강공원: 강변 계단 호안 + 자전거길 + 잔디밭 그늘막 + 편의점 + 마포대교, 뒤로 63빌딩 ─────────────────
function hangangPark(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const LH = 1.2;
  seaPlane(g, night);
  b.box(400, LH, 130, sm.grass, 0, 0, -51);
  for (let k = 0; k < 4; k++) b.box(400, LH - k * 0.3, 1.5, kit.M("#bdb7ab"), 0, 0, 14.75 + k * 1.5);
  b.box(400, 0.06, 4.4, kit.M("#c85a4a"), 0, LH, 4);
  for (let x = -190; x < 190; x += 6) b.box(2.5, 0.07, 0.15, kit.M("#ffffff"), x, LH, 4);
  b.box(400, 0.05, 3, kit.M("#d9cdb4"), 0, LH, 0);
  b.box(400, 0.1, 10, kit.M("#5d6166"), 0, LH, -46);
  // 그늘막 텐트·돗자리
  const q = rng(3);
  const pts: [number, number][] = [];
  for (let i = 0; i < 30; i++) pts.push([-80 + q() * 160, -36 + q() * 30]);
  tents(b, kit, pts, LH, 5);
  // 편의점 + 푸드트럭
  b.box(10, 4, 7, litWall(kit, night, "#f4f5f6", 4, 1, 3), 34, LH, -14);
  b.box(10.4, 0.8, 7.4, glowM(kit, night, "#2f9e5a", 1.2), 34, LH + 4, -14);
  for (const [x, c] of [[-24, "#f2a51a"], [-14, "#e8505b"]] as const) {
    b.box(5.6, 2.4, 2.2, kit.M(c), x, LH + 0.5, -4);
    b.box(1.8, 1.6, 2.2, kit.M("#ffffff"), x + 3.6, LH + 0.5, -4);
    for (const sx of [-2, 2, 4]) b.add(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 10).rotateX(Math.PI / 2).translate(x + sx, LH + 0.35, -4), kit.M("#222"));
  }
  for (let x = -80; x <= 80; x += 14) bigTree(b, sm.bark, sm.leaf, x + (q() - 0.5) * 4, -40 + q() * 3, 8, 4.5, 30 + x);
  // 마포대교 (강 건너 쪽으로 뻗는 상판 + 교각)
  const br = kit.M("#c9ced3", undefined, { roughness: 0.6 });
  b.box(20, 1.6, 200, br, 70, 12, 100);
  for (let z = 30; z < 200; z += 34) for (const sx of [-6, 6]) b.box(2, 12, 3, br, 70 + sx, 0, z);
  for (let z = 22; z < 200; z += 8) for (const sx of [-9.6, 9.6]) b.box(0.15, 1.2, 0.15, glowM(kit, night, "#ffe2a8", 1.5), 70 + sx, 13.6, z);
  // 뒤로 63빌딩(금빛 유리) + 여의도 빌딩
  const gold = kit.M("#ffffff", glassTex({ glass: "#b8892e", glass2: "#e0b65a", mullion: "#f3e2b0", floors: 30, cols: 10, lit: night ? "#ffe2a8" : undefined, seed: 63 }), { roughness: 0.15, metalness: 0.6 });
  const tw = new THREE.CylinderGeometry(9, 12, 64, 3, 1).rotateY(Math.PI / 6).translate(-60, LH + 32, -78);
  b.add(tw, gold);
  for (const [x, h, c] of [[-20, 46, "#4f6f8a"], [5, 38, "#6d8aa3"], [28, 52, "#3e5970"]] as const) b.box(18, h, 18, kit.M("#ffffff", glassTex({ glass: c, glass2: "#9db5c9", mullion: "#dfe6ec", floors: Math.round(h / 3.5), cols: 8, lit: night ? "#ffe2a8" : undefined, seed: h }), { roughness: 0.2, metalness: 0.3 }), x, LH, -80, 0, [2, 4]);
  b.build(g);
  const bk = bikers(g, kit, 12, -100, 100, 4, LH, 9);
  addLights(g, night, [[0, 12, 20, 0, 0, -10]], "#ffe2a8", 1);
  return {
    group: g,
    clip: true,
    keep: [90, 80],
    ground: (_x, z) => (z < 14 ? LH : z < 20 ? LH - (z - 14) * 0.16 : 0.25),
    noTree: (_x, z) => z > -50,
    walk: [[-90, -1.2, 90, 1.2, 0], [-80, -32, 80, -8, 0], [-90, 14.5, 90, 17, 0]],
    cam: { yaw: 0.35, lift: 0.7 },
    update: bk,
  };
}

// ───────────────── 뚝섬한강공원 자벌레: 강변북로를 넘어 강가로 뻗는 애벌레 모양 전망 터널 + 수영장·잔디 ─────────────────
function ttukseom(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const LH = 1.2;
  seaPlane(g, night);
  b.box(400, LH, 130, sm.grass, 0, 0, -51);
  for (let k = 0; k < 4; k++) b.box(400, LH - k * 0.3, 1.5, kit.M("#bdb7ab"), 0, 0, 14.75 + k * 1.5);
  // 강변북로 (차로 + 방음 난간)
  b.box(400, 0.12, 16, kit.M("#4f5357"), 0, LH, -38);
  for (let x = -190; x < 190; x += 8) b.box(3, 0.05, 0.2, kit.M("#f2f2f2"), x, LH + 0.12, -38);
  const q = rng(4);
  for (let i = 0; i < 14; i++) b.box(4.2, 1.5, 1.9, kit.M(["#f4f5f6", "#2f3640", "#c0392b", "#7f8c8d", "#2f6fd6"][i % 5]), -150 + q() * 300, LH + 0.12, -42 + (i % 4) * 2.6);
  b.box(400, 0.05, 4.4, kit.M("#c85a4a"), 0, LH, 6);
  // 자벌레 (곡선 튜브 + 창 띠 + 다리)
  const rib = ctex(256, 64, (c, w, h) => {
    c.fillStyle = "#e9ecee";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#3d4f62";
    c.fillRect(0, h * 0.3, w, h * 0.22);
    c.fillStyle = "#b9c0c6";
    for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 3, h);
  });
  rib.repeat.set(28, 1);
  const curve = new THREE.CatmullRomCurve3([V(-70, 9, -62), V(-30, 13, -48), V(5, 15, -30), V(28, 12, -6), V(40, 9, 12)]);
  const tube = new THREE.TubeGeometry(curve, 120, 4.2, 20, false);
  g.add(new THREE.Mesh(tube, kit.M("#ffffff", rib, night ? { emissive: new THREE.Color("#ffe0a0"), emissiveMap: rib, emissiveIntensity: 0.35, side: THREE.DoubleSide } : { side: THREE.DoubleSide })));
  for (const s of [0, 1]) {
    const p = curve.getPoint(s);
    b.add(new THREE.SphereGeometry(4.2, 18, 12).translate(p.x, p.y, p.z), kit.M(s ? "#7fb0d6" : "#e9ecee", undefined, { roughness: 0.2, metalness: 0.3 }));
  }
  const leg = kit.M("#9aa3ab", undefined, { metalness: 0.5, roughness: 0.4 });
  for (let s = 0.04; s < 1; s += 0.085) {
    const p = curve.getPoint(s);
    for (const sx of [-2.4, 2.4]) b.add(beam(V(p.x + sx * 0.4, LH, p.z + sx), V(p.x, p.y - 3.6, p.z), 0.6, 0.6), leg);
  }
  // 수영장 (여름)
  b.box(30, 0.5, 14, kit.M("#e9e4da"), -40, LH, -14);
  b.box(27, 0.1, 11, new THREE.MeshStandardMaterial({ color: "#4fc3e8", roughness: 0.1 }), -40, LH + 0.45, -14);
  for (let i = 0; i < 8; i++) b.add(new THREE.ConeGeometry(1.3, 0.5, 8).translate(-55 + i * 4, LH + 3, -24), kit.M(COLS[i % COLS.length]));
  for (let i = 0; i < 8; i++) b.add(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 5).translate(-55 + i * 4, LH + 1.6, -24), kit.M("#ddd"));
  b.build(g);
  const bk = bikers(g, kit, 10, -100, 100, 6, LH, 11);
  addLights(g, night, [[0, 30, 30, 5, 15, -30]], "#ffe2a8", 1.3);
  return {
    group: g,
    clip: true,
    keep: [80, 70],
    ground: (_x, z) => (z < 14 ? LH : z < 20 ? LH - (z - 14) * 0.16 : 0.25),
    noTree: (x, z) => z > -48 || (x > -80 && x < 0 && z > -70),
    walk: [[-90, 0, 90, 3, 0], [-60, -30, 60, -4, 0]],
    cam: { yaw: 0.5, lift: 0.75 },
    update: bk,
  };
}

// ───────────────── 청계천: 길보다 낮은 물길 + 양옆 산책로·돌벽 + 징검다리 + 다리 둘, 위로 도심 빌딩 ─────────────────
function cheonggyecheon(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const SL = 5.5, L = 70, CW = 12;
  for (const sx of [-1, 1]) {
    b.box(50, SL, L * 2, kit.M("#b9b2a6", undefined, { roughness: 1 }), sx * (CW + 25), 0, 0);
    b.box(0.5, SL, L * 2, kit.m.ashlar, sx * (CW - 0.25), 0, 0, 0, [30, 1.2]);
    b.box(6.5, 0.45, L * 2, kit.m.paving, sx * 8.2, 0, 0, 0, [1, 14]);
    b.box(1.2, 0.5, L * 2, kit.M("#6f9a4a"), sx * 4.6, 0, 0);
    b.box(10, 0.12, L * 2, kit.M("#4f5357"), sx * 22, SL, 0);
    shopRow(b, kit, night, sx * 32, -L, L, sx > 0 ? -1 : 1, [5, 9], 120 + sx, ["#d6d2cb", "#c8cfd2", "#bfc6cc", "#e2dccf"], 10, SL);
    for (let z = -L + 4; z < L; z += 8) b.add(new THREE.CylinderGeometry(0.08, 0.08, 4, 6).translate(sx * 14.5, SL + 2, z), kit.M("#333"));
    for (let z = -L + 4; z < L; z += 6) b.box(0.15, 0.4, 0.8, glowM(kit, night, "#ffd98a", 1.8), sx * (CW - 0.6), 1.5, z);
  }
  b.box(8.4, 0.32, L * 2, water(night), 0, 0.05, 0);
  // 징검다리
  for (const zc of [-10, 40]) for (let x = -3.6; x <= 3.6; x += 1.2) rock(b, kit.m.granite, x, 0.35, zc, 0.5, 0.3, 0.5, 50 + Math.round(x * 10) + zc);
  // 다리 둘 (하나는 옛 돌다리처럼 무지개 기둥)
  for (const [zc, old] of [[-40, false], [20, true]] as const) {
    b.box(CW * 2 + 1, 0.8, 9, old ? kit.m.granite : kit.m.stoneLight, 0, SL - 0.8, zc);
    for (const sx of [-1, 1]) b.box(CW * 2 + 1, 0.9, 0.3, old ? kit.m.granite : kit.M("#7f8a93"), 0, SL, zc + sx * 4.3);
    if (old) for (const x of [-6, 0, 6]) b.box(1.4, SL - 0.8, 7, kit.m.granite, x, 0, zc);
  }
  for (let z = -L + 6; z < L; z += 9) for (const sx of [-1, 1]) bigTree(b, sm.bark, kit.M("#8fbf5a", undefined, { flatShading: true }), sx * 10.4, z + (sx > 0 ? 4 : 0), 5, 2.4, z + sx, 0.45);
  b.build(g);
  addLights(g, night, [[0, 10, 50, 0, 0, 10], [0, 10, -30, 0, 0, -40]], "#ffd8a8", 1.2);
  return {
    group: g,
    keep: [60, L],
    ground: (x) => (Math.abs(x) > CW ? SL : Math.abs(x) > 5.2 ? 0.45 : 0.1),
    noTree: (x) => Math.abs(x) < 44,
    walk: [[-11, -L + 2, -6, L - 2, 0.45], [6, -L + 2, 11, L - 2, 0.45], [-16, -L + 2, -13, L - 2, SL], [13, -L + 2, 16, L - 2, SL]],
    cam: { yaw: 0.35, lift: 0.95 },
  };
}

// ───────────────── 이화 벽화마을: 낙산 비탈의 작은 집들(벽그림) + 지그재그 계단 + 꼭대기 한양도성 ─────────────────
function ihwa(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const HX = 62;
  const h = (x: number, z: number) => 2 + 26 * smooth(-z, -50, 56) + Math.sin(x * 0.07) * 1.5 * smooth(-z, -40, 30);
  terrain(b, sm.grass, soilSide(kit), HX, HX, 64, h);
  // 지그재그 계단 (색 칠한 계단)
  const path: [number, number][] = [];
  for (let z = 54; z >= -44; z -= 2) path.push([Math.sin(z * 0.09) * 10, z]);
  b.add(ribbon(path, 3, (x, z) => h(x, z) + 0.12), kit.M("#cfc6b6"));
  const rainbow = ["#e8505b", "#f2a51a", "#f7e463", "#56c271", "#4aa3df", "#8e6fd6"];
  for (let i = 0; i < path.length - 1; i++) {
    const [x, z] = path[i];
    b.box(2.6, 0.22, 0.5, kit.M(rainbow[Math.floor(i / 4) % rainbow.length]), x, h(x, z) + 0.12, z - 1);
  }
  // 집들 (비탈 따라 줄, 앞벽 그림)
  const q = rng(11);
  const pastel = ["#f6e3c5", "#e6f0d8", "#dbe8f3", "#f3dede", "#f2efe4", "#e9dcf0", "#fff2b3"];
  for (let z = 46; z > -42; z -= 8.5)
    for (let x = -56; x < 56; x += 7.5 + q() * 2) {
      if (Math.abs(x - Math.sin(z * 0.09) * 10) < 6) continue;
      const w = 5.5 + q() * 1.5, d = 5.5, hh = 3 + Math.floor(q() * 2) * 2.8;
      const y = Math.min(h(x - w / 2, z + d / 2), h(x + w / 2, z + d / 2)) - 0.3;
      const top = h(x, z - d / 2) + 0.5;
      const base = Math.min(y, top - 1);
      b.box(w, hh + (top - base), d, kit.M(pastel[Math.floor(q() * pastel.length)], undefined, { roughness: 0.9 }), x, base, z, 0, [1, 1]);
      const ry = base + hh + (top - base);
      b.box(w + 0.3, 0.25, d + 0.3, kit.M("#9aa3a8"), x, ry, z);
      if (q() < 0.5) b.add(new THREE.CylinderGeometry(0.6, 0.6, 1.2, 10).translate(x + w / 3, ry + 0.85, z - 1), kit.M(q() < 0.5 ? "#2f6fd6" : "#e8e8e8"));
      if (q() < 0.4) for (let k = 0; k < 3; k++) b.add(new THREE.SphereGeometry(0.4, 6, 5).translate(x - w / 3 + k * 0.6, ry + 0.4, z + 1.6), sm.leaf);
      // 벽그림 (꽃·물고기·날개 대신 단순한 색 모양)
      const yy = y + 1.2;
      for (let k = 0; k < 2 + Math.floor(q() * 3); k++) b.add(new THREE.CircleGeometry(0.35 + q() * 0.4, 10).translate(x - w / 2 + 0.8 + q() * (w - 1.6), yy + q() * 1.6, z + d / 2 + 0.02), kit.M(COLS[Math.floor(q() * COLS.length)], undefined, { side: THREE.DoubleSide }));
      b.box(0.9, 1.9, 0.08, kit.M("#5a6e7a"), x + w / 4, y + 0.3, z + d / 2);
      b.box(1.2, 0.9, 0.08, kit.M("#3d4a5c", undefined, night ? { emissive: new THREE.Color("#ffd27a"), emissiveIntensity: 0.6 } : {}), x - w / 4, y + 1.6, z + d / 2);
    }
  // 꼭대기 한양도성 (돌담 + 여장)
  for (let x = -HX + 2; x < HX - 2; x += 4) {
    const y0 = Math.min(h(x - 2, -50), h(x + 2, -50));
    b.box(4.05, 4.5, 3, kit.m.ashlar, x, y0 - 0.5, -50, 0, [2, 1.5]);
    b.box(4.05, 1.1, 0.7, kit.m.stoneLight, x, y0 + 4, -48.9);
    if (Math.round(x / 4) % 2) b.box(0.5, 0.5, 0.75, kit.m.dark, x, y0 + 4.4, -48.9);
  }
  b.build(g);
  addLights(g, night, [[0, 40, 60, 0, 10, 0]], "#ffd8a8", 1.2);
  return {
    group: g,
    keep: keepFor(HX),
    forest: true,
    ground: h,
    noTree: (_x, z) => z > -46,
    walk: [[-3, -36, 3, 50, 0]],
    cam: { yaw: 0.3, lift: 0.85 },
  };
}

// ───────────────── 서촌·통인시장: 한옥 골목 + 지붕 덮인 시장 길 + 뒤로 인왕산 바위 봉우리 ─────────────────
function seochon(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const hm = houseMats(kit, night);
  b.box(130, 0.1, 110, kit.m.paving, 0, 0, 0, 0, [12, 10]);
  // 통인시장 (아케이드)
  arcade(g, b, kit, night, -26, -44, 44, 7, 7);
  shopRow(b, kit, night, -29.5, -44, 44, 1, [1, 2], 71, undefined, 8);
  shopRow(b, kit, night, -22.5, -44, 44, -1, [1, 2], 72, undefined, 8);
  const sp: [number, number][] = [];
  for (let z = -38; z < 40; z += 5) sp.push([-26, z]);
  stalls(b, kit, night, sp, 73, true);
  sign(g, "통인시장", false, 4.5, -26, 7.8, 44);
  // 한옥 골목 (격자)
  const q = rng(12);
  for (let z = -40; z <= 40; z += 13)
    for (let x = -4; x <= 52; x += 12.5) {
      if (q() < 0.18) {
        b.box(9, 6.6, 8, litWall(kit, night, ["#e9e3d6", "#d9d3c6", "#f1ebe0"][Math.floor(q() * 3)], 3, 2, x + z), x, 0, z, 0, [1, 1]);
        b.box(6, 1.6, 0.2, kit.M("#3d4a5c", undefined, night ? { emissive: new THREE.Color("#ffcf8a"), emissiveIntensity: 0.9 } : {}), x, 0.6, z + 4.05);
        continue;
      }
      hanokHouse(kit, hm, b, 9, 7, 2.7, q() < 0.5 ? "hipgable" : "gable", x, z);
    }
  // 인왕산 (뒤쪽 바위 봉우리 + 소나무)
  const gr = kit.M("#b4aea3", undefined, { roughness: 0.95 });
  const hillM = kit.M("#5f8a46", undefined, { roughness: 1 });
  for (const [x, z, r, hh] of [[-40, -84, 30, 26], [-4, -90, 32, 40], [30, -86, 30, 30], [56, -82, 22, 18]] as const) {
    b.add(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(r, hh, r * 0.6).translate(x, 0, z), hillM);
    rock(b, gr, x + 2, hh * 0.72, z + r * 0.18, r * 0.42, hh * 0.32, r * 0.28, 300 + x);
  }
  for (let i = 0; i < 20; i++) {
    const x = -60 + q() * 120;
    placed(g, (bb) => pine(bb, sm.bark, sm.needle, 5 + q() * 3, (q() - 0.5) * 0.5), x, 6 + q() * 14, -66 - q() * 6);
  }
  b.build(g);
  addLights(g, night, [[-26, 10, 40, -26, 0, 0], [20, 12, 40, 20, 0, 0]], "#ffd39a", 1.2);
  return { group: g, keep: [62, 54], walk: [[-28, -40, -24, 40, 0.1], [-16, -44, -10, 44, 0.1], [-4, 3, 52, 7, 0.1]], path: 0, noTree: (_x, z) => z < -60, cam: { yaw: 0.35, lift: 0.85 } };
}

// ───────────────── 도산공원: 큰 나무 숲 공원 + 가운데 동상 광장 + 기념관 + 두 봉분 ─────────────────
function dosan(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  b.box(90, 0.15, 90, sm.grass, 0, 0, 0);
  const pave = kit.m.paving;
  b.add(new THREE.CylinderGeometry(12, 12, 0.1, 40).translate(0, 0.2, 6), pave);
  b.box(4, 0.1, 40, pave, 0, 0.15, 28);
  b.box(60, 0.1, 4, pave, 0, 0.15, -6);
  // 동상 (두루마기 입은 선 사람, 청동) + 받침
  b.box(3, 3, 3, kit.m.granite, 0, 0.2, 6);
  const br = sm.bronze;
  b.add(new THREE.CylinderGeometry(0.75, 1.15, 3.3, 10).translate(0, 3.2 + 1.65, 6), br);
  b.add(new THREE.CylinderGeometry(0.55, 0.75, 1.4, 10).translate(0, 3.2 + 3.9, 6), br);
  b.add(new THREE.SphereGeometry(0.42, 12, 10).translate(0, 3.2 + 5, 6), br);
  b.add(beam(V(0.7, 3.2 + 4.3, 6), V(0.9, 3.2 + 3.0, 6.5), 0.3, 0.3), br);
  b.add(beam(V(-0.7, 3.2 + 4.3, 6), V(-0.8, 3.2 + 3.0, 6), 0.3, 0.3), br);
  // 기념관 (낮은 현대 건물)
  b.box(30, 6, 12, kit.M("#d9d4ca", undefined, { roughness: 0.9 }), 0, 0.15, -26);
  b.box(22, 4.2, 0.2, new THREE.MeshStandardMaterial({ color: "#5d7a8c", roughness: 0.1, metalness: 0.4, emissive: new THREE.Color(night ? "#ffd99a" : "#000"), emissiveIntensity: night ? 0.7 : 0 }), 0, 0.8, -19.9);
  b.box(31, 0.5, 13, kit.M("#7d756b"), 0, 6.15, -26);
  // 두 봉분 + 비석
  for (const x of [-26, -18]) {
    b.add(new THREE.SphereGeometry(3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1).translate(x, 0.15, -18), sm.grass);
    b.box(0.8, 1.4, 0.3, kit.m.stoneLight, x, 0.15, -14);
  }
  b.add(new THREE.CylinderGeometry(4.8, 4.8, 0.6, 24, 1, true, Math.PI * 0.6, Math.PI * 0.8).translate(-22, 0.4, -18), kit.m.granite);
  const q = rng(8);
  for (let i = 0; i < 40; i++) {
    const x = -42 + q() * 84, z = -42 + q() * 84;
    if (Math.hypot(x, z - 6) < 15 || Math.abs(x) < 4 || (Math.abs(x) < 17 && z < -16 && z > -36) || (x < -12 && x > -32 && z < -10 && z > -26)) continue;
    bigTree(b, sm.bark, sm.leaf, x, z, 10 + q() * 5, 5 + q() * 2, 500 + i, 0.15);
  }
  for (let a = 0; a < 6.28; a += 0.52) b.box(2, 0.45, 0.6, kit.m.wood, Math.cos(a) * 13, 0.15, 6 + Math.sin(a) * 13, -a + Math.PI / 2);
  b.build(g);
  addLights(g, night, [[0, 1, 14, 0, 6, 6], [0, 8, -10, 0, 3, -20]], "#ffe1a8", 1.3);
  return { group: g, keep: [45, 45], walk: [[-10, 0, 10, 16, 0.25], [-1.6, 18, 1.6, 44, 0.25], [-28, -7.6, 28, -4.4, 0.25]], path: 4, cam: { yaw: 0.3, lift: 0.85 } };
}

// ───────────────── 해방촌: 남산 비탈의 빽빽한 집 + 옥상 루프탑(파라솔·줄전구) + 108계단 + 뒤 남산과 탑 ─────────────────
function haebangchon(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const HX = 66;
  const h = (x: number, z: number) => 2 + 18 * smooth(-z, -55, 40) + 26 * smooth(-z, 40, 66) + Math.sin(x * 0.05) * 1.2;
  terrain(b, sm.grass, soilSide(kit), HX, HX, 64, h);
  // 오르막 큰길 + 108계단
  const road: [number, number][] = [];
  for (let z = 62; z >= -36; z -= 3) road.push([4 + Math.sin(z * 0.04) * 4, z]);
  b.add(ribbon(road, 7, (x, z) => h(x, z) + 0.1), kit.M("#5d6166"));
  for (let z = 56; z > 0; z -= 0.9) b.box(3, 0.35, 0.9, kit.m.stoneLight, -30, h(-30, z) - 0.1, z);
  const q = rng(21);
  const bulb = bulbM(kit, night);
  for (let z = 52; z > -36; z -= 9)
    for (let x = -58; x < 60; x += 8 + q() * 2) {
      const rx = 4 + Math.sin(z * 0.04) * 4;
      if (Math.abs(x - rx) < 7 || Math.abs(x + 30) < 3.5) continue;
      const w = 6.5 + q() * 1.2, d = 7, f = 2 + Math.floor(q() * 3);
      const base = h(x, z + d / 2) - 0.4, top = h(x, z - d / 2);
      const hh = f * 3 + Math.max(0, top - base);
      b.box(w, hh, d, litWall(kit, night, ["#e2dccf", "#cfc6b6", "#d9cbb0", "#c8cfd2", "#e8d9c2", "#f1ebe0"][Math.floor(q() * 6)], 2, f, Math.round(x * 7 + z)), x, base, z, 0, [1, 1]);
      const ry = base + hh;
      if (q() < 0.45) {
        b.box(w - 0.4, 0.15, d - 0.4, kit.m.wood, x, ry, z);
        b.add(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 5).translate(x, ry + 1.1, z), kit.M("#ddd"));
        b.add(new THREE.ConeGeometry(1.5, 0.5, 8).translate(x, ry + 2.3, z), kit.M(COLS[Math.floor(q() * COLS.length)]));
        for (let k = 0; k < 6; k++) b.add(new THREE.SphereGeometry(0.09, 6, 4).translate(x - w / 2 + 0.4 + (k * (w - 0.8)) / 5, ry + 2 - Math.sin((k / 5) * Math.PI) * 0.3, z + d / 2 - 0.3), bulb);
        for (const sx of [-1.2, 1.2]) b.box(0.5, 0.5, 0.5, kit.M("#ffffff"), x + sx, ry + 0.15, z + 1.2);
      } else b.box(1.4, 1.2, 1.4, kit.M("#2f6fd6"), x + w / 4, ry, z - 1.5);
    }
  // 남산과 탑 (뒤 언덕 꼭대기, 멀리 보이게 작게)
  const tx = 24, tz = -56, ty = h(tx, tz);
  b.add(new THREE.CylinderGeometry(0.9, 1.4, 22, 12).translate(tx, ty + 11, tz), kit.M("#eef0f1"));
  b.add(new THREE.CylinderGeometry(3, 2.2, 3, 16).translate(tx, ty + 23.5, tz), kit.M("#7fb0d6", undefined, { emissive: new THREE.Color(night ? "#ffe2a8" : "#000"), emissiveIntensity: night ? 0.8 : 0 }));
  b.add(new THREE.CylinderGeometry(0.25, 0.6, 9, 8).translate(tx, ty + 29.5, tz), glowM(kit, night, "#f4f5f6", 1));
  b.build(g);
  addLights(g, night, [[0, 30, 60, 0, 10, 0]], "#ffd8a8", 1.2);
  return {
    group: g,
    keep: keepFor(HX),
    forest: true,
    ground: h,
    noTree: (_x, z) => z > -40,
    walk: [[2, -30, 6, 55, 0], [-31, 2, -29, 54, 0]],
    cam: { yaw: 0.3, lift: 0.8 },
  };
}

/** 톱니 지붕 붉은 벽돌 공장 */
function sawFactory(b: Batch, kit: Kit, night: boolean, x: number, z: number, w: number, d: number, hh: number) {
  b.box(w, hh, d, kit.m.brick, x, 0, z, 0, [w / 3, hh / 3]);
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.lineTo(4, 0);
  sh.lineTo(4, 2.4);
  sh.lineTo(0, 0);
  const tooth = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false });
  const glassM = kit.M("#a8c6d8", undefined, { roughness: 0.1, metalness: 0.3, emissive: new THREE.Color(night ? "#ffd99a" : "#000"), emissiveIntensity: night ? 0.8 : 0 });
  for (let k = 0; k < Math.floor(w / 4); k++) {
    b.add(tooth.clone().translate(x - w / 2 + k * 4, hh, z - d / 2), kit.M("#7d756b"));
    b.box(0.1, 2.2, d - 0.4, glassM, x - w / 2 + k * 4 + 3.95, hh, z);
  }
  for (let k = 0; k < Math.floor(w / 3); k++) b.box(1.4, 2, 0.1, kit.M("#3d4a5c", undefined, night ? { emissive: new THREE.Color("#ffcf8a"), emissiveIntensity: 0.9 } : {}), x - w / 2 + 1.5 + k * 3, 1.5, z + d / 2 + 0.02);
}

// ───────────────── 성수 팝업스토어 거리: 붉은 벽돌 옛 공장·창고 카페 + 팝업 매장 앞 긴 줄 + 공장 굴뚝 ─────────────────
function seongsuPopup(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  b.box(110, 0.1, 90, kit.M("#a59d90", undefined, { roughness: 1 }), 0, 0, 0);
  b.box(110, 0.12, 10, kit.M("#4f5357"), 0, 0, 6);
  for (const sx of [-1, 1]) b.box(110, 0.16, 3, kit.m.paving, 0, 0, 6 + sx * 6.5, 0, [12, 1]);
  sawFactory(b, kit, night, -30, -12, 28, 18, 7);
  sawFactory(b, kit, night, 4, -14, 20, 22, 6);
  sawFactory(b, kit, night, 32, 26, 24, 16, 6.5);
  // 팝업 매장 (밝은 색 정면 + 큰 조형물) + 긴 줄
  b.box(22, 10, 16, kit.M("#ff7eb6", undefined, { roughness: 0.6 }), 32, 0, -14);
  b.box(14, 2, 0.3, glowM(kit, night, "#ffffff", 1.2), 32, 7, -5.8);
  b.add(new THREE.TorusGeometry(3.2, 1.3, 14, 28).translate(32, 14, -12), kit.M("#ffd23f", undefined, { roughness: 0.3, metalness: 0.2 }));
  queue(b, kit, 22, -4.2, -1.1, 0, 26, 0.16, 5);
  // 붉은 벽돌 카페 (2층 + 테라스) + 굴뚝
  b.box(16, 8, 14, kit.m.brick, -32, 0, 26, 0, [5, 3]);
  for (const x of [-37, -32, -27]) b.box(2.4, 3, 0.1, kit.M("#3d4a5c", undefined, night ? { emissive: new THREE.Color("#ffcf8a"), emissiveIntensity: 1 } : {}), x, 1, 33.05);
  b.add(new THREE.CylinderGeometry(1.1, 1.6, 26, 12).translate(-18, 13, -24), kit.m.brick);
  for (let x = -44; x <= -20; x += 4) b.add(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 10).translate(x, 0.9, 14), kit.M("#ffffff"));
  // 가로 그림 벽 + 사람들
  crowd(b, kit, 4, 0.16, 14.5, 2.4, 9, 6);
  b.build(g);
  addLights(g, night, [[0, 12, 30, 0, 0, 0], [32, 10, 10, 32, 6, -10]], "#ffd8a8", 1.3);
  return { group: g, keep: [50, 38], walk: [[-50, 11, 50, 14, 0.16], [-50, -1.8, 50, 1.2, 0.16]], path: 0, cam: { yaw: 0.4, lift: 0.85 } };
}

// ───────────────── 언더스탠드에비뉴: 색색 컨테이너를 쌓은 가게·계단·광장, 뒤로 서울숲 ─────────────────
function understand(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  b.box(100, 0.1, 80, kit.m.paving, 0, 0, 0, 0, [10, 8]);
  const ribT = ctex(128, 64, (c, w, hh) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, w, hh);
    c.fillStyle = "rgba(0,0,0,0.18)";
    for (let x = 0; x < w; x += 8) c.fillRect(x, 0, 3, hh);
    c.fillStyle = "rgba(0,0,0,0.3)";
    c.fillRect(0, 0, w, 3);
    c.fillRect(0, hh - 3, w, 3);
  });
  const cols = ["#e8505b", "#f2a51a", "#2f6fd6", "#1f9d6a", "#f4f5f6", "#d9532c", "#0f8fa8", "#8e44ad", "#f7e463"];
  const q = rng(15);
  const mats = cols.map((c) => kit.M(c, ribT, { roughness: 0.6, metalness: 0.2 }));
  const glassM = kit.M("#2c3e50", undefined, { roughness: 0.1, metalness: 0.3, emissive: new THREE.Color(night ? "#ffd99a" : "#000"), emissiveIntensity: night ? 0.9 : 0 });
  const box = (x: number, y: number, z: number, long: boolean, ry: number) => {
    const L = long ? 12 : 6;
    const geoW = ry ? 2.44 : L, geoD = ry ? L : 2.44;
    b.box(geoW, 2.6, geoD, mats[Math.floor(q() * mats.length)], x, y, z, 0, [L / 3, 1]);
    if (q() < 0.7) {
      if (ry) b.box(0.05, 1.8, L * 0.7, glassM, x + 1.24, y + 0.4, z);
      else b.box(L * 0.7, 1.8, 0.05, glassM, x, y + 0.4, z + 1.24);
    }
  };
  // ㄷ자 세 줄 쌓기
  for (let i = 0; i < 6; i++) for (let k = 0; k < 3 - (i % 2); k++) box(-30 + i * 12.2, k * 2.6, -24, true, 0);
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) for (let k = 0; k < 2 + (i % 2); k++) box(sx * 40, k * 2.6, -14 + i * 12.2, true, 1);
  for (let i = 0; i < 5; i++) box(-24 + i * 12, 0, 22, i % 2 === 0, 0);
  // 철 계단 + 2층 난간
  const steel = kit.M("#3a3d42", undefined, { metalness: 0.6 });
  for (const x of [-20, 16]) {
    for (let k = 0; k < 10; k++) b.box(1.4, 0.08, 0.5, steel, x, k * 0.52, -20.6 + k * 0.45);
    b.add(beam(V(x - 0.7, 0, -20.6), V(x - 0.7, 5.2, -16.1), 0.06, 0.06), steel);
  }
  b.box(74, 0.9, 0.05, steel, 0, 5.4, -22.7);
  // 광장 사람·화분·조형
  crowd(b, kit, 0, 0.1, 0, 3, 10, 4);
  for (let x = -24; x <= 24; x += 8) b.add(new THREE.CylinderGeometry(1, 0.8, 0.8, 12).translate(x, 0.4, 10), kit.M("#7d756b"));
  for (let x = -24; x <= 24; x += 8) b.add(new THREE.SphereGeometry(1.1, 8, 6).translate(x, 1.4, 10), stoneMats(kit, night).leaf);
  b.build(g);
  addLights(g, night, [[0, 14, 30, 0, 3, -20]], "#ffd8a8", 1.3);
  return { group: g, keep: [46, 32], walk: [[-30, -18, 30, 20, 0.1]], path: 6, cam: { yaw: 0.25, lift: 0.85 } };
}

// ───────────────── 녹사평역 지하예술정원: 공원 땅 아래 깊이 판 둥근 빈 마당(앞을 잘라 봄) + 유리 돔 천장 + 긴 에스컬레이터 + 설치 작품 ─────────────────
function noksapyeong(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const SL = 18, A = 15, X = 48, Z0 = -46, Z1 = 42;
  const conc = kit.M("#c9c4bb", undefined, { roughness: 0.9 });
  // 땅덩이 (가운데 앞이 트인 ㄷ자)
  b.box(X * 2, SL, -A - Z0, conc, 0, 0, (Z0 - A) / 2);
  for (const sx of [-1, 1]) b.box(X - A, SL, Z1 + A, conc, sx * (X + A) / 2, 0, (Z1 - A) / 2);
  b.box(X * 2, 0.4, -A - Z0, sm.grass, 0, SL, (Z0 - A) / 2);
  for (const sx of [-1, 1]) b.box(X - A, 0.4, Z1 + A, sm.grass, sx * (X + A) / 2, SL, (Z1 - A) / 2);
  // 속 벽 (빛 띠) + 층 회랑
  const panel = kit.M("#efece6", undefined, { roughness: 0.8 });
  b.box(A * 2, SL, 0.3, panel, 0, 0, -A + 0.15);
  for (const sx of [-1, 1]) b.box(0.3, SL, Z1 + A, panel, sx * (A - 0.15), 0, (Z1 - A) / 2);
  for (const y of [6, 12]) {
    b.box(A * 2, 0.4, 3, kit.M("#f4f2ee"), 0, y, -A + 1.5);
    b.box(A * 2, 0.5, 0.1, glowM(kit, night, "#ffe9c2", 1.4), 0, y + 0.4, -A + 3);
    for (const sx of [-1, 1]) b.box(3, 0.4, Z1 + A - 3, kit.M("#f4f2ee"), sx * (A - 1.5), y, (Z1 - A) / 2 + 1.5);
  }
  // 에스컬레이터 (긴 사선)
  const esc = kit.M("#8f969c", undefined, { metalness: 0.6, roughness: 0.3 });
  b.add(beam(V(-8, 0.4, 14), V(-8, SL, -12), 2.2, 0.6), esc);
  b.add(beam(V(-5.4, 0.4, 14), V(-5.4, SL, -12), 2.2, 0.6), esc);
  for (const x of [-9.2, -6.8, -4.2]) b.add(beam(V(x, 1.4, 14), V(x, SL + 1, -12), 0.15, 0.9), glowM(kit, night, "#bfe4ff", 1.2));
  b.box(8, 0.4, 4, kit.M("#f4f2ee"), -6.7, SL - 0.4, -13);
  // 바닥 설치 작품 (색 원기둥·고리·거울 공)
  b.box(A * 2 - 0.6, 0.2, Z1 + A, kit.M("#d8d2c6"), 0, 0, (Z1 - A) / 2);
  b.add(new THREE.TorusGeometry(3, 0.35, 10, 30).translate(6, 4, -4), glowM(kit, night, "#ff7eb6", 1.2));
  b.add(new THREE.SphereGeometry(1.8, 20, 14).translate(8, 1.8, 8), kit.M("#e0e6ea", undefined, { metalness: 1, roughness: 0.05 }));
  for (let i = 0; i < 7; i++) b.add(new THREE.CylinderGeometry(0.6, 0.6, 2 + i * 0.9, 12).translate(-2 + i * 1.6, 1 + i * 0.45, -8 + (i % 2) * 2), kit.M(COLS[i % COLS.length]));
  for (let i = 0; i < 8; i++) b.box(0.08, 6 + (i % 3) * 2, 0.08, glowM(kit, night, "#ffe9c2", 2), -12 + i * 3.4, SL - 6 - (i % 3) * 2, -6 + (i % 2) * 4);
  // 유리 돔 천장
  g.add(new THREE.Mesh(new THREE.SphereGeometry(A + 1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.35, 1).translate(0, SL + 0.3, 0), new THREE.MeshStandardMaterial({ color: "#d9f1ff", transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide })));
  for (let a = 0; a < 6.28; a += 0.39) b.add(beam(V(Math.cos(a) * (A + 1), SL + 0.3, Math.sin(a) * (A + 1)), V(0, SL + 0.3 + (A + 1) * 0.35, 0), 0.12, 0.12), kit.M("#ffffff"));
  sign(g, "녹사평역", false, 4, 0, 14.5, -A + 0.5);
  b.build(g);
  addLights(g, night, [[0, 4, 30, 0, 4, -8], [0, SL + 10, 0, 0, 0, 0]], "#ffe2b8", 1.6);
  return {
    group: g,
    keep: [X, 46],
    forest: true,
    ground: (x, z) => (Math.abs(x) < A && z > -A ? 0.2 : SL + 0.4),
    noTree: (x, z) => Math.abs(x) < A + 3 && z > -A - 3,
    walk: [[-12, -6, 12, 30, 0.2], [-40, -42, 40, -22, 0]],
    cam: { yaw: 0.12, lift: 0.7 },
  };
}

// ───────────────── 동묘 벼룩시장 (서울풍물시장): 동묘 담장 따라 길에 깔린 옷 더미·헌 물건 + 옷걸이 + 낡은 가게 ─────────────────
function dongmyoMarket(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const L = 60;
  b.box(14, 0.1, L * 2, kit.M("#8c8a84", undefined, { roughness: 1 }), 0, 0, 0);
  // 동묘 담장 (기와 얹은 돌담) + 안쪽 나무·지붕
  b.box(1.4, 2.6, L * 2, kit.m.ashlar, -8, 0, 0, 0, [24, 0.6]);
  b.box(2, 0.4, L * 2, kit.m.tile, -8, 2.6, 0);
  for (let z = -L; z < L; z += 1.8) b.add(new THREE.CylinderGeometry(0.01, 1.2, 0.7, 4).rotateY(Math.PI / 4).translate(-8, 3.3, z), kit.m.tile);
  templeHall(kit, b, { xw: [3, 3.4, 3], zw: [2.6, 2.6], x: -24, z: -6, y: 0, colH: 3.6, roofH: 3, over: 1.4, type: "hip", plat: 1, bracket: 0.7 });
  const q = rng(17);
  for (let i = 0; i < 12; i++) bigTree(b, sm.bark, sm.leaf, -14 - q() * 26, -L + 6 + q() * (L * 2 - 12), 9 + q() * 4, 5, 700 + i);
  // 맞은편 낡은 가게
  shopRow(b, kit, night, 8, -L, L, -1, [2, 3], 18, ["#b9b2a6", "#a8a196", "#c9c1b2", "#9aa3ad"]);
  // 길바닥 옷 더미·헌 물건
  const tarp = ["#2f6fd6", "#1f9d6a", "#7f8c8d", "#c0392b"];
  for (let z = -L + 4; z < L - 4; z += 3.4) {
    const x = -5.6 + (Math.round(z) % 2) * 0.4;
    b.box(2.6, 0.05, 2.6, kit.M(tarp[Math.floor(q() * tarp.length)]), x, 0.1, z);
    for (let k = 0; k < 9; k++) b.box(0.6 + q() * 0.6, 0.12 + q() * 0.3, 0.5 + q() * 0.5, kit.M(COLS[Math.floor(q() * COLS.length)], undefined, { roughness: 1 }), x - 0.9 + q() * 1.8, 0.15 + q() * 0.3, z - 0.9 + q() * 1.8, q() * 3);
    if (q() < 0.4) {
      b.box(2.4, 0.06, 0.06, kit.M("#888"), 4.6, 1.8, z);
      for (const sx of [-1.1, 1.1]) b.box(0.06, 1.8, 0.06, kit.M("#888"), 4.6 + sx, 0, z);
      for (let k = 0; k < 6; k++) b.box(0.32, 0.9, 0.5, kit.M(COLS[Math.floor(q() * COLS.length)]), 3.6 + k * 0.4, 0.9, z);
    }
    if (q() < 0.3) folk(b, kit, -3.6, 0.1, z + 1, ["#4a4a4a", "#6d5a4a", "#2f3640"][Math.floor(q() * 3)]);
  }
  b.build(g);
  addLights(g, night, [[0, 8, 30, 0, 0, 10]], "#ffd39a", 1.1);
  return { group: g, keep: [16, L], walk: [[-2.5, -L + 2, 2.5, L - 2, 0.1]], path: 0, noTree: (x) => x > -12 && x < 22, cam: { yaw: 0.5, lift: 0.9 } };
}

// ───────────────── KT&G 상상마당 (홍대): 금 간 듯한 사선 무늬 콘크리트 건물 + 골목 버스킹 ─────────────────
function sangsang(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  b.box(100, 0.1, 90, kit.M("#5d6166"), 0, 0, 0);
  b.box(100, 0.14, 30, kit.m.paving, 0, 0, 20, 0, [10, 3]);
  b.box(30, 0.14, 90, kit.m.paving, -20, 0, 0, 0, [3, 9]);
  const crack = ctex(256, 512, (c, w, hh) => {
    c.fillStyle = "#b9b6b0";
    c.fillRect(0, 0, w, hh);
    const q = rng(42);
    c.strokeStyle = "#1c2733";
    c.lineCap = "round";
    for (let i = 0; i < 40; i++) {
      c.lineWidth = 3 + q() * 10;
      let x = q() * w, y = q() * hh;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (q() - 0.5) * 120;
        y += 30 + q() * 70;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  }, false);
  const facade = kit.M("#ffffff", crack, night ? { emissive: new THREE.Color("#ffe0a0"), emissiveMap: crack, emissiveIntensity: 0.15 } : {});
  b.box(22, 34, 18, facade, 6, 0, -8);
  b.box(22.4, 1, 18.4, kit.M("#8f8b85"), 6, 34, -8);
  b.box(14, 3, 0.2, kit.M("#2c3e50", undefined, night ? { emissive: new THREE.Color("#ffd99a"), emissiveIntensity: 1 } : {}), 6, 0.3, 1.1);
  // 옆 가게들
  const q = rng(9);
  for (const [x, z, w, d] of [[30, -8, 16, 18], [44, -8, 10, 18], [-34, -26, 12, 16], [-34, -6, 12, 14], [-34, 14, 12, 14], [30, -32, 16, 14], [6, -32, 22, 14]] as const) {
    const f = 2 + Math.floor(q() * 4);
    b.box(w, f * 3.3, d, litWall(kit, night, ["#e2dccf", "#cfc6b6", "#f1ebe0", "#c8cfd2"][Math.floor(q() * 4)], 3, f, x + z), x, 0, z, 0, [1, 1]);
    b.box(w * 0.7, 1, 0.3, glowM(kit, night, COLS[Math.floor(q() * COLS.length)], 1.2), x, 3.4, z + d / 2 + 0.15);
  }
  // 버스킹 (작은 무대 + 둘러선 사람)
  b.box(3, 0.3, 2, kit.M("#3a3d42"), -14, 0.14, 22);
  for (const sx of [-1.8, 1.8]) b.box(0.6, 1.4, 0.5, kit.M("#1a1d20"), -14 + sx, 0.44, 21.5);
  folk(b, kit, -14, 0.44, 22.3, "#e8505b");
  crowd(b, kit, -14, 0.14, 22, 4.2, 18, 3);
  b.build(g);
  addLights(g, night, [[-14, 6, 30, -14, 0, 22], [6, 4, 24, 6, 18, -8]], "#ffd8a8", 1.3);
  return { group: g, keep: [44, 40], walk: [[-30, 10, 40, 34, 0.14], [-34, -40, -28, 34, 0.14]], path: 0, cam: { yaw: 0.35, lift: 0.85 } };
}

// ═════════════════ 부산 ═════════════════

// ───────────────── 민락수변공원: 바다로 내려가는 계단 호안 + 밤 사람들 + 앞바다 광안대교 + 민락 회센터 ─────────────────
function millak(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const LH = 3;
  seaPlane(g, night);
  b.box(400, LH, 150, kit.M("#cfc8bb", undefined, { roughness: 1 }), 0, 0, -73);
  for (let k = 0; k < 5; k++) b.box(400, LH - k * 0.6, 1.6, kit.M("#bdb7ab"), 0, 0, 2.8 + k * 1.6);
  b.box(400, 0.06, 30, kit.m.paving, 0, LH, -14, 0, [40, 3]);
  // 계단에 앉은 사람들
  const q = rng(19);
  for (let i = 0; i < 80; i++) {
    const k = Math.floor(q() * 4);
    folk(b, kit, -100 + q() * 200, LH - k * 0.6 - 0.5, 3.2 + k * 1.6, COLS[Math.floor(q() * COLS.length)]);
  }
  for (let i = 0; i < 16; i++) b.box(2.2, 0.03, 1.8, kit.M(COLS[i % COLS.length]), -90 + q() * 180, LH + 0.06, -8 - q() * 12);
  for (let x = -100; x <= 100; x += 14) {
    b.add(new THREE.CylinderGeometry(0.08, 0.08, 5, 6).translate(x, LH + 2.5, -2), kit.M("#333"));
    b.add(new THREE.SphereGeometry(0.35, 8, 6).translate(x, LH + 5, -2), bulbM(kit, night));
  }
  // 회센터 + 주거 타워
  b.box(40, 18, 20, kit.M("#ffffff", glassTex({ glass: "#3e5970", glass2: "#7fa3bf", mullion: "#e6ebef", floors: 5, cols: 12, lit: night ? "#ffe2a8" : undefined, seed: 5 }), { roughness: 0.2, metalness: 0.3 }), -30, LH, -48, 0, [3, 3]);
  sign(g, "민락 회센터", false, 9, -30, LH + 14, -37.8);
  for (const [x, hh] of [[20, 26], [42, 32], [64, 24], [-70, 22]] as const) b.box(16, hh, 16, litWall(kit, night, "#e9e4da", 4, Math.round(hh / 3), x), x, LH, -56, 0, [1, 1]);
  gwanganSil(b, kit, night, 62);
  b.build(g);
  addLights(g, night, [[0, 12, 0, 0, LH, -10]], "#ffe2a8", 1.2);
  return {
    group: g,
    clip: true,
    keep: [80, 60],
    ground: (_x, z) => (z < 2 ? LH + 0.06 : z < 10.8 ? LH - Math.ceil((z - 2) / 1.6) * 0.6 : 0.25),
    noTree: (_x, z) => z > -60,
    walk: [[-90, -26, 90, -3, 0]],
    cam: { yaw: Math.PI - 0.35, lift: 0.95 },
  };
}

// ───────────────── 송도해수욕장 구름산책로: 바다 위로 굽이치는 다리 길(유리 바닥) + 거북섬 + 머리 위 해상케이블카 ─────────────────
function songdoBeach(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const shore = (x: number) => -2 + 6 * Math.sin(x * 0.015);
  beach(g, b, kit, night, shore, -26, sm.sand);
  b.box(400, 1.0, 170, kit.M("#b5ad9e"), 0, 0, -111);
  b.box(400, 0.1, 10, kit.M("#5d6166"), 0, 1, -32);
  const q = rng(23);
  for (let x = -110; x < 110; x += 12 + q() * 4) {
    const hh = 12 + q() * 28;
    b.box(11, hh, 12, litWall(kit, night, ["#e9e4da", "#d9d3c6", "#c8cfd2", "#f1ebe0"][Math.floor(q() * 4)], 3, Math.round(hh / 3.3), Math.round(x)), x, 1, -46, 0, [1, 1]);
  }
  // 구름산책로 (다리 기둥 + 굽은 길 + 유리 칸)
  const walkPts: [number, number][] = [];
  const cp = new THREE.CatmullRomCurve3([V(10, 0, 0), V(18, 0, 22), V(36, 0, 36), V(56, 0, 30), V(70, 0, 46)]);
  for (let i = 0; i <= 60; i++) {
    const p = cp.getPoint(i / 60);
    walkPts.push([p.x, p.z]);
  }
  const DY = 4;
  b.add(ribbon(walkPts, 3, () => DY), kit.M("#d8d2c6"));
  g.add(new THREE.Mesh(ribbon(walkPts.slice(20, 34), 1.4, () => DY + 0.05), new THREE.MeshStandardMaterial({ color: "#7fd7ff", transparent: true, opacity: 0.55, roughness: 0.05, emissive: new THREE.Color(night ? "#3fa9ff" : "#000"), emissiveIntensity: night ? 1 : 0 })));
  for (let i = 0; i < walkPts.length; i += 3) {
    const [x, z] = walkPts[i];
    b.add(new THREE.CylinderGeometry(0.35, 0.35, DY, 8).translate(x, DY / 2, z), kit.M("#b9c0c6"));
    b.add(new THREE.SphereGeometry(0.12, 6, 4).translate(x + 1.4, DY + 1, z), bulbM(kit, night));
  }
  // 거북섬 (바위 + 소나무)
  for (let k = 0; k < 7; k++) rock(b, kit.M("#7d7466", undefined, { flatShading: true }), 74 + Math.cos(k) * 6, 1.5, 54 + Math.sin(k) * 5, 4, 3 + (k % 3), 4, 880 + k);
  for (let k = 0; k < 4; k++) placed(g, (bb) => pine(bb, sm.bark, sm.needle, 4 + k, (k - 1.5) * 0.2), 72 + k * 2.4, 4.5, 52 + (k % 2) * 3);
  b.build(g);
  // 해상케이블카
  const cc = cableCars(g, kit, night, V(-120, 42, -10), V(120, 38, 90), 2.4, 4, 3, ["#e8505b", "#2f6fd6", "#f2a51a", "#d9d9d9"]);
  const sf = surfers(g, kit, 8, -80, 0, 14, 40, 3);
  addLights(g, night, [[30, 14, 60, 40, DY, 30]], "#bfe0ff", 1.2);
  return {
    group: g,
    clip: true,
    keep: [86, 60],
    ground: (x, z) => (z < -26 ? 1.0 : z < shore(x) ? 0.6 : 0.25),
    noTree: (_x, z) => z > -54,
    walk: [[-80, -22, 0, -6, 0.6], [-100, -30, 100, -27, 1.0]],
    cam: { yaw: 0.5, lift: 0.75 },
    update: (t) => {
      cc(t);
      sf(t);
    },
  };
}

// ───────────────── 부산시민공원: 넓은 잔디 광장 + 굽은 시내·징검돌 + 나무 데크 + 바닥 분수 + 옛 역사관 ─────────────────
function citizensPark(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  b.box(130, 0.15, 110, sm.grass, 0, 0, 0);
  b.add(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(36, 1, 22).translate(-8, 0.2, -4), kit.M("#8fca6a"));
  // 굽은 시내 + 징검돌
  const creek: [number, number][] = [];
  for (let x = -64; x <= 64; x += 4) creek.push([x, 24 + Math.sin(x * 0.06) * 6]);
  b.add(ribbon(creek, 5, () => 0.2), water(night));
  for (let k = 0; k < 6; k++) rock(b, kit.m.granite, -20, 0.3, 21 + k * 1.1, 0.45, 0.25, 0.45, 60 + k);
  // 나무 데크 길
  const deck: [number, number][] = [];
  for (let x = -64; x <= 64; x += 4) deck.push([x, 34 + Math.sin(x * 0.05 + 1) * 3]);
  b.add(ribbon(deck, 3, () => 0.45), kit.m.wood);
  // 바닥 분수 (물줄기가 오르내림)
  b.add(new THREE.CylinderGeometry(9, 9, 0.1, 32).translate(36, 0.2, -10), kit.m.paving);
  const jetM = new THREE.MeshStandardMaterial({ color: "#e3f4ff", transparent: true, opacity: 0.7, roughness: 0.1 });
  const jets: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 6).translate(0, 0.5, 0), jetM);
    m.position.set(36 + Math.cos(a) * 6, 0.2, -10 + Math.sin(a) * 6);
    g.add(m);
    jets.push(m);
  }
  // 옛 역사관 (2층, 아치 회랑)
  b.box(30, 8, 12, kit.M("#e6dccb", undefined, { roughness: 0.9 }), -6, 0.15, -40);
  b.box(31, 1, 13, kit.M("#7a5a44"), -6, 8.15, -40);
  for (let x = -19; x <= 7; x += 3.2) b.box(1.6, 2.8, 0.1, kit.M("#3d4a5c", undefined, night ? { emissive: new THREE.Color("#ffcf8a"), emissiveIntensity: 0.9 } : {}), x, 0.6, -33.95);
  for (let x = -19; x <= 7; x += 3.2) b.box(1.4, 1.6, 0.1, kit.M("#3d4a5c"), x, 4.6, -33.95);
  const q = rng(31);
  for (let i = 0; i < 30; i++) {
    const x = -60 + q() * 120, z = -50 + q() * 100;
    if (((x + 8) / 40) ** 2 + ((z + 4) / 26) ** 2 < 1 || Math.abs(z - 24 - Math.sin(x * 0.06) * 6) < 5 || Math.abs(z - 34) < 5 || Math.hypot(x - 36, z + 10) < 11 || (Math.abs(x + 6) < 18 && Math.abs(z + 40) < 9)) continue;
    bigTree(b, sm.bark, sm.leaf, x, z, 9 + q() * 4, 5, 900 + i, 0.15);
  }
  b.build(g);
  addLights(g, night, [[36, 6, 4, 36, 0, -10], [-6, 6, -20, -6, 4, -40]], "#ffe1a8", 1.2);
  return {
    group: g,
    keep: [62, 52],
    walk: [[-36, -18, 20, 12, 0.25], [-60, 32, 60, 36, 0.5]],
    path: 6,
    cam: { yaw: 0.3, lift: 0.8 },
    update: (t) => jets.forEach((m, i) => (m.scale.y = 0.4 + 3.6 * Math.max(0, Math.sin(t * 1.4 + i * 0.4)))),
  };
}

// ═════════════════ 강원 ═════════════════

// ───────────────── 속초관광수산시장 / 강릉중앙시장: 지붕 덮인 세 갈래 시장 길 + 닭강정 가게 앞 긴 줄 + 수조 횟집 ─────────────────
function marketHall(name: string, seed: number) {
  return (night: boolean): DioModel => {
    const kit = makeKit(night);
    const g = new THREE.Group();
    const b = new Batch();
    const L = 46;
    b.box(80, 0.1, L * 2 + 20, kit.M("#a59d90", undefined, { roughness: 1 }), 0, 0, 0);
    for (const x of [-16, 0, 16]) arcade(g, b, kit, night, x, -L, L, 6, 7.6);
    for (const [x, f] of [[-24, 1], [-8, -1], [-8, 1], [8, -1], [8, 1], [24, -1]] as const) shopRow(b, kit, night, x + (f > 0 ? 0 : 0), -L, L, f, [1, 2], seed + x * 3 + f, undefined, 6);
    const tank = new THREE.MeshStandardMaterial({ color: "#5fb3e6", transparent: true, opacity: 0.8, roughness: 0.1 });
    for (let z = -L + 4; z < L - 4; z += 6) {
      b.box(1.2, 1, 3.4, tank, -18.6, 0, z);
      b.box(1.2, 1, 3.4, tank, 13.4, 0, z);
    }
    const sp: [number, number][] = [];
    for (let z = -L + 6; z < L - 6; z += 5) sp.push([0, z]);
    stalls(b, kit, night, sp, seed, true);
    // 앞 큰 문 + 이름 + 닭강정 줄
    const gm = kit.M("#2f6fd6");
    for (const sx of [-1, 1]) b.box(1.2, 10, 1.2, gm, sx * 26, 0, L + 3);
    b.box(53.2, 2.4, 1.4, gm, 0, 10, L + 3);
    sign(g, name, false, 12, 0, 11.2, L + 3.8);
    b.box(10, 5, 8, kit.M("#ffd23f"), 34, 0, L - 6);
    b.box(9, 1.2, 0.3, glowM(kit, night, "#e8505b", 1.3), 34, 3.8, L - 1.8);
    queue(b, kit, 36, L - 1, 0, 1.0, 12, 0.1, seed + 1);
    b.build(g);
    addLights(g, night, [[0, 10, L + 20, 0, 0, L - 10], [0, 12, -10, 0, 0, -30]], "#ffd39a", 1.3);
    return { group: g, keep: [40, L + 6], walk: [[-17.5, -L + 2, -14.5, L - 2, 0.1], [-1.5, -L + 2, 1.5, L - 2, 0.1], [14.5, -L + 2, 17.5, L - 2, 0.1], [-24, L + 1, 24, L + 8, 0.1]], path: 12, cam: { yaw: 0.35, lift: 0.95 } };
  };
}

// ───────────────── 강원 해수욕장 (화진포·낙산·하조대): 넓은 모래 + 솔숲 + 파라솔·수영객, 곳마다 석호·절벽 절·바위곶 정자 ─────────────────
function eastBeach(kind: "hwajinpo" | "naksan" | "hajodae") {
  return (night: boolean): DioModel => {
    const kit = makeKit(night);
    const g = new THREE.Group();
    const b = new Batch();
    const sm = stoneMats(kit, night);
    const shore = (x: number) => 22 + 5 * Math.sin(x * 0.01 + (kind === "naksan" ? 1 : 0));
    beach(g, b, kit, night, shore, -14, sm.sand);
    b.box(400, 1.2, 186, sm.grass, 0, 0, -107);
    const q = rng(kind.length * 13);
    for (let i = 0; i < 46; i++) placed(g, (bb) => pine(bb, sm.bark, sm.needle, 7 + q() * 4, (q() - 0.5) * 0.5), -110 + q() * 200, 1.2, -18 - q() * 14);
    for (let i = 0; i < 20; i++) {
      const x = -90 + i * 7, z = 2 + (i % 3) * 5;
      b.add(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 5).translate(x, 1.7, z), kit.M("#ddd"));
      b.add(new THREE.ConeGeometry(1.4, 0.6, 8).translate(x, 3, z), kit.M(COLS[i % COLS.length]));
    }
    let noTree = (x: number, z: number) => z > -36 || x > 50;
    let walkExtra: [number, number, number, number, number][] = [];
    const rockM = kit.M("#8a7f70", undefined, { flatShading: true, roughness: 0.95 });
    if (kind === "hwajinpo") {
      // 뒤 석호 (갈대) + 앞바다 금구도 바위섬
      g.add(new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(64, 1, 30).translate(0, 1.3, -80), water(night)));
      for (let i = 0; i < 60; i++) {
        const a = q() * 6.28;
        b.box(0.15, 1.6 + q(), 0.15, kit.M("#c9b26a"), Math.cos(a) * (64 + q() * 4), 1.2, -80 + Math.sin(a) * (30 + q() * 3));
      }
      for (let k = 0; k < 6; k++) rock(b, rockM, 40 + Math.cos(k) * 7, 2, 76 + Math.sin(k) * 5, 5, 4 + (k % 3) * 2, 5, 990 + k);
      noTree = (x, z) => z > -36 || (x / 72) ** 2 + ((z + 80) / 36) ** 2 < 1;
    } else {
      // 오른쪽 바위곶 언덕
      const HX = 80, HZ = 14;
      b.add(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(36, kind === "naksan" ? 30 : 16, 34).translate(HX, 0, HZ), kit.M("#4f7d3c", undefined, { roughness: 1, flatShading: true }));
      for (let i = 0; i < 24; i++) rock(b, rockM, HX + Math.cos(i * 0.5) * 34, 1, HZ + Math.sin(i * 0.5) * 32, 3.5, 3, 3.5, 700 + i);
      const top = (kind === "naksan" ? 30 : 16) - 0.5;
      for (let i = 0; i < 12; i++) {
        const a = i * 0.52, r = 12 + (i % 3) * 6;
        const hy = (kind === "naksan" ? 30 : 16) * Math.sqrt(Math.max(0, 1 - (r / 35) ** 2));
        placed(g, (bb) => pine(bb, sm.bark, sm.needle, 6 + (i % 3), (q() - 0.5) * 0.5), HX + Math.cos(a) * r, hy - 0.5, HZ + Math.sin(a) * r);
      }
      if (kind === "naksan") {
        // 해수관음상 (바다 쪽) + 의상대 육각정
        const st = new THREE.Group();
        const sb = new Batch();
        standingGuanyin(sb, kit.M("#e6e2d8", undefined, { roughness: 0.8 }), kit.m.granite);
        sb.build(st);
        st.scale.setScalar(16 / 15);
        st.position.set(HX - 4, top, HZ - 2);
        st.rotation.y = -0.3;
        g.add(st);
        placed(g, (bb) => hexPavilion(kit, bb, 2.4, 0.8, 2.8, 2.4), HX - 22, 30 * Math.sqrt(1 - (22 / 35) ** 2) - 1, HZ + 14);
        templeHall(kit, b, { xw: [3, 3.4, 3], zw: [3, 3], x: HX + 14, z: HZ - 12, y: 30 * Math.sqrt(1 - (18 / 35) ** 2) - 1, colH: 3.4, roofH: 3, over: 1.4, type: "hipgable", plat: 0.8, bracket: 0.7 });
      } else {
        // 하조대 정자 + 흰 등대
        placed(g, (bb) => hexPavilion(kit, bb, 2.6, 0.8, 3, 2.6), HX - 4, top, HZ);
        lighthouse(b, kit, night, HX + 16, 16 * Math.sqrt(1 - (16 / 35) ** 2) - 0.5, HZ + 10, 9, 1.6, "#f7f7f5");
      }
      walkExtra = [];
    }
    b.build(g);
    const sf = surfers(g, kit, 10, -80, 30, shore(0) + 4, shore(0) + 26, 5);
    addLights(g, night, [[0, 12, 10, 0, 0, 10], [80, 40, 50, 80, 20, 14]], "#ffe2a8", 1.1);
    return {
      group: g,
      clip: true,
      keep: [86, 64],
      ground: (x, z) => (z < -14 ? 1.2 : z < shore(x) ? 0.6 : 0.25),
      noTree,
      walk: [[-80, -10, 40, 18, 0.6], ...walkExtra],
      cam: { yaw: kind === "hwajinpo" ? 0.2 : 0.55, lift: 0.75 },
      update: sf,
    };
  };
}

export const BUILD7: Record<string, (night: boolean) => DioModel> = {
  "lwt-aquarium": aquarium,
  "coex-aquarium": aquarium,
  "hangang-park": hangangPark,
  "yeouido-bike": hangangPark,
  "mangwon-park": hangangPark,
  "ttukseom-park": ttukseom,
  cheonggyecheon,
  ihwa,
  seochon,
  "tongin-market": seochon,
  "dosan-park": dosan,
  haebangchon,
  "seongsu-popup": seongsuPopup,
  understand,
  "noksapyeong-garden": noksapyeong,
  "dongmyo-market": dongmyoMarket,
  "pungmul-market": dongmyoMarket,
  sangsang,
  "millak-park": millak,
  "songdo-beach": songdoBeach,
  "busan-citizens-park": citizensPark,
  "sokcho-market": marketHall("속초관광수산시장", 31),
  "gangneung-market": marketHall("강릉중앙시장", 57),
  "hwajinpo-beach": eastBeach("hwajinpo"),
  "naksan-beach": eastBeach("naksan"),
  "hajodae-beach": eastBeach("hajodae"),
};
