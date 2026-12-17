import * as THREE from "three";
import { Batch, beam, eaveY, glassTex, lathe, makeKit, rng, roof, scaleUV, tiledWall, windowTex, type Kit, type RoofOpt } from "./dioramaKit";
import { V, addLights, ctex, hanokL, houseMats, placed, sign, water, type DioModel } from "./dioramaModels";
import { bigTree, rock, stoneMats, templeHall } from "./dioramaModels2";
import { rectPavilion } from "./sights";
import { lmGroup } from "./landmarkGlb";

/**
 * 디오라마 5차: 남산 케이블카·세빛섬·동관왕묘·낙산 한양도성·탑골공원·올림픽공원 나홀로나무·청계광장·리움미술관·석촌호수,
 * 부산(영화의전당·더베이101·차이나타운·168계단·국제시장), 강원(왕곡마을·권금성 케이블카·울산바위·소돌 아들바위).
 * 단위 m, 앞 = +z. mini가 있는 모형은 실제 크기로 짓고 그룹을 줄임(땅 높이·나무 자리 함수는 줄인 좌표).
 */

export const smooth = (x: number, a: number, b: number) => THREE.MathUtils.smoothstep(x, a, b);

/** 높이 함수로 만든 땅 (윗면 + 네 옆면). 반너비 hx·hz, 칸 N */
export function terrain(b: Batch, top: THREE.Material, side: THREE.Material, hx: number, hz: number, N: number, h: (x: number, z: number) => number) {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++)
    for (let j = 0; j <= N; j++) {
      const x = -hx + (j * 2 * hx) / N, z = -hz + (i * 2 * hz) / N;
      pos.push(x, h(x, z), z);
    }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const a = i * (N + 1) + j;
      idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  b.add(geo, top);
  const edges: [number, number, number, number][] = [[-hx, hz, hx, hz], [hx, -hz, -hx, -hz], [-hx, -hz, -hx, hz], [hx, hz, hx, -hz]];
  for (const [x0, z0, x1, z1] of edges) {
    const sp: number[] = [], si: number[] = [];
    for (let k = 0; k <= N; k++) {
      const x = x0 + ((x1 - x0) * k) / N, z = z0 + ((z1 - z0) * k) / N;
      sp.push(x, 0, z, x, h(x, z), z);
    }
    for (let k = 0; k < N; k++) {
      const a = k * 2;
      si.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    sg.setIndex(si);
    b.add(sg, side);
  }
}
export const soilSide = (kit: Kit) => kit.M("#8a6a4c", undefined, { side: THREE.DoubleSide, roughness: 1 });
/** 받침이 땅 끝(반너비 hx)에 맞도록 keep 값 (DioramaView: R = foot × 1.18) */
export const keepFor = (hx: number): [number, number] => [hx / 1.13, hx / 1.13];

/** 띠 (길·물길): 점들을 따라 너비 w, 높이 y(x,z) */
export function ribbon(pts: [number, number][], w: number, y: (x: number, z: number) => number) {
  const pos: number[] = [], idx: number[] = [];
  pts.forEach(([x, z], i) => {
    const [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(pts.length - 1, i + 1)];
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
    const nx = (-dz / l) * (w / 2), nz = (dx / l) * (w / 2);
    pos.push(x + nx, y(x + nx, z + nz), z + nz, x - nx, y(x - nx, z - nz), z - nz);
    if (i) {
      const a = (i - 1) * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) {
    idx.reverse();
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g;
}

/** 줄 따라 오가는 케이블카 두 칸 (교행식): 줄 a→b, 처짐 sag */
export function cableCars(g: THREE.Group, kit: Kit, night: boolean, a: THREE.Vector3, c: THREE.Vector3, gap: number, sag: number, size: number, cols: string[]) {
  const wire = kit.M("#3a3d42");
  const b = new Batch();
  const at = (s: number, side: number) => new THREE.Vector3(a.x + (c.x - a.x) * s + side, a.y + (c.y - a.y) * s - Math.sin(Math.PI * s) * sag, a.z + (c.z - a.z) * s);
  for (const side of [-gap, gap])
    for (let i = 0; i < 24; i++) b.add(beam(at(i / 24, side), at((i + 1) / 24, side), size * 0.05, size * 0.05), wire);
  b.build(g);
  const cabs = cols.map((col, i) => {
    const cg = new THREE.Group();
    const cb = new Batch();
    const body = kit.M(col, undefined, { roughness: 0.35, emissive: new THREE.Color(night ? col : "#000"), emissiveIntensity: night ? 0.35 : 0 });
    const glass = kit.M("#2c3e50", undefined, { roughness: 0.15, metalness: 0.4, emissive: new THREE.Color(night ? "#ffd99a" : "#000"), emissiveIntensity: night ? 0.9 : 0 });
    cb.box(size, size * 0.55, size * 1.3, body, 0, -size * 1.6, 0);
    cb.box(size * 1.02, size * 0.32, size * 1.2, glass, 0, -size * 1.05, 0);
    cb.box(size * 0.9, size * 0.12, size * 1.2, body, 0, -size * 0.73, 0);
    cb.add(new THREE.CylinderGeometry(size * 0.04, size * 0.04, size * 0.7, 6).translate(0, -size * 0.35, 0), wire);
    cb.box(size * 0.3, size * 0.15, size * 0.8, wire, 0, -size * 0.05, 0);
    cb.build(cg);
    g.add(cg);
    return { cg, side: i ? gap : -gap, dir: i ? -1 : 1 };
  });
  return (t: number) => {
    const s0 = (1 - Math.cos(t * 0.12)) / 2;
    for (const k of cabs) k.cg.position.copy(at(k.dir > 0 ? s0 : 1 - s0, k.side));
  };
}

/** 벚나무·둥근 나무 묶음 (InstancedMesh) */
export function blossom(g: THREE.Group, pts: [number, number, number, number][], leaf: string, bark: string, night: boolean, seed: number) {
  const r = rng(seed);
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: leaf, roughness: 0.9, flatShading: true, emissive: new THREE.Color(night ? leaf : "#000"), emissiveIntensity: night ? 0.18 : 0 }), pts.length * 2);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: bark, roughness: 1 }), pts.length);
  const o = new THREE.Object3D();
  pts.forEach(([x, y, z, h], i) => {
    o.position.set(x, y, z);
    o.scale.set(h, h * 0.5, h);
    o.rotation.set(0, 0, 0);
    o.updateMatrix();
    trunk.setMatrixAt(i, o.matrix);
    for (let k = 0; k < 2; k++) {
      const s = h * (0.42 + r() * 0.12);
      o.position.set(x + (r() - 0.5) * h * 0.35, y + h * (0.62 + k * 0.12), z + (r() - 0.5) * h * 0.35);
      o.scale.set(s, s * 0.75, s);
      o.rotation.set(r(), r(), 0);
      o.updateMatrix();
      crown.setMatrixAt(i * 2 + k, o.matrix);
    }
  });
  crown.castShadow = trunk.castShadow = true;
  g.add(crown, trunk);
}

/** 산 숲 (실제 크기 나무를 빽빽이, 줄인 모형용): 바늘잎 원뿔 + 둥근 활엽 섞음 */
export function forestTrees(g: THREE.Group, n: number, hx: number, h: (x: number, z: number) => number, skip: (x: number, z: number) => boolean, size: [number, number], seed: number) {
  const r = rng(seed);
  const pts: [number, number, number, number][] = [];
  for (let i = 0; i < n * 3 && pts.length < n; i++) {
    const x = (r() * 2 - 1) * hx * 0.97, z = (r() * 2 - 1) * hx * 0.97;
    if (skip(x, z)) continue;
    pts.push([x, h(x, z), z, size[0] + r() * (size[1] - size[0])]);
  }
  const cols = ["#2f5a35", "#3a6b3a", "#4a7d3c", "#2c4f33", "#5b8a45"];
  const half = Math.ceil(pts.length / 2);
  const cone = new THREE.InstancedMesh(new THREE.ConeGeometry(0.32, 1, 7).translate(0, 0.62, 0), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), half);
  const ball = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.34, 0).translate(0, 0.6, 0), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), pts.length - half);
  const o = new THREE.Object3D();
  pts.forEach(([x, y, z, s], i) => {
    o.position.set(x, y - s * 0.05, z);
    o.rotation.set(0, r() * 6.28, 0);
    o.scale.set(s, s, s);
    o.updateMatrix();
    const mesh = i < half ? cone : ball;
    const k = i < half ? i : i - half;
    mesh.setMatrixAt(k, o.matrix);
    mesh.setColorAt(k, new THREE.Color(cols[Math.floor(r() * cols.length)]));
  });
  cone.castShadow = ball.castShadow = true;
  cone.receiveShadow = ball.receiveShadow = true;
  g.add(cone, ball);
}
/** 도시 건물 한 채 (창문 무늬) */
export function tower(b: Batch, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
  b.box(w, h, d, m, x, y, z, 0, [w / 8, h / 8]);
}
export function officeMats(kit: Kit, night: boolean) {
  const wt = windowTex({ bg: "#e4e0d8", frame: "#c8c0b0", win: "#3d4a5c", lit: night ? "#ffd27a" : undefined, cols: 3, rows: 3, ww: 0.55, wh: 0.5, seed: 21 });
  return {
    plain: kit.M("#ffffff", wt, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: wt, emissiveIntensity: 0.5 } : {}),
    glass: kit.M("#ffffff", glassTex({ glass: "#4f6f8a", glass2: "#86a7c2", mullion: "#dfe6ec", floors: 8, cols: 6, lit: night ? "#ffe2a8" : undefined, seed: 5 }), { roughness: 0.2, metalness: 0.3 }),
  };
}

// ═════════════════ 서울 ═════════════════

// ───────────────── 남산 케이블카: 회현동 아래 정거장 → 숲 비탈 → 위 정거장, 꼭대기 N서울타워 (실제 크기의 20%) ─────────────────
function namsanCable(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const SC = 0.2;
  const m = new THREE.Group();
  m.scale.setScalar(SC);
  g.add(m);
  const b = new Batch();
  const HX = 360;
  const h = (x: number, z: number) => {
    const t = smooth(-z, -210, 300);
    return Math.max(0, 165 * t * (1 - 0.3 * (x / HX) ** 2) + Math.sin(x * 0.025 + z * 0.01) * 7 * t);
  };
  terrain(b, kit.M("#5f8f45", undefined, { roughness: 1 }), soilSide(kit), HX, HX, 60, h);
  // 아래: 회현동 길·건물
  b.box(HX * 2, 0.3, 18, kit.M("#5d6166"), 0, 0, 300);
  const om = officeMats(kit, night);
  const r = rng(3);
  for (let x = -HX + 20; x < HX - 20; x += 34 + r() * 10) {
    if (Math.abs(x) < 50) continue;
    for (const z of [255, 335]) tower(b, r() < 0.5 ? om.plain : om.glass, x, 0, z, 26, 18 + r() * 40, 24);
  }
  // 아래 정거장 (유리 정면 + 승강장 지붕)
  const ly = 0, uz = -235, uy = h(0, uz);
  b.box(46, 16, 30, om.glass, 0, ly, 262);
  b.box(50, 2, 34, kit.M("#e9ecef"), 0, 16, 262);
  b.box(36, 6, 16, kit.M("#d5d9dd"), 0, 18, 248);
  // 위 정거장
  b.box(44, 3, 34, kit.m.granite, 0, uy - 3, uz);
  b.box(40, 12, 26, kit.M("#e9ecef"), 0, uy, uz - 2);
  b.box(30, 5, 14, kit.M("#d5d9dd"), 0, uy + 12, uz + 8);
  // N서울타워 (꼭대기, 콘크리트 몸 + 전망대 + 송신탑)
  const tx = 50, tz = -315, ty = h(tx, tz) - 2;
  const white = kit.M("#eef0f1", undefined, { roughness: 0.6 });
  b.add(new THREE.CylinderGeometry(18, 20, 12, 24).translate(tx, ty + 6, tz), kit.M("#cfd3d6"));
  b.add(new THREE.CylinderGeometry(4.6, 7, 125, 20).translate(tx, ty + 12 + 62.5, tz), white);
  const podGlow = { emissive: new THREE.Color(night ? "#7ec8ff" : "#000"), emissiveIntensity: night ? 1.4 : 0 };
  b.add(new THREE.CylinderGeometry(13, 10, 8, 24).translate(tx, ty + 137 + 4, tz), white);
  b.add(new THREE.CylinderGeometry(15, 14, 12, 24).translate(tx, ty + 145 + 6, tz), kit.M("#34495e", undefined, { roughness: 0.2, metalness: 0.4, ...podGlow }));
  b.add(new THREE.CylinderGeometry(11, 15, 7, 24).translate(tx, ty + 157 + 3.5, tz), white);
  b.add(new THREE.CylinderGeometry(1.2, 3, 72, 10).translate(tx, ty + 164 + 36, tz), white);
  b.add(new THREE.CylinderGeometry(0.6, 1.2, 18, 8).translate(tx, ty + 236 + 9, tz), kit.M("#c0392b", undefined, night ? { emissive: new THREE.Color("#ff4040"), emissiveIntensity: 1.5 } : {}));
  // 남산 성곽 한 줄 (능선)
  for (let x = -HX + 10; x < HX - 10; x += 6) {
    const z = -270 + Math.sin(x * 0.012) * 30;
    b.box(6.2, 5, 3, kit.m.ashlar, x, h(x, z) - 1, z, 0, [1.5, 1]);
  }
  b.build(m);
  forestTrees(m, 2600, HX, h, (x, z) => z > 225 || (Math.abs(x) < 34 && (Math.abs(z - uz) < 30 || z > 200)) || Math.hypot(x - tx, z - tz) < 30 || Math.abs(z + 270 - Math.sin(x * 0.012) * 30) < 5, [11, 19], 61);
  const cars = cableCars(m, kit, night, V(0, ly + 30, 262), V(0, uy + 15, uz), 6, 14, 7, ["#d9442f", "#f2c12e"]);
  addLights(m, night, [[0, 40, 300, 0, 0, 262], [tx + 60, ty + 40, tz + 60, tx, ty + 140, tz]], "#ffd39a", 3);
  const gs = (x: number, z: number) => h(x / SC, z / SC) * SC;
  return {
    group: g,
    mini: SC,
    keep: keepFor(HX * SC),
    ground: gs,
    noTree: () => true,
    walk: [[-60 * SC, 290 * SC, 60 * SC, 310 * SC, 0.3 * SC], [-16 * SC, (uz + 18) * SC, 16 * SC, (uz + 26) * SC, 0]],
    cam: { yaw: 0.55, lift: 0.7 },
    update: cars,
  };
}

// ───────────────── 세빛섬: 한강 위 떠 있는 꽃잎 모양 유리 섬 셋 + 예빛섬, 뒤로 반포대교·잠수교 ─────────────────
/** 세빛섬 유리 띠 무늬 (세로 살 + 가운데 가로줄) */
function sebitMullTex() {
  return ctex(256, 64, (x, w, h) => {
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#c9d6d6"; for (let i = 0; i < w; i += 16) x.fillRect(i, 0, 2, h);
    x.fillStyle = "#e8eeee"; x.fillRect(0, h * 0.48, w, 2);
  });
}

function sebitseom(night: boolean): DioModel {
  const kit = makeKit(night);
  const mull = sebitMullTex();
  const glows = ["#4e9c95", "#5aa7a0", "#6fb1ad"].map((c) => new THREE.MeshStandardMaterial({ color: c, map: mull, roughness: 0.08, metalness: 0.55, transparent: true, opacity: 0.93, emissive: new THREE.Color("#000"), emissiveIntensity: 0 }));
  const { group, ready } = lmGroup("sebitseom", night, [-200, -99.8, 200, 64, 27], sebitseomOld, (g) => {
    const b = new Batch();
    const sm = stoneMats(kit, night);
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
    // 반포한강공원 둔치 (앞)
    b.box(400, 1.2, 140, sm.grass, 0, 0, 132);
    b.box(400, 0.06, 7, kit.M("#cfc8bb"), 0, 1.2, 72);
    b.box(400, 1.0, 4, kit.m.granite, 0, 0, 63);
    b.build(g);
    addLights(g, night, [[0, 20, 60, -38, 10, -4], [40, 20, 60, 30, 8, 0]], "#bcd8ff", 1.2);
  }, { GB_isl1: glows[0], GB_isl2: glows[1], GB_isl3: glows[2] });
  return {
    group,
    ready,
    clip: true,
    keep: [72, 50],
    noTree: (_x, z) => z < 66,
    ground: (_x, z) => (z > 62 ? 1.2 : 0.25),
    walk: [[-90, 69, 90, 76, 0], [-6, 20, -2, 62, 2.1]],
    update: night
      ? (t) => glows.forEach((gm, i) => {
          gm.emissive.setHSL((t * 0.04 + i * 0.33) % 1, 0.75, 0.5);
          gm.emissiveIntensity = 0.9;
        })
      : undefined,
  };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function sebitseomOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
  // 반포한강공원 둔치 (앞)
  b.box(400, 1.2, 140, sm.grass, 0, 0, 132);
  b.box(400, 0.06, 7, kit.M("#cfc8bb"), 0, 1.2, 72);
  b.box(400, 1.0, 4, kit.m.granite, 0, 0, 63);
  // 반포대교(위) + 잠수교(아래)
  const deck = kit.M("#d5d9dd", undefined, { roughness: 0.7 });
  b.box(400, 2.2, 26, deck, 0, 16, -88);
  b.box(400, 1.0, 1.2, kit.M("#9aa4ad"), 0, 18.2, -75.4);
  b.box(400, 1.4, 18, kit.M("#c9ccc6"), 0, 3.2, -88);
  for (let x = -180; x <= 180; x += 45) {
    b.box(5, 16, 12, kit.M("#bfc3c6"), x, 0, -88);
  }
  // 섬 셋 (사진 대조): 큰 섬(가빛)은 층마다 둥글게 휜 청록 유리 띠가 어긋나게 쌓인 모양, 가운데(채빛)는 낮은 2층,
  // 작은 섬(솔빛)은 낮은 유리 위로 흰 강철 그물 껍질이 둥글게 덮음. [x, z, 반지름, 납작, 돌림, 층들 [반지름 배수, 층 높이, x 어긋남]]
  const mull = sebitMullTex();
  const pont = kit.M("#f4f5f6", undefined, { roughness: 0.5 });
  const slabM = kit.M("#eef1f2", undefined, { roughness: 0.4 });
  const glows: THREE.MeshStandardMaterial[] = [];
  const isl: [number, number, number, number, number, [number, number, number][]][] = [
    [-38, -4, 24, 0.46, 0.12, [[0.96, 5.6, 0], [1.0, 5.4, 2.5], [0.88, 5.2, 5], [0.62, 4.6, 7.5]]],
    [14, -16, 15, 0.6, -0.2, [[0.95, 5.0, 0], [0.98, 4.6, -1.2], [0.7, 4.0, -2.4]]],
    [50, 14, 11, 0.8, 0.5, [[0.9, 5.0, 0]]],
  ];
  isl.forEach(([x, z, R, fl, ry, lv], i) => {
    const gm = new THREE.MeshStandardMaterial({ color: ["#4e9c95", "#5aa7a0", "#6fb1ad"][i], map: mull.clone(), roughness: 0.08, metalness: 0.55, transparent: true, opacity: 0.93, emissive: new THREE.Color("#000"), emissiveIntensity: 0 });
    gm.map!.repeat.set(Math.round((2 * Math.PI * R) / 4), 1);
    gm.map!.needsUpdate = true;
    glows.push(gm);
    const put = (geo: THREE.BufferGeometry, ox: number, y: number) => geo.scale(1, 1, fl).translate(ox, y, 0).rotateY(ry).translate(x, 0, z);
    b.add(put(new THREE.CylinderGeometry(R * 1.08, R * 1.02, 2.2, 40), 0, 1.1), pont); // 부유체
    let y = 2.2;
    lv.forEach(([k, h, ox], j) => {
      const r0 = R * k, r1 = R * (lv[j + 1]?.[0] ?? k * 0.8);
      // 아래가 살짝 좁고 위로 부푼 둥근 유리 띠
      const band = lathe([[0, r0 * 0.94], [h * 0.5, r0], [h, r0 * 0.97]], 40);
      b.add(put(band, ox, y), gm);
      // 층 사이 흰 슬래브 끝 (위층 바닥이 아래층보다 조금 나오거나 들어감)
      b.add(put(new THREE.CylinderGeometry(Math.max(r0, r1) * 1.02, Math.max(r0, r1) * 1.02, 0.45, 40), ox, y + h + 0.22), slabM);
      y += h + 0.45;
    });
    if (i === 2) {
      // 솔빛: 흰 강철 그물 껍질 (위도·경도 줄)
      const shell = kit.M("#f7f7f4", undefined, { roughness: 0.35, metalness: 0.3 });
      const rx = R * 1.05, rz = R * 1.05 * fl, H = 15;
      const P = (u: number, v: number) => {
        const lx = Math.cos(u) * rx * Math.cos(v), lz = Math.sin(u) * rz * Math.cos(v);
        return V(x + lx * Math.cos(ry) + lz * Math.sin(ry), 2.2 + Math.sin(v) * H, z - lx * Math.sin(ry) + lz * Math.cos(ry));
      };
      for (let k = 0; k < 14; k++) {
        const u = (k / 14) * Math.PI * 2;
        for (let j = 0; j < 5; j++) b.add(beam(P(u, (j / 5) * 1.35), P(u, ((j + 1) / 5) * 1.35), 0.35, 0.35), shell);
        for (const v of [0.35, 0.7, 1.05]) b.add(beam(P(u, v), P(u + Math.PI / 7, v), 0.3, 0.3), shell);
        b.add(beam(P(u, 0.35), P(u + Math.PI / 7, 0.7), 0.22, 0.22), shell);
        b.add(beam(P(u + Math.PI / 7, 0.35), P(u, 0.7), 0.22, 0.22), shell);
      }
    }
    // 옥상 난간 (흰 줄)
    b.add(put(new THREE.TorusGeometry(R * lv[lv.length - 1][0] * 0.9, 0.12, 4, 40).rotateX(Math.PI / 2), lv[lv.length - 1][2], y + 1.0), slabM);
  });
  // 예빛섬 (작은 둥근 섬) + 섬 잇는 다리 + 둔치로 가는 다리
  b.add(new THREE.CylinderGeometry(8, 8, 2, 24).translate(-4, 1, 34), pont);
  b.add(new THREE.SphereGeometry(6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(-4, 2, 34), new THREE.MeshStandardMaterial({ color: "#e9eef2", roughness: 0.2, metalness: 0.3 }));
  const br = kit.M("#e6e9ec");
  for (const [a, c] of [[V(-38, 2, -4), V(14, 2, -16)], [V(14, 2, -16), V(50, 2, 14)], [V(-38, 2, -4), V(-4, 2, 34)], [V(-4, 2, 34), V(-4, 2, 64)], [V(50, 2, 14), V(50, 2, 64)]] as const) b.add(beam(a, c, 3, 0.5), br);
  b.build(g);
  addLights(g, night, [[0, 20, 60, -38, 10, -4], [40, 20, 60, 30, 8, 0]], "#bcd8ff", 1.2);
  return {
    group: g,
    clip: true,
    keep: [72, 50],
    noTree: (_x, z) => z < 66,
    ground: (_x, z) => (z > 62 ? 1.2 : 0.25),
    walk: [[-90, 69, 90, 76, 0], [-6, 20, -2, 62, 2.1]],
    update: night
      ? (t) => glows.forEach((gm, i) => {
          gm.emissive.setHSL((t * 0.04 + i * 0.33) % 1, 0.75, 0.5);
          gm.emissiveIntensity = 0.9;
        })
      : undefined,
  };
}

// ───────────────── 동관왕묘: 외삼문 → 내삼문 → 앞뒤 두 채가 붙은 정전(벽돌 옆벽), 흙돌담 ─────────────────
function dongmyo(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const grayBrick = kit.M("#ffffff", ctex(256, 128, (x, w, h) => {
    x.fillStyle = "#5f5b57";
    x.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 9; c++) {
        const l = 108 + ((r * 7 + c * 13) % 5) * 6;
        x.fillStyle = `rgb(${l},${l - 3},${l - 6})`;
        x.fillRect(c * 30 + (r % 2) * 15 - 15, r * 16 + 1, 28, 14);
      }
  }), { roughness: 0.95 });
  b.box(60, 0.12, 74, kit.M("#c9bfae", undefined, { roughness: 1 }), 0, 0, 2);
  // 정전: 뒤 본채(5칸) + 앞 전실(5칸, 앞이 트임), 두 지붕 사이를 이음
  b.box(22, 1.3, 26, kit.m.granite, 0, 0, -10, 0, [6, 0.6]);
  b.box(8, 1.3, 3, kit.m.granite, 0, 0, 4.5);
  const rear = templeHall(kit, b, { xw: [3.2, 3.6, 4.2, 3.6, 3.2], zw: [3.4, 3.4], z: -16, y: 1.3, colH: 4.4, roofH: 3.6, over: 1.6, type: "gable", bracket: 0.9, front: "door" });
  templeHall(kit, b, { xw: [3.2, 3.6, 4.2, 3.6, 3.2], zw: [3, 3], z: -3, y: 1.3, colH: 4.0, roofH: 3.2, over: 1.6, type: "gable", bracket: 0.8, front: "open", sides: "open" });
  b.box(13, 1.2, 7, kit.m.tile, 0, rear.eave - 0.4, -9.5);
  // 벽돌 옆벽·뒷벽 (중국식 사당처럼 두껍게)
  for (const sx of [-1, 1]) b.box(1.2, 5.8, 21, grayBrick, sx * 10.2, 1.3, -10, 0, [4, 1.2]);
  b.box(21.6, 5.8, 1.2, grayBrick, 0, 1.3, -20.4, 0, [4, 1.2]);
  sign(g, "東廟", false, 3.6, 0, 7.6, 0.4);
  // 마당 돌길 + 향로 + 큰 나무
  b.box(4, 0.16, 30, kit.m.paving, 0, 0, 20);
  b.add(new THREE.CylinderGeometry(0.7, 0.5, 1.0, 8).translate(0, 0.9, 8), sm.bronze);
  b.box(1.4, 0.4, 1.4, kit.m.granite, 0, 0, 8);
  for (const [x, z, s] of [[-17, 8, 3], [17, 10, 5], [-18, 26, 7], [18, 28, 9]] as const) bigTree(b, sm.bark, sm.leaf, x, z, 11, 7, s);
  // 내삼문·외삼문 (3칸 맞배)
  for (const [z, w] of [[14, [2.8, 3.4, 2.8]], [32, [3, 3.6, 3]]] as const) templeHall(kit, b, { xw: [...w], zw: [2.2, 2.2], z, y: 0.5, colH: 3.4, roofH: 2.6, over: 1.2, type: "gable", bracket: 0.5, front: "door", sides: "wall", plat: 0.5 });
  sign(g, "顯靈昭德王廟", false, 3.4, 0, 6.2, 34.6);
  // 흙돌담
  const wall = (a: THREE.Vector3, c: THREE.Vector3) => tiledWall(kit, b, a, c, 2.6, 0.8, sm.white);
  wall(V(-26, 0, -26), V(26, 0, -26));
  wall(V(-26, 0, -26), V(-26, 0, 32));
  wall(V(26, 0, -26), V(26, 0, 32));
  wall(V(-26, 0, 32), V(-5.5, 0, 32));
  wall(V(5.5, 0, 32), V(26, 0, 32));
  wall(V(-24, 0, 14), V(-5, 0, 14));
  wall(V(5, 0, 14), V(24, 0, 14));
  b.build(g);
  addLights(g, night, [[0, 3, 12, 0, 4, -6], [0, 2, 40, 0, 4, 32]], "#ffc27a", 1);
  return { group: g, keep: [28, 35], walk: [[-2, 16, 2, 30, 0.12], [-12, 0, 12, 12, 0.12]], path: 6 };
}

// ───────────────── 낙산공원·한양도성: 능선 따라 굽이치는 성곽(여장) + 성안 길 + 이화마을 비탈 집 + 낙산정 ─────────────────
function naksan(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const HX = 80;
  const zr = (x: number) => Math.sin(x * 0.035) * 9 - 4;
  const h = (x: number, z: number) => 3 + 26 * Math.exp(-(((z - zr(x)) / 44) ** 2)) + x * 0.06 + (z > 0 ? 0 : 6 * smooth(-z, 0, 60));
  terrain(b, sm.grass, soilSide(kit), HX, HX, 56, h);
  // 성벽: 바깥(앞)으로 높은 돌 벽 + 위 여장, 밤엔 따뜻한 조명을 받음
  const ash = (kit.m.ashlar as THREE.MeshStandardMaterial).clone();
  if (night) {
    ash.emissive = new THREE.Color("#ffb45e");
    ash.emissiveMap = ash.map;
    ash.emissiveIntensity = 0.55;
  }
  const lampM = kit.M("#fff2c8", undefined, night ? { emissive: new THREE.Color("#ffcf7a"), emissiveIntensity: 2 } : {});
  for (let x = -HX + 2; x < HX - 2; x += 3) {
    const z0 = zr(x) + 2, z1 = zr(x + 3) + 2;
    const y0 = h(x + 1.5, (z0 + z1) / 2 - 1.5);
    const ry = Math.atan2(-(z1 - z0), 3);
    b.box(3.15, 6.4, 3.4, ash, x + 1.5, y0 - 2.2, (z0 + z1) / 2, ry, [1, 2]);
    b.box(2.5, 1.5, 0.9, ash, x + 1.5, y0 + 4.2, (z0 + z1) / 2 + 1.25, ry, [0.8, 0.5]);
    b.box(3.1, 0.25, 1.1, kit.m.stoneLight, x + 1.5, y0 + 4.2, (z0 + z1) / 2 + 1.25, ry);
    if (Math.round(x) % 12 === 0) b.box(0.5, 0.4, 0.5, lampM, x + 1.5, h(x + 1.5, (z0 + z1) / 2 + 7) - 0.1, (z0 + z1) / 2 + 6);
  }
  // 암문 (작은 홍예 문 어둠)
  b.box(2.6, 3.2, 3.6, kit.m.dark, -20, h(-20, zr(-20) + 2) - 2.2 + 0.2, zr(-20) + 2.05);
  // 성안 산책길
  const path: [number, number][] = [];
  for (let x = -HX + 2; x <= HX - 2; x += 4) path.push([x, zr(x) - 4]);
  b.add(ribbon(path, 3, (x, z) => h(x, z) + 0.12), kit.m.paving);
  // 이화마을: 바깥 비탈의 작은 집 (색 지붕·계단)
  const r = rng(12);
  const roofs = ["#3b6ea8", "#2f8f6a", "#c0563f", "#e0b23c", "#7d6aa8", "#e8e2d6"];
  const walls = ["#f1ebe0", "#e9e3f2", "#e3f1ea", "#f6e6d8"];
  for (let z = 24; z < 76; z += 9)
    for (let x = -72; x < 74; x += 10 + r() * 3) {
      if (r() < 0.15) continue;
      const zz = z + (r() - 0.5) * 3;
      const y = h(x, zz + 3) - 0.4;
      const hh = 3 + r() * 3.5 + (h(x, zz - 3) - h(x, zz + 3));
      b.box(7, hh, 6.5, kit.M(walls[Math.floor(r() * 4)]), x, y, zz, 0, [2, 1]);
      b.box(7.4, 0.35, 6.9, kit.M(roofs[Math.floor(r() * roofs.length)]), x, y + hh, zz);
      if (r() < 0.3) b.add(new THREE.CylinderGeometry(0.7, 0.7, 1.2, 10).translate(x + 2, y + hh + 0.9, zz - 1.5), kit.M("#3c82c4"));
    }
  // 낙산정
  const px = 46, pz = zr(46) - 16;
  placed(g, (bb) => rectPavilion(kit, bb, { xw: [2.4, 2.4], zw: [2.4], floorY: 0.7, colH: 2.6, roofH: 2.4, over: 1.2 }), px, h(px, pz), pz);
  b.build(g);
  addLights(g, night, [[-40, 40, 50, -30, 20, 0], [30, 40, 50, 30, 24, 0]], "#ffc07a", 1.6);
  return {
    group: g,
    keep: keepFor(HX),
    forest: true,
    ground: h,
    noTree: (x, z) => z > 18 || Math.abs(z - zr(x)) < 9 || Math.hypot(x - px, z - pz) < 6,
    walk: [[-60, zr(0) - 5.5, 60, zr(0) - 2.5, 0]],
    cam: { yaw: 0.35, lift: 0.8 },
  };
}

/** 팔각·다각 정자 (가운데 원점) — 중층이면 아래 지붕 하나 더 */
export function polyPavilion(kit: Kit, b: Batch, n: number, R: number, floorY: number, colH: number, roofH: number, double: boolean) {
  const { m } = kit;
  b.add(new THREE.CylinderGeometry(R + 1.2, R + 1.4, floorY, n).translate(0, floorY / 2, 0), m.ashlar);
  const P = (i: number, r = R) => [r * Math.sin((i * Math.PI * 2) / n), r * Math.cos((i * Math.PI * 2) / n)] as const;
  for (let i = 0; i < n; i++) {
    const [x, z] = P(i);
    b.add(new THREE.CylinderGeometry(0.22, 0.26, colH, 10).translate(x, floorY + colH / 2, z), m.column);
    const [x2, z2] = P(i + 1);
    const len = Math.hypot(x2 - x, z2 - z), ry = Math.atan2(-(z2 - z), x2 - x);
    b.box(len, 0.4, 0.25, m.band, (x + x2) / 2, floorY + colH - 0.4, (z + z2) / 2, ry);
  }
  let top = floorY + colH;
  const cone = (y: number, Rm: number, H: number, rIn: number) => {
    const pts: [number, number][] = [];
    for (let k = 0; k <= 10; k++) {
      const s = 1 - k / 10;
      pts.push([y + H * (1 - s) * (1 - s), rIn + (Rm - rIn) * s]);
    }
    b.add(lathe(pts, n), m.tile);
    b.add(new THREE.CylinderGeometry(Rm - 0.2, Rm - 0.6, 0.3, n).translate(0, y - 0.1, 0), m.soffit);
  };
  if (double) {
    cone(top + 0.1, R + 1.6, roofH * 0.45, R * 0.55);
    b.add(new THREE.CylinderGeometry(R * 0.62, R * 0.62, colH * 0.55, n).translate(0, top + colH * 0.27, 0), m.lattice);
    top += colH * 0.55;
  }
  cone(top + 0.15, R + (double ? 0.9 : 1.4), roofH, 0.01);
  b.add(new THREE.SphereGeometry(0.3, 8, 6).translate(0, top + roofH + 0.4, 0), m.ridgeCap);
  return top + roofH;
}

// ───────────────── 탑골공원: 유리 보호각 속 원각사지 십층석탑 + 팔각정 + 삼일문 + 원각사비 ─────────────────
function tapgol(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  // 원각사지 십층석탑 (사진 대조): 오래되어 잿빛 갈색이 된 대리석, 층마다 목조 건물을 본뜬 기와지붕·공포·모서리 기둥, 면마다 부조
  const relief = ctex(128, 128, (x, w, h) => {
    x.fillStyle = "#a59b8c"; x.fillRect(0, 0, w, h);
    let sd = 7;
    const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 900; i++) { const l = 120 + r() * 70; x.fillStyle = `rgba(${l},${l - 8},${l - 18},0.5)`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
    x.strokeStyle = "rgba(60,52,44,0.55)"; x.lineWidth = 2;
    x.strokeRect(10, 8, w - 20, h - 16); // 면 테두리
    for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse(w * (0.3 + k * 0.2), h * 0.42, 9, 16, 0, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(w * (0.3 + k * 0.2), h * 0.22, 6, 0, Math.PI * 2); x.stroke(); } // 불보살 부조
    x.fillStyle = "rgba(70,62,50,0.35)"; x.fillRect(0, h - 10, w, 10);
  });
  const marble = kit.M("#a89d8b", relief, { roughness: 0.85 });
  const marbleP = kit.M("#857b6d", undefined, { roughness: 0.85 });
  const bracketM = kit.M("#8a8173", undefined, { roughness: 0.9 });
  b.box(66, 0.12, 74, kit.m.paving, 0, 0, 0, 0, [8, 8]);
  // 亞자 기단 3층 + 亞자 탑신 3층 + 네모 탑신 7층 (약 12m)
  const PZ = -14;
  let y = 0.12;
  const cross = (w: number, hh: number, k = 0.62, m: THREE.Material = marble) => {
    b.box(w, hh, w * k, m, 0, y, PZ, 0, [w / 1.2, 1]);
    b.box(w * k, hh, w, m, 0, y, PZ, 0, [w / 1.2, 1]);
  };
  // 처마 지붕 한 겹 (사진 대조): 공포 띠(그늘진 홈) → 두꺼운 처마 판(아래가 어두운 그늘) → 기와 경사 + 추녀 끝 들림 + 기왓골 줄
  const tileT = ctex(64, 64, (x, w, h) => {
    x.fillStyle = "#5a544b"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#3f3a33"; for (let i = 0; i < w; i += 8) x.fillRect(i, 0, 3, h);
  });
  const tileM = kit.M("#ffffff", tileT, { roughness: 0.85 });
  const shadowM = kit.M("#3d3832", undefined, { roughness: 1 });
  const eave = (w: number, cr: boolean) => {
    const one = (sx: number, sz: number) => {
      b.box(sx * 0.9, 0.18, sz * 0.9, shadowM, 0, y, PZ); // 공포 홈 (그늘)
      b.box(sx * 1.02, 0.06, sz * 1.02, bracketM, 0, y + 0.18, PZ); // 창방
      // 처마 판: 바깥으로 크게 내밀고 모서리를 들어 올림
      const ev = new THREE.BoxGeometry(sx * 1.5, 0.12, sz * 1.5);
      const pe = ev.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pe.count; i++) if (Math.abs(pe.getX(i)) > sx * 0.6 && Math.abs(pe.getZ(i)) > sz * 0.6) pe.setY(i, pe.getY(i) + 0.22);
      ev.computeVertexNormals();
      b.add(ev.translate(0, y + 0.3, PZ), shadowM);
      const rg = new THREE.BoxGeometry(sx * 1.5, 0.3, sz * 1.5);
      const pp = rg.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pp.count; i++) {
        const px = pp.getX(i), pz = pp.getZ(i), top = pp.getY(i) > 0;
        if (top) { pp.setX(i, px * 0.5); pp.setZ(i, pz * 0.5); }
        else if (Math.abs(px) > sx * 0.6 && Math.abs(pz) > sz * 0.6) pp.setY(i, pp.getY(i) + 0.22); // 추녀 끝 들림
      }
      rg.computeVertexNormals();
      scaleUV(rg, sx * 1.2, 1);
      b.add(rg.translate(0, y + 0.36 + 0.15, PZ), tileM);
    };
    if (cr) { one(w, w * 0.62); one(w * 0.62, w); } else one(w, w);
    y += 0.64;
  };
  for (let i = 0; i < 3; i++) {
    cross(4.6 - i * 0.5, 0.52, 0.62, i === 0 ? marbleP : marble);
    y += 0.52;
    cross(4.9 - i * 0.5, 0.14, 0.62, marbleP);
    y += 0.14;
  }
  for (let i = 0; i < 10; i++) {
    const w = i < 3 ? 2.9 - i * 0.12 : 2.3 - (i - 3) * 0.1;
    const hh = i < 3 ? 0.66 : 0.42;
    if (i < 3) cross(w, hh, 0.66);
    else b.box(w, hh, w, marble, 0, y, PZ, 0, [1.6, 1]);
    // 모서리 기둥
    const cs = i < 3 ? [[w / 2, w * 0.33], [w * 0.33, w / 2]] : [[w / 2, w / 2]];
    for (const [cx, cz] of cs) for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.12, hh, 0.12, marbleP, sx * cx, y, PZ + sz * cz);
    y += hh;
    eave(w, i < 3);
  }
  // 상륜 (보주·보륜)
  b.add(lathe([[0, 0.42], [0.25, 0.42], [0.3, 0.3], [0.55, 0.34], [0.7, 0.22], [0.95, 0.26], [1.1, 0.12], [1.35, 0.16], [1.55, 0.01]], 10).translate(0, y, PZ), marbleP);
  y += 1.55;
  // 유리 보호각 (사진 대조): 탑보다 훨씬 높은 네모 유리 상자, 1.5m 유리판 격자 + 거미 고정쇠, 모서리 철골 기둥, 위는 격자 천창
  const paneT = ctex(128, 128, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.fillStyle = "rgba(200,225,235,0.18)"; x.fillRect(0, 0, w, h);
    x.fillStyle = "rgba(90,100,108,0.9)"; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, h);
    x.fillStyle = "rgba(60,66,72,1)"; for (const [px, py] of [[0, 0]]) x.fillRect(px - 6, py - 6, 12, 12);
  });
  const glass = new THREE.MeshStandardMaterial({ map: paneT, transparent: true, roughness: 0.05, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide });
  const steel = kit.M("#6c757c", undefined, { metalness: 0.55, roughness: 0.4 });
  const GH = y + 4.2, GW = 10;
  for (const [cx, cz, ry] of [[0, PZ + GW / 2, 0], [0, PZ - GW / 2, Math.PI], [GW / 2, PZ, Math.PI / 2], [-GW / 2, PZ, -Math.PI / 2]] as const) {
    const pl = new THREE.PlaneGeometry(GW, GH);
    scaleUV(pl, GW / 2.5, GH / 1.8);
    b.add(pl.rotateY(ry).translate(cx, 0.12 + GH / 2, cz), glass);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.5, GH, 0.5, steel, (sx * GW) / 2, 0.12, PZ + (sz * GW) / 2);
  for (let k = 1; k < 4; k++) b.box(GW, 0.08, 0.6, steel, 0, (GH * k) / 4, PZ + GW / 2 + 0.3); // 가로 버팀 (안쪽 철골 보)
  for (let k = -2; k <= 2; k++) { b.box(GW, 0.35, 0.18, steel, 0, GH + 0.12, PZ + k * 2.2); b.box(0.18, 0.35, GW, steel, k * 2.2, GH + 0.12, PZ); }
  const sky = new THREE.PlaneGeometry(GW, GW).rotateX(-Math.PI / 2);
  scaleUV(sky, GW / 2.5, GW / 2.5);
  b.add(sky.translate(0, GH + 0.3, PZ), glass);
  for (const sz of [-1, 1]) { b.box(GW + 0.6, 0.6, 0.4, steel, 0, GH, PZ + (sz * GW) / 2); b.box(0.4, 0.6, GW + 0.6, steel, (sz * GW) / 2, GH, PZ); }
  // 팔각정 (중층)
  placed(g, (bb) => polyPavilion(kit, bb, 8, 4.2, 1.1, 3.4, 3.2, true), 0, 0, 10);
  // 삼일문
  templeHall(kit, b, { xw: [2.8, 3.4, 2.8], zw: [2.2, 2.2], z: 33, y: 0.12, colH: 3.4, roofH: 2.6, over: 1.2, type: "gable", bracket: 0.55, front: "door", plat: 0.4 });
  sign(g, "三一門", false, 2.6, 0, 5.6, 35.4);
  // 원각사비 (거북 받침 + 비석 + 이수)
  const tx = -17, tz = -12;
  rock(b, kit.m.granite, tx, 0.6, tz, 1.4, 0.7, 2.0, 41);
  b.add(new THREE.SphereGeometry(0.5, 10, 8).scale(1, 0.8, 1.3).translate(tx, 0.8, tz + 2.2), kit.m.granite);
  b.box(1.5, 3.4, 0.4, marble, tx, 1.1, tz);
  b.box(1.9, 0.9, 0.6, marble, tx, 4.5, tz);
  // 담·나무·벤치
  for (const [a, c] of [[V(-31, 0, -35), V(31, 0, -35)], [V(-31, 0, -35), V(-31, 0, 33)], [V(31, 0, -35), V(31, 0, 33)], [V(-31, 0, 33), V(-6, 0, 33)], [V(6, 0, 33), V(31, 0, 33)]] as const) tiledWall(kit, b, a, c, 2.2, 0.6, kit.m.brick);
  for (const [x, z, s] of [[-22, 14, 1], [22, 14, 2], [-24, -28, 3], [22, -26, 4], [20, 0, 5]] as const) bigTree(b, sm.bark, sm.leaf, x, z, 10, 6.5, s);
  for (const x of [-12, 12]) for (const z of [0, 20]) b.box(3, 0.45, 0.8, kit.m.wood, x, 0.12, z);
  b.build(g);
  addLights(g, night, [[0, 2, -4, 0, 8, PZ], [0, 2, 22, 0, 4, 10]], "#ffe3b0", 1.2);
  return { group: g, keep: [33, 37], walk: [[-22, -4, 22, 28, 0.12]], path: 8 };
}

// ───────────────── 올림픽공원 나홀로나무: 몽촌토성 잔디 언덕 꼭대기 한 그루 + 목책 + 해자 ─────────────────
function olympicPark(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const HX = 85;
  const TX = -6, TZ = -8;
  const h = (x: number, z: number) => Math.max(0.6, 2 + 11 * Math.exp(-((x - TX) ** 2 + (z - TZ) ** 2) / 1100) + 3 * Math.sin(x * 0.05) * Math.cos(z * 0.045) + 5 * smooth(-z, 30, 85) - 2.4 * Math.exp(-(((z - 50 - Math.sin(x * 0.04) * 6) / 6) ** 2)));
  terrain(b, kit.M("#8cc063", undefined, { roughness: 1 }), soilSide(kit), HX, HX, 64, h);
  // 해자 (언덕 앞 굽은 물길)
  const moat: [number, number][] = [];
  for (let x = -HX; x <= HX; x += 4) moat.push([x, 50 + Math.sin(x * 0.04) * 6]);
  g.add(new THREE.Mesh(ribbon(moat, 9, () => 1.0), water(night)));
  // 목책 (토성 위 나무 울타리)
  const fence: [number, number][] = [];
  for (let a = -0.9; a <= 0.9; a += 0.03) fence.push([TX + Math.sin(a) * 46, TZ + 30 - Math.cos(a) * 8 + Math.abs(a) * 12]);
  const wood = kit.M("#7a5a3a", undefined, { roughness: 1 });
  for (const [x, z] of fence) b.add(new THREE.CylinderGeometry(0.16, 0.18, 2.6, 6).translate(x, h(x, z) + 1.0, z), wood);
  for (let i = 0; i < fence.length - 1; i++) {
    const [x0, z0] = fence[i], [x1, z1] = fence[i + 1];
    b.add(beam(V(x0, h(x0, z0) + 1.8, z0), V(x1, h(x1, z1) + 1.8, z1), 0.12, 0.12), wood);
  }
  // 산책길
  const path: [number, number][] = [];
  for (let x = -HX; x <= HX; x += 4) path.push([x, 30 + Math.sin(x * 0.03) * 10]);
  b.add(ribbon(path, 3.4, (x, z) => h(x, z) + 0.1), kit.M("#d9cdb4", undefined, { roughness: 1 }));
  // 나홀로나무 (둥글고 큰 향나무 한 그루)
  const ty = h(TX, TZ);
  b.add(new THREE.CylinderGeometry(0.6, 1.1, 9, 8).translate(TX, ty + 4.5, TZ), sm.bark);
  const lone = kit.M("#3f7d3a", undefined, { roughness: 0.95, flatShading: true });
  const r = rng(77);
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, d = r() * 3.2;
    const s = 4.4 + r() * 2;
    b.add(new THREE.IcosahedronGeometry(1, 1).scale(s, s * 0.85, s).translate(TX + Math.cos(a) * d * 1.3, ty + 11 + r() * 6, TZ + Math.sin(a) * d * 1.3), lone);
  }
  b.build(g);
  addLights(g, night, [[TX + 20, ty + 10, TZ + 30, TX, ty + 8, TZ]], "#ffe3b0", 1.4);
  return {
    group: g,
    keep: keepFor(HX),
    forest: true,
    ground: h,
    noTree: (x, z) => Math.hypot(x - TX, z - TZ) < 74 || Math.abs(z - 50 - Math.sin(x * 0.04) * 6) < 8,
    walk: [[-60, 26, 60, 32, 0], [-14, -2, 6, 14, 0]],
    cam: { yaw: 0.25, lift: 0.5, dist: 0.8 },
  };
}

// ───────────────── 청계광장·광통교: 광장 끝 두 단 폭포에서 시작하는 물길, 징검다리, 돌다리, 소용돌이 조형물 ─────────────────
function cheonggye(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const E = 68, S = 5, CW = 12, PZ = -36;
  // 길 높이 땅 (양옆 + 광장) — 물길은 바닥이 낮음
  for (const sx of [-1, 1]) {
    b.box(E - CW, S, E * 2, kit.m.granite, sx * (CW + (E - CW) / 2), 0, 0, 0, [8, 1]);
    b.box(E - CW - 0.2, 0.1, E * 2 - 0.2, kit.M("#5d6166"), sx * (CW + (E - CW) / 2 + 5), S, 0);
    b.box(9, 0.14, E * 2, kit.m.paving, sx * (CW + 4.5), S, 0, 0, [2, 20]);
  }
  b.box(CW * 2, S, E + PZ, kit.m.granite, 0, 0, (-E + PZ) / 2, 0, [3, 1]);
  b.box(CW * 2 + 18, 0.14, E + PZ, kit.m.paving, 0, S, (-E + PZ) / 2, 0, [4, 4]);
  // 물가 산책 길 + 물
  for (const sx of [-1, 1]) b.box(4, 0.8, E - PZ, kit.m.paving, sx * (CW - 2), 0, (E + PZ) / 2, 0, [1, 10]);
  b.box(CW * 2 - 8, 0.45, E - PZ, water(night), 0, 0, (E + PZ) / 2);
  // 두 단 폭포 (광장 끝 벽에서 떨어지는 흰 물)
  const fall = kit.M("#eaf6ff", undefined, { transparent: true, opacity: 0.75, roughness: 0.2, emissive: new THREE.Color(night ? "#6fb6ff" : "#000"), emissiveIntensity: night ? 0.8 : 0 });
  b.box(12, 2.4, 0.4, fall, 0, 2.6, PZ + 0.3);
  b.box(14, 0.4, 2.4, kit.m.stoneLight, 0, 2.2, PZ + 1.2);
  b.box(14, 2.2, 0.4, fall, 0, 0.3, PZ + 2.5);
  // 징검다리
  for (let i = 0; i < 6; i++) b.box(1.3, 0.7, 1.0, kit.m.stoneLight, -6.5 + i * 2.6, 0, 6);
  // 광통교 (돌기둥 위 넓은 돌판 + 난간)
  const BZ = 36;
  for (const x of [-5, 0, 5]) b.box(1.6, S - 0.8, 6, kit.m.stoneLight, x, 0, BZ);
  b.box(CW * 2 + 2, 0.8, 8, kit.m.stoneLight, 0, S - 0.8, BZ);
  for (const sz of [-1, 1]) {
    for (let x = -CW; x <= CW; x += 3) b.box(0.4, 1.0, 0.4, kit.m.stoneLight, x, S, BZ + sz * 3.8);
    b.box(CW * 2, 0.25, 0.3, kit.m.stoneLight, 0, S + 0.75, BZ + sz * 3.8);
  }
  // 소용돌이 조형물 '스프링' (사진 대조): 높이 약 20m, 넓은 띠가 촘촘히 감겨 속이 찬 원뿔처럼 보이는 다슬기 모양,
  // 바깥은 파랑, 띠 안쪽은 빨강, 아래에서 띠가 풀려 두 고리를 만듦
  {
    const SX = 0, SZ = -50, H = 20, turns = 15, segs = 15 * 24;
    const ribbon = (dr: number) => {
      const pos: number[] = [], idx: number[] = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs, a = t * turns * Math.PI * 2;
        const r = 3.3 * (1 - t) ** 0.9 + 0.15 + dr;
        const y = S + 2.6 + t * (H - 2.6);
        const bw = (H / turns) * 1.15 * (1 - t * 0.5); // 띠 폭: 위아래 감김이 살짝 겹침
        const tilt = 0.35 * bw; // 아래 끝이 바깥으로 벌어짐
        pos.push(SX + Math.cos(a) * (r + tilt), y - bw * 0.5, SZ + Math.sin(a) * (r + tilt), SX + Math.cos(a) * r, y + bw * 0.5, SZ + Math.sin(a) * r);
        if (i < segs) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return geo;
    };
    b.add(ribbon(0.04), kit.M("#2d3f9e", undefined, { roughness: 0.35, metalness: 0.15 }));
    const red = kit.M("#c9272d", undefined, { roughness: 0.4, metalness: 0.1 });
    (red as THREE.MeshStandardMaterial).side = THREE.BackSide;
    b.add(ribbon(-0.02), red);
    // 아래 두 고리 (띠가 풀려 땅에 닿는 곳)
    for (const [ox, ry, rr] of [[-1.9, 0.5, 2.9], [2.1, -0.7, 2.4]] as const) {
      const ring = new THREE.CylinderGeometry(rr, rr, 1.1, 32, 1, true).rotateX(Math.PI / 2).rotateY(ry).translate(SX + ox, S + rr + 0.1, SZ + 0.8);
      b.add(ring.clone(), kit.M("#2d3f9e", undefined, { roughness: 0.35, metalness: 0.15 }));
      const inner = new THREE.CylinderGeometry(rr - 0.04, rr - 0.04, 1.1, 32, 1, true).rotateX(Math.PI / 2).rotateY(ry).translate(SX + ox, S + rr + 0.1, SZ + 0.8);
      b.add(inner, red);
    }
  }
  // 캔들 분수 (광장 가장자리 물줄기)
  for (let i = 0; i < 8; i++) b.add(new THREE.CylinderGeometry(0.05, 0.12, 2.2, 5).translate(-7 + i * 2, S + 1.1, PZ - 3), fall);
  // 둘레 빌딩
  const om = officeMats(kit, night);
  for (const [x, z, w, hh, d] of [[-46, -50, 26, 58, 22], [46, -52, 28, 72, 22], [-50, 10, 22, 40, 30], [48, 22, 24, 46, 30], [-48, 52, 24, 30, 22], [50, 56, 22, 34, 18]] as const) tower(b, Math.abs(z) > 30 ? om.glass : om.plain, x, S, z, w, hh, d);
  b.build(g);
  addLights(g, night, [[0, S + 6, PZ - 10, 0, 1, PZ + 2], [0, S + 3, BZ + 14, 0, 2, BZ]], "#bfe0ff", 1.4);
  return {
    group: g,
    keep: [60, 60],
    ground: (x, z) => (Math.abs(x) < CW - 4 && z > PZ ? 0.45 : Math.abs(x) < CW && z > PZ ? 0.8 : S + 0.14),
    noTree: (x, z) => Math.abs(x) < CW + 9 || z < PZ + 2 || (Math.abs(x) > 34 && Math.abs(z) < 62),
    walk: [[-11.5, PZ + 4, -8.5, 62, 0.8], [8.5, PZ + 4, 11.5, 62, 0.8], [-20, -62, 20, PZ - 6, S + 0.14], [-11, BZ - 2.5, 11, BZ + 2.5, S]],
    cam: { yaw: 0.5 },
  };
}

// ───────────────── 리움미술관: 테라코타 벽돌 역원뿔(뮤지엄1) · 녹슨 철·검은 유리 상자(뮤지엄2) · 떠 있는 검은 상자(아동교육문화센터) ─────────────────
function leeum(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const terracotta = kit.M("#ffffff", ctex(256, 256, (x, w, h) => {
    x.fillStyle = "#9a4a2c";
    x.fillRect(0, 0, w, h);
    for (let r = 0; r < 32; r++)
      for (let c = 0; c < 8; c++) {
        const l = ((r * 5 + c * 3) % 4) * 8;
        x.fillStyle = `rgb(${176 + l},${92 + l / 2},${58})`;
        x.fillRect(c * 32 + (r % 2) * 16 - 16, r * 8 + 1, 30, 6);
      }
  }), { roughness: 0.9 });
  const rust = kit.M("#7a4b30", undefined, { roughness: 0.55, metalness: 0.55 });
  const black = kit.M("#1d2226", undefined, { roughness: 0.25, metalness: 0.5, emissive: new THREE.Color(night ? "#ffcf8a" : "#000"), emissiveIntensity: night ? 0.12 : 0 });
  const conc = kit.M("#26292c", undefined, { roughness: 0.8 });
  const T = 8;
  // 뒤 높은 터 + 앞 마당 (비탈을 깎은 두 단)
  b.box(150, T, 64, kit.m.granite, 0, 0, -42, 0, [12, 1]);
  b.box(150, 0.1, 64, kit.m.paving, 0, T, -42, 0, [10, 4]);
  b.box(150, 0.1, 60, kit.m.paving, 0, 0, 20, 0, [10, 4]);
  // 뮤지엄1 (마리오 보타): 아래가 좁은 원뿔 + 벽돌 상자 + 꼭대기 유리 띠
  const mx = -34, mz = -38;
  b.add(new THREE.CylinderGeometry(15, 10.5, 24, 40).translate(mx, T + 12, mz), terracotta);
  b.add(new THREE.CylinderGeometry(15.2, 15.2, 0.6, 40).translate(mx, T + 24.3, mz), kit.M("#d9d3c6"));
  b.add(new THREE.CylinderGeometry(9, 12, 1.6, 40).translate(mx, T + 25, mz), new THREE.MeshStandardMaterial({ color: "#a9cbe0", roughness: 0.1, metalness: 0.4 }));
  b.box(26, 20, 22, terracotta, mx - 14, T, mz - 10, 0, [3, 2.5]);
  b.box(14, 22, 10, terracotta, mx - 3, -0.1, mz + 18, 0, [2, 2.5]);
  // 뮤지엄2 (장 누벨): 비탈에 걸친 녹슨 철·검은 유리 상자
  b.box(34, 11, 22, black, 6, 0, -2, 0, [4, 1.4]);
  b.box(30, 12, 24, rust, 10, T, -30, 0, [4, 1.5]);
  b.box(20, 7, 16, rust, -2, T + 12, -26);
  for (let i = 0; i < 8; i++) b.box(0.3, 11, 0.3, kit.M("#3a3f44"), -10 + i * 4.4, 0, 9.1);
  // 아동교육문화센터 (렘 콜하스): 유리 띠 위에 떠 있는 검은 콘크리트 상자
  b.box(30, 5, 18, new THREE.MeshStandardMaterial({ color: "#bcd6e6", roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.7, emissive: new THREE.Color(night ? "#ffe2a8" : "#000"), emissiveIntensity: night ? 0.7 : 0 }), 46, T, -36);
  b.box(42, 14, 22, conc, 48, T + 5, -34, 0, [5, 2]);
  // 앞 마당 얕은 물 + 경사로
  b.box(26, 0.25, 12, water(night), -22, 0.1, 22);
  const ramp = new THREE.BoxGeometry(10, 0.4, 26);
  ramp.rotateX(Math.atan2(T, 26));
  ramp.translate(28, T / 2, -2);
  b.add(ramp, kit.m.paving);
  for (const [x, z, s] of [[-60, 30, 1], [60, 30, 2], [-64, -10, 3], [66, 4, 4]] as const) bigTree(b, sm.bark, sm.leaf, x, z, 11, 7, s);
  b.build(g);
  addLights(g, night, [[-34, 2, 4, mx, T + 14, mz], [10, 2, 30, 10, 10, -10]], "#ffd39a", 1.2);
  return { group: g, keep: [70, 50], ground: (_x, z) => (z < -10 ? T + 0.1 : 0.1), noTree: (x, z) => Math.abs(x) < 66 && z > -72 && z < 48, walk: [[-50, 14, 50, 40, 0], [-20, -28, 0, -16, 0]], path: 10, cam: { yaw: 0.6 } };
}

// ───────────────── 석촌호수: 호수 둘레 벚꽃길 + 물 위 무대, 뒤로 롯데월드타워 (실제 크기의 25%) ─────────────────
function seokchon(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const SC = 0.25;
  const m = new THREE.Group();
  m.scale.setScalar(SC);
  g.add(m);
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const HX = 270, RX = 205, RZ = 108, LZ = 20;
  m.add(new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HX * 2).rotateX(-Math.PI / 2).translate(0, 1, 0), water(night)));
  // 호수를 뺀 땅 (둔덕 4m)
  const land = new THREE.Shape();
  land.moveTo(-HX, -HX);
  land.lineTo(HX, -HX);
  land.lineTo(HX, HX);
  land.lineTo(-HX, HX);
  land.lineTo(-HX, -HX);
  const hole = new THREE.Path();
  hole.absellipse(0, -LZ, RX, RZ, 0, Math.PI * 2, true, 0);
  land.holes.push(hole);
  const lg = new THREE.ExtrudeGeometry(land, { depth: 4, bevelEnabled: false, curveSegments: 64 });
  lg.rotateX(Math.PI / 2);
  lg.translate(0, 4, 0);
  b.add(lg, sm.grass);
  // 둘레 산책길 (호숫가) + 벚나무 두 줄
  const ring = (k: number): [number, number][] => Array.from({ length: 97 }, (_, i) => [Math.cos((i / 96) * Math.PI * 2) * (RX + k), -LZ + Math.sin((i / 96) * Math.PI * 2) * (RZ + k)]);
  b.add(ribbon(ring(9), 9, () => 4.08), kit.M("#d9cdb4", undefined, { roughness: 1 }));
  const trees: [number, number, number, number][] = [];
  const r = rng(5);
  for (const k of [2.5, 17]) for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2 + k;
    trees.push([Math.cos(a) * (RX + k), 4, -LZ + Math.sin(a) * (RZ + k), 9 + r() * 4]);
  }
  blossom(m, trees, "#f6c3d6", "#5a4030", night, 9);
  // 물 위 무대 (수변 무대)
  b.box(40, 2.4, 18, kit.M("#e9ecef"), 0, 0.6, -LZ + RZ - 22);
  b.box(36, 0.6, 14, kit.M("#a8834f"), 0, 3, -LZ + RZ - 22);
  // 롯데월드타워 (뒤 오른쪽, 위로 갈수록 가늘어지는 네모 + 꼭대기 빗살)
  const TX = 205, TZ = -215;
  const gl = kit.M("#ffffff", glassTex({ glass: "#9fb5c6", glass2: "#c9d7e2", mullion: "#eef2f5", floors: 60, cols: 14, lit: night ? "#ffe9bd" : undefined, seed: 9 }), { roughness: 0.15, metalness: 0.35 });
  b.add(new THREE.CylinderGeometry(10, 32, 500, 4, 1).rotateY(Math.PI / 4).translate(TX, 250, TZ), gl);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    b.add(beam(V(TX + Math.cos(a) * 10, 500, TZ + Math.sin(a) * 10), V(TX + Math.cos(a) * 2, 556, TZ + Math.sin(a) * 2), 1.6, 1.6), kit.M("#dfe6ec", undefined, night ? { emissive: new THREE.Color("#bfe0ff"), emissiveIntensity: 1 } : {}));
  }
  b.box(140, 40, 70, gl, TX - 90, 4, TZ + 10, 0, [10, 4]);
  b.build(m);
  addLights(m, night, [[0, 60, 120, 0, 4, 40], [0, 60, -180, 0, 4, -100]], "#ffd8e6", 6);
  const inLake = (x: number, z: number, k: number) => (x / (RX + k)) ** 2 + ((z + LZ) / (RZ + k)) ** 2 < 1;
  return {
    group: g,
    mini: SC,
    keep: keepFor(HX * SC),
    forest: true,
    ground: (x, z) => (inLake(x / SC, z / SC, 0) ? 0.25 : 4 * SC),
    noTree: (x, z) => inLake(x / SC, z / SC, 30) || (Math.abs(x / SC - TX + 40) < 120 && Math.abs(z / SC - TZ) < 70),
    walk: [[-120 * SC, (RZ - LZ + 5) * SC, 120 * SC, (RZ - LZ + 12) * SC, 4.08 * SC], [-120 * SC, (-RZ - LZ - 12) * SC, 120 * SC, (-RZ - LZ - 5) * SC, 4.08 * SC]],
    cam: { yaw: 0.2, lift: 0.8 },
  };
}

// ═════════════════ 부산 ═════════════════

// ───────────────── 영화의전당: 한쪽만 기둥(더블콘)에 걸친 163m 빅루프 + LED 천장, 시네마운틴·비프힐, 야외극장 ─────────────────
function busanCinema(night: boolean): DioModel {
  const kit = makeKit(night);
  const RX = 82, RZ = 31, RY = 36, CZ = 6;
  const lift = (x: number, z: number) => RY + 6 * (x / RX) + 2.4 * ((z - CZ) / RZ) ** 2;
  const dark = kit.M("#ffffff", glassTex({ glass: "#2e3d4c", glass2: "#4a5d70", mullion: "#8d99a4", floors: 14, cols: 10, lit: night ? "#ffd9a0" : undefined, seed: 3 }), { roughness: 0.2, metalness: 0.4 });
  const cone = kit.M("#ffffff", glassTex({ glass: "#6d8aa3", glass2: "#9db5c9", mullion: "#e5ebf0", floors: 9, cols: 24, lit: night ? "#ffe2a8" : undefined, seed: 6 }), { roughness: 0.15, metalness: 0.35 });
  const screen = kit.M("#1c2632", undefined, { roughness: 0.4, ...(night ? { emissive: new THREE.Color("#7fb4ff"), emissiveIntensity: 0.6 } : {}) });
  const led = ctex(512, 256, (x, w, h) => {
    x.fillStyle = "#151a22";
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 64; i++)
      for (let j = 0; j < 32; j++) {
        x.fillStyle = `hsl(${(i * 7 + j * 11) % 360},80%,${night ? 62 : 30}%)`;
        x.beginPath();
        x.arc(i * 8 + 4, j * 8 + 4, 2.2, 0, Math.PI * 2);
        x.fill();
      }
  });
  const { group, ready } = lmGroup("busan-cinema-center", night, [-100, -80, 100, 80, 68], busanCinemaOld, (g) => {
    // 빅루프 밑면 LED 천장 (흐르는 빛)
    const ledM = new THREE.MeshStandardMaterial({ color: "#ffffff", map: led, emissive: new THREE.Color(night ? "#ffffff" : "#000"), emissiveMap: led, emissiveIntensity: night ? 1.3 : 0, roughness: 0.6, side: THREE.DoubleSide });
    const ug = new THREE.PlaneGeometry(RX * 2 - 4, RZ * 2 - 4, 40, 16).rotateX(Math.PI / 2);
    const up = ug.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < up.count; i++) {
      const x = up.getX(i), z = up.getZ(i) + CZ;
      const k = 1 - 0.25 * Math.max(0, x / RX) * Math.abs((z - CZ) / RZ);
      up.setXYZ(i, x, lift(x, z) - 1.6, CZ + (z - CZ) * k);
    }
    ug.computeVertexNormals();
    g.add(new THREE.Mesh(ug, ledM));
    addLights(g, night, [[40, 2, 50, 40, RY, 10], [-40, 2, 50, -40, RY, 10]], "#ffd8a8", 1.4);
  }, { GB_cineDark: dark, GB_cineCone: cone, GB_screen: screen });
  return {
    group,
    ready,
    keep: [86, 66],
    noTree: (x, z) => Math.abs(x) < 86 && z > -64 && z < 44,
    walk: [[-60, 14, 70, 42, 0.12], [-30, -12, 0, 10, 0.12]],
    path: 0,
    update: night ? (t) => (led.offset.x = (t * 0.03) % 1) : undefined,
  };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function busanCinemaOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  b.box(200, 0.12, 160, kit.m.paving, 0, 0, 0, 0, [14, 12]);
  const om = officeMats(kit, night);
  // 시네마운틴 (왼쪽 높은 상영관) · 비프힐 (뒤 낮은 건물)
  const dark = kit.M("#ffffff", glassTex({ glass: "#2e3d4c", glass2: "#4a5d70", mullion: "#8d99a4", floors: 14, cols: 10, lit: night ? "#ffd9a0" : undefined, seed: 3 }), { roughness: 0.2, metalness: 0.4 });
  b.box(48, 60, 40, dark, -62, 0, -38, 0, [6, 8]);
  b.box(40, 8, 34, kit.M("#d5d9dd"), -62, 60, -40, 0.06);
  b.box(80, 16, 34, om.plain, 18, 0, -52, 0, [8, 2]);
  b.box(46, 1.4, 40, kit.M("#e6e9ec"), 30, 22, -50);
  for (const [x, z] of [[14, -40], [46, -40], [14, -62], [46, -62]] as const) b.box(0.8, 6, 0.8, kit.M("#cfd3d6"), x, 16, z);
  // 빅루프: 휘어진 넓은 판 (오른쪽 끝이 들림), 아래 LED 천장
  const RX = 82, RZ = 31, RY = 36, CZ = 6;
  const lift = (x: number, z: number) => RY + 6 * (x / RX) + 2.4 * ((z - CZ) / RZ) ** 2;
  const rg = new THREE.BoxGeometry(RX * 2, 3, RZ * 2, 40, 1, 16);
  const rp = rg.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < rp.count; i++) {
    const x = rp.getX(i), z = rp.getZ(i) + CZ;
    const k = 1 - 0.25 * Math.max(0, x / RX) * Math.abs((z - CZ) / RZ);
    rp.setXYZ(i, x, rp.getY(i) + lift(x, z), CZ + (z - CZ) * k);
  }
  rg.computeVertexNormals();
  b.add(rg, kit.M("#dfe3e6", undefined, { roughness: 0.5, metalness: 0.3 }));
  const led = ctex(512, 256, (x, w, h) => {
    x.fillStyle = "#151a22";
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 64; i++)
      for (let j = 0; j < 32; j++) {
        x.fillStyle = `hsl(${(i * 7 + j * 11) % 360},80%,${night ? 62 : 30}%)`;
        x.beginPath();
        x.arc(i * 8 + 4, j * 8 + 4, 2.2, 0, Math.PI * 2);
        x.fill();
      }
  });
  const ledM = new THREE.MeshStandardMaterial({ color: "#ffffff", map: led, emissive: new THREE.Color(night ? "#ffffff" : "#000"), emissiveMap: led, emissiveIntensity: night ? 1.3 : 0, roughness: 0.6, side: THREE.DoubleSide });
  const ug = new THREE.PlaneGeometry(RX * 2 - 4, RZ * 2 - 4, 40, 16).rotateX(Math.PI / 2);
  const up = ug.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < up.count; i++) {
    const x = up.getX(i), z = up.getZ(i) + CZ;
    const k = 1 - 0.25 * Math.max(0, x / RX) * Math.abs((z - CZ) / RZ);
    up.setXYZ(i, x, lift(x, z) - 1.6, CZ + (z - CZ) * k);
  }
  ug.computeVertexNormals();
  g.add(new THREE.Mesh(ug, ledM));
  // 더블콘 (아래·위가 넓고 가운데가 잘록한 유리 기둥)
  const DX = 8;
  b.add(lathe([[0, 13], [9, 7.5], [17, 5], [26, 7.8], [RY - 1.5, 14]], 36).translate(DX, 0, CZ), kit.M("#ffffff", glassTex({ glass: "#6d8aa3", glass2: "#9db5c9", mullion: "#e5ebf0", floors: 9, cols: 24, lit: night ? "#ffe2a8" : undefined, seed: 6 }), { roughness: 0.15, metalness: 0.35 }));
  // 야외극장: 큰 화면 + 계단 좌석
  b.box(30, 14, 1.2, kit.M("#111", undefined, night ? { emissive: new THREE.Color("#6aa8ff"), emissiveIntensity: 0.8 } : {}), -36, 4, -16, 0.25);
  for (let i = 0; i < 6; i++) b.box(34 - i * 0.5, 0.45 * (i + 1), 2.2, kit.M("#9aa3ad"), -26 + i * 0.8, 0, -6 + i * 2.6, 0.25);
  for (const [x, z, s] of [[70, 60, 1], [-80, 60, 2], [86, -10, 3], [90, 30, 4]] as const) bigTree(b, sm.bark, sm.leaf, x, z, 9, 6, s);
  b.build(g);
  addLights(g, night, [[40, 2, 50, 40, RY, 10], [-40, 2, 50, -40, RY, 10]], "#ffd8a8", 1.4);
  return {
    group: g,
    keep: [86, 66],
    noTree: (x, z) => Math.abs(x) < 86 && z > -64 && z < 44,
    walk: [[-60, 14, 70, 42, 0.12], [-30, -12, 0, 10, 0.12]],
    path: 0,
    update: night ? (t) => (led.offset.x = (t * 0.03) % 1) : undefined,
  };
}

// ───────────────── 더베이101: 요트 마리나 + 낮은 클럽하우스, 뒤로 마린시티 초고층 (실제 크기의 30%) ─────────────────
function bay101(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const SC = 0.3;
  const m = new THREE.Group();
  m.scale.setScalar(SC);
  g.add(m);
  const b = new Batch();
  const HX = 230;
  m.add(new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HX * 2).rotateX(-Math.PI / 2).translate(0, 1, 0), water(night)));
  // 뭍 (뒤) + 바닷가 길
  b.box(HX * 2, 3, HX - 10, kit.m.granite, 0, 0, -(HX + 10) / 2 - 10, 0, [20, 1]);
  b.box(HX * 2, 0.1, 22, kit.m.paving, 0, 3, -30);
  b.box(HX * 2, 0.1, HX - 40, kit.M("#5d6166"), 0, 3, -(HX - 40) / 2 - 42);
  // 클럽하우스 (검은 유리 2층 + 나무 테라스)
  const club = kit.M("#ffffff", glassTex({ glass: "#2c3a48", glass2: "#3f5266", mullion: "#c8ced3", floors: 2, cols: 16, lit: night ? "#ffcf8a" : undefined, seed: 2 }), { roughness: 0.15, metalness: 0.4 });
  b.box(80, 12, 30, club, -10, 3, -40, 0, [8, 1]);
  b.box(88, 1, 36, kit.M("#e9ecef"), -10, 15, -40);
  b.box(84, 0.6, 14, kit.M("#a8834f"), -10, 3, -19);
  // 마리나: 뜬 다리 + 요트
  const pont = kit.M("#e3e6e8");
  b.box(4, 1, 100, pont, -50, 1, 40);
  for (let z = 4; z < 90; z += 14) b.box(40, 1, 3, pont, -50, 1, z);
  b.box(4, 1, 100, pont, 50, 1, 40);
  for (let z = 4; z < 90; z += 14) b.box(40, 1, 3, pont, 50, 1, z);
  const hull = kit.M("#f7f8f9", undefined, { roughness: 0.3 });
  const r = rng(6);
  for (const px of [-50, 50])
    for (let z = 10; z < 90; z += 14)
      for (const s of [-1, 1]) {
        const x = px + s * 11, len = 12 + r() * 6;
        b.add(new THREE.CylinderGeometry(2.2, 1.2, len, 6, 1).rotateX(Math.PI / 2).scale(1, 0.6, 1).translate(x, 1.8, z + 4), hull);
        b.box(3, 1.6, len * 0.4, kit.M("#dfe6ec"), x, 2.6, z + 3);
        if (r() < 0.6) b.add(new THREE.CylinderGeometry(0.15, 0.2, 16, 5).translate(x, 2.6 + 8, z + 4), kit.M("#cfd3d6"));
      }
  // 마린시티 초고층: 돛 모양 셋 (아이파크) + 둥근 셋 (위브더제니스)
  const glA = kit.M("#ffffff", glassTex({ glass: "#5d7d98", glass2: "#9cb6cb", mullion: "#e5ebf0", floors: 70, cols: 20, lit: night ? "#ffe2a8" : undefined, seed: 7 }), { roughness: 0.15, metalness: 0.35 });
  const glB = kit.M("#ffffff", glassTex({ glass: "#6b7f8c", glass2: "#aab9c4", mullion: "#eef1f3", floors: 75, cols: 18, lit: night ? "#ffe9c2" : undefined, seed: 8 }), { roughness: 0.2, metalness: 0.3 });
  for (const [x, z, H, ry] of [[70, -150, 292, 0.4], [130, -120, 248, 0.9], [170, -175, 200, 0.2]] as const) {
    const s = new THREE.CylinderGeometry(22, 26, H, 32, 12);
    const p = s.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / H + 0.5;
      const sx = 1 - 0.35 * y * y, sz = 0.55 + 0.2 * Math.sin(y * Math.PI);
      p.setXYZ(i, p.getX(i) * sx, p.getY(i), p.getZ(i) * sz);
    }
    s.computeVertexNormals();
    s.rotateY(ry);
    s.translate(x, 3 + H / 2, z);
    b.add(s, glA);
  }
  for (const [x, z, H] of [[-140, -150, 300], [-90, -185, 282], [-180, -105, 265]] as const) {
    b.add(new THREE.CylinderGeometry(20, 22, H, 24).translate(x, 3 + H / 2, z), glB);
    b.add(new THREE.SphereGeometry(20, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1).translate(x, 3 + H, z), kit.M("#e9ecef"));
  }
  const om = officeMats(kit, night);
  for (const [x, z, H] of [[-20, -120, 120], [10, -190, 160], [-60, -100, 90], [190, -60, 80]] as const) tower(b, om.plain, x, 3, z, 34, H, 30);
  b.build(m);
  addLights(m, night, [[-10, 30, 40, -10, 6, -40], [0, 60, 120, 0, 120, -150]], "#ffd8a8", 7);
  return {
    group: g,
    mini: SC,
    keep: keepFor(HX * SC),
    clip: true,
    ground: (_x, z) => (z < -20 * SC ? 3.1 * SC : 1 * SC),
    noTree: (x, z) => z > -50 * SC || z < -95 * SC,
    walk: [[-120 * SC, -38 * SC, 120 * SC, -22 * SC, 0], [-52 * SC, -10 * SC, -48 * SC, 88 * SC, 2 * SC]],
    cam: { yaw: 0.35, lift: 0.6 },
  };
}

// ───────────────── 부산 차이나타운: 붉은 기둥·초록 기와 패루(상해문) + 붉은 등 줄 + 중국풍 가게 ─────────────────
function chinatown(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const green = kit.M("#3e7d5a", undefined, { roughness: 0.6 });
  const ck: Kit = { ...kit, m: { ...kit.m, tile: green, soffit: kit.M("#b8452f"), column: kit.M("#c0262d", undefined, { roughness: 0.5 }) } };
  const red = ck.m.column;
  const gold = kit.M("#d9a82a", undefined, { metalness: 0.5, roughness: 0.4 });
  b.box(14, 0.1, 140, kit.M("#b9b1a3", undefined, { roughness: 1 }), 0, 0, 0);
  // 패루: 기둥 넷, 가운데 높은 지붕 + 양옆 낮은 지붕
  const arch = (z: number, scale: number, text: string) => {
    const xs = [-7.5, -3, 3, 7.5].map((v) => v * scale);
    for (const x of xs) {
      b.box(1.3 * scale, 0.8, 1.3 * scale, kit.m.granite, x, 0, z);
      b.add(new THREE.CylinderGeometry(0.42 * scale, 0.46 * scale, 9 * scale, 12).translate(x, 4.5 * scale, z), red);
    }
    for (const [x0, x1, y] of [[xs[1], xs[2], 9.4], [xs[0], xs[1], 7.6], [xs[2], xs[3], 7.6]] as const) {
      const w = x1 - x0 + 1.8 * scale, cx = (x0 + x1) / 2;
      b.box(w, 0.7 * scale, 0.7 * scale, kit.m.band, cx, y * scale - 2.2 * scale, z);
      b.box(w, 1.0 * scale, 0.9 * scale, red, cx, y * scale - 1.4 * scale, z);
      const r: RoofOpt = { A: w / 2 + 1.0 * scale, B: 1.6 * scale, L: w / 2 - 0.4 * scale, H: 1.8 * scale, type: "hipgable", vg: 0.5, lift: 1.4, flare: 0.8, t: 0.3, rw: 0.35 };
      roof(ck, b, r, [cx, eaveY(r, 0.5 * scale, y * scale - 0.4 * scale), z]);
    }
    sign(g, text, false, 3.6 * scale, 0, 7.6 * scale, z + 0.5 * scale);
  };
  arch(46, 1, "上海門");
  arch(-52, 0.8, "釜山華僑");
  // 양옆 가게 (붉은·노란 벽 2~4층, 맨 위 초록 기와 처마)
  const r = rng(15);
  const walls = ["#c9463d", "#e6b94a", "#d9d2c6", "#b83a32", "#f0e3c4"];
  for (const sx of [-1, 1])
    for (let z = -64; z < 64; z += 11) {
      const fl = 2 + Math.floor(r() * 3), hh = fl * 3.4, w = 10.5;
      const x = sx * 14;
      const wt = windowTex({ bg: walls[Math.floor(r() * walls.length)], frame: "#6b2a20", win: "#3a2a22", lit: night ? "#ffcf8a" : undefined, cols: 3, rows: fl, ww: 0.5, wh: 0.5, seed: z });
      b.box(13, hh, w, kit.M("#ffffff", wt, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: wt, emissiveIntensity: 0.4 } : {}), x, 0, z, 0, [1, 1]);
      b.box(1.2, 0.8, w, red, x - sx * 7, 3, z);
      b.box(0.3, 2.2, 1.6, kit.M("#c0262d", undefined, night ? { emissive: new THREE.Color("#ff5a3c"), emissiveIntensity: 0.9 } : {}), x - sx * 6.7, 4.2, z + 3, 0);
      const rr: RoofOpt = { A: 7.4, B: w / 2 + 0.6, L: 4, H: 1.6, type: "hipgable", vg: 0.5, lift: 1.2, flare: 0.6, t: 0.3, rw: 0.3 };
      roof(ck, b, rr, [x, eaveY(rr, w / 2, hh), z]);
    }
  // 붉은 등 줄 (길 위를 가로지름)
  const lanM = night ? new THREE.MeshBasicMaterial({ color: "#ff4a3a" }) : new THREE.MeshStandardMaterial({ color: "#d92f2a", roughness: 0.5 });
  const lan = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 10, 8).scale(1, 0.85, 1), lanM, 12 * 9);
  const o = new THREE.Object3D();
  let k = 0;
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 9; i++) {
      const x = -6 + i * 1.5;
      o.position.set(x, 6.4 - Math.sin((i / 8) * Math.PI) * 0.6, -44 + j * 8);
      o.updateMatrix();
      lan.setMatrixAt(k++, o.matrix);
    }
  g.add(lan);
  for (let j = 0; j < 12; j++) b.add(beam(V(-7, 6.9, -44 + j * 8), V(7, 6.9, -44 + j * 8), 0.04, 0.04), kit.M("#333"));
  b.add(new THREE.SphereGeometry(0.35, 8, 6).translate(0, 9.6, 46.6), gold);
  b.build(g);
  addLights(g, night, [[0, 12, 60, 0, 6, 46], [0, 10, 0, 0, 0, -20]], "#ffb07a", 1.2);
  return { group: g, keep: [22, 66], walk: [[-5, -60, 5, 62, 0.1]], noTree: (x) => Math.abs(x) < 24, path: 12, cam: { yaw: 0.4 } };
}

// ───────────────── 초량 이바구길 168계단: 가파른 비탈 곧은 계단 + 옆 모노레일 + 빼곡한 산복도로 집 ─────────────────
function choryang(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const HX = 72;
  const Z0 = 26, Z1 = -20, TOP = 34;
  const hz = (z: number) => (z > Z0 ? 0 : z < Z1 ? TOP : ((Z0 - z) / (Z0 - Z1)) * TOP);
  const h = (x: number, z: number) => Math.max(0, hz(z + Math.sin(x * 0.05) * 3) + (z < Z1 ? Math.max(0, -z + Z1) * 0.25 : 0));
  terrain(b, kit.M("#a59a88", undefined, { roughness: 1 }), soilSide(kit), HX, HX, 60, h);
  // 168계단 (돌 계단 + 난간)
  const N = 168;
  for (let i = 0; i < N; i++) {
    const z = Z0 - ((i + 0.5) / N) * (Z0 - Z1), y = ((i + 1) / N) * TOP;
    b.box(3.4, 0.9, (Z0 - Z1) / N + 0.02, kit.m.stoneLight, 0, y - 0.9, z);
  }
  for (const sx of [-1.8, 1.8]) b.add(beam(V(sx, 1, Z0), V(sx, TOP + 1, Z1), 0.08, 0.08), kit.M("#e2e5e8"));
  // 모노레일 (기둥 위 레일 + 오르내리는 칸)
  const rail = kit.M("#9aa3ad", undefined, { metalness: 0.4 });
  b.add(beam(V(4.6, 1.2, Z0 + 2), V(4.6, TOP + 1.2, Z1 - 2), 0.6, 0.6), rail);
  for (let i = 0; i <= 8; i++) {
    const z = Z0 - (i / 8) * (Z0 - Z1);
    b.box(0.4, 1.2 + hz(z) - hz(z) + 0.6, 0.4, rail, 4.6, hz(z) + 0.2, z);
  }
  // 산복도로 집 (비탈 계단식, 흰·연분홍·연두 벽, 옥상 파란 물통)
  const r = rng(168);
  const walls = ["#f1ece2", "#f3dcd6", "#dbe9d3", "#d9e3ee", "#efe2c4", "#e6e6e6"];
  for (let z = -64; z < 64; z += 8.5)
    for (let x = -66; x < 68; x += 8 + r() * 2.5) {
      if (Math.abs(x) < 8.5 || r() < 0.08) continue;
      const base = h(x, z + 3.5) - 0.6;
      const hh = 3 + Math.floor(r() * 3) * 2.8;
      const wt = windowTex({ bg: walls[Math.floor(r() * walls.length)], frame: "#8c8c8c", win: "#3d4a5c", lit: night ? "#ffd27a" : undefined, cols: 2, rows: Math.max(1, Math.round(hh / 2.8)), ww: 0.45, wh: 0.45, seed: Math.round(x * 3 + z) });
      b.box(7, hh + (h(x, z - 3.5) - h(x, z + 3.5)), 7, kit.M("#ffffff", wt, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: wt, emissiveIntensity: 0.45 } : {}), x, base, z, 0, [1, 1]);
      if (r() < 0.45) b.add(new THREE.CylinderGeometry(0.8, 0.8, 1.3, 10).translate(x + 1.5, base + hh + (h(x, z - 3.5) - h(x, z + 3.5)) + 0.65, z - 1.5), kit.M("#2f7fd0"));
    }
  // 위쪽 산복도로 + 아래 큰길
  b.box(HX * 2, 0.15, 7, kit.M("#5d6166"), 0, TOP + Math.max(0, 0) - 0.02, Z1 - 5);
  b.box(HX * 2, 0.15, 10, kit.M("#5d6166"), 0, 0, Z0 + 8);
  // 김민부 전망대 (계단 중간 오른쪽 데크)
  const zm = (Z0 + Z1) / 2 + 2;
  b.box(9, 0.5, 6, kit.M("#a8834f"), 11, hz(zm) + 0.4, zm);
  b.build(g);
  const car = new THREE.Group();
  const cb = new Batch();
  cb.box(2.2, 2.4, 3.2, kit.M("#f2c12e", undefined, { roughness: 0.4 }), 0, 0.6, 0);
  cb.box(2.25, 1.0, 2.6, kit.M("#2c3e50", undefined, { roughness: 0.15, emissive: new THREE.Color(night ? "#ffd99a" : "#000"), emissiveIntensity: night ? 0.8 : 0 }), 0, 1.6, 0);
  cb.build(car);
  g.add(car);
  addLights(g, night, [[-10, TOP + 8, Z0 + 20, 0, TOP / 2, (Z0 + Z1) / 2]], "#ffd39a", 1.4);
  return {
    group: g,
    keep: keepFor(HX),
    ground: h,
    noTree: (x, z) => Math.abs(x) < 70 && Math.abs(z) < 66,
    walk: [[-1.4, Z1 + 1, 1.4, Z0 - 1, 0], [-50, Z0 + 4, 50, Z0 + 12, 0.15]],
    cam: { yaw: 0.55, lift: 0.75 },
    update: (t) => {
      const s = (1 - Math.cos(t * 0.2)) / 2;
      car.position.set(4.6, 1.8 + s * TOP, Z0 + 1 - s * (Z0 - Z1 + 2));
    },
  };
}

// ───────────────── 국제시장: 반투명 아케이드 지붕 골목 + 노점 + 낡은 3~4층 상가 + 간판 ─────────────────
function gukje(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const E = 54, AW = 7;
  b.box(E * 2, 0.1, E * 2, kit.M("#9f978a", undefined, { roughness: 1 }), 0, 0, 0);
  const r = rng(20);
  const walls = ["#e2dccf", "#cfc6b6", "#d9cbb0", "#c8cfd2", "#e8d9c2"];
  const signs = ["#e8505b", "#2f6fd6", "#f2a51a", "#1f9d6a", "#8e44ad", "#d9532c", "#0f8fa8"];
  // 블록: 골목(가로 z=0, 세로 x=0 · ±30) 사이 건물
  const lanesX = [-30, 0, 30];
  for (let x = -E + 6; x < E - 4; x += 9.5)
    for (let z = -E + 6; z < E - 4; z += 10) {
      if (lanesX.some((lx) => Math.abs(x - lx) < AW / 2 + 4.6) || Math.abs(z) < AW / 2 + 5) continue;
      const fl = 2 + Math.floor(r() * 3), hh = fl * 3.2;
      const wt = windowTex({ bg: walls[Math.floor(r() * walls.length)], frame: "#7d7469", win: "#3d4a5c", lit: night ? "#ffd27a" : undefined, cols: 3, rows: fl, ww: 0.5, wh: 0.45, seed: Math.round(x * 7 + z) });
      b.box(8.8, hh, 9.2, kit.M("#ffffff", wt, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: wt, emissiveIntensity: 0.4 } : {}), x, 0, z, 0, [1, 1]);
      const sc = signs[Math.floor(r() * signs.length)];
      const sm = kit.M(sc, undefined, night ? { emissive: new THREE.Color(sc), emissiveIntensity: 0.9 } : {});
      // 골목 쪽 간판·차양
      const nearX = lanesX.reduce((a, lx) => (Math.abs(x - lx) < Math.abs(x - a) ? lx : a), lanesX[0]);
      if (Math.abs(x - nearX) < 10) b.box(0.3, 1.6, 6, sm, x + Math.sign(nearX - x) * 4.5, hh - 2.2, z);
      if (Math.abs(z) < 13) b.box(7, 1.2, 0.3, sm, x, hh - 2, z - Math.sign(z) * 4.7);
    }
  // 아케이드 지붕 (반원통 반투명 + 갈빗대)
  const canopy = new THREE.MeshStandardMaterial({ color: "#f4e9c8", transparent: true, opacity: 0.5, roughness: 0.4, side: THREE.DoubleSide, depthWrite: false, emissive: new THREE.Color(night ? "#ffd99a" : "#000"), emissiveIntensity: night ? 0.35 : 0 });
  const rib = kit.M("#7b858c", undefined, { metalness: 0.4 });
  const arcade = (along: "x" | "z", c: number) => {
    const L = E * 2 - 4;
    const cg = new THREE.CylinderGeometry(AW / 2 + 0.6, AW / 2 + 0.6, L, 20, 1, true, -Math.PI / 2, Math.PI);
    if (along === "z") cg.rotateX(Math.PI / 2);
    else cg.rotateZ(Math.PI / 2);
    cg.scale(1, 0.55, 1);
    cg.translate(along === "z" ? c : 0, 7.2, along === "z" ? 0 : c);
    g.add(new THREE.Mesh(cg, canopy));
    for (let s = -L / 2; s <= L / 2; s += 5) {
      for (const sd of [-1, 1]) b.box(0.25, 7.2, 0.25, rib, along === "z" ? c + sd * (AW / 2 + 0.5) : s, 0, along === "z" ? s : c + sd * (AW / 2 + 0.5));
    }
  };
  for (const lx of lanesX) arcade("z", lx);
  arcade("x", 0);
  // 노점 (골목 가운데 색색 물건)
  const goods = ["#e8505b", "#f9a826", "#3c8dde", "#46b07a", "#ff7eb6", "#f6f1e7", "#8e6cd8"];
  for (const lx of lanesX)
    for (let z = -E + 8; z < E - 6; z += 6.5) {
      if (Math.abs(z) < 5) continue;
      b.box(1.6, 0.9, 3, kit.M("#7a5a3a"), lx + (r() < 0.5 ? -1.6 : 1.6), 0, z);
      b.box(1.5, 0.35, 2.8, kit.M(goods[Math.floor(r() * goods.length)]), lx + (r() < 0.5 ? -1.6 : 1.6), 0.9, z);
    }
  b.build(g);
  addLights(g, night, [[0, 14, 30, 0, 0, 0], [-30, 14, -30, -30, 0, 0], [30, 14, -30, 30, 0, 0]], "#ffd8a8", 1);
  return { group: g, keep: [E, E], walk: [[-1.6, -E + 4, 1.6, E - 4, 0.1], [-31.6, -E + 4, -28.4, E - 4, 0.1], [28.4, -E + 4, 31.6, E - 4, 0.1], [-E + 4, -1.6, E - 4, 1.6, 0.1]], path: 7, cam: { yaw: 0.6, lift: 1.1 } };
}

// ═════════════════ 강원 ═════════════════

// ───────────────── 고성 왕곡마을: 다섯 봉우리에 둘러싸인 분지, ㄱ자 기와집·초가, 항아리 굴뚝, 돌담·밭 ─────────────────
function wanggok(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const hm = houseMats(kit, night);
  const HX = 70;
  const peaks: [number, number][] = Array.from({ length: 5 }, (_, i) => [Math.cos(i * 1.257 + 0.6) * 60, Math.sin(i * 1.257 + 0.6) * 60]);
  const h = (x: number, z: number) => 1 + peaks.reduce((a, [px, pz]) => a + 22 * Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / 500), 0) + 5 * smooth(Math.hypot(x, z), 40, 66);
  terrain(b, sm.grass, soilSide(kit), HX, HX, 64, h);
  // 마을 가운데 개울 + 흙길
  const creek: [number, number][] = [];
  for (let z = -HX; z <= HX; z += 4) creek.push([Math.sin(z * 0.05) * 8 + 4, z]);
  g.add(new THREE.Mesh(ribbon(creek, 3, (x, z) => h(x, z) + 0.12), water(night)));
  // 밭 (줄무늬)
  const field = kit.M("#ffffff", ctex(128, 128, (x, w, hh) => {
    for (let i = 0; i < 16; i++) {
      x.fillStyle = i % 2 ? "#8a6a48" : "#6f9a45";
      x.fillRect(0, (i * hh) / 16, w, hh / 16);
    }
  }), { roughness: 1 });
  for (const [x, z, w, d] of [[-26, 22, 14, 10], [26, -22, 12, 12], [-30, -16, 10, 10]] as const) b.box(w, 0.2, d, field, x, h(x, z), z);
  // 집: ㄱ자 기와집 + 초가 (굴뚝 위 항아리)
  const thatch = kit.M("#b99a5e", undefined, { roughness: 1, flatShading: true });
  const clay = kit.M("#a8835a", undefined, { roughness: 1 });
  const jar = kit.M("#4b2c1c", undefined, { roughness: 0.35 });
  const r = rng(31);
  const spots: [number, number, number][] = [[-18, -4, 0.2], [-6, -22, -0.3], [18, 8, 3.1], [24, 24, 2.8], [-20, 20, 0.1], [12, -12, 2.9], [-34, 4, 0.4], [32, -6, 3.3], [2, 28, -0.2], [-4, 9, 0.1], [-24, -26, 0.3], [20, -30, 3.0], [34, 12, 3.2], [-10, 32, 0.0]];
  spots.forEach(([x, z, ry], i) => {
    const y = h(x, z);
    const tiled = i % 3 !== 2;
    if (tiled) hanokL(kit, hm, g, x, y, z, ry, 10, 5);
    else {
      placed(g, (bb) => {
        bb.box(8, 2.4, 5, hm.wall, 0, 0.4, 0, 0, [3, 1]);
        bb.box(9, 0.4, 6, kit.m.granite, 0, 0, 0);
        bb.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(5.4, 2.3, 3.6).translate(0, 2.8, 0), thatch);
      }, x, y, z, ry);
    }
    // 항아리 굴뚝 (흙 굴뚝 + 엎은 항아리)
    const cx = x + Math.cos(ry) * 6.2, cz = z - Math.sin(ry) * 6.2;
    const cy = h(cx, cz);
    b.box(0.9, 3.2 + r(), 0.9, clay, cx, cy, cz);
    b.add(new THREE.SphereGeometry(0.62, 10, 8).scale(1, 1.15, 1).translate(cx, cy + 4 + r() * 0.6, cz), jar);
    // 낮은 돌담
    tiledWall(kit, b, V(x - 7, y, z + 8), V(x + 7, y, z + 8), 1.1, 0.6, hm.rubble);
  });
  b.build(g);
  addLights(g, night, [[0, 30, 60, 0, 2, 0]], "#ffd39a", 1.2);
  return {
    group: g,
    keep: keepFor(HX),
    forest: true,
    ground: h,
    noTree: (x, z) => Math.hypot(x, z) < 42,
    walk: [[-30, -6, 30, 4, 0], [-6, -30, 4, 30, 0]],
    cam: { yaw: 0.45, lift: 0.85 },
  };
}

// ───────────────── 권금성·설악 케이블카: 설악동 아래 정거장 → 바위 벼랑 → 권금성 바위 봉우리 (실제 크기의 12%) ─────────────────
function gwongeumseong(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const SC = 0.12;
  const m = new THREE.Group();
  m.scale.setScalar(SC);
  g.add(m);
  const b = new Batch();
  const gran = kit.M("#9e978b", undefined, { roughness: 0.95, flatShading: true });
  const HX = 620;
  const h = (x: number, z: number) => {
    const t = smooth(-z, -420, 520);
    const side = 140 * smooth(Math.abs(x), 250, 600) * smooth(-z, -500, 200);
    return Math.max(0, 470 * t + side + 25 * Math.sin(x * 0.012 + z * 0.008) * t);
  };
  terrain(b, kit.M("#4f7d3c", undefined, { roughness: 1 }), soilSide(kit), HX, HX, 72, h);
  // 바위 벼랑과 권금성 봉우리 (화강암 덩어리)
  const r = rng(44);
  for (let i = 0; i < 46; i++) {
    const x = -260 + r() * 520, z = -560 + r() * 280;
    const y = h(x, z);
    rock(b, gran, x, y + 10, z, 26 + r() * 34, 40 + r() * 70, 26 + r() * 30, 900 + i);
  }
  for (let i = 0; i < 9; i++) rock(b, gran, -90 + i * 26 + r() * 10, h(0, -520) + 60 + r() * 40, -520 + r() * 40, 24, 70 + r() * 30, 22, 960 + i);
  for (let i = 0; i < 30; i++) {
    const x = -300 + r() * 600, z = -260 + r() * 300;
    rock(b, gran, x, h(x, z) + 4, z, 14 + r() * 18, 16 + r() * 22, 14 + r() * 16, 1000 + i);
  }
  // 정거장
  const lz = 470, uz = -430, uy = h(0, uz);
  b.box(70, 18, 44, kit.M("#e9ecef"), 0, 0, lz, 0, [6, 2]);
  b.box(74, 3, 48, kit.M("#7b858c"), 0, 18, lz);
  b.box(90, 6, 50, kit.m.granite, 0, uy - 6, uz);
  b.box(50, 16, 34, kit.M("#e9ecef"), 0, uy, uz);
  // 설악동 주차장·소공원 (아래 평지)
  b.box(240, 0.6, 90, kit.M("#6d7276"), 160, 0, 520);
  b.build(m);
  forestTrees(m, 3200, HX, h, (x, z) => z > 425 || (Math.abs(x) < 50 && Math.abs(z - uz) < 50) || (z < -300 && Math.abs(x) < 280 && ((Math.round(x * 7 + z * 3) % 5) + 5) % 5 < 3), [16, 26], 62);
  const cars = cableCars(m, kit, night, V(0, 38, lz - 10), V(0, uy + 26, uz + 10), 10, 40, 16, ["#d9442f", "#2f6fd6"]);
  addLights(m, night, [[0, 120, 600, 0, 20, lz], [0, uy + 160, uz + 300, 0, uy + 40, uz]], "#ffd39a", 9);
  const gs = (x: number, z: number) => h(x / SC, z / SC) * SC;
  return {
    group: g,
    mini: SC,
    keep: keepFor(HX * SC),
    ground: gs,
    noTree: () => true,
    walk: [[-30 * SC, (lz + 28) * SC, 120 * SC, (lz + 60) * SC, 0]],
    cam: { yaw: 0.5, lift: 0.7 },
    update: cars,
  };
}

// ───────────────── 울산바위: 숲 위로 솟은 1km 화강암 병풍 (둥근 봉우리 여럿) + 808계단 (실제 크기의 10%) ─────────────────
function ulsanbawi(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const SC = 0.1;
  const m = new THREE.Group();
  m.scale.setScalar(SC);
  g.add(m);
  const b = new Batch();
  const gran = kit.M("#9e978b", undefined, { roughness: 0.95, flatShading: true });
  const HX = 720, RZ = -260;
  const h = (x: number, z: number) => Math.max(0, 230 * smooth(-z, -520, 300) + 30 * Math.sin(x * 0.008) * smooth(-z, -300, 300) - 40 * smooth(Math.abs(x), 500, 720));
  terrain(b, kit.M("#4f7d3c", undefined, { roughness: 1 }), soilSide(kit), HX, HX, 72, h);
  // 병풍 바위: 둥근 화강암 봉우리 여섯 무리 (바닥 굵고 위로 둥글게)
  const r = rng(808);
  const peaks = [-420, -270, -130, 10, 160, 320, 460];
  peaks.forEach((px, i) => {
    const base = h(px, RZ);
    const top = 190 + r() * 70;
    rock(b, gran, px, base + top * 0.35, RZ, 85 + r() * 25, top * 0.62, 70 + r() * 20, 50 + i);
    rock(b, gran, px + (r() - 0.5) * 50, base + top * 0.78, RZ + (r() - 0.5) * 30, 48 + r() * 20, top * 0.38, 42, 70 + i);
    rock(b, gran, px + (r() - 0.5) * 60, base + top * 0.98, RZ + (r() - 0.5) * 20, 26 + r() * 16, top * 0.16, 24, 90 + i);
    for (let k = 0; k < 4; k++) rock(b, gran, px + (r() - 0.5) * 160, base + 30 + r() * 40, RZ + 40 + r() * 60, 30 + r() * 20, 30 + r() * 30, 26, 120 + i * 9 + k);
  });
  // 808계단 (봉우리 옆 지그재그 철계단)
  const st = kit.M("#8a3d2a", undefined, { metalness: 0.4, roughness: 0.5 });
  const sx = 230, b0 = h(sx, RZ + 120);
  let p = V(sx, b0, RZ + 120);
  for (let i = 0; i < 12; i++) {
    const q = V(sx + (i % 2 ? -30 : 30), b0 + (i + 1) * 18, RZ + 110 - i * 7);
    b.add(beam(p, q, 6, 1.2), st);
    p = q;
  }
  // 앞 계곡 (신흥사 쪽 평지 길)
  const path: [number, number][] = [];
  for (let z = 700; z > 60; z -= 20) path.push([Math.sin(z * 0.006) * 80 - 100, z]);
  b.add(ribbon(path, 14, (x, z) => h(x, z) + 1), kit.M("#d9cdb4", undefined, { roughness: 1 }));
  b.build(m);
  forestTrees(m, 3400, HX, h, (x, z) => (Math.abs(z - RZ) < 115 && Math.abs(x) < 560) || Math.abs(x - (Math.sin(z * 0.006) * 80 - 100)) < 14, [18, 28], 63);
  addLights(m, night, [[0, 400, 600, 0, 200, RZ]], "#cfe0ff", 12);
  const gs = (x: number, z: number) => h(x / SC, z / SC) * SC;
  return {
    group: g,
    mini: SC,
    keep: keepFor(HX * SC),
    ground: gs,
    noTree: () => true,
    walk: [[-140 * SC, 200 * SC, -60 * SC, 600 * SC, 0]],
    cam: { yaw: 0.3, lift: 0.6 },
  };
}

// ───────────────── 소돌 아들바위공원: 파도에 깎인 검은 기암 (구멍 뚫린 아들바위·코끼리바위) + 데크 길 + 주문진 하얀 등대 ─────────────────
function sodol(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
  const H = 3;
  b.box(400, H, 200, sm.rock, 0, 0, -122, 0, [40, 1]);
  b.box(400, 0.3, 200, sm.grass, 0, H, -122);
  b.box(400, 0.1, 8, kit.M("#5d6166"), 0, H + 0.3, -40);
  const dark = kit.M("#4a4640", undefined, { roughness: 0.95, flatShading: true });
  const r = rng(27);
  // 뾰족하고 각진 바위 (물가 + 물속)
  const spike = (x: number, z: number, hh: number, w: number, seed: number) => {
    const c = new THREE.ConeGeometry(w, hh, 5, 2);
    const p = c.getAttribute("position") as THREE.BufferAttribute;
    const rr = rng(seed);
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.75 + rr() * 0.5), p.getY(i), p.getZ(i) * (0.75 + rr() * 0.5));
    c.rotateZ((rr() - 0.5) * 0.4);
    c.translate(x, hh / 2, z);
    c.computeVertexNormals();
    b.add(c, dark);
  };
  for (let i = 0; i < 40; i++) spike(-90 + r() * 180, -20 + r() * 34, 3 + r() * 7, 2 + r() * 3, 300 + i);
  for (let i = 0; i < 22; i++) rock(b, dark, -90 + r() * 180, 0.8, -16 + r() * 26, 2 + r() * 3, 1.5 + r() * 2, 2 + r() * 3, 400 + i);
  // 아들바위 (가운데 구멍이 뚫린 바위): 두 기둥 + 머리 덩어리
  const AX = -8, AZ = 12;
  for (const s of [-1, 1]) rock(b, dark, AX + s * 3.4, 3.5, AZ, 2.2, 4.5, 2.6, 500 + s);
  rock(b, dark, AX, 8.2, AZ, 5.6, 2.4, 3, 510);
  rock(b, dark, AX + 0.6, 10.4, AZ - 0.4, 3.2, 1.8, 2.4, 511);
  // 코끼리바위 (코가 물에 닿은 아치)
  const EX = 24, EZ = 8;
  rock(b, dark, EX, 4.5, EZ, 6, 4.5, 4, 520);
  b.add(new THREE.TorusGeometry(3.2, 1.0, 6, 10, Math.PI).translate(EX - 6, 0.5, EZ), dark);
  // 데크 산책로 (바위 위로 굽은 나무 길)
  const deck: [number, number][] = [];
  for (let x = -70; x <= 70; x += 5) deck.push([x, -14 + Math.sin(x * 0.06) * 6]);
  b.add(ribbon(deck, 2.6, () => H + 1.4), kit.M("#a8834f"));
  for (const [x, z] of deck) b.add(new THREE.CylinderGeometry(0.15, 0.15, H + 1.4, 5).translate(x, (H + 1.4) / 2, z), kit.M("#7a5a3a"));
  // 주문진 등대 (언덕 위 하얀 등대) + 방파제 빨간 등대
  b.add(lathe([[0, 22], [6, 16], [12, 0.01]], 20).translate(52, H, -62), sm.grass);
  const lh = (x: number, y: number, z: number, hh: number, rr: number, body: string) => {
    b.add(new THREE.CylinderGeometry(rr * 0.75, rr, hh, 16).translate(x, y + hh / 2, z), kit.M(body, undefined, { roughness: 0.6 }));
    b.add(new THREE.CylinderGeometry(rr * 0.6, rr * 0.6, rr * 0.9, 12).translate(x, y + hh + rr * 0.45, z), new THREE.MeshStandardMaterial({ color: "#fff6c8", emissive: new THREE.Color(night ? "#ffe08a" : "#000"), emissiveIntensity: night ? 2 : 0 }));
    b.add(new THREE.ConeGeometry(rr * 0.75, rr * 0.7, 12).translate(x, y + hh + rr * 1.25, z), kit.M("#3a3d42"));
  };
  lh(52, H + 12, -62, 11, 2.2, "#f7f7f5");
  b.box(8, 2, 70, kit.m.stoneLight, -80, 0, 10);
  lh(-80, 2, 44, 7, 1.4, "#d8342b");
  // 작은 고깃배
  for (const [x, z] of [[-66, 0], [-62, 22], [-94, 14]] as const) {
    b.add(new THREE.CylinderGeometry(1.2, 0.7, 7, 6).rotateX(Math.PI / 2).scale(1, 0.6, 1).translate(x, 0.8, z), kit.M("#f4f5f6"));
    b.box(1.6, 1.4, 2, kit.M("#3c82c4"), x, 1.2, z - 1);
  }
  b.build(g);
  addLights(g, night, [[0, 14, 50, AX, 6, AZ], [30, 14, 50, EX, 4, EZ]], "#cfe4ff", 1.3);
  return {
    group: g,
    clip: true,
    keep: [56, 44],
    ground: (_x, z) => (z < -22 ? H + 0.3 : 0.25),
    noTree: (x, z) => z > -48 || Math.hypot(x - 52, z + 62) < 26,
    walk: [[-60, -15.3, 60, -12.7, H + 1.4], [-80, -43, 80, -38, H + 0.3]],
    cam: { yaw: 0.35 },
  };
}

export const BUILD4: Record<string, (night: boolean) => DioModel> = {
  "namsan-cable": namsanCable,
  sebitseom,
  "dongmyo-shrine": dongmyo,
  naksan,
  "tapgol-park": tapgol,
  "olympic-park": olympicPark,
  mongchon: olympicPark,
  "cheonggye-plaza": cheonggye,
  "hannam-leeum": leeum,
  seokchon,
  "busan-cinema-center": busanCinema,
  "the-bay-101": bay101,
  "busan-chinatown": chinatown,
  "choryang-ibagu": choryang,
  "gukje-market": gukje,
  wanggok,
  gwongeumseong,
  ulsanbawi,
  sodol,
};
