import * as THREE from "three";
import { Batch, beam, dioCtx, glassTex, lathe, makeKit, rng, windowTex, type Kit } from "./dioramaKit";
import { BUILD, V, addLights, ctex, hanokHouse, houseMats, placed, sign, water, type DioModel } from "./dioramaModels";
import { bigTree, lanterns, rock, stoneMats, templeHall } from "./dioramaModels2";
import { keepFor, polyPavilion, ribbon, smooth, soilSide, terrain } from "./dioramaModels4";
import { pine, standingGuanyin } from "./sights";
import { lmGroup } from "./landmarkGlb";

/**
 * 디오라마 7차: 남대문시장(뒤 숭례문)·더현대 서울(사운즈 포레스트)·연트럴파크·봉은사 미륵대불·코엑스 파도 전광판·동대문 패션타운·
 * 을지로 골목(노가리 골목)·가로수길·서순라길, 부산(광안리 드론쇼·부평깡통시장 야시장·BIFF광장·동래온천 노천족욕),
 * 강원(대포항·주전골·경포해변·죽도 서핑·송지호 관망타워). 단위 m, 앞 = +z.
 */

export const litWall = (kit: Kit, night: boolean, bg: string, cols: number, rows: number, seed: number, frame = "#8c8c8c") => {
  const wt = windowTex({ bg, frame, win: "#3d4a5c", lit: night ? "#ffd27a" : undefined, cols, rows, ww: 0.5, wh: 0.48, seed });
  return kit.M("#ffffff", wt, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: wt, emissiveIntensity: 0.45 } : {});
};
export const glowM = (kit: Kit, night: boolean, c: string, k = 0.9) => kit.M(c, undefined, night ? { emissive: new THREE.Color(c), emissiveIntensity: k } : {});
export const seaPlane = (g: THREE.Group, night: boolean, S = 400) => g.add(new THREE.Mesh(new THREE.PlaneGeometry(S, S).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
export const COLS = ["#e8505b", "#2f6fd6", "#f2a51a", "#1f9d6a", "#8e44ad", "#d9532c", "#0f8fa8", "#ff7eb6"];

/** 길가 건물 줄: x 위치, z 범위, 길을 보는 쪽(face), 층수 범위 — 1층 간판·차양 */
export function shopRow(b: Batch, kit: Kit, night: boolean, x: number, z0: number, z1: number, face: 1 | -1, fl: [number, number], seed: number, walls = ["#e2dccf", "#cfc6b6", "#d9cbb0", "#c8cfd2", "#e8d9c2"], depth = 10, y0 = 0) {
  const r = rng(seed);
  for (let z = z0; z < z1 - 3; ) {
    const w = 6.5 + r() * 4, f = fl[0] + Math.floor(r() * (fl[1] - fl[0] + 1)), hh = f * 3.3;
    const cz = z + w / 2;
    b.box(depth, hh, w - 0.2, litWall(kit, night, walls[Math.floor(r() * walls.length)], 2, f, seed * 31 + Math.round(z)), x - face * depth / 2, y0, cz, 0, [1, 1]);
    const c = COLS[Math.floor(r() * COLS.length)];
    b.box(0.3, 1.2, w * 0.8, glowM(kit, night, c, 1.0), x + face * 0.15, y0 + 3.6, cz);
    b.box(1.8, 0.1, w - 0.6, kit.M(COLS[Math.floor(r() * COLS.length)]), x + face * 0.9, y0 + 2.8, cz);
    if (f > 2 && r() < 0.5) b.box(0.25, 3.2, 1.0, glowM(kit, night, COLS[Math.floor(r() * COLS.length)], 1.1), x + face * 0.4, y0 + 5.5, cz - w / 2 + 1);
    z += w;
  }
}

/** 노점 손수레 (색 천막 + 물건) */
export function stalls(b: Batch, kit: Kit, night: boolean, pts: [number, number][], seed: number, bulbs = false) {
  const r = rng(seed);
  const bulb = kit.M("#fff3c4", undefined, night ? { emissive: new THREE.Color("#ffd98a"), emissiveIntensity: 2 } : {});
  for (const [x, z] of pts) {
    b.box(2.6, 0.95, 1.6, kit.M("#c9cdd1", undefined, { metalness: 0.5, roughness: 0.4 }), x, 0.2, z);
    b.box(2.4, 0.3, 1.4, kit.M(COLS[Math.floor(r() * COLS.length)]), x, 1.15, z);
    for (const sx of [-1.2, 1.2]) b.box(0.06, 1.3, 0.06, kit.M("#777"), x + sx, 1.15, z);
    b.box(3, 0.08, 2.2, kit.M(["#e8742c", "#2f6fd6", "#d9442f", "#1f9d6a"][Math.floor(r() * 4)]), x, 2.45, z);
    if (bulbs) b.add(new THREE.SphereGeometry(0.12, 6, 5).translate(x, 2.3, z), bulb);
  }
}

/** 모래사장 + 바다 + 파도 거품: 물가 z = shore(x) */
export function beach(g: THREE.Group, b: Batch, kit: Kit, night: boolean, shore: (x: number) => number, back: number, sand: THREE.Material) {
  seaPlane(g, night);
  const sh = new THREE.Shape();
  sh.moveTo(-200, back);
  sh.lineTo(200, back);
  for (let x = 200; x >= -200; x -= 8) sh.lineTo(x, shore(x));
  const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false });
  sg.rotateX(Math.PI / 2);
  sg.translate(0, 0.6, 0);
  b.add(sg, sand);
  const fm = new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.7, roughness: 0.4 });
  for (let k = 0; k < 3; k++) {
    const m = new THREE.Mesh(ribbon(Array.from({ length: 51 }, (_, i) => [-200 + i * 8, shore(-200 + i * 8) + 2 + k * 7] as [number, number]), 1.6 + (k ? 0 : 1), () => 0.32), fm);
    m.userData.foam = true;
    g.add(m);
  }
}

/** 등대 */
export function lighthouse(b: Batch, kit: Kit, night: boolean, x: number, y: number, z: number, h: number, r: number, body: string) {
  b.add(new THREE.CylinderGeometry(r * 0.75, r, h, 16).translate(x, y + h / 2, z), kit.M(body, undefined, { roughness: 0.6 }));
  b.add(new THREE.CylinderGeometry(r * 0.6, r * 0.6, r * 0.9, 12).translate(x, y + h + r * 0.45, z), new THREE.MeshStandardMaterial({ color: "#fff6c8", emissive: new THREE.Color(night ? "#ffe08a" : "#000"), emissiveIntensity: night ? 2 : 0 }));
  b.add(new THREE.ConeGeometry(r * 0.78, r * 0.7, 12).translate(x, y + h + r * 1.25, z), kit.M("#3a3d42"));
}

/** 서핑·수영하는 사람 (물결 따라 오르내림) */
export function surfers(g: THREE.Group, kit: Kit, n: number, x0: number, x1: number, z0: number, z1: number, seed: number) {
  const r = rng(seed);
  const list: THREE.Group[] = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group();
    const sb = new Batch();
    sb.box(0.6, 0.12, 2.2, kit.M(COLS[i % COLS.length]), 0, 0, 0);
    if (i % 2 === 0) {
      sb.add(new THREE.CylinderGeometry(0.18, 0.22, 1.1, 6).translate(0, 0.65, 0), kit.M("#1c2b3a"));
      sb.add(new THREE.SphereGeometry(0.16, 8, 6).translate(0, 1.35, 0), kit.M("#f1c9a5"));
    } else sb.add(new THREE.CylinderGeometry(0.18, 0.18, 0.9, 6).rotateX(Math.PI / 2).translate(0, 0.3, 0), kit.M("#1c2b3a"));
    sb.build(s);
    s.position.set(x0 + r() * (x1 - x0), 0.3, z0 + r() * (z1 - z0));
    s.rotation.y = Math.PI + (r() - 0.5);
    g.add(s);
    list.push(s);
  }
  return (t: number) => list.forEach((s, i) => (s.position.y = 0.3 + Math.sin(t * 1.6 + i) * 0.25));
}

// ═════════════════ 서울 ═════════════════

// ───────────────── 남대문시장: 좁은 골목 노점·천막 + 낡은 상가 + 간판, 골목 끝에 숭례문 ─────────────────
function namdaemun(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  b.box(110, 0.1, 150, kit.M("#a59d90", undefined, { roughness: 1 }), 0, 0, 0);
  // 시장 골목 셋 (세로 2 + 가로 1)
  for (const x of [-18, 18]) {
    shopRow(b, kit, night, x - 4, -32, 70, 1, [2, 5], 11 + x);
    shopRow(b, kit, night, x + 4, -32, 70, -1, [2, 5], 21 + x);
  }
  shopRow(b, kit, night, -46, -32, 70, 1, [3, 6], 5);
  shopRow(b, kit, night, 46, -32, 70, -1, [3, 6], 6);
  const pts: [number, number][] = [];
  for (const x of [-18, 18]) for (let z = -26; z < 66; z += 4.5) pts.push([x + (Math.round(z) % 2 ? -1.2 : 1.2), z]);
  stalls(b, kit, night, pts, 9, true);
  sign(g, "남대문시장", false, 6, -18, 8, 68);
  b.box(8.4, 0.5, 0.5, kit.M("#2f6fd6"), -18, 9.6, 68);
  for (const sx of [-1, 1]) b.box(0.5, 9.6, 0.5, kit.M("#2f6fd6"), -18 + sx * 4, 0, 68);
  b.build(g);
  // 골목 끝 숭례문 (기존 정밀 모형)
  const gate = BUILD.sungnyemun(night).group;
  gate.position.set(0, 0, -58);
  g.add(gate);
  addLights(g, night, [[-18, 12, 40, -18, 0, 10], [18, 12, 40, 18, 0, 10]], "#ffd39a", 1.2);
  return { group: g, keep: [54, 72], walk: [[-20, -28, -16, 66, 0.1], [16, -28, 20, 66, 0.1], [-40, -38, 40, -34, 0.1]], path: 0, cam: { yaw: 0.45, lift: 1.0 } };
}

// ───────────────── 더현대 서울 (관광공사 사진 대조): 파크원 저층부 165×98m — 긴 면을 4칸으로 나누는 흰 기둥 위 빨간 격자 마스트·청록 유리 코어·빨간 줄,
// 칸마다 1층 유리 매장 → 가로 줄눈 판 → 유리 띠(세로 핀) → 불빛 띠 → 네모 그릴 상자 줄(THE HYUNDAI 글자). 지붕 가운데 긴 유리 천창 아래
// 서쪽은 1층까지 뚫린 곡선 회랑 빈 마당 + 12m 폭포, 동쪽은 5층 사운즈 포레스트(흰 천막 역피라미드 천장·온실 정자·나무·카페) ─────────────────
function thehyundai(night: boolean): DioModel {
  const HX = 82.5, HZ = 49, AX = 65, GY = 26;
  const { group, ready } = lmGroup("thehyundai", night, [-90, -62, 90, 62, 46], thehyundaiOld, (g) => {
    // THE HYUNDAI 글자 (양쪽 긴 면 가운데 칸 위 띠) + 조명
    for (const s of [1, -1]) {
      const zf = s * HZ;
      const lt = ctex(1024, 128, (x, w, h) => {
        x.clearRect(0, 0, w, h);
        x.fillStyle = "#ffffff";
        x.textAlign = "center";
        x.textBaseline = "middle";
        x.font = "600 100px 'Helvetica Neue', Arial, sans-serif";
        x.shadowColor = "rgba(0,0,0,0.45)";
        x.shadowBlur = 6;
        x.fillText("THE HYUNDAI", w / 2, h / 2 + 4);
      }, false);
      const lm = new THREE.MeshStandardMaterial({ map: lt, transparent: true, depthWrite: false, emissive: new THREE.Color(night ? "#ffffff" : "#000000"), emissiveMap: lt, emissiveIntensity: night ? 1.4 : 0 });
      const lp = new THREE.Mesh(new THREE.PlaneGeometry(27, 3.4), lm);
      lp.position.set(s * 20.5, 36.2, zf + s * 0.75);
      if (s < 0) lp.rotation.y = Math.PI;
      g.add(lp);
    }
    addLights(g, night, [[20, 10, HZ + 30, 20, 12, HZ], [-40, 10, HZ + 30, -40, 12, HZ], [38, 52, 0, 38, GY, 0], [-35, 52, 0, -40, 0, 0]], "#fff1d0", 1.4);
  }, hdMats(night));
  return {
    group,
    ready,
    keep: [HX + 3, HZ + 3],
    walk: [[-HX, HZ + 4, HX, HZ + 12, 0.1], [-58, -6, -8, 6, 0.4], [6, -12, AX - 4, 12, GY]],
    path: 14,
    off: [-4.7, -5.8],
    cam: { yaw: 0.5, lift: 0.75 },
  };
}

/** 더현대 무늬 재질: 루버 판(가로 날개 26개) · 지붕 판 · 빈 마당 흰 줄눈 벽 */
function hdMats(night: boolean): Record<string, THREE.Material> {
  const kit = makeKit(night);
  const ribT = ctex(256, 512, (x, w, h) => {
    x.fillStyle = "#cdc8d4";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "#6f7c8a";
    x.fillRect(0, h * 0.36, w, h * 0.3);
    for (let i = 0; i < 26; i++) {
      const y = (i + 0.5) * (h / 26);
      x.fillStyle = "#e4e0e8";
      x.fillRect(0, y - 6, w, 8);
      x.fillStyle = "rgba(60,55,70,0.35)";
      x.fillRect(0, y + 2, w, 3);
    }
    x.fillStyle = "rgba(80,75,90,0.5)";
    x.fillRect(w - 3, 0, 3, h);
  });
  const roofT = ctex(256, 256, (x, w, h) => {
    x.fillStyle = "#b3b5b8";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "rgba(90,92,96,0.35)";
    for (let i = 0; i < w; i += 32) x.fillRect(i, 0, 2, h);
    for (let j = 0; j < h; j += 64) x.fillRect(0, j, w, 2);
  });
  const wallT = ctex(256, 256, (x, w, h) => {
    x.fillStyle = "#f3f2ef";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "rgba(150,150,150,0.25)";
    for (let i = 0; i < w; i += 8) x.fillRect(i, 0, 2, h);
  });
  return {
    GB_hdRib: kit.M("#ffffff", ribT, { roughness: 0.55, metalness: 0.15 }),
    GB_hdRoof: kit.M("#ffffff", roofT, { roughness: 0.9 }),
    GB_hdWall: kit.M("#ffffff", wallT, { roughness: 0.8 }),
  };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function thehyundaiOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const HX = 82.5, HZ = 49, H = 40;
  const AX = 65, AZ = 15, SZ = 23; // 천창 빈 마당 반길이·반너비, 옆 비탈 유리(6층 회랑 위)까지 반너비
  const PIERS = [-41, 0, 41];
  const glow = (c: string, k: number, map?: THREE.Texture) => kit.M("#ffffff", map, night ? { emissive: new THREE.Color(c), emissiveMap: map, emissiveIntensity: k } : {});
  // ── 재질 ──
  const ribT = ctex(256, 512, (x, w, h) => {
    x.fillStyle = "#cdc8d4";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "#6f7c8a"; // 가운데 1/3은 줄눈 판 뒤 유리
    x.fillRect(0, h * 0.36, w, h * 0.3);
    for (let i = 0; i < 26; i++) {
      const y = (i + 0.5) * (h / 26);
      x.fillStyle = "#e4e0e8";
      x.fillRect(0, y - 6, w, 8);
      x.fillStyle = "rgba(60,55,70,0.35)";
      x.fillRect(0, y + 2, w, 3);
    }
    x.fillStyle = "rgba(80,75,90,0.5)";
    x.fillRect(w - 3, 0, 3, h);
  });
  const rib = kit.M("#ffffff", ribT, { roughness: 0.55, metalness: 0.15 });
  const grillT = ctex(256, 256, (x, w, h) => {
    x.fillStyle = "#d9d5dd";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "#5f5a68";
    x.fillRect(18, 22, w - 36, h - 40);
    x.fillStyle = "#a29dab";
    for (let y = 30; y < h - 22; y += 14) x.fillRect(18, y, w - 36, 5);
  });
  const grill = kit.M("#ffffff", grillT, { roughness: 0.6 });
  const shopT = glassTex({ glass: "#e2cfa4", glass2: "#c4ad82", mullion: "#d6d2da", floors: 2, cols: 14, lit: night ? "#ffe3a8" : undefined, seed: 4 });
  const shop = kit.M("#ffffff", shopT, night ? { emissive: new THREE.Color("#ffcf8a"), emissiveIntensity: 1.1 } : { emissive: new THREE.Color("#fff0d0"), emissiveIntensity: 0.12 });
  const curT = glassTex({ glass: "#56707e", glass2: "#86a0ad", mullion: "#d9d6de", floors: 2, cols: 12, lit: night ? "#ffe9c2" : undefined, seed: 8 });
  const cur = kit.M("#ffffff", curT, night ? { emissive: new THREE.Color("#ffdca0"), emissiveIntensity: 0.5 } : {});
  (cur as THREE.MeshStandardMaterial).roughness = 0.15;
  (cur as THREE.MeshStandardMaterial).metalness = 0.35;
  const coreT = glassTex({ glass: "#7fc2c8", glass2: "#4f9aa6", mullion: "#cfe3e6", floors: 4, cols: 3, lit: night ? "#d8fbff" : undefined, seed: 2 });
  const core = glow("#bff6ff", 0.8, coreT);
  const pier = kit.M("#e6e2ec", undefined, { roughness: 0.6 });
  const red = kit.M("#d8322b", undefined, { roughness: 0.45, metalness: 0.3, ...(night ? { emissive: new THREE.Color("#ff3b4a"), emissiveIntensity: 0.6 } : {}) });
  const strip = kit.M("#fff2d8", undefined, night ? { emissive: new THREE.Color("#ffd99a"), emissiveIntensity: 1.3 } : { emissive: new THREE.Color("#fff0d0"), emissiveIntensity: 0.25 });
  const roofM = kit.M("#ffffff", ctex(256, 256, (x, w, h) => {
    x.fillStyle = "#b3b5b8";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "rgba(90,92,96,0.35)";
    for (let i = 0; i < w; i += 32) x.fillRect(i, 0, 2, h);
    for (let j = 0; j < h; j += 64) x.fillRect(0, j, w, 2);
  }), { roughness: 0.9 });
  const white = kit.M("#f4f3f0", undefined, { roughness: 0.7 });
  const glassRoof = new THREE.MeshStandardMaterial({ color: "#b9cfdc", transparent: true, opacity: 0.2, roughness: 0.25, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
  const rail = new THREE.MeshStandardMaterial({ color: "#d8eef7", transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  const GY = 26;
  const floorM = kit.M("#e3d8c4", undefined, { roughness: 0.6 });
  const under = kit.M("#fff4dc", undefined, night ? { emissive: new THREE.Color("#ffd89a"), emissiveIntensity: 1.1, side: THREE.DoubleSide } : { side: THREE.DoubleSide });
  // ── 바닥 (앞 = +z, 남서쪽 여의대로·공원 쪽) ──
  b.box(HX * 2 + 30, 0.1, HZ * 2 + 34, kit.m.paving, 0, 0, 0, 0, [16, 12]);
  // ── 긴 면 둘 ──
  const xs = [-HX, ...PIERS, HX];
  for (const s of [1, -1] as const) {
    const zf = s * HZ;
    for (let i = 0; i < 4; i++) {
      const x0 = xs[i] + (i ? 3.75 : 3), x1 = xs[i + 1] - (i < 3 ? 3.75 : 3), bw = x1 - x0, cx = (x0 + x1) / 2;
      const fz = zf - s * 0.3;
      b.box(bw, 6.5, 0.6, shop, cx, 0, fz, 0, [bw / 20, 1]);
      b.box(bw, 16.5, 0.6, rib, cx, 6.5, fz, 0, [bw / 8, 1]);
      b.box(bw, 8, 0.6, cur, cx, 23, fz - s * 0.8, 0, [bw / 24, 1]);
      for (let x = x0 + 1; x < x1; x += 2) b.box(0.22, 8, 0.9, pier, x, 23, zf - s * 0.2);
      b.box(bw, 0.4, 2, white, cx, 22.8, zf - s * 0.6);
      b.box(bw, 1.5, 0.6, strip, cx, 31, fz - s * 0.6);
      b.box(bw, 7.5, 0.8, grill, cx, 32.5, fz, 0, [Math.round(bw / 5.6), 1]);
      b.box(bw, 0.5, 1.2, pier, cx, 40, zf - s * 0.4);
    }
    // 앞면 가운데 칸 출입구 차양
    if (s === 1) {
      b.box(18, 0.5, 4.5, kit.M("#cfcbd3", undefined, { metalness: 0.4, roughness: 0.4 }), 20.5, 6, zf + 2.2);
      b.box(10, 0.7, 0.15, glow("#ffffff", 1.2), 20.5, 5.2, zf + 0.25);
    }
    // 흰 기둥 + 청록 유리 코어 + 빨간 마스트·줄
    for (const px of PIERS) {
      b.box(7.5, H + 0.5, 2.4, pier, px, 0, zf - s * 0.2);
      b.box(0.5, 24, 0.4, red, px - 3.9, 0, zf + s * 0.9);
      b.box(6, 14, 5, core, px, 23, zf + s * 2.6, 0, [1, 1]);
      b.box(6.4, 0.6, 5.4, pier, px, 37, zf + s * 2.6);
      const c = zf + s * 2.6, top = V(px, H + 11, c + s * 1.0);
      const legs = [V(px - 2.8, 37.6, c - s * 1.8), V(px + 2.8, 37.6, c - s * 1.8), V(px, 37.6, c + s * 2.2)];
      for (const l of legs) b.add(beam(l, top, 0.45, 0.45), red);
      for (let k = 0; k < 5; k++) {
        const t0 = k / 5, t1 = (k + 1) / 5;
        const at = (l: THREE.Vector3, t: number) => l.clone().lerp(top, t);
        for (let j = 0; j < 3; j++) {
          const a = legs[j], n = legs[(j + 1) % 3];
          b.add(beam(at(a, t0), at(n, t0), 0.2, 0.2), red);
          b.add(beam(at(a, t0), at(n, t1), 0.16, 0.16), red);
        }
      }
      for (const sx of [-1, 1]) b.add(beam(V(px + sx * 2.6, 37, zf + s * 0.6), V(px + sx * 3.4, 1, zf + s * 0.9), 0.12, 0.12), red);
    }
    for (const px of [-HX, HX]) b.box(6, H + 0.5, 2.4, pier, px - Math.sign(px) * 3, 0, zf - s * 0.2);
    // THE HYUNDAI 글자 (가운데 칸 위 띠)
    const lt = ctex(1024, 128, (x, w, h) => {
      x.clearRect(0, 0, w, h);
      x.fillStyle = "#ffffff";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.font = "600 100px 'Helvetica Neue', Arial, sans-serif";
      x.shadowColor = "rgba(0,0,0,0.45)";
      x.shadowBlur = 6;
      x.fillText("THE HYUNDAI", w / 2, h / 2 + 4);
    }, false);
    const lm = new THREE.MeshStandardMaterial({ map: lt, transparent: true, depthWrite: false, emissive: new THREE.Color(night ? "#ffffff" : "#000000"), emissiveMap: lt, emissiveIntensity: night ? 1.4 : 0 });
    const lp = new THREE.Mesh(new THREE.PlaneGeometry(27, 3.4), lm);
    lp.position.set(s * 20.5, 36.2, zf + s * 0.6);
    if (s < 0) lp.rotation.y = Math.PI;
    g.add(lp);
  }
  // ── 짧은 면 둘 ──
  for (const sx of [1, -1]) {
    const xf = sx * HX - sx * 0.3;
    const d = HZ * 2 - 6;
    b.box(0.6, 6.5, d, shop, xf, 0, 0, 0, [d / 20, 1]);
    b.box(0.6, 26, d, rib, xf, 6.5, 0, 0, [d / 8, 1]);
    b.box(0.8, 7.5, d, grill, xf, 32.5, 0, 0, [Math.round(d / 5.6), 1]);
    b.box(1.2, 0.5, d, pier, sx * HX - sx * 0.4, 40, 0);
  }
  // ── 지붕 (가운데 천창 자리만 비움) + 설비 ──
  const RT = 39.4;
  b.box(HX * 2 - 2, 0.6, HZ - SZ - 1, roofM, 0, RT, (HZ + SZ) / 2 - 0.5, 0, [20, 3]);
  b.box(HX * 2 - 2, 0.6, HZ - SZ - 1, roofM, 0, RT, -(HZ + SZ) / 2 + 0.5, 0, [20, 3]);
  for (const sx of [1, -1]) b.box(HX - AX - 1, 0.6, SZ * 2, roofM, sx * (HX + AX) / 2 - sx * 0.5, RT, 0, 0, [2, 5]);
  for (const [x, z, w, d] of [[-72, 34, 10, 8], [72, -34, 10, 8], [-30, 36, 14, 6], [34, -38, 14, 6], [70, 36, 8, 8], [-70, -36, 8, 8], [0, 40, 18, 5], [-50, -40, 12, 5]] as const) b.box(w, 3.2, d, grill, x, 40, z, 0, [w / 5, 1]);
  // ── 긴 유리 천창 (박공) + 흰 삼각 트러스 ──
  const RH = 5;
  for (const s of [1, -1]) {
    const pg = new THREE.PlaneGeometry(AX * 2, Math.hypot(AZ, RH));
    pg.rotateX(-Math.PI / 2 + s * Math.atan2(RH, AZ));
    pg.translate(0, H + RH / 2, s * AZ / 2);
    g.add(new THREE.Mesh(pg, glassRoof));
  }
  for (let x = -AX; x <= AX + 0.1; x += 6.5) {
    for (const s of [1, -1]) {
      b.add(beam(V(x, H, s * AZ), V(x, H + RH, 0), 0.35, 0.45), white);
      b.add(beam(V(x, H, s * AZ), V(x, H - 2.2, s * AZ * 0.45), 0.18, 0.18), white);
    }
    b.add(beam(V(x, H - 2.2, -AZ * 0.45), V(x, H - 2.2, AZ * 0.45), 0.2, 0.2), white);
    b.box(0.16, RH + 2.2, 0.16, white, x, H - 2.2, 0);
  }
  for (const s of [1, -1]) {
    const sg2 = new THREE.PlaneGeometry(AX * 2, Math.hypot(SZ - AZ, 2.5));
    sg2.rotateX(-Math.PI / 2 - s * Math.atan2(2.5, SZ - AZ));
    sg2.translate(0, H + 1.25, s * (AZ + SZ) / 2);
    g.add(new THREE.Mesh(sg2, glassRoof));
    for (let x = -AX; x <= AX + 0.1; x += 3.25) {
      b.add(beam(V(x, H + 2.5, s * AZ), V(x, H, s * SZ), 0.18, 0.25), white);
      if (Math.round(x / 3.25) % 2 === 0) b.add(beam(V(x, H + 2.5, s * AZ), V(x, H - 3, s * (AZ + 3)), 0.14, 0.14), white);
    }
    b.add(beam(V(-AX, H + 2.5, s * AZ), V(AX, H + 2.5, s * AZ), 0.3, 0.3), white);
    b.add(beam(V(-AX, H, s * SZ), V(AX, H, s * SZ), 0.4, 0.4), white);
  }
  for (const z of [-AZ, 0, AZ]) b.add(beam(V(-AX, z ? H : H + RH, z), V(AX, z ? H : H + RH, z), 0.4, 0.5), white);
  // 빈 마당 안쪽 벽 (위층 흰 줄눈 벽)
  const wallT = ctex(256, 256, (x, w, h) => {
    x.fillStyle = "#f3f2ef";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "rgba(150,150,150,0.25)";
    for (let i = 0; i < w; i += 8) x.fillRect(i, 0, 2, h);
  });
  const iwall = kit.M("#ffffff", wallT, { roughness: 0.8 });
  for (const s of [1, -1]) {
    b.box(AX * 2, 14, 0.4, iwall, 0, 26, s * (SZ + 0.2), 0, [AX / 4, 1]);
    b.box(AX * 2, 0.6, SZ - AZ, floorM, 0, GY - 0.6, s * (AZ + SZ) / 2);
  }
  b.box(0.4, 14, SZ * 2, iwall, AX + 0.2, 26, 0, 0, [SZ / 4, 1]);
  // ── 서쪽: 1층까지 뚫린 빈 마당 (층마다 조금씩 어긋난 곡선 회랑) ──
  const shopIn = litWall(kit, night, "#efe9df", 10, 1, 6);
  for (const s of [1, -1]) b.box(AX, 26, 0.4, shopIn, -AX / 2, 0, s * (AZ + 0.2), 0, [6, 4]);
  b.box(0.4, 26, AZ * 2, iwall, -AX - 0.2, 0, 0, 0, [AZ / 4, 2]);
  b.box(0.4, 14, SZ * 2, iwall, -AX - 0.2, 26, 0, 0, [SZ / 4, 1]);
  b.box(0.4, 26, AZ * 2, shopIn, 0.8, 0, 0, 0, [3, 4]);
  b.box(AX, 0.4, AZ * 2, kit.m.paving, -AX / 2, 0, 0, 0, [8, 4]);
  const stadium = (cx: number, cz: number, hl: number, r: number) => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; pts.push([cx + hl + Math.cos(a) * r, cz + Math.sin(a) * r]); }
    for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + (i / 12) * Math.PI; pts.push([cx - hl + Math.cos(a) * r, cz + Math.sin(a) * r]); }
    return pts;
  };
  const band = (pts: [number, number][], y0: number, h: number) => {
    const p: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
      p.push(ax, y0, az, bx, y0, bz, bx, y0 + h, bz, ax, y0, az, bx, y0 + h, bz, ax, y0 + h, az);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    return geo;
  };
  const fascia = kit.M("#fbfaf7", undefined, { roughness: 0.6, side: THREE.DoubleSide });
  for (let f = 1; f <= 5; f++) {
    const y = f * 6.5;
    const off = [0, 2, -1.5, 1.5, -2, 1][f];
    const hole = stadium(-33 + off, off * 0.5, 22 - (f % 2) * 2, 8.5 - (f % 2));
    const sh = new THREE.Shape();
    sh.moveTo(-AX, 0);
    sh.lineTo(0.6, 0);
    sh.lineTo(0.6, -AZ * 2);
    sh.lineTo(-AX, -AZ * 2);
    sh.closePath();
    const hp = new THREE.Path();
    hole.forEach(([x, z], i) => (i ? hp.lineTo(x, -(z + AZ)) : hp.moveTo(x, -(z + AZ))));
    sh.holes.push(hp);
    const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false, curveSegments: 4 });
    sg.rotateX(-Math.PI / 2);
    sg.translate(0, y - 0.5, -AZ);
    if (f < 4) b.add(sg, floorM);
    b.add(band(hole, y - 1.1, 1.1), fascia);
    b.add(band(hole, y - 1.25, 0.15), under);
    b.add(band(hole, y, 1.1), rail);
  }
  // 1층 폭포 (워터폴 가든: 12m) + 연못 + 풀
  const fall = new THREE.MeshStandardMaterial({ color: "#eef8ff", transparent: true, opacity: 0.8, roughness: 0.2, emissive: new THREE.Color(night ? "#7cc0ff" : "#000"), emissiveIntensity: night ? 0.8 : 0 });
  b.box(1.5, 13, 16, sm.rock, -AX + 1.5, 0, 0);
  b.box(0.4, 12.2, 12, fall, -AX + 2.5, 0.6, 0);
  b.box(8, 0.5, 18, water(night), -AX + 6.5, 0.4, 0);
  for (let i = 0; i < 8; i++) bigTree(b, sm.bark, sm.leaf, -AX + 11 + (i % 2) * 2, -8 + i * 2.3, 2.2, 1.2, 70 + i, 0.4);
  // 1층 빈 마당 가운데 화단·의자
  for (const [x, z] of [[-40, 0], [-24, 2], [-12, -1]] as const) {
    b.box(6, 0.6, 3, kit.M("#d6d0c4"), x, 0.4, z);
    bigTree(b, sm.bark, sm.leaf, x, z, 4.5, 2.4, 90 + x, 1);
  }
  // ── 동쪽: 5층 사운즈 포레스트 ──
  b.box(AX - 1.5, 0.6, AZ * 2, kit.m.paving, (AX + 1.5) / 2, GY - 0.6, 0, 0, [8, 4]);
  // 6층 난간 (양옆 위층 발코니)
  for (const s of [1, -1]) {
    b.box(AX * 2, 0.6, SZ - AZ, floorM, 0, 32.4, s * (AZ + SZ) / 2);
    b.box(AX * 2, 1.2, 0.3, white, 0, 31.8, s * AZ);
    b.box(AX * 2, 0.2, SZ - AZ - 0.4, under, 0, 32.2, s * (AZ + SZ) / 2);
    b.box(AX * 2, 1.1, 0.06, rail, 0, 33, s * AZ);
    for (let x = -AX + 4; x < AX; x += 9) b.box(5, 2.6, 0.3, litWall(kit, night, "#f2efe9", 2, 1, 40 + x), x, 33, s * (SZ - 0.1));
  }
  // 흰 천막 역피라미드 천장 (빨간 모서리, 가운데 천창 구멍)
  for (const cx of [24, 50]) {
    const cg = new THREE.CylinderGeometry(9.8, 2.4, 4.4, 4, 1, true).rotateY(Math.PI / 4);
    cg.scale(1.1, 1, 1.35);
    cg.translate(cx, H - 2.6, 0);
    b.add(cg, kit.M("#f7f5ef", undefined, { roughness: 0.9, side: THREE.DoubleSide }));
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) b.add(beam(V(cx + sx * 7.6, H - 0.4, sz * 9.4), V(cx + sx * 1.9, H - 4.8, sz * 2.3), 0.15, 0.15), red);
  }
  // 온실 정자 (가운데 큰 새장 모양 철골 + 양옆 작은 둥근 지붕 정자)
  const iron = kit.M("#5d6670", undefined, { metalness: 0.5, roughness: 0.45 });
  const leaf2 = kit.M("#3f7a3a", undefined, { roughness: 0.95, flatShading: true });
  // 가운데 큰 온실: 곧은 벽(4.5m) 위에 둥근 지붕(꼭대기 10m), 세로 갈비·가로 테
  const cageX = 38, cw = 8, cd = 6.5, wallH = 4.5;
  const domeY = (x: number, z: number) => GY + wallH + 5.2 * Math.sqrt(Math.max(0, 1 - (x / cw) ** 2 * 0.55 - (z / cd) ** 2));
  for (let i = -5; i <= 5; i++) {
    const x = (i / 5) * cw;
    let prev: THREE.Vector3 | null = null;
    for (let k = 0; k <= 12; k++) {
      const z = -cd + (k / 12) * cd * 2;
      const p = V(cageX + x, domeY(x, z), z);
      if (prev) b.add(beam(prev, p, 0.07, 0.07), iron);
      prev = p;
    }
    for (const sz of [-1, 1]) b.box(0.1, wallH, 0.1, iron, cageX + x, GY, sz * cd);
  }
  for (let k = -4; k <= 4; k++) {
    const z = (k / 4) * cd * 0.999;
    let prev: THREE.Vector3 | null = null;
    for (let i = 0; i <= 12; i++) {
      const x = -cw + (i / 12) * cw * 2;
      const p = V(cageX + x, domeY(x, z), z);
      if (prev) b.add(beam(prev, p, 0.07, 0.07), iron);
      prev = p;
    }
    for (const sx of [-1, 1]) b.box(0.1, wallH, 0.1, iron, cageX + sx * cw, GY, z);
  }
  for (const y of [1.2, wallH]) for (const s2 of [-1, 1]) {
    b.add(beam(V(cageX - cw, GY + y, s2 * cd), V(cageX + cw, GY + y, s2 * cd), 0.1, 0.1), iron);
    b.add(beam(V(cageX + s2 * cw, GY + y, -cd), V(cageX + s2 * cw, GY + y, cd), 0.1, 0.1), iron);
  }
  b.box(cw * 2, 0.3, cd * 2, kit.M("#cdbfa6"), cageX, GY, 0);
  for (const [x, z] of [[-5, -3], [5, 3], [-5, 3], [5, -3]] as const) bigTree(b, sm.bark, leaf2, cageX + x, z, 3.6, 1.6, 700 + x * 3 + z, GY + 0.3);
  b.box(7, 1.2, 2.5, glow("#ffd590", 1.2), cageX, GY + 2.8, 0);
  b.box(7.4, 0.25, 2.9, kit.M("#7a5a3a"), cageX, GY + 4, 0);
  const slate = kit.M("#6c7886", undefined, { metalness: 0.4, roughness: 0.5 });
  for (const [x, z] of [[14, -9], [14, 9], [60, -9], [60, 9]] as const) {
    b.box(4, 1, 3, slate, x, GY, z);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) b.box(0.12, 2.6, 0.12, iron, x + sx * 1.9, GY + 1, z + sz * 1.4);
    b.add(new THREE.CylinderGeometry(1.6, 1.6, 4, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(x, GY + 3.6, z), slate);
    bigTree(b, sm.bark, sm.leaf, x, z, 2.4, 1.1, 300 + x + z, GY + 1);
  }
  // 나무·화단·카페 탁자
  const r = rng(77);
  for (let i = 0; i < 22; i++) {
    const x = 4 + r() * (AX - 8), z = (r() < 0.5 ? -1 : 1) * (6 + r() * 7);
    if (Math.abs(x - cageX) < cw + 2 && Math.abs(z) < cd + 1.5) continue;
    bigTree(b, sm.bark, r() < 0.5 ? sm.leaf : leaf2, x, z, 4 + r() * 2.5, 1.8 + r(), 400 + i, GY);
  }
  for (let x = 6; x < AX - 2; x += 7) for (const s of [1, -1]) b.box(5, 0.7, 1.6, kit.M("#8d9298"), x, GY, s * (AZ - 3.5));
  const tbl = kit.M("#2f4a3c", undefined, { metalness: 0.4 });
  for (let i = 0; i < 26; i++) {
    const x = 8 + r() * (AX - 14), z = (r() - 0.5) * 9;
    if (Math.abs(x - cageX) < cw + 1) continue;
    b.add(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 10).translate(x, GY + 0.75, z), tbl);
    b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 5).translate(x, GY + 0.37, z), tbl);
    for (const a of [0, 2.1, 4.2]) b.box(0.4, 0.45, 0.4, tbl, x + Math.cos(a + i) * 0.8, GY, z + Math.sin(a + i) * 0.8);
  }
  // ── 앞 보도 가로수 ──
  for (let x = -HX + 4; x <= HX - 4; x += 11) {
    bigTree(b, sm.bark, sm.leaf, x, HZ + 9, 7, 2.8, 500 + x, 0);
    bigTree(b, sm.bark, sm.leaf, x + 5, -HZ - 9, 6, 2.5, 600 + x, 0);
  }
  b.build(g);
  addLights(g, night, [[20, 10, HZ + 30, 20, 12, HZ], [-40, 10, HZ + 30, -40, 12, HZ], [38, H + 12, 0, 38, GY, 0], [-35, H + 12, 0, -40, 0, 0]], "#fff1d0", 1.4);
  return {
    group: g,
    keep: [HX + 3, HZ + 3],
    walk: [[-HX, HZ + 4, HX, HZ + 12, 0.1], [-58, -6, -8, 6, 0.4], [6, -12, AX - 4, 12, GY]],
    path: 14,
    off: [-4.7, -5.8],
    cam: { yaw: 0.5, lift: 0.75 },
  };
}

// ───────────────── 연트럴파크 (경의선숲길): 옛 철길 자리 긴 잔디 공원 + 남겨 둔 철로 + 양옆 카페 ─────────────────
function yeontral(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const L = 70, PW = 14;
  b.box(PW * 2, 0.2, L * 2, sm.grass, 0, 0, 0);
  for (const sx of [-1, 1]) {
    b.box(8, 0.1, L * 2, kit.M("#5d6166"), sx * (PW + 4), 0, 0);
    shopRow(b, kit, night, sx * (PW + 8), -L, L, sx === 1 ? -1 : 1, [2, 4], 40 + sx, ["#f1ebe0", "#e9e3f2", "#e3f1ea", "#f6e6d8", "#d9d6cd"]);
  }
  // 산책길 (굽이) + 철로 조각
  const path: [number, number][] = [];
  for (let z = -L; z <= L; z += 4) path.push([Math.sin(z * 0.05) * 6, z]);
  b.add(ribbon(path, 3.2, () => 0.24), kit.M("#d9cdb4"));
  const rail = kit.M("#7b858c", undefined, { metalness: 0.6, roughness: 0.4 });
  for (const [z0, z1] of [[-60, -36], [20, 44]]) {
    for (let z = z0; z < z1; z += 0.8) b.box(2.6, 0.15, 0.3, kit.M("#6a4a33"), 8, 0.2, z);
    for (const sx of [-0.7, 0.7]) b.box(0.12, 0.15, z1 - z0, rail, 8 + sx, 0.35, (z0 + z1) / 2);
  }
  // 옛 신호기
  b.add(new THREE.CylinderGeometry(0.12, 0.12, 4, 6).translate(10.5, 2.2, 30), rail);
  b.box(0.6, 1.2, 0.3, kit.M("#222"), 10.5, 3.6, 30);
  b.add(new THREE.SphereGeometry(0.16, 8, 6).translate(10.5, 4.4, 30.2), glowM(kit, night, "#ff4040", 2));
  // 잔디에 앉은 사람 (돗자리)
  const r = rng(4);
  for (let i = 0; i < 12; i++) b.box(2, 0.05, 1.6, kit.M(COLS[i % COLS.length]), -9 + r() * 6, 0.22, -60 + r() * 120);
  b.build(g);
  addLights(g, night, [[0, 8, 40, 0, 0, 0], [0, 8, -40, 0, 0, -10]], "#ffe3b0", 1);
  return { group: g, keep: [PW + 18, L], walk: [[-2, -L + 2, 2, L - 2, 0.24], [-11, -60, -5, 60, 0.2]], noTree: (x) => Math.abs(x) > 6 && Math.abs(x) < PW + 22, path: 0, cam: { yaw: 0.35 } };
}

// ───────────────── 봉은사 미륵대불: 연꽃 대좌 위 23m 화강암 입상 + 연등 줄 + 뒤로 무역센터 빌딩 ─────────────────
function maitreya(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  b.box(80, 0.1, 80, kit.m.paving, 0, 0, 0, 0, [8, 8]);
  // 불상 (만든 뒤 높이 23m에 맞춤)
  const st = new THREE.Group();
  const sb = new Batch();
  standingGuanyin(sb, kit.M("#e6e2d8", undefined, { roughness: 0.8 }), kit.m.granite);
  sb.build(st);
  const bx = new THREE.Box3().setFromObject(st);
  st.scale.setScalar(23 / (bx.max.y - bx.min.y));
  st.position.set(0, 2.4, -14);
  g.add(st);
  b.box(18, 2.4, 18, kit.m.granite, 0, 0, -14, 0, [4, 0.6]);
  for (let i = 0; i < 4; i++) b.box(6, 0.6 * (i + 1), 1, kit.m.stoneLight, 0, 0, -4 - i);
  // 연등 줄 (마당 위)
  lanterns(g, night, -28, 2, 20, 5, 2.9, 5, 5, 8, 0.6);
  for (const x of [-30, 30]) for (let z = 2; z <= 22; z += 5) b.box(0.15, 5, 0.15, kit.M("#666"), x, 0, z);
  // 옆 전각 + 나무
  templeHall(kit, b, { xw: [3, 3.4, 3], zw: [3, 3], x: -24, z: -18, y: 0, colH: 3.6, roofH: 3, over: 1.4, type: "hipgable", plat: 0.8, bracket: 0.7 });
  for (const [x, z, s] of [[24, -20, 1], [26, -4, 2], [-28, 30, 3], [28, 30, 4]] as const) bigTree(b, sm.bark, sm.leaf, x, z, 11, 6, s);
  // 뒤로 무역센터 (높은 유리 빌딩)
  const gl = kit.M("#ffffff", glassTex({ glass: "#4f6f8a", glass2: "#86a7c2", mullion: "#dfe6ec", floors: 20, cols: 12, lit: night ? "#ffe2a8" : undefined, seed: 8 }), { roughness: 0.2, metalness: 0.3 });
  b.box(22, 48, 22, gl, 30, 0, -48, 0, [3, 5]);
  b.box(26, 26, 22, gl, -30, 0, -50, 0, [3, 3]);
  b.build(g);
  addLights(g, night, [[0, 1, 10, 0, 14, -14], [-10, 1, 6, 0, 20, -14]], "#ffe1a8", 1.6);
  return { group: g, keep: [34, 32], walk: [[-24, 0, 24, 26, 0.1]], path: 8, cam: { yaw: 0.4, lift: 0.75 } };
}

// ───────────────── 코엑스 K-POP 광장 파도 전광판: 건물 모서리 ㄱ자 화면 속에서 출렁이는 파도 (착시) ─────────────────
function coexWave(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  b.box(120, 0.1, 120, kit.m.paving, 0, 0, 0, 0, [10, 10]);
  for (const [w, d, x, z] of [[120, 14, 0, 40], [14, 120, 40, 0]] as const) b.box(w, 0.12, d, kit.M("#4f5357"), x, 0, z);
  // 건물: 모서리(x -36..0, z -36..0, y 8..28)를 비워 화면 상자로
  const wallM = kit.M("#ffffff", glassTex({ glass: "#3e4c5a", glass2: "#5d6e80", mullion: "#c8ced3", floors: 8, cols: 12, lit: night ? "#ffd9a0" : undefined, seed: 4 }), { roughness: 0.25, metalness: 0.35 });
  const S = 36, Y0 = 8, Y1 = 28, TOP = 34;
  b.box(30, TOP, 66, wallM, -S - 15, 0, -S + 3, 0, [3, 3]);
  b.box(S, TOP, 30, wallM, -S / 2, 0, -S - 15, 0, [3, 3]);
  b.box(S, Y0, S, wallM, -S / 2, 0, -S / 2, 0, [3, 1]);
  b.box(S, TOP - Y1, S, wallM, -S / 2, Y1, -S / 2, 0, [3, 1]);
  // 화면 속: 짙은 파란 벽 + 출렁이는 물 (꼭짓점을 매 프레임 움직임)
  const deep = new THREE.MeshStandardMaterial({ color: "#0b2a4a", roughness: 0.6, emissive: new THREE.Color("#0b2a4a"), emissiveIntensity: 0.6 });
  b.box(0.5, Y1 - Y0, S, deep, -S, Y0, -S / 2);
  b.box(S, Y1 - Y0, 0.5, deep, -S / 2, Y0, -S);
  const N = 28;
  const wg = new THREE.PlaneGeometry(S - 1, S - 1, N, N).rotateX(-Math.PI / 2).translate(-S / 2, 0, -S / 2);
  const wm = new THREE.MeshStandardMaterial({ color: "#2f8fd8", roughness: 0.15, metalness: 0.2, emissive: new THREE.Color("#1d6fb8"), emissiveIntensity: 0.8, flatShading: true });
  const wave = new THREE.Mesh(wg, wm);
  g.add(wave);
  const wp = wg.getAttribute("position") as THREE.BufferAttribute;
  const base = Float32Array.from(wp.array as Float32Array);
  // 화면 유리 + 테두리
  const glass = new THREE.MeshStandardMaterial({ color: "#cfe8ff", transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false });
  b.box(0.2, Y1 - Y0, S, glass, 0, Y0, -S / 2);
  b.box(S, Y1 - Y0, 0.2, glass, -S / 2, Y0, 0);
  const frame = kit.M("#1a1d20");
  for (const y of [Y0, Y1]) {
    b.box(0.6, 0.6, S, frame, 0, y - 0.3, -S / 2);
    b.box(S, 0.6, 0.6, frame, -S / 2, y - 0.3, 0);
  }
  b.box(0.6, Y1 - Y0, 0.6, frame, 0, Y0, 0);
  // 광장 (나무 화분·벤치)
  for (let i = 0; i < 6; i++) b.box(3, 0.6, 1, kit.m.wood, 10 + i * 6, 0, 14);
  b.build(g);
  addLights(g, night, [[20, 2, 20, -10, 18, -10]], "#bfe0ff", 1);
  return {
    group: g,
    keep: [44, 44],
    walk: [[2, 4, 30, 30, 0.1]],
    path: 0,
    noTree: (x, z) => x < 4 && z < 4,
    cam: { yaw: 0.78, lift: 0.55 },
    update: (t) => {
      const a = wp.array as Float32Array;
      for (let i = 0; i < wp.count; i++) {
        const x = base[i * 3], z = base[i * 3 + 2];
        const d = (-x - z) / (S * 2);
        const crest = Math.max(0, Math.sin(d * 7 - t * 1.6)) ** 3;
        a[i * 3 + 1] = Y0 + 4 + crest * 12 * (0.4 + d) + Math.sin(x * 0.3 + t * 2) * 0.4;
      }
      wp.needsUpdate = true;
      wg.computeVertexNormals();
    },
  };
}

// ───────────────── 동대문 패션타운: 유리 쇼핑 타워들 + 반원 지붕 탑 + 평화시장 긴 상가 + 밤 노점 ─────────────────
function dongdaemunFashion(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  b.box(120, 0.1, 120, kit.M("#5d6166"), 0, 0, 0);
  b.box(120, 0.12, 30, kit.m.paving, 0, 0, 20, 0, [10, 3]);
  const gl = (c1: string, c2: string, f: number, seed: number) => kit.M("#ffffff", glassTex({ glass: c1, glass2: c2, mullion: "#dfe6ec", floors: f, cols: 10, lit: night ? "#ffe2a8" : undefined, seed }), { roughness: 0.2, metalness: 0.3 });
  // 두타 같은 큰 유리 타워 (위가 비스듬)
  b.box(34, 56, 30, gl("#2e3d4c", "#4f6a85", 18, 1), -32, 0, -28, 0, [3, 5]);
  const cap = new THREE.CylinderGeometry(0.01, 26, 12, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.8).translate(-32, 62, -28);
  b.add(cap, kit.M("#cfd6dc", undefined, { metalness: 0.5 }));
  // 반원 지붕 탑
  b.box(30, 44, 26, gl("#6d8aa3", "#9db5c9", 14, 2), 18, 0, -30, 0, [3, 4]);
  b.add(new THREE.CylinderGeometry(15, 15, 26, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(18, 44, -30), kit.M("#3c82c4", undefined, { roughness: 0.4 }));
  b.box(26, 34, 24, gl("#7d6a5a", "#a89080", 11, 3), 46, 0, -14, 0, [3, 3]);
  // 큰 전광판
  b.box(0.4, 12, 24, glowM(kit, night, "#ff4f7b", 1.2), 3.2, 28, -30);
  // 평화시장 (청계천 쪽 긴 낮은 상가)
  b.box(110, 12, 12, litWall(kit, night, "#d8d0c2", 20, 3, 9, "#7d7469"), 0, 0, 46, 0, [10, 1]);
  for (let x = -50; x < 54; x += 8) b.box(6, 1.2, 0.3, glowM(kit, night, COLS[Math.abs(x) % COLS.length], 1), x, 3.6, 39.8);
  // 밤 노점 줄
  const pts: [number, number][] = [];
  for (let x = -48; x <= 48; x += 6) pts.push([x, 26]);
  stalls(b, kit, night, pts, 12, true);
  b.build(g);
  addLights(g, night, [[0, 20, 40, -32, 40, -28], [30, 20, 40, 18, 40, -30]], "#ffd8a8", 1.6);
  return { group: g, keep: [58, 54], walk: [[-55, 14, 55, 34, 0.12]], path: 0, cam: { yaw: 0.4, lift: 0.75 } };
}

// ───────────────── 을지로 골목 (힙지로·노가리 골목): 인쇄소·공구 골목 + 낡은 간판·네온 + 골목 가득 플라스틱 탁자 ─────────────────
function euljiro(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  b.box(90, 0.1, 110, kit.M("#7d7b76", undefined, { roughness: 1 }), 0, 0, 0);
  const walls = ["#b9b2a6", "#a8a196", "#c9c1b2", "#9aa3ad", "#bfb5a3"];
  for (const x of [-4, 4]) shopRow(b, kit, night, x, -50, 50, x < 0 ? 1 : -1, [2, 4], 70 + x, walls, 12);
  for (const x of [-30, 30]) shopRow(b, kit, night, x, -50, 50, x < 0 ? -1 : 1, [3, 5], 80 + x, walls, 12);
  // 인쇄소 앞 종이 뭉치·수레
  const paper = kit.M("#f4f1ea");
  const r = rng(5);
  for (let z = -44; z < 44; z += 7) {
    if (r() < 0.5) b.box(1.2, 1.1, 1.0, paper, -2.6, 0, z);
    if (r() < 0.4) b.add(new THREE.CylinderGeometry(0.5, 0.5, 1.2, 12).rotateZ(Math.PI / 2).translate(2.6, 0.5, z + 2), paper);
  }
  // 노가리 골목: 플라스틱 탁자 + 의자 + 맥주 상자
  const tbl = ["#2f6fd6", "#e8505b", "#f2a51a"];
  for (let z = 6; z < 46; z += 3.2) {
    b.add(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 12).translate(0, 0.75, z), kit.M(tbl[Math.floor(r() * 3)]));
    b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.75, 6).translate(0, 0.37, z), kit.M("#888"));
    for (const a of [0, 1.6, 3.2, 4.8]) b.add(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 8).translate(Math.cos(a) * 0.85, 0.21, z + Math.sin(a) * 0.85), kit.M(tbl[Math.floor(r() * 3)]));
    if (r() < 0.4) b.box(0.6, 0.5, 0.4, kit.M("#3a8f4a"), 1.6, 0, z + 1);
  }
  // 골목 위 전선 + 전구
  const bulb = kit.M("#fff3c4", undefined, night ? { emissive: new THREE.Color("#ffd98a"), emissiveIntensity: 2.2 } : {});
  for (let z = -48; z <= 48; z += 6) {
    b.add(beam(V(-4, 6.5, z), V(4, 6.2, z + 2), 0.03, 0.03), kit.M("#222"));
    if (z > 0) b.add(new THREE.SphereGeometry(0.2, 8, 6).translate(0, 6.1, z + 1), bulb);
  }
  sign(g, "을지로 노가리 골목", false, 5.5, 0, 5.2, 48);
  b.build(g);
  addLights(g, night, [[0, 9, 30, 0, 0, 20], [0, 9, -20, 0, 0, -30]], "#ffcf8a", 1.3);
  return { group: g, keep: [36, 52], walk: [[-2.5, -48, 2.5, 48, 0.1], [-26, -48, -22, 48, 0.1], [22, -48, 26, 48, 0.1]], path: 0, cam: { yaw: 0.4, lift: 1.05 } };
}

// ───────────────── 신사동 가로수길: 노란 은행나무 줄 두 차선 길 + 유리 정면 가게·카페 테라스 ─────────────────
function garosugil(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const L = 70;
  b.box(10, 0.1, L * 2, kit.M("#4f5357"), 0, 0, 0);
  for (const sx of [-1, 1]) b.box(5, 0.16, L * 2, kit.m.paving, sx * 7.5, 0, 0, 0, [1, 14]);
  for (let z = -L + 4; z < L; z += 8) b.box(0.25, 0.12, 4, kit.M("#e8e8e8"), 0, 0, z);
  const r = rng(8);
  for (const sx of [-1, 1])
    for (let z = -L + 2; z < L - 6; ) {
      const w = 8 + r() * 5, f = 2 + Math.floor(r() * 3), hh = f * 3.6;
      const gl = kit.M("#ffffff", glassTex({ glass: "#3f5d78", glass2: "#86a7c2", mullion: ["#f4f1ea", "#2f3640", "#d8c2a8", "#ffffff"][Math.floor(r() * 4)], floors: f, cols: 3, lit: night ? "#ffd59a" : undefined, seed: Math.round(z * 3 + sx) }), { roughness: 0.2, metalness: 0.3 });
      b.box(12, hh, w - 0.3, gl, sx * 16, 0, z + w / 2, 0, [1, 1]);
      b.box(0.3, 0.8, w * 0.5, glowM(kit, night, COLS[Math.floor(r() * COLS.length)], 1), sx * 9.9, hh - 1.2, z + w / 2);
      if (r() < 0.4) for (const dz of [-1.5, 1.5]) b.add(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 10).translate(sx * 8.4, 0.9, z + w / 2 + dz), kit.M("#ffffff"));
      z += w;
    }
  // 은행나무 (노란 원뿔 수관)
  const gold = kit.M("#f2c12e", undefined, { roughness: 0.9, flatShading: true, ...(night ? { emissive: new THREE.Color("#a07a10"), emissiveIntensity: 0.25 } : {}) });
  for (const sx of [-1, 1])
    for (let z = -L + 4; z < L; z += 7) {
      b.add(new THREE.CylinderGeometry(0.18, 0.28, 4, 6).translate(sx * 5.4, 2, z), stoneMats(kit, night).bark);
      b.add(new THREE.ConeGeometry(2.2, 6.5, 8).translate(sx * 5.4, 6.2, z), gold);
      b.add(new THREE.SphereGeometry(0.8, 6, 4).translate(sx * 5.4 + 0.3, 0.2, z + 0.4).scale(1, 0.1, 1), gold);
    }
  b.build(g);
  addLights(g, night, [[0, 10, 40, 0, 0, 0], [0, 10, -40, 0, 0, -10]], "#ffe3b0", 1);
  return { group: g, keep: [24, L], walk: [[-9.5, -L + 2, -5.6, L - 2, 0.16], [5.6, -L + 2, 9.5, L - 2, 0.16]], path: 0, noTree: (x) => Math.abs(x) < 26, cam: { yaw: 0.3, lift: 0.85 } };
}

// ───────────────── 서순라길: 종묘 높은 돌담 (기와 얹은 담) + 담 너머 숲, 맞은편 한옥 카페·공방 ─────────────────
function seosulla(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const hm = houseMats(kit, night);
  const L = 60;
  b.box(8, 0.1, L * 2, kit.m.paving, 0, 0, 0, 0, [1, 12]);
  // 종묘 돌담 (아래 큰 돌 + 위 담 + 기와)
  b.box(1.6, 2.2, L * 2, kit.m.ashlar, -5, 0, 0, 0, [24, 0.5]);
  b.box(1.2, 2.0, L * 2, sm.white, -5, 2.2, 0, 0, [24, 0.5]);
  const cap = new THREE.CylinderGeometry(0.01, 1.3, 0.8, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 1);
  for (let z = -L; z < L; z += 1.8) b.add(cap.clone().scale(1, 1, 1).translate(-5, 4.6, z), kit.m.tile);
  b.box(2.2, 0.3, L * 2, kit.m.tile, -5, 4.2, 0);
  // 담 너머 종묘 숲 (높은 활엽수)
  const r = rng(6);
  for (let i = 0; i < 26; i++) bigTree(b, sm.bark, sm.leaf, -12 - r() * 26, -L + 4 + r() * (L * 2 - 8), 12 + r() * 4, 7, 100 + i);
  // 맞은편 한옥 카페·공방 (유리 문 + 등)
  for (let z = -L + 6; z < L - 4; z += 11) {
    placed(g, (bb) => {
      hanokHouse(kit, hm, bb, 9, 6, 2.8, r() < 0.5 ? "hipgable" : "gable", 0, 0);
      bb.box(5, 2.2, 0.15, new THREE.MeshStandardMaterial({ color: "#cfe6f2", transparent: true, opacity: 0.6, emissive: new THREE.Color(night ? "#ffcf8a" : "#000"), emissiveIntensity: night ? 0.9 : 0 }), 0, 0.6, 3.2);
    }, 9, 0, z, -Math.PI / 2);
  }
  // 담 따라 낮은 가로등
  const lamp = kit.M("#fff3c4", undefined, night ? { emissive: new THREE.Color("#ffd98a"), emissiveIntensity: 2 } : {});
  for (let z = -L + 6; z < L; z += 12) {
    b.add(new THREE.CylinderGeometry(0.08, 0.08, 3, 6).translate(-3.6, 1.5, z), kit.M("#333"));
    b.box(0.5, 0.6, 0.5, lamp, -3.6, 3, z);
  }
  b.build(g);
  addLights(g, night, [[2, 6, 30, -5, 3, 10], [2, 6, -20, -5, 3, -30]], "#ffcf8a", 1.2);
  return { group: g, keep: [16, L], walk: [[-3, -L + 2, 3, L - 2, 0.1]], path: 0, noTree: (x) => x < 16, cam: { yaw: 0.7, lift: 0.8 } };
}

// ═════════════════ 부산 ═════════════════

/** 드론 쇼 모양: 원·하트·별·글자 */
export function droneShapes(N: number) {
  const shapes: THREE.Vector3[][] = [];
  const circle = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    return V(Math.cos(a) * 45, 90 + Math.sin(a) * 45, 0);
  });
  const heart = Array.from({ length: N }, (_, i) => {
    const t = (i / N) * Math.PI * 2;
    return V(16 * Math.sin(t) ** 3 * 3, 85 + (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 3, 0);
  });
  const star = Array.from({ length: N }, (_, i) => {
    const k = (i / N) * 10, seg = Math.floor(k), f = k - seg;
    const p = (j: number) => {
      const a = (j / 10) * Math.PI * 2 + Math.PI / 2, r = j % 2 ? 22 : 52;
      return [Math.cos(a) * r, Math.sin(a) * r];
    };
    const [x0, y0] = p(seg), [x1, y1] = p(seg + 1);
    return V(x0 + (x1 - x0) * f, 90 + y0 + (y1 - y0) * f, 0);
  });
  shapes.push(circle, heart, star);
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = 200;
    c.height = 50;
    const x = c.getContext("2d");
    if (x) {
      x.fillStyle = "#fff";
      x.font = "bold 40px sans-serif";
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.fillText("BUSAN", 100, 27);
      const d = x.getImageData(0, 0, 200, 50).data;
      const pts: THREE.Vector3[] = [];
      for (let yy = 0; yy < 50; yy += 2) for (let xx = 0; xx < 200; xx += 2) if (d[(yy * 200 + xx) * 4] > 128) pts.push(V((xx - 100) * 0.75, 90 + (25 - yy) * 0.75, 0));
      if (pts.length) shapes.push(Array.from({ length: N }, (_, i) => pts[Math.floor((i / N) * pts.length)]));
    }
  }
  return shapes;
}

// ───────────────── 광안리해수욕장: 모래사장 + 해변 건물 줄 + 앞바다 광안대교, 밤엔 드론 쇼 ─────────────────
function gwangalli(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const shore = (x: number) => -4 + 8 * (1 - (x / 120) ** 2);
  beach(g, b, kit, night, shore, -30, sm.sand);
  b.box(400, 0.7, 10, kit.M("#cfc8bb"), 0, 0, -35);
  b.box(400, 0.1, 10, kit.M("#5d6166"), 0, 0.7, -45);
  b.box(400, 0.7, 170, kit.M("#b5ad9e", undefined, { roughness: 1 }), 0, 0, -135);
  const r = rng(2);
  for (let x = -110; x < 110; x += 11 + r() * 4) {
    const hh = 10 + r() * 30;
    b.box(10, hh, 12, litWall(kit, night, ["#e9e4da", "#d9d3c6", "#c8cfd2", "#f1ebe0"][Math.floor(r() * 4)], 3, Math.round(hh / 3.3), Math.round(x)), x, 0.7, -58, 0, [1, 1]);
    b.box(8, 1.2, 0.3, glowM(kit, night, COLS[Math.floor(r() * COLS.length)], 1.2), x, 4, -51.8);
  }
  // 앞바다 광안대교 (줄인 실루엣: 주탑 둘 + 케이블 + 상판, 밤엔 빛) — 지도엔 실물 크기 다리가 있어 디오라마 창에서만
  if (!dioCtx.map) {
    const BZ = 62;
    const bridgeM = glowM(kit, night, "#e6e9ec", 0.6);
    b.box(240, 2.2, 8, bridgeM, 0, 16, BZ);
    for (const x of [-60, 60]) {
      for (const sz of [-3, 3]) b.box(1.6, 44, 1.6, bridgeM, x, 0, BZ + sz);
      b.box(1.6, 1.6, 8, bridgeM, x, 40, BZ);
    }
    const cab = glowM(kit, night, "#9ec7ff", 1.4);
    const cy = (x: number) => (Math.abs(x) <= 60 ? 18 + 26 * (x / 60) ** 2 : 44 - (Math.abs(x) - 60) * 0.35);
    for (let x = -120; x < 120; x += 6) b.add(beam(V(x, cy(x), BZ), V(x + 6, cy(x + 6), BZ), 0.3, 0.3), cab);
  }
  b.build(g);
  // 드론 쇼 (밤만)
  let update: ((t: number) => void) | undefined;
  if (night) {
    const N = 420;
    const shapes = droneShapes(N);
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.2, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    pts.position.z = 40;
    pts.scale.setScalar(0.8);
    pts.frustumCulled = false;
    g.add(pts);
    const c = new THREE.Color();
    update = (t: number) => {
      const T = 7, k = Math.floor(t / T), f = Math.min(1, ((t % T) / T) * 3.2);
      const A = shapes[k % shapes.length], B = shapes[(k + 1) % shapes.length];
      const e = f * f * (3 - 2 * f);
      for (let i = 0; i < N; i++) {
        pos[i * 3] = A[i].x + (B[i].x - A[i].x) * e;
        pos[i * 3 + 1] = A[i].y + (B[i].y - A[i].y) * e + Math.sin(t * 2 + i) * 0.3;
        pos[i * 3 + 2] = Math.sin(i * 1.7) * 2;
        c.setHSL(((k % shapes.length) * 0.22 + i / N * 0.15 + 0.55) % 1, 0.9, 0.65);
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    };
  }
  addLights(g, night, [[0, 10, -20, 0, 0, 10]], "#ffe2a8", 1);
  return {
    group: g,
    clip: true,
    keep: [90, 60],
    ground: (x, z) => (z < -30 ? 0.7 : z < shore(x) ? 0.6 : 0.25),
    noTree: (_x, z) => z > -64,
    walk: [[-90, -26, 90, -6, 0.6], [-100, -39, 100, -31, 0.7]],
    cam: { yaw: Math.PI - 0.35, lift: 0.95 },
    update,
  };
}

// ───────────────── 부평깡통시장 야시장: 아케이드 지붕 시장 길 + 가운데 줄지은 야시장 손수레(전구) ─────────────────
function bupyeong(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const L = 60, AW = 9;
  b.box(80, 0.1, L * 2 + 10, kit.M("#a59d90", undefined, { roughness: 1 }), 0, 0, 0);
  shopRow(b, kit, night, -AW / 2, -L, L, 1, [2, 4], 31);
  shopRow(b, kit, night, AW / 2, -L, L, -1, [2, 4], 32);
  // 아케이드 지붕 (반원 반투명)
  const cg = new THREE.CylinderGeometry(AW / 2 + 0.6, AW / 2 + 0.6, L * 2, 20, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.5, 1).translate(0, 7.4, 0);
  g.add(new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: "#f4e9c8", transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, emissive: new THREE.Color(night ? "#ffd99a" : "#000"), emissiveIntensity: night ? 0.3 : 0 })));
  for (let z = -L; z <= L; z += 5) for (const sx of [-1, 1]) b.box(0.25, 7.4, 0.25, kit.M("#5f6870"), sx * (AW / 2 + 0.5), 0, z);
  // 야시장 손수레 줄 (가운데)
  const pts: [number, number][] = [];
  for (let z = -L + 6; z < L - 4; z += 3.6) pts.push([0, z]);
  stalls(b, kit, night, pts, 41, true);
  sign(g, "부평깡통시장", false, 5, 0, 8.6, L);
  b.build(g);
  addLights(g, night, [[0, 9, 30, 0, 0, 10], [0, 9, -30, 0, 0, -20]], "#ffcf8a", 1.3);
  return { group: g, keep: [16, L + 2], walk: [[-3.6, -L + 2, -1.8, L - 2, 0.1], [1.8, -L + 2, 3.6, L - 2, 0.1]], path: AW, cam: { yaw: 0.4, lift: 1.0 } };
}

// ───────────────── BIFF광장: 바닥 손바닥 동판 + 영화제 상징 탑 + 씨앗호떡 노점 줄 + 극장 건물 ─────────────────
function biffSquare(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const L = 55;
  b.box(16, 0.12, L * 2, kit.M("#b8b0a2", undefined, { roughness: 1 }), 0, 0, 0);
  shopRow(b, kit, night, -8, -L, L, 1, [3, 6], 51);
  shopRow(b, kit, night, 8, -L, L, -1, [3, 6], 52);
  // 손바닥 동판 (바닥에 줄지은 청동 네모)
  const bronze = kit.M("#8a6a3a", undefined, { metalness: 0.7, roughness: 0.4 });
  for (let z = -L + 6; z < L - 4; z += 3) for (const x of [-5.5, 5.5]) b.box(0.7, 0.04, 0.7, bronze, x, 0.12, z);
  // 상징 탑 (필름 띠를 감은 기둥 + 별)
  b.add(new THREE.CylinderGeometry(0.8, 1.2, 12, 12).translate(0, 6, -20), kit.M("#cfd3d6", undefined, { metalness: 0.5 }));
  const film: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    film.push(V(Math.cos(t * Math.PI * 5) * 1.8, 1 + t * 10, -20 + Math.sin(t * Math.PI * 5) * 1.8));
  }
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(film), 120, 0.35, 6), kit.M("#1a1d20"));
  b.add(new THREE.OctahedronGeometry(1.4).scale(1, 1, 0.3).translate(0, 13.2, -20), glowM(kit, night, "#f2c12e", 1.4));
  // 씨앗호떡 노점 + 줄 선 사람 자리
  const pts: [number, number][] = [];
  for (let z = -4; z < 40; z += 6) pts.push([0, z]);
  stalls(b, kit, night, pts, 61, true);
  sign(g, "BIFF 광장", false, 5, 0, 7.5, L - 1);
  b.build(g);
  addLights(g, night, [[0, 3, -12, 0, 10, -20], [0, 10, 30, 0, 0, 10]], "#ffd8a8", 1.3);
  return { group: g, keep: [22, L + 2], walk: [[-6.5, -L + 2, -2, L - 2, 0.12], [2, -L + 2, 6.5, L - 2, 0.12]], path: 16, cam: { yaw: 0.45, lift: 0.95 } };
}

// ───────────────── 동래온천 노천족욕탕: 김 나는 둥근 족욕탕 + 정자 지붕 + 온천 건물(둥근 유리 지붕) ─────────────────
function dongnaeOncheon(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  b.box(90, 0.1, 90, kit.m.paving, 0, 0, 0, 0, [8, 8]);
  // 족욕탕 (둥근 돌 테두리 + 따뜻한 물) + 둘레 앉은 사람
  const pool = new THREE.MeshStandardMaterial({ color: "#7fc6c4", roughness: 0.1, transparent: true, opacity: 0.85 });
  b.add(new THREE.CylinderGeometry(9, 9.4, 0.8, 40).translate(0, 0.4, 6), kit.m.granite);
  b.add(new THREE.CylinderGeometry(7.6, 7.6, 0.1, 40).translate(0, 0.78, 6), pool);
  b.add(new THREE.CylinderGeometry(1.2, 1.4, 1.4, 16).translate(0, 0.7, 6), kit.m.stoneLight);
  // 정자 지붕 (가운데 팔각)
  placed(g, (bb) => polyPavilion(kit, bb, 8, 8.4, 0.8, 3.2, 3.6, false), 0, 0, 6);
  // 김 (흰 반투명 구름, 천천히 오름)
  const steam = new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, roughness: 1, depthWrite: false });
  const puffs: THREE.Mesh[] = [];
  const r = rng(3);
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.8 + r() * 0.6, 8, 6), steam);
    p.userData = { a: r() * 6.28, d: 2 + r() * 5, ph: r() };
    g.add(p);
    puffs.push(p);
  }
  // 온천 건물 (둥근 유리 지붕) + 옆 상가
  b.box(44, 14, 24, kit.M("#ffffff", windowTex({ bg: "#e9e4da", frame: "#9c9488", win: "#3d4a5c", lit: night ? "#ffd27a" : undefined, cols: 8, rows: 3, ww: 0.5, wh: 0.45, seed: 2 })), 0, 0, -28, 0, [4, 1]);
  b.add(new THREE.SphereGeometry(12, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 0.8).translate(0, 14, -28), new THREE.MeshStandardMaterial({ color: "#bcd6e6", roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.85, emissive: new THREE.Color(night ? "#ffe2a8" : "#000"), emissiveIntensity: night ? 0.6 : 0 }));
  sign(g, "동래온천", false, 5, 0, 11, -15.8);
  for (const [x, z, s] of [[-30, 12, 1], [30, 12, 2], [-32, -6, 3], [32, -6, 4]] as const) bigTree(b, sm.bark, sm.leaf, x, z, 9, 5, s);
  b.build(g);
  addLights(g, night, [[0, 10, 30, 0, 1, 6]], "#ffd39a", 1.4);
  return {
    group: g,
    keep: [36, 40],
    walk: [[-14, 18, 14, 34, 0.1]],
    path: 8,
    cam: { yaw: 0.4, lift: 0.9 },
    update: (t) =>
      puffs.forEach((p) => {
        const u = (t * 0.12 + p.userData.ph) % 1;
        p.position.set(Math.cos(p.userData.a) * p.userData.d, 1 + u * 7, 6 + Math.sin(p.userData.a) * p.userData.d);
        p.scale.setScalar(0.6 + u * 1.4);
        (p.material as THREE.MeshStandardMaterial).opacity = 0.35;
      }),
  };
}

// ═════════════════ 강원 ═════════════════

// ───────────────── 대포항: 방파제 빨강·하양 등대 + 물가 횟집 천막 줄 + 튀김 골목 + 고깃배 ─────────────────
function daepo(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  seaPlane(g, night);
  const H = 3, EZ = 0;
  b.box(400, H, 150, kit.m.granite, 0, 0, EZ - 75, 0, [30, 1]);
  b.box(400, 0.1, 150, kit.M("#8c8a84", undefined, { roughness: 1 }), 0, H, EZ - 75);
  const r = rng(9);
  // 물가 횟집 천막 (빨강·파랑 줄) + 수조
  const tank = new THREE.MeshStandardMaterial({ color: "#5fb3e6", transparent: true, opacity: 0.8, roughness: 0.1 });
  for (let x = -60; x <= 60; x += 6) {
    b.box(5.6, 3.2, 6, kit.M(x % 12 ? "#d9442f" : "#2f6fd6", undefined, { roughness: 0.6 }), x, H + 2.6, EZ - 6);
    for (const sx of [-2.6, 2.6]) b.box(0.15, 2.6, 0.15, kit.M("#ccc"), x + sx, H, EZ - 3.2);
    b.box(4.4, 1.0, 1.4, tank, x, H, EZ - 2.4);
  }
  // 뒤 건물 줄 (횟집·튀김집)
  for (let x = -66; x < 66; ) {
    const w = 7 + r() * 4, f = 2 + Math.floor(r() * 3);
    b.box(w - 0.3, f * 3.3, 10, litWall(kit, night, ["#e2dccf", "#cfc6b6", "#d9cbb0", "#c8cfd2"][Math.floor(r() * 4)], 2, f, Math.round(x)), x + w / 2, H, -20, 0, [1, 1]);
    b.box(w * 0.8, 1.2, 0.3, glowM(kit, night, COLS[Math.floor(r() * COLS.length)], 1.1), x + w / 2, H + 3.4, -14.8);
    x += w;
  }
  // 방파제 + 등대
  b.box(6, 3, 60, kit.m.stoneLight, -50, 0, EZ + 30);
  b.box(6, 3, 44, kit.m.stoneLight, 50, 0, EZ + 22);
  lighthouse(b, kit, night, -50, 3, EZ + 60, 9, 1.6, "#d8342b");
  lighthouse(b, kit, night, 50, 3, EZ + 44, 9, 1.6, "#f7f7f5");
  for (const [x, z, ry] of [[-30, EZ + 10, 1.57], [-16, EZ + 10, 1.57], [-2, EZ + 11, 1.57], [14, EZ + 10, 1.57], [26, EZ + 24, 0.4], [-20, EZ + 30, 2.2]] as const) {
    const len = 12;
    const hull = new THREE.CylinderGeometry(len * 0.17, len * 0.1, len, 6).rotateX(Math.PI / 2).scale(1, 0.55, 1).rotateY(ry).translate(x, 0.7, z);
    b.add(hull, kit.M(["#f4f5f6", "#3c82c4", "#46b07a"][Math.floor(r() * 3)]));
    b.box(2.6, 1.8, 2.4, kit.M("#f4f5f6"), x, 1, z, ry);
  }
  b.build(g);
  addLights(g, night, [[0, 12, 20, 0, H, -6]], "#ffe2a8", 1.2);
  return {
    group: g,
    clip: true,
    keep: [64, 42],
    ground: (_x, z) => (z < EZ ? H + 0.1 : 0.25),
    noTree: (_x, z) => z > -40,
    walk: [[-60, -2.8, 60, -0.6, H + 0.1], [-60, -13, 60, -10, H + 0.1]],
    cam: { yaw: 0.5 },
  };
}

// ───────────────── 주전골 (오색): 깎아지른 바위 골짜기 + 에메랄드 물웅덩이 + 벼랑 데크 길 + 용소폭포 + 붉은 바위 오색약수터 ─────────────────
function jujeongol(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const gr = kit.M("#a8a196", undefined, { roughness: 0.95, flatShading: true });
  const HX = 60;
  const cx = (z: number) => Math.sin(z * 0.05) * 8;
  const h = (x: number, z: number) => {
    const d = Math.abs(x - cx(z));
    return Math.max(0, 1 + 45 * smooth(d, 8, 26) + 12 * smooth(-z, 20, 60) + Math.sin(z * 0.2 + x * 0.1) * 2 * smooth(d, 10, 20));
  };
  terrain(b, gr, soilSide(kit), HX, HX, 72, h);
  // 계곡물 (에메랄드 웅덩이)
  const creek: [number, number][] = [];
  for (let z = HX; z >= -HX; z -= 3) creek.push([cx(z), z]);
  g.add(new THREE.Mesh(ribbon(creek, 7, (x, z) => h(x, z) + 0.3), new THREE.MeshStandardMaterial({ color: "#3fb8a8", transparent: true, opacity: 0.82, roughness: 0.05 })));
  const r = rng(12);
  for (let i = 0; i < 22; i++) {
    const z = -50 + r() * 100, x = cx(z) + (r() - 0.5) * 8;
    rock(b, gr, x, h(x, z) + 0.5, z, 1 + r() * 1.8, 0.8 + r(), 1 + r() * 1.6, 400 + i);
  }
  // 벼랑 데크 길 (물 위 3m, 오른쪽 벽 따라)
  const deck: [number, number][] = [];
  for (let z = HX - 4; z > -HX + 6; z -= 3) deck.push([cx(z) + 6, z]);
  b.add(ribbon(deck, 1.8, (x, z) => h(cx(z), z) + 3.2), kit.M("#a8834f"));
  for (const [x, z] of deck) b.box(0.08, 1.0, 0.08, kit.M("#cfd3d6"), x - 0.85, h(cx(z), z) + 3.2, z);
  // 용소폭포 (뒤 바위 턱에서 떨어짐)
  const fz = -36, fy = h(cx(fz), fz - 8);
  b.box(4, fy, 0.6, new THREE.MeshStandardMaterial({ color: "#eaf6ff", transparent: true, opacity: 0.8, roughness: 0.2 }), cx(fz), 0.5, fz);
  // 오색약수터 (붉은 쇳빛 바위 + 작은 돌 샘)
  const rust = kit.M("#a0522d", undefined, { roughness: 1, flatShading: true });
  rock(b, rust, cx(40) - 5, h(cx(40) - 5, 40) + 0.6, 40, 2.4, 1.2, 1.8, 77);
  b.add(new THREE.CylinderGeometry(0.6, 0.7, 0.5, 10).translate(cx(40) - 4, h(cx(40) - 4, 40) + 1.2, 42), kit.m.stoneLight);
  // 벼랑 위 소나무
  const sm = stoneMats(kit, night);
  for (let i = 0; i < 14; i++) {
    const z = -54 + r() * 108, x = cx(z) + (r() < 0.5 ? -1 : 1) * (14 + r() * 8);
    placed(g, (bb) => pine(bb, sm.bark, sm.needle, 6 + r() * 3, (r() - 0.5) * 0.6), x, h(x, z), z);
  }
  b.build(g);
  addLights(g, night, [[0, 30, 60, 0, 2, 0]], "#cfe4ff", 1.3);
  return {
    group: g,
    keep: keepFor(HX),
    forest: true,
    ground: h,
    noTree: (x, z) => Math.abs(x - cx(z)) < 22,
    walk: [[cx(0) + 5.4, -40, cx(0) + 6.6, 40, 0]],
    cam: { yaw: 0.2, lift: 0.85 },
  };
}

// ───────────────── 경포해변: 넓은 모래사장 + 솔숲 띠 + 뒤 경포호(호수 둘레 길) + 큰 호텔 ─────────────────
function gyeongpo(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const shore = () => 30;
  beach(g, b, kit, night, shore, -10, sm.sand);
  b.box(400, 1.2, 190, sm.grass, 0, 0, -105);
  b.box(400, 0.1, 8, kit.M("#5d6166"), 0, 1.2, -30);
  // 경포호 (뒤, 타원 물 + 둘레 길)
  const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(70, 1, 30).translate(-20, 1.3, -95), water(night));
  g.add(lake);
  const ring: [number, number][] = Array.from({ length: 49 }, (_, i) => [-20 + Math.cos((i / 48) * Math.PI * 2) * 74, -95 + Math.sin((i / 48) * Math.PI * 2) * 34]);
  b.add(ribbon(ring, 3, () => 1.32), kit.M("#d9cdb4"));
  // 솔숲 띠
  const r = rng(5);
  for (let i = 0; i < 40; i++) placed(g, (bb) => pine(bb, sm.bark, sm.needle, 7 + r() * 4, (r() - 0.5) * 0.5), -110 + r() * 220, 1.2, -14 - r() * 12);
  // 큰 호텔 (해변 오른쪽)
  const gl = kit.M("#ffffff", glassTex({ glass: "#4f6f8a", glass2: "#9db5c9", mullion: "#eef2f5", floors: 16, cols: 10, lit: night ? "#ffe2a8" : undefined, seed: 6 }), { roughness: 0.2, metalness: 0.3 });
  for (const dx of [0, 26]) b.box(20, 46, 18, gl, 70 + dx, 1.2, -50 + dx * 0.3, 0, [2, 5]);
  // 파라솔
  for (let i = 0; i < 24; i++) {
    const x = -90 + i * 7.5, z = 6 + (i % 3) * 5;
    b.add(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 5).translate(x, 1.7, z), kit.M("#ddd"));
    b.add(new THREE.ConeGeometry(1.4, 0.6, 8).translate(x, 3, z), kit.M(COLS[i % COLS.length]));
  }
  b.build(g);
  addLights(g, night, [[0, 10, 0, 0, 0, 20]], "#ffe2a8", 1);
  return {
    group: g,
    clip: true,
    keep: [80, 70],
    ground: (_x, z) => (z < -10 ? 1.2 : z < 30 ? 0.6 : 0.25),
    noTree: (x, z) => z > -40 || ((x + 20) / 78) ** 2 + ((z + 95) / 38) ** 2 < 1 || (x > 55 && z > -70),
    walk: [[-80, -6, 80, 24, 0.6], [-60, -64, 20, -60, 1.3]],
    cam: { yaw: 0.25, lift: 0.75 },
  };
}

// ───────────────── 죽도해변 서핑 + 죽도정·전망대: 바위 섬 언덕 위 정자와 둥근 전망탑, 서핑하는 사람, 서핑 가게 줄 ─────────────────
function jukdo(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const shore = (x: number) => 14 + 6 * Math.sin(x * 0.012);
  beach(g, b, kit, night, shore, -20, sm.sand);
  b.box(400, 1.0, 180, kit.M("#8c8a84"), 0, 0, -110);
  // 서핑 가게 줄 (색색 작은 건물 + 세워 둔 보드)
  const r = rng(6);
  for (let x = -100; x < 40; x += 10 + r() * 3) {
    const hh = 4 + r() * 4;
    b.box(8, hh, 8, kit.M(["#f1ebe0", "#ffd6a5", "#a8e6cf", "#ffaaa5", "#dcedc1", "#c8d3ff"][Math.floor(r() * 6)]), x, 1, -30, 0, [1, 1]);
    for (let k = 0; k < 4; k++) b.box(0.55, 2.2, 0.12, kit.M(COLS[(k + Math.round(x)) % COLS.length]), x - 3 + k * 1.6, 1, -25.6, 0.1);
    b.box(4, 0.8, 0.3, glowM(kit, night, COLS[Math.floor(r() * COLS.length)], 1.1), x, 1 + hh - 1.2, -25.8);
  }
  // 죽도 (오른쪽 바위 언덕 + 송림) + 죽도정 + 둥근 전망탑
  const JX = 90, JZ = 10;
  b.add(lathe([[0, 34], [6, 28], [14, 16], [18, 0.01]], 28).translate(JX, 0, JZ), kit.M("#4f7d3c", undefined, { roughness: 1, flatShading: true }));
  for (let i = 0; i < 22; i++) rock(b, kit.M("#7d7466", undefined, { flatShading: true }), JX + Math.cos(i * 0.55) * 34, 1, JZ + Math.sin(i * 0.55) * 34, 3, 2.6, 3, 700 + i);
  placed(g, (bb) => {
    const { m } = kit;
    bb.box(8, 0.5, 6, m.ashlar, 0, 0, 0);
    for (const x of [-3, 0, 3]) for (const z of [-2, 2]) bb.add(new THREE.CylinderGeometry(0.2, 0.22, 2.8, 8).translate(x, 1.9, z), m.column);
    bb.box(10, 0.6, 8, m.tile, 0, 3.3, 0);
    bb.add(new THREE.CylinderGeometry(0.01, 5.6, 2, 4).rotateY(Math.PI / 4).scale(1.25, 1, 1).translate(0, 4.8, 0), m.tile);
  }, JX - 6, 17, JZ + 4);
  const tw = kit.M("#eef0f1", undefined, { roughness: 0.6 });
  b.add(new THREE.CylinderGeometry(3, 3.6, 16, 16).translate(JX + 8, 16 + 8, JZ - 4), tw);
  b.add(new THREE.CylinderGeometry(5.5, 4.5, 4, 16).translate(JX + 8, 32 + 2, JZ - 4), kit.M("#7fb0d6", undefined, { roughness: 0.15, metalness: 0.3, emissive: new THREE.Color(night ? "#ffe2a8" : "#000"), emissiveIntensity: night ? 0.7 : 0 }));
  b.add(new THREE.CylinderGeometry(6, 6, 0.6, 16).translate(JX + 8, 36.3, JZ - 4), tw);
  for (let i = 0; i < 10; i++) placed(g, (bb) => pine(bb, sm.bark, sm.needle, 6 + r() * 3, (r() - 0.5) * 0.5), JX + Math.cos(i * 0.63) * 12, 15, JZ + Math.sin(i * 0.63) * 12);
  b.build(g);
  const surf = surfers(g, kit, 12, -90, 50, 26, 60, 8);
  addLights(g, night, [[JX - 20, 30, JZ + 40, JX + 8, 30, JZ - 4], [-40, 10, 0, -40, 1, -30]], "#ffe2a8", 1.3);
  return {
    group: g,
    clip: true,
    keep: [96, 50],
    ground: (x, z) => (z < -20 ? 1.0 : z < shore(x) ? 0.6 : 0.25),
    noTree: (_x, z) => z > -40,
    walk: [[-90, -16, 40, 8, 0.6], [-100, -24, 40, -21, 1.0]],
    cam: { yaw: 0.35, lift: 0.75 },
    update: surf,
  };
}

// ───────────────── 송지호 관망타워: 호숫가 높은 전망탑 + 고니 떼 + 솔숲 + 앞바다 바위섬(죽도) ─────────────────
function songjiho(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const HX = 90;
  const LX = -20, LZ = -20;
  const h = (x: number, z: number) => {
    const lake = ((x - LX) / 52) ** 2 + ((z - LZ) / 34) ** 2;
    return Math.max(0, 3 * smooth(lake, 1, 1.25) + 2 * smooth(-z, 20, 80) - 3 * smooth(z, 55, 62));
  };
  terrain(b, sm.grass, soilSide(kit), HX, HX, 64, h);
  g.add(new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(54, 1, 36).translate(LX, 0.6, LZ), water(night)));
  // 앞바다 (모래 + 물) — 땅 앞쪽이 낮아짐
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, 30).rotateX(-Math.PI / 2).translate(0, 0.25, HX - 15), water(night)));
  b.box(HX * 2, 0.4, 10, sm.sand, 0, 0, 52);
  // 관망타워 (호수 동쪽: 원통 몸 + 위 유리 전망층 + 꼭대기)
  const TX = 40, TZ = -10, ty = h(TX, TZ);
  const tw = kit.M("#e9ecef", undefined, { roughness: 0.6 });
  b.add(new THREE.CylinderGeometry(3.2, 4.2, 26, 16).translate(TX, ty + 13, TZ), tw);
  b.add(new THREE.CylinderGeometry(7, 5.5, 5, 16).translate(TX, ty + 26 + 2.5, TZ), kit.M("#5b7f9c", undefined, { roughness: 0.15, metalness: 0.4, emissive: new THREE.Color(night ? "#ffe2a8" : "#000"), emissiveIntensity: night ? 0.8 : 0 }));
  b.add(new THREE.ConeGeometry(7.5, 4, 16).translate(TX, ty + 31 + 2, TZ), kit.M("#3b6ea8"));
  b.box(14, 4, 10, tw, TX, ty, TZ + 8);
  // 고니 떼 (호수 위 흰 새)
  const swanM = kit.M("#fbfbf8", undefined, { roughness: 0.6 });
  const r = rng(4);
  for (let i = 0; i < 18; i++) {
    const a = r() * 6.28, d = r() * 0.8;
    const x = LX + Math.cos(a) * 44 * d, z = LZ + Math.sin(a) * 28 * d;
    b.add(new THREE.SphereGeometry(0.5, 8, 6).scale(1, 0.6, 1.6).translate(x, 0.85, z), swanM);
    b.add(beam(V(x, 0.9, z + 0.6), V(x, 1.7, z + 0.9), 0.12, 0.12), swanM);
  }
  // 앞바다 바위섬
  for (let k = 0; k < 5; k++) rock(b, kit.M("#7d7466", undefined, { flatShading: true }), 30 + k * 4, 2 + (k % 2) * 2, 76, 4, 4 + (k % 3) * 2, 4, 900 + k);
  b.build(g);
  addLights(g, night, [[TX - 20, ty + 30, TZ + 30, TX, ty + 26, TZ]], "#ffe2a8", 1.4);
  return {
    group: g,
    keep: keepFor(HX),
    forest: true,
    ground: h,
    noTree: (x, z) => ((x - LX) / 60) ** 2 + ((z - LZ) / 42) ** 2 < 1 || z > 40 || Math.hypot(x - TX, z - TZ) < 14,
    walk: [[TX - 6, TZ + 12, TX + 6, TZ + 18, 0], [-60, 34, 40, 40, 0]],
    cam: { yaw: 0.45, lift: 0.8 },
  };
}

export const BUILD6: Record<string, (night: boolean) => DioModel> = {
  namdaemun,
  thehyundai,
  yeontral,
  "gyeongui-path": yeontral,
  "bongeunsa-maitreya": maitreya,
  "coex-wave": coexWave,
  "dongdaemun-fashion": dongdaemunFashion,
  "euljiro-alley": euljiro,
  "nogari-alley": euljiro,
  garosugil,
  "seosulla-gil": seosulla,
  "gwangalli-beach": gwangalli,
  "bupyeong-market": bupyeong,
  "biff-square": biffSquare,
  "dongnae-oncheon": dongnaeOncheon,
  "daepo-port": daepo,
  jujeongol,
  "osaek-spring": jujeongol,
  "gyeongpo-beach": gyeongpo,
  "jukdo-beach": jukdo,
  jukdojeong: jukdo,
  "songjiho-beach": songjiho,
};
