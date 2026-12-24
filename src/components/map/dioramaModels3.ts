import * as THREE from "three";
import { Batch, balustrade, beam, eaveY, gateBase, glassTex, hall, lathe, makeKit, parapet, rng, roof, scaleUV, steps, tiledWall, windowTex, type Kit, type RoofOpt } from "./dioramaKit";
import { V, addLights, centered, ctex, pavilion, placed, sign, water, type DioModel } from "./dioramaModels";
import { bigTree, rock, stoneMats, templeHall } from "./dioramaModels2";
import { pine } from "./sights";
import { lmGroup, lmInto } from "./landmarkGlb";

/**
 * 디오라마 4차: 선정릉·코엑스 별마당도서관·서울시청·서울중앙성원, 부산 바닷가(해운대·동백섬·태종대·오륙도·자갈치·흰여울·블루라인파크·송도·동래읍성),
 * 강원(정동진·속초아이·아바이마을 갯배·화진포의 성·임영관 삼문). 단위 m, 앞 = +z.
 */

type SM = ReturnType<typeof stoneMats>;

/** 바다(앞) + 뭍(뒤): 뭍 높이 H, 물가 z = edge. 물가에 바위를 늘어놓음 */
function seaLand(g: THREE.Group, b: Batch, sm: SM, night: boolean, H: number, edge: number, o: { rocks?: boolean; sand?: number; seed?: number; top?: THREE.Material } = {}) {
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
  if (H > 0.6) {
    b.box(400, H - 0.3, 200, sm.rock, 0, 0, edge - 100, 0, [40, 2]);
    b.box(400, 0.3, 200, o.top ?? sm.grass, 0, H - 0.3, edge - 100);
  }
  if (o.sand) b.box(400, 0.5, o.sand, sm.sand, 0, 0, edge + o.sand / 2);
  if (o.rocks !== false && H > 2) {
    const r = rng(o.seed ?? 3);
    for (let i = 0; i < 60; i++) rock(b, sm.rock, -130 + i * 4.4 + r() * 2, H * 0.4, edge + 0.5 + r() * 2.5, 2.6 + r() * 2, H * (0.45 + r() * 0.25), 2.2 + r() * 1.5, 700 + i);
  }
}

/** 등대 (원기둥 몸 + 등롱 + 지붕) */
function lighthouse(b: Batch, kit: Kit, night: boolean, x: number, y: number, z: number, h: number, r: number, body: string, band?: string) {
  const bm = kit.M(body, undefined, { roughness: 0.6 });
  b.add(new THREE.CylinderGeometry(r * 0.75, r, h, 16).translate(x, y + h / 2, z), bm);
  if (band) for (let k = 1; k < 4; k++) b.add(new THREE.CylinderGeometry(r * (1 - k * 0.07) + 0.05, r * (1 - k * 0.07) + 0.05, h * 0.08, 16).translate(x, y + h * (k / 4), z), kit.M(band));
  b.add(new THREE.CylinderGeometry(r * 1.0, r * 1.0, 0.3, 16).translate(x, y + h + 0.15, z), kit.M("#3a3d42"));
  b.add(new THREE.CylinderGeometry(r * 0.6, r * 0.6, r * 0.9, 12).translate(x, y + h + 0.3 + r * 0.45, z), new THREE.MeshStandardMaterial({ color: "#fff6c8", emissive: new THREE.Color(night ? "#ffe08a" : "#000"), emissiveIntensity: night ? 2 : 0, transparent: true, opacity: 0.85 }));
  b.add(new THREE.ConeGeometry(r * 0.75, r * 0.7, 12).translate(x, y + h + 0.3 + r * 0.9 + r * 0.35, z), kit.M("#b8423a"));
  return y + h + r * 2;
}

/** 대관람차 (사진 대조): 흰 트러스 A자 다리, 이중 고리 트러스 테두리, 가는 케이블 살, 테두리 바깥에 달린 둥근 칸 */
function ferrisWheel(kit: Kit, g: THREE.Group, night: boolean, x: number, z: number, R: number, n: number, cols: string[]) {
  const frame = kit.M("#f4f5f7", undefined, { metalness: 0.35, roughness: 0.4 });
  const hub = R + 5;
  const fb = new Batch();
  // A자 다리 둘 (앞뒤), 다리마다 두 기둥 + 가로·대각 버팀
  for (const sz of [-1, 1]) {
    const top = V(x, hub, z + sz * 1.0);
    for (const sx of [-1, 1]) {
      const foot = V(x + sx * R * 0.42, 0, z + sz * 4);
      for (const o of [-0.7, 0.7]) fb.add(beam(V(foot.x + o, 0, foot.z), V(top.x + o * 0.3, top.y, top.z), 0.45, 0.45), frame);
      for (let k = 1; k < 8; k++) {
        const t0 = k / 8, t1 = (k + 0.5) / 8;
        const p0 = foot.clone().lerp(top, t0), p1 = foot.clone().lerp(top, t1);
        fb.add(beam(V(p0.x - 0.7 * (1 - t0 * 0.7), p0.y, p0.z), V(p1.x + 0.7 * (1 - t1 * 0.7), p1.y, p1.z), 0.15, 0.15), frame);
      }
    }
    fb.add(beam(V(x - R * 0.42 * 0.45, hub * 0.45, z + sz * 2.6), V(x + R * 0.42 * 0.45, hub * 0.45, z + sz * 2.6), 0.4, 0.4), frame);
  }
  fb.add(new THREE.BoxGeometry(R * 0.9, 1.2, 9).translate(x, 0.6, z), kit.M("#d9dde1"));
  fb.build(g);
  const wheel = new THREE.Group();
  wheel.position.set(x, hub, z);
  const wb = new Batch();
  const rimM = new THREE.MeshStandardMaterial({ color: "#f4f5f7", metalness: 0.35, roughness: 0.4, emissive: new THREE.Color(night ? "#c9a0ff" : "#000"), emissiveIntensity: night ? 1.0 : 0 });
  const R2 = R - 1.8;
  for (const sz of [-1.0, 1.0]) {
    wb.add(new THREE.TorusGeometry(R, 0.22, 6, 96).translate(0, 0, sz), rimM);
    wb.add(new THREE.TorusGeometry(R2, 0.18, 6, 96).translate(0, 0, sz), rimM);
  }
  const m = n * 3;
  for (let i = 0; i < m; i++) {
    const a = (i / m) * Math.PI * 2, a1 = ((i + 0.5) / m) * Math.PI * 2;
    for (const sz of [-1.0, 1.0]) {
      wb.add(beam(V(Math.cos(a) * R, Math.sin(a) * R, sz), V(Math.cos(a1) * R2, Math.sin(a1) * R2, sz), 0.1, 0.1), rimM); // 지그재그
      wb.add(beam(V(Math.cos(a1) * R2, Math.sin(a1) * R2, sz), V(Math.cos(a + (Math.PI * 2) / m) * R, Math.sin(a + (Math.PI * 2) / m) * R, sz), 0.1, 0.1), rimM);
    }
    if (i % 3 === 0) wb.add(beam(V(Math.cos(a) * R, Math.sin(a) * R, -1), V(Math.cos(a) * R, Math.sin(a) * R, 1), 0.12, 0.12), rimM);
  }
  // 케이블 살 (가는 줄, 바퀴 축의 양끝에서 엇갈려 감)
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    for (const sz of [-1, 1]) wb.add(beam(V(0, 0, sz * 1.6), V(Math.cos(a) * R2, Math.sin(a) * R2, -sz * 1.0), 0.05, 0.05), rimM);
  }
  wb.add(new THREE.CylinderGeometry(1.0, 1.0, 4.0, 16).rotateX(Math.PI / 2), frame);
  wb.build(wheel);
  g.add(wheel);
  const cabs: THREE.Mesh[] = [];
  const glassDark = "#1c2836";
  for (let i = 0; i < n; i++) {
    const col = cols[Math.floor((i / n) * cols.length)];
    const geo = new THREE.SphereGeometry(1.1, 14, 10).translate(0, -0.9, 0);
    const c = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.25, metalness: 0.3, emissive: new THREE.Color(night ? col : "#000"), emissiveIntensity: night ? 0.5 : 0 }));
    c.add(new THREE.Mesh(new THREE.SphereGeometry(1.12, 14, 6, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.25).translate(0, -0.9, 0), new THREE.MeshStandardMaterial({ color: glassDark, roughness: 0.1, metalness: 0.5 }))); // 창 띠
    g.add(c);
    cabs.push(c);
  }
  return (t: number) => {
    const rot = t * 0.05;
    wheel.rotation.z = rot;
    cabs.forEach((c, i) => {
      const a = (i / n) * Math.PI * 2 + rot;
      c.position.set(x + Math.cos(a) * (R + 1.3), hub + Math.sin(a) * (R + 1.3), z);
    });
  };
}

/** 작은 사람 크기 동상 (받침 + 몸) */
function statue(b: Batch, mat: THREE.Material, base: THREE.Material, x: number, y: number, z: number, h: number, bh = 1.2) {
  b.box(h * 0.45, bh, h * 0.45, base, x, y, z);
  // 사진 대조: 몸통은 아래가 넓은 네모난 돌기둥, 소매 모은 팔, 큰 머리(복두·투구)
  const body = lathe([[0, h * 0.17], [h * 0.3, h * 0.16], [h * 0.55, h * 0.15], [h * 0.68, h * 0.14], [h * 0.72, h * 0.1]], 8);
  body.scale(1, 1, 0.78);
  b.add(body.translate(x, y + bh, z), mat);
  b.box(h * 0.3, h * 0.12, h * 0.1, mat, x, y + bh + h * 0.42, z + h * 0.11); // 모은 소매
  b.box(h * 0.06, h * 0.22, h * 0.05, mat, x, y + bh + h * 0.48, z + h * 0.17); // 홀
  b.add(new THREE.SphereGeometry(h * 0.1, 10, 8).scale(1, 1.15, 0.95).translate(x, y + bh + h * 0.8, z + h * 0.02), mat);
  b.box(h * 0.2, h * 0.12, h * 0.18, mat, x, y + bh + h * 0.88, z); // 복두
}

/** 석물 짐승 (석양·석호·석마): 웅크린 몸 + 머리 */
function stoneBeast(b: Batch, mat: THREE.Material, x: number, y: number, z: number, ry: number, len: number, tall = 0.55) {
  const c = Math.cos(ry), s2 = Math.sin(ry);
  const P = (lx: number, ly: number, lz: number) => [x + lx * c + lz * s2, y + ly, z - lx * s2 + lz * c] as const;
  const body = new THREE.SphereGeometry(1, 12, 8).scale(len * 0.32, len * tall * 0.5, len * 0.5).rotateY(ry);
  b.add(body.translate(...P(0, len * tall * 0.5, 0)), mat);
  const head = new THREE.SphereGeometry(1, 10, 8).scale(len * 0.2, len * 0.2, len * 0.24).rotateY(ry);
  b.add(head.translate(...P(0, len * tall * 0.75, len * 0.5)), mat);
  b.box(len * 0.5, 0.18, len * 1.05, mat, ...P(0, 0, 0.05), ry);
}

// ═════════════════ 서울 ═════════════════

// ───────────────── 선정릉 (선릉): 홍살문 → 참도 → 정자각 → 사초지 → 봉분(병풍석·난간석·석물) ─────────────────
function seonjeongneung(night: boolean): DioModel {
  const HZ = -26;
  const { group, ready } = lmGroup("seonjeongneung", night, [-32, -53, 32, 51, 14], seonjeongneungOld, (g) => {
    sign(g, "宣陵", false, 1.6, 0, 4.6, 2.4);
    addLights(g, night, [[-6, 0.3, 14, 0, 4, 0], [6, 0.3, 14, 0, 4, 0]], "#ffd39a", 0.8);
  });
  return { group, ready, walk: [[-6, 14, 6, 52, 0.2]], path: 0, keep: [16, 54], noTree: (x, z) => (Math.abs(x) < 9 && z > -6) || Math.hypot(x, (z - HZ) * 1.25) < 30 };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function seonjeongneungOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const red = kit.M("#a8342b", undefined, { roughness: 0.7 });
  const HZ = -26, HY = 9; // 봉분 언덕
  // 언덕 (사초지): 정자각 뒤로 솟은 잔디 비탈
  const hill = lathe([[0, 30], [3, 26], [HY - 1, 16], [HY, 12], [HY, 0.01]], 40);
  hill.scale(1, 1, 0.8);
  hill.translate(0, 0, HZ);
  b.add(hill, sm.grass);
  // 봉분 (사진 대조): 높이 3.5m 둥근 흙무덤 + 12면 병풍석(면마다 십이지 부조·위 만석과 튀어나온 인석) + 바깥 난간석(구슬 머리 석주·동자석)
  const MZ = HZ - 2, MR = 6.2;
  const screenT = ctex(256, 64, (x, w, h) => {
    x.fillStyle = "#c9c4b8"; x.fillRect(0, 0, w, h);
    x.strokeStyle = "#8d877b"; x.lineWidth = 2;
    for (let i = 0; i < 4; i++) { x.strokeRect(i * 64 + 6, 8, 52, h - 16); x.beginPath(); x.ellipse(i * 64 + 32, h / 2, 12, 16, 0, 0, Math.PI * 2); x.stroke(); }
    x.fillStyle = "#a8a296"; for (let i = 0; i <= 4; i++) x.fillRect(i * 64 - 3, 0, 6, h);
  });
  const screenM = kit.M("#ffffff", screenT, { roughness: 0.85 });
  const ston = kit.M("#aca699", undefined, { roughness: 0.85 });
  const sod = kit.M("#7a8848", undefined, { roughness: 1 });
  const sc = new THREE.CylinderGeometry(MR, MR, 1.3, 12, 1, true);
  b.add(sc.translate(0, HY + 0.2 + 0.65, MZ), screenM); // 면석
  b.add(new THREE.CylinderGeometry(MR + 0.25, MR + 0.25, 0.2, 12).translate(0, HY + 0.1, MZ), ston); // 지대석
  b.add(new THREE.CylinderGeometry(MR + 0.35, MR + 0.3, 0.35, 12).translate(0, HY + 1.5 + 0.17, MZ), ston); // 만석
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    b.box(0.7, 0.6, 0.9, ston, Math.cos(a) * (MR + 0.1), HY + 1.85, MZ + Math.sin(a) * (MR + 0.1), -a); // 인석
  }
  const mound = new THREE.SphereGeometry(MR + 0.1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  mound.scale(1, 0.56, 1);
  b.add(mound.translate(0, HY + 1.85, MZ), sod);
  const BR = MR + 2.4;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2;
    const px = Math.cos(a) * BR, pz = MZ + Math.sin(a) * BR;
    b.add(new THREE.CylinderGeometry(0.2, 0.22, 1.35, 8).translate(px, HY + 0.68, pz), ston); // 석주
    b.add(lathe([[0, 0.26], [0.18, 0.3], [0.3, 0.2], [0.42, 0.24], [0.62, 0.25], [0.8, 0.12], [0.86, 0.01]], 10).translate(px, HY + 1.3, pz), ston); // 연꽃·구슬 머리
    const mx = Math.cos((a + a1) / 2) * BR * 0.99, mz = MZ + Math.sin((a + a1) / 2) * BR * 0.99;
    b.add(lathe([[0, 0.3], [0.12, 0.14], [0.45, 0.12], [0.6, 0.3], [0.66, 0.01]], 8).translate(mx, HY, mz), ston); // 동자석
    b.add(beam(V(px, HY + 0.85, pz), V(Math.cos(a1) * BR, HY + 0.85, MZ + Math.sin(a1) * BR), 0.32, 0.26), ston); // 죽석
  }
  // 곡장 (뒤 세 면을 두른 기와 얹은 돌담)
  for (let i = 0; i < 8; i++) {
    const a = Math.PI + (i / 8) * Math.PI, a2 = Math.PI + ((i + 1) / 8) * Math.PI;
    tiledWall(kit, b, V(Math.cos(a) * 12, HY, MZ + Math.sin(a) * 12), V(Math.cos(a2) * 12, HY, MZ + Math.sin(a2) * 12), 1.7, 0.6, kit.m.ashlar);
  }
  // 혼유석(상석)·고석 · 망주석 한 쌍 · 장명등(팔각 지붕돌)
  b.box(2.8, 0.45, 1.7, ston, 0, HY + 0.4, MZ + MR + 3.2);
  for (const sx of [-0.9, 0.9]) b.add(new THREE.CylinderGeometry(0.3, 0.34, 0.4, 10).translate(sx, HY + 0.2, MZ + MR + 3.2), ston);
  for (const sx of [-1, 1]) {
    const mx = sx * 4.6, mz = MZ + MR + 3.4;
    b.box(0.7, 0.6, 0.7, ston, mx, HY, mz);
    b.add(new THREE.CylinderGeometry(0.22, 0.28, 2.4, 8).translate(mx, HY + 1.8, mz), ston);
    b.add(new THREE.SphereGeometry(0.32, 10, 8).scale(1, 1.3, 1).translate(mx, HY + 3.2, mz), ston);
  }
  {
    const lz = MZ + MR + 6;
    b.box(1.1, 0.4, 1.1, ston, 0, HY, lz);
    b.add(new THREE.CylinderGeometry(0.28, 0.36, 1.0, 8).translate(0, HY + 0.9, lz), ston);
    b.add(new THREE.CylinderGeometry(0.62, 0.5, 0.25, 8).translate(0, HY + 1.52, lz), ston);
    b.add(new THREE.CylinderGeometry(0.48, 0.48, 0.85, 8).translate(0, HY + 2.07, lz), ston); // 화사석 (불창)
    b.box(0.3, 0.4, 1.0, kit.M("#3a3631"), 0, HY + 1.95, lz);
    const rf = new THREE.CylinderGeometry(0.12, 1.0, 0.5, 8);
    const pp = rf.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pp.count; i++) if (pp.getY(i) < 0 && Math.hypot(pp.getX(i), pp.getZ(i)) > 0.9) pp.setY(i, pp.getY(i) + 0.08);
    rf.computeVertexNormals();
    b.add(rf.translate(0, HY + 2.75, lz), ston); // 팔각 지붕돌
    b.add(lathe([[0, 0.16], [0.15, 0.2], [0.35, 0.1], [0.5, 0.01]], 8).translate(0, HY + 3.0, lz), ston); // 보주
  }
  // 문인석·석마 (안쪽 단) · 무인석·석마 (아래 단), 봉분 둘레 석양·석호 넷씩 (바깥을 보고 앉음)
  for (const sx of [-1, 1]) {
    statue(b, ston, kit.m.granite, sx * 3.6, HY, MZ + MR + 8.5, 2.7, 0.25);
    stoneBeast(b, ston, sx * 5.6, HY, MZ + MR + 8.5, 0, 1.9, 0.75);
    statue(b, ston, kit.m.granite, sx * 3.6, HY, MZ + MR + 11.5, 2.9, 0.25);
    stoneBeast(b, ston, sx * 5.6, HY, MZ + MR + 11.5, 0, 1.9, 0.75);
    for (const deg of [62, 95, 128, 160]) {
      const th = (deg * Math.PI) / 180, R = BR + 1.5;
      const bx = sx * Math.sin(th) * R, bz = MZ + Math.cos(th) * R;
      stoneBeast(b, ston, bx, HY, bz, Math.atan2(bx, bz - MZ), 1.4, 0.6);
    }
  }
  // 정자각: 정전(정면 3칸 맞배) + 앞으로 뻗은 배위청(2칸) = 丁자
  const jz = 0;
  b.box(13, 1.0, 9, kit.m.granite, 0, 0, jz - 1, 0, [4, 0.6]);
  b.box(7, 1.0, 8, kit.m.granite, 0, 0, jz + 7);
  const xs = centered([3.4, 3.8, 3.4]);
  const top = hall(kit, b, { xs, zs: [jz - 4, jz + 2], y: 1.0, colH: 3.6, colR: 0.3, front: "plank", back: "wall", sides: "wall", bracketH: 0.6 });
  const r: RoofOpt = { A: 5.3 + 1.4, B: 3 + 1.8, L: 0, H: 3.6, type: "gable", t: 0.45, rw: 0.45 };
  roof(kit, b, r, [0, eaveY(r, 3, top), jz - 1]);
  const pb = new Batch();
  hall(kit, pb, { xs: [-2.8, 2.8], zs: [-3.5, 0, 3.5], y: 1.0, colH: 3.4, colR: 0.28, front: "open", back: "open", sides: "open", bracketH: 0.5 });
  const pr: RoofOpt = { A: 3.5 + 1.2, B: 2.8 + 1.4, L: 0, H: 2.8, type: "gable", t: 0.4, rw: 0.4 };
  roof(kit, pb, pr, [0, eaveY(pr, 2.8, 4.9), 0]);
  placed(g, (bb) => {
    hall(kit, bb, { xs: [-3.5, 0, 3.5], zs: [-2.8, 2.8], y: 1.0, colH: 3.4, colR: 0.28, front: "open", back: "open", sides: "open", bracketH: 0.5 });
    const rr2: RoofOpt = { A: 3.5 + 1.4, B: 2.8 + 1.3, L: 0, H: 2.8, type: "gable", t: 0.4, rw: 0.4 };
    roof(kit, bb, rr2, [0, eaveY(rr2, 2.8, 4.9), 0]);
  }, 0, 0, jz + 7, Math.PI / 2);
  void pb;
  // 참도 (가운데 신도가 높음) · 홍살문
  b.box(1.6, 0.35, 40, kit.m.stoneLight, -0.85, 0, jz + 31);
  b.box(1.6, 0.22, 40, kit.m.stoneLight, 0.85, 0, jz + 31);
  const hz = jz + 50;
  for (const sx of [-1, 1]) b.add(new THREE.CylinderGeometry(0.22, 0.25, 7, 10).translate(sx * 3.2, 3.5, hz), red);
  b.box(7.2, 0.35, 0.35, red, 0, 5.6, hz);
  b.box(7.2, 0.35, 0.35, red, 0, 6.4, hz);
  for (let i = 0; i < 13; i++) b.add(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 5).translate(-3 + i * 0.5, 7.2, hz), red);
  b.box(0.9, 0.9, 0.12, red, 0, 6.6, hz + 0.25);
  b.build(g);
  // 둘레 소나무
  const rr = rng(5);
  for (let i = 0; i < 18; i++) {
    const a = rr() * Math.PI * 2, d = 22 + rr() * 10;
    placed(g, (bb) => pine(bb, sm.bark, sm.needle, 8 + rr() * 5, (rr() - 0.5) * 0.4, 0), Math.cos(a) * d, 0, HZ + Math.sin(a) * d * 0.8);
  }
  sign(g, "宣陵", false, 1.6, 0, top - 0.6, jz + 2.4);
  addLights(g, night, [[-6, 0.3, 14, 0, 4, 0], [6, 0.3, 14, 0, 4, 0]], "#ffd39a", 0.8);
  return { group: g, walk: [[-6, 14, 6, 52, 0.2]], path: 0, keep: [16, 54], noTree: (x, z) => (Math.abs(x) < 9 && z > -6) || Math.hypot(x, (z - HZ) * 1.25) < 30 };
}

// ───────────────── 코엑스 별마당도서관: 13m 높이 서가 · 유리 천창 (앞을 잘라 안이 보이게) ─────────────────
/** 별마당 나무 바닥 무늬 */
function coexFloorTex() {
  return ctex(256, 256, (c, w) => {
    c.fillStyle = "#e9e2d6";
    c.fillRect(0, 0, w, w);
    c.strokeStyle = "#d6cdbd";
    c.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
      c.beginPath();
      c.moveTo(0, (i * w) / 4);
      c.lineTo(w, (i * w) / 4);
      c.moveTo((i * w) / 4, 0);
      c.lineTo((i * w) / 4, w);
      c.stroke();
    }
  });
}
/** 별마당 책장 무늬 (1.7m 마다 네모 칸 4×4) */
function coexShelfTex() {
  return ctex(256, 256, (c, w, h) => {
    c.fillStyle = "#b98552";
    c.fillRect(0, 0, w, h);
    const r = rng(12);
    const cols = ["#c0392b", "#2c3e50", "#e8d8b8", "#16a085", "#8e44ad", "#d35400", "#f4efe2", "#34495e", "#b08d57", "#e9c46a", "#264653"];
    const n = 4, cw = w / n;
    for (let row = 0; row < n; row++)
      for (let col = 0; col < n; col++) {
        const x0 = col * cw + 5, y0 = row * cw + 5, iw = cw - 10;
        c.fillStyle = "#4a3324"; c.fillRect(x0, y0, iw, iw);
        const kind = r();
        if (kind < 0.25) { c.fillStyle = cols[Math.floor(r() * cols.length)]; c.fillRect(x0 + iw * 0.25, y0 + iw * 0.15, iw * 0.5, iw * 0.82); c.fillStyle = "#ffffff"; c.fillRect(x0 + iw * 0.32, y0 + iw * 0.3, iw * 0.36, 4); }
        else for (let x = x0 + 2; x < x0 + iw - 4; ) { const bw = 3 + r() * 5; const bh = iw * (0.6 + r() * 0.35); c.fillStyle = cols[Math.floor(r() * cols.length)]; c.fillRect(x, y0 + iw - bh, bw - 1, bh); x += bw; }
      }
  });
}
/** 별마당 삼각 격자 천창 (반투명) */
function coexSkyTex() {
  return ctex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = "rgba(235,240,244,0.25)"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(205,210,214,0.7)"; c.lineWidth = 3;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * w / 2, 0); c.lineTo(i * w / 2 + w, h); c.stroke(); c.beginPath(); c.moveTo(i * w / 2 + w, 0); c.lineTo(i * w / 2, h); c.stroke(); }
    c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.moveTo(0, 2); c.lineTo(w, 2); c.stroke();
  });
}

function coex(night: boolean): DioModel {
  const kit = makeKit(night);
  const HX = 34, HZ = 26, H = 16, SH = 13;
  const shelfT = coexShelfTex();
  const floorT = coexFloorTex();
  const shelf = kit.M("#ffffff", shelfT, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: shelfT, emissiveIntensity: 0.25 } : { roughness: 0.8 });
  const { group, ready } = lmGroup("coex", night, [-34.3, -26, 38, 26, 16.5], coexOld, (g) => {
    const triT = coexSkyTex();
    const roofG = new THREE.PlaneGeometry(HX * 2, HZ * 2).rotateX(-Math.PI / 2);
    scaleUV(roofG, HX / 4, HZ / 4);
    g.add(new THREE.Mesh(roofG.translate(0, H + 0.35, 0), new THREE.MeshStandardMaterial({ map: triT, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.3, metalness: 0.4 })));
    sign(g, "별마당도서관", false, 6, -13, SH + 1.6, -0.5);
    if (night)
      for (let i = 0; i < 5; i++) {
        const l = new THREE.PointLight("#ffd9a0", 90, 30);
        l.position.set(-20 + i * 10, 10, -6);
        g.add(l);
      }
  }, { GB_shelf: shelf, GB_floorWood: kit.M("#c79a68", floorT, { roughness: 0.55 }) });
  return { group, ready, keep: [HX + 2, HZ + 2], noTree: (x, z) => Math.abs(x) < HX + 3 && Math.abs(z) < HZ + 3, walk: [[-HX + 12, -10, HX - 12, HZ - 2, 0.3]], path: 8 };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function coexOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const HX = 34, HZ = 26, H = 16;
  const floorT = coexFloorTex();
  b.box(HX * 2, 0.3, HZ * 2, kit.M("#c79a68", floorT, { roughness: 0.55 }), 0, 0, 0, 0, [HX / 6, HZ / 6]); // 사진 대조: 따뜻한 나무 바닥
  // 책장 무늬 (사진 대조): 밝은 원목 네모 칸 격자, 칸마다 세운 책·눕힌 책·표지를 보인 책
  const shelfT = coexShelfTex();
  const shelf = kit.M("#ffffff", shelfT, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: shelfT, emissiveIntensity: 0.25 } : { roughness: 0.8 });
  const wood = kit.M("#b98552", undefined, { roughness: 0.6 });
  const SH = 13;
  // 둘레 벽 서가 (뒤·양옆, 2층 높이)
  b.box(HX * 2 - 4, 11, 1.4, shelf, 0, 0.3, -HZ + 1.4, 0, [HX / 1.7, 11 / 1.7]);
  for (const sx of [-1, 1]) b.box(1.4, 11, HZ * 2 - 6, shelf, sx * (HX - 1.4), 0.3, 1, 0, [HZ / 1.7, 11 / 1.7]);
  // 둥근 네모 서가 탑 둘 (13m, 사방이 책장) — 가운데 마당 양쪽
  for (const [tx, tz, rx, rz] of [[-13, -6, 7.5, 5.2], [13, -2, 6.5, 6.5]] as const) {
    const cyl = new THREE.CylinderGeometry(1, 1, SH, 48, 1, true);
    cyl.scale(rx, 1, rz);
    const circ = Math.PI * (rx + rz);
    scaleUV(cyl, circ / 1.7, SH / 1.7);
    b.add(cyl.translate(tx, 0.3 + SH / 2, tz), shelf);
    b.add(new THREE.CylinderGeometry(1, 1, 0.5, 48).scale(rx + 0.15, 1, rz + 0.15).translate(tx, SH + 0.3 + 0.25, tz), wood);
    b.add(new THREE.CylinderGeometry(1, 1, 0.12, 48).scale(rx + 0.2, 1, rz + 0.2).translate(tx, 0.36, tz), wood);
  }
  // 2층 회랑 (흰 띠 + 유리 난간) · 에스컬레이터
  const railG = new THREE.MeshStandardMaterial({ color: "#d6ecf5", transparent: true, opacity: 0.35, depthWrite: false });
  for (const sx of [-1, 1]) {
    b.box(9, 0.9, HZ * 2 - 6, kit.M("#ede7dc"), sx * (HX - 6.2), 5.6, 1);
    b.box(0.08, 1.1, HZ * 2 - 6, railG, sx * (HX - 10.7), 6.5, 1);
    b.add(beam(V(sx * (HX - 14), 0.3, 16), V(sx * (HX - 14), 6.5, 6), 1.4, 0.9), kit.M("#9aa3aa", undefined, { metalness: 0.6, roughness: 0.3 }));
    b.add(beam(V(sx * (HX - 14) + sx * 0.8, 1.3, 16), V(sx * (HX - 14) + sx * 0.8, 7.5, 6), 0.08, 1.0), railG);
  }
  // 뒤 유리벽 (2층 위로 창 격자)
  const curtT = glassTex({ glass: "#9fc0cf", glass2: "#c7dde6", mullion: "#e8ecee", floors: 2, cols: 4, lit: night ? "#ffe2b0" : undefined, seed: 4 });
  b.box(HX * 2 - 4, H - 11.3, 0.3, kit.M("#ffffff", curtT), 0, 11.3, -HZ + 1.2, 0, [10, 1]);
  // 탁자·의자 · 계단식 좌석
  for (let i = 0; i < 6; i++) b.box(5, 0.8, 1.8, wood, -14 + (i % 3) * 14, 0.3, 9 + Math.floor(i / 3) * 7);
  for (let k = 0; k < 4; k++) b.box(12, 0.45, 1.6, wood, 0, 0.3 + k * 0.45, -16 - k * 1.6);
  // 천장 (사진 대조): 삼각 격자 강철 천창 — 반투명 판 + 격자 무늬
  const triT = coexSkyTex();
  const rib = kit.M("#e6e9ec", undefined, { metalness: 0.5, roughness: 0.3 });
  for (const sx of [-1, 1]) b.box(0.6, 0.9, HZ * 2, rib, sx * HX, H - 0.4, 0);
  b.build(g);
  const roofG = new THREE.PlaneGeometry(HX * 2, HZ * 2).rotateX(-Math.PI / 2);
  scaleUV(roofG, HX / 4, HZ / 4);
  g.add(new THREE.Mesh(roofG.translate(0, H + 0.2, 0), new THREE.MeshStandardMaterial({ map: triT, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.3, metalness: 0.4 })));
  sign(g, "별마당도서관", false, 6, -13, SH + 1.6, -0.5);
  if (night)
    for (let i = 0; i < 5; i++) {
      const l = new THREE.PointLight("#ffd9a0", 90, 30);
      l.position.set(-20 + i * 10, 10, -6);
      g.add(l);
    }
  return { group: g, keep: [HX + 2, HZ + 2], noTree: (x, z) => Math.abs(x) < HX + 3 && Math.abs(z) < HZ + 3, walk: [[-HX + 12, -10, HX - 12, HZ - 2, 0.3]], path: 8 };
}

// ───────────────── 서울시청: 옛 청사(1926, 돌 4층 + 가운데 시계탑) 뒤로 파도처럼 굽은 유리 새 청사 + 타원 잔디 서울광장 ─────────────────
function seoulPlaza(night: boolean): DioModel {
  const { group, ready } = lmGroup("seoul-plaza", night, [-55, -53, 55, 50, 52], seoulPlazaOld, (g) => {
    addLights(g, night, [[-20, 0.3, 20, -10, 10, -4], [20, 0.3, 20, 10, 10, -4], [0, 0.3, 40, 0, 30, -20]], "#ffd39a", 1.4);
  });
  return { group, ready, walk: [[-48, 10, 48, 46, 0.12]], path: 0, keep: [40, 48] };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function seoulPlazaOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  b.box(110, 0.1, 100, kit.m.paving, 0, 0, 0, 0, [14, 12]);
  // 서울광장 타원 잔디
  const lawn = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
  lawn.scale(30, 1, 17);
  lawn.translate(0, 0.16, 26);
  b.add(lawn, sm.grass);
  // 옛 청사 (서울도서관): 석조 4층, 가운데 탑
  const oldT = windowTex({ bg: "#d9cfbd", frame: "#a99a80", win: "#3b4456", lit: night ? "#ffd27a" : undefined, cols: 2, rows: 1, ww: 0.42, wh: 0.55, seed: 3 });
  const oldM = kit.M("#ffffff", oldT, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: oldT, emissiveIntensity: 0.4 } : {});
  b.box(62, 15, 16, oldM, 0, 0, -4, 0, [20, 4]);
  for (const sx of [-1, 1]) b.box(8, 15, 22, oldM, sx * 27, 0, -1, 0, [3, 4]);
  b.box(14, 20, 17, oldM, 0, 0, -3.5, 0, [4, 5]);
  b.box(15, 0.8, 18, kit.m.stoneLight, 0, 20, -3.5);
  b.box(7, 6, 7, oldM, 0, 20.8, -3.5, 0, [2, 1.5]);
  b.add(new THREE.CylinderGeometry(0.15, 0.15, 3, 6).translate(0, 28.3, -3.5), kit.m.ridgeCap);
  const clock = new THREE.Mesh(new THREE.CircleGeometry(1.5, 24), new THREE.MeshStandardMaterial({ color: "#f3efe4", emissive: new THREE.Color(night ? "#fff3d0" : "#000"), emissiveIntensity: 0.8 }));
  clock.position.set(0, 23.6, 0.05);
  g.add(clock);
  b.box(62.6, 0.8, 16.6, kit.m.stoneLight, 0, 15, -4);
  // 새 청사: 뒤로 높아지며 앞으로 굽어 넘어오는 유리 파도 (13층)
  const gt = glassTex({ glass: "#6f93ad", glass2: "#a7c6d8", mullion: "#e8eef2", floors: 13, cols: 30, lit: night ? "#ffe2a8" : undefined });
  const glassM = kit.M("#ffffff", gt, { roughness: 0.15, metalness: 0.35, side: THREE.DoubleSide });
  const prof = (t: number) => {
    // 앞면: 아래(z -22)에서 위로 오르며 앞으로 굽어 넘어옴 → 꼭대기에서 뒤로 넘어가는 지붕
    if (t < 0.7) {
      const u = t / 0.7;
      return [-22 + 15 * u * u, 48 * u] as const;
    }
    const u = (t - 0.7) / 0.3;
    return [-7 - 45 * u, 48 + 4 * Math.sin(u * Math.PI) - 2 * u] as const;
  };
  const N = 30, Wd = 70;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const [z, y] = prof(i / N);
    for (const s2 of [-1, 1]) {
      pos.push((s2 * Wd) / 2, y, z);
      uv.push(s2 < 0 ? 0 : 1, i / N);
    }
  }
  for (let i = 0; i < N; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const wave = new THREE.BufferGeometry();
  wave.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  wave.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  wave.setIndex(idx);
  wave.computeVertexNormals();
  const wm = new THREE.Mesh(wave, glassM);
  wm.castShadow = true;
  g.add(wm);
  // 몸채 (물결 면 뒤, 옆은 막힌 유리 벽)
  b.box(Wd - 0.4, 44, 30, kit.M("#ffffff", glassTex({ glass: "#5d7d98", glass2: "#86a7c2", mullion: "#dfe6ec", floors: 13, cols: 20, lit: night ? "#ffe2a8" : undefined }), { roughness: 0.2, metalness: 0.3 }), 0, 0, -38, 0, [1, 1]);
  b.build(g);
  addLights(g, night, [[-20, 0.3, 20, -10, 10, -4], [20, 0.3, 20, 10, 10, -4], [0, 0.3, 40, 0, 30, -20]], "#ffd39a", 1.4);
  return { group: g, walk: [[-48, 10, 48, 46, 0.12]], path: 0, keep: [40, 48] };
}

// ───────────────── 서울중앙성원 (이태원): 흰 벽 · 큰 아치 입구 · 미나렛 둘 · 둥근 지붕 ─────────────────
function seoulMosque(night: boolean): DioModel {
  const { group, ready } = lmGroup("seoul-mosque", night, [-30, -25, 30, 25, 36], seoulMosqueOld, (g) => {
    addLights(g, night, [[-8, 0.3, 10, 0, 14, -4], [8, 0.3, 10, 0, 14, -4]], "#ffe8c0", 1.3);
  });
  return { group, ready, walk: [[-20, 6, 20, 22, 0.1]], path: 8, keep: [22, 20] };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function seoulMosqueOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const white = kit.M("#f4f2ec", undefined, { roughness: 0.75 });
  const blue = kit.M("#2f6aa8", undefined, { roughness: 0.45 });
  const domeM = kit.M("#e9eef0", undefined, { roughness: 0.4, metalness: 0.15 });
  b.box(60, 0.1, 50, kit.m.paving, 0, 0, 0, 0, [8, 7]);
  // 언덕 위 기단 + 넓은 계단
  b.box(40, 3, 26, kit.m.granite, 0, 0, -8, 0, [10, 1]);
  steps(kit, b, 0, 0, 5, 3, 14, 1);
  const y = 3;
  b.box(28, 12, 16, white, 0, y, -10);
  b.box(30, 0.8, 18, blue, 0, y + 12, -10);
  // 정면 아치 문 (높은 사각 틀 + 아치)
  b.box(12, 16, 2.4, white, 0, y, -1);
  const arch = new THREE.Shape();
  arch.moveTo(-3.6, 0);
  arch.lineTo(-3.6, 8);
  arch.absarc(0, 8, 3.6, Math.PI, 0, true);
  arch.lineTo(3.6, 0);
  const ag = new THREE.ExtrudeGeometry(arch, { depth: 0.3, bevelEnabled: false });
  ag.translate(0, y, 0.25);
  b.add(ag, blue);
  b.box(12.4, 1.2, 2.6, blue, 0, y + 14, -1);
  // 둥근 지붕 (팔각 고리 위)
  b.add(new THREE.CylinderGeometry(6, 6, 2.5, 8).translate(0, y + 12.8 + 1.25, -10), white);
  b.add(new THREE.SphereGeometry(6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1).translate(0, y + 15.3, -10), domeM);
  b.add(new THREE.CylinderGeometry(0.1, 0.2, 2.6, 6).translate(0, y + 23.5, -10), kit.M("#d9b45a", undefined, { metalness: 0.6, roughness: 0.3 }));
  // 미나렛 둘
  for (const sx of [-1, 1]) {
    const mx = sx * 11, mz = -1;
    b.add(new THREE.CylinderGeometry(1.2, 1.4, 26, 8).translate(mx, y + 13, mz), white);
    b.add(new THREE.CylinderGeometry(2.0, 1.4, 1.2, 8).translate(mx, y + 20, mz), blue);
    b.add(new THREE.CylinderGeometry(0.9, 0.9, 3, 8).translate(mx, y + 27.5, mz), white);
    b.add(new THREE.ConeGeometry(1.2, 3.2, 8).translate(mx, y + 30.6, mz), domeM);
  }
  b.build(g);
  addLights(g, night, [[-8, 0.3, 10, 0, 14, -4], [8, 0.3, 10, 0, 14, -4]], "#ffe8c0", 1.3);
  return { group: g, walk: [[-20, 6, 20, 22, 0.1]], path: 8, keep: [22, 20] };
}

// ═════════════════ 부산 ═════════════════

// ───────────────── 해운대 해수욕장: 활 모양 모래사장 · 파라솔 줄 · 뒤 호텔·아파트 줄 · 파도 ─────────────────
function haeundae(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
  // 모래사장 (가운데가 깊은 활 모양)
  const sand = new THREE.Shape();
  sand.moveTo(-120, -30);
  sand.lineTo(120, -30);
  sand.lineTo(120, 4);
  sand.quadraticCurveTo(0, 40, -120, 4);
  const sg = new THREE.ExtrudeGeometry(sand, { depth: 0.6, bevelEnabled: false });
  sg.rotateX(Math.PI / 2);
  sg.translate(0, 0.6, 0);
  b.add(sg, sm.sand);
  // 파도 거품 줄
  const foam = kit.M("#ffffff", undefined, { transparent: true, opacity: 0.8 });
  foam.userData.foam = true;
  for (let k = 0; k < 3; k++) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const x = -120 + i * 10;
      pts.push(V(x, 0.32, 4 + 36 * (1 - (x / 120) ** 2) * 0.5 * 2 * 0.5 + 3 + k * 5));
    }
    for (let i = 0; i < 24; i++) b.add(beam(pts[i], pts[i + 1], 0.12, 0.8), foam);
  }
  // 파라솔 줄 (여름 해운대 색 파라솔)
  const cols = ["#e8505b", "#f9a826", "#3c8dde", "#46b07a", "#ffffff"];
  const r = rng(4);
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 26; i++) {
      const x = -95 + i * 7.5 + (row % 2) * 3;
      const z = -10 + row * 5 + 18 * (1 - (x / 120) ** 2) * 0.55;
      b.add(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 5).translate(x, 0.6 + 1.1, z), kit.M("#ddd"));
      b.add(new THREE.ConeGeometry(1.4, 0.6, 8).translate(x, 0.6 + 2.4, z), kit.M(cols[Math.floor(r() * cols.length)], undefined, { roughness: 0.6 }));
    }
  // 해변 길 + 뒤 건물 줄 (호텔·아파트, 높이 제각각)
  b.box(240, 0.7, 10, kit.M("#cfc8bb", undefined, { roughness: 1 }), 0, 0, -36);
  const wt = windowTex({ bg: "#e9e4da", frame: "#c8c0b0", win: "#3d4a5c", lit: night ? "#ffd27a" : undefined, cols: 3, rows: 4, ww: 0.5, wh: 0.5, seed: 11 });
  const bm = kit.M("#ffffff", wt, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: wt, emissiveIntensity: 0.5 } : {});
  const gtx = kit.M("#ffffff", glassTex({ glass: "#4f6f8a", glass2: "#7fa0bb", mullion: "#dfe6ec", floors: 20, cols: 6, lit: night ? "#ffe2a8" : undefined }), { roughness: 0.2, metalness: 0.3 });
  for (let x = -112; x < 112; x += 14 + r() * 6) {
    const h = 20 + r() * 45, w = 10 + r() * 4;
    b.box(w, h, 12, r() < 0.5 ? bm : gtx, x, 0, -50 - r() * 8, 0, [w / 6, h / 6]);
  }
  b.build(g);
  addLights(g, night, [[-40, 1, -20, -40, 0, 10], [40, 1, -20, 40, 0, 10]], "#ffe2a8", 1.2);
  return { group: g, clip: true, keep: [100, 40], noTree: (_x, z) => z > -44, ground: (_x, z) => (z > -32 ? 0.6 : 0), walk: [[-100, -28, 100, 6, 0.6], [-110, -40, 110, -32, 0.7]], path: 0 };
}

// ───────────────── 동백섬: 바위 해안 산책 데크 · 누리마루 APEC하우스 · 등대 · 동백나무 ─────────────────
function dongbaekseom(night: boolean): DioModel {
  const H = 9;
  const { group, ready } = lmGroup("dongbaekseom", night, [-40, -46, 40, 12, 30], dongbaekseomOld, (g) => {
    // 바다·뭍 받침과 물가 바위는 예전 그대로 (지도에선 넓은 판을 걷어냄), 인어상도 그대로
    const kit = makeKit(night);
    const sm = stoneMats(kit, night);
    const b = new Batch();
    seaLand(g, b, sm, night, H, 4, { seed: 9 });
    statue(b, sm.bronze, kit.m.granite, 26, 4.5, 10, 2.2, 0.4);
    b.build(g);
    addLights(g, night, [[-12, H, 2, -12, H + 6, -21], [18, H, 6, 18, H + 6, -4]], "#ffd39a", 1.2);
  });
  return { group, ready, clip: true, keep: [34, 24], ground: (_x, z) => (z < 4 ? H : 0.25), noTree: (_x, z) => z > 1, walk: [[-36, 5.6, 36, 7.3, 3.95], [-30, -2, 10, 2, H]] };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function dongbaekseomOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const H = 9;
  seaLand(g, b, sm, night, H, 4, { seed: 9 });
  // 누리마루 APEC하우스: 둥근 유리 건물(지름 약 44m, 2층) — 흰 기둥이 빙 두르고, 층마다 넓은 흰 테(처마),
  // 정자 지붕을 본뜬 낮은 은빛 돔에 방사형 골 (사진 대조)
  const nx = -12, nz = -21;
  const glassN = kit.M("#ffffff", glassTex({ glass: "#4f6f86", glass2: "#7c9db5", mullion: "#dfe4e8", floors: 1, cols: 48, lit: night ? "#ffe2a8" : undefined }), { roughness: 0.18, metalness: 0.35 });
  const whiteN = kit.M("#eef0ee", undefined, { roughness: 0.6 });
  const roofN = kit.M("#c5cbcf", undefined, { roughness: 0.35, metalness: 0.55 });
  b.add(new THREE.CylinderGeometry(22.5, 23, 0.8, 48).translate(nx, H + 0.4, nz), kit.m.granite); // 바닥 단
  b.add(new THREE.CylinderGeometry(19, 19, 6, 48, 1, true).translate(nx, H + 0.8 + 3, nz), glassN); // 1층 유리
  b.add(new THREE.CylinderGeometry(23.5, 22.5, 1.2, 48).translate(nx, H + 7.4, nz), whiteN); // 1층 위 흰 테
  b.add(new THREE.CylinderGeometry(18.5, 18.5, 5.4, 48, 1, true).translate(nx, H + 8 + 2.7, nz), glassN); // 2층 유리
  b.add(new THREE.CylinderGeometry(24.5, 23.2, 1.0, 48).translate(nx, H + 13.9, nz), whiteN); // 지붕 처마 테
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    b.add(new THREE.CylinderGeometry(0.28, 0.32, 6.6, 8).translate(nx + Math.cos(a) * 22, H + 0.8 + 3.3, nz + Math.sin(a) * 22), whiteN); // 1층 둘레 흰 기둥
    if (i % 2 === 0) b.add(new THREE.CylinderGeometry(0.22, 0.25, 5.4, 8).translate(nx + Math.cos(a) * 21.5, H + 8 + 2.7, nz + Math.sin(a) * 21.5), whiteN);
  }
  // 낮은 돔 (정자 지붕 곡선) + 골 24줄 + 꼭대기 원
  const dome = new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  dome.scale(23.4, 5.2, 23.4).translate(nx, H + 14.4, nz);
  b.add(dome, roofN);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 8; k++) {
      const t = (k / 8) * (Math.PI / 2) * 0.92;
      pts.push(V(nx + Math.cos(a) * Math.cos(t) * 23.6, H + 14.4 + Math.sin(t) * 5.35, nz + Math.sin(a) * Math.cos(t) * 23.6));
    }
    for (let k = 0; k < 8; k++) b.add(beam(pts[k], pts[k + 1], 0.35, 0.18), whiteN);
  }
  b.add(new THREE.CylinderGeometry(3.2, 3.6, 0.8, 24).translate(nx, H + 19.4, nz), whiteN);
  // 등대 (흰 몸 + 금빛 꼭대기 장식)
  lighthouse(b, kit, night, 18, H, -4, 9, 1.4, "#f4f4f2");
  // 바위 위 인어상 (황옥공주 전설 동상, 받침 위 작은 동상)
  rock(b, sm.rock, 26, 2, 10, 3, 3, 3, 15);
  statue(b, sm.bronze, kit.m.granite, 26, 4.5, 10, 2.2, 0.4);
  // 해안 데크 산책로 (물가 바위 위)
  const deck = kit.M("#9a7350", undefined, { roughness: 0.9 });
  for (let x = -40; x < 40; x += 4) b.box(4.1, 0.25, 2.4, deck, x + 2, 3.8 + Math.sin(x * 0.12) * 0.6, 6.5);
  for (let x = -40; x <= 40; x += 4) b.box(0.2, 3.8 + Math.sin(x * 0.12) * 0.6, 0.2, deck, x, 0, 7.6);
  // 동백나무 (짙은 잎 + 붉은 꽃)
  const r = rng(7);
  for (let i = 0; i < 14; i++) {
    const x = -40 + r() * 80, z = -30 + r() * 22;
    if (Math.hypot(x - nx, z - nz) < 27) continue;
    bigTree(b, sm.bark, kit.M("#1f5a33", undefined, { flatShading: true }), x, z, 5 + r() * 2, 2.6, 60 + i, H);
    for (let k = 0; k < 5; k++) b.add(new THREE.SphereGeometry(0.25, 6, 5).translate(x + (r() - 0.5) * 3, H + 4 + r() * 2, z + (r() - 0.5) * 3), kit.M("#d62a3a"));
  }
  b.build(g);
  addLights(g, night, [[nx, H, 2, nx, H + 6, nz], [18, H, 6, 18, H + 6, -4]], "#ffd39a", 1.2);
  return { group: g, clip: true, keep: [34, 24], ground: (_x, z) => (z < 4 ? H : 0.25), noTree: (_x, z) => z > 1, walk: [[-36, 5.6, 36, 7.3, 3.95], [-30, -2, 10, 2, H]] };
}

// ───────────────── 태종대: 절벽 위 영도등대 · 신선바위 · 망부석 ─────────────────
function taejongdae(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const H = 22;
  seaLand(g, b, sm, night, H, -8, { seed: 12 });
  // 절벽 아래 신선바위 (넓적한 바위 대지)
  const slab = new THREE.CylinderGeometry(16, 18, 5, 14);
  slab.scale(1.4, 1, 0.8);
  slab.translate(0, 2.5, 8);
  b.add(slab, sm.rock);
  for (let i = 0; i < 6; i++) rock(b, sm.rock, -20 + i * 8, 3, 16 + (i % 2) * 3, 3, 2, 3, 80 + i);
  // 망부석 (선 돌)
  rock(b, sm.rock, 14, 7, 6, 1.4, 3.2, 1.2, 99);
  // 영도등대: 흰 등탑 (1906년 처음, 2004년 새로 지음) + 전시관
  const ly = 10;
  rock(b, sm.rock, -8, ly * 0.5, -2, 9, ly * 0.62, 7, 98);
  lighthouse(b, kit, night, -8, ly, -2, 14, 1.8, "#f7f7f5");
  b.box(12, 5, 8, kit.M("#f0ede6"), -16, ly, 0);
  steps(kit, b, -2, ly, 5, H - ly, 2.4, 1, Math.PI);
  // 절벽 위 전망대 데크
  b.box(14, 0.4, 6, kit.M("#9a7350"), 12, H, -12);
  balustrade(kit, b, [V(5, H + 0.4, -9), V(19, H + 0.4, -9)], 1.0, 1.4);
  b.build(g);
  for (let i = 0; i < 10; i++) placed(g, (bb) => pine(bb, sm.bark, sm.needle, 7 + (i % 3) * 2, (i % 2 ? 0.25 : -0.25), 0), -40 + i * 8.5, H, -18 - (i % 3) * 6);
  addLights(g, night, [[0, H, -6, -8, ly + 8, -2]], "#ffe2b5", 1.1);
  return { group: g, clip: true, keep: [34, 26], ground: (_x, z) => (z < -8 ? H : 0.25), noTree: (_x, z) => z > -14, walk: [[-14, 2, 14, 12, 5.1], [-30, -24, 20, -14, H]] };
}

// ───────────────── 오륙도 스카이워크: 절벽에서 바다 위로 뻗은 U자 유리 다리 + 앞바다 오륙도(등대섬) ─────────────────
function oryukdo(night: boolean): DioModel {
  const H = 26;
  const { group, ready } = lmGroup("oryukdo-skywalk", night, [-200, -210, 200, 41, 34], oryukdoOld, (g) => {
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
    addLights(g, night, [[0, H, -18, 0, H, -2]], "#a8d8ff", 1.2);
  });
  return { group, ready, clip: true, keep: [30, 34], cam: { yaw: 0.9 }, ground: (_x, z) => (z < -10 ? H : 0.25), noTree: (x, z) => z > -12 || (Math.abs(x) < 16 && z > -28), walk: [[-12, -26, 12, -14, H + 0.3]] };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function oryukdoOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const H = 26;
  seaLand(g, b, sm, night, H, -10, { seed: 21 });
  // U자 스카이워크 (길이 약 15m)
  const steel = kit.M("#dfe3e8", undefined, { metalness: 0.5, roughness: 0.35 });
  const glassF = new THREE.MeshStandardMaterial({ color: "#bfe3ff", transparent: true, opacity: 0.35, depthWrite: false });
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI;
    pts.push(V(-Math.cos(a) * 5, H, -10 + Math.sin(a) * 13));
  }
  for (let i = 0; i < 16; i++) {
    b.add(beam(pts[i], pts[i + 1], 2.6, 0.25), steel);
    b.add(beam(pts[i].clone().setY(H + 1.1), pts[i + 1].clone().setY(H + 1.1), 0.12, 0.12), steel);
  }
  b.build(g);
  const gp: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) gp.push(pts[i]);
  for (let i = 0; i < 16; i++) {
    const p0 = gp[i], p1 = gp[i + 1];
    const len = p0.distanceTo(p1);
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 1.1, 0.05), glassF);
    m.position.copy(p0.clone().lerp(p1, 0.5)).setY(H + 0.55);
    m.rotation.y = Math.atan2(-(p1.z - p0.z), p1.x - p0.x);
    g.add(m);
  }
  // 오륙도 (방패섬·솔섬·수리섬·송곳섬·굴섬·등대섬)
  const b2 = new Batch();
  const isl: [number, number, number, number][] = [[-26, 14, 4, 6], [-16, 20, 3, 8], [-6, 26, 3.5, 6], [4, 30, 2, 9], [14, 33, 4.5, 7], [26, 36, 5, 7]];
  isl.forEach(([x, z, r, h], i) => rock(b2, sm.rock, x, h * 0.4, z, r, h, r * 0.9, 200 + i));
  lighthouse(b2, kit, night, 26, 5.8, 36, 5, 0.9, "#f4f4f2");
  b2.build(g);
  // 위 전망 광장 · 해맞이공원 길
  const b3 = new Batch();
  b3.box(30, 0.3, 14, kit.m.paving, 0, H, -20);
  b3.build(g);
  addLights(g, night, [[0, H, -18, 0, H, -2]], "#a8d8ff", 1.2);
  return { group: g, clip: true, keep: [30, 34], cam: { yaw: 0.9 }, ground: (_x, z) => (z < -10 ? H : 0.25), noTree: (x, z) => z > -12 || (Math.abs(x) < 16 && z > -28), walk: [[-12, -26, 12, -14, H + 0.3]] };
}

// ───────────────── 자갈치시장: 갈매기 날개 지붕 건물 · 항구 어선 · 바깥 좌판 ─────────────────
function jagalchi(night: boolean): DioModel {
  const Y = 2.3;
  const { group, ready } = lmGroup("jagalchi", night, [-62, -27, 62, 29, 40], jagalchiOld, (g) => {
    const kit = makeKit(night);
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
    const b = new Batch();
    b.box(400, 2.2, 200, kit.m.granite, 0, 0, -100 + 10, 0, [40, 1]);
    b.box(400, 0.1, 200, kit.M("#b9b4aa", undefined, { roughness: 1 }), 0, 2.2, -90);
    b.build(g);
    addLights(g, night, [[-30, Y, 12, -20, 14, -10], [30, Y, 12, 20, 14, -10]], "#ffd39a", 1.4);
  });
  return { group, ready, clip: true, keep: [40, 30], ground: (_x, z) => (z < 10 ? Y : 0.25), noTree: () => true, walk: [[-62, 2, 62, 9, Y]] };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function jagalchiOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();

  g.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
  b.box(400, 2.2, 200, kit.m.granite, 0, 0, -100 + 10, 0, [40, 1]);
  b.box(400, 0.1, 200, kit.M("#b9b4aa", undefined, { roughness: 1 }), 0, 2.2, -90);
  const Y = 2.3;
  // 건물: 유리벽 7층 + 지붕 위 흰 갈매기 날개 셋
  const gt = glassTex({ glass: "#58788f", glass2: "#89a9bf", mullion: "#e5eaee", floors: 7, cols: 18, lit: night ? "#ffe2a8" : undefined });
  b.box(70, 28, 26, kit.M("#ffffff", gt, { roughness: 0.2, metalness: 0.3 }), 0, Y, -14, 0, [1, 1]);
  const wing = kit.M("#f8f8f6", undefined, { roughness: 0.4, side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    const cx = -22 + i * 22;
    const sh = new THREE.Shape();
    sh.moveTo(-12, 0);
    sh.quadraticCurveTo(-6, 9, 0, 3.5);
    sh.quadraticCurveTo(6, 9, 12, 0);
    sh.quadraticCurveTo(6, 6, 0, 1.6);
    sh.quadraticCurveTo(-6, 6, -12, 0);
    const wg = new THREE.ExtrudeGeometry(sh, { depth: 24, bevelEnabled: false, curveSegments: 12 });
    wg.translate(cx, Y + 28, -26);
    b.add(wg, wing);
  }
  // 바깥 좌판 줄 (빨간 고무 대야 · 파라솔)
  const r = rng(6);
  for (let i = 0; i < 18; i++) {
    const x = -60 + i * 7;
    b.box(4, 0.9, 2.2, kit.M("#9aa6b0"), x, Y, 6);
    for (let k = 0; k < 3; k++) b.add(new THREE.CylinderGeometry(0.45, 0.35, 0.3, 10).translate(x - 1.2 + k * 1.2, Y + 1.05, 6), kit.M("#d6312b"));
    b.add(new THREE.ConeGeometry(2.4, 0.8, 8).translate(x, Y + 3, 6), kit.M(r() < 0.5 ? "#f2f2f2" : "#3c8dde"));
    b.add(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 5).translate(x, Y + 1.5, 6), kit.M("#888"));
  }
  // 어선 (항구에 나란히)
  const boatC = ["#2f6fd6", "#e8505b", "#1f9d6a", "#f2a51a"];
  for (let i = 0; i < 7; i++) {
    const x = -54 + i * 17, z = 22;
    const hull = new THREE.CylinderGeometry(2.4, 1.2, 13, 8, 1, false, 0, Math.PI);
    hull.rotateZ(Math.PI / 2);
    hull.rotateX(Math.PI);
    hull.rotateY(Math.PI / 2);
    hull.translate(x, 0.9, z);
    b.add(hull, kit.M(boatC[i % 4]));
    b.box(3.6, 0.3, 11, kit.M("#f2efe6"), x, 0.9, z);
    b.box(2.6, 2.4, 3, kit.M("#ffffff"), x, 1.2, z - 2);
    b.add(new THREE.CylinderGeometry(0.08, 0.08, 6, 5).translate(x, 4, z + 2), kit.M("#666"));
  }
  b.build(g);
  addLights(g, night, [[-30, Y, 12, -20, 14, -10], [30, Y, 12, 20, 14, -10]], "#ffd39a", 1.4);
  return { group: g, clip: true, keep: [40, 30], ground: (_x, z) => (z < 10 ? Y : 0.25), noTree: () => true, walk: [[-62, 2, 62, 9, Y]] };
}

// ───────────────── 흰여울문화마을: 바다 절벽 끝에 늘어선 흰 집 · 좁은 골목 · 앞바다 배들 ─────────────────
function huinnyeoul(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const H = 18;
  seaLand(g, b, sm, night, H, -6, { seed: 31, top: kit.M("#d9d4cb", undefined, { roughness: 1 }) });
  // 아래 해안 산책로 (절영 해안길)
  b.box(300, 0.4, 5, kit.M("#cfc8bb"), 0, 1.6, -3);
  b.box(300, 1.6, 5, kit.m.granite, 0, 0, -3);
  // 골목 (절벽 끝 좁은 길) + 흰 집 두 줄
  b.box(300, 0.15, 2.6, kit.M("#c4bdb1"), 0, H, -9);
  const r = rng(13);
  const wt = windowTex({ bg: "#ffffff", frame: "#ffffff", win: "#3c6e9e", lit: night ? "#ffd27a" : undefined, cols: 2, rows: 1, ww: 0.32, wh: 0.4, seed: 5 });
  const roofCols = ["#3c8dde", "#4aa3c4", "#e0e0dc", "#7fb3e6", "#e8505b"];
  const hs: { x: number; z: number; w: number; d: number; h: number; c: string }[] = [];
  for (const [z0, d0] of [[-14, 6], [-24, 7]] as const)
    for (let x = -70; x < 70; ) {
      const w = 4 + r() * 3;
      hs.push({ x: x + w / 2, z: z0 - d0 / 2, w, d: d0 - r() * 1.2, h: 3 + (r() < 0.4 ? 3 : 0), c: roofCols[Math.floor(r() * roofCols.length)] });
      x += w + 0.3 + r() * 0.6;
    }
  const hm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), kit.M("#ffffff", wt, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: wt, emissiveIntensity: 0.25 } : {}), hs.length);
  const rm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.3, 1).translate(0, 0.15, 0), kit.M("#ffffff"), hs.length);
  const o = new THREE.Object3D();
  hs.forEach((h, i) => {
    o.position.set(h.x, H, h.z);
    o.scale.set(h.w, h.h, h.d);
    o.updateMatrix();
    hm.setMatrixAt(i, o.matrix);
    o.position.set(h.x, H + h.h, h.z);
    o.scale.set(h.w + 0.2, 1, h.d + 0.2);
    o.updateMatrix();
    rm.setMatrixAt(i, o.matrix);
    rm.setColorAt(i, new THREE.Color(h.c));
  });
  for (const m of [hm, rm]) {
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  // 골목 난간 (바다 쪽)
  for (let x = -70; x < 70; x += 2) b.box(0.15, 1.0, 0.15, kit.M("#ffffff"), x, H, -7.6);
  b.box(140, 0.12, 0.12, kit.M("#ffffff"), 0, H + 1.0, -7.6);
  // 앞바다 묘박지 배
  for (let i = 0; i < 5; i++) {
    const x = -50 + i * 25, z = 16 + (i % 2) * 12;
    b.box(16, 3, 4.5, kit.M(i % 2 ? "#a83a32" : "#2f4f7a"), x, 0, z);
    b.box(5, 3.5, 4, kit.M("#f2efe6"), x - 4.5, 3, z);
  }
  b.build(g);
  addLights(g, night, [[0, H, 0, 0, H + 3, -14]], "#ffd39a", 1.0);
  return { group: g, clip: true, keep: [40, 26], ground: (_x, z) => (z < -6 ? H : 0.25), noTree: (_x, z) => z > -30, walk: [[-60, -10, 60, -8, H + 0.15], [-80, -5, 80, -1, 2]] };
}

// ───────────────── 블루라인파크: 바닷가 해변열차 · 높은 레일 위 스카이캡슐 · 청사포 쌍둥이 등대 ─────────────────
function blueline(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const H = 4;
  seaLand(g, b, sm, night, H, 4, { seed: 41 });
  // 언덕 (뒤로 솟은 숲)
  b.box(400, 14, 30, sm.rock, 0, 0, -40);
  b.box(400, 0.3, 30, sm.grass, 0, 14, -40);
  // 해변열차 선로 (땅 위) · 스카이캡슐 레일 (7~10m 높이 기둥 위)
  b.box(300, 0.4, 3.4, kit.M("#7c6f62"), 0, H, -8);
  for (const sz of [-0.7, 0.7]) b.box(300, 0.15, 0.15, kit.M("#888"), 0, H + 0.4, -8 + sz);
  const rail = kit.M("#e9ecef", undefined, { metalness: 0.5, roughness: 0.35 });
  const RY = H + 8;
  b.box(300, 0.6, 1.4, rail, 0, RY, -1);
  for (let x = -140; x <= 140; x += 12) b.add(new THREE.CylinderGeometry(0.35, 0.45, RY, 8).translate(x, RY / 2, -1), rail);
  // 청사포 쌍둥이 등대 (빨강·하양)
  b.box(60, 3, 6, kit.m.granite, 70, 0, 30);
  lighthouse(b, kit, night, 96, 3, 30, 8, 1.3, "#d6312b");
  lighthouse(b, kit, night, 46, 3, 36, 8, 1.3, "#f4f4f2");
  b.build(g);
  // 열차 (두 칸, 알록달록)
  const train = new THREE.Group();
  const tb = new Batch();
  const tc = ["#f9d423", "#3c8dde"];
  tc.forEach((c, i) => {
    tb.box(11, 3.2, 3, kit.M(c, undefined, { roughness: 0.5 }), i * 11.6, H + 0.5, 0);
    tb.box(10, 1.2, 3.05, new THREE.MeshStandardMaterial({ color: "#bfe3ff", transparent: true, opacity: 0.6 }), i * 11.6, H + 2, 0);
  });
  tb.build(train);
  train.position.z = -8;
  g.add(train);
  // 스카이캡슐 (4인승 작은 칸들)
  const capC = ["#e8505b", "#f9a826", "#46b07a", "#3c8dde", "#ff7eb6", "#9b59b6"];
  const caps = capC.map((c) => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(1.1, 1.2, 4, 10).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, emissive: new THREE.Color(night ? c : "#000"), emissiveIntensity: night ? 0.5 : 0 }));
    g.add(m);
    return m;
  });
  addLights(g, night, [[0, H, 10, 0, RY, -1]], "#ffd39a", 1.0);
  return {
    group: g,
    clip: true,
    keep: [40, 20],
    ground: (_x, z) => (z < -25 ? 14 : z < 4 ? H : 0.25),
    noTree: (_x, z) => z > -26,
    walk: [[-60, -5, 60, 2, H]],
    update: (t) => {
      train.position.x = ((t * 6) % 240) - 120;
      caps.forEach((c, i) => c.position.set(((t * 3 + i * 14) % 240) - 120, RY + 1.6, -1));
    },
  };
}

// ───────────────── 송도해상케이블카: 바다 위 주탑 · 줄 · 오가는 칸 + 송도 구름산책로 · 해변 ─────────────────
function songdo(night: boolean): DioModel {
  const kit = makeKit(night);
  const path = [V(-80, 9, 0), V(-20, 60, 0), V(40, 70, 0), V(78, 39, 10)];
  const cabC = ["#e8505b", "#3c8dde", "#f9d423", "#ffffff", "#46b07a"];
  const curve = new THREE.CatmullRomCurve3(path, false, "centripetal");
  const cabs = Array.from({ length: 10 }, (_, i) => new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.6).translate(0, -3, 0), new THREE.MeshStandardMaterial({ color: cabC[i % cabC.length], roughness: 0.3, transparent: i % 3 === 0, opacity: i % 3 === 0 ? 0.6 : 1, emissive: new THREE.Color(night ? cabC[i % cabC.length] : "#000"), emissiveIntensity: night ? 0.5 : 0 })));
  const glass = kit.M("#ffffff", glassTex({ glass: "#5d7d98", glass2: "#86a7c2", mullion: "#dfe6ec", floors: 2, cols: 6, lit: night ? "#ffe2a8" : undefined }));
  const { group, ready } = lmGroup("songdo-cablecar", night, [-200, -53, 200, 40, 72.3], songdoOld, (g) => {
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
    for (const c of cabs) g.add(c);
    addLights(g, night, [[-20, 1, 10, -20, 50, 0], [40, 1, 10, 40, 60, 0]], "#9ec7ff", 1.3);
  }, { GB_sdGlass: glass });
  return {
    group,
    ready,
    clip: true,
    keep: [80, 30],
    ground: (x, z) => (x > 70 && z > -20 && z < 40 ? 30 : z < -15 ? 0.6 : 0.25),
    noTree: (x, z) => !(x > 72 && z > -18 && z < 38),
    walk: [[-90, -45, 60, -20, 0.6]],
    update: (t) => {
      cabs.forEach((c, i) => {
        const dir = i % 2 ? 1 : -1;
        let s = ((t * 0.02 + i / 10) % 1 + 1) % 1;
        if (dir < 0) s = 1 - s;
        curve.getPointAt(s, c.position);
        c.position.z += dir * 1.6;
      });
    },
  };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function songdoOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
  b.box(400, 0.6, 30, sm.sand, 0, 0, -30);
  b.box(400, 0.8, 8, kit.M("#cfc8bb"), 0, 0, -49);
  // 양 끝 정거장 (왼쪽 해변 · 오른쪽 암남공원 언덕)
  b.box(14, 10, 12, kit.M("#ffffff", glassTex({ glass: "#5d7d98", glass2: "#86a7c2", mullion: "#dfe6ec", floors: 2, cols: 6 })), -80, 0, -30);
  b.box(60, 30, 60, sm.rock, 100, 0, 10);
  b.box(60, 0.3, 60, sm.grass, 100, 30, 10);
  b.box(14, 10, 12, kit.M("#ffffff", glassTex({ glass: "#5d7d98", glass2: "#86a7c2", mullion: "#dfe6ec", floors: 2, cols: 6 })), 78, 30, 10);
  // 주탑 (바다 위)
  const tw = kit.M("#e9ecef", undefined, { metalness: 0.4, roughness: 0.4 });
  for (const [x, h] of [[-20, 60], [40, 70]] as const) {
    for (const sz of [-1, 1]) b.add(beam(V(x, 0, sz * 4), V(x, h, sz * 1.5), 1.6, 1.6), tw);
    b.box(2, 1.6, 10, tw, x, h, 0);
  }
  // 줄 (정거장 → 주탑 → 정거장)
  const path = [V(-80, 9, 0), V(-20, 60, 0), V(40, 70, 0), V(78, 39, 10)];
  for (const sz of [-1.6, 1.6])
    for (let i = 0; i < 3; i++) b.add(beam(path[i].clone().setZ(path[i].z + sz), path[i + 1].clone().setZ(path[i + 1].z + sz), 0.15, 0.15), kit.M("#444"));
  // 구름산책로 (바다 위 굽은 데크)
  const deck = kit.M("#cfd6dc", undefined, { roughness: 0.6 });
  const cp: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    cp.push(V(-40 + t * 70, 6, -14 + Math.sin(t * Math.PI) * 40));
  }
  for (let i = 0; i < 20; i++) {
    b.add(beam(cp[i], cp[i + 1], 3, 0.4), deck);
    b.add(new THREE.CylinderGeometry(0.3, 0.3, 6, 6).translate(cp[i].x, 3, cp[i].z), deck);
  }
  b.build(g);
  // 케이블카 칸 (일부 바닥이 투명한 크리스탈 칸)
  const cabC = ["#e8505b", "#3c8dde", "#f9d423", "#ffffff", "#46b07a"];
  const curve = new THREE.CatmullRomCurve3(path, false, "centripetal");
  const cabs = Array.from({ length: 10 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.6).translate(0, -3, 0), new THREE.MeshStandardMaterial({ color: cabC[i % cabC.length], roughness: 0.3, transparent: i % 3 === 0, opacity: i % 3 === 0 ? 0.6 : 1, emissive: new THREE.Color(night ? cabC[i % cabC.length] : "#000"), emissiveIntensity: night ? 0.5 : 0 }));
    g.add(m);
    return m;
  });
  addLights(g, night, [[-20, 1, 10, -20, 50, 0], [40, 1, 10, 40, 60, 0]], "#9ec7ff", 1.3);
  return {
    group: g,
    clip: true,
    keep: [80, 30],
    ground: (x, z) => (x > 70 && z > -20 && z < 40 ? 30 : z < -15 ? 0.6 : 0.25),
    noTree: (x, z) => !(x > 72 && z > -18 && z < 38),
    walk: [[-90, -45, 60, -20, 0.6]],
    update: (t) => {
      cabs.forEach((c, i) => {
        const dir = i % 2 ? 1 : -1;
        let s = ((t * 0.02 + i / 10) % 1 + 1) % 1;
        if (dir < 0) s = 1 - s;
        curve.getPointAt(s, c.position);
        c.position.z += dir * 1.6;
      });
    },
  };
}

// ───────────────── 동래읍성: 비탈 따라 오르는 성벽 · 북문(홍예 + 문루) · 장대 ─────────────────
function dongnaeEupseong(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const slope = (z: number) => Math.max(0, Math.min(16, (-z + 10) * 0.32));
  // 비탈 땅
  const pos: number[] = [], idx: number[] = [];
  const N = 30, S = 140;
  for (let i = 0; i <= N; i++)
    for (let j = 0; j <= N; j++) {
      const x = -S / 2 + (j * S) / N, z = -S / 2 + (i * S) / N;
      pos.push(x, slope(z), z);
    }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const a = i * (N + 1) + j;
      idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2);
    }
  const land = new THREE.BufferGeometry();
  land.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  land.setIndex(idx);
  b.add(land, sm.grass);
  // 북문: 홍예 석축 + 단층 팔작 문루
  const gy = slope(-6);
  const gb = new Batch();
  gateBase(kit, gb, { wb: 14, wt: 12, h: 5, d: 8, arches: [[0, 3.6, 4.2]] });
  pavilion(kit, gb, { xs: centered([3.2, 3.6, 3.2]), zs: [-2.4, 0, 2.4], y: 5, lowH: 3.0, upH: 0.1, up: 0.9, upz: 0.8, over: 2.0, lowRoofH: 0.1, upRoofH: 3.6, ridge: 3, lift: 0.7, japsang: 3, lowFill: "open", type: "hipgable" });
  const gg = new THREE.Group();
  gb.build(gg);
  gg.position.set(0, gy, -10);
  g.add(gg);
  // 성벽: 문 양옆에서 비탈 따라 올라감
  for (const sx of [-1, 1])
    for (let i = 0; i < 12; i++) {
      const x = sx * (7 + i * 4 + 2), z = -10 - i * 3.2;
      const y = slope(z);
      b.box(4.3, 4.4, 4.2, kit.m.ashlar, x, y - 1, z, sx * 0.65, [0.9, 0.9]);
      parapet(kit, b, V(x - 2 * Math.cos(sx * 0.65), y + 3.4, z + 2 * Math.sin(sx * 0.65)), V(x + 2 * Math.cos(sx * 0.65), y + 3.4, z - 2 * Math.sin(sx * 0.65)), 1.0, 0.5, 2);
    }
  // 장대 (꼭대기 지휘소 정자)
  const jb = new Batch();
  templeHall(kit, jb, { xw: [3, 3.4, 3], zw: [2.6, 2.6], z: 0, y: 0, colH: 3, roofH: 3.2, over: 1.6, type: "hipgable", plat: 0.8, front: "open", sides: "open", bracket: 0.5 });
  const jg = new THREE.Group();
  jb.build(jg);
  jg.position.set(-34, slope(-48), -48);
  g.add(jg);
  b.build(g);
  sign(g, "北門", false, 1.6, 0, gy + 7.2, -10 + 2.9);
  addLights(g, night, [[-6, gy, 0, 0, gy + 6, -10], [6, gy, 0, 0, gy + 6, -10]], "#ffd39a", 1.2);
  return { group: g, clip: true, ground: (_x, z) => slope(z), walk: [[-2, -4, 2, 30, 0], [-20, 8, 20, 30, 0]], path: 4, keep: [30, 26] };
}

// ═════════════════ 강원 ═════════════════

// ───────────────── 정동진: 바닷가 기차역 · 선로 · 해변 · 모래시계 ─────────────────
function jeongdongjin(night: boolean): DioModel {
  const kit = makeKit(night);
  const sx0 = -20, sz0 = -24, sx = 30;
  const wallT = windowTex({ bg: "#f3f1ec", frame: "#cfd3d6", win: "#3f5566", lit: night ? "#ffd99a" : undefined, cols: 2, rows: 1, ww: 0.5, wh: 0.42, seed: 8 });
  const stW = kit.M("#ffffff", wallT, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: wallT, emissiveIntensity: 0.35 } : {});
  const train = new THREE.Group();
  const { group, ready } = lmGroup("jeongdongjin-station", night, [-200, -52, 200, 13, 10.4], jeongdongjinOld, (g) => {
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
    sign(g, "정동진역", false, 6.2, sx0 + 2, 5.6, sz0 - 4.1);
    g.children[g.children.length - 1].rotation.y = Math.PI; // 글씨 면이 역 앞마당(-z) 쪽으로
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.0, 1.4, 32).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#dff3ff", transparent: true, opacity: 0.4, depthWrite: false }));
    disc.position.set(sx, 5.8, 4);
    g.add(disc);
    const tb = new Batch();
    for (let i = 0; i < 4; i++) tb.box(19, 3.6, 3, kit.M(i === 0 ? "#2f6fd6" : "#e9ecef"), i * 20, 1.4, 0);
    tb.build(train);
    train.position.z = -14;
    g.add(train);
    addLights(g, night, [[sx, 1, 10, sx, 6, 4], [-20, 1, -36, -20, 4, -24]], "#ffd39a", 1.0);
  }, { GB_jdWall: stW });
  return {
    group,
    ready,
    clip: true,
    keep: [60, 30],
    ground: (_x, z) => (z < -13 ? 1.0 : 0.6),
    noTree: (_x, z) => z > -34,
    walk: [[-80, -6, 80, 10, 0.6]],
    update: (t) => {
      train.position.x = ((t * 14) % 500) - 250;
    },
  };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function jeongdongjinOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
  b.box(400, 0.6, 26, sm.sand, 0, 0, 0);
  b.box(400, 1.0, 40, sm.grass, 0, 0, -32);
  // 선로 (해변 바로 뒤)
  b.box(400, 0.3, 4, kit.M("#7c6f62"), 0, 1.0, -14);
  for (const sz of [-0.72, 0.72]) b.box(400, 0.15, 0.12, kit.M("#888"), 0, 1.3, -14 + sz);
  for (let x = -190; x < 190; x += 1.2) b.box(0.25, 0.1, 2.6, kit.M("#5a4a3a"), x, 1.25, -14);
  // 역사 (사진 대조): 길쭉한 단층, 흰 벽 + 아래 파란 띠, 주황빛 붉은 기와 우진각 지붕, 앞(땅 쪽) 지붕 위 파란 '정동진역' 간판, 국기 두 개
  const wallT = windowTex({ bg: "#f3f1ec", frame: "#cfd3d6", win: "#3f5566", lit: night ? "#ffd99a" : undefined, cols: 2, rows: 1, ww: 0.5, wh: 0.42, seed: 8 });
  const stW = kit.M("#ffffff", wallT, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: wallT, emissiveIntensity: 0.35 } : {});
  const sx0 = -20, sz0 = -24;
  b.box(30, 3.8, 8.5, stW, sx0, 1.0, sz0, 0, [7, 1]);
  b.box(30.1, 0.9, 8.6, kit.M("#3f74b8"), sx0, 1.0, sz0); // 아래 파란 띠
  b.box(4.5, 2.6, 0.3, kit.M(night ? "#ffe0a8" : "#2c3a44", undefined, night ? { emissive: new THREE.Color("#ffd28a"), emissiveIntensity: 0.6 } : {}), sx0 - 3, 1.0, sz0 - 4.3); // 출입문 유리
  const redRoof = kit.M("#c9472c", undefined, { roughness: 0.7 });
  {
    const rg = new THREE.BoxGeometry(32.4, 2.0, 10.6);
    const p2 = rg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p2.count; i++) if (p2.getY(i) > 0) { p2.setX(i, p2.getX(i) * 0.72); p2.setZ(i, p2.getZ(i) * 0.08); }
    rg.computeVertexNormals();
    rg.translate(sx0, 1.0 + 3.8 + 1.0, sz0);
    b.add(rg, redRoof);
    b.box(32.6, 0.25, 10.8, kit.M("#e9e6df"), sx0, 4.75, sz0); // 처마 끝
    b.box(3.4, 2.2, 3, stW, sx0 + 8, 4.8, sz0 + 1); // 굴뚝·환기탑 (지붕 위 작은 박공)
    b.box(3.8, 0.5, 3.4, redRoof, sx0 + 8, 7.0, sz0 + 1);
  }
  sign(g, "정동진역", false, 6.2, sx0 + 2, 5.6, sz0 - 4.1);
  g.children[g.children.length - 1].rotation.y = Math.PI; // 글씨 면이 역 앞마당(-z) 쪽으로
  for (const fx of [-9, -6]) {
    b.add(new THREE.CylinderGeometry(0.07, 0.09, 9, 6).translate(sx0 + fx, 1.0 + 4.5, sz0 - 7.5), kit.M("#e0e0e0", undefined, { metalness: 0.5 }));
    b.box(2.0, 1.3, 0.04, kit.M("#f6f6f6"), sx0 + fx + 1.05, 8.4, sz0 - 7.5); // 깃발
  }
  b.box(40, 0.3, 14, kit.M("#b9b4aa"), sx0, 1.0, sz0 - 13); // 역 앞 마당
  // 승강장 (선로 쪽, 바다 바로 앞)
  b.box(60, 0.5, 3.2, kit.M("#cfc8bb"), sx0 + 10, 1.0, -17.2);
  for (let x = -14; x <= 34; x += 6) b.box(0.15, 2.6, 0.15, kit.M("#7d8790"), sx0 + x, 1.5, -17.6);
  b.box(50, 0.15, 2.2, kit.M("#5f6b74"), sx0 + 10, 4.1, -17.4); // 승강장 지붕
  // 모래시계 (지름 8m 유리 원판, 모래공원)
  const sx = 30;
  b.box(10, 1, 4, kit.m.granite, sx, 0.6, 4);
  b.add(new THREE.TorusGeometry(4.2, 0.4, 8, 32).rotateY(Math.PI / 2).translate(sx, 5.8, 4), kit.M("#b8bec4", undefined, { metalness: 0.6 }));
  b.build(g);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.0, 1.4, 32).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#dff3ff", transparent: true, opacity: 0.4, depthWrite: false }));
  disc.position.set(sx, 5.8, 4);
  g.add(disc);
  // 지나가는 기차
  const train = new THREE.Group();
  const tb = new Batch();
  for (let i = 0; i < 4; i++) tb.box(19, 3.6, 3, kit.M(i === 0 ? "#2f6fd6" : "#e9ecef"), i * 20, 1.4, 0);
  tb.build(train);
  train.position.z = -14;
  g.add(train);
  addLights(g, night, [[sx, 1, 10, sx, 6, 4], [-20, 1, -36, -20, 4, -24]], "#ffd39a", 1.0);
  return {
    group: g,
    clip: true,
    keep: [60, 30],
    ground: (_x, z) => (z < -13 ? 1.0 : 0.6),
    noTree: (_x, z) => z > -34,
    walk: [[-80, -6, 80, 10, 0.6]],
    update: (t) => {
      train.position.x = ((t * 14) % 500) - 250;
    },
  };
}

// ───────────────── 속초해수욕장 · 속초아이 대관람차 (65m) ─────────────────
function sokchoBeach(night: boolean): DioModel {
  // 받침·다리·매표소는 glb(sokcho-eye), 도는 바퀴는 따로 glb(sokcho-eye-wheel), 칸은 three.js
  const X = -10, Z = -26, R = 30, N = 36, hub = R + 5;
  const cols = ["#8e1f2c", "#c8a64a", "#1f3f6e"];
  let upd: ((t: number) => void) | undefined;
  const { group, ready, oldModel } = lmGroup("sokcho-eye", night, [-30, -48, 90, 14, 66], sokchoBeachOld, (g) => {
    const kit = makeKit(night);
    const sm = stoneMats(kit, night);
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
    const b = new Batch();
    b.box(400, 0.6, 50, sm.sand, 0, 0, -10);
    b.box(400, 0.8, 30, kit.M("#cfc8bb"), 0, 0, -50);
    b.build(g);
    const wheel = new THREE.Group();
    wheel.position.set(X, hub, Z);
    g.add(wheel);
    const wready = lmInto(wheel, "sokcho-eye-wheel", night, [-R - 1, -3, R + 1, 3, 1]);
    void wready;
    const cabs: THREE.Mesh[] = [];
    for (let i = 0; i < N; i++) {
      const col = cols[Math.floor((i / N) * cols.length)];
      const c = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10).translate(0, -0.9, 0), new THREE.MeshStandardMaterial({ color: col, roughness: 0.25, metalness: 0.3, emissive: new THREE.Color(night ? col : "#000"), emissiveIntensity: night ? 0.5 : 0 }));
      c.add(new THREE.Mesh(new THREE.SphereGeometry(1.12, 14, 6, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.25).translate(0, -0.9, 0), new THREE.MeshStandardMaterial({ color: "#1c2836", roughness: 0.1, metalness: 0.5 })));
      g.add(c);
      cabs.push(c);
    }
    upd = (t: number) => {
      const rot = t * 0.05;
      wheel.rotation.z = rot;
      cabs.forEach((c, i) => {
        const a = (i / N) * Math.PI * 2 + rot;
        c.position.set(X + Math.cos(a) * (R + 1.3), hub + Math.sin(a) * (R + 1.3), Z);
      });
    };
    upd(0);
  });
  return { group, ready, clip: true, keep: [40, 36], noTree: (_x, z) => z > -48, ground: (_x, z) => (z > -35 ? 0.6 : 0.8), walk: [[-60, -32, 70, 10, 0.6]], path: 0, update: (t) => (oldModel()?.update ?? upd)?.(t) };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function sokchoBeachOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
  b.box(400, 0.6, 50, sm.sand, 0, 0, -10);
  b.box(400, 0.8, 30, kit.M("#cfc8bb"), 0, 0, -50);
  b.build(g);
  const upd = ferrisWheel(kit, g, night, -10, -26, 30, 36, ["#8e1f2c", "#c8a64a", "#1f3f6e"]); // 사진: 칸 색이 구간별(짙은 빨강·금색·남색)
  const b2 = new Batch();
  b2.box(20, 5, 10, kit.M("#ffffff", glassTex({ glass: "#5d7d98", glass2: "#86a7c2", mullion: "#dfe6ec", floors: 1, cols: 8 })), -10, 0.6, -42);
  const r = rng(3);
  for (let i = 0; i < 30; i++) {
    const x = 20 + (i % 10) * 7, z = -4 + Math.floor(i / 10) * 7;
    b2.add(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 5).translate(x, 1.7, z), kit.M("#ddd"));
    b2.add(new THREE.ConeGeometry(1.4, 0.6, 8).translate(x, 3, z), kit.M(["#e8505b", "#3c8dde", "#f9a826"][Math.floor(r() * 3)]));
  }
  b2.build(g);
  return { group: g, clip: true, keep: [40, 36], noTree: (_x, z) => z > -48, ground: (_x, z) => (z > -35 ? 0.6 : 0.8), walk: [[-60, -32, 70, 10, 0.6]], path: 0, update: upd };
}

// ───────────────── 아바이마을 갯배: 좁은 물길을 줄 당겨 건너는 배 · 낮은 집 · 위 다리 ─────────────────
function abai(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();

  g.add(new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.25, 0), water(night)));
  // 물길 양쪽 뭍 (앞 = 중앙동 쪽, 뒤 = 청호동 아바이마을)
  for (const [z0, z1] of [[14, 90], [-90, -14]] as const) {
    b.box(400, 2.4, z1 - z0, kit.m.granite, 0, 0, (z0 + z1) / 2, 0, [40, 1]);
    b.box(400, 0.1, z1 - z0, kit.M("#b9b4aa"), 0, 2.4, (z0 + z1) / 2);
  }
  // 갯배 선착장
  for (const z of [-14, 14]) b.box(8, 2.4, 3, kit.m.stoneLight, 0, 0, z + (z < 0 ? 1.5 : -1.5));
  // 아바이마을 낮은 집들 (지붕 색 제각각)
  const r = rng(9);
  const roofs = ["#3b5f8a", "#a8342b", "#3e7a5a", "#7a6a5a"];
  for (let i = 0; i < 18; i++) {
    const x = -60 + (i % 9) * 14 + r() * 3, z = -26 - Math.floor(i / 9) * 14;
    b.box(10, 3.2, 8, kit.M("#eee8dc"), x, 2.4, z);
    const pr = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1);
    pr.rotateY(Math.PI / 4);
    pr.scale(8, 2, 6);
    pr.translate(x, 2.4 + 3.2 + 1, z);
    b.add(pr, kit.M(roofs[i % 4]));
  }
  // 위로 지나는 다리 (금강대교 쪽, 높은 상판 + 사장 케이블 탑)
  b.box(14, 1.4, 400, kit.M("#d5dade"), 60, 22, 0);
  for (const z of [-60, 60]) b.add(new THREE.CylinderGeometry(1.5, 1.8, 22, 8).translate(60, 11, z), kit.M("#c9c6bf"));
  b.add(new THREE.BoxGeometry(2, 30, 2).translate(60, 38, 0), kit.M("#eef0f2"));
  for (let k = 1; k <= 5; k++) for (const s of [-1, 1]) b.add(beam(V(60, 52 - k * 2, 0), V(60, 23, s * k * 12), 0.18, 0.18), kit.M("#e6e9ec"));
  // 갯배를 끄는 줄
  b.add(beam(V(-1, 3.6, -16), V(-1, 3.6, 16), 0.08, 0.08), kit.M("#5a4a3a"));
  b.build(g);
  const ferry = new THREE.Group();
  const fb = new Batch();
  fb.box(7, 1.0, 9, kit.M("#7a5a3a"), 0, 0.2, 0);
  fb.box(7.2, 1.0, 0.2, kit.M("#5a4a3a"), 0, 1.2, 4.5);
  fb.box(7.2, 1.0, 0.2, kit.M("#5a4a3a"), 0, 1.2, -4.5);
  fb.build(ferry);
  g.add(ferry);
  addLights(g, night, [[0, 2.4, 22, 0, 2, 0]], "#ffd39a", 1.0);
  return {
    group: g,
    clip: true,
    keep: [20, 20],
    ground: (_x, z) => (Math.abs(z) > 14 ? 2.4 : 0.25),
    noTree: (_x, z) => z > -50,
    walk: [[-30, 16, 30, 24, 2.4], [-30, -24, 30, -16, 2.4]],
    path: 0,
    update: (t) => {
      const ph = (t * 0.08) % 2;
      ferry.position.set(0, 0, (ph < 1 ? ph : 2 - ph) * 18 - 9);
    },
  };
}

// ───────────────── 화진포의 성: 소나무 언덕 위 돌집 (둥근 탑 + 2층) · 아래 바다 ─────────────────
function hwajinpoCastle(night: boolean): DioModel {
  const H = 16;
  const stone = (kit: Kit) =>
    kit.M("#ffffff", ctex(128, 128, (c, w) => {
      c.fillStyle = "#8f8778";
      c.fillRect(0, 0, w, w);
      const r = rng(4);
      for (let i = 0; i < 60; i++) {
        const l = 120 + r() * 60;
        c.fillStyle = `rgb(${l},${l - 8},${l - 18})`;
        c.beginPath();
        c.ellipse(r() * w, r() * w, 6 + r() * 7, 4 + r() * 4, 0, 0, Math.PI * 2);
        c.fill();
      }
    }), { roughness: 0.95 });
  const kit0 = makeKit(night);
  const { group, ready } = lmGroup("hwajinpo-castle", night, [-42, -42, 42, 9, 32], hwajinpoCastleOld, (g) => {
    const kit = makeKit(night);
    const sm = stoneMats(kit, night);
    const b = new Batch();
    seaLand(g, b, sm, night, H, 8, { seed: 51 });
    b.build(g);
    addLights(g, night, [[-2, H, 0, 0, H + 6, -10]], "#ffd39a", 1.0);
  }, { GB_hjStone: stone(kit0) });
  return { group, ready, clip: true, keep: [20, 18], ground: (_x, z) => (z < 8 ? H : 0.25), noTree: (_x, z) => z > 2, walk: [[-14, -4, 14, 4, H]] };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function hwajinpoCastleOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const sm = stoneMats(kit, night);
  const H = 16;
  seaLand(g, b, sm, night, H, 8, { seed: 51 });
  const stone = kit.M("#ffffff", ctex(128, 128, (c, w) => {
    c.fillStyle = "#8f8778";
    c.fillRect(0, 0, w, w);
    const r = rng(4);
    for (let i = 0; i < 60; i++) {
      const l = 120 + r() * 60;
      c.fillStyle = `rgb(${l},${l - 8},${l - 18})`;
      c.beginPath();
      c.ellipse(r() * w, r() * w, 6 + r() * 7, 4 + r() * 4, 0, 0, Math.PI * 2);
      c.fill();
    }
  }), { roughness: 0.95 });
  b.box(14, 7, 9, stone, -2, H, -10, 0, [3, 1.5]);
  b.box(8, 3.4, 8, stone, -5, H + 7, -10, 0, [2, 1]);
  b.add(new THREE.CylinderGeometry(3, 3.2, 12, 16).translate(6, H + 6, -8), stone);
  b.add(new THREE.ConeGeometry(3.6, 3.4, 16).translate(6, H + 13.7, -8), kit.M("#5a4a3a"));
  for (let i = 0; i < 6; i++) b.box(1.0, 0.8, 0.8, stone, -8 + i * 2.2, H + 7, -5.6);
  b.box(2, 2.6, 0.2, kit.m.door, -2, H, -5.4);
  steps(kit, b, -2, 0, 9, H, 2.4, 1, Math.PI);
  b.build(g);
  const r = rng(6);
  for (let i = 0; i < 16; i++) placed(g, (bb) => pine(bb, sm.bark, sm.needle, 8 + r() * 5, (r() - 0.5) * 0.4, 0), -40 + r() * 80, H, -16 - r() * 24);
  addLights(g, night, [[-2, H, 0, 0, H + 6, -10]], "#ffd39a", 1.0);
  return { group: g, clip: true, keep: [20, 18], ground: (_x, z) => (z < 8 ? H : 0.25), noTree: (_x, z) => z > 2, walk: [[-14, -4, 14, 4, H]] };
}

// ───────────────── 임영관 삼문 (국보): 고려 말 주심포 맞배 문 · 배흘림 기둥 + 뒤 객사 전대청 ─────────────────
function imyeonggwan(night: boolean): DioModel {
  const { group, ready } = lmGroup("imyeonggwan", night, [-35, -30, 35, 30, 13], imyeonggwanOld, (g) => {
    sign(g, "臨瀛館", false, 2.2, 0, 3.4, 12.8);
    sign(g, "殿大廳", false, 2.0, 0, 4.7, -10.1);
    addLights(g, night, [[-6, 0.3, 20, 0, 4, 10], [6, 0.3, 20, 0, 4, 10]], "#ffd39a", 1.1);
  });
  return { group, ready, walk: [[-20, -6, 20, 6, 0.1], [-3, 14, 3, 30, 0.1]], path: 6, keep: [32, 26] };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function imyeonggwanOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  b.box(70, 0.1, 60, kit.m.paving, 0, 0, 0, 0, [9, 8]);
  // 삼문: 정면 3칸·측면 2칸, 단청 없는 나무색 (실제처럼 소박한 빛깔), 맞배지붕
  b.box(14, 0.6, 8, kit.m.granite, 0, 0, 10);
  const xs = centered([3.6, 4.0, 3.6]);
  const wood = kit.M("#8a6a4a", undefined, { roughness: 0.85 });
  for (const x of xs)
    for (const z of [7.4, 10, 12.6]) {
      const col = lathe([[0, 0.27], [1.2, 0.31], [2.4, 0.29], [3.6, 0.24]], 12); // 배흘림
      col.translate(x, 0.6, z);
      b.add(col, wood);
    }
  for (let i = 0; i < 3; i++) b.box(i === 1 ? 3.6 : 3.2, 3.4, 0.18, kit.M("#5a3a2a"), (xs[i] + xs[i + 1]) / 2, 0.6, 10);
  b.box(xs[3] * 2 + 0.6, 0.45, 5.8, kit.M("#7a5a3a"), 0, 4.2, 10);
  for (const x of xs) b.box(0.9, 0.6, 6.2, kit.M("#7a5a3a"), x, 4.65, 10);
  const r: RoofOpt = { A: xs[3] + 1.6, B: 2.6 + 2.0, L: 0, H: 3.4, type: "gable", t: 0.45, rw: 0.45, lift: 0.3, soffit: kit.M("#7a5a3a"), rim: kit.M("#3a3d42") };
  roof(kit, b, r, [0, eaveY(r, 2.6, 5.25), 10]);
  // 뒤 객사 전대청 (정면 3칸 맞배, 좌우 동대청·서헌)
  const h = templeHall(kit, b, { xw: [4, 4.4, 4], zw: [3.4, 3.4], z: -14, y: 0, colH: 4.4, roofH: 4.6, over: 2.4, type: "gable", plat: 1.2, bracket: 0.8, front: "open" });
  for (const sx of [-1, 1]) templeHall(kit, b, { xw: [3.4, 3.4, 3.4, 3.4], zw: [3, 3], x: sx * 19, z: -14, y: 0, colH: 3.4, roofH: 3.4, over: 1.8, type: "hipgable", plat: 0.8, bracket: 0.5, front: "window" });
  tiledWall(kit, b, V(-30, 0, 14), V(-6.4, 0, 14), 2.2, 0.6);
  tiledWall(kit, b, V(6.4, 0, 14), V(30, 0, 14), 2.2, 0.6);
  b.build(g);
  sign(g, "臨瀛館", false, 2.2, 0, 3.4, 12.8);
  sign(g, "殿大廳", false, 2.0, 0, h.colTop - 0.9, h.front + 0.5);
  addLights(g, night, [[-6, 0.3, 20, 0, 4, 10], [6, 0.3, 20, 0, 4, 10]], "#ffd39a", 1.1);
  return { group: g, walk: [[-20, -6, 20, 6, 0.1], [-3, 14, 3, 30, 0.1]], path: 6, keep: [32, 26] };
}

export const BUILD3: Record<string, (night: boolean) => DioModel> = {
  seonjeongneung,
  coex,
  "seoul-plaza": seoulPlaza,
  "seoul-mosque": seoulMosque,
  "haeundae-beach": haeundae,
  dongbaekseom,
  taejongdae,
  "oryukdo-skywalk": oryukdo,
  jagalchi,
  huinnyeoul,
  "blueline-park": blueline,
  "songdo-cablecar": songdo,
  "dongnae-eupseong": dongnaeEupseong,
  "jeongdongjin-station": jeongdongjin,
  "sokcho-beach": sokchoBeach,
  "abai-village": abai,
  "hwajinpo-castle": hwajinpoCastle,
  imyeonggwan,
};
