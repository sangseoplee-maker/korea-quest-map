import { buildGwanganCore } from "./gwanganBridge";
import * as THREE from "three";
import { Batch, balustrade, beam, eaveY, glassTex, hall, lathe, makeKit, rectPts, rng, roof, scaleUV, steps, tiledWall, windowTex, type Infill, type Kit, type RoofOpt } from "./dioramaKit";
import { V, addLights, centered, ctex, hanokHouse, hanokL, houseMats, jars, placed, sign, water, type DioModel } from "./dioramaModels";
import { hexPavilion, pine, rectPavilion, seatedBuddha, standingGuanyin } from "./sights";
import { graniteTexture } from "./granite";
import { lmGroup, type LmBox } from "./landmarkGlb";

/**
 * 디오라마 3차: 궁궐·사찰·종각, 부산(범어사·용궁사·부산타워·광안대교), 강원(낙산사·신흥사·오죽헌·선교장·정자), 놀이공원.
 * 칸 수·지붕 모양·비례는 문화재청 자료·위키미디어 공용 사진을 기준으로 맞춤 (단위 m, 앞 = +z).
 */

// ───────────────── 공통 도구 ─────────────────

export function stoneMats(kit: Kit, night: boolean) {
  // 사진 대조: 바닷가·산 바위는 흰빛이 아니라 물때 줄이 진 잿빛 갈색 — 세로 줄 무늬 + 따뜻한 회색으로 눌러 줌
  const t = graniteTexture(true);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return {
    rock: new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, flatShading: true, color: night ? "#7d776f" : "#b3a796" }),
    bronze: new THREE.MeshStandardMaterial({ color: "#7d6236", roughness: 0.42, metalness: 0.75 }),
    white: kit.M("#e6e2d8", undefined, { roughness: 0.85 }),
    bark: kit.M("#5a4030", undefined, { roughness: 1 }),
    needle: kit.M("#2f5a35", undefined, { roughness: 0.95, flatShading: true }),
    leaf: kit.M("#4f8a3c", undefined, { roughness: 0.95, flatShading: true }),
    grass: kit.M("#7fb85e", undefined, { roughness: 1 }),
    sand: kit.M("#ddd2bc", undefined, { roughness: 1 }),
  };
}

/** 찌그러진 공 바위 */
export function rock(b: Batch, mat: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number, seed = 1) {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const p = geo.getAttribute("position") as THREE.BufferAttribute;
  const r = rng(seed);
  for (let i = 0; i < p.count; i++) {
    const k = 0.84 + r() * 0.3;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  geo.scale(sx, sy, sz);
  geo.translate(x, y, z);
  geo.computeVertexNormals();
  b.add(geo, mat);
}

/** 법당·전각: 기단 + 기둥·창호 + 지붕. 돌려 두려면 placed 대신 ry 그룹을 씀 */
export function templeHall(kit: Kit, b: Batch, o: { xw: number[]; zw: number[]; x?: number; z: number; y: number; colH: number; roofH: number; over: number; type: RoofOpt["type"]; plat?: number; bracket?: number; front?: Infill; sides?: Infill; ridge?: number; colR?: number }) {
  const cx = o.x ?? 0;
  const xs = centered(o.xw).map((v) => v + cx), zs = centered(o.zw).map((v) => v + o.z);
  const W = (xs[xs.length - 1] - xs[0]) / 2, D = (zs[zs.length - 1] - zs[0]) / 2;
  let y = o.y;
  if (o.plat) {
    b.box(W * 2 + 3.4, o.plat, D * 2 + 3.4, kit.m.granite, cx, y, o.z, 0, [W / 1.5, Math.max(0.4, o.plat)]);
    steps(kit, b, cx, y, o.z + D + 1.7, o.plat, Math.min(4, W), 1);
    y += o.plat;
  }
  const top = hall(kit, b, { xs, zs, y, colH: o.colH, colR: o.colR ?? 0.3, front: o.front ?? "door", back: "wall", sides: o.sides ?? "wall", bracketH: o.bracket ?? 0.9 });
  const gable = o.type === "gable";
  const r: RoofOpt = { A: W + (gable ? 1.3 : o.over), B: D + o.over, L: gable ? 0 : W * (o.ridge ?? 0.6), H: o.roofH, type: o.type, vg: 0.52, lift: gable ? 0.25 : 0.9, flare: o.over * 0.28, t: 0.48, rw: 0.48 };
  const ey = eaveY(r, D, top);
  roof(kit, b, r, [cx, ey, o.z]);
  return { top: ey + o.roofH, eave: ey, front: o.z + D, y, colTop: top };
}

/** 석탑 (층수, 아래 너비) */
export function stonePagoda(b: Batch, st: THREE.Material, x: number, z: number, floors: number, w0: number, y0 = 0) {
  b.box(w0 * 1.7, w0 * 0.5, w0 * 1.7, st, x, y0, z);
  b.box(w0 * 1.3, w0 * 0.65, w0 * 1.3, st, x, y0 + w0 * 0.5, z);
  let y = y0 + w0 * 1.15;
  for (let i = 0; i < floors; i++) {
    const w = w0 * (1 - (i * 0.5) / floors);
    const h = w0 * (0.55 - (i * 0.25) / floors);
    b.box(w, h, w, st, x, y, z);
    y += h;
    const rg = new THREE.CylinderGeometry(w * 0.62, w * 0.98, w0 * 0.18, 4);
    rg.rotateY(Math.PI / 4);
    rg.translate(x, y + w0 * 0.09, z);
    b.add(rg, st);
    y += w0 * 0.18;
  }
  b.add(new THREE.CylinderGeometry(w0 * 0.04, w0 * 0.08, w0 * 0.9, 6).translate(x, y + w0 * 0.45, z), st);
  return y + w0 * 0.9;
}

/** 큰 활엽수 (회화나무·느티나무) */
export function bigTree(b: Batch, bark: THREE.Material, leaf: THREE.Material, x: number, z: number, h: number, spread: number, seed: number, y0 = 0) {
  const r = rng(seed);
  b.add(new THREE.CylinderGeometry(h * 0.05, h * 0.09, h * 0.55, 8).translate(x, y0 + h * 0.275, z), bark);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + r();
    b.add(beam(V(x, y0 + h * 0.45, z), V(x + Math.cos(a) * spread * 0.55, y0 + h * 0.72, z + Math.sin(a) * spread * 0.55), h * 0.045, h * 0.045), bark);
  }
  for (let i = 0; i < 11; i++) {
    const a = r() * Math.PI * 2, d = r() * spread * 0.7;
    const c = new THREE.IcosahedronGeometry(1, 1);
    const s = spread * (0.38 + r() * 0.22);
    c.scale(s, s * 0.62, s);
    c.translate(x + Math.cos(a) * d, y0 + h * (0.72 + r() * 0.22), z + Math.sin(a) * d);
    b.add(c, leaf);
  }
}

/** 연등 줄: (x0,z0)부터 nx×nz개, 밤엔 빛남 */
export function lanterns(g: THREE.Group, night: boolean, x0: number, z0: number, nx: number, nz: number, dx: number, dz: number, y: number, seed: number, sag = 0.5) {
  const cols = ["#e8505b", "#f9a826", "#ff7eb6", "#46b07a", "#3c8dde", "#fff1c9"];
  const mat = night ? new THREE.MeshBasicMaterial({ color: "#ffffff" }) : new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 });
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 8, 6), mat, nx * nz);
  const r = rng(seed);
  const o = new THREE.Object3D();
  let k = 0;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      o.position.set(x0 + i * dx, y - Math.sin((i / Math.max(1, nx - 1)) * Math.PI) * sag, z0 + j * dz);
      o.updateMatrix();
      m.setMatrixAt(k, o.matrix);
      m.setColorAt(k++, new THREE.Color(cols[Math.floor(r() * cols.length)]));
    }
  g.add(m);
}

/** 일주문: 기둥 넷 한 줄 + 큰 다포 + 맞배지붕. stone이면 아래가 돌기둥(범어사) */
export function iljumun(kit: Kit, b: Batch, x: number, z: number, o: { w: number; stone: boolean; y?: number }) {
  const y = o.y ?? 0;
  const xs = [-o.w * 1.45, -o.w / 2, o.w / 2, o.w * 1.45].map((v) => v + x);
  const sh = o.stone ? 2.0 : 0;
  const ch = 3.4;
  b.box(xs[3] - xs[0] + 2.4, 0.35, 2.6, kit.m.granite, x, y, z);
  for (const cx of xs) {
    if (o.stone) b.add(new THREE.CylinderGeometry(0.5, 0.58, sh, 14).translate(cx, y + 0.35 + sh / 2, z), kit.m.stoneLight);
    b.add(new THREE.CylinderGeometry(0.32, 0.34, ch - sh, 12).translate(cx, y + 0.35 + sh + (ch - sh) / 2, z), kit.m.column);
  }
  const top = y + 0.35 + ch;
  const L = xs[3] - xs[0] + 1.2;
  b.box(L, 0.5, 0.7, kit.m.band, x, top - 0.5, z, 0, [L / 4, 1]);
  b.box(L + 0.8, 1.5, 2.2, kit.m.bracket, x, top, z, 0, [L / 3, 1]);
  const r: RoofOpt = { A: L / 2 + 1.8, B: 3.4, L: 0, H: 3.4, type: "gable", t: 0.55, rw: 0.55, lift: 0.3 };
  roof(kit, b, r, [x, eaveY(r, 1.1, top + 1.5), z]);
  return { signY: top - 1.3, top: top + 1.5 + 3.4 };
}

/** 회전목마 (돌아가는 그룹을 돌려줌) */
export function carousel(kit: Kit, g: THREE.Group, night: boolean, x: number, z: number, R = 7) {
  const b = new Batch();
  b.add(new THREE.CylinderGeometry(R + 0.6, R + 0.8, 0.8, 32).translate(x, 0.4, z), kit.M("#d8c08a"));
  const stripes = ctex(256, 64, (c, w, h) => {
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? "#ffffff" : "#e0414f";
      c.fillRect((i * w) / 16, 0, w / 16 + 1, h);
    }
  });
  const canopy = kit.M("#ffffff", stripes, night ? { emissive: new THREE.Color("#663322"), emissiveIntensity: 0.6 } : {});
  b.add(new THREE.ConeGeometry(R + 1.0, 3.2, 32).translate(x, 6.6, z), canopy);
  b.add(new THREE.CylinderGeometry(R + 1.0, R + 1.0, 1.0, 32, 1, true).translate(x, 4.5, z), canopy);
  b.add(new THREE.CylinderGeometry(0.15, 0.15, 1.4, 8).translate(x, 8.6, z), kit.M("#e0b44a", undefined, { metalness: 0.6, roughness: 0.3 }));
  b.add(new THREE.CylinderGeometry(1.2, 1.2, 4.2, 16).translate(x, 2.9, z), kit.M("#f0d79a"));
  b.build(g);
  const rot = new THREE.Group();
  rot.position.set(x, 0, z);
  const rb = new Batch();
  const horse = kit.M("#f6f1e6", undefined, { roughness: 0.5 });
  const pole = kit.M("#e0b44a", undefined, { metalness: 0.7, roughness: 0.3 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, rr = i % 2 ? R - 1.2 : R - 3.2;
    const hx = Math.cos(a) * rr, hz = Math.sin(a) * rr;
    rb.add(new THREE.CylinderGeometry(0.06, 0.06, 4.2, 6).translate(hx, 2.9, hz), pole);
    const body = new THREE.BoxGeometry(0.5, 0.7, 1.6);
    body.rotateY(-a);
    body.translate(hx, 1.9 + (i % 3) * 0.3, hz);
    rb.add(body, horse);
    const head = new THREE.BoxGeometry(0.35, 0.8, 0.5);
    head.translate(0, 0.3, 0.75);
    head.rotateY(-a);
    head.translate(hx, 2.2 + (i % 3) * 0.3, hz);
    rb.add(head, horse);
  }
  rb.build(rot);
  g.add(rot);
  if (night) {
    const l = new THREE.PointLight("#ffd39a", 60, 18);
    l.position.set(x, 4, z);
    g.add(l);
  }
  return rot;
}

/** 동화 성 탑 (원기둥 + 원뿔 지붕) */
export function castleTower(b: Batch, wall: THREE.Material, cone: THREE.Material, tip: THREE.Material, x: number, z: number, r: number, h: number, ch: number, y0 = 0) {
  const cg = new THREE.CylinderGeometry(r, r * 1.05, h, 20);
  scaleUV(cg, Math.max(1, r), h / 6);
  b.add(cg.translate(x, y0 + h / 2, z), wall);
  b.add(new THREE.ConeGeometry(r * 1.25, ch, 20).translate(x, y0 + h + ch / 2, z), cone);
  b.add(new THREE.CylinderGeometry(0.06, 0.22, ch * 0.25, 6).translate(x, y0 + h + ch * 1.12, z), tip);
}

// ═════════════════ 서울 궁궐·사찰·종각 ═════════════════

/** 정전 (창덕궁 인정전·창경궁 명정전): 박석 마당 · 월대 · 정전 · 정문 · 행각 */
function throneHall(night: boolean, o: { name: string; gate: string; xw: number[]; zw: number[]; double: boolean; tiers: [number, number][]; colH: number; yard: [number, number]; gateBays: number }): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const [HX, HZ] = o.yard;
  const cz = -HZ * 0.35;
  b.box(HX * 2, 0.1, HZ * 2, kit.m.paving, 0, 0, 0, 0, [(HX * 2) / 7, (HZ * 2) / 7]);
  b.box(5.5, 0.12, HZ - 6, kit.m.stoneLight, 0, 0.1, HZ / 2 + 3, 0);
  for (let i = 0; i < 9; i++) for (const sx of [-1, 1]) b.box(0.45, 0.8, 0.3, kit.m.stoneLight, sx * 5.5, 0.1, cz + o.tiers[0][1] + 5 + i * 2);
  // 월대
  let y = 0;
  o.tiers.forEach(([hx, hz], i) => {
    const h = 1.2;
    b.box(hx * 2, h, hz * 2, kit.m.granite, 0, y, cz, 0, [hx / 1.5, h]);
    balustrade(kit, b, rectPts(hx - 0.2, hz - 0.2, y + h, cz), 0.8, 2.2, (p) => Math.abs(p.x) < 3.4 && p.z > cz);
    steps(kit, b, 0, y, cz + hz, h, 5.5, 1);
    if (i === 0) for (const sx of [-1, 1]) steps(kit, b, sx * hx * 0.6, y, cz + hz, h, 2.6, 1);
    y += h;
  });
  // 정전
  b.box(centered(o.xw).slice(-1)[0] * 2 + 4, 0.5, centered(o.zw).slice(-1)[0] * 2 + 4, kit.m.granite, 0, y, cz);
  y += 0.5;
  const xs = centered(o.xw), zs = centered(o.zw).map((z) => z + cz);
  const wx = xs[xs.length - 1], wz = (zs[zs.length - 1] - zs[0]) / 2;
  const lowTop = hall(kit, b, { xs, zs, y, colH: o.colH, colR: 0.4, front: "door", back: "wall", sides: "window", bracketH: 1.2 });
  const over = 3.4;
  let signY: number, signZ: number;
  if (o.double) {
    const uxs = xs.map((x) => x * 0.8), uzs = zs.map((z) => (z - cz) * 0.66 + cz);
    const uwx = uxs[uxs.length - 1], uwz = wz * 0.66;
    const lowR: RoofOpt = { A: wx + over, B: wz + over, L: 0, H: 3.8, type: "hip", lift: 0.9, flare: 0.9, t: 0.55 };
    lowR.vMax = 1 - (uwz - 0.2) / lowR.B;
    lowR.L = lowR.A + (uwx - 0.2 - lowR.A) / lowR.vMax;
    const ly = eaveY(lowR, wz, lowTop);
    roof(kit, b, lowR, [0, ly, cz]);
    const upTop = hall(kit, b, { xs: uxs, zs: uzs, y: ly + 0.6, colH: 3.8, colR: 0.38, front: "window", back: "wall", sides: "window", bracketH: 1.3 });
    const upR: RoofOpt = { A: uwx + over * 0.92, B: uwz + over * 0.92, L: uwx * 0.8, H: 6.0, type: "hipgable", vg: 0.5, lift: 1.2, flare: 1.0, t: 0.62, rw: 0.6, japsang: 7 };
    roof(kit, b, upR, [0, eaveY(upR, uwz, upTop), cz]);
    signY = ly + 0.6 + 2.6;
    signZ = cz + uwz + 0.85;
  } else {
    const r: RoofOpt = { A: wx + over, B: wz + over, L: wx * 0.68, H: 6.2, type: "hipgable", vg: 0.5, lift: 1.1, flare: 1.0, t: 0.6, rw: 0.6, japsang: 5 };
    roof(kit, b, r, [0, eaveY(r, wz, lowTop), cz]);
    signY = lowTop - 0.9;
    signZ = cz + wz + 0.7;
  }
  // 행각 (사방 회랑을 낮은 맞배 건물로)
  const gw = o.gateBays * 2.2 + 2;
  const wing = (x0: number, z0: number, x1: number, z1: number) => {
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const len = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const n = Math.max(2, Math.round(len / 3.3));
    const t = new Batch();
    hall(kit, t, { xs: centered(Array(n).fill(len / n)), zs: [-2.4, 2.4], y: 0.4, colH: 3.0, colR: 0.2, front: "open", back: "wall", sides: "wall", bracketH: 0.3 });
    t.box(len + 0.6, 0.4, 5.6, kit.m.granite, 0, 0, 0);
    const r: RoofOpt = { A: len / 2 + 0.6, B: 3.6, L: 0, H: 2.4, type: "gable", t: 0.35, rw: 0.38 };
    roof(kit, t, r, [0, eaveY(r, 2.4, 3.7), 0]);
    const grp = new THREE.Group();
    t.build(grp);
    grp.position.set(mx, 0, mz);
    // 앞(열린 쪽)이 마당을 보게
    grp.rotation.y = alongX ? (mz > 0 ? Math.PI : 0) : mx > 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(grp);
  };
  wing(-HX, -HZ, HX, -HZ);
  wing(-HX, -HZ + 3, -HX, HZ - 3);
  wing(HX, -HZ + 3, HX, HZ - 3);
  wing(-HX, HZ, -gw, HZ);
  wing(gw, HZ, HX, HZ);
  // 정문: 정면 3칸 단층 팔작
  const gx = centered(Array(o.gateBays).fill(4.2));
  b.box(gx[gx.length - 1] * 2 + 3, 0.6, 9, kit.m.granite, 0, 0, HZ);
  const gTop = hall(kit, b, { xs: gx, zs: [HZ - 2.6, HZ + 2.6], y: 0.6, colH: 4.2, colR: 0.34, front: "plank", back: "plank", sides: "wall", bracketH: 1.0 });
  const gr: RoofOpt = { A: gx[gx.length - 1] + 2.6, B: 2.6 + 2.6, L: gx[gx.length - 1] * 0.6, H: 4.0, type: "hipgable", vg: 0.52, lift: 0.8, flare: 0.7, t: 0.5, rw: 0.5, japsang: 3 };
  roof(kit, b, gr, [0, eaveY(gr, 2.6, gTop), HZ]);
  b.build(g);
  sign(g, o.name, false, 3.6, 0, signY, signZ);
  sign(g, o.gate, false, 2.6, 0, gTop - 1.0, HZ + 3.05);
  addLights(g, night, [[-14, 3, cz + 18, -8, 12, cz], [14, 3, cz + 18, 8, 12, cz], [0, 3, cz + 20, 0, 14, cz]], "#ffc98a", 1.3);
  return { group: g, walk: [[-HX + 6, cz + o.tiers[0][1] + 3, HX - 6, HZ - 6, 0.1], [-2.4, HZ + 4, 2.4, HZ + 24, 0]], path: 8, keep: [HX + 4, HZ + 5] };
}

const changdeokgungOld = (night: boolean) =>
  throneHall(night, { name: "仁政殿", gate: "仁政門", xw: [4.6, 5.2, 5.8, 5.2, 4.6], zw: [3.4, 4.0, 4.0, 3.4], double: true, tiers: [[19, 14], [15.5, 11]], colH: 5.6, yard: [36, 38], gateBays: 3 });
const changgyeonggungOld = (night: boolean) =>
  throneHall(night, { name: "明政殿", gate: "明政門", xw: [3.9, 4.4, 5.0, 4.4, 3.9], zw: [3.4, 3.8, 3.4], double: false, tiers: [[16, 12], [13, 9.5]], colH: 4.8, yard: [30, 32], gateBays: 3 });

/** 정전 일곽 블렌더 모형 (scripts/blender/seoul_palaces.py throne_hall) — 걷는 길·현판은 throneHall 과 같은 자리 */
function throneGlb(night: boolean, o: { id: string; box: LmBox; old: (night: boolean) => DioModel; name: string; gate: string; yard: [number, number]; tier0: number; sign: [number, number]; gateSign: [number, number] }): DioModel {
  const [HX, HZ] = o.yard;
  const cz = -HZ * 0.35;
  const { group, ready } = lmGroup(o.id, night, o.box, o.old, (g) => {
    sign(g, o.name, false, 3.6, 0, o.sign[0], o.sign[1]);
    sign(g, o.gate, false, 2.6, 0, o.gateSign[0], o.gateSign[1]);
    addLights(g, night, [[-14, 3, cz + 18, -8, 12, cz], [14, 3, cz + 18, 8, 12, cz], [0, 3, cz + 20, 0, 14, cz]], "#ffc98a", 1.3);
  });
  return { group, ready, walk: [[-HX + 6, cz + o.tier0 + 3, HX - 6, HZ - 6, 0.1], [-2.4, HZ + 4, 2.4, HZ + 24, 0]], path: 8, keep: [HX + 4, HZ + 5] };
}
const changdeokgung = (night: boolean) =>
  throneGlb(night, { id: "changdeokgung", box: [-39.7, -41.7, 39.7, 44.5, 22.3], old: changdeokgungOld, name: "仁政殿", gate: "仁政門", yard: [36, 38], tier0: 14, sign: [12.85, -7.57], gateSign: [4.8, 41.05] });
const changgyeonggung = (night: boolean) =>
  throneGlb(night, { id: "changgyeonggung", box: [-33.7, -35.7, 33.7, 38.5, 15.9], old: changgyeonggungOld, name: "明政殿", gate: "明政門", yard: [30, 32], tier0: 12, sign: [8.0, -5.2], gateSign: [4.8, 35.05] });

// ───────────────── 조계사: 대웅전(정면 7칸) · 회화나무 · 팔층석탑 · 연등 ─────────────────
/** 조계사 대웅전 앞문 꽃살문 그림 + 마당 연등 하늘 (y·front = 대웅전 기단 윗면·앞면) */
function jogyesaDeco(g: THREE.Group, night: boolean, kit: Kit, h: { y: number; front: number }) {
  const b2 = new Batch();
  // 대웅전 앞문 (사진 대조): 칸마다 청록 틀 꽃살문, 가운데 세 칸은 유리 너머 금빛 불상
  const doorT = ctex(512, 128, (x, w, hh) => {
    const bays = 7;
    for (let i = 0; i < bays; i++) {
      const x0 = (i * w) / bays, bw = w / bays;
      x.fillStyle = "#1f6d6a"; x.fillRect(x0, 0, bw, hh);
      x.fillStyle = "#2a8a86"; x.fillRect(x0 + 3, 3, bw - 6, hh - 6);
      if (i >= 2 && i <= 4) {
        x.fillStyle = "#6b4a22"; x.fillRect(x0 + 7, 10, bw - 14, hh - 30);
        const gr = x.createRadialGradient(x0 + bw / 2, hh * 0.45, 2, x0 + bw / 2, hh * 0.45, bw * 0.4);
        gr.addColorStop(0, "#ffe9a0"); gr.addColorStop(0.5, "#d9a43c"); gr.addColorStop(1, "#6b4a22");
        x.fillStyle = gr; x.fillRect(x0 + 7, 10, bw - 14, hh - 30);
      } else {
        x.strokeStyle = "#a9d8cf"; x.lineWidth = 1.2;
        for (let k = -hh; k < bw; k += 6) {
          x.beginPath(); x.moveTo(x0 + 6 + k, 8); x.lineTo(x0 + 6 + k + hh, 8 + hh); x.stroke();
          x.beginPath(); x.moveTo(x0 + 6 + k + hh, 8); x.lineTo(x0 + 6 + k, 8 + hh); x.stroke();
        }
        x.fillStyle = "#1f6d6a"; x.fillRect(x0, 0, 6, hh); x.fillRect(x0 + bw - 6, 0, 6, hh);
      }
      x.fillStyle = "#c23a2f"; x.fillRect(x0 + 4, hh - 20, bw - 8, 16); // 궁판
      x.fillStyle = "#e4b84a"; x.fillRect(x0 + bw / 2 - 6, hh - 16, 12, 8);
    }
  }, false);
  const doorM = new THREE.MeshStandardMaterial({ map: doorT, roughness: 0.55, ...(night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: doorT, emissiveIntensity: 0.5 } : {}) });
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(29.2, 5.0), doorM).translateX(0).translateY(h.y + 2.55).translateZ(h.front + 0.13));
  // 연등 하늘 (사진 대조): 대웅전 앞 마당 전체를 덮는 오색 연등 줄 — 줄마다 한 색, 이름표 꼬리
  {
    const cols = ["#e8414e", "#f7a21b", "#ffd23f", "#4cbf5a", "#2f8fe0", "#ff6fb0", "#9b5de5", "#ffffff"];
    const geo = new THREE.SphereGeometry(0.28, 10, 6).scale(1, 0.9, 1);
    const tag = new THREE.BoxGeometry(0.16, 0.42, 0.01).translate(0, -0.44, 0);
    const nx = 66, nz = 30, x0 = -21.5, z0 = -3.2, dx = 0.66, dz = 0.78, Y = 6.6;
    const lm = night ? new THREE.MeshBasicMaterial({ color: "#ffffff" }) : new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 });
    const L = new THREE.InstancedMesh(geo, lm, nx * nz);
    const T = new THREE.InstancedMesh(tag, new THREE.MeshStandardMaterial({ color: "#f4efe0", roughness: 0.8, side: THREE.DoubleSide }), nx * nz);
    const o = new THREE.Object3D();
    const rr = rng(31);
    let k = 0;
    for (let j = 0; j < nz; j++) {
      const c = new THREE.Color(cols[j % cols.length]);
      for (let i = 0; i < nx; i++) {
        const t = i / (nx - 1);
        o.position.set(x0 + i * dx, Y - Math.sin(t * Math.PI) * 0.7 + (rr() - 0.5) * 0.08, z0 + j * dz);
        o.rotation.set(0, rr() * 0.6, 0);
        o.updateMatrix();
        L.setMatrixAt(k, o.matrix); T.setMatrixAt(k, o.matrix);
        L.setColorAt(k, c); T.setColorAt(k, new THREE.Color(rr() < 0.3 ? "#ffe680" : "#f6f1e2"));
        k++;
      }
    }
    g.add(L, T);
    // 줄을 거는 쇠기둥 (마당 둘레)
    for (const px of [-22.2, 22.2]) for (let j = 0; j <= 3; j++) b2.box(0.18, Y + 0.6, 0.18, kit.m.granite, px, 0.1, z0 + j * (nz * dz) / 3);
    b2.build(g);
  }
}

function jogyesa(night: boolean): DioModel {
  const kit = makeKit(night);
  const h = { y: 1.7, front: -4.4, colTop: 9.0 };
  const { group, ready } = lmGroup("jogyesa", night, [-35, -28, 35, 28, 23.6], jogyesaOld, (g) => {
    jogyesaDeco(g, night, kit, h);
    sign(g, "大雄殿", false, 3.4, 0, h.colTop - 1.1, h.front + 0.5);
    addLights(g, night, [[-14, 0.3, 8, -6, 10, -12], [14, 0.3, 8, 6, 10, -12], [0, 0.3, 14, 0, 12, -12]], "#ffd39a", 1.3);
  });
  return { group, ready, walk: [[-30, -1, 30, 26, 0.1]], path: 8 };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function jogyesaOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  b.box(70, 0.1, 56, kit.m.paving, 0, 0, 0, 0, [10, 8]);
  const h = templeHall(kit, b, { xw: [4.0, 4.4, 4.6, 5.0, 4.6, 4.4, 4.0], zw: [3.6, 4.0, 4.0, 3.6], z: -12, y: 0.1, colH: 6.0, roofH: 7.4, over: 3.4, type: "hipgable", plat: 1.6, bracket: 1.3, colR: 0.42, sides: "window" });
  stonePagoda(b, kit.m.stoneLight, -9, 9, 8, 1.6, 0.1);
  bigTree(b, sm.bark, sm.leaf, 25, 6, 22, 9, 5, 0.1); // 회화나무 (천연기념물, 수령 약 500년) — 대웅전 앞 오른쪽
  b.box(5, 0.6, 5, kit.m.granite, 25, 0.1, 6);
  b.build(g);
  jogyesaDeco(g, night, kit, h);
  sign(g, "大雄殿", false, 3.4, 0, h.colTop - 1.1, h.front + 0.5);
  addLights(g, night, [[-14, 0.3, 8, -6, 10, -12], [14, 0.3, 8, 6, 10, -12], [0, 0.3, 14, 0, 12, -12]], "#ffd39a", 1.3);
  return { group: g, walk: [[-30, -1, 30, 26, 0.1]], path: 8 };
}

// ───────────────── 보신각: 2단 돌 기단 위 정면 5칸·측면 4칸 중층 누각 + 종 ─────────────────
function bosingak(night: boolean): DioModel {
  const { group, ready } = lmGroup("bosingak", night, [-23, -20, 23, 20, 19.1], bosingakOld, (g) => {
    sign(g, "普信閣", false, 3.0, 0, 9.68, 6.55);
    addLights(g, night, [[-9, 2.3, 9, -3, 10, 0], [9, 2.3, 9, 3, 10, 0], [0, 0.2, 14, 0, 12, 0]], "#ffd39a", 1.2);
  });
  return { group, ready, walk: [[-22, 11, 22, 19, 0.1]], path: 6, keep: [23, 20] };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function bosingakOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  b.box(46, 0.1, 40, kit.m.paving, 0, 0, 0, 0, [6, 6]);
  b.box(25, 1.1, 21, kit.m.granite, 0, 0, 0, 0, [8, 0.6]);
  b.box(21, 1.1, 17, kit.m.granite, 0, 1.1, 0, 0, [7, 0.6]);
  balustrade(kit, b, rectPts(10.3, 8.3, 2.2), 0.8, 2, (p) => Math.abs(p.x) < 2 && p.z > 0);
  steps(kit, b, 0, 0, 10.5, 1.1, 4, 1);
  steps(kit, b, 0, 1.1, 8.5, 1.1, 3.6, 1);
  // 사진 대조: 지붕은 하나(팔작), 아래층은 사방이 트인 높은 기둥, 위층은 붉은 난간 두른 마루 + 종
  const xs = centered([3.0, 3.2, 3.6, 3.2, 3.0]), zs = centered([2.9, 3.1, 3.1, 2.9]);
  const wx = xs[xs.length - 1], wz = zs[zs.length - 1];
  const y0 = 2.2, LH = 4.4, UY = y0 + LH + 0.35, UH = 4.4;
  hall(kit, b, { xs, zs, y: y0, colH: LH, colR: 0.36, front: "open", back: "open", sides: "open", bracketH: 0.45 });
  b.box(wx * 2 + 2.6, 0.35, wz * 2 + 2.6, kit.m.wood, 0, y0 + LH, 0); // 위층 마루 (기둥 밖으로 내민 쪽마루)
  b.box(wx * 2 + 2.7, 0.3, wz * 2 + 2.7, kit.m.band, 0, y0 + LH - 0.3, 0);
  const railM = kit.M("#a8342b", undefined, { roughness: 0.7 });
  const RX = wx + 1.2, RZ = wz + 1.2;
  for (const [ax, az, bx, bz] of [[-RX, RZ, RX, RZ], [-RX, -RZ, RX, -RZ], [-RX, -RZ, -RX, RZ], [RX, -RZ, RX, RZ]] as const) {
    const len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax), cx = (ax + bx) / 2, cz = (az + bz) / 2;
    b.box(len, 0.14, 0.16, railM, cx, UY + 0.95, cz, ry); // 돌난대
    b.box(len, 0.1, 0.12, railM, cx, UY + 0.35, cz, ry); // 아래 띠
    const n = Math.round(len / 0.5);
    for (let i = 0; i <= n; i++) { const t = i / n; b.box(0.08, 0.6, 0.08, railM, ax + (bx - ax) * t, UY + 0.35, az + (bz - az) * t); } // 난간 살
    for (let i = 0; i <= 4; i++) { const t = i / 4; b.box(0.2, 1.2, 0.2, railM, ax + (bx - ax) * t, UY, az + (bz - az) * t); } // 난간 기둥
  }
  const top = hall(kit, b, { xs, zs, y: UY, colH: UH, colR: 0.34, front: "open", back: "open", sides: "open", bracketH: 1.1 });
  const r: RoofOpt = { A: wx + 3.2, B: wz + 3.2, L: wx * 0.58, H: 5.4, type: "hipgable", lift: 1.15, flare: 0.95, t: 0.6, rw: 0.6, japsang: 5 };
  roof(kit, b, r, [0, eaveY(r, wz, top), 0]);
  // 종 (보신각종 복제, 높이 3.2m) — 위층 대들보에 매달림
  const bronze = new THREE.MeshStandardMaterial({ color: "#5f5a3c", roughness: 0.45, metalness: 0.7 });
  b.add(lathe([[0, 1.0], [0.25, 1.04], [1.3, 0.88], [2.2, 0.72], [2.55, 0.55], [2.7, 0.15]], 28).translate(0, UY + 0.6, 0), bronze);
  b.box(0.3, 0.9, 0.3, bronze, 0, UY + 3.3, 0);
  b.build(g);
  sign(g, "普信閣", false, 3.0, 0, UY + UH * 0.62, wz + 0.55);
  addLights(g, night, [[-9, 2.3, 9, -3, 10, 0], [9, 2.3, 9, 3, 10, 0], [0, 0.2, 14, 0, 12, 0]], "#ffd39a", 1.2);
  return { group: g, walk: [[-22, 11, 22, 19, 0.1]], path: 6, keep: [23, 20] };
}

// ═════════════════ 부산 ═════════════════

// ───────────────── 범어사: 돌기둥 일주문(조계문) → 계단 → 대웅전(정면 3칸 맞배) ─────────────────
function beomeosa(night: boolean): DioModel {
  const T1 = 3.2, T2 = 6.4;
  const h = { colTop: 13.1, front: -26.4 }, signY = 2.45; // scripts/blender/busan_gangwon.py INFO
  const { group, ready } = lmGroup("beomeosa", night, [-31, -40, 31, 26, 18.7], beomeosaOld, (g) => {
    lanterns(g, night, -10, -26, 14, 3, 1.5, 2.2, T2 + 4.5, 8);
    sign(g, "曹溪門", false, 2.2, 0, signY, 17.6);
    sign(g, "大雄殿", false, 2.6, 0, h.colTop - 1.0, h.front + 0.5);
    addLights(g, night, [[-6, 0.3, 22, 0, 6, 16], [6, 0.3, 22, 0, 6, 16], [0, T2, -20, 0, T2 + 7, -31]], "#ffd39a", 1.2);
  });
  return { group, ready, ground: (_x, z) => (z < -18 ? T2 : z < 2 ? T1 : 0), walk: [[-2, 4, 2, 24, 0.1], [-20, -16, 20, -1, T1 + 0.1], [-20, -24, 20, -19, T2 + 0.1]], path: 5, keep: [26, 24], forest: false };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function beomeosaOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const T1 = 3.2, T2 = 6.4; // 축대 높이
  const ground = (_x: number, z: number) => (z < -18 ? T2 : z < 2 ? T1 : 0);
  b.box(60, 0.1, 24, sm.sand, 0, 0, 14);
  b.box(60, T1, 20, kit.m.ashlar, 0, 0, -8, 0, [12, 1]);
  b.box(60, 0.1, 20, sm.sand, 0, T1, -8);
  b.box(60, T2, 22, kit.m.ashlar, 0, 0, -29, 0, [12, 1.5]);
  b.box(60, 0.1, 22, sm.sand, 0, T2, -29);
  steps(kit, b, 0, 0, 2, T1, 4, 1);
  steps(kit, b, 0, T1, -18, T2 - T1, 4, 1);
  // 일주문 (보물, 1614년 · 1781년 고쳐 지음): 높은 돌기둥 위 짧은 나무 기둥, 다포, 맞배
  const il = iljumun(kit, b, 0, 16, { w: 3.4, stone: true });
  // 천왕문 자리: 정면 3칸 맞배
  templeHall(kit, b, { xw: [3.2, 3.6, 3.2], zw: [2.8, 2.8], z: -5, y: T1, colH: 3.6, roofH: 3.4, over: 2.0, type: "gable", plat: 0.5, front: "open", bracket: 0.7 });
  // 대웅전 (보물): 정면 3칸·측면 3칸 단층 맞배, 화려한 다포
  const h = templeHall(kit, b, { xw: [3.6, 4.2, 3.6], zw: [3.0, 3.2, 3.0], z: -31, y: T2, colH: 4.4, roofH: 4.8, over: 2.6, type: "gable", plat: 1.0, bracket: 1.3 });
  stonePagoda(b, kit.m.stoneLight, 9, -24, 3, 1.3, T2); // 삼층석탑 (보물)
  b.build(g);
  lanterns(g, night, -10, -26, 14, 3, 1.5, 2.2, T2 + 4.5, 8);
  sign(g, "曹溪門", false, 2.2, 0, il.signY, 17.6);
  sign(g, "大雄殿", false, 2.6, 0, h.colTop - 1.0, h.front + 0.5);
  addLights(g, night, [[-6, 0.3, 22, 0, 6, 16], [6, 0.3, 22, 0, 6, 16], [0, T2, -20, 0, T2 + 7, -31]], "#ffd39a", 1.2);
  return { group: g, ground, walk: [[-2, 4, 2, 24, 0.1], [-20, -16, 20, -1, T1 + 0.1], [-20, -24, 20, -19, T2 + 0.1]], path: 5, keep: [26, 24], forest: false };
}

// ───────────────── 해동용궁사 ─────────────────
// 관광공사 소개: 바닷가 바위 위 대웅전, 대웅전 옆 굴법당(미륵좌상 = 득남불), 용왕당(용궁단), 범종각, 대웅전 앞 사사자 석탑,
// 바다를 바라보고 선 해수관음대불, 108계단, 해돋이 바위. 입구 길의 12지신상·용문교·황금 포대화상은 널리 알려진 모습대로.
function yonggungsa(night: boolean): DioModel {
  const S = 5, P = 15, sx = -30;
  const h = { colTop: 11.0, front: -13.0 }; // scripts/blender/busan_gangwon.py INFO
  const { group, ready } = lmGroup("yonggungsa", night, [-110, -93, 110, 15, 27], yonggungsaOld, (g) => {
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
    lanterns(g, night, -18, -9, 26, 3, 1.4, 2.2, S + 4.2, 12);
    lanterns(g, night, sx - 1.2, -22, 2, 5, 2.4, 2.2, P - 2, 13, 0);
    sign(g, "大雄殿", false, 2.6, 0, h.colTop - 0.9, h.front + 0.5);
    addLights(g, night, [[-10, S, 0, -2, S + 6, -16], [10, S, 0, 2, S + 6, -16], [30, P, 0, 30, P + 6, -12]], "#ffd39a", 1.3);
  });
  return {
    group,
    ready,
    ground: (x, z) => (z < -23 ? P : x > 18 && x < 42 && z < 0 ? P : Math.abs(x) < 24 && z < 0 ? S : 0.25),
    noTree: (x, z) => z > -26 && !(x > 22 && z < -2),
    walk: [[-20, -9, 18, -2, S + 0.15], [-60, -40, 10, -27, P + 0.2]],
    clip: true,
    keep: [34, 26],
  };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function yonggungsaOld(night: boolean): DioModel {
  const kit = makeKit(night);
  kit.m.tile.side = THREE.DoubleSide;
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
  const S = 5, P = 15; // 바위 마당 · 뒤 언덕 높이
  const rr = rng(4);
  // 뒤 언덕 (소나무 숲) — 오른쪽(+x)은 관음대불 언덕으로 앞까지 내려옴
  b.box(220, P, 70, sm.rock, 0, 0, -58, 0, [22, 2]);
  b.box(220, 0.2, 70, sm.grass, 0, P, -58);
  for (let i = 0; i < 30; i++) rock(b, sm.rock, -60 + i * 4 + rr() * 2, P * 0.5, -23 + rr() * 1.5, 3 + rr() * 2, P * 0.55, 2.5, 500 + i);
  b.box(24, P, 24, sm.rock, 30, 0, -12, 0, [3, 2]);
  b.box(24, 0.2, 24, sm.grass, 30, P, -12);
  for (let i = 0; i < 8; i++) rock(b, sm.rock, 18.5 + rr() * 1.5, P * 0.5, -22 + i * 3, 2.4, P * 0.52, 2.6, 520 + i);
  for (let i = 0; i < 8; i++) rock(b, sm.rock, 20 + i * 3, P * 0.45, 0.2 + rr(), 2.6, P * 0.5, 2.4, 540 + i);
  // 바위 마당 (대웅전 터)
  b.box(48, S, 22, sm.rock, 0, 0, -11, 0, [6, 1]);
  b.box(48, 0.15, 22, kit.m.paving, 0, S, -11, 0, [6, 3]);
  for (let i = 0; i < 28; i++) {
    const t = i / 27;
    rock(b, sm.rock, -26 + t * 56 + rr() * 2, rr() * 2.5, 0.5 + rr() * 5, 3 + rr() * 2.5, 2.5 + rr() * 3, 3 + rr() * 2, 50 + i);
  }
  // 해돋이 바위 (앞바다 쪽 너른 바위)
  rock(b, sm.rock, 18, 2.2, 9, 7, 3.4, 4.5, 90);
  // 108계단: 언덕 꼭대기 바위 틈 → 아래 바위 턱 (석등 줄)
  const sx = -30;
  rock(b, sm.rock, sx - 4.5, P + 2, -24, 3, 5, 3, 91);
  rock(b, sm.rock, sx + 4.5, P + 2, -24, 3, 5, 3, 92);
  steps(kit, b, sx, S, -24, P - S, 3.2, 1);
  for (let k = 0; k < 5; k++)
    for (const s2 of [-1, 1]) {
      const zz = -23 + k * 2.2, yy = P - (k * 2.2 * (P - S)) / 10.6;
      b.box(0.5, 1.2, 0.5, kit.m.stoneLight, sx + s2 * 2.3, yy, zz);
      b.box(0.8, 0.5, 0.8, kit.m.stoneLight, sx + s2 * 2.3, yy + 1.2, zz);
    }
  b.box(10, S, 8, sm.rock, sx, 0, -9, 0, [2, 1]);
  b.box(10, 0.15, 8, kit.m.paving, sx, S, -9);
  // 용문교: 계단 아래 턱 → 바위 마당 (바닷물이 드나드는 골 위 무지개 다리)
  const bp: THREE.Vector3[] = [];
  for (let k = 0; k <= 8; k++) bp.push(V(sx + 5 + k * 0.6, S - 0.3 + Math.sin((k / 8) * Math.PI) * 1.4, -9));
  for (let k = 0; k < 8; k++) b.add(beam(bp[k], bp[k + 1], 2.6, 0.45), kit.m.stoneLight);
  balustrade(kit, b, [V(sx + 5, S, -10.4), V(sx + 9.8, S, -10.4)], 0.7, 1.2);
  balustrade(kit, b, [V(sx + 5, S, -7.6), V(sx + 9.8, S, -7.6)], 0.7, 1.2);
  // 황금 포대화상 (배를 만지는 득남불) — 다리 건너 앞
  const gold = kit.M("#d9a83a", undefined, { roughness: 0.3, metalness: 0.7 });
  b.box(2, 1, 2, kit.m.granite, -19, S, -4);
  b.add(new THREE.SphereGeometry(1.05, 16, 12).scale(1.1, 1, 1).translate(-19, S + 1.9, -4), gold);
  b.add(new THREE.SphereGeometry(0.55, 14, 10).translate(-19, S + 3.2, -4.1), gold);
  // 대웅전: 정면 3칸·측면 2칸 팔작, 바다(앞)를 봄
  const h = templeHall(kit, b, { xw: [3.4, 4.0, 3.4], zw: [3.0, 3.0], z: -16, y: S, colH: 3.9, roofH: 4.4, over: 2.5, type: "hipgable", plat: 1.0, bracket: 1.1 });
  // 사사자 삼층석탑: 네 마리 사자가 몸돌을 떠받침
  {
    const st = kit.m.stoneLight, x = 0, z = -5;
    b.box(4, 0.6, 4, st, x, S, z);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rock(b, sm.white, x + dx * 1.1, S + 1.2, z + dz * 1.1, 0.55, 0.65, 0.7, 9 + dx + dz * 3);
    b.box(3.3, 0.35, 3.3, st, x, S + 1.9, z);
    stonePagoda(b, st, x, z, 3, 1.5, S + 2.25 - 1.5 * 1.15);
  }
  // 굴법당 (왼쪽 바위 굴 + 앞 전각)
  rock(b, sm.rock, -16, S + 4, -18, 6, 6, 5, 93);
  b.box(2.4, 2.6, 1.2, kit.m.dark, -16, S, -13.6);
  templeHall(kit, b, { xw: [2.4], zw: [2.0], x: -16, z: -12.2, y: S, colH: 2.6, roofH: 2.2, over: 1.2, type: "hipgable", front: "open", bracket: 0.4 });
  // 범종각 (네모 정자 + 종)
  const bb = new Batch();
  rectPavilion(kit, bb, { xw: [3.0], zw: [3.0], floorY: 0.6, colH: 3.0, roofH: 2.6, over: 1.3 });
  bb.add(lathe([[0, 0.7], [0.2, 0.72], [0.9, 0.6], [1.4, 0.48], [1.7, 0.08]], 20).translate(0, 1.4, 0), new THREE.MeshStandardMaterial({ color: "#5f5a3c", roughness: 0.45, metalness: 0.7 }));
  const bg = new THREE.Group();
  bb.build(bg);
  bg.position.set(12, S, -16);
  g.add(bg);
  // 용왕당 (바닷가 바위 위 작은 당)
  rock(b, sm.rock, -24, 2.6, 3, 4.5, 4, 4, 94);
  templeHall(kit, b, { xw: [2.2], zw: [1.8], x: -24, z: 2.6, y: 5.6, colH: 2.2, roofH: 1.9, over: 1.0, type: "hipgable", bracket: 0.3 });
  // 해수관음대불: 오른쪽 언덕 위, 바다를 보고 선 흰 화강암 입상 (약 10m)
  const gb = new Batch();
  standingGuanyin(gb, sm.white, kit.m.granite);
  const gq = new THREE.Group();
  gb.build(gq);
  gq.scale.setScalar(0.62);
  gq.position.set(30, P, -12);
  g.add(gq);
  steps(kit, b, 20, S, -6, P - S, 2.4, 1, -Math.PI / 2);
  // 입구 길 12지신상 (언덕 위 길가 한 줄)
  for (let i = 0; i < 12; i++) {
    const x = -62 + i * 3.4;
    b.box(1.1, 0.9, 1.1, kit.m.granite, x, P, -30);
    b.add(new THREE.CapsuleGeometry(0.42, 1.2, 4, 8).translate(x, P + 1.75, -30), kit.m.stoneLight);
    b.add(new THREE.SphereGeometry(0.42, 10, 8).translate(x, P + 2.85, -30), kit.m.stoneLight);
  }
  b.build(g);
  for (let i = 0; i < 12; i++) placed(g, (pb) => pine(pb, sm.bark, sm.needle, 6 + rr() * 4, (rr() - 0.5) * 0.4, 0), -60 + rr() * 110, P, -30 - rr() * 30);
  for (let i = 0; i < 4; i++) placed(g, (pb) => pine(pb, sm.bark, sm.needle, 5 + rr() * 2, -0.3, 0), 22 + rr() * 14, P, -20 + rr() * 16);
  lanterns(g, night, -18, -9, 26, 3, 1.4, 2.2, S + 4.2, 12);
  lanterns(g, night, sx - 1.2, -22, 2, 5, 2.4, 2.2, P - 2, 13, 0);
  sign(g, "大雄殿", false, 2.6, 0, h.colTop - 0.9, h.front + 0.5);
  addLights(g, night, [[-10, S, 0, -2, S + 6, -16], [10, S, 0, 2, S + 6, -16], [30, P, 0, 30, P + 6, -12]], "#ffd39a", 1.3);
  return {
    group: g,
    ground: (x, z) => (z < -23 ? P : x > 18 && x < 42 && z < 0 ? P : Math.abs(x) < 24 && z < 0 ? S : 0.25),
    noTree: (x, z) => z > -26 && !(x > 22 && z < -2),
    walk: [[-20, -9, 18, -2, S + 0.15], [-60, -40, 10, -27, P + 0.2]],
    clip: true,
    keep: [34, 26],
  };
}

// ───────────────── 감천문화마을: 산비탈 계단식 파스텔 집 · 미로 골목 계단 · 전망대 ─────────────────
function gamcheon(night: boolean): DioModel {
  const TD = 7, TH = 3.4, NT = 9, z0 = 18, W = 46;
  const terr = (z: number) => (z >= z0 ? 0 : Math.min(NT, Math.ceil((z0 - z) / TD)) * TH);
  const { group, ready } = lmGroup("gamcheon", night, [-46, -78, 47, 29, 41], gamcheonOld, (g) => {
    addLights(g, night, [[-20, 0.3, z0 + 10, -10, 18, -10], [20, 0.3, z0 + 10, 10, 18, -10]], "#ffd39a", 1.4);
  }, { GB_fishWall: fishWall(night) });
  return {
    group,
    ready,
    ground: (_x, z) => terr(z),
    noTree: (_x, z) => z > -NT * TD + z0 + TD,
    walk: [[-40, z0 + 1, 40, z0 + 7, 0.08]],
    path: 0,
    clip: true,
    keep: [W, 32],
  };
}

/** 감천 골목 담 물고기 그림 */
function fishWall(night: boolean) {
  const kit = makeKit(night);
  return kit.M("#ffffff", ctex(256, 64, (c, w, hh) => {
    c.fillStyle = "#fdfaf2";
    c.fillRect(0, 0, w, hh);
    const cols = ["#3c8dde", "#e8505b", "#f9a826", "#46b07a"];
    for (let k = 0; k < 6; k++) {
      c.fillStyle = cols[k % 4];
      c.beginPath();
      c.ellipse(20 + k * 42, 32, 14, 8, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.moveTo(6 + k * 42, 32);
      c.lineTo(-2 + k * 42, 24);
      c.lineTo(-2 + k * 42, 40);
      c.fill();
    }
  }), { roughness: 0.9 });
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function gamcheonOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const TD = 7, TH = 3.4, NT = 9; // 단 깊이 · 단 높이 · 단 수
  const z0 = 18; // 맨 아래 단 앞
  const terr = (z: number) => (z >= z0 ? 0 : Math.min(NT, Math.ceil((z0 - z) / TD)) * TH);
  const W = 46;
  // 비탈 단 (콘크리트 옹벽)
  const conc = kit.M("#aaa59c", undefined, { roughness: 1 });
  for (let i = 1; i <= NT; i++) {
    const zf = z0 - (i - 1) * TD;
    b.box(W * 2, i * TH, i === NT ? 40 : TD, conc, 0, 0, i === NT ? zf - 20 : zf - TD / 2, 0, [W / 3, (i * TH) / 3]);
  }
  // 집: 납작 지붕 콘크리트 집, 파스텔 칠, 옥상 물탱크
  const pastel = ["#3fb8b0", "#4fa3d9", "#5cbf7a", "#f2c94c", "#ec7fa9", "#f08a5d", "#9b8fd6", "#f2f2ee", "#7fd6c2", "#2f6fb5", "#c8553d", "#e6d3b3", "#58c4dd", "#f4f1e6", "#a0452e", "#d9c7a5", "#b5533c"]; // 사진 대조(붉은 벽돌·베이지도 섞임): 파스텔보다 짙은 청록·하늘·초록·노랑·분홍
  const winT = windowTex({ bg: "#ffffff", frame: "#ffffff", win: "#556377", lit: night ? "#ffd27a" : undefined, cols: 2, rows: 1, ww: 0.32, wh: 0.4, seed: 21 });
  const houses: { x: number; y: number; z: number; w: number; d: number; h: number; c: string }[] = [];
  const r = rng(26);
  const alleys = [-30, -8, 14, 34];
  for (let i = 0; i < NT; i++) {
    // 집은 그 단 위(단 높이 (i+1)·TH)에 앉음 — 예전엔 한 단 아래로 잡혀 집이 옹벽에 묻혔음
    const y = (i + 1) * TH, zf = z0 - i * TD;
    let x = -W + 0.8 + r() * 1.0;
    while (x < W - 3) {
      const w = 3.0 + r() * 2.4;
      if (alleys.some((a) => Math.abs(x + w / 2 - a + (i % 2) * 2) < w / 2 + 0.9)) {
        x += 1.8;
        continue;
      }
      // 사진 대조: 2~3층 집이 빈틈없이 붙어 층층이 쌓임
      const d = TD - 0.6 - r() * 0.5, h = 2.9 + Math.floor(r() * 2.6) * 2.7 + r() * 0.4;
      houses.push({ x: x + w / 2, y, z: zf - 0.45 - d / 2, w, d, h, c: pastel[Math.floor(r() * pastel.length)] });
      x += w + 0.05 + r() * 0.2;
    }
  }
  const hm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), kit.M("#ffffff", winT, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: winT, emissiveIntensity: 0.25 } : { roughness: 0.85 }), houses.length);
  const roofM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.25, 1).translate(0, 0.125, 0), kit.M("#ffffff", undefined, { roughness: 0.9 }), houses.length);
  // 사진 대조: 셋 중 하나는 낮은 박공 기와지붕(파랑·빨강·초록), 나머지는 납작 옥상 + 물탱크
  const gables = houses.filter(() => r() < 0.22);
  const gg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  {
    const pp = gg.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pp.count; k++) if (pp.getY(k) > 0.5) pp.setX(k, 0);
    gg.computeVertexNormals();
  }
  const gm = new THREE.InstancedMesh(gg, kit.M("#ffffff", undefined, { roughness: 0.75 }), gables.length);
  const tanks = houses.filter((hh) => !gables.includes(hh) && r() < 0.5);
  const tk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 10).translate(0, 0.55, 0), kit.M("#3c8dde", undefined, { roughness: 0.5 }), tanks.length);
  const o = new THREE.Object3D();
  houses.forEach((hh, i) => {
    o.position.set(hh.x, hh.y, hh.z);
    o.scale.set(hh.w, hh.h, hh.d);
    o.updateMatrix();
    hm.setMatrixAt(i, o.matrix);
    hm.setColorAt(i, new THREE.Color(hh.c));
    o.position.set(hh.x, hh.y + hh.h, hh.z);
    o.scale.set(hh.w + 0.2, 1, hh.d + 0.2);
    o.updateMatrix();
    roofM.setMatrixAt(i, o.matrix);
    roofM.setColorAt(i, new THREE.Color(r() < 0.45 ? "#2f7fc1" : r() < 0.4 ? "#3e9e6b" : r() < 0.5 ? "#c0453a" : "#9aa0a6"));
  });
  gables.forEach((hh, i) => {
    o.position.set(hh.x, hh.y + hh.h + 0.2, hh.z);
    o.scale.set(hh.w + 0.5, 0.95, hh.d + 0.4);
    o.updateMatrix();
    gm.setMatrixAt(i, o.matrix);
    gm.setColorAt(i, new THREE.Color(["#2b6cb0", "#c0453a", "#3e9e6b", "#2f7fc1"][i % 4]));
  });
  tanks.forEach((hh, i) => {
    o.position.set(hh.x + hh.w * 0.25, hh.y + hh.h + 0.25, hh.z - hh.d * 0.2);
    o.scale.set(1, 1, 1);
    o.updateMatrix();
    tk.setMatrixAt(i, o.matrix);
  });
  for (const m of [hm, roofM, tk, gm]) {
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  // 골목 계단 (단과 단을 잇는 좁은 계단)
  for (let i = 0; i < NT - 1; i++)
    for (const a of alleys) {
      const ax = a - (i % 2) * 2;
      steps(kit, b, ax, i * TH, z0 - (i + 1) * TD + 0.01, TH, 1.6, 1);
      b.box(1.8, 0.05, TD - 1.2, kit.M("#d9d1c2", undefined, { roughness: 1 }), ax, (i + 1) * TH, z0 - (i + 1) * TD - TD / 2 + 0.6);
    }
  // 단 앞 골목 난간 · 담벼락 그림 (물고기)
  const fishT = ctex(256, 64, (c, w, hh) => {
    c.fillStyle = "#fdfaf2";
    c.fillRect(0, 0, w, hh);
    const cols = ["#3c8dde", "#e8505b", "#f9a826", "#46b07a"];
    for (let k = 0; k < 6; k++) {
      c.fillStyle = cols[k % 4];
      c.beginPath();
      c.ellipse(20 + k * 42, 32, 14, 8, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.moveTo(6 + k * 42, 32);
      c.lineTo(-2 + k * 42, 24);
      c.lineTo(-2 + k * 42, 40);
      c.fill();
    }
  });
  const fish = kit.M("#ffffff", fishT, { roughness: 0.9 });
  for (let i = 1; i < NT; i++) b.box(W * 2, 0.9, 0.18, i % 3 === 1 ? fish : kit.m.plaster, 0, i * TH, z0 - i * TD + 0.15, 0, [W / 4, 1]);
  // 맨 아래 큰길 + 가게 줄
  b.box(W * 2, 0.08, 8, kit.M("#5a5d62", undefined, { roughness: 0.9 }), 0, 0, z0 + 4);
  b.box(W * 2, 0.15, 3, kit.M("#d9d1c2"), 0, 0, z0 + 9.5);
  // 전망대 데크 (오른쪽 아래, 마을을 내려다봄)
  b.box(10, 0.4, 5, kit.m.wood, 34, 2 * TH, z0 - 2 * TD + 1.5);
  balustrade(kit, b, [V(29, 2 * TH + 0.4, z0 - 2 * TD + 4), V(39, 2 * TH + 0.4, z0 - 2 * TD + 4)], 1.0, 1.2);
  b.build(g);
  addLights(g, night, [[-20, 0.3, z0 + 10, -10, 18, -10], [20, 0.3, z0 + 10, 10, 18, -10]], "#ffd39a", 1.4);
  void sm;
  return {
    group: g,
    ground: (_x, z) => terr(z),
    noTree: (_x, z) => z > -NT * TD + z0 + TD,
    walk: [[-40, z0 + 1, 40, z0 + 7, 0.08]],
    path: 0,
    clip: true,
    keep: [W, 32],
  };
}

// ───────────────── 부산타워 (용두산공원, 120m) ─────────────────
function busanTower(night: boolean): DioModel {
  const kit = makeKit(night);
  const tz = -4;
  const shaft = new THREE.MeshStandardMaterial({ color: "#f2f2ef", roughness: 0.5, emissive: new THREE.Color(night ? "#3c6cff" : "#000000"), emissiveIntensity: night ? 0.6 : 0 });
  const glass = kit.M("#ffffff", glassTex({ glass: "#5d7d98", glass2: "#86a7c2", mullion: "#dfe6ec", floors: 2, cols: 24, lit: night ? "#ffe2a8" : undefined }), { roughness: 0.2, metalness: 0.3 });
  const hands = new THREE.Group();
  const handM = new THREE.MeshStandardMaterial({ color: "#222" });
  const hh = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.4, 0.12).translate(0, 1.2, 0.1), handM);
  const hm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.6, 0.12).translate(0, 1.8, 0.15), handM);
  const { group, ready } = lmGroup("busan-tower", night, [-28, -26, 28, 26, 119.5], busanTowerOld, (g) => {
    g.add(flowerClock());
    hands.position.set(15, 1.2, 14);
    hands.rotation.x = -Math.PI / 2 + 0.35;
    hands.add(hh, hm);
    g.add(hands);
    addLights(g, night, [[0, 0.3, 12, 0, 70, tz], [-10, 0.3, 6, 0, 40, tz]], "#9ec7ff", 1.6);
  }, { GB_btShaft: shaft, GB_btGlass: glass });
  return {
    group,
    ready,
    hill: true,
    keep: [26, 26],
    walk: [[-24, 4, 24, 22, 0.12], [-24, -22, -8, -2, 0.12]],
    update: (t) => {
      hm.rotation.z = -t * 0.5;
      hh.rotation.z = -t * 0.04;
      if (night) shaft.emissive.setHSL((t * 0.05) % 1, 0.8, 0.45);
    },
  };
}

/** 용두산공원 꽃시계 판 (지름 8m) */
function flowerClock() {
  const flowers = ctex(256, 256, (c, w) => {
    const cols = ["#e8505b", "#f9d423", "#ff8fb1", "#ffffff", "#9b59b6"];
    for (let i = 5; i > 0; i--) {
      c.fillStyle = cols[i % cols.length];
      c.beginPath();
      c.arc(w / 2, w / 2, (w / 2) * (i / 5), 0, Math.PI * 2);
      c.fill();
    }
  }, false);
  const fc = new THREE.Mesh(new THREE.CircleGeometry(4.2, 40), new THREE.MeshStandardMaterial({ map: flowers, roughness: 1 }));
  fc.rotation.x = -Math.PI / 2 + 0.35;
  fc.position.set(15, 1.2, 14);
  return fc;
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function busanTowerOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  b.box(54, 0.12, 50, kit.m.paving, 0, 0, 0, 0, [8, 7]);
  const shaft = new THREE.MeshStandardMaterial({ color: "#f2f2ef", roughness: 0.5, emissive: new THREE.Color(night ? "#3c6cff" : "#000000"), emissiveIntensity: night ? 0.6 : 0 });
  const lattice = kit.M("#dfe3e8", undefined, { roughness: 0.4, metalness: 0.4 });
  const glass = kit.M("#ffffff", glassTex({ glass: "#5d7d98", glass2: "#86a7c2", mullion: "#dfe6ec", floors: 2, cols: 24, lit: night ? "#ffe2a8" : undefined }), { roughness: 0.2, metalness: 0.3 });
  const tz = -4;
  // 아래 건물 (매표·전시층)
  b.add(new THREE.CylinderGeometry(9, 9.5, 7, 32).translate(0, 3.5, tz), glass);
  b.add(new THREE.CylinderGeometry(10, 10, 0.6, 32).translate(0, 7.3, tz), lattice);
  // 몸통 + 바깥 격자 (2021년 새 단장한 등대 모양 격자)
  b.add(new THREE.CylinderGeometry(2.8, 3.4, 92, 16).translate(0, 7 + 46, tz), shaft);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    b.add(beam(V(Math.cos(a) * 5.2, 7.6, tz + Math.sin(a) * 5.2), V(Math.cos(a + 0.5) * 4.0, 92, tz + Math.sin(a + 0.5) * 4.0), 0.22, 0.22), lattice);
  }
  for (let y = 14; y < 92; y += 7) {
    const r = 5.2 - ((y - 7.6) / 84.4) * 1.2;
    b.add(new THREE.TorusGeometry(r, 0.14, 4, 24).rotateX(Math.PI / 2).translate(0, y, tz), lattice);
  }
  // 전망대 (두 층 유리) + 지붕
  b.add(new THREE.CylinderGeometry(7.2, 5.5, 3, 24).translate(0, 91.5, tz), lattice);
  b.add(new THREE.CylinderGeometry(7.6, 7.6, 8, 32).translate(0, 97, tz), glass);
  b.add(new THREE.CylinderGeometry(8.4, 8.4, 0.6, 32).translate(0, 101.3, tz), lattice);
  // 꼭대기: 다보탑 상륜을 닮은 팔각 지붕 + 둥근 고리 + 첨탑
  b.add(new THREE.CylinderGeometry(1.6, 7.0, 4.5, 8).translate(0, 103.8, tz), kit.M("#cfd5db", undefined, { metalness: 0.5, roughness: 0.35 }));
  for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(1.4 - i * 0.2, 1.4 - i * 0.2, 0.5, 12).translate(0, 106.6 + i * 1.1, tz), lattice);
  b.add(new THREE.CylinderGeometry(0.12, 0.35, 9, 8).translate(0, 115, tz), lattice);
  // 꽃시계 (지름 8m)
  const flowers = ctex(256, 256, (c, w) => {
    const cols = ["#e8505b", "#f9d423", "#ff8fb1", "#ffffff", "#9b59b6"];
    for (let i = 5; i > 0; i--) {
      c.fillStyle = cols[i % cols.length];
      c.beginPath();
      c.arc(w / 2, w / 2, (w / 2) * (i / 5), 0, Math.PI * 2);
      c.fill();
    }
  }, false);
  const fc = new THREE.Mesh(new THREE.CircleGeometry(4.2, 40), new THREE.MeshStandardMaterial({ map: flowers, roughness: 1 }));
  fc.rotation.x = -Math.PI / 2 + 0.35;
  fc.position.set(15, 1.2, 14);
  g.add(fc);
  b.box(9.6, 0.8, 4, kit.m.granite, 15, 0, 11.5);
  const hands = new THREE.Group();
  hands.position.set(15, 1.2, 14);
  hands.rotation.x = -Math.PI / 2 + 0.35;
  const handM = new THREE.MeshStandardMaterial({ color: "#222" });
  const hh = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.4, 0.12).translate(0, 1.2, 0.1), handM);
  const hm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.6, 0.12).translate(0, 1.8, 0.15), handM);
  hands.add(hh, hm);
  g.add(hands);
  // 팔각정·장군 동상
  const pb = new Batch();
  kit.m.tile.side = THREE.DoubleSide;
  hexPavilion(kit, pb, 3.2, 1.0, 3.4, 3.4, 1.6);
  const pg = new THREE.Group();
  pb.build(pg);
  pg.position.set(-17, 0, -16);
  g.add(pg);
  b.box(3.4, 5, 3.4, kit.m.granite, -16, 0, 12);
  b.add(lathe([[0, 1.1], [2.6, 0.9], [4.2, 0.55], [4.6, 0.4], [5.4, 0.42], [5.8, 0.01]], 12).translate(-16, 5, 12), sm.bronze);
  for (let i = 0; i < 6; i++) bigTree(b, sm.bark, sm.leaf, -24 + (i % 3) * 22, i < 3 ? -22 : 22, 9, 4, 30 + i);
  b.build(g);
  addLights(g, night, [[0, 0.3, 12, 0, 70, tz], [-10, 0.3, 6, 0, 40, tz]], "#9ec7ff", 1.6);
  return {
    group: g,
    hill: true,
    keep: [26, 26],
    walk: [[-24, 4, 24, 22, 0.12], [-24, -22, -8, -2, 0.12]],
    update: (t) => {
      hm.rotation.z = -t * 0.5;
      hh.rotation.z = -t * 0.04;
      if (night) shaft.emissive.setHSL((t * 0.05) % 1, 0.8, 0.45);
    },
  };
}

/**
 * 부산불꽃축제처럼: 다리 위 하늘로 쏘아 올려 터지는 불꽃 + 다리 위층에서 바다로 쏟아지는 나이아가라 불꽃.
 * 시간 t만으로 계산 (상태 없음). 좌표는 실제 m에 SC를 곱해 g에 그림.
 */
function bridgeFireworks(g: THREE.Group, SC: number, TX: number, Y2: number) {
  const K = 10, P = 110, T = 5.2; // 동시에 도는 불꽃 수 · 불꽃당 알갱이 · 한 바퀴(초)
  const C = 520; // 나이아가라 알갱이
  const n = K * (P + 1) + C;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 3.4, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  g.add(pts);
  const glow = new THREE.PointLight("#ffd28a", 0, 400);
  g.add(glow);
  const hash = (a: number, b: number) => {
    const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const palette = [[1, 0.35, 0.35], [1, 0.8, 0.3], [0.4, 0.7, 1], [0.6, 1, 0.5], [1, 0.5, 0.9], [1, 1, 0.9]];
  // 알갱이마다 정해진 방향 (구 위 고르게)
  const dir = Array.from({ length: P }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / P, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
  const G = 9.8;
  return (t: number) => {
    let k = 0, flash = 0;
    for (let i = 0; i < K; i++) {
      const lt = t + (i * T) / K;
      const cyc = Math.floor(lt / T), u = lt - cyc * T;
      const x0 = (hash(i, cyc) * 2 - 1) * TX * 1.5, z0 = (hash(i + 50, cyc) * 2 - 1) * 80 - 60;
      const hb = 190 + hash(i + 90, cyc) * 120;
      const c = palette[Math.floor(hash(i + 7, cyc) * palette.length)];
      const rise = 1.6, sp = 170 + hash(i + 3, cyc) * 90;
      // 솟는 꼬리
      const up = Math.min(1, u / rise);
      pos.set([x0 * SC, (u < rise ? hb * up * (2 - up) : hb) * SC, z0 * SC], k * 3);
      col.set(u < rise ? [1, 0.85, 0.6] : [0, 0, 0], k * 3);
      k++;
      const bt = u - rise, life = 2.8;
      const on = bt > 0 && bt < life;
      const fade = on ? Math.max(0, 1 - bt / life) ** 1.4 : 0;
      if (on && bt < 0.3) flash += 1 - bt / 0.3;
      for (let p = 0; p < P; p++) {
        if (!on) {
          pos.set([x0 * SC, hb * SC, z0 * SC], k * 3);
          col.set([0, 0, 0], k * 3);
        } else {
          const [dx, dy, dz] = dir[p];
          const s = sp * (1 - Math.exp(-bt * 2.2)) / 2.2; // 공기 저항으로 퍼짐이 느려짐
          pos.set([(x0 + dx * s) * SC, (hb + dy * s - 0.5 * G * bt * bt * 2.2) * SC, (z0 + dz * s) * SC], k * 3);
          const tw = p % 3 === 0 ? 0.6 + 0.4 * Math.sin(t * 30 + p) : 1;
          col.set([c[0] * fade * tw, c[1] * fade * tw, c[2] * fade * tw], k * 3);
        }
        k++;
      }
    }
    // 나이아가라: 주경간 위층 가장자리에서 금빛 불꽃이 바다로 떨어짐
    for (let q = 0; q < C; q++) {
      const x = -TX * 0.9 + (q / C) * TX * 1.8;
      const ph = (t * 0.55 + hash(q, 1)) % 1;
      const y = Y2 - ph * Y2;
      const f = 1 - ph;
      pos.set([x * SC, y * SC, (16 + hash(q, 2) * 2) * SC], k * 3);
      col.set([1 * f, 0.78 * f, 0.35 * f], k * 3);
      k++;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    glow.intensity = 40 + flash * 260;
    glow.position.set(0, 180 * SC, 0);
  };
}

// ───────────────── 광안대교: 지도와 같은 실물 크기 모형(gwanganBridge.ts — 사진 대조한 주탑·계단 앵커리지·복층 와렌 트러스·접속 트러스·고가)을 통째로 줄여(mini) 받침에 올림 ─────────────────
function gwanganBridge(night: boolean): DioModel {
  const kit = makeKit(night);
  const SC = 0.2; // 실제의 20%
  const END = 700; // 보여 줄 다리 축 범위 (m)
  const g = new THREE.Group();
  const m = new THREE.Group(); // 실제 크기(m) 좌표
  m.scale.setScalar(SC);
  g.add(m);
  const core = buildGwanganCore(night, -END, END, () => 0);
  m.add(core.group);
  // 바다 + 앞 광안리 해변(모래·산책로) — 건물은 다리를 가려서 두지 않음
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night));
  g.add(sea);
  const sb = new Batch();
  const BZ = 62; // 해변 시작 z (줄인 좌표)
  sb.box(400, 0.6, 60, kit.M("#e8dcc0", undefined, { roughness: 1 }), 0, 0, BZ + 30);
  sb.box(400, 0.7, 8, kit.M("#cfc8bb", undefined, { roughness: 1 }), 0, 0, BZ + 26);
  sb.build(g);
  const fireworks = night ? bridgeFireworks(g, SC, 250, 41) : null;
  return {
    group: g,
    mini: SC,
    cam: { yaw: 0.3, dist: 0.62, lift: 0.62 },
    clip: true,
    keep: [END * SC, 24],
    path: 0,
    noTree: (_x, z) => z < BZ + 50 || z > BZ + 58, // 모래사장 뒤 산책로 가 한 줄만 (바다 위에 나무가 서지 않게)
    ground: (_x, z) => (z > BZ && z < BZ + 60 ? 0.6 : 0.25),
    walk: [[-150, BZ + 23, 150, BZ + 29, 0.7]],
    ready: core.ready,
    update: (t) => {
      core.update?.(t);
      fireworks?.(t);
      if (night) {
        core.mats.cable.emissive.setHSL((t * 0.04) % 1, 0.9, 0.5);
        core.mats.tower.emissive.setHSL((t * 0.04 + 0.5) % 1, 0.8, 0.35);
      }
    },
  };
}

// ═════════════════ 놀이공원 ═════════════════

// ───────────────── 롯데월드 어드벤처 (실내): 유리 지붕 · 회전목마 · 풍선비행 · 해적선 ─────────────────
function lotteWorld(night: boolean): DioModel {
  const HX = 52, HZ = 30;
  let upd: ((t: number) => void) | undefined;
  const { group, ready, oldModel } = lmGroup("lotte-world", night, [-53, -31, 53, 30, 37], lotteWorldOld, (g) => {
    // 움직이는 것만 three.js: 회전목마 · 풍선비행(원 레일·풍선) · 해적선 · 풍차 날개
    const kit = makeKit(night);
    const ribs = kit.M("#e8edf2", undefined, { metalness: 0.5, roughness: 0.35 });
    const rot = carousel(kit, g, night, -38, 12, 7);
    const balloon = new THREE.Group();
    balloon.position.set(18, 0, -8);
    const bb = new Batch();
    const cols = ["#e8505b", "#f9a826", "#46b07a", "#3c8dde", "#ff7eb6", "#9b59b6", "#f1c40f", "#1abc9c"];
    bb.add(new THREE.TorusGeometry(12, 0.3, 6, 48).rotateX(Math.PI / 2).translate(0, 19, 0), ribs);
    cols.forEach((c, i) => {
      const a = (i / cols.length) * Math.PI * 2;
      const x = Math.cos(a) * 12, z = Math.sin(a) * 12;
      bb.add(new THREE.SphereGeometry(1.8, 14, 10).scale(1, 1.2, 1).translate(x, 15.4, z), kit.M(c, undefined, { roughness: 0.4 }));
      bb.add(new THREE.BoxGeometry(1.4, 0.9, 1.4).translate(x, 12.2, z), kit.M("#8a5a33"));
      bb.add(new THREE.BoxGeometry(0.05, 3.4, 0.05).translate(x, 17.3, z), ribs);
    });
    bb.build(balloon);
    g.add(balloon);
    const ship = new THREE.Group();
    ship.position.set(36, 16, 16);
    const sb = new Batch();
    const hull = new THREE.CylinderGeometry(3, 1.4, 16, 8, 1, false, 0, Math.PI);
    hull.rotateZ(Math.PI / 2);
    hull.rotateX(Math.PI);
    hull.translate(0, -12, 0);
    sb.add(hull, kit.M("#7a3e1d"));
    sb.add(new THREE.BoxGeometry(0.3, 6, 0.3).translate(0, -9, 0), kit.M("#5a3a22"));
    sb.add(new THREE.PlaneGeometry(4, 3.4).translate(0, -7.5, 0.2), kit.M("#f3efe4", undefined, { side: THREE.DoubleSide }));
    for (const sx of [-1, 1]) sb.add(new THREE.BoxGeometry(0.25, 12, 0.25).translate(sx * 1.5, -6, 0), ribs);
    sb.build(ship);
    g.add(ship);
    const bulbs = kit.M("#ffd27a", undefined, { emissive: new THREE.Color("#ffb347"), emissiveIntensity: night ? 1.4 : 0.3 });
    const wind = new THREE.Group();
    wind.position.set(-40, 13, -16.4);
    const wb = new Batch();
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      wb.add(new THREE.BoxGeometry(1.8, 8, 0.15).translate(0, 4.6, 0).rotateZ(a), kit.M("#e0a64b"));
      wb.add(new THREE.BoxGeometry(0.15, 8.4, 0.2).translate(0.95, 4.6, 0.05).rotateZ(a), bulbs);
    }
    wb.build(wind);
    g.add(wind);
    addLights(g, night, [[-30, 1, 26, -38, 4, 12], [20, 1, 20, 18, 14, -8], [0, 1, 25, 0, 10, -20]], "#ffd39a", 1.4);
    upd = (t) => {
      rot.rotation.y = t * 0.5;
      balloon.rotation.y = -t * 0.18;
      ship.rotation.z = Math.sin(t * 0.9) * 0.75;
      wind.rotation.z = -t * 0.4;
    };
  }, { GB_lwShop: lwShop(night) });
  return {
    group,
    ready,
    keep: [HX + 2, HZ + 2],
    noTree: (x, z) => Math.abs(x) < HX + 3 && Math.abs(z) < HZ + 3,
    walk: [[-HX + 4, 12, HX - 4, HZ - 3, 0.2], [-8, -HZ + 4, 8, 10, 0.2]],
    path: 8,
    update: (t) => (oldModel()?.update ?? upd)?.(t),
  };
}

/** 롯데월드 발코니 가게 줄 (창 무늬, 늘 불빛) */
function lwShop(night: boolean) {
  const kit = makeKit(night);
  const shopT = windowTex({ bg: "#efe2cc", frame: "#8d5a3c", win: "#ffd9a0", lit: "#ffe3b0", cols: 3, rows: 1, ww: 0.7, wh: 0.75, seed: 9 });
  return kit.M("#ffffff", shopT, { emissive: new THREE.Color("#ffffff"), emissiveMap: shopT, emissiveIntensity: night ? 0.7 : 0.25 });
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function lotteWorldOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const HX = 52, HZ = 30;
  b.box(HX * 2, 0.2, HZ * 2, kit.M("#d9c9a8", undefined, { roughness: 0.9 }), 0, 0, 0);
  // 뒤·옆 벽: 유럽 거리풍 가게 벽
  const facade = kit.M("#ffffff", windowTex({ bg: "#f1d9b5", frame: "#b0584a", win: "#3b4a66", lit: night ? "#ffd27a" : "#ffe6b0", cols: 4, rows: 3, arch: true, ww: 0.36, wh: 0.5, band: "#c96f53", seed: 6 }), night ? { emissive: new THREE.Color("#4a3018"), emissiveIntensity: 0.5 } : {});
  b.box(HX * 2, 20, 1.5, facade, 0, 0, -HZ, 0, [10, 2]);
  for (const sx of [-1, 1]) b.box(1.5, 20, HZ * 2, facade, sx * HX, 0, 0, 0, [6, 2]);
  // 유리 반원 지붕 (뼈대 + 유리), 앞은 잘라 안이 보이게
  const R = HX;
  const ribs = kit.M("#e8edf2", undefined, { metalness: 0.5, roughness: 0.35 });
  for (let z = -HZ; z <= HZ * 0.2; z += 6) b.add(new THREE.TorusGeometry(R, 0.35, 6, 40, Math.PI).scale(1, 0.32, 1).translate(0, 20, z), ribs);
  b.add(new THREE.BoxGeometry(0.5, 0.5, HZ * 1.2).translate(0, 20 + R * 0.32, -HZ * 0.4), ribs);
  b.build(g);
  const glassGeo = new THREE.CylinderGeometry(R, R, HZ * 1.2, 40, 1, true, -Math.PI / 2, Math.PI);
  glassGeo.rotateX(Math.PI / 2);
  glassGeo.scale(1, 0.32, 1);
  glassGeo.translate(0, 20, -HZ * 0.4);
  const gl = new THREE.Mesh(glassGeo, new THREE.MeshStandardMaterial({ color: "#bfe3ff", transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }));
  g.add(gl);
  // 회전목마
  const rot = carousel(kit, g, night, -38, 12, 7);
  // 풍선비행: 원 레일에 매달린 풍선
  const balloon = new THREE.Group();
  balloon.position.set(18, 0, -8);
  const bb = new Batch();
  const cols = ["#e8505b", "#f9a826", "#46b07a", "#3c8dde", "#ff7eb6", "#9b59b6", "#f1c40f", "#1abc9c"];
  bb.add(new THREE.TorusGeometry(12, 0.3, 6, 48).rotateX(Math.PI / 2).translate(0, 19, 0), ribs);
  cols.forEach((c, i) => {
    const a = (i / cols.length) * Math.PI * 2;
    const x = Math.cos(a) * 12, z = Math.sin(a) * 12;
    bb.add(new THREE.SphereGeometry(1.8, 14, 10).scale(1, 1.2, 1).translate(x, 15.4, z), kit.M(c, undefined, { roughness: 0.4 }));
    bb.add(new THREE.BoxGeometry(1.4, 0.9, 1.4).translate(x, 12.2, z), kit.M("#8a5a33"));
    bb.add(new THREE.BoxGeometry(0.05, 3.4, 0.05).translate(x, 17.3, z), ribs);
  });
  bb.build(balloon);
  g.add(balloon);
  // 해적선 (흔들림)
  const ship = new THREE.Group();
  ship.position.set(36, 16, 16);
  const sb = new Batch();
  const hull = new THREE.CylinderGeometry(3, 1.4, 16, 8, 1, false, 0, Math.PI);
  hull.rotateZ(Math.PI / 2);
  hull.rotateX(Math.PI);
  hull.translate(0, -12, 0);
  sb.add(hull, kit.M("#7a3e1d"));
  sb.add(new THREE.BoxGeometry(0.3, 6, 0.3).translate(0, -9, 0), kit.M("#5a3a22"));
  sb.add(new THREE.PlaneGeometry(4, 3.4).translate(0, -7.5, 0.2), kit.M("#f3efe4", undefined, { side: THREE.DoubleSide }));
  for (const sx of [-1, 1]) sb.add(new THREE.BoxGeometry(0.25, 12, 0.25).translate(sx * 1.5, -6, 0), ribs);
  sb.build(ship);
  g.add(ship);
  const fb = new Batch();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) fb.add(beam(V(36 + sx * 7, 0, 16 + sz * 3), V(36, 16, 16 + sz * 1), 0.5, 0.5), ribs);
  // 사진 대조: 가운데 아래층 타원 아이스링크 + 둘레로 층층이 둥근 발코니(가게·유리 난간), 매달린 큰 은빛 공, 꼬마전구 테두리 풍차·뾰족 지붕 집
  const RX = 15, RZ = 8.5, RCX = -2, RCZ = 17;
  const ice = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(RX, 1, RZ).translate(RCX, 0.25, RCZ);
  fb.add(ice, kit.M("#eef6fb", undefined, { roughness: 0.15, metalness: 0.1 }));
  fb.add(new THREE.TorusGeometry(1, 0.06, 4, 48).rotateX(Math.PI / 2).scale(RX, 1, RZ).translate(RCX, 0.8, RCZ), kit.M("#c9473b"));
  const balc = kit.M("#f0e6d6", undefined, { roughness: 0.6 });
  const railG = new THREE.MeshStandardMaterial({ color: "#d9eef8", transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
  const shopT = windowTex({ bg: "#efe2cc", frame: "#8d5a3c", win: "#ffd9a0", lit: "#ffe3b0", cols: 3, rows: 1, ww: 0.7, wh: 0.75, seed: 9 });
  const shopM = kit.M("#ffffff", shopT, { emissive: new THREE.Color("#ffffff"), emissiveMap: shopT, emissiveIntensity: night ? 0.7 : 0.25 });
  for (let k = 0; k < 3; k++) {
    const gx = RX + 2 + k * 3.2, gz = RZ + 2 + k * 3.2, y = 1.0 + k * 4.2;
    const ring = new THREE.RingGeometry(0.82, 1, 48, 1).rotateX(-Math.PI / 2).scale(gx + 3, 1, gz + 3).translate(RCX, y, RCZ);
    fb.add(ring, balc);
    fb.add(new THREE.CylinderGeometry(1, 1, 0.45, 48, 1, true).scale(gx + 3, 1, gz + 3).translate(RCX, y - 0.22, RCZ), balc);
    fb.add(new THREE.CylinderGeometry(1, 1, 1.0, 48, 1, true).scale((gx + 3) * 0.82, 1, (gz + 3) * 0.82).translate(RCX, y + 0.5, RCZ), railG);
    fb.add(new THREE.CylinderGeometry(1, 1, 3.4, 48, 1, true).scale(gx + 3.05, 1, gz + 3.05).translate(RCX, y + 1.9, RCZ), shopM); // 가게 줄
  }
  fb.add(new THREE.SphereGeometry(3.2, 24, 16).translate(RCX, 23, RCZ - 2), kit.M("#e9edf1", undefined, { metalness: 0.7, roughness: 0.25 }));
  fb.add(new THREE.BoxGeometry(0.06, 6, 0.06).translate(RCX, 29, RCZ - 2), ribs);
  // 풍차 (꼬마전구 테두리)
  const bulbs = kit.M("#ffd27a", undefined, { emissive: new THREE.Color("#ffb347"), emissiveIntensity: night ? 1.4 : 0.3 });
  fb.add(new THREE.CylinderGeometry(2.2, 3.2, 12, 8).translate(-40, 6, -20), kit.M("#e9dcc4"));
  fb.add(new THREE.ConeGeometry(3.4, 4, 8).translate(-40, 14, -20), kit.M("#b0584a"));
  const wind = new THREE.Group();
  wind.position.set(-40, 13, -16.6);
  const wb = new Batch();
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    const bl = new THREE.BoxGeometry(1.8, 8, 0.15).translate(0, 4.6, 0).rotateZ(a);
    wb.add(bl, kit.M("#e0a64b"));
    wb.add(new THREE.BoxGeometry(0.15, 8.4, 0.2).translate(0.95, 4.6, 0.05).rotateZ(a), bulbs);
  }
  wb.build(wind);
  g.add(wind);
  for (const [x, z, w, h] of [[-28, -24, 8, 9], [26, -24, 9, 10], [42, -12, 7, 8]] as const) {
    fb.box(w, h, 6, facade, x, 0, z, 0, [1, 1]);
    const pr = new THREE.ConeGeometry(w * 0.72, 6, 4).rotateY(Math.PI / 4).scale(1, 1, 0.6).translate(x, h + 3, z);
    fb.add(pr, kit.M("#3d4f7a"));
    fb.add(new THREE.BoxGeometry(w + 0.2, 0.15, 0.15).translate(x, h + 0.1, z + 3.05), bulbs);
  }
  fb.build(g);
  addLights(g, night, [[-30, 1, 26, -38, 4, 12], [20, 1, 20, 18, 14, -8], [0, 1, 25, 0, 10, -20]], "#ffd39a", 1.4);
  return {
    group: g,
    keep: [HX + 2, HZ + 2],
    noTree: (x, z) => Math.abs(x) < HX + 3 && Math.abs(z) < HZ + 3,
    walk: [[-HX + 4, 12, HX - 4, HZ - 3, 0.2], [-8, -HZ + 4, 8, 10, 0.2]],
    path: 8,
    update: (t) => {
      rot.rotation.y = t * 0.5;
      balloon.rotation.y = -t * 0.18;
      ship.rotation.z = Math.sin(t * 0.9) * 0.75;
      wind.rotation.z = -t * 0.4;
    },
  };
}

// ───────────────── 롯데월드 어드벤처 부산: 성 · 롤러코스터 · 드롭타워 · 회전목마 ─────────────────
function lotteWorldBusan(night: boolean): DioModel {
  const cz = -22;
  let upd: ((t: number) => void) | undefined;
  const { group, ready, oldModel } = lmGroup("lotteworld-busan", night, [-55, -45, 55, 45, 68], lotteWorldBusanOld, (g) => {
    // 움직이는 것만 three.js: 드롭타워 고리 · 코스터 열차(블렌더 궤도와 같은 곡선) · 회전목마
    const kit = makeKit(night);
    const ctrl: [number, number, number][] = [[-44, 4, 30], [-20, 4, 36], [0, 6, 34], [20, 30, 34], [34, 32, 26], [42, 10, 14], [44, 6, 0], [36, 18, -10], [22, 6, 0], [10, 12, 14], [-6, 22, 18], [-24, 8, 14], [-40, 16, 20], [-48, 8, 26]];
    const curve = new THREE.CatmullRomCurve3(ctrl.map(([x, y, z]) => V(x, y, z)), true, "catmullrom", 0.4);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 2.6, 20), kit.M("#3c8dde"));
    ring.position.set(-36, 10, -22);
    g.add(ring);
    const carM = kit.M("#f9d423", undefined, { roughness: 0.4 });
    const train = Array.from({ length: 5 }, () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 2.4), carM);
      g.add(m);
      return m;
    });
    const rot = carousel(kit, g, night, 24, -24, 6.5);
    addLights(g, night, [[0, 0.3, cz + 18, 0, 20, cz], [-10, 0.3, cz + 16, -6, 14, cz], [10, 0.3, cz + 16, 6, 14, cz]], "#ffd8f0", 1.5);
    const tmp = new THREE.Vector3();
    upd = (t) => {
      rot.rotation.y = t * 0.5;
      const ph = (t * 3) % 24;
      ring.position.y = ph < 18 ? 6 + (ph / 18) * 50 : 56 - ((ph - 18) / 6) ** 0.5 * 50;
      const s0 = (t * 0.045) % 1;
      train.forEach((m, i) => {
        const s = (s0 + 1 - i * 0.006) % 1;
        curve.getPointAt(s, m.position);
        curve.getPointAt((s + 0.003) % 1, tmp);
        m.position.y += 0.9;
        tmp.y += 0.9;
        m.lookAt(tmp);
      });
    };
    upd(0);
  });
  return { group, ready, keep: [50, 40], walk: [[-30, -8, 30, 8, 0.12], [-4, 8, 4, 44, 0.12]], path: 8, update: (t) => (oldModel()?.update ?? upd)?.(t) };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function lotteWorldBusanOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  b.box(110, 0.12, 90, kit.M("#d7cbb6", undefined, { roughness: 1 }), 0, 0, 0);
  const wall = kit.M("#ffffff", windowTex({ bg: "#f6d7e2", frame: "#d9a7bc", win: "#4d4a7a", lit: night ? "#ffe0a0" : undefined, cols: 3, rows: 2, arch: true, ww: 0.3, wh: 0.5 }), night ? { emissive: new THREE.Color("#402030"), emissiveIntensity: 0.4 } : {});
  const cone = kit.M("#6a5fd0", undefined, { roughness: 0.35, metalness: 0.15 });
  const gold = kit.M("#e0b44a", undefined, { roughness: 0.3, metalness: 0.6 });
  // 성 (가운데 뒤)
  const cz = -22;
  b.box(26, 14, 12, wall, 0, 0, cz, 0, [4, 1.5]);
  b.box(12, 24, 9, wall, 0, 0, cz - 2, 0, [2, 3]);
  castleTower(b, wall, cone, gold, 0, cz - 2, 3.4, 30, 15);
  for (const [x, z, r, h, c] of [[-13, cz + 5, 2.6, 18, 10], [13, cz + 5, 2.6, 18, 10], [-13, cz - 6, 2.2, 15, 9], [13, cz - 6, 2.2, 15, 9], [-6, cz + 6, 1.4, 20, 8], [6, cz + 6, 1.4, 20, 8]] as [number, number, number, number, number][]) castleTower(b, wall, cone, gold, x, z, r, h, c);
  // 성문 아치
  b.box(6, 7, 1, kit.m.dark, 0, 0, cz + 6.1);
  // 롤러코스터 (빨간 강철 궤도 + 받침 기둥)
  const ctrl: [number, number, number][] = [[-44, 4, 30], [-20, 4, 36], [0, 6, 34], [20, 30, 34], [34, 32, 26], [42, 10, 14], [44, 6, 0], [36, 18, -10], [22, 6, 0], [10, 12, 14], [-6, 22, 18], [-24, 8, 14], [-40, 16, 20], [-48, 8, 26]];
  const curve = new THREE.CatmullRomCurve3(ctrl.map(([x, y, z]) => V(x, y, z)), true, "catmullrom", 0.4);
  const track = kit.M("#d63a3a", undefined, { roughness: 0.4, metalness: 0.4 });
  b.add(new THREE.TubeGeometry(curve, 300, 0.45, 6, true), track);
  const supM = kit.M("#e8e8e8", undefined, { metalness: 0.4, roughness: 0.4 });
  for (let i = 0; i < 70; i++) {
    const p = curve.getPointAt(i / 70);
    if (p.y > 2) b.add(new THREE.CylinderGeometry(0.22, 0.3, p.y, 6).translate(p.x, p.y / 2, p.z), supM);
  }
  // 드롭타워
  b.add(new THREE.CylinderGeometry(1.6, 2.2, 62, 12).translate(-36, 31, -22), supM);
  b.add(new THREE.ConeGeometry(2.4, 4, 12).translate(-36, 64, -22), gold);
  b.build(g);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 2.6, 20), kit.M("#3c8dde"));
  ring.position.set(-36, 10, -22);
  g.add(ring);
  // 코스터 열차
  const carM = kit.M("#f9d423", undefined, { roughness: 0.4 });
  const train = Array.from({ length: 5 }, () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 2.4), carM);
    g.add(m);
    return m;
  });
  const rot = carousel(kit, g, night, 24, -24, 6.5);
  addLights(g, night, [[0, 0.3, cz + 18, 0, 20, cz], [-10, 0.3, cz + 16, -6, 14, cz], [10, 0.3, cz + 16, 6, 14, cz]], "#ffd8f0", 1.5);
  const tmp = new THREE.Vector3();
  return {
    group: g,
    keep: [50, 40],
    walk: [[-30, -8, 30, 8, 0.12], [-4, 8, 4, 44, 0.12]],
    path: 8,
    update: (t) => {
      rot.rotation.y = t * 0.5;
      const ph = (t * 3) % 24; // 위로 천천히 → 빠르게 떨어짐
      ring.position.y = ph < 18 ? 6 + (ph / 18) * 50 : 56 - ((ph - 18) / 6) ** 0.5 * 50;
      const s0 = (t * 0.045) % 1;
      train.forEach((m, i) => {
        const s = (s0 + 1 - i * 0.006) % 1;
        curve.getPointAt(s, m.position);
        curve.getPointAt((s + 0.003) % 1, tmp);
        m.position.y += 0.9;
        tmp.y += 0.9;
        m.lookAt(tmp);
      });
    },
  };
}

// ═════════════════ 강원 동해안 ═════════════════

// ───────────────── 낙산사: 바닷가 절벽 위 해수관음상 · 의상대 · 홍련암 ─────────────────
function naksansa(night: boolean): DioModel {
  const C = 14, edge = 6;
  const { group, ready } = lmGroup("naksansa", night, [-100, -94, 100, 19, 33], naksansaOld, (g) => {
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
    addLights(g, night, [[-12, C, -4, -12, C + 12, -14], [16, C, 8, 16, C + 3, 2]], "#ffe2b5", 1.3);
  });
  return { group, ready, clip: true, keep: [30, 22], ground: (_x, z) => (z < edge ? C : 0.25), noTree: (_x, z) => z > edge - 3 || (Math.abs(_x + 12) < 11 && Math.abs(z + 14) < 9), walk: [[-22, -8, 10, 2, C + 0.15]] };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function naksansaOld(night: boolean): DioModel {
  const kit = makeKit(night);
  kit.m.tile.side = THREE.DoubleSide;
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const C = 14, edge = 6;
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
  b.box(200, C - 0.3, 100, sm.rock, 0, 0, edge - 50, 0, [20, 2]);
  b.box(200, 0.3, 100, sm.grass, 0, C - 0.3, edge - 50);
  const rr = rng(21);
  for (let i = 0; i < 40; i++) rock(b, sm.rock, -60 + i * 3.2 + rr() * 2, rr() * 8, edge + 1 + rr() * 4, 3 + rr() * 2, 4 + rr() * 5, 2.5 + rr() * 2, 100 + i);
  // 해수관음상 (16m, 바다를 봄)
  const gb = new Batch();
  standingGuanyin(gb, sm.white, kit.m.granite);
  const gq = new THREE.Group();
  gb.build(gq);
  gq.position.set(-12, C, -14);
  g.add(gq);
  b.box(20, 0.15, 16, kit.m.paving, -12, C, -14, 0, [3, 2]);
  // 의상대 (절벽 끝 육각정) + 곁 소나무
  const ub = new Batch();
  hexPavilion(kit, ub, 2.0, 0.6, 2.6, 2.4);
  pine(ub, sm.bark, sm.needle, 7, -0.35, 0);
  const ug = new THREE.Group();
  ub.build(ug);
  ug.position.set(16, C, 2);
  g.add(ug);
  // 홍련암: 바다 바위 위 작은 법당
  rock(b, sm.rock, -34, 2, 12, 7, 6, 6, 200);
  templeHall(kit, b, { xw: [2.6, 3.0, 2.6], zw: [2.4, 2.4], x: -34, z: 11, y: 7, colH: 2.8, roofH: 3.0, over: 1.8, type: "hipgable", bracket: 0.6 });
  // 원통보전 담장 일부 (낙산사 원장: 꽃무늬 돌담)
  tiledWall(kit, b, V(-30, C, -30), V(4, C, -30), 2.2, 0.6, kit.m.ashlar);
  b.build(g);
  addLights(g, night, [[-12, C, -4, -12, C + 12, -14], [16, C, 8, 16, C + 3, 2]], "#ffe2b5", 1.3);
  return { group: g, clip: true, keep: [30, 22], ground: (_x, z) => (z < edge ? C : 0.25), noTree: (_x, z) => z > edge - 3 || (Math.abs(_x + 12) < 11 && Math.abs(z + 14) < 9), walk: [[-22, -8, 10, 2, C + 0.15]] };
}

// ───────────────── 신흥사: 청동 통일대불 · 일주문 · 연등 · 뒤로 설악 바위 ─────────────────
function sinheungsa(night: boolean): DioModel {
  const signY = 2.45; // scripts/blender/busan_gangwon.py INFO
  const { group, ready } = lmGroup("sinheungsa", night, [-44, -59, 43, 40, 32], sinheungsaOld, (g) => {
    lanterns(g, night, -14, 6, 20, 6, 1.45, 2.5, 5.2, 41);
    sign(g, "雪嶽山神興寺", false, 3.6, 0, signY, 29.4);
    addLights(g, night, [[-10, 0.3, -4, 0, 12, -20], [10, 0.3, -4, 0, 12, -20], [0, 0.3, -2, 0, 18, -20]], "#ffd39a", 1.5);
  });
  return { group, ready, walk: [[-12, -8, 12, 24, 0.1], [-2.5, 24, 2.5, 40, 0.1]], path: 5, keep: [30, 34] };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function sinheungsaOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  b.box(70, 0.1, 80, kit.m.paving, 0, 0, 0, 0, [10, 12]);
  const bg = new Batch();
  seatedBuddha(bg, sm.bronze, kit.m.granite);
  const bgG = new THREE.Group();
  bg.build(bgG);
  bgG.position.set(0, 0, -20);
  g.add(bgG);
  const il = iljumun(kit, b, 0, 28, { w: 3.2, stone: false });
  // 극락보전 자리 (오른쪽 뒤): 정면 3칸 팔작
  const gr = new Batch();
  const kh = templeHall(kit, gr, { xw: [3.4, 3.8, 3.4], zw: [2.8, 3.0, 2.8], z: 0, y: 0, colH: 3.8, roofH: 4.2, over: 2.4, type: "hipgable", plat: 1.0, bracket: 1.0 });
  const grG = new THREE.Group();
  gr.build(grG);
  grG.position.set(26, 0, -6);
  grG.rotation.y = -Math.PI / 2;
  g.add(grG);
  void kh;
  // 뒤 화강암 봉우리 (설악)
  for (let i = 0; i < 7; i++) rock(b, sm.rock, -36 + i * 12, 6, -46 - (i % 2) * 6, 7, 14 + (i % 3) * 6, 6, 300 + i);
  b.build(g);
  lanterns(g, night, -14, 6, 20, 6, 1.45, 2.5, 5.2, 41);
  sign(g, "雪嶽山神興寺", false, 3.6, 0, il.signY, 29.4);
  addLights(g, night, [[-10, 0.3, -4, 0, 12, -20], [10, 0.3, -4, 0, 12, -20], [0, 0.3, -2, 0, 18, -20]], "#ffd39a", 1.5);
  return { group: g, walk: [[-12, -8, 12, 24, 0.1], [-2.5, 24, 2.5, 40, 0.1]], path: 5, keep: [30, 34] };
}

/** 오죽 숲: 가는 검은 대 + 잎 덩이 */
export function bamboo(g: THREE.Group, kit: Kit, spots: [number, number, number, number][], seed: number) {
  const r = rng(seed);
  const list: [number, number, number][] = [];
  for (const [x0, z0, x1, z1] of spots) {
    const n = Math.round(Math.abs(x1 - x0) * Math.abs(z1 - z0) * 1.6);
    for (let i = 0; i < n; i++) list.push([x0 + r() * (x1 - x0), z0 + r() * (z1 - z0), 5 + r() * 4]);
  }
  const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.07, 1, 5).translate(0, 0.5, 0), kit.M("#262220", undefined, { roughness: 0.5 }), list.length);
  const leafM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.M("#3f6b34", undefined, { flatShading: true, roughness: 0.9 }), list.length);
  const o = new THREE.Object3D();
  list.forEach(([x, z, h], i) => {
    o.position.set(x, 0, z);
    o.rotation.set((r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.12);
    o.scale.set(1, h, 1);
    o.updateMatrix();
    stem.setMatrixAt(i, o.matrix);
    o.position.set(x, h * 0.82, z);
    o.rotation.set(r(), r(), r());
    o.scale.set(0.9, 1.3, 0.9);
    o.updateMatrix();
    leafM.setMatrixAt(i, o.matrix);
  });
  stem.castShadow = leafM.castShadow = true;
  g.add(stem, leafM);
}

// ───────────────── 오죽헌: 율곡 이이가 태어난 별당(정면 3칸 팔작) · 오죽 · 율곡매 ─────────────────
function ojukheon(night: boolean): DioModel {
  const kit = makeKit(night);
  const hm = houseMats(kit, night);
  const top = 4.55; // scripts/blender/busan_gangwon.py INFO
  const { group, ready } = lmGroup("ojukheon", night, [-30, -25, 30, 22, 8.7], ojukheonOld, (g) => {
    bamboo(g, kit, [[-25, -23, -6, -19], [-25, -19, -20, 10], [20, 6, 25, 15]], 9);
    sign(g, "烏竹軒", false, 1.6, 0, top - 0.5, -3.1);
    addLights(g, night, [[-5, 0.3, 4, 0, 3, -6], [5, 0.3, 4, 0, 3, -6]], "#ffd39a", 0.9);
  }, { GB_hWall: hm.wall, GB_flowerWall: hm.flower });
  return { group, ready, walk: [[-20, -1, 20, 14, 0.08], [-2, 16, 2, 30, 0]], path: 4, keep: [27, 25] };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function ojukheonOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const hm = houseMats(kit, night);
  b.box(60, 0.08, 44, sm.sand, 0, 0, 0);
  // 오죽헌 (보물): 높은 기단 위 정면 3칸·측면 2칸, 왼쪽 2칸 대청 · 오른쪽 1칸 온돌방(몽룡실)
  b.box(13, 1.1, 8, kit.m.granite, 0, 0, -6, 0, [4, 0.6]);
  steps(kit, b, 0, 0, -2, 1.1, 3, 1);
  const xs = centered([3.0, 3.0, 3.0]), zs = [-8.6, -6, -3.4];
  const top = hall(kit, b, { xs: xs, zs, y: 1.1, colH: 3.0, colR: 0.24, front: "door", back: "wall", sides: "window", bracketH: 0.45 });
  const r: RoofOpt = { A: 4.5 + 1.6, B: 2.6 + 1.6, L: 2.8, H: 3.2, type: "hipgable", vg: 0.55, lift: 0.6, flare: 0.4, t: 0.32, rw: 0.34, soffit: hm.soffit, rim: hm.rim };
  roof(kit, b, r, [0, eaveY(r, 2.6, top), -6]);
  // 문성사 (뒤 사당, 맞배) · 사랑채 · 안채
  templeHall(kit, b, { xw: [2.8, 3.0, 2.8], zw: [2.4, 2.4], x: -14, z: -16, y: 0, colH: 3.0, roofH: 3.0, over: 1.6, type: "gable", plat: 1.0, bracket: 0.6 });
  const sb = new Batch();
  hanokHouse(kit, hm, sb, 12, 5, 2.7, "hipgable");
  const sg = new THREE.Group();
  sb.build(sg);
  sg.position.set(16, 0, -4);
  sg.rotation.y = -Math.PI / 2;
  g.add(sg);
  hanokL(kit, hm, g, 10, 0, -18, 0, 10, 5);
  jars(kit, b, 20, -16, 9);
  // 담장
  for (const [a, c] of [[V(-26, 0, -24), V(26, 0, -24)], [V(-26, 0, -24), V(-26, 0, 16)], [V(26, 0, -24), V(26, 0, 16)], [V(-26, 0, 16), V(-4, 0, 16)], [V(4, 0, 16), V(26, 0, 16)]] as const) tiledWall(kit, b, a, c, 1.8, 0.5, hm.flower);
  // 율곡매 (분홍 꽃) · 배롱나무
  bigTree(b, sm.bark, kit.M("#f4b6c8", undefined, { roughness: 0.9, flatShading: true }), -6, 2, 6, 3.4, 12);
  bigTree(b, sm.bark, kit.M("#d65a8c", undefined, { roughness: 0.9, flatShading: true }), 6, 4, 5, 2.8, 13);
  b.build(g);
  bamboo(g, kit, [[-25, -23, -6, -19], [-25, -19, -20, 10], [20, 6, 25, 15]], 9);
  sign(g, "烏竹軒", false, 1.6, 0, top - 0.5, -3.1);
  addLights(g, night, [[-5, 0.3, 4, 0, 3, -6], [5, 0.3, 4, 0, 3, -6]], "#ffd39a", 0.9);
  return { group: g, walk: [[-20, -1, 20, 14, 0.08], [-2, 16, 2, 30, 0]], path: 4, keep: [27, 25] };
}

// ───────────────── 선교장: 연못 위 활래정(ㄱ자 정자) · 열화당 · 긴 행랑채 ─────────────────
function seongyojang(night: boolean): DioModel {
  const px = -14, pz = 12, pd = 18;
  const hm = houseMats(makeKit(night), night);
  const { group, ready } = lmGroup("seongyojang", night, [-35, -28, 35, 28, 12], seongyojangOld, (g) => {
    sign(g, "活來亭", false, 1.6, px + 6, 4.5, pz - pd / 2 + 4.5);
    addLights(g, night, [[px, 0.4, pz + 10, px + 6, 3, pz - 7], [14, 0.4, 2, 14, 3, -6]], "#ffd39a", 1.0);
  }, { GB_hWall: hm.wall });
  return { group, ready, walk: [[-4, -14, 28, -9, 0.08], [6, -2, 30, 20, 0.08]], path: 4, keep: [30, 24] };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function seongyojangOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const hm = houseMats(kit, night);
  b.box(70, 0.08, 56, sm.sand, 0, 0, 0);
  // 네모 연못 (연잎) + 돌 테두리
  const px = -14, pz = 12, pw = 30, pd = 18;
  b.box(pw + 1.2, 0.5, pd + 1.2, kit.m.granite, px, -0.25, pz);
  b.build(g);
  const pond = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd).rotateX(-Math.PI / 2), water(night));
  pond.position.set(px, 0.3, pz);
  g.add(pond);
  const pads = new THREE.InstancedMesh(new THREE.CircleGeometry(0.7, 10).rotateX(-Math.PI / 2), kit.M("#4f8a3c", undefined, { side: THREE.DoubleSide }), 140);
  const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 6), kit.M("#ff9ec4"), 30);
  const r = rng(5);
  const o = new THREE.Object3D();
  for (let i = 0; i < 140; i++) {
    o.position.set(px - pw / 2 + 1 + r() * (pw - 2), 0.36, pz - pd / 2 + 1 + r() * (pd - 2));
    o.scale.setScalar(0.6 + r() * 0.8);
    o.updateMatrix();
    pads.setMatrixAt(i, o.matrix);
    if (i < 30) {
      o.position.y = 0.7;
      o.scale.setScalar(1);
      o.updateMatrix();
      flowers.setMatrixAt(i, o.matrix);
    }
  }
  g.add(pads, flowers);
  // 활래정 (ㄱ자, 일부가 연못에 돌기둥으로 섬)
  const b2 = new Batch();
  rectPavilion(kit, b2, { xw: [2.6, 2.6, 2.6], zw: [2.5, 2.5], floorY: 1.4, colH: 2.7, roofH: 3.0, over: 1.4 });
  const pv = new THREE.Group();
  b2.build(pv);
  pv.position.set(px + 6, 0, pz - pd / 2 + 1.5);
  g.add(pv);
  const b3 = new Batch();
  rectPavilion(kit, b3, { xw: [2.5, 2.5], zw: [2.5], floorY: 1.4, colH: 2.7, roofH: 2.6, over: 1.2 });
  const pv2 = new THREE.Group();
  b3.build(pv2);
  pv2.position.set(px + 12.5, 0, pz - pd / 2 + 4.5);
  pv2.rotation.y = Math.PI / 2;
  g.add(pv2);
  // 열화당 (사랑채) · 행랑채
  const b4 = new Batch();
  hanokHouse(kit, hm, b4, 14, 6, 3.0, "hipgable", 14, -6);
  hanokHouse(kit, hm, b4, 44, 4.2, 2.5, "gable", 0, -20);
  b4.build(g);
  const b5 = new Batch();
  jars(kit, b5, 26, 6, 9);
  b5.build(g);
  placed(g, (pb) => pine(pb, sm.bark, sm.needle, 9, 0.2, 0), px + 18, 0, pz + 6);
  sign(g, "活來亭", false, 1.6, px + 6, 4.5, pz - pd / 2 + 4.5);
  addLights(g, night, [[px, 0.4, pz + 10, px + 6, 3, pz - 7], [14, 0.4, 2, 14, 3, -6]], "#ffd39a", 1.0);
  return { group: g, walk: [[-4, -14, 28, -9, 0.08], [6, -2, 30, 20, 0.08]], path: 4, keep: [30, 24] };
}

/** 정자 한 채를 언덕(hill) 받침 위에 (경포대·청간정) */
type PavO = { name: string; xw: number[]; zw: number[]; floorY: number; colH: number; roofH: number; over: number; ridge?: number };
function pavilionHill(night: boolean, id: string, box: LmBox, o: PavO): DioModel {
  const W = centered(o.xw).slice(-1)[0], D = centered(o.zw).slice(-1)[0];
  const { group, ready } = lmGroup(id, night, box, (n) => pavilionHillOld(n, o), (g) => {
    sign(g, o.name, false, 2.2, 0, o.floorY + o.colH - 0.4, D + 0.3);
    addLights(g, night, [[-6, 0.3, D + 8, 0, o.floorY + 2, 0], [6, 0.3, D + 8, 0, o.floorY + 2, 0]], "#ffd39a", 1.0);
  });
  return { group, ready, hill: true, keep: [W + 9, D + 9], walk: [[-W - 2, D + 2, W + 2, D + 5, 0]] };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function pavilionHillOld(night: boolean, o: PavO): DioModel {
  const kit = makeKit(night);
  kit.m.tile.side = THREE.DoubleSide;
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const t = rectPavilion(kit, b, o);
  const W = centered(o.xw).slice(-1)[0], D = centered(o.zw).slice(-1)[0];
  steps(kit, b, 0, -0.2, D + 1.2, o.floorY, 2.6, 1);
  b.build(g);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    placed(g, (pb) => pine(pb, sm.bark, sm.needle, 7 + i, (i % 2 ? 1 : -1) * 0.25, 0), Math.cos(a) * (W + 5), 0, Math.sin(a) * (D + 5) - (Math.sin(a) > 0 ? 0 : 2));
  }
  sign(g, o.name, false, 2.2, 0, o.floorY + o.colH - 0.4, D + 0.3);
  addLights(g, night, [[-6, 0.3, D + 8, 0, o.floorY + 2, 0], [6, 0.3, D + 8, 0, o.floorY + 2, 0]], "#ffd39a", 1.0);
  void t;
  return { group: g, hill: true, keep: [W + 9, D + 9], walk: [[-W - 2, D + 2, W + 2, D + 5, 0]] };
}

const gyeongpodae = (night: boolean) => pavilionHill(night, "gyeongpodae", [-18, -16, 14, 13, 11.3], { name: "鏡浦臺", xw: [2.5, 2.5, 2.7, 2.7, 2.5, 2.5], zw: [2.4, 2.4, 2.4, 2.4, 2.4], floorY: 1.5, colH: 3.3, roofH: 4.6, over: 1.8, ridge: 0.7 });
const cheongganJeong = (night: boolean) => pavilionHill(night, "cheonggan-jeong", [-14, -13, 12, 9, 11.3], { name: "淸澗亭", xw: [2.6, 2.9, 2.6], zw: [2.4, 2.4], floorY: 2.3, colH: 2.9, roofH: 3.4, over: 1.5 });

/** 바다 바위 위 육각정 (하조대·영금정) */
type SeaPavO = { name: string; R: number; rockH: number; islet?: boolean; bridge?: boolean };
function seaPavilion(night: boolean, id: string, box: LmBox, o: SeaPavO): DioModel {
  const H = o.rockH;
  const { group, ready } = lmGroup(id, night, box, (n) => seaPavilionOld(n, o), (g) => {
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
    addLights(g, night, [[-6, H, 8, 0, H + 3, 0], [6, H, 8, 0, H + 3, 0]], "#ffd39a", 1.1);
  });
  return { group, ready, clip: true, keep: [12, 12], ground: (_x, z) => (z < -20 ? H - 0.7 : 0.25), noTree: (_x, z) => z > -22, walk: [[-2.2, -1.5, 2.2, 1.5, H + 1.05]] };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function seaPavilionOld(night: boolean, o: SeaPavO): DioModel {
  const kit = makeKit(night);
  kit.m.tile.side = THREE.DoubleSide;
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
  const H = o.rockH;
  const rr = rng(o.name.length * 7);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    rock(b, sm.rock, Math.cos(a) * 6, H * 0.45, Math.sin(a) * 6, 5 + rr() * 2, H * 0.6, 5 + rr() * 2, 400 + i);
  }
  rock(b, sm.rock, 0, H * 0.5, 0, 8, H * 0.55, 8, 410);
  const pb = new Batch();
  hexPavilion(kit, pb, o.R, 0.8, 2.6, 2.4);
  const pg = new THREE.Group();
  pb.build(pg);
  pg.position.set(0, H, 0);
  g.add(pg);
  if (o.islet) {
    rock(b, sm.rock, 26, 3, 12, 8, 8, 6, 420);
    rock(b, sm.rock, 31, 1, 15, 4, 4, 4, 421);
    placed(g, (pb) => pine(pb, sm.bark, sm.needle, 7, 0.3, 0), 26, 9.5, 12);
  }
  // 뭍 (뒤)
  b.box(200, H - 1, 60, sm.rock, 0, 0, -50, 0, [20, 1]);
  b.box(200, 0.3, 60, sm.grass, 0, H - 1, -50);
  if (o.bridge) {
    // 사진 대조: 흰 콘크리트 다리 + 흰 난간(기둥·둥근 난간대), 아래 교각
    const wht = kit.M("#f1efe9", undefined, { roughness: 0.7 });
    b.box(2.8, 0.45, 14, wht, 0, H - 0.7, -14);
    for (const sx of [-1, 1]) {
      for (let z = -21; z <= -7; z += 1.4) b.box(0.22, 1.0, 0.22, wht, sx * 1.3, H - 0.25, z);
      b.add(new THREE.CylinderGeometry(0.11, 0.11, 14, 8).rotateX(Math.PI / 2).translate(sx * 1.3, H + 0.8, -14), wht);
      b.add(new THREE.CylinderGeometry(0.07, 0.07, 14, 6).rotateX(Math.PI / 2).translate(sx * 1.3, H + 0.3, -14), wht);
    }
    for (const z of [-17.5, -10.5]) b.box(1.4, H - 0.7, 1.4, wht, 0, 0, z);
  }
  for (let i = 0; i < 26; i++) rock(b, sm.rock, -70 + i * 5.5 + rr() * 2, 1, -19 + rr() * 2, 3, 3 + rr() * 3, 2.5, 430 + i);
  b.build(g);
  addLights(g, night, [[-6, H, 8, 0, H + 3, 0], [6, H, 8, 0, H + 3, 0]], "#ffd39a", 1.1);
  return { group: g, clip: true, keep: [12, 12], ground: (_x, z) => (z < -20 ? H - 0.7 : 0.25), noTree: (_x, z) => z > -22, walk: [[-2.2, -1.5, 2.2, 1.5, H + 1.05]] };
}

const hajodae = (night: boolean) => seaPavilion(night, "hajodae", [-100, -80, 100, 20, 17], { name: "河趙臺", R: 1.9, rockH: 9, islet: true });
const yeonggeumjeong = (night: boolean) => seaPavilion(night, "yeonggeumjeong", [-100, -80, 100, 14, 14], { name: "靈琴亭", R: 2.2, rockH: 6, bridge: true });

export const BUILD2: Record<string, (night: boolean) => DioModel> = {
  changdeokgung,
  changgyeonggung,
  jogyesa,
  bosingak,
  beomeosa,
  yonggungsa,
  "busan-tower": busanTower,
  gamcheon,
  "gwangan-bridge": gwanganBridge,
  "lotte-world": lotteWorld,
  "lotteworld-busan": lotteWorldBusan,
  naksansa,
  sinheungsa,
  ojukheon,
  seongyojang,
  gyeongpodae,
  "cheonggan-jeong": cheongganJeong,
  hajodae,
  yeonggeumjeong,
};
