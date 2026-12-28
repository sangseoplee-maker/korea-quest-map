/**
 * 청운문학도서관 (종로구 자하문로36길 40): 블렌더 glb(scripts/blender/cheongun_library.py) + 한 장씩 얹은 기와(tiledRoof.ts)
 * 창에서는 실제 지도 조각 위 제자리에 — 마당 단·앞마당·뒷산을 다시 깎고 숲·꽃밭·사람을 둠. 지도(디오라마 보기)에는 건물만.
 * 모형 좌표: 본채 남서쪽 처마 끝 = 원점(ORG), 앞(+z)은 정남에서 동쪽으로 15.4도, 마당 = 0
 */
import * as THREE from "three";
import { BoxGeometry } from "three";
import { CW_ORG as ORG, CW_TURN as TURN, CW_YARD as YARD, land, out } from "./cheongunLand";
import { cheongunMaterials } from "./cheongunMaterials";
import { dioCtx } from "./dioramaKit";
import type { DioModel } from "./dioramaModels";
import { slice, type SliceCtx } from "./dioramaSlice";
import { fillFromGlb, type GlbPart } from "./glbModel";
import { tileRoof, type RoofName } from "./tiledRoof";
import { boulderGeo, rockMaterial } from "./dioramaLook";

const GLB = "cheongun-library.glb";
const ROOFS: RoofName[] = ["cheongun-hall", "cheongun-pavilion", "cheongun-link", "cheongun-back", "cheongun-walls"];

function fill(g: THREE.Group, parts: GlbPart[], night: boolean, onMap: boolean) {
  const M = cheongunMaterials(night, onMap);
  for (const p of parts) {
    if (p.node.startsWith("Tile")) continue;
    if (onMap && p.node === "Room") continue;
    const m = new THREE.Mesh(p.geo.clone(), M[p.mat] ?? M.CW_granite);
    m.name = p.mat;
    m.castShadow = !["CW_water", "CW_fall", "CW_glass", "CW_lamp"].includes(p.mat);
    m.receiveShadow = p.mat !== "CW_lamp";
    if (!m.castShadow) m.userData.noCast = true;
    if (p.mat === "CW_fall") m.renderOrder = 3;
    m.userData.lmPart = true;
    g.add(m);
  }
  if (onMap) {
    // 앞마당 돌 바닥
    const s = new THREE.Shape([[5.4, 9.5], [19.1, 9.5], [21, 18.4], [20.4, 23.5], [12, 25], [5.6, 22]].map(([u, v]) => new THREE.Vector2(u, -v)));
    const q = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), uv = q.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.4, uv.getY(i) / 2.4);
    const m = new THREE.Mesh(q, M.CW_slab);
    m.position.y = -4.07;
    m.userData.lmPart = true;
    m.receiveShadow = true;
    g.add(m);
  }
  for (const r of ROOFS) g.add(tileRoof(r, parts, { len: onMap ? 0.75 : 0.3, mats: { tile: M.CW_tile, mak: M.CW_mak } }));
}
/** 건물·마당만 (모형 좌표) */
function house(night: boolean, onMap: boolean) {
  const g = new THREE.Group();
  const ready = fillFromGlb(g, GLB, [46, 7, 36], (parts) => fill(g, parts, night, onMap));
  return { g, ready };
}

const RY = (-TURN * Math.PI) / 180, C = Math.cos(RY), S = Math.sin(RY);

/** 깎아 다듬은 회양목·철쭉 덩이: 잎결이 보이게 자잘하게 울퉁불퉁한 덩어리 */
function hedge(w: number, h: number, d: number, seed: number) {
  const g = new BoxGeometry(w, h, d, Math.max(2, Math.round(w / 0.16)), Math.max(2, Math.round(h / 0.14)), Math.max(2, Math.round(d / 0.16))), p = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = Math.sin(x * 21 + seed) * Math.cos(z * 19 + seed * 2) * 0.5 + Math.sin(y * 23 + x * 9 + seed) * 0.5 + Math.sin(x * 47 + z * 41 + y * 37) * 0.35;
    const rx = Math.max(0, Math.abs(x) - (w / 2 - 0.16)) / 0.16, ry = Math.max(0, y - (h / 2 - 0.16)) / 0.16, rz = Math.max(0, Math.abs(z) - (d / 2 - 0.16)) / 0.16, l = Math.hypot(rx, ry, rz), k = l > 1 ? (1 - 1 / l) * 0.16 : 0;
    p.setXYZ(i, x - Math.sign(x) * rx * k * 0.9 + n * 0.022, y - ry * k * 0.9 + n * 0.03, z - Math.sign(z) * rz * k * 0.9 + n * 0.022);
  }
  g.computeVertexNormals();
  return g;
}

/** 창 안 둘레 꾸밈: 뒷산 숲·담쟁이 언덕·꽃밭·사람 (모형 좌표로) */
function garden(c: SliceCtx, g: THREE.Group, to: (u: number, v: number) => [number, number], y0: number) {
  const { kit, rnd } = c, tree = (u: number, v: number, h: number, k: "pine" | "leaf" | "bush" | "yellow" | "blossom", y?: number) => {
    const [x, z] = to(u, v);
    if (Math.max(Math.abs(x), Math.abs(z)) > c.r - 0.6) return;
    c.b.tree(x, y === undefined ? c.H(x, z) - 0.06 : y0 + y, z, h, k);
  };
  // 뒷산 숲 (북·서쪽 비탈). 앞쪽(남서)은 낮은 나무만 두어 한옥이 가리지 않게
  for (let u = -44; u < 48; u += 3.1)
    for (let v = -46; v < 46; v += 3.1) {
      const a = u + (rnd() - 0.5) * 2.6, b = v + (rnd() - 0.5) * 2.6;
      const north = b < -12.4 && !(a > -7.5 && a < 0.6 && b > -19.5), west = a < -21 && b < 7, left = b > 13 && a < -14, east = a > 26.5 && b < 13;
      if (!(north || west || left || east)) continue;
      if (left && rnd() < 0.5) continue;
      const near = Math.min(Math.abs(b + 12.4), Math.abs(a + 20.5));
      tree(a, b, left ? 3.6 + rnd() * 2.4 : (north && near < 4 ? 4.2 : 6.2) + rnd() * 4.2, rnd() < 0.24 ? "pine" : "leaf");
    }
  // 담 둘레·폭포 옆 관목
  for (const [u, v, h] of [[-18.9, 1.6, 2.4], [-19.6, -6.2, 2.8], [-17.4, 2.2, 1.6], [-16.9, -7.2, 2], [-13.6, -8.4, 2.2], [-10.6, -8.9, 2.4], [-8.2, -8.2, 1.7], [3.2, -11.4, 2.6], [7.6, -11.6, 2.2], [12.2, -11.3, 2.6], [16.8, -11.5, 2.2], [21.4, -11.4, 2.8], [23.2, 5.6, 1.8], [23.4, 1.2, 2.1], [-12.2, 2.9, 0.9], [-14.6, 2.6, 1.1], [-6.6, -7.4, 1.4]] as const) tree(u, v, h, "bush", v > -9.8 && u > -16 && u < 24 && v < 8.7 ? 0 : undefined);
  // 앞마당 왼쪽 비탈 꽃밭과 그늘나무, 오른쪽 계단 밖 나무
  for (let i = 0; i < 46; i++) {
    const u = -13 + rnd() * 17, v = 10.6 + rnd() * 9;
    if (u > 3.6 && v < 12) continue;
    tree(u, v, 0.7 + rnd() * 1.3, rnd() < 0.18 ? "blossom" : "bush");
  }
  for (let i = 0; i < 26; i++) tree(-24 + rnd() * 34, 24 + rnd() * 9, 0.6 + rnd() * 1.1, "bush");
  tree(2.4, 11.6, 6.4, "leaf");
  tree(-5.5, 14.5, 4.6, "blossom");
  tree(-11, 11.8, 5.6, "leaf");
  tree(23.6, 9.8, 6.2, "leaf");
  tree(24.6, 13.4, 5.2, "leaf");
  const greens = ["#5d7a35", "#6f8f3c", "#4b6b30", "#7c9a48"].map((q) => kit.M(q, undefined, { roughness: 0.95 }).clone() as THREE.MeshStandardMaterial);
  const put = (geo: THREE.BufferGeometry, m: THREE.Material, u: number, y: number, v: number, ry = 0) => {
    const q = new THREE.Mesh(geo, m);
    q.position.set(u, y, v);
    q.rotation.y = ry;
    q.castShadow = q.receiveShadow = true;
    g.add(q);
  };
  // 화강암 화분: 뒤쪽은 깎은 회양목, 앞쪽은 철쭉·떨기나무가 흐드러지게
  put(hedge(1.5, 0.5, 2.6, 1), greens[1], 18.0, -2.52, 12.1);
  for (let i = 0; i < 9; i++) tree(16.95 + rnd() * 1.5, 13.3 + rnd() * 1.4, 0.65 + rnd() * 0.5, i % 3 === 1 ? "yellow" : "bush", -3.42);
  // 창 앞 화단: 드문드문 억새·떨기나무 (낮은 벽돌담 위로 조금)
  for (let i = 0; i < 13; i++) tree(9.5 + i * 0.6 + rnd() * 0.3, 12.25 + rnd() * 0.35, 0.5 + rnd() * 0.75, i % 5 === 2 ? "blossom" : "bush", -3.72);
  // 물에 심은 듯 휘늘어진 억새 다발
  const blade = new THREE.PlaneGeometry(0.02, 1, 1, 5), bp = blade.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) {
    const t = bp.getY(i) + 0.5;
    bp.setXYZ(i, bp.getX(i) * (1 - t * 0.85), t * (1 - t * 0.25), t * t * 0.5);
  }
  blade.computeVertexNormals();
  const G = 1100, gr = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 }), G);
  {
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), cc = new THREE.Color();
    for (let i = 0; i < G; i++) {
      const [u, v, y] = [[14.1, 12.3, -3.72], [10.9, 12.35, -3.72], [16.6, 12.9, -3.45]][i % 3], a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.2, h = 0.6 + rnd() * 0.45;
      e4.set((rnd() - 0.2) * 0.35, a, 0, "YXZ");
      gr.setMatrixAt(i, m4.compose(new THREE.Vector3(u + Math.sin(a) * r, y, v + Math.cos(a) * r), q4.setFromEuler(e4), new THREE.Vector3(1, h, h)));
      gr.setColorAt(i, cc.set(["#8fae4a", "#a5bf5e", "#76963c"][i % 3]));
    }
    gr.castShadow = true;
    g.add(gr);
  }
  // 창과 낮은 담 사이 마당: 접어 둔 초록 파라솔
  const pole = kit.M("#c9c5bb", undefined, { roughness: 0.5 }), cloth = kit.M("#2f7a58", undefined, { roughness: 0.8 });
  for (const u of [10.9, 13.6, 16.3]) {
    put(new THREE.CylinderGeometry(0.02, 0.02, 2.3, 8), pole, u, -2.95, 10.6);
    put(new THREE.CylinderGeometry(0.035, 0.15, 1.15, 10), cloth, u, -2.35, 10.6);
    put(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 20), pole, u, -3.36, 10.6);
  }
  // 전봇대와 전선 (계단 바깥)
  {
    const wood = kit.M("#8f887c", undefined, { roughness: 0.95 }), iron = kit.M("#4c4a48", undefined, { roughness: 0.7 }), y = -3.4;
    put(new THREE.CylinderGeometry(0.13, 0.19, 10.5, 12), wood, 22.4, y + 5.25, 14.9);
    put(new THREE.CylinderGeometry(0.2, 0.215, 2.4, 12), iron, 22.4, y + 1.9, 14.9);
    for (const [h, w] of [[9.9, 1.9], [9.2, 1.5]] as const) put(new THREE.BoxGeometry(w, 0.09, 0.09), iron, 22.4, y + h, 14.9, 0.5);
    for (const [k, h] of [[-0.8, 9.98], [0, 9.98], [0.8, 9.98], [-0.6, 9.3], [0.6, 9.3]] as const) {
      const A = new THREE.Vector3(22.4 + Math.cos(0.5) * k, y + h, 14.9 - Math.sin(0.5) * k), B = new THREE.Vector3(-20 + k, y + h - 1.5, 26 + k), mid = A.clone().lerp(B, 0.5);
      mid.y -= 1.5;
      put(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, mid, B), 24, 0.012, 4), iron, 0, 0, 0);
    }
  }
  // 철쭉·맨드라미: 작은 꽃 점들
  const petal = new THREE.PlaneGeometry(0.075, 0.075), hues = ["#e0527c", "#f08a3c", "#f4c23f", "#e86f9a", "#fdf3f0", "#d5455f"], N = 900;
  const fl = new THREE.InstancedMesh(petal, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 }), N), mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const patch = Math.floor(rnd() * 3);
    const u = patch < 2 ? 9.3 + rnd() * 7.5 : 16.9 + rnd() * 1.6, v = patch < 2 ? 11.95 + rnd() * 0.78 : 13.2 + rnd() * 1.6, y = (patch < 2 ? -3.66 : -3.3) + rnd() * 0.34;
    e.set(-1.2 + rnd() * 0.9, rnd() * 6.28, rnd());
    mm.compose(new THREE.Vector3(u, y, v), qq.setFromEuler(e), one);
    fl.setMatrixAt(i, mm);
    fl.setColorAt(i, col.set(hues[(Math.floor(u * 1.3) + Math.floor(rnd() * 2)) % hues.length]));
  }
  fl.castShadow = true;
  g.add(fl);
  // 바위 (앞마당 계단 옆·숲 언저리)
  const rock = rockMaterial("#a19a8c", { unit: 0.8, moss: 0.4 });
  for (const [u, v, s] of [[21.9, 13.6, 1.2], [22.4, 16.2, 0.9], [-18.6, 3.4, 1.4], [-21.2, -7.6, 1.7], [-6.9, -10.9, 0.9], [2.0, -11.0, 0.8], [25.6, -6, 1.2], [-3.5, 10.8, 1.1], [-9, 11.2, 1.3]] as const) {
    const [x, z] = to(u, v), m = new THREE.Mesh(boulderGeo(Math.round(u * 7 + v), 3), rock);
    m.position.set(u, c.H(x, z) - y0 + s * 0.2, v);
    m.scale.set(s, s * 0.75, s * 0.9);
    m.rotation.y = u;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  // 사람
  const folk = (u: number, v: number, y: number, a: number) => {
    const [x, z] = to(u, v);
    c.b.folk(x, y0 + y, z, a + RY);
  };
  for (const [u, v, a] of [[-4.2, 3.2, -1.9], [-3.4, 3.6, -2.2], [6.8, 2.6, 3.0], [12.4, 5.2, 0.4], [-7.2, 5.6, -2.6], [1.8, 5.4, 1.4]] as const) folk(u, v, 0, a);
  for (const [u, v, a] of [[7.4, 11.4, 3.1], [8.1, 13.2, 2.9], [12.4, 16.2, -2.4], [13.0, 16.5, 2.6], [15.6, 18.0, 1.2]] as const) folk(u, v, -4.08, a);
}

export function cheongunLibrary(night: boolean): DioModel {
  if (dioCtx.map) {
    const { g, ready } = house(night, true);
    return { group: g, ready, path: 0, spot: ORG, turn: TURN, pin: 9.5, free: true, ground: () => 0.39, keep: [24, 18], feet: [[-18.6, -9.6, 24, 9.8], [-6, -17.6, -0.8, -9.6]], clears: [[4, -4, 15], [19, -2, 13], [-10, -2, 9], [-3.4, -13.6, 5]] };
  }
  const MID: [number, number] = [3.2, 2.4]; // 창 가운데 (모형 좌표)
  const mx = MID[0] * C + MID[1] * S, mz = -MID[0] * S + MID[1] * C;
  const at: [number, number] = [ORG[0] - mz / 110540, ORG[1] + mx / (111320 * Math.cos((37.584 * Math.PI) / 180))];
  const to = (u: number, v: number): [number, number] => [u * C + v * S - mx, -u * S + v * C - mz];
  const back = (x: number, z: number): [number, number] => [(x + mx) * C - (z + mz) * S, (x + mx) * S + (z + mz) * C];
  return slice(night, {
    area: "inwangsan",
    at,
    r: 36,
    dem: "cheongun-library",
    dry: true,
    sculpt: (x, z, e) => YARD + land(...back(x, z), e - YARD, true),
    craggy: { color: "#a39a88", unit: 1.1, moss: 0.5, crack: 0.35, lo: 0.5, hi: 0.78, n: 300 },
    clear: [[...ORG, 30]],
    grass: "#6f8f4a",
    bare: "#7d8a55",
    tint: [
      ["#a9a59b", (x, z) => out(...back(x, z), 5.0, 9.4, 21, 26) < 0.4], // 앞마당 돌 바닥
      ["#c2b8a4", (x, z) => { const [u, v] = back(x, z); return u < -16 && Math.abs(v - (6 + Math.max(0, -25 - u) * 0.55)) < 1.5; }], // 서쪽 숲길
    ],
    wood: 0,
    street: null,
    cars: 0,
    people: 0,
    top: 26,
    cam: { yaw: -0.27, dist: 0.5, lift: 0.3, at: [0, 1, 7] },
    extra: async (c) => {
      const { g, ready } = house(night, false);
      await ready;
      const y0 = c.H(...to(0, 0)) + 0.16;
      g.rotation.y = RY;
      const [x, z] = to(0, 0);
      g.position.set(x, y0, z);
      c.g.add(g);
      garden(c, g, to, y0);
    },
  });
}
