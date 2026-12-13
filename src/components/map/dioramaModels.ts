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
};

export function buildDiorama(id: string, night: boolean): DioModel | null {
  const f = BUILD[id];
  return f ? f(night) : null;
}
