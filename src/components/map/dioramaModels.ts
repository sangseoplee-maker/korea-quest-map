import * as THREE from "three";
import { Batch, balustrade, beam, eaveY, gateBase, glassTex, hall, lathe, loft, makeKit, parapet, platform, rectPts, rng, roof, scaleUV, steps, tiledWall, windowTex, type Kit, type RoofOpt } from "./dioramaKit";

/**
 * 디오라마 정밀 모형 (단위: 미터, 앞 = +z). 실제 사진(위키미디어 공용)을 보고 칸 수·비례·지붕 모양·색을 맞춤.
 * 지도 위 랜드마크(landmarks.ts)는 멀리서 보는 작은 모형이고, 이건 가까이 돌려 보는 모형.
 */
export interface DioModel {
  group: THREE.Group;
  update?: (t: number) => void;
  /** 받침 위 언덕 (남산 등) */
  hill?: boolean;
  /** 사람이 걷는 네모들 [x0, z0, x1, z1, 높이] */
  walk?: [number, number, number, number, number][];
  /** 받침 앞길 너비 (0 = 없음) */
  path?: number;
  /** 모형 바닥 둘레 (나무를 두지 않는 반너비) — 없으면 크기로 */
  keep?: [number, number];
  /** 받침 위 땅 높이 (산·비탈) — 나무·가로등·사람을 이 높이에 */
  ground?: (x: number, z: number) => number;
  /** 나무를 두지 않을 곳 (물·길) */
  noTree?: (x: number, z: number) => boolean;
  /** 모형 둘레 안에도 나무 (산) */
  forest?: boolean;
  /** 강물·다리처럼 받침 밖으로 뻗는 것을 받침 가장자리에서 자름 */
  clip?: boolean;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const cum = (start: number, ws: number[]) => ws.reduce<number[]>((a, w) => [...a, a[a.length - 1] + w], [start]);
const centered = (ws: number[]) => cum(-ws.reduce((a, b) => a + b, 0) / 2, ws);

function signTexture(text: string, vertical: boolean) {
  const c = document.createElement("canvas");
  c.width = vertical ? 128 : 384;
  c.height = vertical ? 384 : 128;
  const x = c.getContext("2d")!;
  x.fillStyle = "#1c2b3a";
  x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = "#c9a046";
  x.lineWidth = 10;
  x.strokeRect(8, 8, c.width - 16, c.height - 16);
  x.fillStyle = "#f2d27a";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = "700 86px 'Noto Serif KR', 'Noto Serif CJK KR', 'Batang', serif";
  const chars = [...text];
  chars.forEach((ch, i) => {
    if (vertical) x.fillText(ch, 64, 64 + i * 118);
    else x.fillText(ch, 64 + i * 128, 66);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function sign(g: THREE.Group, text: string, vertical: boolean, w: number, x: number, y: number, z: number) {
  const h = vertical ? w * 3 : w / 3;
  const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.25), [
    ...Array(4).fill(new THREE.MeshStandardMaterial({ color: "#1c2b3a" })),
    new THREE.MeshStandardMaterial({ map: signTexture(text, vertical), roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: "#1c2b3a" }),
  ]);
  me.position.set(x, y, z);
  g.add(me);
}

/** 중층 문루: 아래층 기둥 → 아래 지붕(위가 뚫림) → 위층 → 우진각 지붕 */
function pavilion(kit: Kit, b: Batch, o: { xs: number[]; zs: number[]; y: number; lowH: number; upH: number; up: number; upz: number; over: number; lowRoofH: number; upRoofH: number; ridge: number; lift: number; japsang: number; lowFill?: "open" | "plank"; type?: RoofOpt["type"] }) {
  const { xs, zs, y } = o;
  const wx = xs[xs.length - 1], wz = zs[zs.length - 1];
  // 아래층: 바닥 마루 + 기둥 + 공포
  b.box(wx * 2 + 0.6, 0.35, wz * 2 + 0.6, kit.m.wood, 0, y - 0.35, 0);
  const lowTop = hall(kit, b, { xs, zs, y, colH: o.lowH, front: o.lowFill ?? "plank", sides: o.lowFill ?? "plank", bracketH: 0.9, colR: 0.36 });
  // 안쪽 그늘 (열린 칸 너머가 비어 보이지 않게)
  b.box(wx * 2 - 1.2, o.lowH, wz * 2 - 1.2, kit.m.dark, 0, y, 0);
  const uxs = xs.map((x) => x * o.up), uzs = zs.map((z) => z * o.upz);
  const lowR: RoofOpt = { A: wx + o.over, B: wz + o.over, L: 0, H: o.lowRoofH, type: "hip", lift: o.lift * 0.8, flare: o.over * 0.25, t: 0.55, japsang: 0 };
  const vMax = 1 - (uzs[uzs.length - 1] - 0.2) / lowR.B;
  lowR.vMax = vMax;
  lowR.L = lowR.A + (uxs[uxs.length - 1] - 0.2 - lowR.A) / vMax;
  const ly = eaveY(lowR, wz, lowTop);
  roof(kit, b, lowR, [0, ly, 0]);
  // 위층: 아래 지붕 안에서 솟은 기둥
  const upBase = ly + 0.5;
  const upTop = hall(kit, b, { xs: uxs, zs: uzs, y: upBase, colH: o.upH, front: "plank", sides: "plank", bracketH: 1.0, colR: 0.34 });
  const uwz = uzs[uzs.length - 1], uwx = uxs[uxs.length - 1];
  const upR: RoofOpt = { A: uwx + o.over, B: uwz + o.over, L: o.ridge, H: o.upRoofH, type: o.type ?? "hip", lift: o.lift, flare: o.over * 0.28, t: 0.6, rw: 0.6, japsang: o.japsang };
  const uy = eaveY(upR, uwz, upTop);
  roof(kit, b, upR, [0, uy, 0]);
  return { top: uy + o.upRoofH, signY: upBase + o.upH * 0.62, signZ: uwz + 0.3 };
}

function addLights(g: THREE.Group, night: boolean, spots: [number, number, number, number, number, number][], color = "#ffc27a", power = 1) {
  if (!night) return;
  for (const [x, y, z, tx, ty, tz] of spots) {
    const l = new THREE.SpotLight(color, 260 * power, 70, 1.0, 1, 1.4);
    l.position.set(x, y, z);
    l.target.position.set(tx, ty, tz);
    g.add(l, l.target);
  }
}

// ───────────────── 숭례문 (남대문) ─────────────────
function sungnyemun(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const H = 7.4, D = 11.5;
  gateBase(kit, b, { wb: 33, wt: 24.5, h: H, d: D, arches: [[0, 5.3, 5.9]] });
  // 여장
  parapet(kit, b, V(-12, H, D / 2 - 0.4), V(12, H, D / 2 - 0.4));
  parapet(kit, b, V(-12, H, -D / 2 + 0.4), V(12, H, -D / 2 + 0.4));
  parapet(kit, b, V(-12, H, -D / 2 + 0.4), V(-12, H, D / 2 - 0.4));
  parapet(kit, b, V(12, H, -D / 2 + 0.4), V(12, H, D / 2 - 0.4));
  // 양옆 성벽 (복원된 성곽, 끝으로 갈수록 낮아짐)
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const h = 5.6 - i * 0.6;
      const x = sx * (16.5 + i * 3.6 + 1.8);
      b.box(3.6, h, 9, kit.m.ashlar, x, 0, -0.5, 0, [0.72, h / 5]);
      parapet(kit, b, V(x - 1.8, h, 3.6), V(x + 1.8, h, 3.6), 1.0, 0.5, 3.6);
    }
  }
  const xs = centered([3.7, 4.3, 4.7, 4.3, 3.7]);
  const p = pavilion(kit, b, { xs, zs: [-3.5, 0, 3.5], y: H, lowH: 3.7, upH: 4.2, up: 0.86, upz: 0.7, over: 3.1, lowRoofH: 3.6, upRoofH: 5.0, ridge: 6.6, lift: 1.1, japsang: 7, lowFill: "open" });
  // 성문 앞 길 (홍예로 지나는 박석 길)
  b.box(6, 0.06, 40, kit.m.paving, 0, 0, 0, 0, [6 / 8, 40 / 8]);
  b.build(g);
  sign(g, "崇禮門", true, 1.25, 0, p.signY, p.signZ + 0.9);
  addLights(g, night, [[-9, 0.3, 9, -6, 12, 2], [9, 0.3, 9, 6, 12, 2], [0, 0.3, -9, 0, 12, -2]]);
  return { group: g, walk: [[-2.5, -20, 2.5, 20, 0], [-16, 7, 16, 14, 0]], path: 6 };
}

// ───────────────── 흥인지문 (동대문, 옹성) ─────────────────
function heunginjimun(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const H = 6.6, D = 11;
  gateBase(kit, b, { wb: 30, wt: 24.5, h: H, d: D, arches: [[0, 5.1, 5.8]] });
  parapet(kit, b, V(-12, H, D / 2 - 0.4), V(12, H, D / 2 - 0.4));
  parapet(kit, b, V(-12, H, -D / 2 + 0.4), V(12, H, -D / 2 + 0.4));
  // 옹성: 바깥(뒤)으로 반달 모양 성벽, 북쪽으로 트인 문
  const R0 = 15, th = 3.2, oh = 5.6;
  const n = 22;
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI * (i / n), a1 = Math.PI * ((i + 1) / n);
    if (a0 < 0.42) continue; // 트인 곳
    const am = (a0 + a1) / 2;
    const cx = Math.cos(am) * R0, cz = -D / 2 - Math.sin(am) * R0 * 0.85;
    const len = R0 * (a1 - a0) * 1.04;
    b.box(len, oh, th, kit.m.ashlar, cx, 0, cz, Math.atan2(Math.sin(am) * 0.85, Math.cos(am)) - Math.PI / 2, [len / 5, oh / 5]);
    const px = Math.cos(am) * (R0 + th * 0.35), pz = -D / 2 - Math.sin(am) * (R0 + th * 0.35) * 0.85;
    b.box(len - 0.3, 1.0, 0.5, kit.m.brick, px, oh, pz, Math.atan2(Math.sin(am) * 0.85, Math.cos(am)) - Math.PI / 2, [len / 3, 0.7]);
  }
  // 양옆 성벽 조각
  for (const sx of [-1, 1]) {
    b.box(8, 5, 9, kit.m.ashlar, sx * 18.5, 0, 0, 0, [1.6, 1]);
    parapet(kit, b, V(sx * 14.5, 5, 4.1), V(sx * 22.5, 5, 4.1), 1.0, 0.5);
  }
  const xs = centered([3.6, 4.2, 4.6, 4.2, 3.6]);
  const p = pavilion(kit, b, { xs, zs: [-3.4, 0, 3.4], y: H, lowH: 3.5, upH: 4.1, up: 0.86, upz: 0.7, over: 3.1, lowRoofH: 3.5, upRoofH: 4.8, ridge: 6.2, lift: 1.1, japsang: 7, lowFill: "open" });
  b.box(6, 0.06, 34, kit.m.paving, 0, 0, 6, 0, [0.75, 4]);
  b.build(g);
  sign(g, "興仁之門", true, 1.1, 0, p.signY, p.signZ + 0.9);
  addLights(g, night, [[-8, 0.3, 8.5, -5, 11, 2], [8, 0.3, 8.5, 5, 11, 2], [0, 0.3, -9, 0, 11, -2]]);
  return { group: g, walk: [[-14, 8, 14, 16, 0], [-2.4, -18, 2.4, 8, 0]], path: 6 };
}

// ───────────────── 광화문 (2023 복원 월대 포함) ─────────────────
function gwanghwamun(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const H = 8.4, D = 15;
  gateBase(kit, b, { wb: 35, wt: 31, h: H, d: D, arches: [[-8.3, 4.6, 5.9], [0, 5.4, 6.7], [8.3, 4.6, 5.9]], doors: true });
  parapet(kit, b, V(-15, H, D / 2 - 0.4), V(15, H, D / 2 - 0.4), 1.0);
  parapet(kit, b, V(-15, H, -D / 2 + 0.4), V(15, H, -D / 2 + 0.4), 1.0);
  // 궁장 (양옆 담)
  for (const sx of [-1, 1]) {
    tiledWall(kit, b, V(sx * 17.2, 0, -2), V(sx * 30, 0, -2), 5.2, 2.2, kit.m.ashlar);
  }
  const xs = [-12.2, -4.3, 4.3, 12.2];
  const p = pavilion(kit, b, { xs, zs: [-4.6, 0, 4.6], y: H, lowH: 3.8, upH: 4.4, up: 0.88, upz: 0.7, over: 3.4, lowRoofH: 4.0, upRoofH: 5.4, ridge: 8, lift: 1.2, japsang: 7, lowFill: "open" });
  // 월대: 문 앞 긴 돌 단 + 난간, 가운데 어도
  const wz0 = D / 2, wl = 46, ww = 29.7, wh = 0.75;
  b.box(ww, wh, wl, kit.m.granite, 0, 0, wz0 + wl / 2, 0, [ww / 3, wl / 3]);
  b.box(7, 0.12, wl, kit.m.stoneLight, 0, wh, wz0 + wl / 2, 0);
  balustrade(kit, b, [V(-ww / 2, wh, wz0 + 0.5), V(-ww / 2, wh, wz0 + wl), V(-4, wh, wz0 + wl)], 0.75);
  balustrade(kit, b, [V(ww / 2, wh, wz0 + 0.5), V(ww / 2, wh, wz0 + wl), V(4, wh, wz0 + wl)], 0.75);
  steps(kit, b, 0, 0, wz0 + wl, wh, 7.6, 1);
  // 해치 한 쌍 (돌 받침 위 앉은 모습)
  for (const sx of [-1, 1]) {
    const x = sx * 8.5, z = wz0 + wl + 3;
    b.box(1.8, 1.5, 3, kit.m.stoneLight, x, 0, z);
    const body = new THREE.SphereGeometry(0.85, 12, 8);
    body.scale(0.9, 1.15, 1.2);
    body.translate(x, 2.4, z - 0.2);
    b.add(body, kit.m.stoneLight);
    const head = new THREE.SphereGeometry(0.62, 12, 8);
    head.translate(x, 3.55, z + 0.55);
    b.add(head, kit.m.stoneLight);
  }
  b.build(g);
  sign(g, "光化門", false, 4.2, 0, p.signY + 0.3, p.signZ + 0.95);
  addLights(g, night, [[-12, 1.2, 11, -8, 13, 3], [12, 1.2, 11, 8, 13, 3], [0, 1.2, 12, 0, 14, 3]]);
  return { group: g, walk: [[-13, 9, 13, 52, wh], [-3, -24, 3, 7, 0]], path: 0 };
}

// ───────────────── 경복궁 근정전 ─────────────────
function gyeongbokgung(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const HX = 45, ZB = -50, ZF = 50, cz = -10;
  // 박석 마당
  b.box(HX * 2, 0.1, ZF - ZB, kit.m.paving, 0, 0, (ZB + ZF) / 2, 0, [(HX * 2) / 7, (ZF - ZB) / 7]);
  // 삼도 (가운데 길)
  b.box(6.5, 0.12, ZF - 6 - (cz + 22), kit.m.stoneLight, 0, 0.1, (ZF - 6 + cz + 22) / 2, 0);
  // 품계석
  for (let i = 0; i < 12; i++)
    for (const sx of [-1, 1]) {
      b.box(0.45, 0.85, 0.3, kit.m.stoneLight, sx * 6.5, 0.1, cz + 26 + i * 1.8);
    }
  // 2단 월대 + 난간
  const lo = [26, 20], up = [20.5, 15.5], h1 = 1.5, h2 = 1.4;
  b.box(lo[0] * 2, h1, lo[1] * 2, kit.m.granite, 0, 0, cz, 0, [lo[0] / 1.5, h1]);
  b.box(up[0] * 2, h2, up[1] * 2, kit.m.granite, 0, h1, cz, 0, [up[0] / 1.5, h2]);
  const gap = (w: number) => (p: THREE.Vector3) => Math.abs(p.x) < w && p.z > cz;
  balustrade(kit, b, rectPts(lo[0] - 0.2, lo[1] - 0.2, h1, cz), 0.85, 2.2, gap(3.6));
  balustrade(kit, b, rectPts(up[0] - 0.2, up[1] - 0.2, h1 + h2, cz), 0.85, 2.2, gap(3.6));
  steps(kit, b, 0, 0, cz + lo[1], h1, 6.5, 1);
  steps(kit, b, 0, h1, cz + up[1], h2, 6.5, 1);
  for (const sx of [-1, 1]) {
    steps(kit, b, sx * 15, 0, cz + lo[1], h1, 3, 1);
    steps(kit, b, sx * 11, h1, cz + up[1], h2, 3, 1);
  }
  // 근정전: 정면 5칸·측면 5칸 중층, 아래 지붕은 위가 뚫린 우진각, 위는 팔작
  const y0 = h1 + h2;
  platform(kit, b, 32.5, 23.5, 0.55, y0, cz, [0], 4);
  const xs = centered([5.2, 6.0, 6.8, 6.0, 5.2]);
  const zs = centered([3.6, 4.2, 4.6, 4.2, 3.6]).map((z) => z + cz);
  const yb = y0 + 0.55;
  const lowTop = hall(kit, b, { xs, zs, y: yb, colH: 6.4, colR: 0.42, front: "door", back: "door", sides: "door", bracketH: 1.3 });
  const wx = xs[xs.length - 1], wz = (zs[zs.length - 1] - zs[0]) / 2;
  const over = 3.8;
  const uxs = xs.map((x) => x * 0.78), uzs = zs.map((z) => (z - cz) * 0.66 + cz);
  const uwx = uxs[uxs.length - 1], uwz = wz * 0.66;
  const lowR: RoofOpt = { A: wx + over, B: wz + over, L: 0, H: 4.2, type: "hip", lift: 1.0, flare: 1.0, t: 0.6 };
  lowR.vMax = 1 - (uwz - 0.2) / lowR.B;
  lowR.L = lowR.A + (uwx - 0.2 - lowR.A) / lowR.vMax;
  const ly = eaveY(lowR, wz, lowTop);
  roof(kit, b, lowR, [0, ly, cz]);
  const upTop = hall(kit, b, { xs: uxs, zs: uzs, y: ly + 0.6, colH: 4.6, colR: 0.4, front: "door", back: "door", sides: "door", bracketH: 1.4 });
  const upR: RoofOpt = { A: uwx + over * 0.92, B: uwz + over * 0.92, L: uwx * 0.82, H: 6.6, type: "hipgable", vg: 0.5, lift: 1.3, flare: 1.1, t: 0.65, rw: 0.62, japsang: 7 };
  const uy = eaveY(upR, uwz, upTop);
  roof(kit, b, upR, [0, uy, cz]);
  // 회랑 (사방을 두른 행각) + 근정문
  const cw = 3.2; // 회랑 반깊이
  const corridor = (ax: number, az: number, bx: number, bz: number) => {
    const alongX = Math.abs(bx - ax) > Math.abs(bz - az);
    const len = alongX ? Math.abs(bx - ax) : Math.abs(bz - az);
    const n = Math.round(len / 3.4);
    const cxm = (ax + bx) / 2, czm = (az + bz) / 2;
    for (let i = 0; i <= n; i++)
      for (const s of [-1, 1]) {
        const tpos = -len / 2 + (i * len) / n;
        const x = alongX ? cxm + tpos : cxm + s * cw * 0.85, z = alongX ? czm + s * cw * 0.85 : czm + tpos;
        const c = new THREE.CylinderGeometry(0.2, 0.22, 3.3, 8);
        c.translate(x, 0.45 + 1.65, z);
        b.add(c, kit.m.column);
      }
    b.box(alongX ? len : cw * 2, 0.45, alongX ? cw * 2 : len, kit.m.granite, cxm, 0, czm);
    // 바깥쪽 벽 (궁 밖은 막힘)
    b.box(alongX ? len : 0.3, 3.3, alongX ? 0.3 : len, kit.m.plaster, cxm + (alongX ? 0 : Math.sign(cxm) * cw * 0.85), 0.45, czm + (alongX ? Math.sign(czm) * cw * 0.85 : 0), 0, [len / 3, 1]);
    const r: RoofOpt = { A: len / 2 + 0.6, B: cw + 1.1, L: 0, H: 2.4, type: "gable", t: 0.35, rw: 0.38 };
    const grp = new Batch();
    const yy = 0.45 + 3.3 + 0.35;
    if (alongX) roof(kit, b, r, [cxm, yy - 0.4, czm]);
    else {
      roof(kit, grp, r, [0, yy - 0.4, 0]);
      const tmp = new THREE.Group();
      grp.build(tmp);
      tmp.rotation.y = Math.PI / 2;
      tmp.position.set(cxm, 0, czm);
      g.add(tmp);
    }
    b.box(alongX ? len : cw * 1.7, 0.5, alongX ? cw * 1.7 : len, kit.m.bracket, cxm, 0.45 + 3.3 - 0.1, czm, 0, [len / 2, 1]);
  };
  corridor(-HX, ZB, HX, ZB);
  corridor(-HX, ZB + cw, -HX, ZF - cw);
  corridor(HX, ZB + cw, HX, ZF - cw);
  corridor(-HX, ZF, -9, ZF);
  corridor(9, ZF, HX, ZF);
  // 근정문: 정면 3칸 중층 우진각
  const gb = new Batch();
  platform(kit, gb, 19, 10, 0.6, 0, 0, [], 4);
  steps(kit, gb, 0, 0, 5, 0.6, 5, 1);
  steps(kit, gb, 0, 0, -5, 0.6, 5, -1);
  pavilion(kit, gb, { xs: [-7.2, -2.4, 2.4, 7.2], zs: [-3.1, 0, 3.1], y: 0.6, lowH: 4.2, upH: 2.6, up: 0.92, upz: 0.75, over: 2.6, lowRoofH: 3.2, upRoofH: 4.2, ridge: 4.6, lift: 0.8, japsang: 5, lowFill: "plank" });
  const gate = new THREE.Group();
  gb.build(gate);
  gate.position.z = ZF;
  g.add(gate);
  b.build(g);
  sign(g, "勤政殿", true, 1.15, 0, ly + 0.6 + 3.2, cz + uwz + 0.85);
  addLights(g, night, [[-14, 3.6, cz + 17, -8, 12, cz + 4], [14, 3.6, cz + 17, 8, 12, cz + 4], [0, 3.6, cz + 18, 0, 14, cz + 4]], "#ffc98a", 1.3);
  return { group: g, walk: [[-38, cz + 24, 38, ZF - 6, 0.1], [-36, ZB + 6, -27, cz + 20, 0.1], [27, ZB + 6, 36, cz + 20, 0.1], [-19, cz + 15.6, 19, cz + 19, h1]], path: 10, keep: [HX + 4, Math.max(-ZB, ZF) + 4] };
}


/** 용마루가 z 방향인 지붕 (옆 건물·회랑) */
function roofZ(kit: Kit, g: THREE.Group, o: RoofOpt, x: number, y: number, z: number) {
  const b = new Batch();
  roof(kit, b, o, [0, 0, 0]);
  const t = new THREE.Group();
  b.build(t);
  t.rotation.y = Math.PI / 2;
  t.position.set(x, y, z);
  g.add(t);
}

function water(night: boolean) {
  return new THREE.MeshStandardMaterial({ color: night ? "#1d4b6b" : "#3fa7c9", roughness: 0.15, metalness: 0.2, emissive: night ? new THREE.Color("#0d3550") : new THREE.Color(0), emissiveIntensity: 0.6 });
}

// ───────────────── 종묘 정전 ─────────────────
function jongmyo(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  // 월대 (실제 109×69m를 조금 줄임) — 박석, 가운데 검은 신로
  const WX = 50, Z0 = -30, Z1 = 34, h = 1.3;
  b.box(WX * 2, h, Z1 - Z0, kit.m.granite, 0, 0, (Z0 + Z1) / 2, 0, [WX / 1.5, h]);
  b.box(WX * 2 - 0.4, 0.08, Z1 - Z0 - 0.4, kit.m.paving, 0, h, (Z0 + Z1) / 2, 0, [(WX * 2) / 7, (Z1 - Z0) / 7]);
  const shin = kit.M("#5d5a55", undefined, { roughness: 1 });
  b.box(3, 0.16, Z1 - (-10), shin, 0, h, (Z1 - 10) / 2);
  b.box(3, 0.1, 30, shin, 0, 0, Z1 + 15);
  steps(kit, b, 0, 0, Z1, h, 7, 1);
  // 정전: 19칸 맞배, 앞 퇴칸은 열린 기둥줄
  const xs = centered(Array(19).fill(4.3));
  const zb = -24, zw = -15, zp = -12;
  platform(kit, b, xs[19] * 2 + 4, zp - zb + 3, 0.9, h, (zb + zp) / 2, [0, -20, 20], 4);
  const y0 = h + 0.9;
  hall(kit, b, { xs, zs: [zb, zw], y: y0, colH: 4.4, colR: 0.36, front: "plank", back: "wall", sides: "wall", bracketH: 0.55 });
  for (const x of xs) {
    const c = new THREE.CylinderGeometry(0.34, 0.37, 4.4, 10);
    c.translate(x, y0 + 2.2, zp);
    b.add(c, kit.m.column);
  }
  b.box(xs[19] * 2 + 0.8, 0.5, 0.5, kit.m.band, 0, y0 + 3.9, zp, 0, [20, 1]);
  const zc = (zb + zp) / 2, hz = (zp - zb) / 2;
  const R: RoofOpt = { A: xs[19] + 1.4, B: hz + 2.3, L: 0, H: 6.2, type: "gable", t: 0.45, rw: 0.55 };
  roof(kit, b, R, [0, eaveY(R, hz, y0 + 4.95), zc]);
  // 동·서 월랑 (앞으로 뻗은 날개채, 용마루가 앞뒤로)
  for (const sx of [-1, 1]) {
    const wx = sx * (xs[19] + 4.8);
    platform(kit, b, 9.5, 30, 0.9, h, -10, [], 3);
    const wxs = [wx - 3.6, wx + 3.6];
    const wzs = cum(-24, Array(7).fill(4));
    hall(kit, b, { xs: wxs, zs: wzs, y: y0, colH: 3.8, colR: 0.32, front: "wall", back: "wall", sides: sx < 0 ? "open" : "wall", bracketH: 0.45 });
    const wr: RoofOpt = { A: 14 + 1.2, B: 3.6 + 2, L: 0, H: 4.6, type: "gable", t: 0.4, rw: 0.45 };
    roofZ(kit, g, wr, wx, eaveY(wr, 3.6, y0 + 4.25), -10);
  }
  b.build(g);
  addLights(g, night, [[-25, h + 0.3, 0, -25, 6, zp], [25, h + 0.3, 0, 25, 6, zp], [0, h + 0.3, 2, 0, 6, zp]], "#ffc98a", 1.2);
  return { group: g, walk: [[-44, -8, 44, Z1 - 2, h + 0.08], [-1.4, Z1, 1.4, Z1 + 28, 0]], path: 3 };
}

// ───────────────── 덕수궁 석조전 + 분수 정원 ─────────────────
function deoksugung(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const stone = kit.M("#ffffff", windowTex({ bg: "#e6e0d2", frame: "#cfc6b4", win: "#2d3542", lit: night ? "#ffd99a" : undefined, cols: 4, rows: 2, ww: 0.42, wh: 0.62 }), night ? { emissive: new THREE.Color("#3a2a10"), emissiveIntensity: 0.5 } : {});
  const plain = kit.M("#e9e4d8", undefined, { roughness: 0.9 });
  const white = kit.M("#f4f1ea", undefined, { roughness: 0.8 });
  // 본채: 정면 54m·측면 31m (앞뒤 베란다 포함), 지하층 + 2층
  const W = 27, D = 12, zc = -6, base = 3.2, top = 17.2;
  b.box(W * 2 + 6, base, D * 2 + 9, plain, 0, 0, zc, 0); // 기단층
  b.box(W * 2, top - base, D * 2, stone, 0, base, zc, 0, [W / 5, 1]);
  // 베란다 기둥줄 (앞·옆), 2층 발코니 띠
  const fz = zc + D + 3.2;
  const colG = new THREE.CylinderGeometry(0.42, 0.48, top - base, 14);
  const col = (x: number, z: number) => {
    const c = colG.clone();
    c.translate(x, base + (top - base) / 2, z);
    b.add(c, white);
  };
  for (let i = 0; i <= 18; i++) col(-W - 2.6 + (i * (2 * W + 5.2)) / 18, fz);
  for (let i = 1; i <= 6; i++)
    for (const sx of [-1, 1]) col(sx * (W + 2.6), fz - i * 3.4);
  colG.dispose();
  b.box(W * 2 + 6.6, 0.5, D * 2 + 7.4, plain, 0, 9.8, zc + 1.3);
  b.box(W * 2 + 6.6, 1.2, D * 2 + 7.4, plain, 0, top, zc + 1.3); // 엔타블러처
  // 지붕 난간
  balustrade(kit, b, [V(-W - 3.1, top + 1.2, fz + 0.4), V(W + 3.1, top + 1.2, fz + 0.4), V(W + 3.1, top + 1.2, zc - D - 2.2), V(-W - 3.1, top + 1.2, zc - D - 2.2), V(-W - 3.1, top + 1.2, fz + 0.4)], 0.9, 1.4);
  b.box(W * 2 + 5, 1.6, D * 2 + 6, kit.M("#7d8a86"), 0, top + 1.2, zc + 1.3);
  // 가운데 박공 (페디먼트)
  b.box(19, 1.6, 2.2, plain, 0, top, fz + 1.4);
  const ped = new THREE.Shape();
  ped.moveTo(-9.8, 0);
  ped.lineTo(9.8, 0);
  ped.lineTo(0, 4.2);
  ped.lineTo(-9.8, 0);
  const pg = new THREE.ExtrudeGeometry(ped, { depth: 2.4, bevelEnabled: false });
  pg.translate(0, top + 1.6, fz + 0.3);
  b.add(pg, plain);
  for (let i = 0; i < 6; i++) col(-7.5 + i * 3, fz + 1.8);
  // 앞 계단
  steps(kit, b, 0, 0, fz + 2.9, base, 12, 1);
  // 분수 정원: 팔각 연못 + 가운데 분수대 + 물개 네 마리, 양옆 잔디밭
  const pz = fz + 22;
  const pool = new THREE.Shape();
  const pw = 15, pd = 6.5, ch = 3;
  pool.moveTo(-pw + ch, -pd);
  pool.lineTo(pw - ch, -pd);
  pool.lineTo(pw, -pd + ch);
  pool.lineTo(pw, pd - ch);
  pool.lineTo(pw - ch, pd);
  pool.lineTo(-pw + ch, pd);
  pool.lineTo(-pw, pd - ch);
  pool.lineTo(-pw, -pd + ch);
  const rim = new THREE.ExtrudeGeometry(pool, { depth: 0.7, bevelEnabled: false });
  rim.rotateX(-Math.PI / 2);
  rim.scale(1.06, 1, 1.12);
  rim.translate(0, 0, pz);
  b.add(rim, white);
  const wg = new THREE.ShapeGeometry(pool);
  wg.rotateX(-Math.PI / 2);
  wg.translate(0, 0.72, pz);
  const wm = new THREE.Mesh(wg, water(night));
  g.add(wm);
  b.add(lathe([[0, 2.2], [0.5, 2.2], [0.6, 0.5], [2.4, 0.45], [2.6, 1.6], [2.9, 1.5], [3.3, 0.3], [4.2, 0.2], [4.4, 0.6], [4.6, 0.01]], 24).translate(0, 0.7, pz), white);
  const bronze = kit.M("#5c6b52", undefined, { roughness: 0.5, metalness: 0.4 });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const sg = new THREE.SphereGeometry(0.7, 10, 8);
    sg.scale(0.7, 1.4, 0.7);
    sg.translate(sx * 6, 1.6, pz + sz * 2.6);
    b.add(sg, bronze);
  }
  const lawn = kit.M("#6fae4f", undefined, { roughness: 1 });
  for (const sx of [-1, 1]) {
    b.box(18, 0.1, 22, lawn, sx * 26, 0, pz);
    b.box(10, 0.1, 8, lawn, sx * 9, 0, pz + 12);
  }
  b.box(W * 2 + 10, 0.06, 46, kit.M("#d8cdb4", undefined, { roughness: 1 }), 0, 0, fz + 22);
  b.build(g);
  addLights(g, night, [[-16, 0.4, fz + 8, -14, 12, fz], [16, 0.4, fz + 8, 14, 12, fz], [0, 0.4, fz + 9, 0, 16, fz]], "#ffd7a0", 1.2);
  const t0 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 3.2, 8), new THREE.MeshStandardMaterial({ color: "#dff4ff", transparent: true, opacity: 0.55, roughness: 0.1 }));
  t0.position.set(0, 6.6, pz);
  g.add(t0);
  return { group: g, walk: [[-34, fz + 4, 34, fz + 8, 0], [-34, pz + 9, 34, pz + 18, 0], [-6, fz + 6, 6, pz - 7, 0]], path: 8, update: (t) => t0.scale.set(1, 0.9 + 0.12 * Math.sin(t * 5), 1) };
}

// ───────────────── 청와대 본관 ─────────────────
function cheongwadae(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const wall = kit.M("#ffffff", windowTex({ bg: "#ece6da", frame: "#bfb39e", win: "#38424c", lit: night ? "#ffe0a8" : undefined, cols: 3, rows: 2, ww: 0.5, wh: 0.66 }), night ? { emissive: new THREE.Color("#2a2010"), emissiveIntensity: 0.5 } : {});
  const stone = kit.M("#e7e1d3", undefined, { roughness: 0.9 });
  // 본관: 2층, 앞 돌기둥, 청기와 팔작
  const W = 24, D = 11, zc = -14, base = 1.6, h = 12;
  platform(kit, b, W * 2 + 8, D * 2 + 8, base, 0, zc, [0], 14);
  b.box(W * 2, h, D * 2, wall, 0, base, zc, 0, [W / 4, 1]);
  const colG = new THREE.BoxGeometry(0.9, h, 0.9);
  for (let i = 0; i <= 10; i++) {
    const c = colG.clone();
    c.translate(-W + (i * 2 * W) / 10, base + h / 2, zc + D + 1.4);
    b.add(c, stone);
  }
  colG.dispose();
  b.box(W * 2 + 1.2, 1.1, 2.8, kit.m.band, 0, base + h - 1.1, zc + D + 1.1, 0, [12, 1]);
  b.box(W * 2 + 1.4, 1.2, D * 2 + 3.4, kit.m.bracket, 0, base + h, zc + 1.2, 0, [20, 1]);
  const r: RoofOpt = { A: W + 4.4, B: D + 1.4 + 4.4, L: W * 0.72, H: 8.5, type: "hipgable", vg: 0.5, lift: 1.4, flare: 1.2, t: 0.6, rw: 0.62, tile: "blue", japsang: 0, gable: kit.M("#c88f75") };
  roof(kit, b, r, [0, eaveY(r, D + 1.4, base + h + 1.2), zc + 1.2]);
  // 양옆 별채 (박공이 앞을 봄) + 잇는 복도
  for (const sx of [-1, 1]) {
    const wx = sx * 40;
    platform(kit, b, 18, 26, base, 0, zc + 2, [], 4);
    b.box(14, 9.5, 22, wall, wx, base, zc + 2, 0, [3.5, 0.8]);
    b.box(15, 1, 23, kit.m.bracket, wx, base + 9.5, zc + 2, 0, [8, 1]);
    const wr: RoofOpt = { A: 11 + 3, B: 7 + 3.4, L: 0, H: 6.8, type: "gable", t: 0.5, rw: 0.55, tile: "blue", gable: kit.M("#d39a80") };
    roofZ(kit, g, wr, wx, eaveY(wr, 7, base + 10.5), zc + 2);
    b.box(10, 6, 6, wall, sx * 28.5, base, zc + 4, 0, [2, 0.5]);
    const cr: RoofOpt = { A: 5.4, B: 4.6, L: 0, H: 2.6, type: "gable", t: 0.35, rw: 0.4, tile: "blue" };
    roof(kit, b, cr, [sx * 28.5, base + 6 - 0.2, zc + 4]);
  }
  // 대정원 잔디 + 앞길
  b.box(96, 0.1, 44, kit.M("#7cb85a", undefined, { roughness: 1 }), 0, 0, zc + D + 30);
  b.box(14, 0.12, 44, kit.M("#d9cfb8", undefined, { roughness: 1 }), 0, 0, zc + D + 30);
  b.build(g);
  addLights(g, night, [[-18, 0.4, zc + D + 8, -14, 12, zc], [18, 0.4, zc + D + 8, 14, 12, zc], [0, 0.4, zc + D + 9, 0, 14, zc]], "#ffe2b5", 1.3);
  return { group: g, walk: [[-6, zc + D + 6, 6, zc + D + 50, 0.12], [-46, zc + D + 6, 46, zc + D + 12, 0.1]], path: 10 };
}

// ───────────────── 봉은사: 대웅전 + 미륵대불 ─────────────────
function bongeunsa(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  b.box(60, 0.08, 44, kit.M("#ddd2bc", undefined, { roughness: 1 }), -6, 0, 2);
  // 대웅전: 정면 3칸·측면 3칸 팔작, 다포
  platform(kit, b, 19, 15, 1.2, 0, -8, [0], 5);
  const xs = centered([3.9, 4.6, 3.9]), zs = centered([3.1, 3.5, 3.1]).map((z) => z - 8);
  const top = hall(kit, b, { xs, zs, y: 1.2, colH: 4.3, colR: 0.33, front: "door", back: "wall", sides: "window", bracketH: 1.1 });
  const r: RoofOpt = { A: 6.2 + 2.9, B: 4.85 + 2.9, L: 4.6, H: 5.4, type: "hipgable", vg: 0.52, lift: 1.0, flare: 0.8, t: 0.5, rw: 0.5, japsang: 0 };
  roof(kit, b, r, [0, eaveY(r, 4.85, top), -8]);
  // 앞마당 삼층석탑
  const st = kit.m.stoneLight;
  b.box(3.4, 1.0, 3.4, st, 0, 0, 6);
  b.box(2.6, 1.3, 2.6, st, 0, 1.0, 6);
  let y = 2.3;
  for (let i = 0; i < 3; i++) {
    const w = 2.0 - i * 0.35;
    b.box(w, 1.1 - i * 0.2, w, st, 0, y, 6);
    y += 1.1 - i * 0.2;
    const rg = new THREE.CylinderGeometry(w * 0.55, w * 0.95, 0.35, 4);
    rg.rotateY(Math.PI / 4);
    rg.translate(0, y + 0.17, 6);
    b.add(rg, st);
    y += 0.35;
  }
  b.add(new THREE.CylinderGeometry(0.08, 0.15, 1.6, 6).translate(0, y + 0.8, 6), st);
  // 미륵대불 (23m, 화강암) — 연꽃 대좌, 긴 법의, 보개
  const gran = kit.M("#e4e0d6", undefined, { roughness: 0.9 });
  const bx = 24, bz = -6;
  b.box(12, 1.6, 12, kit.m.granite, bx, 0, bz, 0, [4, 0.6]);
  b.add(lathe([[0, 3.6], [0.8, 3.8], [1.6, 3.2], [2.2, 2.6], [2.25, 0.01]], 28).translate(bx, 1.6, bz), gran);
  b.add(lathe([[0, 2.7], [1.2, 2.45], [7, 2.2], [11.5, 2.5], [13.6, 2.85], [14.6, 2.6], [15.3, 1.5], [15.8, 0.85], [16.6, 0.8]], 28).translate(bx, 3.8, bz), gran);
  const head = new THREE.SphereGeometry(1.5, 18, 14);
  head.scale(1, 1.22, 1);
  head.translate(bx, 3.8 + 18.0, bz);
  b.add(head, gran);
  b.add(new THREE.CylinderGeometry(0.75, 0.9, 0.9, 16).translate(bx, 3.8 + 19.9, bz), gran);
  b.add(new THREE.CylinderGeometry(3.5, 3.7, 0.4, 28).translate(bx, 3.8 + 20.7, bz), gran);
  b.add(new THREE.CylinderGeometry(0.5, 0.7, 0.9, 12).translate(bx, 3.8 + 21.2, bz), gran);
  for (const sx of [-1, 1]) b.add(new THREE.CapsuleGeometry(0.75, 6, 4, 10).translate(bx + sx * 2.5, 3.8 + 10.5, bz + 0.6), gran);
  // 두 손 (가슴 앞)
  b.add(new THREE.BoxGeometry(1.1, 1.4, 0.6).translate(bx - 0.6, 3.8 + 11.5, bz + 2.5), gran);
  b.add(new THREE.BoxGeometry(1.0, 0.7, 0.9).translate(bx + 0.7, 3.8 + 9.5, bz + 2.4), gran);
  // 연등 줄 (마당 위)
  const cols = ["#e8505b", "#f9a826", "#ff7eb6", "#46b07a", "#3c8dde", "#fff1c9"];
  const lantGeo = new THREE.SphereGeometry(0.32, 8, 6);
  const lants: THREE.Mesh[] = [];
  const rr = rng(11);
  for (let row = 0; row < 6; row++)
    for (let i = 0; i < 20; i++) {
      const m = new THREE.MeshStandardMaterial({ color: cols[Math.floor(rr() * cols.length)], emissive: night ? new THREE.Color(cols[(row + i) % cols.length]) : new THREE.Color(0), emissiveIntensity: night ? 1.4 : 0, roughness: 0.6 });
      const l = new THREE.Mesh(lantGeo, m);
      l.position.set(-13 + i * 1.35, 4.2 - Math.sin((i / 19) * Math.PI) * 0.5, 1 + row * 2.3);
      lants.push(l);
      g.add(l);
    }
  b.build(g);
  addLights(g, night, [[bx - 6, 1.7, bz + 6, bx, 16, bz], [-6, 0.3, 4, -3, 6, -8], [6, 0.3, 4, 3, 6, -8]], "#ffd39a", 1.2);
  return { group: g, walk: [[-14, -1, 14, 16, 0.08], [17, 1, 31, 8, 0]], path: 6 };
}

// ───────────────── 명동성당 ─────────────────
function cathedral(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const brickT = windowTex({ bg: "#9a4b35", frame: "#c9b9a3", win: "#2c2a3a", lit: night ? "#ffcf86" : undefined, cols: 2, rows: 1, arch: true, ww: 0.34, wh: 0.62, seed: 4 });
  const brick = kit.M("#ffffff", brickT, night ? { emissive: new THREE.Color("#2a140c"), emissiveIntensity: 0.4 } : {});
  const plainBrick = kit.M("#9a4b35", undefined, { roughness: 0.95 });
  const slate = kit.M("#5f6d68", undefined, { roughness: 0.75 });
  const copper = kit.M("#5f8f80", undefined, { roughness: 0.55, metalness: 0.3 });
  const stoneTrim = kit.m.stoneLight;
  const T = 2.4; // 언덕 위 단
  b.box(54, T, 78, kit.m.granite, 0, 0, -8, 0, [12, 1]);
  steps(kit, b, 0, 0, 31, T, 10, 1);
  // 신랑(가운데 높은 몸채) + 양쪽 낮은 측랑
  const nz0 = -38, nz1 = 18;
  const L = nz1 - nz0, zc = (nz0 + nz1) / 2;
  b.box(14, 16, L, brick, 0, T, zc, 0, [L / 7, 2]);
  for (const sx of [-1, 1]) b.box(7, 9, L, brick, sx * 10.5, T, zc, 0, [L / 6, 1]);
  const steepRoof = (w: number, h: number, len: number, y: number, z: number, along: "z" | "x", x = 0) => {
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2 - 0.5, 0);
    sh.lineTo(w / 2 + 0.5, 0);
    sh.lineTo(0, h);
    sh.lineTo(-w / 2 - 0.5, 0);
    const rg = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false });
    rg.translate(0, 0, -len / 2);
    if (along === "x") rg.rotateY(Math.PI / 2);
    rg.translate(x, y, z);
    b.add(rg, slate);
  };
  steepRoof(14, 8.5, L + 0.8, T + 16, zc, "z");
  for (const sx of [-1, 1]) {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(7.6 * sx, 0);
    sh.lineTo(0, 4);
    const rg = new THREE.ExtrudeGeometry(sh, { depth: L, bevelEnabled: false });
    rg.translate(sx * 7, T + 9, nz0);
    b.add(rg, slate);
    // 버팀벽
    for (let i = 0; i <= 8; i++) b.box(1.1, 8.4, 1.4, plainBrick, sx * 14.4, T, nz0 + 2 + i * ((L - 4) / 8));
  }
  // 수랑 (십자 팔)
  b.box(38, 16, 10, brick, 0, T, -24, 0, [5, 2]);
  steepRoof(10, 7, 38.8, T + 16, -24, "x");
  // 뒤쪽 반원 제단부
  b.add(lathe([[0, 7], [16, 7], [16, 0.01]], 10).translate(0, T, nz0), plainBrick);
  b.add(new THREE.ConeGeometry(7.6, 7, 10).translate(0, T + 16 + 3.5, nz0), slate);
  // 앞 종탑: 네모 벽돌탑 31m + 팔각 첨탑 + 모서리 작은 첨탑
  const tz = nz1 + 4;
  b.box(9, 29, 8, brick, 0, T, tz, 0, [2, 4]);
  b.box(9.6, 0.8, 8.6, stoneTrim, 0, T + 12, tz);
  b.box(9.6, 0.8, 8.6, stoneTrim, 0, T + 29, tz);
  b.add(new THREE.CylinderGeometry(0.15, 3.6, 15, 8).translate(0, T + 29.8 + 7.5, tz), copper);
  b.add(new THREE.BoxGeometry(0.25, 2.2, 0.25).translate(0, T + 46.4, tz), kit.m.ridgeCap);
  b.add(new THREE.BoxGeometry(1.2, 0.25, 0.25).translate(0, T + 46.8, tz), kit.m.ridgeCap);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    b.add(new THREE.CylinderGeometry(0.55, 0.55, 3, 8).translate(sx * 4.4, T + 29.8 + 1.5, tz + sz * 3.9), plainBrick);
    b.add(new THREE.ConeGeometry(0.7, 3.4, 8).translate(sx * 4.4, T + 29.8 + 4.7, tz + sz * 3.9), copper);
  }
  // 정면 박공벽 (종탑 양옆)
  for (const sx of [-1, 1]) b.box(7, 11, 1, plainBrick, sx * 10.5, T, nz1 + 0.5);
  // 시계
  const clock = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), new THREE.MeshStandardMaterial({ color: "#f3efe4", emissive: night ? new THREE.Color("#fff3d0") : new THREE.Color(0), emissiveIntensity: 0.8 }));
  clock.position.set(0, T + 22, tz + 4.02);
  g.add(clock);
  // 정문 (뾰족 아치)
  b.box(3.2, 5, 0.3, kit.m.door, 0, T, tz + 4.05);
  b.build(g);
  addLights(g, night, [[-8, T + 0.3, tz + 12, -2, 30, tz], [8, T + 0.3, tz + 12, 2, 30, tz], [-18, T + 0.3, 0, -10, 12, 0], [18, T + 0.3, 0, 10, 12, 0]], "#ffd39a", 1.3);
  return { group: g, walk: [[-24, 18, 24, 29, T], [-4, 31, 4, 46, 0]], path: 10 };
}

// ───────────────── N서울타워 (남산 꼭대기) ─────────────────
function nseoultower(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const conc = kit.M("#e9e8e3", undefined, { roughness: 0.6 });
  const glassT = glassTex({ glass: "#3c4a5a", glass2: "#24303e", mullion: "#cfd3d6", floors: 3, cols: 24, lit: night ? "#ffd89a" : undefined });
  const glass = kit.M("#ffffff", glassT, { roughness: 0.25, metalness: 0.3, ...(night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: glassT, emissiveIntensity: 0.8 } : {}) });
  // 아래 전망대 건물 (N서울타워 플라자) + 계단 광장
  b.box(44, 0.3, 40, kit.M("#cfc8bb", undefined, { roughness: 1 }), 0, 0, 0);
  b.add(lathe([[0, 15], [8.5, 14.6], [9, 0.01]], 40).translate(0, 0, 0), kit.M("#ffffff", glassTex({ glass: "#55697a", glass2: "#3a4b5a", mullion: "#e8e6df", floors: 3, cols: 40, lit: night ? "#ffd89a" : undefined })));
  b.add(new THREE.CylinderGeometry(15.4, 15.4, 0.6, 40).translate(0, 9, 0), conc);
  // 몸통: 아래가 굵고 위로 가늘어지는 콘크리트 기둥
  b.add(lathe([[0, 6.4], [9, 6], [40, 5.1], [100, 4.4], [104, 4.4]], 32), conc);
  // 전망대 머리: 아래 깔때기 → 유리 띠 두 층 → 뚜껑 → 작은 원통
  b.add(lathe([[104, 4.4], [111, 11.2]], 40), conc);
  b.add(lathe([[111, 11.4], [118, 11.6]], 48), glass);
  b.add(lathe([[118, 11.9], [119.4, 11.9]], 48), conc);
  b.add(lathe([[119.4, 11.4], [125.5, 11.2]], 48), glass);
  b.add(lathe([[125.5, 11.6], [127.5, 10.6], [129, 7]], 48), conc);
  b.add(lathe([[129, 6.2], [138, 5.6], [139, 3.2]], 32), conc);
  // 안테나 (흰 철탑, 위로 가늘어짐 + 고리 셋)
  b.add(lathe([[139, 2.6], [175, 1.9], [205, 1.2], [236.7, 0.25]], 12), kit.M("#f2f2f0", undefined, { roughness: 0.5 }));
  for (const [yy, r] of [[150, 3.6], [172, 3.0], [192, 2.4]] as [number, number][]) b.add(new THREE.CylinderGeometry(r, r, 1.2, 16).translate(0, yy, 0), kit.M("#d9d9d6"));
  const red = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), new THREE.MeshStandardMaterial({ color: "#ff3b30", emissive: new THREE.Color("#ff3b30"), emissiveIntensity: 2 }));
  red.position.y = 236.9;
  g.add(red);
  b.build(g);
  // 밤: 몸통을 물들이는 빛 (서울 하늘 미세먼지 알림 색처럼 천천히 바뀜)
  let lights: THREE.SpotLight[] = [];
  if (night) {
    lights = [0, 1, 2, 3].map((i) => {
      const l = new THREE.SpotLight("#7fb8ff", 2400, 260, 0.32, 0.8, 1.2);
      const a = (i / 4) * Math.PI * 2;
      l.position.set(Math.cos(a) * 22, 10, Math.sin(a) * 22);
      l.target.position.set(0, 120, 0);
      g.add(l, l.target);
      return l;
    });
  }
  const cols = [new THREE.Color("#7fb8ff"), new THREE.Color("#ff8fb1"), new THREE.Color("#9bffb0"), new THREE.Color("#ffd27f")];
  return {
    group: g,
    hill: true,
    walk: [[-18, 10, 18, 18, 0.3], [-18, -18, -10, 18, 0.3], [10, -18, 18, 18, 0.3]],
    keep: [22, 22],
    update: (t) => {
      (red.material as THREE.MeshStandardMaterial).emissiveIntensity = Math.sin(t * 3) > 0 ? 2.5 : 0.3;
      if (lights.length) {
        const k = (t / 6) % cols.length, i = Math.floor(k), f = k - i;
        const c = cols[i].clone().lerp(cols[(i + 1) % cols.length], f);
        lights.forEach((l) => l.color.copy(c));
      }
    },
  };
}

// ───────────────── 롯데월드타워 (555m) ─────────────────
function lotte(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const gT = glassTex({ glass: "#eef4f8", glass2: "#c4d4e0", mullion: "#ffffff", floors: 6, cols: 10, lit: night ? "#fff1d0" : undefined });
  const glass = kit.M("#ffffff", gT, { roughness: 0.18, metalness: 0.05, ...(night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: gT, emissiveIntensity: 0.45 } : {}) });
  const H = 555, Hb = 452;
  const prof = (t: number): [number, number, number] => {
    const s = 36 * (1 - 0.36 * Math.pow(t, 1.6) - 0.6 * Math.pow(t, 7));
    return [s, s, s * 0.42];
  };
  // 몸통 (0~452m): 위로 오목하게 가늘어지는 둥근 네모, 네 면 가운데 세로 홈
  const body = loft(0, Hb, 48, (t) => prof((t * Hb) / H), 26, 26, 0.9, false);
  b.add(body, glass);
  // 꼭대기 랜턴 (452~555m): 성긴 격자
  const lanT = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d")!;
    x.strokeStyle = "#ffffff";
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(128, 128);
    x.moveTo(128, 0);
    x.lineTo(0, 128);
    x.moveTo(0, 64);
    x.lineTo(128, 64);
    x.stroke();
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  })();
  const lanM = new THREE.MeshStandardMaterial({ color: "#e9eef1", alphaMap: lanT, transparent: true, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.3, emissive: night ? new THREE.Color("#ffffff") : new THREE.Color(0), emissiveIntensity: night ? 1.2 : 0 });
  const lan = new THREE.Mesh(loft(Hb, H, 16, (t) => {
    const [s] = prof((Hb + t * (H - Hb)) / H);
    const k = Math.max(0.4, s);
    return [k, k, k * 0.42];
  }, 12, 12, 0.6, false), lanM);
  g.add(lan);
  // 저층부: 롯데월드몰 (물결 지붕의 낮은 건물들)
  const mallT = glassTex({ glass: "#d8d2c6", glass2: "#c4bcae", mullion: "#8e877b", floors: 2, cols: 8, lit: night ? "#ffd99a" : undefined });
  const mall = kit.M("#ffffff", mallT, { roughness: 0.6 });
  b.box(150, 26, 54, mall, 18, 0, 66, 0, [10, 1.4]);
  b.box(60, 40, 50, mall, -72, 0, 40, 0, [4, 2]);
  b.box(60, 30, 44, mall, 92, 0, -8, 0, [4, 1.6]);
  b.box(240, 0.2, 160, kit.M("#d8d2c6", undefined, { roughness: 1 }), 10, 0, 20);
  b.build(g);
  return { group: g, walk: [[-40, 36, 80, 38, 0.2]], keep: [110, 90] };
}

// ───────────────── 63빌딩 (금빛 유리, 위로 갈수록 좁아짐) ─────────────────
function sixtythree(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const gT = glassTex({ glass: "#f0d58e", glass2: "#c29a52", mullion: "#9c7a3e", floors: 8, cols: 12, lit: night ? "#fff0c0" : undefined });
  const gold = kit.M("#ffffff", gT, { roughness: 0.2, metalness: 0.15, ...(night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: gT, emissiveIntensity: 0.35 } : {}) });
  // 평면: 앞뒤로 긴 육각 (양끝이 비스듬)
  const hex = (hx: number, hz: number, cut: number) => {
    const s = new THREE.Shape();
    s.moveTo(-hx + cut, -hz);
    s.lineTo(hx - cut, -hz);
    s.lineTo(hx, 0);
    s.lineTo(hx - cut, hz);
    s.lineTo(-hx + cut, hz);
    s.lineTo(-hx, 0);
    s.lineTo(-hx + cut, -hz);
    return s;
  };
  const tier = (hx: number, hz: number, cut: number, y0: number, y1: number) => {
    const eg = new THREE.ExtrudeGeometry(hex(hx, hz, cut), { depth: y1 - y0, bevelEnabled: false });
    eg.rotateX(-Math.PI / 2);
    eg.translate(0, y0, 0);
    scaleUV(eg, 1 / 22, 1 / 22);
    b.add(eg, gold);
  };
  tier(31, 15, 10, 0, 196);
  tier(28, 13.5, 9, 196, 214);
  tier(24, 12, 8, 214, 230);
  tier(18, 10, 6, 230, 244);
  b.add(new THREE.CylinderGeometry(0.4, 0.9, 12, 8).translate(0, 250, 0), kit.M("#bdbdbd"));
  // 저층부 (63스퀘어: 아쿠아리움·전시장)
  b.box(92, 14, 46, kit.M("#ffffff", glassTex({ glass: "#5d5a52", glass2: "#3e3b35", mullion: "#c7b48b", floors: 2, cols: 10, lit: night ? "#ffd99a" : undefined })), 6, 0, 34, 0, [5, 1]);
  b.box(130, 0.2, 110, kit.M("#d3cdc0", undefined, { roughness: 1 }), 0, 0, 20);
  b.build(g);
  return { group: g, walk: [[-50, 58, 50, 70, 0.2]], keep: [66, 62], path: 14 };
}

// ───────────────── 평화의 문 (올림픽공원) ─────────────────
function peacegate(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  // 날개 아래 단청빛 그림 (사신도를 닮은 오방색 무늬)
  const paintT = (() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const x = c.getContext("2d")!;
    const cols = ["#1f5fae", "#d6402f", "#f2c230", "#2f8f5b", "#f4efe2"];
    x.fillStyle = "#1d3f73";
    x.fillRect(0, 0, 512, 256);
    const r = rng(9);
    for (let i = 0; i < 90; i++) {
      x.strokeStyle = cols[i % cols.length];
      x.lineWidth = 4 + r() * 10;
      x.beginPath();
      const sx = r() * 512, sy = r() * 256;
      x.moveTo(sx, sy);
      x.bezierCurveTo(sx + r() * 120 - 60, sy + r() * 80 - 40, sx + r() * 160 - 80, sy + r() * 80 - 40, sx + r() * 200 - 100, sy + r() * 60 - 30);
      x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const paint = kit.M("#ffffff", paintT, { roughness: 0.6, side: THREE.DoubleSide });
  const conc = kit.M("#d9d2c4", undefined, { roughness: 0.85 });
  const topM = kit.M("#8f9aa3", undefined, { roughness: 0.5, metalness: 0.2 });
  // 광장
  b.box(110, 0.15, 90, kit.M("#cfc6b6", undefined, { roughness: 1 }), 0, 0, 8);
  // 가운데 네 기둥 (2개씩 두 무리)
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) b.box(4.2, 17, 5.5, conc, sx * 6.4, 0, sz * 6);
  // 두 날개: 가운데에서 바깥으로 들리는 판 (윗면 회색, 아랫면 그림)
  for (const sx of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    const n = 10;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push(V(sx * (2 + t * 30), 17 + t * t * 8.5, 0));
    }
    for (let i = 0; i < n; i++) {
      const p0 = pts[i], p1 = pts[i + 1];
      const w = 22 + (i / n) * 8;
      b.add(beam(p0, p1, w, 2.2), topM);
      b.add(beam(p0, p1, w - 0.4, 0.2, -0.25), paint);
      b.add(beam(p0.clone().setZ(w / 2 + 0.05), p1.clone().setZ(w / 2 + 0.05), 0.1, 2.0, 0.1), paint);
    }
  }
  // 가운데 보 + 오륜 (다섯 고리)
  b.box(16, 2.4, 6, conc, 0, 14.6, 0);
  const ringCols = ["#2a6fd6", "#f2c230", "#1d1d1d", "#2f9d58", "#e3352f"];
  ringCols.forEach((c, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.14, 8, 24), new THREE.MeshStandardMaterial({ color: c, emissive: night ? new THREE.Color(c) : new THREE.Color(0), emissiveIntensity: 0.6 }));
    m.position.set(-2.2 + (i % 3) * 2.2 + (i >= 3 ? 1.1 : 0), i >= 3 ? 12.8 : 13.6, 3.1);
    g.add(m);
  });
  // 앞 '꺼지지 않는 불' 받침
  b.add(lathe([[0, 1.6], [1.2, 1.3], [1.6, 0.9], [1.65, 0.01]], 16).translate(0, 0, 24), conc);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.8, 10), new THREE.MeshStandardMaterial({ color: "#ff9a2e", emissive: new THREE.Color("#ff7a1a"), emissiveIntensity: 2 }));
  flame.position.set(0, 2.6, 24);
  g.add(flame);
  b.build(g);
  addLights(g, night, [[-14, 0.4, 10, -14, 20, 0], [14, 0.4, 10, 14, 20, 0]], "#ffe1b0", 1.4);
  return { group: g, walk: [[-40, 8, 40, 46, 0.15]], path: 12, update: (t) => flame.scale.set(1, 0.85 + 0.2 * Math.sin(t * 11), 1) };
}

// ───────────────── DDP (동대문디자인플라자) ─────────────────
function ddp(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const panelT = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d")!;
    const r = rng(21);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 16; i++) {
        const l = 196 + r() * 30;
        x.fillStyle = night ? (r() < 0.22 ? "#fff2cf" : `rgb(${l * 0.35},${l * 0.36},${l * 0.4})`) : `rgb(${l},${l + 2},${l + 6})`;
        x.fillRect(i * 16, j * 32, 15, 31);
      }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  })();
  const alu = kit.M("#ffffff", panelT, { roughness: 0.32, metalness: 0.55, ...(night ? { emissive: new THREE.Color("#ffe9c4"), emissiveMap: panelT, emissiveIntensity: 0.55 } : {}) });
  const grass = kit.M("#6fae4f", undefined, { roughness: 1 });
  // 평면: 콩팥처럼 휜 긴 덩어리 하나 (약 230×110m) — 모서리를 크게 둥글려 뽑음
  const plan = new THREE.Shape();
  const P: [number, number][] = [[-112, 10], [-100, 46], [-60, 58], [-10, 50], [30, 34], [70, 44], [108, 30], [116, -6], [96, -40], [40, -50], [-20, -36], [-70, -48], [-106, -30]];
  plan.moveTo(...P[0]);
  plan.splineThru([...P.slice(1), P[0]].map(([x, y]) => new THREE.Vector2(x, y)));
  const bev = 9;
  const body = new THREE.ExtrudeGeometry(plan, { depth: 14, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 8, curveSegments: 60 });
  body.rotateX(-Math.PI / 2);
  body.translate(0, bev - 0.5, 0);
  // 높이를 물결처럼: 서쪽(왼쪽)이 높고 동쪽으로 낮아짐
  const bp = body.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i);
    if (y > 2) bp.setY(i, y * (1.12 - 0.42 * ((x + 112) / 228)) + 2 * Math.sin(x / 30));
  }
  body.computeVertexNormals();
  scaleUV(body, 1 / 8, 1 / 8);
  b.add(body, alu);
  // 동쪽 지붕 공원 (풀 덮인 완만한 언덕)
  const park = new THREE.SphereGeometry(1, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  park.scale(36, 4, 24);
  park.translate(72, 21, 6);
  b.add(park, grass);
  // 광장 바닥
  b.box(248, 0.15, 144, kit.M("#cdc8c0", undefined, { roughness: 1 }), 0, 0, 4);
  b.build(g);
  return { group: g, walk: [[-90, 62, 90, 70, 0.15], [-120, -60, -116, 60, 0.15]], keep: [124, 72], path: 0 };
}


// ═════════════════ 민가·거리·한강 (2차) ═════════════════

function ctex(w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void, repeat = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** b에 그린 것을 (x, y, z)·ry 자리에 */
function placed(g: THREE.Group, fn: (b: Batch) => void, x: number, y: number, z: number, ry = 0) {
  const b = new Batch();
  fn(b);
  const t = new THREE.Group();
  b.build(t);
  t.position.set(x, y, z);
  t.rotation.y = ry;
  g.add(t);
  return t;
}

/** 민가 재질: 회벽·나무 기둥·창호지 창, 단청 없는 서까래 */
function houseMats(kit: Kit, night: boolean) {
  const wallT = windowTex({ bg: "#efe8da", frame: "#6b4a2e", win: "#e9dcbd", lit: night ? "#ffcf8a" : undefined, cols: 2, rows: 1, ww: 0.4, wh: 0.46, seed: 8 });
  return {
    wall: kit.M("#ffffff", wallT, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: wallT, emissiveIntensity: 0.35 } : {}),
    wood: kit.M("#77512f", undefined, { roughness: 0.8 }),
    soffit: kit.M("#8c6845", undefined, { roughness: 0.9 }),
    rim: kit.M("#34373b"),
    // 꽃담: 붉은 벽돌 위 회색 무늬, 아래는 돌
    flower: kit.M("#ffffff", ctex(256, 128, (x, w, h) => {
      x.fillStyle = "#8f8a80";
      x.fillRect(0, 0, w, h);
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 5; c++) {
          x.fillStyle = r % 2 ? "#c4bdb1" : "#d6d0c4";
          x.beginPath();
          x.ellipse(c * 52 + 26 + (r % 2) * 20, r * 22 + 14, 22, 9, 0, 0, Math.PI * 2);
          x.fill();
        }
      x.fillStyle = "#9b4a36";
      x.fillRect(0, 66, w, 50);
      x.strokeStyle = "#d9d2c6";
      x.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        x.strokeRect(i * 32 + 6, 74, 20, 34);
        x.beginPath();
        x.moveTo(i * 32 + 6, 91);
        x.lineTo(i * 32 + 26, 91);
        x.stroke();
      }
      x.fillStyle = "#e9e2d4";
      x.fillRect(0, 116, w, 12);
    })),
    // 막돌 담
    rubble: kit.M("#ffffff", ctex(256, 128, (x, w, h) => {
      x.fillStyle = "#cfc8bb";
      x.fillRect(0, 0, w, h);
      const r = rng(31);
      for (let i = 0; i < 70; i++) {
        const l = 110 + r() * 60;
        x.fillStyle = `rgb(${l},${l - 4},${l - 10})`;
        x.beginPath();
        x.ellipse(r() * w, r() * h, 8 + r() * 10, 6 + r() * 6, r() * 3, 0, Math.PI * 2);
        x.fill();
      }
    })),
  };
}
type HM = ReturnType<typeof houseMats>;

/** 한옥 한 채 (가운데 원점, 앞 = +z): 기단 · 회벽 몸채 · 나무 기둥 · 툇마루 · 기와지붕 */
function hanokHouse(kit: Kit, hm: HM, b: Batch, w: number, d: number, h = 2.7, type: RoofOpt["type"] = "hipgable", x = 0, z = 0, y = 0) {
  b.box(w + 1.2, 0.55, d + 1.2, kit.m.granite, x, y, z, 0, [w / 3, 0.4]);
  b.box(w, h, d, hm.wall, x, y + 0.55, z, 0, [Math.max(1, Math.round(w / 2.6)), 1]);
  const n = Math.max(2, Math.round(w / 2.4));
  for (let i = 0; i <= n; i++) b.box(0.24, h, 0.24, hm.wood, x - w / 2 + (i * w) / n, y + 0.55, z + d / 2 + 0.05);
  b.box(w, 0.14, 0.9, hm.wood, x, y + 0.95, z + d / 2 + 0.5);
  const r: RoofOpt = { A: w / 2 + 1.25, B: d / 2 + 1.25, L: (w / 2) * 0.66, H: 2.3 + d * 0.14, type, vg: 0.55, lift: 0.5, flare: 0.3, t: 0.28, rw: 0.3, soffit: hm.soffit, rim: hm.rim };
  roof(kit, b, r, [x, eaveY(r, d / 2, y + 0.55 + h), z]);
}

/** ㄱ자 한옥 (몸채 + 꺾인 날개) */
function hanokL(kit: Kit, hm: HM, g: THREE.Group, x: number, y: number, z: number, ry: number, w = 11, d = 5) {
  placed(g, (b) => {
    hanokHouse(kit, hm, b, w, d, 2.7, "hipgable", 0, 0);
  }, x, y, z, ry);
  const wx = x + Math.cos(ry) * (w / 2 - d / 2), wz = z - Math.sin(ry) * (w / 2 - d / 2);
  placed(g, (b) => hanokHouse(kit, hm, b, 7, d, 2.6, "gable", 0, 0), wx + Math.sin(ry) * 5.6, y, wz + Math.cos(ry) * 5.6, ry + Math.PI / 2);
}

function jars(kit: Kit, b: Batch, x: number, z: number, n: number, y = 0) {
  const m = kit.M("#4b2c1c", undefined, { roughness: 0.35 });
  const r = rng(Math.round(x * 13 + z * 7));
  b.box(Math.sqrt(n) * 1.3 + 0.8, 0.45, Math.sqrt(n) * 1.3 + 0.8, kit.m.granite, x, y, z);
  for (let i = 0; i < n; i++) {
    const s = 0.7 + r() * 0.5;
    const jg = lathe([[0, 0.25 * s], [0.45 * s, 0.5 * s], [0.85 * s, 0.32 * s], [0.95 * s, 0.33 * s], [1.0 * s, 0.01]], 12);
    jg.translate(x + ((i % 3) - 1) * 1.1, y + 0.45, z + (Math.floor(i / 3) - 1) * 1.1);
    b.add(jg, m);
  }
}

// ───────────────── 남산골 한옥마을 ─────────────────
function namsangol(night: boolean): DioModel {
  const kit = makeKit(night);
  const hm = houseMats(kit, night);
  const g = new THREE.Group();
  const b = new Batch();
  b.box(92, 0.08, 78, kit.M("#d9c8a6", undefined, { roughness: 1 }), 0, 0, 0);
  // 다섯 집: 몸채(ㄱ자) + 막돌 담 + 대문채
  const homes: [number, number, number][] = [[-30, -20, 0], [0, -24, 0], [30, -18, 0], [-30, 12, 0.0], [30, 14, Math.PI]];
  for (const [x, z, ry] of homes) {
    hanokL(kit, hm, g, x, 0, z, ry);
    const wx = 13, wz = 10;
    const wall = (ax: number, az: number, bx: number, bz: number) => tiledWall(kit, b, V(ax, 0, az), V(bx, 0, bz), 1.9, 0.5, hm.rubble);
    const f = ry ? -1 : 1;
    wall(x - wx, z - wz * f, x + wx, z - wz * f);
    wall(x - wx, z - wz * f, x - wx, z + (wz + 4) * f);
    wall(x + wx, z - wz * f, x + wx, z + (wz + 4) * f);
    wall(x - wx, z + (wz + 4) * f, x - 2.5, z + (wz + 4) * f);
    wall(x + 2.5, z + (wz + 4) * f, x + wx, z + (wz + 4) * f);
    placed(g, (bb) => hanokHouse(kit, hm, bb, 4.6, 3, 2.2, "gable"), x, 0, z + (wz + 4) * f, ry);
    jars(kit, b, x + 8 * f, z - 6 * f, 9);
  }
  // 연못 + 천우각 (정자)
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 40).scale(13, 8, 1).rotateX(-Math.PI / 2).translate(0, 0.12, 22), water(night));
  g.add(pond);
  b.add(new THREE.TorusGeometry(1, 0.06, 6, 40).scale(13.2, 8.2, 6).rotateX(-Math.PI / 2).translate(0, 0.1, 22), kit.m.granite);
  b.box(6, 1, 6, kit.m.granite, -3, 0, 13);
  const pxs = [-5.2, -0.8], pzs = [10.8, 15.2];
  hall(kit, b, { xs: pxs, zs: pzs, y: 1, colH: 3, colR: 0.2, front: "open", back: "open", sides: "open", bracketH: 0.4 });
  const pr: RoofOpt = { A: 3.6, B: 3.6, L: 0.9, H: 2.6, type: "hipgable", vg: 0.6, lift: 0.7, flare: 0.4, t: 0.3, rw: 0.3 };
  roof(kit, b, pr, [-3, eaveY(pr, 2.2, 4.4), 13]);
  b.build(g);
  addLights(g, night, [[-30, 0.3, -6, -30, 4, -20], [0, 0.3, -10, 0, 4, -24], [30, 0.3, -4, 30, 4, -18], [-3, 0.3, 18, -3, 4, 13]], "#ffc98a", 0.5);
  return { group: g, walk: [[-40, -4, 40, 2, 0.08], [-12, 2, 12, 12, 0.08], [-4, -14, 4, -4, 0.08]], path: 6, noTree: (x, z) => Math.hypot(x / 13, (z - 22) / 8) < 1.15 };
}

// ───────────────── 북촌 한옥마을 (비탈 골목) ─────────────────
function bukchon(night: boolean): DioModel {
  const kit = makeKit(night);
  const hm = houseMats(kit, night);
  const g = new THREE.Group();
  const b = new Batch();
  // 비탈: 앞(+z)에서 뒤(-z)로 계단식 단, 가운데 골목은 경사로
  const rows = [26, 14, 2, -10, -22, -34];
  const step = 2.1;
  const lvl = (z: number) => {
    let i = 0;
    while (i < rows.length - 1 && z < rows[i] - 6) i++;
    return i * step;
  };
  const alleyY = (z: number) => Math.max(0, Math.min((rows.length - 1) * step, ((rows[0] + 6 - z) / (rows[0] - rows[rows.length - 1] + 12)) * (rows.length - 1) * step * 1.1));
  const ground = (x: number, z: number) => (Math.abs(z) > 42 || Math.abs(x) > 44 ? 0 : Math.abs(x) < 3 ? alleyY(z) : lvl(z));
  rows.forEach((rz, i) => {
    if (i === 0) return;
    for (const sx of [-1, 1]) b.box(40, i * step, 12, kit.m.granite, sx * 23, 0, rz, 0, [12, (i * step) / 2]);
  });
  // 골목 (경사로 + 돌 포장)
  const zA = rows[0] + 6, zB = rows[rows.length - 1] - 6;
  const ramp = new THREE.BoxGeometry(6, 0.3, Math.hypot(zA - zB, alleyY(zB)));
  ramp.rotateX(Math.atan2(alleyY(zB), zA - zB));
  ramp.translate(0, alleyY(zB) / 2, (zA + zB) / 2);
  b.add(scaleUV(ramp, 1, 8), kit.M("#ffffff", ctex(128, 128, (x, w, h) => {
    x.fillStyle = "#8b8781";
    x.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) {
      x.fillStyle = (r + c) % 3 ? "#a9a49c" : "#9d988f";
      x.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14);
    }
  }), { roughness: 1 }));
  // 골목 양옆: 꽃담 + 한옥 (지붕이 겹겹이 보이게)
  const r = rng(5);
  rows.forEach((rz, i) => {
    const y = i * step;
    for (const sx of [-1, 1]) {
      tiledWall(kit, b, V(sx * 3.4, y, rz + 5.5), V(sx * 3.4, y, rz - 5.5), 2.0, 0.45, hm.flower);
      let x0 = 4.5;
      while (x0 < 40) {
        const w = 8 + r() * 5;
        const cx = sx * (x0 + w / 2);
        placed(g, (bb) => hanokHouse(kit, hm, bb, w, 5.2, 2.6, r() < 0.6 ? "hipgable" : "gable"), cx, y, rz - 2.2, 0);
        if (r() < 0.6) placed(g, (bb) => hanokHouse(kit, hm, bb, 5.4, 3.8, 2.4, "gable"), cx + sx * (w / 2 - 2.4), y, rz + 2.6, Math.PI / 2);
        x0 += w + 1.6;
      }
    }
  });
  b.build(g);
  return {
    group: g,
    ground,
    keep: [44, 42],
    walk: [[-2, rows[rows.length - 1] - 4, 2, rows[0] + 6, 0.15]],
    path: 6,
  };
}

// ───────────────── 인왕산 (화강암 봉우리 + 한양도성) ─────────────────
function inwangsan(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const S = 60;
  const A = new THREE.Vector2(-50, 46), P = new THREE.Vector2(12, -26);
  const AP = P.clone().sub(A), L2 = AP.lengthSq();
  const nz = (x: number, z: number) => Math.sin(x * 0.21) * Math.cos(z * 0.17) * 1.6 + Math.sin((x + z) * 0.09) * 2.2;
  const height = (x: number, z: number) => {
    const q = new THREE.Vector2(x, z).sub(A);
    const t = Math.max(0, Math.min(1, q.dot(AP) / L2));
    const d = q.clone().sub(AP.clone().multiplyScalar(t)).length();
    const hl = 6 + 42 * Math.pow(t, 1.4);
    const peak = 10 * Math.exp(-((x - P.x) ** 2 + (z - P.y) ** 2) / 70);
    const edge = Math.min(1, Math.max(0, (S - Math.max(Math.abs(x), Math.abs(z))) / 10));
    return Math.max(0, (hl * Math.exp(-((d / 26) ** 2)) + peak + nz(x, z) * (0.4 + t)) * edge);
  };
  // 땅: 높고 가파른 곳은 화강암, 나머지는 숲 흙빛
  const geo = new THREE.PlaneGeometry(S * 2, S * 2, 110, 110);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const cols: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = height(x, z);
    pos.setY(i, h);
    const sl = Math.hypot(height(x + 1, z) - h, height(x, z + 1) - h);
    const rock = Math.min(1, Math.max(0, (sl - 1.1) * 1.2 + (h > 47 ? 0.7 : 0)));
    const c = new THREE.Color(night ? "#2c4530" : "#4f7d3a").lerp(new THREE.Color(night ? "#6a6760" : "#a8a193"), rock);
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  land.receiveShadow = land.castShadow = true;
  g.add(land);
  // 큰 바위 (치마바위·꼭대기 바위)
  const rockM = kit.M("#b9b2a4", undefined, { roughness: 0.95, flatShading: true });
  const rr = rng(77);
  for (let i = 0; i < 26; i++) {
    const t = 0.55 + rr() * 0.45;
    const x = A.x + AP.x * t + (rr() - 0.5) * 22, z = A.y + AP.y * t + (rr() - 0.5) * 22;
    const s = 1.5 + rr() * 4.5 * t;
    const rg = new THREE.DodecahedronGeometry(1, 1);
    rg.scale(s * (1 + rr()), s * 0.8, s);
    rg.rotateY(rr() * 3);
    rg.translate(x, height(x, z) + s * 0.2, z);
    b.add(rg, rockM);
  }
  // 꼭대기 바위 무더기 (넓적한 화강암 덩이 여럿)
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, rr2 = i ? 4.5 : 0;
    const x = P.x + Math.cos(a) * rr2, z = P.y + Math.sin(a) * rr2;
    const big = new THREE.DodecahedronGeometry(1, 1);
    big.scale(4 + (i % 3), 2.4 + (i % 2), 3.5);
    big.rotateY(a);
    big.translate(x, height(x, z) + 0.6, z);
    b.add(big, rockM);
  }
  // 한양도성: 능선을 따라 굽이치는 흰 화강암 성벽 + 여장
  const wall = kit.M(night ? "#d8d4ca" : "#f2eee4", undefined, { roughness: 0.9, ...(night ? { emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 0.25 } : {}) });
  const line: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = 0.02 + (i / 40) * 0.9;
    const x = A.x + AP.x * t + Math.sin(t * 9) * 4 - 6, z = A.y + AP.y * t + Math.cos(t * 7) * 3 - 3;
    line.push(V(x, height(x, z), z));
  }
  for (let i = 0; i + 1 < line.length; i++) {
    const p0 = line[i], p1 = line[i + 1];
    b.add(beam(p0.clone().setY(p0.y - 1.5), p1.clone().setY(p1.y - 1.5), 2.6, 4.6), wall);
    // 여장: 바깥쪽 가장자리에 띄엄띄엄
    const dir = p1.clone().sub(p0).setY(0).normalize();
    const side = V(-dir.z, 0, dir.x).multiplyScalar(1.05);
    const mid = p0.clone().lerp(p1, 0.5);
    b.add(beam(p0.clone().add(side).setY(p0.y + 3.1), mid.clone().add(side).setY(mid.y + 3.1), 0.5, 1.1), wall);
  }
  // 성벽 옆 탐방로 (돌계단 길)
  const path = kit.M("#cdbf9f", undefined, { roughness: 1 });
  for (let i = 0; i + 1 < line.length; i++) {
    const o = V(2.6, 0, 1.5);
    const p0 = line[i].clone().add(o), p1 = line[i + 1].clone().add(o);
    p0.y = height(p0.x, p0.z);
    p1.y = height(p1.x, p1.z);
    b.add(beam(p0, p1, 1.8, 0.3, -0.1), path);
  }
  b.build(g);
  const near = (x: number, z: number) => line.some((p) => Math.hypot(p.x - x, p.z - z) < 5);
  return {
    group: g,
    ground: height,
    forest: true,
    keep: [S - 2, S - 2],
    noTree: (x, z) => near(x, z) || height(x, z) > 46,
    walk: line.slice(0, -1).map((p, i) => [Math.min(p.x, line[i + 1].x) + 2, Math.min(p.z, line[i + 1].z) + 1, Math.max(p.x, line[i + 1].x) + 3, Math.max(p.z, line[i + 1].z) + 2, 0.3] as [number, number, number, number, number]).filter((_, i) => i % 3 === 0),
  };
}

// ───────────────── 반포대교 달빛무지개분수 + 잠수교 ─────────────────
function rainbowFountain(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const ZB = 24, ZF = -52; // 앞 둔치 끝 · 건너편 둔치
  const river = new THREE.Mesh(new THREE.PlaneGeometry(200, ZB - ZF).rotateX(-Math.PI / 2).translate(0, 0.15, (ZB + ZF) / 2), water(night));
  g.add(river);
  // 반포 한강공원 둔치: 잔디 계단 + 강변길
  b.box(200, 0.2, 5, kit.M("#cfc8bb", undefined, { roughness: 1 }), 0, 0, ZB + 2.5);
  for (let i = 0; i < 4; i++) b.box(200, 0.45 * (i + 1), 1.4, kit.m.granite, 0, 0, ZB - 0.7 + i * 0.01 - i * 0.0, 0, [60, 0.3]);
  // 다리: 위 반포대교(높이 15m) · 아래 잠수교(물 위 4m), 강을 가로질러 z 방향
  const conc = kit.M("#c9c6bf", undefined, { roughness: 0.8 });
  const len = 140, zc = -14;
  b.box(25, 2.4, len, conc, 0, 15, zc);
  b.box(25.6, 1.1, len, kit.M("#8e9aa3"), 0, 17.4, zc);
  b.box(18, 1.4, len, conc, 0, 3.4, zc);
  for (let z = zc - len / 2 + 8; z < zc + len / 2; z += 18) {
    for (const sx of [-1, 1]) b.box(3.2, 15, 4.5, conc, sx * 7, 0, z);
    b.box(17, 1.6, 4, conc, 0, 13.4, z);
  }
  // 난간 가로등
  for (let z = zc - len / 2 + 4; z < zc + len / 2; z += 9)
    for (const sx of [-1, 1]) {
      b.box(0.18, 5, 0.18, kit.M("#3a3f46"), sx * 12.2, 18.5, z);
    }
  b.build(g);
  // 분수: 다리 양옆에서 강으로 쏟아지는 물줄기 (밤엔 무지개빛)
  const hues = night ? [0, 0.08, 0.16, 0.33, 0.55, 0.72, 0.83] : [0.55];
  const mats = hues.map((h) => new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(h, night ? 0.9 : 0.25, night ? 0.6 : 0.92), emissive: night ? new THREE.Color().setHSL(h, 1, 0.5) : new THREE.Color(0), emissiveIntensity: night ? 1.1 : 0, transparent: true, opacity: night ? 0.75 : 0.55, roughness: 0.1, depthWrite: false }));
  const jets: THREE.Mesh[] = [];
  let k = 0;
  for (let z = zc - len / 2 + 3; z < zc + len / 2 - 3; z += 3.2)
    for (const sx of [-1, 1]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        pts.push(V(sx * (12.8 + t * 26), 16 + 7 * Math.sin(t * Math.PI * 0.62) - t * t * 18, z));
      }
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.22, 5), mats[k++ % mats.length]);
      jets.push(tube);
      g.add(tube);
    }
  const mist = new THREE.Mesh(new THREE.BoxGeometry(60, 4, len).translate(0, 2, zc), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.08, depthWrite: false }));
  g.add(mist);
  addLights(g, night, [[-10, 1, zc + 30, -10, 14, zc + 20], [10, 1, zc + 30, 10, 14, zc + 20], [-10, 1, zc - 20, -10, 14, zc - 30], [10, 1, zc - 20, 10, 14, zc - 30]], "#b48cff", 1.6);
  return {
    group: g,
    keep: [56, 56],
    clip: true,
    noTree: (_x, z) => z < ZB + 5,
    walk: [[-80, ZB + 0.8, 80, ZB + 4.6, 0.2], [-8, zc - 60, 8, zc + 34, 4.8]],
    path: 0,
    update: (t) => {
      jets.forEach((j, i) => j.scale.set(0.9 + 0.12 * Math.sin(t * 2 + i * 0.4), 1, 1));
      if (night) mats.forEach((m, i) => m.emissive.setHSL((hues[i] + t * 0.05) % 1, 1, 0.5));
    },
  };
}

// ───────────────── 뚝섬 자벌레 ─────────────────
function jabeolle(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const ZR = -26;
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(220, 60).rotateX(-Math.PI / 2).translate(0, 0.15, ZR - 30), water(night)));
  b.box(220, 0.25, 8, kit.M("#cfc8bb", undefined, { roughness: 1 }), 0, 0, ZR + 4);
  // 7호선 고가 (뚝섬유원지역)
  const conc = kit.M("#d2cfc8", undefined, { roughness: 0.8 });
  b.box(220, 2.2, 11, conc, 0, 12, 42);
  for (let x = -100; x <= 100; x += 20) b.box(3.5, 12, 6, conc, x, 0, 42);
  b.box(60, 7, 14, kit.M("#ffffff", glassTex({ glass: "#7f99a8", glass2: "#5d7684", mullion: "#e8e6df", floors: 2, cols: 12, lit: night ? "#ffe0a8" : undefined })), -40, 14.2, 42, 0, [4, 1]);
  // 자벌레: 역에서 한강으로 기어 내려오는 긴 원통 (길이 약 240m → 줄여 140m)
  const curve = new THREE.CatmullRomCurve3([V(-36, 18, 34), V(-20, 17, 22), V(0, 15, 12), V(18, 13, 2), V(34, 11, -8), V(46, 8, -16)]);
  const skinT = ctex(256, 64, (x, w, h) => {
    x.fillStyle = "#e9ecee";
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      x.fillStyle = "#b9c3ca";
      x.fillRect(i * 16, 0, 2, h);
    }
    x.fillStyle = night ? "#ffe2a8" : "#5e7a8c";
    x.fillRect(0, 26, w, 14);
  });
  const skin = kit.M("#ffffff", skinT, { roughness: 0.4, metalness: 0.2, ...(night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: skinT, emissiveIntensity: 0.6 } : {}) });
  const tube = new THREE.TubeGeometry(curve, 80, 5.2, 20, false);
  scaleUV(tube, 10, 1);
  b.add(tube, skin);
  // 꼬리 끝 (전망 유리창)
  const tail = new THREE.SphereGeometry(5.2, 16, 12);
  tail.translate(46, 8, -16);
  b.add(tail, kit.M("#7d97a6", undefined, { roughness: 0.15, metalness: 0.3 }));
  // 받침 기둥 (굽은 V자)
  for (let i = 1; i < 6; i++) {
    const p = curve.getPoint(i / 6);
    for (const s of [-1, 1]) b.add(beam(V(p.x + s * 3, 0, p.z - s * 1.5), V(p.x + s * 1.2, p.y - 4, p.z - s * 0.5), 1.4, 1.4), conc);
  }
  // 꼬리 아래 나선 계단
  b.add(new THREE.CylinderGeometry(3, 3, 8, 16, 1, true).translate(46, 0, -16), kit.M("#d9dcdf", undefined, { side: THREE.DoubleSide }));
  b.build(g);
  return { group: g, keep: [50, 40], clip: true, noTree: (x, z) => z < ZR + 9 || (Math.abs(z - 42) < 8), walk: [[-90, ZR + 1, 90, ZR + 7, 0.25], [-30, -10, 40, 20, 0]], path: 0 };
}

// ───────────────── 서울달 (여의도공원 계류식 가스기구) ─────────────────
function seouldal(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  b.add(new THREE.CylinderGeometry(15, 15, 0.4, 48).translate(0, 0.2, 0), kit.M("#d6d2c9", undefined, { roughness: 1 }));
  b.add(new THREE.TorusGeometry(15, 0.12, 4, 64).rotateX(Math.PI / 2).translate(0, 1.1, 0), kit.M("#3a3f46"));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    b.box(0.1, 1.1, 0.1, kit.M("#3a3f46"), Math.cos(a) * 15, 0.4, Math.sin(a) * 15);
  }
  b.box(9, 3.6, 5, kit.M("#ffffff", glassTex({ glass: "#cfd9e0", glass2: "#aab9c4", mullion: "#ffffff", floors: 1, cols: 6, lit: night ? "#ffe6b0" : undefined })), 0, 0, 22);
  b.box(10, 0.3, 6, kit.M("#f0efe9"), 0, 3.6, 22);
  b.add(new THREE.CylinderGeometry(1.4, 1.8, 1.2, 16).translate(0, 0.6, 0), kit.M("#5f6670"));
  b.build(g);
  // 기구: 지름 22m, 달처럼 연한 빛과 옅은 무늬, 아래 고리 모양 곤돌라
  const moonT = ctex(512, 256, (x, w, h) => {
    x.fillStyle = "#f4efd9";
    x.fillRect(0, 0, w, h);
    const r = rng(12);
    for (let i = 0; i < 40; i++) {
      x.fillStyle = `rgba(190,180,150,${0.15 + r() * 0.25})`;
      x.beginPath();
      x.arc(r() * w, r() * h, 6 + r() * 26, 0, Math.PI * 2);
      x.fill();
    }
  });
  const bal = new THREE.Group();
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(11, 48, 32), new THREE.MeshStandardMaterial({ map: moonT, roughness: 0.75, emissive: night ? new THREE.Color("#ffe9a8") : new THREE.Color(0), emissiveMap: night ? moonT : null, emissiveIntensity: night ? 1.1 : 0 }));
  sphere.castShadow = true;
  bal.add(sphere);
  const net = new THREE.Mesh(new THREE.SphereGeometry(11.15, 24, 16), new THREE.MeshBasicMaterial({ color: "#c9c2a8", wireframe: true, transparent: true, opacity: 0.25 }));
  bal.add(net);
  const gon = new THREE.Mesh(new THREE.TorusGeometry(4.2, 1.0, 12, 40).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#f2f2f0", roughness: 0.4, emissive: night ? new THREE.Color("#ffd58a") : new THREE.Color(0), emissiveIntensity: 0.6 }));
  gon.position.y = -14.5;
  gon.castShadow = true;
  bal.add(gon);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const l = new THREE.Mesh(beam(V(Math.cos(a) * 4.2, -14, Math.sin(a) * 4.2), V(Math.cos(a) * 8, -7, Math.sin(a) * 8), 0.08, 0.08), new THREE.MeshStandardMaterial({ color: "#555" }));
    bal.add(l);
  }
  bal.position.y = 36;
  g.add(bal);
  const tether = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: "#444" }));
  g.add(tether);
  if (night) {
    const l = new THREE.PointLight("#ffe7a6", 600, 80, 1.6);
    bal.add(l);
  }
  const place = (t: number) => {
    bal.position.y = 36 + Math.sin(t * 0.35) * 2.5;
    tether.scale.y = bal.position.y - 15.5;
  };
  place(0);
  return { group: g, keep: [16, 26], noTree: (x, z) => Math.hypot(x, z) < 20 || Math.abs(x) < 6, walk: [[-14, 15.5, 14, 19, 0], [-4, 24, 4, 40, 0]], path: 8, update: (t) => place(t) };
}

// ───────────────── 롯데월드 매직아일랜드 (석촌호수) ─────────────────
function magicIsland(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(160, 120).rotateX(-Math.PI / 2).translate(0, 0.15, -6), water(night)));
  // 섬 + 돌 호안
  b.add(new THREE.CylinderGeometry(30, 31, 2.2, 48).translate(0, 1.1, -10), kit.m.granite);
  b.add(new THREE.CylinderGeometry(29.6, 29.6, 0.2, 48).translate(0, 2.25, -10), kit.M("#d8cfbd", undefined, { roughness: 1 }));
  // 성: 흰 벽, 파란 비늘 원뿔 지붕, 금빛 끝
  const scale = ctex(128, 128, (x, w, h) => {
    x.fillStyle = "#2a6fb6";
    x.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 9; c++) {
        x.fillStyle = (r + c) % 3 ? "#4b9be0" : "#77b8ee";
        x.beginPath();
        x.arc(c * 16 + (r % 2) * 8, r * 16 + 8, 8, 0, Math.PI);
        x.fill();
      }
  });
  const blue = kit.M("#ffffff", scale, { roughness: 0.35, metalness: 0.1 });
  const white = kit.M("#ffffff", windowTex({ bg: "#f3efe6", frame: "#d6cfc0", win: "#5a6b85", lit: night ? "#ffe0a0" : undefined, cols: 3, rows: 2, arch: true, ww: 0.3, wh: 0.5 }), night ? { emissive: new THREE.Color("#3a3020"), emissiveIntensity: 0.4 } : {});
  const gold = kit.M("#e0b44a", undefined, { roughness: 0.3, metalness: 0.6 });
  const tower = (x: number, z: number, r: number, h: number, cone: number) => {
    const cg = new THREE.CylinderGeometry(r, r * 1.05, h, 20);
    scaleUV(cg, Math.max(1, r), h / 6);
    b.add(cg.translate(x, 2.3 + h / 2, z), white);
    b.add(new THREE.ConeGeometry(r * 1.25, cone, 20).translate(x, 2.3 + h + cone / 2, z), blue);
    b.add(new THREE.CylinderGeometry(0.06, 0.25, cone * 0.25, 6).translate(x, 2.3 + h + cone + cone * 0.12, z), gold);
  };
  b.box(22, 12, 14, white, 0, 2.3, -14, 0, [3, 1.5]);
  b.box(12, 20, 9, white, 0, 2.3, -15, 0, [2, 2.5]);
  tower(0, -15, 3.6, 26, 16);
  for (const [x, z, r, h, c] of [[-11, -8, 2.6, 15, 10], [11, -8, 2.6, 15, 10], [-11, -21, 2.2, 13, 9], [11, -21, 2.2, 13, 9], [-6, -6, 1.5, 18, 8], [6, -6, 1.5, 18, 8], [-4, -22, 1.4, 22, 9], [4, -22, 1.4, 22, 9]] as [number, number, number, number, number][]) tower(x, z, r, h, c);
  // 앞 성문 두 탑 (다리 쪽)
  tower(-6, 14, 2.6, 9, 11);
  tower(6, 14, 2.6, 9, 11);
  b.box(8, 6, 3, white, 0, 2.3, 14);
  // 자이로드롭 (높은 탑)
  b.add(new THREE.CylinderGeometry(1.4, 1.8, 66, 12).translate(20, 2.3 + 33, 0), kit.M("#e9ecef"));
  b.add(new THREE.CylinderGeometry(4, 4, 3, 16).translate(20, 2.3 + 40, 0), kit.M("#e4533b"));
  // 섬으로 가는 다리 (청록 아치 난간)
  b.box(9, 0.8, 38, kit.M("#e6dfd2", undefined, { roughness: 0.9 }), 0, 2.6, 36);
  const teal = kit.M("#3fb3a6", undefined, { roughness: 0.4, metalness: 0.3 });
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z0 = 19 + i * 9.5;
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 8; k++) pts.push(V(sx * 4.6, 3.4 + Math.sin((k / 8) * Math.PI) * 4.5, z0 + (k / 8) * 9.5));
      for (let k = 0; k < 8; k++) b.add(beam(pts[k], pts[k + 1], 0.35, 0.35), teal);
    }
  }
  // 앞 호숫가 산책로
  b.box(160, 0.25, 12, kit.M("#cfc8bb", undefined, { roughness: 1 }), 0, 0, 60);
  b.build(g);
  addLights(g, night, [[-14, 2.5, 6, 0, 24, -14], [14, 2.5, 6, 0, 24, -14]], "#ffe8c0", 1.6);
  return { group: g, keep: [30, 54], clip: true, noTree: (_x, z) => z < 54, walk: [[-60, 55, 60, 64, 0.25], [-3.5, 18, 3.5, 54, 3.4], [-24, -2, 24, 10, 2.35]], path: 0 };
}

/** 간판 묶음: 한 장 캔버스에 여러 간판을 그려 한 재질로 */
function signAtlas(kit: Kit, night: boolean, words: string[], cols: string[]) {
  const N = words.length;
  const t = ctex(1024, 128 * Math.ceil(N / 4), (x) => {
    words.forEach((wd, i) => {
      const cx = (i % 4) * 256, cy = Math.floor(i / 4) * 128;
      x.fillStyle = cols[i % cols.length];
      x.fillRect(cx + 4, cy + 4, 248, 120);
      x.fillStyle = "#ffffff";
      x.font = "700 64px 'Noto Sans KR', 'Apple SD Gothic Neo', sans-serif";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText(wd, cx + 128, cy + 66, 230);
    });
  }, false);
  const rows = Math.ceil(N / 4);
  const mat = kit.M("#ffffff", t, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: t, emissiveIntensity: 1.2 } : { roughness: 0.5 });
  const geo = (i: number, w: number, h: number, vertical: boolean) => {
    const pg = new THREE.PlaneGeometry(vertical ? h : w, vertical ? w : h);
    const uv = pg.attributes.uv as THREE.BufferAttribute;
    const u0 = (i % 4) / 4, v0 = 1 - (Math.floor(i / 4) + 1) / rows;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) / 4, v0 + uv.getY(k) / rows);
    if (vertical) pg.rotateZ(Math.PI / 2);
    return pg;
  };
  return { mat, geo };
}

const SHOP_WORDS = ["화장품", "카페", "옷가게", "신발", "환전", "분식", "안경", "약국", "편의점", "떡볶이", "치킨", "음반", "노래방", "빵집", "꽃집", "잡화"];
const SHOP_COLS = ["#e8505b", "#2f6fd6", "#f2a51a", "#1f9d6a", "#8e44ad", "#e0447a", "#0f8fa8", "#d9532c"];

/** 거리 건물 한 줄: 창 무늬 상자 + 1층 가게 유리 + 세로·가로 간판 */
function streetRow(kit: Kit, night: boolean, b: Batch, g: THREE.Group, o: { x: number; z0: number; z1: number; face: 1 | -1; hMin: number; hMax: number; depth: number; seed: number; sign: ReturnType<typeof signAtlas>; signs: number }) {
  const r = rng(o.seed);
  const facades = [
    windowTex({ bg: "#d9d4cb", frame: "#9a9389", win: "#3b4a5a", lit: night ? "#ffe3b0" : undefined, cols: 3, rows: 3, seed: o.seed }),
    windowTex({ bg: "#b9a38b", win: "#2f3a46", lit: night ? "#ffd9a0" : undefined, cols: 4, rows: 3, ww: 0.6, seed: o.seed + 1 }),
    glassTex({ glass: "#7d93a4", glass2: "#566b7c", mullion: "#d9dde0", floors: 4, cols: 6, lit: night ? "#ffe6b8" : undefined, seed: o.seed + 2 }),
    windowTex({ bg: "#e9e5dd", frame: "#c7bfb2", win: "#44505c", lit: night ? "#ffe0a8" : undefined, cols: 2, rows: 3, seed: o.seed + 3 }),
  ].map((t) => kit.M("#ffffff", t, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: t, emissiveIntensity: 0.35 } : {}));
  const shopT = glassTex({ glass: "#9fb6c4", glass2: "#7891a0", mullion: "#3b3b3b", floors: 1, cols: 4, lit: night ? "#fff0c8" : undefined });
  const shop = kit.M("#ffffff", shopT, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: shopT, emissiveIntensity: 0.9 } : {});
  let z = o.z0;
  let si = o.signs;
  while (z < o.z1 - 4) {
    const w = Math.min(o.z1 - z, 7 + r() * 7);
    const h = o.hMin + r() * (o.hMax - o.hMin);
    const cx = o.x + (o.face * -o.depth) / 2;
    b.box(o.depth, h, w - 0.3, facades[Math.floor(r() * facades.length)], cx, 0, z + w / 2, 0, [o.depth / 8, h / 9]);
    b.box(0.2, 3.6, w - 1, shop, o.x + o.face * 0.05, 0, z + w / 2, 0, [Math.max(1, w / 5), 1]);
    // 가로 간판 (1층 위)
    const sg = o.sign.geo(si++ % SHOP_WORDS.length, w - 1.2, 1.3, false);
    sg.rotateY(o.face > 0 ? Math.PI / 2 : -Math.PI / 2);
    sg.translate(o.x + o.face * 0.25, 4.4, z + w / 2);
    b.add(sg, o.sign.mat);
    // 세로 간판 (길로 튀어나옴)
    if (h > 12) {
      const vg = o.sign.geo(si++ % SHOP_WORDS.length, 6, 1.4, true);
      vg.translate(o.x + o.face * 1.1, 9 + r() * (h - 14), z + 1);
      b.add(vg, o.sign.mat);
      const vg2 = vg.clone().rotateY(Math.PI).translate(0, 0, 0);
      const p = new THREE.Vector3();
      vg.computeBoundingBox();
      vg.boundingBox!.getCenter(p);
      vg2.computeBoundingBox();
      const p2 = new THREE.Vector3();
      vg2.boundingBox!.getCenter(p2);
      vg2.translate(p.x - p2.x, 0, p.z - p2.z - 0.02);
      b.add(vg2, o.sign.mat);
    }
    z += w;
  }
}

/** 노점 수레 (빨강·주황 천막) */
function carts(kit: Kit, night: boolean, b: Batch, pts: [number, number][]) {
  const cols = ["#d9442c", "#f29b1d", "#2a7bd0", "#e8505b"].map((c) => kit.M(c, undefined, night ? { emissive: new THREE.Color(c), emissiveIntensity: 0.5 } : {}));
  const steel = kit.M("#b9bcc0", undefined, { metalness: 0.5, roughness: 0.4 });
  pts.forEach(([x, z], i) => {
    b.box(2.4, 1.0, 1.3, steel, x, 0, z);
    b.box(0.06, 1.3, 0.06, steel, x - 1.1, 1.0, z);
    b.box(0.06, 1.3, 0.06, steel, x + 1.1, 1.0, z);
    b.box(2.9, 0.12, 1.9, cols[i % cols.length], x, 2.3, z);
    b.box(2.0, 0.25, 0.9, kit.M(["#f0c060", "#c0392b", "#f7e1b5"][i % 3]), x, 1.0, z);
  });
}

// ───────────────── 명동 거리 ─────────────────
function myeongdong(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sign = signAtlas(kit, night, SHOP_WORDS, SHOP_COLS);
  const pave = kit.M("#ffffff", ctex(128, 128, (x, w, h) => {
    x.fillStyle = "#a59d92";
    x.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      x.fillStyle = (r + c) % 2 ? "#c4bcb0" : "#b8afa2";
      x.fillRect(c * 32 + 1, r * 32 + 1, 30, 30);
    }
  }), { roughness: 1 });
  b.box(96, 0.1, 96, pave, 0, 0, 0, 0, [12, 12]);
  // 큰 길(세로)과 가로 골목이 만나는 십자 거리
  const W = 7;
  let seed = 3;
  for (const [z0, z1] of [[-46, -W], [W, 46]] as [number, number][])
    for (const f of [1, -1] as (1 | -1)[]) streetRow(kit, night, b, g, { x: -f * W, z0, z1, face: f, hMin: 9, hMax: 24, depth: 16, seed: seed++, sign, signs: seed * 3 });
  // 가로 골목 양옆 (돌린 건물 줄)
  for (const [x0, x1] of [[-46, -W - 16], [W + 16, 46]] as [number, number][])
    for (const f of [1, -1] as (1 | -1)[]) {
      const grp = new THREE.Group();
      const bb = new Batch();
      streetRow(kit, night, bb, grp, { x: -f * W, z0: x0, z1: x1, face: f, hMin: 8, hMax: 18, depth: 14, seed: seed++, sign, signs: seed * 5 });
      bb.build(grp);
      grp.rotation.y = Math.PI / 2;
      g.add(grp);
    }
  // 길 가운데 노점 줄
  const cp: [number, number][] = [];
  for (let z = -42; z < 44; z += 5.5) if (Math.abs(z) > W + 2) cp.push([0, z]);
  for (let x = -42; x < 44; x += 6) if (Math.abs(x) > W + 2) cp.push([x, 0]);
  carts(kit, night, b, cp.map(([x, z]) => [x === 0 ? 0 : x, z]));
  b.build(g);
  return { group: g, keep: [47, 47], walk: [[-W + 1, -46, W - 1, 46, 0.1], [-46, -W + 1, 46, W - 1, 0.1]], path: 0 };
}

// ───────────────── 통인시장 (아치 지붕 골목) ─────────────────
function tongin(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const hm = houseMats(kit, night);
  const sign = signAtlas(kit, night, ["반찬", "떡집", "기름떡볶이", "도시락", "전집", "과일", "건어물", "정육", "통인시장", "분식", "참기름", "생선"], SHOP_COLS);
  b.box(90, 0.1, 100, kit.M("#b9b2a6", undefined, { roughness: 1 }), 0, 0, 0);
  const W = 3.5, Z0 = -44, Z1 = 40;
  const r = rng(4);
  // 골목 양옆 낮은 가게 건물 (2~3층)
  const wallT = [windowTex({ bg: "#d8cfc0", frame: "#9b8f7d", win: "#46505a", lit: night ? "#ffd9a0" : undefined, cols: 2, rows: 2 }), windowTex({ bg: "#c9b9a0", win: "#3a4450", lit: night ? "#ffd9a0" : undefined, cols: 3, rows: 2 })].map((t) => kit.M("#ffffff", t));
  const awn = ["#2f7d5f", "#c0392b", "#2a6fb6", "#d98b1d"].map((c) => kit.M(c));
  let si = 0;
  for (const f of [1, -1]) {
    let z = Z0;
    while (z < Z1 - 2) {
      const w = 4 + r() * 3, h = 5 + r() * 3;
      b.box(9, h, w - 0.2, wallT[Math.floor(r() * 2)], f * (W + 4.5), 0, z + w / 2, 0, [1, h / 6]);
      // 차양 + 물건 매대
      const aw = new THREE.BoxGeometry(1.8, 0.1, w - 0.4);
      aw.rotateZ(f * 0.25);
      aw.translate(f * (W - 0.6), 3.0, z + w / 2);
      b.add(aw, awn[Math.floor(r() * 4)]);
      b.box(1.2, 0.9, w - 1, kit.M(["#e9b44c", "#c0392b", "#7fb85e", "#f3e0c0"][Math.floor(r() * 4)]), f * (W - 0.4), 0, z + w / 2);
      const sg = sign.geo(si++ % 12, w - 0.8, 0.9, false);
      sg.rotateY(f > 0 ? -Math.PI / 2 : Math.PI / 2);
      sg.translate(f * (W + 0.02), 3.8, z + w / 2);
      b.add(sg, sign.mat);
      z += w;
    }
  }
  // 반투명 아치 지붕 + 철골
  const roofM = new THREE.MeshStandardMaterial({ color: "#dfeae6", transparent: true, opacity: 0.82, roughness: 0.3, side: THREE.DoubleSide, ...(night ? { emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 0.35 } : {}) });
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(W + 0.4, W + 0.4, Z1 - Z0, 24, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, 5.6, (Z0 + Z1) / 2), roofM);
  g.add(arch);
  const steel = kit.M("#5a5f66", undefined, { metalness: 0.5 });
  for (let z = Z0; z <= Z1; z += 4) {
    const t = new THREE.TorusGeometry(W + 0.45, 0.07, 4, 20, Math.PI);
    t.translate(0, 5.6, z);
    b.add(t, steel);
  }
  // 입구 문 (통인시장 간판)
  for (const sx of [-1, 1]) b.box(0.5, 7, 0.5, steel, sx * (W + 0.4), 0, Z1 + 0.4);
  const gs = sign.geo(8, 7.2, 1.6, false);
  gs.translate(0, 7.4, Z1 + 0.7);
  b.add(gs, sign.mat);
  // 둘레 서촌 골목 집들 (낮은 지붕)
  for (let i = 0; i < 14; i++) {
    const x = (i % 2 ? 1 : -1) * (20 + r() * 18), z = -40 + Math.floor(i / 2) * 12;
    b.box(8 + r() * 5, 3.5 + r() * 3, 8, wallT[i % 2], x, 0, z, 0, [1, 0.6]);
    if (i % 3 === 0) placed(g, (bb) => hanokHouse(kit, hm, bb, 8, 5, 2.4, "gable"), -x * 0.9, 0, z + 5, 0);
  }
  b.build(g);
  return { group: g, keep: [16, 46], walk: [[-W + 1.4, Z0, W - 1.4, Z1 + 8, 0.1]], path: 6 };
}

// ───────────────── 광장시장 (먹거리 골목 교차점) ─────────────────
function gwangjang(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sign = signAtlas(kit, night, ["빈대떡", "마약김밥", "육회", "칼국수", "순대", "떡볶이", "광장시장", "한복", "포목", "수입상가", "전", "식혜"], SHOP_COLS);
  b.box(100, 0.1, 100, kit.M("#b4ada2", undefined, { roughness: 1 }), 0, 0, 0);
  const W = 5;
  // 앞 정문 건물: 붉은 줄무늬 벽돌 + 큰 간판
  const stripe = ctex(128, 128, (x, w) => {
    for (let i = 0; i < 8; i++) {
      x.fillStyle = i % 2 ? "#b6452f" : "#e4cfb4";
      x.fillRect(0, i * 16, w, 16);
    }
  });
  const front = kit.M("#ffffff", stripe);
  b.box(30, 16, 10, front, 0, 0, 40, 0, [3, 2]);
  b.box(W * 2, 7, 10.4, kit.M("#1d1d1d"), 0, 0, 40);
  const gs = sign.geo(6, 12, 2.6, false);
  gs.translate(0, 12.5, 45.06);
  b.add(gs, sign.mat);
  // 십자 아케이드: 양옆 2~3층 가게, 위는 유리 박공 지붕
  const r = rng(6);
  const wallM = kit.M("#ffffff", windowTex({ bg: "#cfc5b5", frame: "#8d8070", win: "#3d4752", lit: night ? "#ffd9a0" : undefined, cols: 2, rows: 2 }));
  const row = (alongZ: boolean, a0: number, a1: number) => {
    for (const f of [1, -1]) {
      let a = a0;
      while (a < a1 - 2) {
        const w = 5 + r() * 4, h = 7 + r() * 5;
        if (alongZ) b.box(10, h, w - 0.2, wallM, f * (W + 5), 0, a + w / 2, 0, [1, 1]);
        else b.box(w - 0.2, h, 10, wallM, a + w / 2, 0, f * (W + 5), 0, [1, 1]);
        a += w;
      }
    }
  };
  row(true, -46, -W - 10);
  row(true, W + 10, 35);
  row(false, -46, -W - 10);
  row(false, W + 10, 46);
  const glassM = new THREE.MeshStandardMaterial({ color: "#dfe9ee", transparent: true, opacity: 0.32, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false });
  const steel = kit.M("#4d5258", undefined, { metalness: 0.5 });
  const gableRoof = (len: number, alongZ: boolean) => {
    const sh = new THREE.Shape();
    sh.moveTo(-W - 0.4, 0);
    sh.lineTo(W + 0.4, 0);
    sh.lineTo(0, 3);
    sh.lineTo(-W - 0.4, 0);
    const eg = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false });
    eg.translate(0, 8.5, -len / 2);
    if (!alongZ) eg.rotateY(Math.PI / 2);
    g.add(new THREE.Mesh(eg, glassM));
    for (let k = -len / 2; k <= len / 2; k += 4) {
      const p = alongZ ? (v: THREE.Vector3) => v : (v: THREE.Vector3) => V(v.z, v.y, v.x);
      b.add(beam(p(V(-W - 0.4, 8.5, k)), p(V(0, 11.5, k)), 0.15, 0.15), steel);
      b.add(beam(p(V(W + 0.4, 8.5, k)), p(V(0, 11.5, k)), 0.15, 0.15), steel);
    }
  };
  gableRoof(80, true);
  gableRoof(92, false);
  // 먹거리 좌판: 가운데에 ㅁ자로 앉는 전 부치는 가게들 (주황 상판)
  const counter = kit.M("#e8892b", undefined, night ? { emissive: new THREE.Color("#ff9a3c"), emissiveIntensity: 0.4 } : {});
  const food = ["#d8a03c", "#c0392b", "#7fb85e", "#f3d9a8"].map((c) => kit.M(c));
  const stalls: [number, number][] = [];
  for (let z = -40; z < 34; z += 6.5) if (Math.abs(z) > 3) stalls.push([0, z]);
  for (let x = -42; x < 44; x += 6.5) if (Math.abs(x) > 3) stalls.push([x, 0]);
  stalls.forEach(([x, z], i) => {
    const along = x === 0;
    b.box(along ? 2.4 : 5.2, 0.9, along ? 5.2 : 2.4, counter, x, 0, z);
    b.box(along ? 1.4 : 4.2, 0.12, along ? 4.2 : 1.4, food[i % 4], x, 0.9, z);
    // 둘러앉는 긴 의자
    for (const s of [-1, 1]) b.box(along ? 0.35 : 5.2, 0.45, along ? 5.2 : 0.35, kit.m.wood, x + (along ? s * 1.6 : 0), 0, z + (along ? 0 : s * 1.6));
  });
  b.build(g);
  return { group: g, keep: [48, 48], walk: [[-W + 0.5, -46, -2.2, 35, 0.1], [2.2, -46, W - 0.5, 35, 0.1], [-46, -W + 0.5, 46, -2.2, 0.1], [-46, 2.2, 46, W - 0.5, 0.1]], path: 10 };
}

// ───────────────── 홍대 걷고 싶은 거리 (버스킹) ─────────────────
function hongdae(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sign = signAtlas(kit, night, ["라이브", "클럽", "카페", "포차", "노래방", "옷가게", "버스킹", "펍", "떡볶이", "인디", "공연장", "네컷사진"], ["#ff3d7f", "#7b4dff", "#00b3c7", "#ff9f1a", "#2ecc71", "#e74c3c"]);
  b.box(96, 0.1, 96, kit.M("#8f8a84", undefined, { roughness: 1 }), 0, 0, 0);
  // 차도 + 횡단보도
  b.box(14, 0.12, 96, kit.M("#3d3f43", undefined, { roughness: 1 }), 0, 0, 0);
  for (let i = -5; i <= 5; i++) b.box(1, 0.14, 5, kit.M("#f1f1f1"), i * 1.3, 0, 12);
  let seed = 40;
  for (const f of [1, -1] as (1 | -1)[]) {
    streetRow(kit, night, b, g, { x: -f * 14, z0: -46, z1: 6, face: f, hMin: 9, hMax: 22, depth: 18, seed: seed++, sign, signs: seed });
    streetRow(kit, night, b, g, { x: -f * 14, z0: 18, z1: 46, face: f, hMin: 8, hMax: 18, depth: 18, seed: seed++, sign, signs: seed * 2 });
  }
  // 큰 전광판 (밤엔 색이 바뀜)
  const scrM: THREE.MeshStandardMaterial[] = [];
  for (const [x, y, z, w, h, ry] of [[-14.2, 16, -20, 12, 8, Math.PI / 2], [14.2, 20, -32, 10, 12, -Math.PI / 2], [14.2, 14, 30, 9, 6, -Math.PI / 2]] as number[][]) {
    const m = new THREE.MeshStandardMaterial({ color: "#222", emissive: new THREE.Color("#ff3d7f"), emissiveIntensity: night ? 1.4 : 0.6 });
    scrM.push(m);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    s.position.set(x, y, z);
    s.rotation.y = ry;
    g.add(s);
  }
  // 버스킹 자리: 보도 넓은 곳, 연주자 넷 + 앰프
  const stageZ = -6, stageX = 10;
  b.box(9, 0.3, 6, kit.M("#5c4b3b"), stageX + 0.5, 0, stageZ);
  const perfM = ["#111111", "#f6f1e7", "#c0392b", "#2c3e50"].map((c) => kit.M(c));
  for (let i = 0; i < 4; i++) {
    const bg = new THREE.CylinderGeometry(0.28, 0.32, 1.1, 8);
    bg.translate(stageX - 2 + i * 1.4, 0.3 + 0.55, stageZ - 1);
    b.add(bg, perfM[i]);
    b.add(new THREE.SphereGeometry(0.22, 8, 6).translate(stageX - 2 + i * 1.4, 0.3 + 1.32, stageZ - 1), kit.M("#f1c9a5"));
  }
  b.box(0.8, 1, 0.6, kit.M("#222"), stageX - 3.4, 0.3, stageZ - 2);
  b.box(0.8, 1, 0.6, kit.M("#222"), stageX + 3.6, 0.3, stageZ - 2);
  b.build(g);
  const hues = [0.92, 0.75, 0.52, 0.12, 0.33];
  return {
    group: g,
    keep: [48, 48],
    walk: [[stageX - 4.5, stageZ + 3.2, stageX + 5, stageZ + 6.5, 0.1], [7.5, -46, 13, 46, 0.1], [-13, -46, -7.5, 46, 0.1], [-6, 10, 6, 14, 0.14]],
    path: 0,
    update: (t) => scrM.forEach((m, i) => m.emissive.setHSL(hues[(Math.floor(t / 3) + i) % hues.length], 0.9, 0.5)),
  };
}

// ───────────────── 성수동 붉은 벽돌 카페 거리 ─────────────────
function seongsu(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  b.box(96, 0.1, 96, kit.M("#9c968d", undefined, { roughness: 1 }), 0, 0, 0);
  const brickT = ctex(256, 256, (x, w, h) => {
    x.fillStyle = "#6e3426";
    x.fillRect(0, 0, w, h);
    const r = rng(17);
    for (let row = 0; row < 32; row++)
      for (let c = -1; c < 9; c++) {
        const l = r();
        x.fillStyle = l < 0.33 ? "#9b4a35" : l < 0.66 ? "#a8553d" : "#8d4130";
        x.fillRect(c * 32 + (row % 2) * 16 + 1, row * 8 + 1, 30, 6);
      }
  });
  const brick = kit.M("#ffffff", brickT, { roughness: 0.95 });
  const glassT = glassTex({ glass: "#5e7280", glass2: "#3f505c", mullion: "#1f1f1f", floors: 2, cols: 6, lit: night ? "#ffd99a" : undefined });
  const glass = kit.M("#ffffff", glassT, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: glassT, emissiveIntensity: 0.8 } : { roughness: 0.2 });
  const slate = kit.M("#4a4d52", undefined, { roughness: 0.7 });
  // 옛 공장·창고 (박공·톱날 지붕) → 카페
  const ware = (x: number, z: number, w: number, d: number, h: number, saw: boolean) => {
    b.box(w, h, d, brick, x, 0, z, 0, [w / 6, h / 6]);
    b.box(w * 0.7, h * 0.6, 0.2, glass, x, 0.2, z + d / 2 + 0.05, 0, [2, 1]);
    if (saw) {
      const n = Math.round(w / 6);
      for (let i = 0; i < n; i++) {
        const sh = new THREE.Shape();
        sh.moveTo(0, 0);
        sh.lineTo(w / n, 0);
        sh.lineTo(w / n, 2.6);
        sh.lineTo(0, 0);
        const eg = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false });
        eg.translate(x - w / 2 + (i * w) / n, h, z - d / 2);
        b.add(eg, slate);
      }
    } else {
      const sh = new THREE.Shape();
      sh.moveTo(-w / 2 - 0.4, 0);
      sh.lineTo(w / 2 + 0.4, 0);
      sh.lineTo(0, 3.4);
      sh.lineTo(-w / 2 - 0.4, 0);
      const eg = new THREE.ExtrudeGeometry(sh, { depth: d + 0.8, bevelEnabled: false });
      eg.translate(x, h, z - d / 2 - 0.4);
      b.add(eg, slate);
    }
  };
  ware(-22, -14, 26, 18, 8, true);
  ware(20, -16, 20, 16, 7, false);
  ware(-24, 20, 18, 14, 6.5, false);
  ware(24, 22, 22, 14, 9, true);
  // 검은 상자 카페 + 흰 새 건물
  b.box(9, 6, 9, kit.M("#1c1c1e", undefined, { roughness: 0.6 }), 0, 0, -30);
  b.box(4, 3, 0.2, glass, 0, 0.3, -25.4);
  b.box(12, 15, 10, kit.M("#ffffff", windowTex({ bg: "#ecebe7", win: "#3a4450", lit: night ? "#ffe0a8" : undefined, cols: 3, rows: 4, ww: 0.7 })), 4, 0, 36, 0, [1.2, 1.5]);
  // 바깥 자리 (테이블·파라솔)
  const umb = ["#f6f1e7", "#2f3640", "#c56a3d"].map((c) => kit.M(c));
  for (let i = 0; i < 10; i++) {
    const x = -14 + (i % 5) * 6.5, z = i < 5 ? 1 : 8;
    b.add(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 12).translate(x, 0.75, z), kit.m.wood);
    b.add(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6).translate(x, 1.2, z), kit.M("#444"));
    b.add(new THREE.ConeGeometry(1.4, 0.6, 10).translate(x, 2.5, z), umb[i % 3]);
  }
  // 뒤로 지나는 2호선 고가 + 열차 (흰 몸통 초록 띠)
  const conc = kit.M("#c8c4bc", undefined, { roughness: 0.85 });
  b.box(110, 1.6, 9, conc, 0, 9, -44);
  for (let x = -48; x <= 48; x += 16) b.box(2.2, 9, 3, conc, x, 0, -44);
  b.build(g);
  const trainT = ctex(256, 64, (x, w, h) => {
    x.fillStyle = "#f2f2ee";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "#2fa84f";
    x.fillRect(0, 40, w, 10);
    x.fillStyle = "#3c4a56";
    for (let i = 0; i < 8; i++) x.fillRect(i * 32 + 6, 12, 20, 20);
  });
  const train = new THREE.Mesh(new THREE.BoxGeometry(60, 3.4, 3.2), new THREE.MeshStandardMaterial({ map: trainT, roughness: 0.5, emissive: night ? new THREE.Color("#ffffff") : new THREE.Color(0), emissiveMap: night ? trainT : null, emissiveIntensity: 0.5 }));
  train.position.set(0, 12.3, -44);
  train.castShadow = true;
  g.add(train);
  return {
    group: g,
    keep: [44, 46],
    clip: true,
    walk: [[-40, -4, 40, 12, 0.1], [-6, -24, 6, 30, 0.1]],
    path: 8,
    noTree: (x, z) => (Math.abs(x) < 36 && Math.abs(z) < 30) || Math.abs(z + 44) < 6,
    update: (t) => {
      train.position.x = (((t * 9) % 200) + 200) % 200 - 100;
    },
  };
}

const BUILD: Record<string, (night: boolean) => DioModel> = {
  sungnyemun,
  heunginjimun,
  gwanghwamun,
  gyeongbokgung,
  jongmyo,
  deoksugung,
  cheongwadae,
  bongeunsa,
  cathedral,
  nseoultower,
  "lotte-tower": lotte,
  sixtythree,
  "peace-gate": peacegate,
  ddp,
  namsangol,
  bukchon,
  inwangsan,
  "rainbow-fountain": rainbowFountain,
  jabeolle,
  "seoul-dal": seouldal,
  "magic-island": magicIsland,
  "myeongdong-street": myeongdong,
  "tongin-market": tongin,
  gwangjang,
  "hongdae-street": hongdae,
  "seongsu-cafe": seongsu,
};

export function buildDiorama(id: string, night: boolean): DioModel | null {
  const f = BUILD[id];
  return f ? f(night) : null;
}
