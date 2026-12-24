import * as THREE from "three";
import { Batch, beam, glassTex, lathe, makeKit, rng, windowTex, type Kit } from "./dioramaKit";
import { BUILD, V, addLights, ctex, hanokHouse, houseMats, placed, sign, water, type DioModel } from "./dioramaModels";
import { bigTree, rock, stoneMats } from "./dioramaModels2";
import { keepFor, officeMats, polyPavilion, ribbon, smooth, soilSide, terrain, tower } from "./dioramaModels4";
import { pine } from "./sights";

/**
 * 디오라마 6차: 인사동 쌈지길·익선동·광장시장·세운상가·서울숲·윤동주문학관·광화문광장·한강 유람선,
 * 부산(청사포·이기대·다대포 낙조분수·송정·보수동 책방골목), 강원(흔들바위·계조암·비선대·주문진수산시장·안목 커피거리·바다부채길).
 * 단위 m, 앞 = +z.
 */

const seaPlane = (g: THREE.Group, night: boolean, S = 400) => g.add(new THREE.Mesh(new THREE.PlaneGeometry(S, S).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
const litWall = (kit: Kit, night: boolean, bg: string, cols: number, rows: number, seed: number, frame = "#8c8c8c") => {
  const wt = windowTex({ bg, frame, win: "#3d4a5c", lit: night ? "#ffd27a" : undefined, cols, rows, ww: 0.5, wh: 0.48, seed });
  return kit.M("#ffffff", wt, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: wt, emissiveIntensity: 0.45 } : {});
};
const glowM = (kit: Kit, night: boolean, c: string, k = 0.9) => kit.M(c, undefined, night ? { emissive: new THREE.Color(c), emissiveIntensity: k } : {});

/** 등대 (몸 + 등롱 + 지붕) */
function lighthouse(b: Batch, kit: Kit, night: boolean, x: number, y: number, z: number, h: number, r: number, body: string, cap = "#3a3d42") {
  b.add(new THREE.CylinderGeometry(r * 0.75, r, h, 16).translate(x, y + h / 2, z), kit.M(body, undefined, { roughness: 0.6 }));
  b.add(new THREE.CylinderGeometry(r * 0.6, r * 0.6, r * 0.9, 12).translate(x, y + h + r * 0.45, z), new THREE.MeshStandardMaterial({ color: "#fff6c8", emissive: new THREE.Color(night ? "#ffe08a" : "#000"), emissiveIntensity: night ? 2 : 0 }));
  b.add(new THREE.ConeGeometry(r * 0.78, r * 0.7, 12).translate(x, y + h + r * 1.25, z), kit.M(cap));
}

/** 고깃배 (선체 + 조타실), lamps면 오징어잡이 집어등 줄 */
function boat(b: Batch, kit: Kit, night: boolean, x: number, z: number, len: number, col: string, ry = 0, lamps = false) {
  const hull = new THREE.CylinderGeometry(len * 0.17, len * 0.1, len, 6).rotateX(Math.PI / 2).scale(1, 0.55, 1);
  hull.rotateY(ry);
  hull.translate(x, 0.7, z);
  b.add(hull, kit.M(col, undefined, { roughness: 0.5 }));
  const cx = x - Math.sin(ry) * len * 0.15, cz = z - Math.cos(ry) * len * 0.15;
  b.box(len * 0.22, len * 0.14, len * 0.2, kit.M("#f4f5f6"), cx, 1.0, cz, ry);
  if (lamps) {
    const bulb = kit.M("#fff3c4", undefined, night ? { emissive: new THREE.Color("#ffe9a8"), emissiveIntensity: 2.2 } : { roughness: 0.3 });
    for (let k = -3; k <= 3; k++) {
      const px = x + Math.sin(ry) * k * len * 0.12, pz = z + Math.cos(ry) * k * len * 0.12;
      b.add(new THREE.SphereGeometry(len * 0.025, 8, 6).translate(px, 1.0 + len * 0.22, pz), bulb);
    }
    b.add(beam(V(x + Math.sin(ry) * -len * 0.38, 1 + len * 0.24, z + Math.cos(ry) * -len * 0.38), V(x + Math.sin(ry) * len * 0.38, 1 + len * 0.24, z + Math.cos(ry) * len * 0.38), 0.05, 0.05), kit.M("#333"));
  }
}

/** 파도 거품 띠 (물가 선을 따라) */
function foam(g: THREE.Group, pts: [number, number][], w = 2.2) {
  const m = new THREE.Mesh(ribbon(pts, w, () => 0.32), new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.7, roughness: 0.4 }));
  m.userData.foam = true;
  g.add(m);
}

/** 바위 해안: 높은 뭍(top)이 물가 edge(x)에서 벼랑으로 떨어짐. 바위 땅 + 위 잔디 덮개 + 물 */
function cliffCoast(g: THREE.Group, b: Batch, kit: Kit, night: boolean, HX: number, top: number, edge: (x: number) => number, drop = 9) {
  seaPlane(g, night, HX * 2);
  const h = (x: number, z: number) => Math.max(0, top * smooth(edge(x) - z, -1, drop) + Math.sin(x * 0.09 + z * 0.05) * 1.2 * smooth(edge(x) - z, 2, drop + 6));
  const cliff = kit.M("#8e8576", undefined, { roughness: 1, flatShading: true });
  terrain(b, cliff, cliff, HX, HX, 90, h);
  // 위 잔디 덮개 (평평한 곳만)
  const N = 90, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++)
    for (let j = 0; j <= N; j++) {
      const x = -HX + (j * 2 * HX) / N, z = -HX + (i * 2 * HX) / N;
      pos.push(x, h(x, z) + 0.08, z);
    }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const a = i * (N + 1) + j;
      const ys = [a, a + 1, a + N + 1, a + N + 2].map((k) => pos[k * 3 + 1]);
      if (Math.min(...ys) < top * 0.86) continue;
      idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2);
    }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  cg.setIndex(idx);
  cg.computeVertexNormals();
  b.add(cg, kit.M("#6f9a4c", undefined, { roughness: 1 }));
  const fp: [number, number][] = [];
  for (let x = -HX; x <= HX; x += 3) fp.push([x, edge(x) + 1.6]);
  foam(g, fp, 2.4);
  return h;
}

/** 앉은 임금 동상 (익선관·곤룡포, 책을 든 손) */
function seatedKing(b: Batch, mat: THREE.Material, x: number, y: number, z: number, s: number) {
  b.box(2.6 * s, 1.0 * s, 1.6 * s, mat, x, y, z - 0.2 * s);
  b.add(lathe([[0, 1.25], [1.0, 1.3], [1.6, 0.9], [2.6, 0.75], [3.0, 0.82], [3.2, 0.35], [3.35, 0.2]].map(([a, r]) => [a * s, r * s] as [number, number]), 24).translate(x, y + 0.7 * s, z - 0.3 * s), mat);
  const knees = new THREE.SphereGeometry(1, 16, 10);
  knees.scale(1.3 * s, 0.6 * s, 1.1 * s);
  knees.translate(x, y + 1.35 * s, z + 0.6 * s);
  b.add(knees, mat);
  b.add(new THREE.SphereGeometry(0.38 * s, 14, 10).translate(x, y + 4.3 * s, z - 0.25 * s), mat);
  b.add(new THREE.CylinderGeometry(0.36 * s, 0.4 * s, 0.4 * s, 14).translate(x, y + 4.75 * s, z - 0.3 * s), mat);
  b.add(new THREE.SphereGeometry(0.3 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, y + 4.95 * s, z - 0.4 * s), mat);
  for (const sx of [-1, 1]) b.box(0.25 * s, 0.35 * s, 0.05 * s, mat, x + sx * 0.35 * s, y + 4.85 * s, z - 0.7 * s);
  b.box(0.9 * s, 0.12 * s, 0.6 * s, mat, x + 0.5 * s, y + 2.0 * s, z + 0.9 * s, 0.3);
}

/** 서 있는 장군 동상 (갑옷 몸 + 투구 + 큰 칼) */
function standingGeneral(b: Batch, mat: THREE.Material, x: number, y: number, z: number, s: number) {
  b.add(lathe([[0, 0.8], [0.2, 0.9], [1.6, 0.62], [2.9, 0.55], [3.8, 0.68], [4.6, 0.62], [4.9, 0.3], [5.0, 0.2]].map(([a, r]) => [a * s, r * s] as [number, number]), 20).translate(x, y, z), mat);
  b.add(new THREE.SphereGeometry(0.33 * s, 12, 10).translate(x, y + 5.35 * s, z), mat);
  b.add(new THREE.ConeGeometry(0.42 * s, 0.6 * s, 12).translate(x, y + 5.75 * s, z), mat);
  b.add(new THREE.CylinderGeometry(0.06 * s, 0.06 * s, 4.4 * s, 6).translate(x, y + 2.6 * s, z + 0.75 * s), mat);
  b.box(0.5 * s, 0.1 * s, 0.2 * s, mat, x, y + 4.4 * s, z + 0.75 * s);
  for (const sx of [-1, 1]) b.add(beam(V(x + sx * 0.6 * s, y + 4.5 * s, z), V(x + sx * 0.12 * s, y + 4.2 * s, z + 0.75 * s), 0.25 * s, 0.25 * s), mat);
}

/** 사슴 (몸 + 목 + 머리 + 다리, 수컷은 뿔) */
function deer(b: Batch, mat: THREE.Material, x: number, y: number, z: number, ry: number, buck: boolean) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const P = (lx: number, ly: number, lz: number) => V(x + lx * c + lz * s, y + ly, z - lx * s + lz * c);
  const body = new THREE.SphereGeometry(1, 10, 8);
  body.scale(0.32, 0.32, 0.65);
  body.rotateY(ry);
  body.translate(x, y + 0.95, z);
  b.add(body, mat);
  b.add(beam(P(0, 1.05, 0.5), P(0, 1.55, 0.75), 0.14, 0.14), mat);
  b.add(new THREE.SphereGeometry(0.14, 8, 6).scale(1, 0.9, 1.5).translate(P(0, 1.6, 0.85).x, y + 1.6, P(0, 1.6, 0.85).z), mat);
  for (const [lx, lz] of [[-0.16, 0.4], [0.16, 0.4], [-0.16, -0.4], [0.16, -0.4]]) b.add(beam(P(lx, 0, lz), P(lx, 0.85, lz), 0.07, 0.07), mat);
  if (buck) for (const sx of [-1, 1]) b.add(beam(P(sx * 0.06, 1.7, 0.8), P(sx * 0.25, 2.05, 0.7), 0.04, 0.04), mat);
}

// ═════════════════ 서울 ═════════════════

// ───────────────── 인사동 쌈지길: ㅁ자 4층 건물 마당을 나선처럼 돌아 오르는 길 + 옥상 + 인사동길 한옥 가게 ─────────────────
function insadong(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const hm = houseMats(kit, night);
  b.box(96, 0.1, 110, kit.m.paving, 0, 0, 0, 0, [10, 12]);
  const OX = 18, OZ = 14, IX = 8.5, IZ = 5.5, FH = 3.5, F = 4, CZ = -18;
  const wall = litWall(kit, night, "#6b5a4c", 4, 4, 3, "#4a3c30");
  const H = FH * F;
  b.box(OX * 2, H, OZ - IZ, wall, 0, 0, CZ - (OZ + IZ) / 2, 0, [3, 1]);
  b.box(OX * 2, H - FH, OZ - IZ, wall, 0, FH, CZ + (OZ + IZ) / 2, 0, [3, 1]);
  b.box(OX - IX, H, IZ * 2, wall, -(OX + IX) / 2, 0, CZ, 0, [1, 1]);
  b.box(OX - IX, H, IZ * 2, wall, (OX + IX) / 2, 0, CZ, 0, [1, 1]);
  for (const x of [-14, -6, 6, 14]) b.box(1, FH, 1, kit.M("#4a3c30"), x, 0, CZ + OZ - 0.6);
  // 옥상 정원 + 난간
  const roofG = kit.M("#7fb85e", undefined, { roughness: 1 });
  b.box(OX * 2, 0.3, OZ - IZ, roofG, 0, H, CZ - (OZ + IZ) / 2);
  b.box(OX * 2, 0.3, OZ - IZ, roofG, 0, H, CZ + (OZ + IZ) / 2);
  // 마당을 도는 나선 길 (3바퀴 반으로 옥상까지)
  const ax = IX - 1.1, az = IZ - 1.1, per = 4 * (ax + az);
  const at = (u: number): [number, number] => {
    let d = (((u % 1) + 1) % 1) * per;
    if (d < 2 * ax) return [-ax + d, az];
    d -= 2 * ax;
    if (d < 2 * az) return [ax, az - d];
    d -= 2 * az;
    if (d < 2 * ax) return [ax - d, -az];
    d -= 2 * ax;
    return [-ax, -az + d];
  };
  const path = kit.M("#b8a58a", undefined, { roughness: 0.9 });
  const rail = kit.M("#3a3632");
  const loops = 3.5, Ns = 200;
  for (let i = 0; i < Ns; i++) {
    const u0 = (i / Ns) * loops, u1 = ((i + 1) / Ns) * loops;
    const [x0, z0] = at(u0), [x1, z1] = at(u1);
    if (Math.hypot(x1 - x0, z1 - z0) > 3) continue;
    const y0 = 0.15 + (u0 / loops) * H, y1 = 0.15 + (u1 / loops) * H;
    b.add(beam(V(x0, y0, CZ + z0), V(x1, y1, CZ + z1), 2.2, 0.3), path);
    const k = 0.92;
    b.add(beam(V(x0 * k, y0 + 1.0, CZ + z0 * k), V(x1 * k, y1 + 1.0, CZ + z1 * k), 0.06, 0.06), rail);
  }
  b.box(IX * 2, 0.12, IZ * 2, kit.m.paving, 0, 0, CZ);
  sign(g, "쌈지길", true, 1.3, OX - 3, 7, CZ + OZ + 0.3);
  // 인사동길 (앞 가로 길) + 길 건너 한옥 가게 줄 + 양옆 2층 가게
  b.box(96, 0.13, 9, kit.M("#c9bfae", undefined, { roughness: 1 }), 0, 0, 2);
  for (let x = -40; x <= 40; x += 11) placed(g, (bb) => hanokHouse(kit, hm, bb, 9, 6, 2.8, "hipgable", 0, 0), x, 0, 14, Math.PI);
  for (const sx of [-1, 1])
    for (let k = 0; k < 2; k++) {
      const x = sx * (OX + 6 + k * 11);
      b.box(10, 7, 14, litWall(kit, night, ["#d9cbb0", "#cfc6b6"][k], 3, 2, 7 + k), x, 0, CZ + 5, 0, [1, 1]);
      b.box(10, 0.3, 2.5, glowM(kit, night, ["#2f6fd6", "#e8505b"][k]), x, 2.6, CZ + 13);
    }
  b.build(g);
  addLights(g, night, [[0, 3, 6, 0, 6, CZ], [0, 18, CZ, 0, 0, CZ]], "#ffd39a", 1.2);
  return { group: g, keep: [44, 32], walk: [[-44, -1.5, 44, 5.5, 0.13], [-6, CZ - 3, 6, CZ + 3, 0.12]], path: 0, cam: { yaw: 0.45, lift: 1.1 } };
}

// ───────────────── 익선동 한옥거리: 빽빽한 작은 한옥 사이 좁은 골목 + 유리 지붕 카페 + 밤 전구 줄 ─────────────────
function ikseondong(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const hm = houseMats(kit, night);
  b.box(90, 0.1, 90, kit.M("#cfc6b4", undefined, { roughness: 1 }), 0, 0, 0);
  const r = rng(11);
  const rows = [-30, -14, 6, 22];
  rows.forEach((z, j) => {
    for (let x = -36; x <= 36; x += 10.5) {
      const w = 8 + r() * 1.5, d = 6 + r();
      const ry = j % 2 ? Math.PI : 0;
      placed(g, (bb) => {
        hanokHouse(kit, hm, bb, w, d, 2.6, r() < 0.3 ? "gable" : "hipgable", 0, 0);
        if (r() < 0.35) bb.box(w * 0.8, 2.2, 1.6, new THREE.MeshStandardMaterial({ color: "#cfe6f2", transparent: true, opacity: 0.55, roughness: 0.05, emissive: new THREE.Color(night ? "#ffcf8a" : "#000"), emissiveIntensity: night ? 0.8 : 0 }), 0, 0.55, d / 2 + 1.2);
      }, x, 0, z, ry);
    }
  });
  // 골목 돌길 + 전구 줄
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 6, 5), night ? new THREE.MeshBasicMaterial({ color: "#ffd98a" }) : new THREE.MeshStandardMaterial({ color: "#f2e6c2" }), 3 * 40);
  const o = new THREE.Object3D();
  let k = 0;
  for (const z of [-22, -4, 14]) {
    b.box(90, 0.08, 3.2, kit.m.paving, 0, 0.1, z);
    for (let i = 0; i < 40; i++) {
      const x = -42 + i * 2.15;
      o.position.set(x, 3.6 - Math.abs(Math.sin(x * 0.35)) * 0.4, z);
      o.updateMatrix();
      bulbs.setMatrixAt(k++, o.matrix);
    }
    b.add(beam(V(-43, 3.7, z), V(43, 3.7, z), 0.02, 0.02), kit.M("#333"));
  }
  g.add(bulbs);
  b.build(g);
  addLights(g, night, [[0, 10, 40, 0, 0, 0]], "#ffc887", 1.2);
  return { group: g, keep: [42, 38], walk: [[-40, -23, 40, -21, 0.1], [-40, -5, 40, -3, 0.1], [-40, 13, 40, 15, 0.1]], path: 0, cam: { yaw: 0.5, lift: 1.1 } };
}

// ───────────────── 광장시장: 십자 아케이드 지붕 + 가운데 먹거리 노점(빈대떡·김밥 판·김 나는 솥) + 둘레 상가 ─────────────────
function gwangjang(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const E = 50, AW = 12;
  b.box(E * 2, 0.1, E * 2, kit.M("#a59d90", undefined, { roughness: 1 }), 0, 0, 0);
  // 둘레 상가 블록 (네 귀퉁이)
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const cx = sx * (AW / 2 + (E - AW / 2) / 2), cz = sz * (AW / 2 + (E - AW / 2) / 2);
      b.box(E - AW / 2 - 2, 8, E - AW / 2 - 2, litWall(kit, night, "#d8d0c2", 8, 2, sx * 3 + sz, "#7d7469"), cx, 0, cz, 0, [3, 1]);
    }
  // 아케이드 지붕 (박공 반투명 + 철골)
  const panel = new THREE.MeshStandardMaterial({ color: "#efe3c2", transparent: true, opacity: 0.55, roughness: 0.4, side: THREE.DoubleSide, depthWrite: false, emissive: new THREE.Color(night ? "#ffd99a" : "#000"), emissiveIntensity: night ? 0.3 : 0 });
  const steel = kit.M("#5f6870", undefined, { metalness: 0.4 });
  for (const along of ["x", "z"] as const) {
    for (const sd of [-1, 1]) {
      const geo = new THREE.PlaneGeometry(E * 2, AW / 2 + 1.2);
      geo.rotateX(-Math.PI / 2);
      geo.rotateX(sd * 0.42);
      if (along === "x") geo.translate(0, 11.4, sd * (AW / 4 + 0.3));
      else {
        geo.rotateY(Math.PI / 2);
        geo.translate(sd * (AW / 4 + 0.3), 11.4, 0);
      }
      g.add(new THREE.Mesh(geo, panel));
    }
    for (let s = -E; s <= E; s += 6)
      for (const sd of [-1, 1]) {
        const a = along === "x" ? V(s, 8.5, sd * (AW / 2 + 0.4)) : V(sd * (AW / 2 + 0.4), 8.5, s);
        const c = along === "x" ? V(s, 12.9, 0) : V(0, 12.9, s);
        b.add(beam(a, c, 0.25, 0.25), steel);
        b.box(0.3, 8.5, 0.3, steel, a.x, 0, a.z);
      }
  }
  // 가운데 먹거리 노점: 스테인리스 판 + 둘레 의자 + 김 나는 솥
  const steelTop = kit.M("#c9cdd1", undefined, { metalness: 0.6, roughness: 0.3 });
  const tarp = ["#e8742c", "#d9442f", "#f2a51a"];
  const r = rng(7);
  const stalls: [number, number][] = [];
  for (let i = -2; i <= 2; i++) stalls.push([i * 9, -2.6], [i * 9, 2.6]);
  for (let i = -2; i <= 2; i++) if (i) stalls.push([-2.6, i * 9 + (i > 0 ? 6 : -6)], [2.6, i * 9 + (i > 0 ? 6 : -6)]);
  const steam = new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.45, roughness: 1, depthWrite: false });
  for (const [x, z] of stalls) {
    b.box(3.6, 1.0, 2.2, steelTop, x, 0, z);
    b.box(3.4, 0.08, 2.0, kit.M("#e6d2a0"), x, 1.0, z);
    b.add(new THREE.CylinderGeometry(0.4, 0.35, 0.5, 12).translate(x - 1, 1.3, z), kit.M("#7d8790", undefined, { metalness: 0.5 }));
    b.add(new THREE.SphereGeometry(0.5, 8, 6).scale(1, 1.4, 1).translate(x - 1, 2.1, z), steam);
    b.box(4, 0.1, 2.6, kit.M(tarp[Math.floor(r() * 3)]), x, 2.9, z);
    for (const sx of [-1.4, 0, 1.4]) b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.55, 8).translate(x + sx, 0.28, z + Math.sign(z || 1) * 1.6), kit.M("#e8505b"));
  }
  // 가게 앞 물건 (비단·한복 색색)
  const cloth = ["#e8505b", "#3c8dde", "#f9d423", "#46b07a", "#ff7eb6", "#8e6cd8", "#ffffff"];
  for (const sd of [-1, 1])
    for (let s = -E + 4; s < E - 4; s += 3.2) {
      if (Math.abs(s) < AW / 2 + 1) continue;
      b.box(2.4, 2.2, 0.6, kit.M(cloth[Math.floor(r() * cloth.length)]), s, 0, sd * (AW / 2 - 0.6));
      b.box(0.6, 2.2, 2.4, kit.M(cloth[Math.floor(r() * cloth.length)]), sd * (AW / 2 - 0.6), 0, s);
    }
  sign(g, "광장시장", false, 5, 0, 9.4, E - 0.5);
  b.build(g);
  addLights(g, night, [[0, 11, 20, 0, 0, 0], [20, 11, 0, 0, 0, 0]], "#ffd39a", 1.3);
  return { group: g, keep: [E, E], walk: [[-E + 3, -4.5, E - 3, 4.5, 0.1], [-4.5, -E + 3, 4.5, E - 3, 0.1]], path: AW - 2, cam: { yaw: 0.55, lift: 1.05 } };
}

// ───────────────── 세운상가: 1km 길쭉한 상가 건물 + 3층 공중 보행 데크 + 옥상 전망대 + 청계천 건너는 보행교 ─────────────────
function sewoon(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const S = 4, E = 75;
  // 땅 (청계천 물길만 낮음)
  const CZ0 = -26, CZ1 = 4;
  b.box(E * 2, S, E + CZ0, kit.m.granite, 0, 0, (-E + CZ0) / 2, 0, [10, 1]);
  b.box(E * 2, S, E - CZ1, kit.m.granite, 0, 0, (E + CZ1) / 2, 0, [10, 1]);
  b.box(E * 2, 0.1, E + CZ0, kit.M("#5d6166"), 0, S, (-E + CZ0) / 2);
  b.box(E * 2, 0.1, E - CZ1, kit.M("#5d6166"), 0, S, (E + CZ1) / 2);
  b.box(E * 2, 0.45, CZ1 - CZ0 - 10, water(night), 0, 0, (CZ0 + CZ1) / 2);
  for (const z of [CZ0 + 2.5, CZ1 - 2.5]) b.box(E * 2, 0.8, 5, kit.m.paving, 0, 0, z);
  // 상가 두 동 (세운상가 · 청계·대림상가), 콘크리트 8층
  const conc = litWall(kit, night, "#c9c4ba", 3, 8, 12, "#8d877d");
  const blocks: [number, number][] = [[CZ1 + 4, E - 2], [-E + 2, CZ0 - 4]];
  const neon = ["#ff4f7b", "#3ad1ff", "#ffd23a", "#6bff8a"];
  const r = rng(4);
  for (const [z0, z1] of blocks) {
    const cz = (z0 + z1) / 2, L = z1 - z0;
    b.box(26, 28, L, conc, 0, S, cz, 0, [3, 4]);
    for (const sx of [-1, 1]) {
      // 공중 보행 데크 (3층 높이) + 난간
      b.box(4, 0.5, L, kit.M("#b7b0a3"), sx * 15, S + 8.5, cz);
      b.box(0.15, 1.1, L, kit.M("#7d858c"), sx * 16.9, S + 9, cz);
      for (let z = z0 + 3; z < z1; z += 8) b.box(0.6, 8.5, 0.6, kit.M("#a9a39a"), sx * 16.4, S, z);
      // 간판·네온
      for (let z = z0 + 4; z < z1 - 2; z += 7) b.box(0.3, 1.4, 4.5, glowM(kit, night, neon[Math.floor(r() * 4)], 1.2), sx * 13.2, S + 4 + Math.floor(r() * 3) * 4, z);
    }
  }
  // 옥상 전망대 (세운옥상): 나무 데크 + 난간 + 작은 매점
  const RZ0 = CZ1 + 10, RZ1 = CZ1 + 34, RY = S + 28;
  b.box(24, 0.4, RZ1 - RZ0, kit.M("#a8834f"), 0, RY, (RZ0 + RZ1) / 2);
  for (const sx of [-1, 1]) b.box(0.15, 1.1, RZ1 - RZ0, kit.M("#3a3d42"), sx * 12, RY + 0.4, (RZ0 + RZ1) / 2);
  b.box(24, 1.1, 0.15, kit.M("#3a3d42"), 0, RY + 0.4, RZ0);
  b.box(6, 3, 4, kit.M("#e9ecef"), -6, RY + 0.4, RZ1 - 4);
  for (const x of [-4, 0, 4]) b.add(new THREE.CylinderGeometry(1.2, 1.2, 0.1, 12).translate(x + 3, RY + 1.2, RZ0 + 8), kit.M("#ffffff"));
  // 청계천을 건너는 보행교 (데크 높이)
  for (const sx of [-1, 1]) {
    b.box(4, 0.6, CZ1 - CZ0 + 10, kit.M("#e6e9ec"), sx * 15, S + 8.5, (CZ0 + CZ1) / 2);
    for (const z of [CZ0 + 4, CZ1 - 4]) b.box(0.8, S + 8.5, 0.8, kit.M("#cfd3d6"), sx * 15, 0, z);
  }
  b.build(g);
  addLights(g, night, [[0, RY + 6, RZ0 - 10, 0, RY, RZ0 + 10], [30, 10, 0, 0, 2, (CZ0 + CZ1) / 2]], "#ffd8a8", 1.3);
  return {
    group: g,
    keep: [26, E - 6],
    ground: (_x, z) => (z > CZ0 && z < CZ1 ? (z < CZ0 + 5 || z > CZ1 - 5 ? 0.8 : 0.45) : S + 0.1),
    noTree: (x, z) => Math.abs(x) < 30 || (z > CZ0 - 2 && z < CZ1 + 2),
    walk: [[-16.8, -60, -13.2, 60, S + 8.75], [13.2, -60, 16.8, 60, S + 8.75], [-10, RZ0 + 2, 10, RZ1 - 6, RY + 0.4], [-60, CZ0 + 1, 60, CZ0 + 4, 0.8]],
    cam: { yaw: 0.7, lift: 0.8 },
  };
}

// ───────────────── 서울숲: 사슴 방사장 위를 지나는 보행 다리 + 거울연못 + 군마상 + 숲 ─────────────────
function seoulForest(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  b.box(80, 0.1, 80, sm.grass, 0, 0, 0);
  // 사슴 방사장 (울타리 + 흙빛 풀밭)
  const DZ0 = -44, DZ1 = -8, DX = 34;
  b.box(DX * 2, 0.14, DZ1 - DZ0, kit.M("#a9b56a", undefined, { roughness: 1 }), 0, 0, (DZ0 + DZ1) / 2);
  const fence = kit.M("#6a4a33");
  for (let x = -DX; x <= DX; x += 2.5) for (const z of [DZ0, DZ1]) b.box(0.15, 1.8, 0.15, fence, x, 0, z);
  for (let z = DZ0; z <= DZ1; z += 2.5) for (const x of [-DX, DX]) b.box(0.15, 1.8, 0.15, fence, x, 0, z);
  for (const y of [0.7, 1.5]) {
    for (const z of [DZ0, DZ1]) b.box(DX * 2, 0.08, 0.08, fence, 0, y, z);
    for (const x of [-DX, DX]) b.box(0.08, 0.08, DZ1 - DZ0, fence, x, y, (DZ0 + DZ1) / 2);
  }
  const fur = kit.M("#9a6a3e", undefined, { roughness: 0.9 });
  const r = rng(13);
  for (let i = 0; i < 9; i++) deer(b, fur, -26 + r() * 52, 0.1, DZ0 + 4 + r() * (DZ1 - DZ0 - 8), r() * 6.28, i % 3 === 0);
  for (const [x, z, s] of [[-20, -30, 1], [14, -20, 2], [24, -38, 3]] as const) bigTree(b, sm.bark, sm.leaf, x, z, 11, 6, s);
  // 보행 다리 (방사장 위 6m, 굽은 데크)
  const br: [number, number][] = [];
  for (let z = 10; z >= -40; z -= 3) br.push([Math.sin(z * 0.05) * 8, z]);
  b.add(ribbon(br, 3.2, () => 6), kit.M("#b9a27f"));
  for (let i = 0; i < br.length; i += 3) b.add(new THREE.CylinderGeometry(0.3, 0.3, 6, 8).translate(br[i][0], 3, br[i][1]), kit.M("#d5d9dd"));
  // 거울연못 (얕은 네모 물 + 둘레 돌)
  b.box(30, 0.3, 16, kit.m.stoneLight, -22, 0, 26);
  b.box(28, 0.32, 14, water(night), -22, 0.01, 26);
  // 군마상 (청동 말 셋)
  const bronze = sm.bronze;
  b.box(14, 1.2, 6, kit.m.granite, 28, 0, 24);
  for (let k = 0; k < 3; k++) {
    const x = 23 + k * 5, y = 1.2;
    b.add(new THREE.SphereGeometry(1, 10, 8).scale(0.5, 0.55, 1.2).translate(x, y + 1.6, 24), bronze);
    b.add(beam(V(x, y + 1.9, 25), V(x, y + 2.9, 25.9), 0.4, 0.4), bronze);
    b.add(new THREE.SphereGeometry(0.3, 8, 6).scale(1, 1, 1.6).translate(x, y + 3.0, 26.3), bronze);
    for (const [lx, lz] of [[-0.3, 0.8], [0.3, 0.8], [-0.3, -0.8], [0.3, -0.8]]) b.add(beam(V(x + lx, y, 24 + lz), V(x + lx, y + 1.3, 24 + lz), 0.15, 0.15), bronze);
  }
  // 산책길
  b.add(ribbon([[-40, 38], [-20, 35], [0, 38], [20, 35], [40, 38]], 4, () => 0.12), kit.M("#d9cdb4"));
  b.build(g);
  addLights(g, night, [[0, 12, 20, 0, 0, -26]], "#ffe3b0", 1);
  return {
    group: g,
    keep: [36, 36],
    clip: true,
    noTree: (x, z) => (Math.abs(x) < DX + 2 && z > DZ0 - 2 && z < DZ1 + 14) || Math.abs(x - Math.sin(z * 0.05) * 8) < 6 || (Math.abs(x + 22) < 17 && Math.abs(z - 26) < 10) || (Math.abs(x - 28) < 9 && Math.abs(z - 24) < 5) || Math.abs(z - 37) < 4,
    forest: true,
    walk: [[-4, -40, 4, 8, 6.15], [-38, 35, 38, 39, 0.12]],
    cam: { yaw: 0.4 },
  };
}

// ───────────────── 윤동주문학관·시인의 언덕: 물탱크를 고친 흰 건물(열린 우물·닫힌 우물) + 언덕 길·소나무·시비 ─────────────────
function yundongju(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const HX = 60, FZ = 16;
  const h = (x: number, z: number) => (z > FZ ? 0 : Math.min(28, (FZ - z) * 0.55 + Math.sin(x * 0.07) * 1.5 * smooth(FZ - z, 0, 10)));
  terrain(b, sm.grass, soilSide(kit), HX, HX, 60, h);
  // 자하문로 (앞)
  b.box(HX * 2, 0.15, 12, kit.M("#5d6166"), 0, 0, 34);
  b.box(HX * 2, 0.17, 5, kit.m.paving, 0, 0, 25);
  // 문학관: 비탈에 박힌 흰 상자 + 열린 우물(지붕 없는 물탱크) + 닫힌 우물
  const white = kit.M("#f2f1ec", undefined, { roughness: 0.8 });
  b.box(22, 6.5, 12, white, -4, 0, FZ - 4, 0, [3, 1]);
  b.box(4, 2.4, 0.2, kit.M("#2b2f33", undefined, night ? { emissive: new THREE.Color("#ffcf8a"), emissiveIntensity: 0.6 } : {}), -10, 0.2, FZ + 2.05);
  const OY = h(0, FZ - 14);
  for (const [x, z, w, top] of [[-6, FZ - 14, 9, false], [6, FZ - 14, 9, true]] as const) {
    b.box(w, 0.4, 0.5, white, x, OY + 5, z - w / 2);
    for (const [dx, dz, ww, dd] of [[0, -w / 2, w, 0.5], [0, w / 2, w, 0.5], [-w / 2, 0, 0.5, w], [w / 2, 0, 0.5, w]] as const) b.box(ww, OY + 5.5 - 0, dd, kit.M("#d9d6cd"), x + dx, 0, z + dz);
    if (top) b.box(w, 0.4, w, white, x, OY + 5.5, z);
    else b.box(w - 0.6, 0.12, w - 0.6, kit.m.paving, x, OY - 0.3, z);
  }
  sign(g, "윤동주문학관", false, 4.5, -4, 4.8, FZ + 2.1);
  // 시인의 언덕: 오르는 길 + 시비 + 소나무 + 정자 쉼터
  const path: [number, number][] = [];
  for (let z = FZ - 4; z > -55; z -= 3) path.push([18 + Math.sin(z * 0.08) * 8, z]);
  b.add(ribbon(path, 2.4, (x, z) => h(x, z) + 0.12), kit.M("#d9cdb4"));
  const px = 14, pz = -34, py = h(px, pz);
  b.box(2.2, 1.6, 0.5, kit.m.granite, px, py, pz);
  b.box(2.6, 0.3, 1.0, kit.m.granite, px, py - 0.1, pz);
  for (const [x, z, hh, l] of [[6, -30, 9, 0.2], [24, -40, 11, -0.15], [-8, -44, 10, 0.1], [30, -22, 8, 0.25]] as const) placed(g, (bb) => pine(bb, sm.bark, sm.needle, hh, l), x, h(x, z), z);
  placed(g, (bb) => polyPavilion(kit, bb, 6, 2.0, 0.5, 2.6, 2.2, false), -24, h(-24, -38), -38);
  b.build(g);
  addLights(g, night, [[0, 6, 30, -4, 3, FZ - 4], [20, h(20, -20) + 8, -10, 14, h(14, -34), -34]], "#ffe3b0", 1.2);
  return {
    group: g,
    keep: keepFor(HX),
    forest: true,
    ground: h,
    noTree: (x, z) => z > FZ - 22 || Math.abs(x - 18 - Math.sin(z * 0.08) * 8) < 4 || Math.hypot(x + 24, z + 38) < 5 || Math.hypot(x - 14, z + 34) < 4,
    walk: [[-50, 23, 50, 27, 0.17], [12, -50, 24, 8, 0]],
    cam: { yaw: 0.45, lift: 0.8 },
  };
}

// ───────────────── 광화문광장: 이순신 장군상·거북선·분수 → 세종대왕상 → 광화문 ─────────────────
function gwanghwamunSquare(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const SW = 30, E = 80;
  b.box(SW * 2, 0.15, E * 2, kit.m.paving, 0, 0, 0, 0, [8, 16]);
  for (const sx of [-1, 1]) {
    b.box(22, 0.1, E * 2, kit.M("#4f5357"), sx * (SW + 11), 0, 0);
    for (let z = -E + 4; z < E; z += 8) b.box(0.25, 0.12, 4, kit.M("#e8e8e8"), sx * (SW + 11), 0, z);
  }
  // 이순신 장군상 (높은 받침 위 칼 든 장군) + 거북선
  const IZ = 46;
  const bronzeDark = kit.M("#3f3a33", undefined, { roughness: 0.45, metalness: 0.6 });
  b.box(6, 1.5, 6, kit.m.granite, 0, 0, IZ);
  b.add(new THREE.CylinderGeometry(1.6, 2.4, 9.5, 4).rotateY(Math.PI / 4).translate(0, 1.5 + 4.75, IZ), kit.m.stoneLight);
  standingGeneral(b, bronzeDark, 0, 11, IZ, 1.25);
  const ts = new THREE.CylinderGeometry(1.4, 0.9, 7, 8).rotateX(Math.PI / 2).scale(1, 0.6, 1).translate(0, 1.0, IZ + 9);
  b.add(ts, bronzeDark);
  b.add(new THREE.SphereGeometry(1.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 2.2).translate(0, 1.6, IZ + 9), bronzeDark);
  // 분수 (바닥 물줄기 두 줄)
  const jetM = new THREE.MeshStandardMaterial({ color: "#e6f4ff", transparent: true, opacity: 0.7, roughness: 0.2, emissive: new THREE.Color(night ? "#7ec8ff" : "#000"), emissiveIntensity: night ? 1 : 0 });
  const jets: THREE.Mesh[] = [];
  for (const sx of [-1, 1])
    for (let k = 0; k < 12; k++) {
      const j = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 1, 6).translate(0, 0.5, 0), jetM);
      j.position.set(sx * 7, 0.15, IZ - 14 + k * 2.6);
      g.add(j);
      jets.push(j);
    }
  // 세종대왕상 (앉은 금빛 동상)
  const gold = kit.M("#b8913a", undefined, { roughness: 0.35, metalness: 0.75 });
  b.box(9, 2.6, 7, kit.m.granite, 0, 0, 0, 0, [2, 0.6]);
  b.box(10, 0.4, 8, kit.m.stoneLight, 0, 2.6, 0);
  seatedKing(b, gold, 0, 3, 0, 1.3);
  // 해치마당·화단 줄
  for (const sx of [-1, 1]) for (let z = -40; z < 40; z += 10) b.box(3, 0.6, 7, kit.M("#5f9a45"), sx * 22, 0, z);
  b.build(g);
  // 광화문 (기존 정밀 모형을 광장 끝에)
  const gate = BUILD.gwanghwamun(night).group;
  gate.position.set(0, 0, -E + 10);
  g.add(gate);
  addLights(g, night, [[0, 2, IZ - 10, 0, 12, IZ], [0, 2, 8, 0, 6, 0]], "#ffe1a8", 1.6);
  return {
    group: g,
    keep: [SW + 22, E],
    path: 0,
    walk: [[-26, -40, 26, 70, 0.15]],
    cam: { yaw: 0.55, lift: 0.75 },
    update: (t) => jets.forEach((j, i) => (j.scale.y = 1.2 + 2.2 * Math.max(0, Math.sin(t * 2 + i * 0.5)))),
  };
}

// ───────────────── 한강 유람선: 여의도 선착장 + 3층 유람선이 강을 오감 + 뒤로 63빌딩·마포대교 (실제 크기의 30%) ─────────────────
function hangangCruise(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const SC = 0.3;
  const m = new THREE.Group();
  m.scale.setScalar(SC);
  g.add(m);
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const HX = 230, BZ = -40;
  m.add(new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HX * 2).rotateX(-Math.PI / 2).translate(0, 1, 0), water(night)));
  // 여의도 둔치 (뒤) + 강변 길
  b.box(HX * 2, 4, HX + BZ, sm.grass, 0, 0, (-HX + BZ) / 2);
  b.box(HX * 2, 0.1, 10, kit.M("#d9cdb4"), 0, 4, BZ - 8);
  b.box(HX * 2, 4.2, 4, kit.m.granite, 0, 0, BZ - 1);
  // 선착장 (뜬 바지선 위 2층 유리 건물 + 다리)
  const gl = kit.M("#ffffff", glassTex({ glass: "#4f6f8a", glass2: "#86a7c2", mullion: "#eef2f5", floors: 2, cols: 10, lit: night ? "#ffe2a8" : undefined, seed: 4 }), { roughness: 0.2, metalness: 0.3 });
  b.box(70, 2.4, 26, kit.M("#e3e6e8"), -40, 0, BZ + 22);
  b.box(54, 10, 18, gl, -40, 2.4, BZ + 20, 0, [6, 1]);
  b.box(58, 1, 22, kit.M("#3c82c4"), -40, 12.4, BZ + 20);
  b.box(6, 0.6, 14, kit.M("#d5d9dd"), -40, 3.6, BZ + 5);
  // 63빌딩 (금빛 유리, 위로 좁아지는 몸)
  const gold = kit.M("#ffffff", glassTex({ glass: "#b48a3a", glass2: "#e2bd68", mullion: "#7d5e24", floors: 60, cols: 12, lit: night ? "#ffe9b8" : undefined, seed: 6 }), { roughness: 0.15, metalness: 0.6 });
  const t63 = new THREE.CylinderGeometry(14, 30, 249, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.5).translate(120, 4 + 124.5, -170);
  b.add(t63, gold);
  const om = officeMats(kit, night);
  for (const [x, z, H] of [[40, -180, 120], [-20, -170, 90], [-90, -190, 150], [180, -120, 70], [-160, -150, 110]] as const) tower(b, om.glass, x, 4, z, 36, H, 30);
  // 마포대교 (왼쪽, 강을 가로지름)
  b.box(30, 3, HX * 2, kit.M("#d5d9dd"), -180, 16, 0);
  for (let z = -HX + 20; z < HX; z += 60) b.box(8, 16, 10, kit.M("#bfc3c6"), -180, 0, z);
  b.build(m);
  // 유람선 (3층, 흰 몸 + 파란 띠, 강을 따라 오감)
  const ship = new THREE.Group();
  const sb = new Batch();
  const hull = new THREE.CylinderGeometry(7, 5, 56, 8, 1).rotateZ(Math.PI / 2).scale(1, 0.5, 1);
  sb.add(hull, kit.M("#f4f5f6", undefined, { roughness: 0.4 }));
  sb.box(56, 0.8, 10, kit.M("#2856b8"), 0, 2.2, 0);
  sb.box(44, 4, 11, litWall(kit, night, "#f4f5f6", 10, 1, 21), -2, 3, 0, 0, [4, 1]);
  sb.box(34, 3.6, 10, litWall(kit, night, "#f4f5f6", 8, 1, 22), -4, 7, 0, 0, [3, 1]);
  sb.box(18, 3, 8, kit.M("#e9ecef"), -6, 10.6, 0);
  sb.box(4, 4, 4, kit.M("#2856b8"), -10, 13.6, 0);
  sb.build(ship);
  m.add(ship);
  addLights(m, night, [[0, 40, 120, 0, 0, 60], [-40, 30, 40, -40, 6, BZ + 20]], "#ffd8a8", 7);
  return {
    group: g,
    mini: SC,
    keep: keepFor(HX * SC),
    clip: true,
    ground: (_x, z) => (z < BZ * SC ? 4.1 * SC : 1 * SC),
    noTree: (x, z) => z > (BZ - 16) * SC || (Math.abs(x - 40 * SC) < 170 * SC && z < -130 * SC),
    walk: [[-200 * SC, (BZ - 12) * SC, 200 * SC, (BZ - 4) * SC, 0], [-62 * SC, (BZ + 12) * SC, -18 * SC, (BZ + 32) * SC, 2.4 * SC]],
    cam: { yaw: 0.35, lift: 0.6 },
    update: (t) => {
      const s = (t * 0.012) % 2, u = s < 1 ? s : 2 - s;
      ship.position.set(-150 + u * 330, 1, 60);
      ship.rotation.y = s < 1 ? 0 : Math.PI;
    },
  };
}

// ═════════════════ 부산 ═════════════════

// ───────────────── 청사포: 작은 포구 + 빨강·하양 쌍둥이 등대 + 바다 위 다릿돌전망대 + 해변열차 ─────────────────
function cheongsapo(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  seaPlane(g, night);
  const H = 5, EZ = -10;
  b.box(400, H, 150, kit.m.granite, 0, 0, EZ - 75, 0, [30, 1]);
  b.box(400, 0.2, 150, sm.grass, 0, H, EZ - 75);
  b.box(400, 0.1, 8, kit.M("#5d6166"), 0, H + 0.2, EZ - 30);
  // 해변열차 선로 (물가 위)
  b.box(400, 0.5, 4, kit.M("#7b6a5a"), 0, H + 0.2, EZ - 6);
  for (const sx of [-0.8, 0.8]) b.box(400, 0.2, 0.15, kit.M("#9aa3ad", undefined, { metalness: 0.6 }), 0, H + 0.7, EZ - 6 + sx);
  // 마을 (낮은 집, 색 지붕)
  const r = rng(5);
  const roofs = ["#3b6ea8", "#c0563f", "#2f8f6a", "#e0b23c"];
  for (let x = -70; x < 70; x += 9 + r() * 3)
    for (const z of [EZ - 18, EZ - 42, EZ - 52]) {
      if (Math.abs(x - 40) < 10 && z < EZ - 30) continue;
      const hh = 3 + r() * 4;
      b.box(7, hh, 7, litWall(kit, night, "#f1ece2", 2, 1, Math.round(x * 3 + z)), x, H + 0.2, z, 0, [1, 1]);
      b.box(7.4, 0.4, 7.4, kit.M(roofs[Math.floor(r() * 4)]), x, H + 0.2 + hh, z);
    }
  // 방파제 둘 + 쌍둥이 등대
  b.box(6, 3, 50, kit.m.stoneLight, -36, 0, EZ + 25);
  b.box(36, 3, 6, kit.m.stoneLight, -20, 0, EZ + 50);
  b.box(6, 3, 34, kit.m.stoneLight, 20, 0, EZ + 17);
  lighthouse(b, kit, night, -4, 3, EZ + 50, 9, 1.6, "#d8342b");
  lighthouse(b, kit, night, 20, 3, EZ + 36, 9, 1.6, "#f7f7f5");
  // 포구 안 고깃배
  for (const [x, z, ry] of [[-20, EZ + 20, 0.3], [-10, EZ + 30, -0.2], [2, EZ + 14, 1.2], [-24, EZ + 36, 1.6]] as const) boat(b, kit, night, x, z, 9, ["#3c82c4", "#f4f5f6", "#46b07a", "#e8505b"][Math.floor(r() * 4)], ry);
  // 다릿돌전망대: 물가에서 바다로 뻗어 나간 굽은 데크 (끝은 유리 바닥)
  const sk: [number, number][] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    sk.push([52 + Math.sin(t * 2.6) * 12, EZ - 2 + t * 70]);
  }
  b.add(ribbon(sk, 4, () => H + 6), kit.M("#e6e9ec"));
  for (let i = 0; i < sk.length; i += 2) b.add(new THREE.CylinderGeometry(0.5, 0.6, H + 6, 10).translate(sk[i][0], (H + 6) / 2, sk[i][1]), kit.M("#d5d9dd"));
  const tipX = sk[sk.length - 1][0], tipZ = sk[sk.length - 1][1];
  b.add(new THREE.CylinderGeometry(5, 5, 0.3, 24).translate(tipX, H + 6.1, tipZ), new THREE.MeshStandardMaterial({ color: "#a9d8f0", transparent: true, opacity: 0.6, roughness: 0.05 }));
  b.build(g);
  // 해변열차
  const train = new THREE.Group();
  const tb = new Batch();
  for (let k = 0; k < 2; k++) {
    tb.box(11, 3.2, 3, kit.M(["#f2c12e", "#e8505b"][k], undefined, { roughness: 0.4 }), k * 11.6, 0, 0);
    tb.box(10, 1.2, 3.05, kit.M("#2c3e50", undefined, { roughness: 0.15, emissive: new THREE.Color(night ? "#ffd99a" : "#000"), emissiveIntensity: night ? 0.8 : 0 }), k * 11.6, 1.6, 0);
  }
  tb.build(train);
  g.add(train);
  addLights(g, night, [[0, 14, 70, -4, 6, EZ + 50], [52, 16, 80, 52, H + 6, EZ + 40]], "#cfe4ff", 1.3);
  return {
    group: g,
    clip: true,
    keep: [60, 50],
    ground: (_x, z) => (z < EZ ? H + 0.2 : 0.25),
    noTree: (_x, z) => z > EZ - 60,
    walk: [[-60, EZ - 34, 60, EZ - 26, H + 0.3], [48, EZ + 4, 60, EZ + 64, H + 6.15]],
    cam: { yaw: 0.5 },
    update: (t) => train.position.set(((t * 6) % 220) - 110, H + 0.7, EZ - 6),
  };
}

// ───────────────── 이기대: 해안 벼랑 + 벼랑 따라 데크 길 + 후미진 곳을 건너는 출렁다리 + 농바위 ─────────────────
function igidae(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const HX = 80, TOP = 26;
  const edge = (x: number) => 4 + Math.sin(x * 0.06) * 6 - 22 * Math.exp(-((x / 14) ** 2));
  const h = cliffCoast(g, b, kit, night, HX, TOP, edge, 10);
  // 벼랑 중턱 데크 길 + 난간
  const deck: [number, number][] = [];
  for (let x = -HX + 4; x <= HX - 4; x += 3) {
    if (Math.abs(x) < 18) continue;
    deck.push([x, edge(x) - 0.5]);
  }
  const wood = kit.M("#a8834f");
  const left = deck.filter(([x]) => x < 0), right = deck.filter(([x]) => x > 0);
  for (const part of [left, right]) {
    b.add(ribbon(part, 2.4, () => 9), wood);
    for (const [x, z] of part) b.add(new THREE.CylinderGeometry(0.12, 0.12, 9, 5).translate(x, 4.5, z + 0.8), kit.M("#6a4a33"));
  }
  // 출렁다리 (후미 건너 처지는 다리 + 줄)
  const A = V(-18, 12, edge(-18) - 2), C = V(18, 12, edge(18) - 2);
  const sag = (t: number) => V(A.x + (C.x - A.x) * t, A.y - Math.sin(Math.PI * t) * 2.5, A.z + (C.z - A.z) * t - Math.sin(Math.PI * t) * 6);
  for (let i = 0; i < 20; i++) {
    b.add(beam(sag(i / 20), sag((i + 1) / 20), 2, 0.2), wood);
    for (const sd of [-1, 1]) {
      const p = sag(i / 20), q = sag((i + 1) / 20);
      b.add(beam(V(p.x, p.y + 1.2, p.z + sd), V(q.x, q.y + 1.2, q.z + sd), 0.06, 0.06), kit.M("#d5d9dd"));
    }
  }
  for (const p of [A, C]) b.box(1.2, 12, 1.2, kit.m.stoneLight, p.x, 0, p.z + 1);
  // 농바위 (바다 쪽 층층 바위 기둥)
  const cliff = kit.M("#7d7466", undefined, { roughness: 1, flatShading: true });
  for (let k = 0; k < 4; k++) rock(b, cliff, 46 + k * 0.4, 2 + k * 4.2, 34, 3.6 - k * 0.5, 2.4, 3.2 - k * 0.4, 800 + k);
  for (let i = 0; i < 16; i++) rock(b, cliff, -70 + i * 9, 0.6, edge(-70 + i * 9) + 3 + (i % 3), 2.4, 1.4, 2, 820 + i);
  b.build(g);
  addLights(g, night, [[0, 30, 60, 0, 10, edge(0)]], "#cfe4ff", 1.4);
  return {
    group: g,
    keep: keepFor(HX),
    forest: true,
    ground: h,
    noTree: (x, z) => h(x, z) < TOP * 0.9 || z > edge(x) - 6,
    walk: [[-60, -60, 60, -40, 0]],
    cam: { yaw: 0.25, lift: 0.75 },
  };
}

// ───────────────── 다대포: 넓은 모래톱 + 꿈의 낙조분수(둥근 분수, 밤엔 색 물줄기) + 숲 우거진 몰운대 ─────────────────
function dadaepo(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  seaPlane(g, night);
  b.box(400, 0.6, 90, sm.sand, 0, 0, 5);
  b.box(400, 0.62, 20, kit.M("#b9ad94", undefined, { roughness: 0.6 }), 0, 0, 40);
  b.box(400, 1.2, 150, sm.grass, 0, 0, -115);
  b.box(400, 0.1, 6, kit.M("#cfc8bb"), 0, 1.2, -44);
  foam(g, Array.from({ length: 41 }, (_, i) => [-200 + i * 10, 52 + Math.sin(i) * 0.6] as [number, number]), 3);
  // 꿈의 낙조분수: 둥근 못 + 둘레 계단 + 물줄기 (가운데 높고 둘레 낮게)
  const FZ = -70, FR = 22;
  b.add(new THREE.CylinderGeometry(FR + 4, FR + 5, 1.2, 48).translate(0, 0.6, FZ), kit.m.stoneLight);
  b.add(new THREE.CylinderGeometry(FR, FR, 0.3, 48).translate(0, 1.2, FZ), water(night));
  const jets: { m: THREE.Mesh; mat: THREE.MeshStandardMaterial; k: number; ring: number }[] = [];
  let k = 0;
  for (const [ring, n, R] of [[0, 1, 0], [1, 8, 6], [2, 16, 12], [3, 28, 18]] as const)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const mat = new THREE.MeshStandardMaterial({ color: "#e6f4ff", transparent: true, opacity: 0.75, roughness: 0.2, emissive: new THREE.Color("#000") });
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.35, 1, 6).translate(0, 0.5, 0), mat);
      m.position.set(Math.cos(a) * R, 1.3, FZ + Math.sin(a) * R);
      g.add(m);
      jets.push({ m, mat, k: k++, ring });
    }
  // 몰운대 (오른쪽 바다로 뻗은 숲 언덕)
  b.add(lathe([[0, 46], [10, 36], [22, 18], [28, 0.01]], 32).scale(1, 1, 1.3).translate(150, 0, -10), kit.M("#4f7d3c", undefined, { roughness: 1, flatShading: true }));
  const r = rng(9);
  for (let i = 0; i < 26; i++) rock(b, kit.M("#7d7466", undefined, { flatShading: true }), 110 + r() * 80, 1, -60 + r() * 100, 2 + r() * 3, 1.5 + r() * 2, 2 + r() * 2, 900 + i);
  b.build(g);
  addLights(g, night, [[0, 16, FZ + 40, 0, 2, FZ]], "#ffd39a", 1.4);
  return {
    group: g,
    clip: true,
    keep: [60, 80],
    ground: (_x, z) => (z < -40 ? 1.2 : 0.6),
    noTree: (x, z) => z > -44 || Math.hypot(x, z - FZ) < FR + 10,
    walk: [[-80, -10, 80, 34, 0.6], [-40, -47, 40, -41, 1.3], [-30, FZ + FR + 6, 30, FZ + FR + 12, 1.2]],
    cam: { yaw: 0.35 },
    update: (t) =>
      jets.forEach((j) => {
        const ph = Math.sin(t * 1.4 - j.ring * 0.9);
        j.m.scale.y = (j.ring === 0 ? 14 : 9 - j.ring * 1.6) * (0.55 + 0.45 * ph);
        if (night) {
          j.mat.emissive.setHSL((t * 0.08 + j.ring * 0.18 + j.k * 0.01) % 1, 0.9, 0.5);
          j.mat.emissiveIntensity = 1.3;
        }
      }),
  };
}

// ───────────────── 송정해수욕장: 완만한 모래 활 + 서핑 보드 + 오른쪽 죽도공원 언덕 위 육각정(송일정) ─────────────────
function songjeong(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  seaPlane(g, night);
  const shore = (x: number) => 10 + 16 * (1 - (x / 110) ** 2);
  const sand = new THREE.Shape();
  sand.moveTo(-200, -40);
  sand.lineTo(200, -40);
  sand.lineTo(200, shore(110));
  for (let x = 110; x >= -110; x -= 10) sand.lineTo(x, shore(x));
  sand.lineTo(-200, shore(-110));
  const sg = new THREE.ExtrudeGeometry(sand, { depth: 0.6, bevelEnabled: false });
  sg.rotateX(Math.PI / 2);
  sg.translate(0, 0.6, 0);
  b.add(sg, sm.sand);
  b.box(400, 1.2, 140, sm.grass, 0, 0, -110);
  b.box(400, 0.1, 8, kit.M("#cfc8bb"), 0, 1.2, -36);
  for (let k = 0; k < 3; k++) foam(g, Array.from({ length: 23 }, (_, i) => [-110 + i * 10, shore(-110 + i * 10) + 3 + k * 9] as [number, number]), 1.6);
  // 서핑하는 사람 (보드 + 사람)
  const r = rng(3);
  const boards = ["#f9a826", "#3c8dde", "#e8505b", "#ffffff", "#46b07a"];
  const surfers: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) {
    const sgp = new THREE.Group();
    const sb = new Batch();
    sb.box(0.6, 0.12, 2.2, kit.M(boards[i % 5]), 0, 0, 0);
    if (i % 2 === 0) {
      sb.add(new THREE.CylinderGeometry(0.18, 0.22, 1.1, 6).translate(0, 0.65, 0), kit.M("#1c2b3a"));
      sb.add(new THREE.SphereGeometry(0.16, 8, 6).translate(0, 1.35, 0), kit.M("#f1c9a5"));
    } else sb.add(new THREE.CylinderGeometry(0.18, 0.18, 0.9, 6).rotateX(Math.PI / 2).translate(0, 0.3, 0), kit.M("#1c2b3a"));
    sb.build(sgp);
    sgp.position.set(-70 + r() * 140, 0.3, shore(0) + 12 + r() * 26);
    sgp.rotation.y = Math.PI + (r() - 0.5);
    g.add(sgp);
    surfers.push(sgp);
  }
  // 망루 (구조대)
  b.box(3, 0.3, 3, kit.M("#e8505b"), -20, 3.6, 14);
  for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) b.box(0.2, 3.6, 0.2, kit.M("#ffffff"), -20 + dx, 0.6, 14 + dz);
  // 죽도공원 (오른쪽 바위 언덕 + 송림 + 육각정)
  const JX = 118, JZ = 30;
  b.add(lathe([[0, 30], [6, 24], [12, 14], [15, 0.01]], 28).translate(JX, 0, JZ), kit.M("#4f7d3c", undefined, { roughness: 1, flatShading: true }));
  for (let i = 0; i < 20; i++) rock(b, kit.M("#7d7466", undefined, { flatShading: true }), JX + Math.cos(i * 0.6) * 30, 1, JZ + Math.sin(i * 0.6) * 30, 3, 2.4, 3, 600 + i);
  placed(g, (bb) => polyPavilion(kit, bb, 6, 2.6, 0.6, 3, 2.8, false), JX, 15, JZ);
  for (let i = 0; i < 10; i++) placed(g, (bb) => pine(bb, sm.bark, sm.needle, 7 + r() * 3, (r() - 0.5) * 0.5), JX + Math.cos(i * 0.63) * 15, 15 - 3 * (Math.abs(Math.cos(i * 0.63)) * 0.5), JZ + Math.sin(i * 0.63) * 15);
  b.build(g);
  addLights(g, night, [[0, 10, 0, 0, 0, 30], [JX - 20, 25, JZ + 30, JX, 15, JZ]], "#ffe2a8", 1.2);
  return {
    group: g,
    clip: true,
    keep: [100, 50],
    ground: (x, z) => (z < -30 ? 1.2 : z < shore(x) ? 0.6 : 0.25),
    noTree: (_x, z) => z > -42,
    walk: [[-90, -20, 90, 8, 0.6], [-100, -39, 100, -33, 1.3]],
    cam: { yaw: 0.25 },
    update: (t) => surfers.forEach((s, i) => (s.position.y = 0.3 + Math.sin(t * 1.6 + i) * 0.25)),
  };
}

// ───────────────── 보수동 책방골목: 좁은 골목 양옆 헌책방 (천장까지 쌓은 책) + 차양 + 끝 계단 ─────────────────
function bosuBooks(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const books = kit.M("#ffffff", ctex(256, 256, (x, w) => {
    const cols = ["#8e2d2b", "#2d4f8e", "#d9a82a", "#3e7a5a", "#6b4a8e", "#e0d6c2", "#2a2a2a", "#b85a2a", "#5a7d9a"];
    const r = rng(5);
    for (let row = 0; row < 8; row++) {
      let cx = 0;
      while (cx < w) {
        const bw = 5 + r() * 9;
        x.fillStyle = cols[Math.floor(r() * cols.length)];
        x.fillRect(cx, row * 32 + 3 + r() * 4, bw - 1, 28);
        cx += bw;
      }
      x.fillStyle = "#5a3e28";
      x.fillRect(0, row * 32 + 30, w, 2);
    }
  }), night ? { emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 0.25 } : {});
  const L = 60, AW = 5;
  b.box(AW + 2, 0.12, L * 2, kit.M("#a59d90", undefined, { roughness: 1 }), 0, 0, 0);
  const r = rng(12);
  const walls = ["#e2dccf", "#d9cbb0", "#c8cfd2", "#e8d9c2", "#d6c3b0"];
  const awn = ["#2f6fd6", "#e8505b", "#1f9d6a", "#f2a51a", "#8e44ad"];
  for (const sx of [-1, 1])
    for (let z = -L + 4; z < L - 4; z += 7.5) {
      const fl = 2 + Math.floor(r() * 2), hh = fl * 3.2;
      const x = sx * (AW / 2 + 5);
      b.box(10, hh, 7.2, litWall(kit, night, walls[Math.floor(r() * walls.length)], 2, fl, Math.round(z * 5 + sx), "#7d7469"), x, 0, z, 0, [1, 1]);
      // 가게 앞 책장 (1층 앞면 가득)
      b.box(0.6, 2.8, 6.6, books, sx * (AW / 2 - 0.1), 0, z, 0, [1, 0.7]);
      // 길가에 쌓은 책 더미
      for (let k = 0; k < 2; k++) b.box(0.7, 0.4 + r() * 0.8, 0.6, books, sx * (AW / 2 - 0.9), 0, z - 2 + k * 3);
      // 차양
      b.box(2.2, 0.12, 6.8, kit.M(awn[Math.floor(r() * awn.length)]), sx * (AW / 2 - 0.6), 3.2, z);
      b.box(0.15, 0.9, 1.6, glowM(kit, night, "#f2e6c2", 0.8), sx * (AW / 2 + 0.05), 4.2, z + 2.5);
    }
  // 골목 끝 계단 (언덕으로)
  for (let i = 0; i < 12; i++) b.box(AW, 0.3 * (i + 1), 0.6, kit.m.stoneLight, 0, 0, -L - 0.3 - i * 0.6);
  sign(g, "보수동 책방골목", false, 5, 0, 6.2, L - 3);
  b.box(AW + 0.6, 0.4, 0.4, kit.M("#5a3e28"), 0, 5.4, L - 3);
  for (const sx of [-1, 1]) b.box(0.35, 5.4, 0.35, kit.M("#5a3e28"), sx * (AW / 2 + 0.2), 0, L - 3);
  b.build(g);
  addLights(g, night, [[0, 9, 30, 0, 0, 0], [0, 9, -30, 0, 0, -20]], "#ffd39a", 1.2);
  return { group: g, keep: [16, L + 4], walk: [[-1.5, -L + 2, 1.5, L - 2, 0.12]], path: AW, noTree: (x) => Math.abs(x) < 17, cam: { yaw: 0.35, lift: 0.9 } };
}

// ═════════════════ 강원 ═════════════════

const granite = (kit: Kit) => kit.M("#a8a196", undefined, { roughness: 0.95, flatShading: true });

// ───────────────── 흔들바위·계조암: 너럭바위 위 둥근 흔들바위 + 큰 바위 굴 속 암자 + 뒤로 울산바위 벼랑 ─────────────────
function heundeulbawi(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const gr = granite(kit);
  const HX = 60;
  const h = (x: number, z: number) => Math.max(0, 3 + 40 * smooth(-z, 18, 60) + Math.sin(x * 0.08) * 2);
  terrain(b, kit.M("#5f8f45", undefined, { roughness: 1 }), soilSide(kit), HX, HX, 56, h);
  // 너럭바위 (넓고 평평한 바위판)
  const shelf = new THREE.CylinderGeometry(16, 18, 2.6, 14, 1);
  const sp = shelf.getAttribute("position") as THREE.BufferAttribute;
  const rr = rng(3);
  for (let i = 0; i < sp.count; i++) sp.setXYZ(i, sp.getX(i) * (0.9 + rr() * 0.2), sp.getY(i), sp.getZ(i) * (0.75 + rr() * 0.2));
  shelf.computeVertexNormals();
  shelf.translate(4, 3.5, 8);
  b.add(shelf, gr);
  // 계조암 바위 (목탁바위) + 굴 + 앞 처마
  rock(b, gr, -16, 10, -6, 14, 12, 10, 31);
  rock(b, gr, -6, 18, -12, 9, 8, 8, 32);
  b.add(new THREE.SphereGeometry(3.4, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.2, 0.5).translate(-16, 3, 3.2), kit.m.dark);
  placed(g, (bb) => {
    bb.box(7, 0.4, 3, kit.m.granite, 0, 0, 0);
    for (const x of [-3, 3]) bb.add(new THREE.CylinderGeometry(0.2, 0.22, 3, 8).translate(x, 1.9, 1.2), kit.m.column);
    bb.box(8, 0.6, 3.6, kit.m.tile, 0, 3.4, 0.6);
    bb.box(8, 0.4, 0.5, kit.m.band, 0, 3.2, 1.4);
  }, -16, 3, 5);
  // 흔들바위 (둥근 바위, 살짝 흔들림)
  const rockG = new THREE.Group();
  const rb = new Batch();
  rock(rb, gr, 0, 2.4, 0, 2.6, 2.4, 2.4, 77);
  rb.build(rockG);
  rockG.position.set(6, 4.8, 8);
  g.add(rockG);
  // 뒤 울산바위 벼랑
  for (let i = 0; i < 9; i++) rock(b, gr, -52 + i * 13, 34 + (i % 3) * 6, -48 + (i % 2) * 4, 9, 22 + (i % 4) * 4, 8, 50 + i);
  for (const [x, z, hh, l] of [[22, 16, 8, 0.2], [-30, 14, 9, -0.2], [26, -2, 7, 0.1], [-2, 22, 6, 0.3]] as const) placed(g, (bb) => pine(bb, sm.bark, sm.needle, hh, l), x, h(x, z), z);
  b.build(g);
  addLights(g, night, [[10, 12, 30, 6, 4, 8], [-10, 10, 20, -16, 4, 3]], "#ffd39a", 1.3);
  return {
    group: g,
    keep: keepFor(HX),
    forest: true,
    ground: (x, z) => (Math.hypot((x - 4) / 16, (z - 8) / 12) < 1 ? 4.8 : h(x, z)),
    noTree: (x, z) => Math.hypot((x - 4) / 20, (z - 8) / 15) < 1 || Math.hypot(x + 14, z + 6) < 18 || z < -36,
    walk: [[-6, 2, 14, 14, 4.8], [-20, 22, 20, 40, 0]],
    cam: { yaw: 0.4, lift: 0.75 },
    update: (t) => (rockG.rotation.z = Math.sin(t * 2.4) * 0.012),
  };
}

// ───────────────── 비선대: 넓은 화강암 너럭바위 위로 흐르는 맑은 계곡물 + 뒤로 솟은 바위 봉우리 + 철다리 ─────────────────
function biseondae(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const gr = granite(kit);
  const HX = 70;
  const cx = (z: number) => Math.sin(z * 0.04) * 10;
  const h = (x: number, z: number) => Math.max(0, 2 + 0.6 * Math.abs(x - cx(z)) * smooth(Math.abs(x - cx(z)), 14, 30) + 70 * smooth(-z, 20, 70));
  terrain(b, kit.M("#5f8f45", undefined, { roughness: 1 }), soilSide(kit), HX, HX, 60, h);
  // 너럭바위 계곡 바닥 (밝은 화강암 판) + 물
  const bed: [number, number][] = [];
  for (let z = HX; z >= -HX * 0.5; z -= 4) bed.push([cx(z), z]);
  b.add(ribbon(bed, 26, (x, z) => h(x, z) + 0.15), kit.M("#cfc8ba", undefined, { roughness: 0.9 }));
  g.add(new THREE.Mesh(ribbon(bed, 9, (x, z) => h(x, z) + 0.35), new THREE.MeshStandardMaterial({ color: "#8fd0d8", transparent: true, opacity: 0.75, roughness: 0.05, metalness: 0.1 })));
  const r = rng(21);
  for (let i = 0; i < 24; i++) {
    const z = -30 + r() * 95, x = cx(z) + (r() - 0.5) * 22;
    rock(b, gr, x, h(x, z) + 0.6, z, 1.5 + r() * 2.5, 1 + r() * 1.5, 1.5 + r() * 2.5, 300 + i);
  }
  // 뒤 바위 봉우리 (장군봉·적벽)
  for (let i = 0; i < 6; i++) {
    const x = -50 + i * 20, z = -50 + (i % 2) * 6;
    rock(b, gr, x, h(x, z) + 14, z, 8, 26 + (i % 3) * 8, 7, 90 + i);
    rock(b, gr, x + 2, h(x, z) + 36 + (i % 3) * 8, z, 5, 10, 5, 110 + i);
  }
  // 철다리 (계곡 건너)
  const bz = 20, by = h(cx(bz), bz) + 5;
  b.add(beam(V(cx(bz) - 18, by, bz), V(cx(bz) + 18, by, bz), 2.2, 0.6), kit.M("#7b858c", undefined, { metalness: 0.5 }));
  for (const sd of [-1, 1]) b.add(beam(V(cx(bz) - 18, by + 1.1, bz + sd), V(cx(bz) + 18, by + 1.1, bz + sd), 0.08, 0.08), kit.M("#cfd3d6"));
  b.build(g);
  addLights(g, night, [[0, 30, 60, 0, 4, 20]], "#cfe4ff", 1.3);
  return {
    group: g,
    keep: keepFor(HX),
    forest: true,
    ground: h,
    noTree: (x, z) => Math.abs(x - cx(z)) < 16 || (z < -36 && Math.abs(x) < 64),
    walk: [[-10, 30, 10, 60, 0]],
    cam: { yaw: 0.3, lift: 0.7 },
  };
}

// ───────────────── 주문진수산시장: 둥근 지붕 시장 + 수조 좌판 + 오징어 덕장 + 집어등 단 오징어잡이 배 + 방파제 등대 ─────────────────
function jumunjin(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  seaPlane(g, night);
  const H = 3, EZ = 6;
  b.box(400, H, 150, kit.m.granite, 0, 0, EZ - 75, 0, [30, 1]);
  b.box(400, 0.1, 150, kit.M("#8c8a84", undefined, { roughness: 1 }), 0, H, EZ - 75);
  // 시장 건물 (반원 파란 지붕 긴 동)
  const roof = new THREE.CylinderGeometry(11, 11, 70, 24, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.5, 1).translate(0, H + 6, -24);
  b.add(roof, kit.M("#2f6fd6", undefined, { side: THREE.DoubleSide, roughness: 0.5 }));
  b.box(70, 6, 0.4, kit.M("#e9ecef"), 0, H, -34.5);
  for (let x = -34; x <= 34; x += 6) b.box(0.4, 6, 0.4, kit.M("#cfd3d6"), x, H, -13.5);
  sign(g, "주문진수산시장", false, 7, 0, H + 7.2, -13.2);
  // 좌판 수조 (파란 물통 + 빨간 대야)
  const tank = new THREE.MeshStandardMaterial({ color: "#5fb3e6", transparent: true, opacity: 0.8, roughness: 0.1 });
  const r = rng(8);
  for (let x = -30; x <= 30; x += 4)
    for (const z of [-28, -20]) {
      b.box(3.2, 1.1, 2, kit.M("#d5d9dd"), x, H, z);
      b.box(3, 0.5, 1.8, tank, x, H + 1.1, z);
      if (r() < 0.5) b.add(new THREE.CylinderGeometry(0.6, 0.45, 0.4, 12).translate(x + 1, H + 0.2, z + 1.8), kit.M("#d9442f"));
    }
  // 오징어 덕장 (말리는 줄)
  const squid = kit.M("#e8d2b0", undefined, { roughness: 0.8 });
  for (let k = 0; k < 4; k++) {
    const z = -6 - k * 2;
    b.add(beam(V(44, H + 2.2, z), V(80, H + 2.2, z), 0.04, 0.04), kit.M("#555"));
    for (let i = 0; i < 18; i++) b.box(0.6, 1.2, 0.1, squid, 45 + i * 2, H + 1.0, z);
    for (const x of [44, 80]) b.box(0.15, 2.2, 0.15, kit.M("#7a5a3a"), x, H, z);
  }
  // 항구: 방파제 + 빨강·하양 등대 + 배
  b.box(6, 3, 70, kit.m.stoneLight, -60, 0, EZ + 35);
  b.box(6, 3, 50, kit.m.stoneLight, 50, 0, EZ + 25);
  lighthouse(b, kit, night, -60, 3, EZ + 70, 9, 1.6, "#f7f7f5");
  lighthouse(b, kit, night, 50, 3, EZ + 50, 9, 1.6, "#d8342b");
  for (const [x, z, ry, lamps] of [[-40, EZ + 12, Math.PI / 2, true], [-20, EZ + 12, Math.PI / 2, true], [0, EZ + 12, Math.PI / 2, true], [20, EZ + 12, Math.PI / 2, false], [-30, EZ + 34, 1.2, true], [10, EZ + 40, 1.9, false]] as const) boat(b, kit, night, x, z, 14, ["#f4f5f6", "#3c82c4", "#e8505b"][Math.floor(r() * 3)], ry, lamps);
  b.build(g);
  addLights(g, night, [[0, 14, 10, 0, H, -24], [-20, 10, 40, -20, 2, EZ + 14]], "#ffe2a8", 1.3);
  return {
    group: g,
    clip: true,
    keep: [70, 45],
    ground: (_x, z) => (z < EZ ? H + 0.1 : 0.25),
    noTree: (_x, z) => z > -40,
    walk: [[-34, -18, 34, -14, H + 0.1], [-50, -10, 40, 2, H + 0.1]],
    cam: { yaw: 0.5 },
  };
}

// ───────────────── 안목해변 커피거리: 모래사장 앞 카페 건물 줄 (유리·테라스) + 솔숲 + 강릉항 솔바람다리·등대 ─────────────────
function anmok(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  seaPlane(g, night);
  b.box(400, 0.6, 40, sm.sand, 0, 0, 6);
  foam(g, Array.from({ length: 41 }, (_, i) => [-200 + i * 10, 27 + Math.sin(i * 0.7) * 0.8] as [number, number]), 2.4);
  b.box(400, 1.0, 150, kit.M("#8c8a84"), 0, 0, -89);
  b.box(400, 0.1, 8, kit.M("#cfc8bb"), 0, 1.0, -18);
  b.box(400, 0.1, 9, kit.M("#5d6166"), 0, 1.0, -48);
  // 카페 줄: 각기 다른 3~5층 (유리 정면·테라스·간판)
  const r = rng(14);
  const walls = ["#f4f1ea", "#e9e4da", "#2f3640", "#d8c2a8", "#c8d3d8", "#ffffff"];
  const signC = ["#e8505b", "#2f6fd6", "#1f9d6a", "#f2a51a", "#8e44ad", "#d9532c"];
  for (let x = -80; x < 80; x += 13 + r() * 3) {
    const fl = 3 + Math.floor(r() * 3), hh = fl * 3.4, w = 11, d = 14;
    const gl = kit.M("#ffffff", glassTex({ glass: "#3f5d78", glass2: "#7fa0bb", mullion: walls[Math.floor(r() * walls.length)], floors: fl, cols: 4, lit: night ? "#ffd59a" : undefined, seed: Math.round(x) }), { roughness: 0.15, metalness: 0.3 });
    b.box(w, hh, d, gl, x, 1, -32, 0, [1, 1]);
    b.box(w + 0.6, 0.3, d + 0.6, kit.M(walls[Math.floor(r() * walls.length)]), x, 1 + hh, -32);
    b.box(w, 0.25, 2.4, kit.M("#d5d9dd"), x, 1 + 3.4, -24);
    b.box(w, 0.9, 0.08, kit.M("#cfe6f2", undefined, { transparent: true, opacity: 0.5 }), x, 1 + 3.65, -22.8);
    b.box(4, 1, 0.3, glowM(kit, night, signC[Math.floor(r() * signC.length)], 1.1), x, 1 + hh - 1.6, -24.8);
    for (const dx of [-3, 0, 3]) b.add(new THREE.CylinderGeometry(1.1, 1.1, 0.1, 12).translate(x + dx, 1 + 1.5, -21), kit.M("#ffffff"));
  }
  // 해변 솔숲
  for (let i = 0; i < 16; i++) placed(g, (bb) => pine(bb, sm.bark, sm.needle, 7 + r() * 3, (r() - 0.5) * 0.5), -90 + i * 12 + r() * 4, 1, -13 + r() * 2);
  // 강릉항 (왼쪽): 방파제 + 빨강 등대 + 솔바람다리 (아치)
  b.box(6, 3, 60, kit.m.stoneLight, -110, 0, 30);
  lighthouse(b, kit, night, -110, 3, 58, 9, 1.6, "#d8342b");
  const arch: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    arch.push(V(-150 + t * 30, 6 + Math.sin(t * Math.PI) * 14, 20));
  }
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arch), 40, 0.7, 8), glowM(kit, night, "#e9ecef", 0.4));
  b.box(30, 0.8, 4, kit.M("#d5d9dd"), -135, 6, 20);
  for (let i = 2; i < 19; i += 2) b.add(beam(arch[i], V(arch[i].x, 6.4, 20), 0.08, 0.08), kit.M("#cfd3d6"));
  b.build(g);
  addLights(g, night, [[0, 12, 0, 0, 6, -32], [-60, 12, 0, -60, 6, -32], [60, 12, 0, 60, 6, -32]], "#ffd39a", 1.2);
  return {
    group: g,
    clip: true,
    keep: [96, 50],
    ground: (_x, z) => (z < -14 ? 1.1 : z < 26 ? 0.6 : 0.25),
    noTree: (_x, z) => z > -54,
    walk: [[-90, -21, 90, -15, 1.1], [-80, -6, 80, 20, 0.6]],
    cam: { yaw: 0.35, lift: 0.85 },
  };
}

// ───────────────── 정동심곡 바다부채길: 높은 해안 벼랑 아래 바다 위 데크 길 + 철계단 + 부채바위·투구바위 ─────────────────
function badabuchae(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const HX = 80, TOP = 42;
  const edge = (x: number) => -6 + Math.sin(x * 0.05) * 7 + Math.sin(x * 0.13) * 2;
  const h = cliffCoast(g, b, kit, night, HX, TOP, edge, 7);
  // 벼랑 아래 바다 위 데크 길 (물에서 3m) + 난간
  const deck: [number, number][] = [];
  for (let x = -HX + 3; x <= HX - 3; x += 3) deck.push([x, edge(x) + 3.4]);
  b.add(ribbon(deck, 2.4, () => 3.2), kit.M("#a8834f"));
  for (const [x, z] of deck) {
    b.add(new THREE.CylinderGeometry(0.15, 0.15, 3.2, 5).translate(x, 1.6, z), kit.M("#6a4a33"));
    b.box(0.08, 1.0, 0.08, kit.M("#cfd3d6"), x, 3.2, z + 1.15);
  }
  for (let i = 0; i < deck.length - 1; i++) b.add(beam(V(deck[i][0], 4.2, deck[i][1] + 1.15), V(deck[i + 1][0], 4.2, deck[i + 1][1] + 1.15), 0.06, 0.06), kit.M("#cfd3d6"));
  // 벼랑을 오르는 철계단 (지그재그)
  const st = kit.M("#7b858c", undefined, { metalness: 0.5 });
  let p = V(50, 3.2, edge(50) + 3);
  for (let i = 0; i < 8; i++) {
    const q = V(50 + (i % 2 ? -8 : 8), 3.2 + (i + 1) * 4.8, edge(50) + 2 - i * 1.2);
    b.add(beam(p, q, 1.6, 0.3), st);
    p = q;
  }
  // 부채바위 (얇게 펼친 바위) · 투구바위
  const cliff = kit.M("#6f665a", undefined, { roughness: 1, flatShading: true });
  const fan = new THREE.CylinderGeometry(8, 8, 1.6, 12, 1, false, -0.9, 1.8).rotateX(Math.PI / 2).translate(-10, 6, edge(-10) + 12);
  b.add(fan, cliff);
  rock(b, cliff, -10, 1, edge(-10) + 12, 4, 2.2, 2.6, 41);
  rock(b, cliff, 24, 4, edge(24) + 10, 3, 5, 3, 42);
  b.add(new THREE.SphereGeometry(2.6, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(24, 8.4, edge(24) + 10), cliff);
  const r = rng(6);
  for (let i = 0; i < 26; i++) {
    const x = -75 + i * 6 + r() * 3;
    rock(b, cliff, x, 0.6, edge(x) + 7 + r() * 6, 1.4 + r() * 1.6, 1 + r(), 1.4 + r() * 1.4, 600 + i);
  }
  b.build(g);
  addLights(g, night, [[0, 14, 50, 0, 4, edge(0) + 3]], "#cfe4ff", 1.4);
  return {
    group: g,
    keep: keepFor(HX),
    forest: true,
    ground: h,
    noTree: (x, z) => h(x, z) < TOP * 0.9 || z > edge(x) - 5,
    walk: [[-60, -60, 60, -36, 0]],
    cam: { yaw: 0.2, lift: 0.65 },
  };
}

export const BUILD5: Record<string, (night: boolean) => DioModel> = {
  insadong,
  ikseondong,
  gwangjang,
  "sewoon-rooftop": sewoon,
  seoulforest: seoulForest,
  yundongju,
  "gwanghwamun-square": gwanghwamunSquare,
  "hangang-cruise": hangangCruise,
  cheongsapo,
  igidae,
  "dadaepo-beach": dadaepo,
  molundae: dadaepo,
  "songjeong-beach": songjeong,
  "bosu-books": bosuBooks,
  heundeulbawi,
  biseondae,
  "jumunjin-market": jumunjin,
  "anmok-coffee": anmok,
  badabuchae,
};
