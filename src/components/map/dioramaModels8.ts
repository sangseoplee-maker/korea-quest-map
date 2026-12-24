import * as THREE from "three";
import { Batch, beam, lathe, makeKit, rng, windowTex, type Kit } from "./dioramaKit";
import { V, addLights, ctex, sign, type DioModel } from "./dioramaModels";
import { bigTree, stoneMats } from "./dioramaModels2";
import { lmGroup } from "./landmarkGlb";

/**
 * 디오라마 9차: 실사 사진을 보고 다시 그린 정밀 모형.
 * 세종문화회관(1978, 엄덕문 설계): 세종대로 쪽 동쪽 정면 — 주두가 벌어진 네모 돌기둥 줄 + 청동 창살 가림벽,
 * 모서리 돌탑(비천상 부조), 두 겹 처마(아래 띠 + 서까래가 드러난 깊은 위 처마), 남쪽 너른 계단, 낮은 남쪽 별관.
 * 바닥 둘레는 OpenStreetMap 건물 윤곽 그대로(정면 72m·깊이 122m). 단위 m, 지도 방향 그대로(+x 동, +z 남).
 */

/** 위(dy>0)나 아래가 벌어진 상자: 위 네 꼭짓점을 바깥으로 fx·fz만큼 (음수면 안으로) */
function flare(w: number, h: number, d: number, fx: number, fz: number, x: number, y: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0) {
      p.setX(i, p.getX(i) + Math.sign(p.getX(i)) * fx);
      p.setZ(i, p.getZ(i) + Math.sign(p.getZ(i)) * fz);
    }
  }
  g.computeVertexNormals();
  g.translate(x, y + h / 2, z);
  return g;
}
/** 네모 [x0, x1, z0, z1]를 y0~y1 상자로, 위를 벌림 */
const slab = (r: number[], y0: number, y1: number, f = 0) => flare(r[1] - r[0], y1 - y0, r[3] - r[2], f, f, (r[0] + r[1]) / 2, y0, (r[2] + r[3]) / 2);
const grow = (r: number[], d: number) => [r[0] - d, r[1] + d, r[2] - d, r[3] + d];

function sejongCenter(night: boolean): DioModel {
  const OX = 62, OZ = 31;
  const kit0 = makeKit(night);
  const { group, ready } = lmGroup("sejong-center", night, [-64, -71, 70, 71, 33], sejongCenterOld, (g) => {
    // 핀(정문 앞 광장) 기준 s 좌표: 비천상 부조 판 · 현판 · 조명
    const kit = makeKit(night);
    const s = new THREE.Group();
    s.position.set(OX, 0, OZ);
    g.add(s);
    const rf = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 8), kit.M("#ffffff", reliefTex(), { roughness: 0.9 }));
    rf.position.set((-11.5 + 0.6) / 2, 9.6, -26.4 + 0.2);
    s.add(rf);
    sign(s, "세종문화회관", false, 4.6, -5.4, 1.6, -26.1);
    addLights(s, night, [[6, 0.3, -50, -1, 14, -55], [6, 0.3, -78, -1, 14, -75], [4, 0.3, -18, -5, 12, -28], [-12, 4.4, -18, -24, 14, -29]], "#ffd8a0", 1.4);
  }, sejongMats(kit0, night));
  const P = (x: number, z: number) => [x + OX, z + OZ] as const;
  const w0 = P(-36, -26), w1 = P(4, 0);
  return { group, ready, walk: [[w0[0], w0[1], w1[0], w1[1], 0.15]], path: 0, keep: [67, 72], off: [-OX, -OZ] };
}

/** 세종문화회관 무늬 재질: 밝은 화강석 판(줄눈) · 남쪽 별관 창 */
function sejongMats(kit: Kit, night: boolean): Record<string, THREE.Material> {
  const panel = ctex(256, 256, (x, w, h) => {
    x.fillStyle = "#d8d0c1";
    x.fillRect(0, 0, w, h);
    const r = (k: number) => ((Math.sin(k * 12.9898) * 43758.5453) % 1 + 1) % 1;
    for (let i = 0; i < 900; i++) {
      x.fillStyle = `rgba(${90 + r(i) * 60},${85 + r(i + 1) * 50},${70 + r(i + 2) * 40},0.08)`;
      x.fillRect(r(i + 3) * w, r(i + 4) * h, 2, 2);
    }
    x.strokeStyle = "rgba(90,82,70,0.35)";
    x.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      x.beginPath();
      x.moveTo(0, (i * h) / 4);
      x.lineTo(w, (i * h) / 4);
      x.stroke();
    }
    for (let i = 0; i <= 2; i++) {
      x.beginPath();
      x.moveTo((i * w) / 2, 0);
      x.lineTo((i * w) / 2, h);
      x.stroke();
    }
  });
  const winT = windowTex({ bg: "#d6cebf", frame: "#c4baa8", win: "#30383f", lit: night ? "#ffd99a" : undefined, cols: 2, rows: 1, ww: 0.22, wh: 0.34, seed: 5 });
  return {
    GB_sgStoneT: kit.M("#ffffff", panel, { roughness: 0.9 }),
    GB_annex: kit.M("#ffffff", winT, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: winT, emissiveIntensity: 0.35 } : {}),
  };
}

/** 비천상 부조 (동남 돌탑 남쪽 면) */
function reliefTex() {
  return ctex(256, 320, (x, w, h) => {
    x.fillStyle = "#d8d0c1";
    x.fillRect(0, 0, w, h);
    x.lineCap = "round";
    const sw = (c: string, lw: number, dx: number, dy: number) => {
      x.strokeStyle = c;
      x.lineWidth = lw;
      x.beginPath();
      x.moveTo(60 + dx, 260 + dy);
      x.bezierCurveTo(20 + dx, 180 + dy, 120 + dx, 150 + dy, 150 + dx, 110 + dy);
      x.bezierCurveTo(175 + dx, 75 + dy, 150 + dx, 40 + dy, 118 + dx, 50 + dy);
      x.stroke();
      x.beginPath();
      x.moveTo(150 + dx, 110 + dy);
      x.bezierCurveTo(210 + dx, 140 + dy, 200 + dx, 220 + dy, 140 + dx, 250 + dy);
      x.stroke();
      x.beginPath();
      x.arc(118 + dx, 70 + dy, 16, 0, Math.PI * 2);
      x.stroke();
    };
    sw("rgba(255,255,255,0.55)", 9, -3, -3);
    sw("rgba(80,70,55,0.55)", 9, 3, 3);
  }, false);
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function sejongCenterOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const sm = stoneMats(kit, night);
  const g = new THREE.Group();
  const s = new THREE.Group(); // 핀(정문 앞 광장) 기준 좌표로 그리고, 모형 가운데로 옮김
  const OX = 62, OZ = 31;
  s.position.set(OX, 0, OZ);
  g.add(s);
  const b = new Batch();

  // ── 재질: 밝은 화강석(판 줄눈), 짙은 처마 안쪽, 청동 창살 ──
  const panel = ctex(256, 256, (x, w, h) => {
    x.fillStyle = "#d8d0c1";
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      x.fillStyle = `rgba(${90 + Math.random() * 60},${85 + Math.random() * 50},${70 + Math.random() * 40},0.08)`;
      x.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    x.strokeStyle = "rgba(90,82,70,0.35)";
    x.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      x.beginPath();
      x.moveTo(0, (i * h) / 4);
      x.lineTo(w, (i * h) / 4);
      x.stroke();
    }
    for (let i = 0; i <= 2; i++) {
      x.beginPath();
      x.moveTo((i * w) / 2, 0);
      x.lineTo((i * w) / 2, h);
      x.stroke();
    }
  });
  const stone = kit.M("#ffffff", panel, { roughness: 0.9 });
  const stoneD = kit.M("#b9b1a3", undefined, { roughness: 0.92 });
  const under = kit.M("#8e877c", undefined, { roughness: 0.95 });
  const roofTop = kit.M("#a9a398", undefined, { roughness: 0.9 });
  // 전통 창살(빗살 + 네모) — 바탕은 어두운 안쪽, 밤엔 틈으로 불빛
  const latticeDraw = (lit: boolean) => (x: CanvasRenderingContext2D, w: number, h: number) => {
    x.fillStyle = lit ? "#ffd9a0" : "#2a241d";
    x.fillRect(0, 0, w, h);
    x.strokeStyle = lit ? "#000000" : "#8b6b3e";
    x.lineWidth = 7;
    for (let i = -4; i <= 8; i++) {
      x.beginPath();
      x.moveTo(i * 32, 0);
      x.lineTo(i * 32 + 128, h);
      x.stroke();
      x.beginPath();
      x.moveTo(i * 32 + 128, 0);
      x.lineTo(i * 32, h);
      x.stroke();
    }
    x.lineWidth = 10;
    x.strokeRect(5, 5, w - 10, h - 10);
    x.beginPath();
    x.moveTo(0, h / 2);
    x.lineTo(w, h / 2);
    x.stroke();
  };
  const latT = ctex(128, 128, latticeDraw(false));
  const lattice = night
    ? kit.M("#ffffff", latT, { roughness: 0.5, metalness: 0.5, emissive: new THREE.Color("#ffc47a"), emissiveMap: ctex(128, 128, latticeDraw(true)), emissiveIntensity: 0.9 })
    : kit.M("#ffffff", latT, { roughness: 0.45, metalness: 0.55 });
  const glass = kit.M(night ? "#f3c98a" : "#2f3a42", undefined, { roughness: 0.2, metalness: 0.3, ...(night ? { emissive: new THREE.Color("#ffcf8a"), emissiveIntensity: 0.7 } : {}) });

  // ── 바닥: 보도·광장 ──
  b.box(134, 0.12, 142, kit.m.paving, -59, 0, -31, 0, [18, 19]);

  // ── 대극장 몸채 (청동 창살 뒤 벽) ──
  const core = [-121, -3.6, -97, -29.6];
  b.add(slab(core, 0, 22.6), stone);
  b.add(slab([-121, -72, -29.6, -19.5], 0, 22.6), stone);
  // 동쪽 정면: 창살 가림벽 + 1층 유리문
  b.box(0.4, 16.2, 58, lattice, -3.3, 0.8, -63.5, 0, [58 / 4.2, 16.2 / 5.4]);
  b.box(0.5, 3.2, 58, glass, -3.0, 0.12, -63.5);
  // 남쪽 정면(계단 위 테라스): 창살 + 유리문
  b.box(26, 11.2, 0.4, lattice, -24.5, 4.2, -29.3, 0, [26 / 4.2, 11.2 / 5.4]);
  b.box(26, 3.0, 0.5, glass, -24.5, 4.2, -29.0);

  // ── 모서리 돌탑 (동남·동북) ──
  const towerSE = [-11.5, 0.6, -40.5, -26.4];
  const towerNE = [-11.5, 0.6, -99.6, -86];
  for (const t of [towerSE, towerNE]) {
    b.add(slab(t, 0, 17.6), stone);
    b.add(slab(grow(t, 0.35), 0, 0.9), stoneD); // 굽돌
  }
  // 비천상 부조 (동남 돌탑 남쪽 면, 계단 쪽)
  const relief = ctex(256, 320, (x, w, h) => {
    x.fillStyle = "#d8d0c1";
    x.fillRect(0, 0, w, h);
    x.lineCap = "round";
    const sw = (c: string, lw: number, dx: number, dy: number) => {
      x.strokeStyle = c;
      x.lineWidth = lw;
      x.beginPath();
      x.moveTo(60 + dx, 260 + dy);
      x.bezierCurveTo(20 + dx, 180 + dy, 120 + dx, 150 + dy, 150 + dx, 110 + dy);
      x.bezierCurveTo(175 + dx, 75 + dy, 150 + dx, 40 + dy, 118 + dx, 50 + dy);
      x.stroke();
      x.beginPath();
      x.moveTo(150 + dx, 110 + dy);
      x.bezierCurveTo(210 + dx, 140 + dy, 200 + dx, 220 + dy, 140 + dx, 250 + dy);
      x.stroke();
      x.beginPath();
      x.arc(118 + dx, 70 + dy, 16, 0, Math.PI * 2);
      x.stroke();
    };
    sw("rgba(255,255,255,0.55)", 9, -3, -3);
    sw("rgba(80,70,55,0.55)", 9, 3, 3);
  }, false);
  const rf = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 8), kit.M("#ffffff", relief, { roughness: 0.9 }));
  rf.position.set((towerSE[0] + towerSE[1]) / 2, 9.6, towerSE[3] + 0.03);
  s.add(rf);

  // ── 돌기둥 (주두가 벌어진 네모 기둥) ──
  const col = (x: number, z: number, y0: number) => {
    b.add(slab([x - 0.8, x + 0.8, z - 0.8, z + 0.8], y0, 15.6), stone);
    b.add(flare(1.6, 2.0, 1.6, 0.75, 0.75, x, 15.6, z), stone); // 주두
  };
  for (let i = 1; i <= 6; i++) col(-0.4, -86 + i * (45.5 / 7), 0.12);
  for (const x of [-16.5, -24.5, -32.5]) col(x, -27.4, 4.2);

  // ── 아래 처마 띠 (기둥 위를 두른 굵은 띠, 아랫면이 비스듬) ──
  const eave1 = [-123.5, 2.8, -101.5, -24.6];
  b.add(flare(eave1[1] - eave1[0] - 3, 1.4, eave1[3] - eave1[2] - 3, 1.5, 1.5, (eave1[0] + eave1[1]) / 2, 17.6, (eave1[2] + eave1[3]) / 2), stone);
  b.add(slab(eave1, 19.0, 21.0), stone);
  b.add(slab([-123.5, -70, -24.6, -17.5], 17.6, 21.0), stone);
  // 띠 위 들어간 층 (짙은 안쪽) + 공포처럼 줄지은 받침
  const mid = grow(core, 1.2);
  b.add(slab(mid, 21.0, 23.2), under);
  for (const [ax, az, bx, bz] of [
    [mid[0], mid[3], mid[1], mid[3]],
    [mid[1], mid[2], mid[1], mid[3]],
    [mid[0], mid[2], mid[1], mid[2]],
    [mid[0], mid[2], mid[0], mid[3]],
  ]) {
    const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 2.2);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const ox = ax === bx ? Math.sign(ax - (core[0] + core[1]) / 2) * 0.6 : 0;
      const oz = az === bz ? Math.sign(az - (core[2] + core[3]) / 2) * 0.6 : 0;
      b.box(ax === bx ? 1.2 : 0.7, 1.6, ax === bx ? 0.7 : 1.2, stoneD, x + ox, 21.2, z + oz);
    }
  }

  // ── 위 처마: 서까래가 드러난 깊은 처마 + 바깥으로 기운 두꺼운 처마 끝 + 낮은 우진각 지붕면 ──
  const eave2 = [-129.5, 7.5, -106, -15];
  // 처마 밑면 (안쪽 낮고 바깥 높게)
  {
    const inn = grow(core, 0.6), y0 = 23.2, y1 = 25.6;
    const geo = flare(inn[1] - inn[0], y1 - y0, inn[3] - inn[2], 0, 0, (inn[0] + inn[1]) / 2, y0, (inn[2] + inn[3]) / 2);
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > y0 + (y1 - y0) / 2) {
        const x = p.getX(i), z = p.getZ(i);
        p.setX(i, x < (inn[0] + inn[1]) / 2 ? eave2[0] : eave2[1]);
        p.setZ(i, z < (inn[2] + inn[3]) / 2 ? eave2[2] : eave2[3]);
      }
    }
    geo.computeVertexNormals();
    b.add(geo, under);
    // 서까래: 벽에서 처마 끝까지 비스듬히
    const sides: [number, number, number, number, number, number][] = [
      [inn[0], inn[1], inn[3], eave2[0], eave2[1], eave2[3]], // 남
      [inn[0], inn[1], inn[2], eave2[0], eave2[1], eave2[2]], // 북
    ];
    for (const [x0, x1, zi, ex0, ex1, zo] of sides) {
      const n = Math.round((x1 - x0) / 1.9);
      for (let i = 1; i < n; i++) {
        const t = i / n;
        b.add(beam(V(x0 + (x1 - x0) * t, y0 - 0.05, zi), V(ex0 + (ex1 - ex0) * t, y1 - 0.75, zo), 0.42, 0.65), stoneD);
      }
    }
    for (const [xi, z0, z1, xo, ez0, ez1] of [
      [inn[1], inn[2], inn[3], eave2[1], eave2[2], eave2[3]],
      [inn[0], inn[2], inn[3], eave2[0], eave2[2], eave2[3]],
    ]) {
      const n = Math.round((z1 - z0) / 1.9);
      for (let i = 1; i < n; i++) {
        const t = i / n;
        b.add(beam(V(xi, y0 - 0.05, z0 + (z1 - z0) * t), V(xo, y1 - 0.75, ez0 + (ez1 - ez0) * t), 0.42, 0.65), stoneD);
      }
    }
  }
  // 처마 끝 (바깥으로 기울어진 두꺼운 테)
  b.add(flare(eave2[1] - eave2[0], 3.6, eave2[3] - eave2[2], 1.1, 1.1, (eave2[0] + eave2[1]) / 2, 25.4, (eave2[2] + eave2[3]) / 2), stone);
  // 지붕면: 처마 끝 위에서 가운데로 낮게 오르는 우진각
  b.add(flare(eave2[1] - eave2[0] + 2.2, 3.6, eave2[3] - eave2[2] + 2.2, -22, -22, (eave2[0] + eave2[1]) / 2, 29.0, (eave2[2] + eave2[3]) / 2), roofTop);

  // ── 남쪽 너른 계단 (세종대로 → 대극장 테라스, 28단) ──
  const N = 28, rise = 4.2 / N, tread = 1.05;
  for (let i = 0; i < N; i++) {
    const xe = 4 - i * tread;
    b.box(xe + 38, rise, 27.2, stoneD, (xe - 38) / 2, i * rise, -12.8);
  }
  // 계단 가운데 화단과 청동 조형물
  b.box(7, 1.0, 3.2, stone, -6, 4.2 - 13 * rise, -12.8);
  b.add(new THREE.CylinderGeometry(0.5, 0.9, 4.5, 7).translate(-6, 4.2 - 13 * rise + 3.2, -12.8), sm.bronze);
  // 계단 앞 나무 무대 (광장 쪽 목재 데크)
  b.box(14, 0.9, 9, kit.M("#6b4a32", undefined, { roughness: 0.85 }), 0, 0, 6);

  // ── 남쪽 별관 (낮은 화강석 건물, 작은 네모 창) ──
  const winT = windowTex({ bg: "#d6cebf", frame: "#c4baa8", win: "#30383f", lit: night ? "#ffd99a" : undefined, cols: 2, rows: 1, ww: 0.22, wh: 0.34, seed: 5 });
  const annex = kit.M("#ffffff", winT, night ? { emissive: new THREE.Color("#ffffff"), emissiveMap: winT, emissiveIntensity: 0.35 } : {});
  b.box(74, 13, 37, annex, -36, 0.12, 19.5, 0, [9, 2]);
  b.box(35, 9, 28, annex, -55.5, 4.2, -13, 0, [5, 1.5]);
  b.box(74.6, 0.6, 37.6, stone, -36, 13.1, 19.5);
  b.box(35.6, 0.6, 28.6, stone, -55.5, 13.2, -13);

  // ── 세종대로 보도 은행나무 ──
  for (let i = 0; i < 9; i++) bigTree(b, sm.bark, sm.leaf, 5.2, -100 + i * 15.5, 9, 4.6, 40 + i, 0.12);

  b.build(s);
  sign(s, "세종문화회관", false, 4.6, -5.4, 1.6, -26.1);
  addLights(
    s,
    night,
    [
      [6, 0.3, -50, -1, 14, -55],
      [6, 0.3, -78, -1, 14, -75],
      [4, 0.3, -18, -5, 12, -28],
      [-12, 4.4, -18, -24, 14, -29],
    ],
    "#ffd8a0",
    1.4,
  );
  const P = (x: number, z: number) => [x + OX, z + OZ] as const;
  const w0 = P(-36, -26), w1 = P(4, 0);
  return { group: g, walk: [[w0[0], w0[1], w1[0], w1[1], 0.15]], path: 0, keep: [67, 72], off: [-OX, -OZ] };
}

// ───────────────── 동상 도구 ─────────────────
/** a→b 원기둥 (팔·다리·칼) */
function seg(a: THREE.Vector3, c: THREE.Vector3, r1: number, r2: number, n = 10) {
  const d = c.clone().sub(a);
  const g = new THREE.CylinderGeometry(r2, r1, d.length(), n);
  g.translate(0, d.length() / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
}
/** 공(타원체) */
function ell(rx: number, ry: number, rz: number, x: number, y: number, z: number, n = 14) {
  return new THREE.SphereGeometry(1, n, Math.max(8, n - 4)).scale(rx, ry, rz).translate(x, y, z);
}
/** 동상 몸을 사람 크기(m)로 만들고 k배 키워 (x, y, z)에 — 앞 = +z */
class Figure {
  parts: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry) {
    this.parts.push(g);
  }
  /** 사람 크기로 만든 몸을 k배로. 만들 때 +x에 둔 팔·칼은 동상 오른쪽(보는 사람 왼쪽, -x)으로 가게 좌우를 뒤집음 */
  put(b: Batch, m: THREE.Material, k: number, x: number, y: number, z: number, ry = 0) {
    for (const g of this.parts) {
      g.scale(-k, k, k);
      const ix = g.index;
      if (ix) for (let i = 0; i < ix.count; i += 3) {
        const t = ix.getX(i + 1);
        ix.setX(i + 1, ix.getX(i + 2));
        ix.setX(i + 2, t);
      }
      b.add(g.rotateY(ry).translate(x, y, z), m);
    }
  }
}
/** 돌에 새긴 글씨 (세로 가능) */
function carved(text: string, vertical: boolean, w: number, h: number, ink: string, bg: string) {
  return ctex(vertical ? 128 : 512, vertical ? 512 : 128, (x, cw, ch) => {
    x.fillStyle = bg;
    x.fillRect(0, 0, cw, ch);
    x.fillStyle = ink;
    x.textAlign = "center";
    x.textBaseline = "middle";
    const ch2 = [...text];
    if (vertical) {
      const fs = Math.min(cw * 0.8, (ch / ch2.length) * 0.86);
      x.font = `bold ${fs}px serif`;
      ch2.forEach((c, i) => x.fillText(c, cw / 2, (ch / ch2.length) * (i + 0.5)));
    } else {
      x.font = `bold ${ch * 0.62}px serif`;
      const step = cw / (ch2.length + 0.6);
      ch2.forEach((c, i) => x.fillText(c, step * (i + 0.8), ch / 2));
    }
    void w;
    void h;
  }, false);
}

// ───────────────── 세종대왕 동상 (2009): 금빛 좌상 6.2m + 기단 4.2m ─────────────────
// 오른손을 들어 펴고 왼손에 펼친 책, 익선관·곤룡포, 용상(어좌). 기단은 앞면이 비스듬한 사다리꼴 화강석에 '세종대왕'.
// 앞(남쪽)에 혼천의·측우기·앙부일구 본뜬 것.
/** 두 동상의 재질 (scripts/blender/statues.py): 꼭짓점 색 = 구석 그늘. 화강석 판 줄눈·어좌 조각·비늘 갑옷은 그림 + 돋을새김 */
function statueMats(night: boolean): Record<string, THREE.Material> {
  const glow = (c: string, i: number) => (night ? { emissive: new THREE.Color(c), emissiveIntensity: i } : {});
  const M = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const stone = (bg: string, seed: number) =>
    ctex(512, 512, (x, w, h) => {
      const r = rng(seed);
      x.fillStyle = bg;
      x.fillRect(0, 0, w, h);
      // 판마다 조금씩 다른 빛, 물자국, 줄눈 (한 장 = 4m)
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 3; i++) {
          x.fillStyle = `rgba(${r() < 0.5 ? "60,64,62" : "255,255,250"},${0.04 + r() * 0.1})`;
          x.fillRect((i * w) / 3, (j * h) / 4, w / 3, h / 4);
        }
      for (let i = 0; i < 2600; i++) {
        x.fillStyle = `rgba(${r() < 0.55 ? "52,54,54" : "250,250,246"},${0.05 + r() * 0.14})`;
        x.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5);
      }
      for (let i = 0; i < 26; i++) {
        const g = x.createLinearGradient(0, 0, 0, h), px = r() * w, a = 0.03 + r() * 0.07;
        g.addColorStop(0, `rgba(48,52,50,${a})`);
        g.addColorStop(1, "rgba(48,52,50,0)");
        x.fillStyle = g;
        x.fillRect(px, 0, 4 + r() * 22, h);
      }
      x.fillStyle = "rgba(66,66,62,.6)";
      for (let j = 0; j < 4; j++) x.fillRect(0, (j * h) / 4, w, 2.2);
      for (let i = 0; i < 3; i++) x.fillRect((i * w) / 3, 0, 1.6, h);
    });
  const st = stone("#b3b3ab", 5), sd = stone("#9b9e98", 9);
  for (const t of [st, sd]) t.repeat.set(0.25, 0.25);
  // 어좌 옆판: 네모 테 안의 덩굴 돋을새김
  const vine = (hi: string, lo: string) =>
    ctex(256, 256, (x, w) => {
      x.fillStyle = lo;
      x.fillRect(0, 0, w, w);
      x.strokeStyle = hi;
      x.lineCap = "round";
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          const cx = (i + 0.5) * 64, cy = (j + 0.5) * 64, s = (i + j) % 2 ? 1 : -1;
          x.lineWidth = 8;
          x.beginPath();
          for (let k = 0; k < 26; k++) {
            const a = k * 0.36 * s, q = 2 + k * 1.05;
            x[k ? "lineTo" : "moveTo"](cx + Math.cos(a) * q, cy + Math.sin(a) * q);
          }
          x.stroke();
          x.lineWidth = 6;
          x.beginPath();
          x.arc(cx + 24 * s, cy - 22, 7, 0, 7);
          x.stroke();
        }
    });
  const carveB = vine("#ffffff", "#2a2a2a"), carveC = vine("#ffffff", "#d8cdbd");
  // 비늘 갑옷 (한 장 = 0.13m × 4줄)
  const mail = (bg: string, dark: string, hi: string) =>
    ctex(256, 256, (x, w) => {
      x.fillStyle = dark;
      x.fillRect(0, 0, w, w);
      for (let j = -1; j < 5; j++)
        for (let i = -1; i < 5; i++) {
          const cx = (i + (j % 2 ? 0.5 : 0)) * 64 + 32, cy = j * 64;
          const g = x.createLinearGradient(0, cy, 0, cy + 78);
          g.addColorStop(0, bg);
          g.addColorStop(1, hi);
          x.fillStyle = g;
          x.beginPath();
          x.moveTo(cx - 29, cy);
          x.lineTo(cx - 29, cy + 48);
          x.quadraticCurveTo(cx - 26, cy + 74, cx, cy + 78);
          x.quadraticCurveTo(cx + 26, cy + 74, cx + 29, cy + 48);
          x.lineTo(cx + 29, cy);
          x.fill();
        }
    });
  const mB = mail("#6a6a6a", "#101010", "#ffffff"), mC = mail("#8f9291", "#4b4d4e", "#c3c6c4");
  for (const t of [carveB, mB]) t.colorSpace = THREE.NoColorSpace;
  return {
    GB_sjGold: M({ color: "#c3904c", roughness: 0.4, metalness: 0.5, ...glow("#7a4c16", 0.55) }),
    GB_sjGoldD: M({ color: "#ac7d3c", roughness: 0.42, metalness: 0.5, ...glow("#5a3810", 0.4) }),
    GB_sjCarve: M({ color: "#bb8a4b", map: carveC, bumpMap: carveB, bumpScale: 0.7, roughness: 0.45, metalness: 0.45, ...glow("#5e3a12", 0.5) }),
    GB_yiBronze: M({ color: "#6f7372", roughness: 0.46, metalness: 0.45, ...glow("#7a684c", 0.75) }),
    GB_yiMail: M({ color: "#8d918f", map: mC, bumpMap: mB, bumpScale: 2.4, roughness: 0.48, metalness: 0.42, ...glow("#7a684c", 0.6) }),
    GB_stStone: M({ map: st, roughness: 0.92, ...glow("#4a3c28", 0.35) }),
    GB_stStoneD: M({ map: sd, roughness: 0.9, ...glow("#4a3c28", 0.3) }),
    GB_stDark: M({ color: "#3d4040", roughness: 0.6 }),
  };
}

/** 기단에 새긴 글자 (바탕 없이 글자만) */
function inscribed(text: string, vertical: boolean, w: number, h: number, ink: string, metal = 0) {
  const k = 96, t = ctex(Math.round(w * k), Math.round(h * k), (x, cw, ch) => {
    x.clearRect(0, 0, cw, ch);
    x.fillStyle = ink;
    x.textAlign = "center";
    x.textBaseline = "middle";
    const c = [...text], n = c.length, fs = vertical ? Math.min(cw * 0.92, (ch / n) * 0.8) : Math.min(ch * 0.9, (cw / n) * 0.86);
    x.font = `600 ${fs}px "Nanum Myeongjo", "Batang", "Noto Serif KR", "Noto Serif CJK KR", serif`;
    c.forEach((q, i) => (vertical ? x.fillText(q, cw / 2, (ch / n) * (i + 0.5)) : x.fillText(q, (cw / n) * (i + 0.5), ch / 2)));
  }, false);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.25, roughness: metal ? 0.35 : 0.9, metalness: metal, polygonOffset: true, polygonOffsetFactor: -2 }));
}

function sejongStatue(night: boolean): DioModel {
  const { group, ready } = lmGroup(
    "sejong-statue", night, [-5.8, -5.8, 5.8, 11, 10.3], sejongStatueOld,
    (g) => {
      const tx = inscribed("세종대왕", false, 3.9, 1, "#2e2f2d"), lean = Math.atan2(1.9, 3.05);
      tx.rotation.x = -lean;
      tx.position.set(0, 1.85, 5.75 - (1.9 * 1.85) / 3.05 + 0.03);
      g.add(tx);
    },
    statueMats(night),
  );
  return { group, ready, walk: [[-10, 11, 10, 20, 0.1]], path: 0, keep: [12, 16] };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function sejongStatueOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const gold = kit.M("#c9a14b", undefined, { roughness: 0.3, metalness: 0.85 });
  const goldD = kit.M("#a7822f", undefined, { roughness: 0.38, metalness: 0.8 });
  const granite = kit.M("#cfcac0", undefined, { roughness: 0.9 });
  const graniteD = kit.M("#b3ada2", undefined, { roughness: 0.92 });
  // 바닥 (광장 화강석)
  b.box(24, 0.1, 34, kit.m.paving, 0, 0, 3, 0, [4, 6]);
  // 기단: 사다리꼴 아래 덩어리 (앞뒤·옆이 비스듬) + 위 받침돌
  b.add(flare(13.6, 3.3, 10.2, -2.0, -1.5, 0, 0, 0), granite);
  b.add(flare(9.9, 0.9, 7.4, 0, 0, 0, 3.3, 0), graniteD);
  b.add(flare(10.2, 0.12, 7.7, 0, 0, 0, 4.08, 0), granite);
  // 앞면 글씨 (비스듬한 면에 붙임) + 대각선 홈
  const slope = Math.atan2(1.5, 3.3);
  const tx = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), kit.M("#ffffff", carved("세종대왕", false, 6.4, 1.6, "#4a463f", "#cfcac0"), { roughness: 0.9 }));
  tx.rotation.x = -slope;
  tx.position.set(0, 1.75, 5.1 - 1.5 * (1.75 / 3.3) + 0.04);
  g.add(tx);
  for (const sx of [-1, 1]) b.add(beam(V(sx * 4.8, 3.25, 3.6), V(sx * 6.7, 0.05, 5.1), 0.08, 0.05), graniteD);
  // 어좌: 받침·앉는 자리·등판·팔걸이 (금빛)
  const y0 = 4.2;
  b.box(4.6, 0.32, 3.3, goldD, 0, y0, 0.15);
  b.box(3.8, 0.68, 2.5, gold, 0, y0 + 0.32, -0.05);
  b.box(3.0, 0.4, 0.06, goldD, 0, y0 + 0.45, 1.22); // 앞판 돋을새김 테
  for (const sx of [-1, 1]) {
    b.box(0.32, 2.4, 0.34, gold, sx * 1.98, y0 + 0.32, -1.15); // 등판 기둥
    b.box(0.26, 1.0, 2.3, gold, sx * 1.98, y0 + 1.0, -0.05); // 팔걸이 판
    b.add(new THREE.SphereGeometry(0.2, 10, 8).translate(sx * 1.98, y0 + 2.08, 1.05), gold); // 팔걸이 앞 머리
    b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 12).rotateZ(Math.PI / 2).translate(sx * 2.15, y0 + 2.85, -1.15), gold); // 등판 위 두루마리 끝
  }
  b.box(3.7, 2.05, 0.24, gold, 0, y0 + 0.72, -1.25); // 등판
  b.box(2.9, 1.4, 0.06, goldD, 0, y0 + 1.05, -1.11); // 등판 안 테
  b.box(4.4, 0.32, 0.42, gold, 0, y0 + 2.7, -1.18); // 등판 위 가로대
  // 왕 (사람 크기로 만들어 3.4배) — 앉는 면 높이 = y0 + 1.22
  const f = new Figure();
  const P = V;
  // 무릎·허벅지 (곤룡포 아래 자락)
  f.add(ell(0.33, 0.11, 0.3, 0, 0.1, 0.12));
  for (const sx of [-1, 1]) f.add(ell(0.13, 0.1, 0.12, sx * 0.19, 0.1, 0.36, 10)); // 무릎
  f.add(flare(0.74, 0.34, 0.22, 0.12, 0.04, 0, -0.26, 0.37));
  f.add(ell(0.38, 0.06, 0.17, 0, -0.26, 0.4));
  for (const sx of [-1, 1]) f.add(ell(0.055, 0.045, 0.12, sx * 0.13, -0.25, 0.56, 10)); // 목화(신)
  // 몸통 (가슴이 넓고 앞뒤가 얕음)
  f.add(lathe([[0.02, 0.2], [0.18, 0.19], [0.36, 0.205], [0.5, 0.215], [0.6, 0.19], [0.65, 0.09]], 20).scale(1.3, 1, 0.78).translate(0, 0, -0.05));
  f.add(new THREE.TorusGeometry(0.21, 0.018, 6, 24).rotateX(Math.PI / 2 - 0.25).scale(1.3, 1, 0.85).translate(0, 0.27, -0.03)); // 옥대
  f.add(ell(0.065, 0.065, 0.02, 0, 0.42, 0.13, 10)); // 가슴 보(흉배)
  f.add(new THREE.TorusGeometry(0.075, 0.016, 6, 18).rotateX(Math.PI / 2 - 0.2).translate(0, 0.635, -0.02)); // 둥근 깃
  for (const sx of [-1, 1]) f.add(ell(0.085, 0.07, 0.08, sx * 0.24, 0.57, -0.04, 10)); // 어깨
  // 왼팔: 팔꿈치를 굽혀 무릎 위 책을 받침, 넓은 소매가 아래로 늘어짐
  f.add(seg(P(-0.25, 0.57, -0.04), P(-0.29, 0.3, 0.04), 0.07, 0.075));
  f.add(seg(P(-0.29, 0.3, 0.04), P(-0.17, 0.2, 0.3), 0.08, 0.11));
  f.add(ell(0.1, 0.17, 0.16, -0.26, 0.14, 0.15, 12)); // 늘어진 소매
  f.add(ell(0.045, 0.03, 0.06, -0.15, 0.2, 0.36, 8)); // 손
  // 펼친 책
  f.add(new THREE.BoxGeometry(0.17, 0.012, 0.22).rotateZ(0.22).translate(-0.2, 0.235, 0.34));
  f.add(new THREE.BoxGeometry(0.17, 0.012, 0.22).rotateZ(-0.22).translate(-0.04, 0.235, 0.34));
  // 오른팔: 들어 올려 손바닥을 앞으로
  f.add(seg(P(0.25, 0.57, -0.04), P(0.34, 0.36, 0.06), 0.07, 0.075));
  f.add(seg(P(0.34, 0.36, 0.06), P(0.33, 0.6, 0.2), 0.08, 0.1));
  f.add(ell(0.1, 0.2, 0.12, 0.37, 0.3, 0.1, 12)); // 팔꿈치 아래로 늘어진 넓은 소매
  f.add(new THREE.BoxGeometry(0.09, 0.1, 0.035).translate(0.33, 0.67, 0.22)); // 손바닥
  for (let i = 0; i < 4; i++) f.add(new THREE.BoxGeometry(0.019, 0.075, 0.025).translate(0.298 + i * 0.022, 0.75, 0.22)); // 손가락
  f.add(seg(P(0.285, 0.65, 0.22), P(0.255, 0.7, 0.23), 0.014, 0.012, 6)); // 엄지
  // 목·얼굴·수염
  f.add(seg(P(0, 0.62, -0.03), P(0, 0.7, -0.02), 0.055, 0.052));
  f.add(ell(0.095, 0.115, 0.1, 0, 0.78, 0));
  f.add(ell(0.018, 0.026, 0.02, 0, 0.775, 0.1, 8)); // 코
  for (const sx of [-1, 1]) f.add(ell(0.018, 0.03, 0.015, sx * 0.097, 0.78, -0.005, 8)); // 귀
  f.add(new THREE.ConeGeometry(0.04, 0.13, 8).rotateX(Math.PI).translate(0, 0.65, 0.07)); // 턱수염
  for (const sx of [-1, 1]) f.add(seg(P(0, 0.735, 0.1), P(sx * 0.05, 0.715, 0.085), 0.008, 0.005, 5)); // 콧수염
  // 익선관: 앞은 낮은 둥근 모자, 뒤는 높은 턱, 뒤 위로 선 두 날개
  f.add(ell(0.105, 0.07, 0.108, 0, 0.865, 0.005));
  f.add(new THREE.CylinderGeometry(0.103, 0.106, 0.05, 20).translate(0, 0.845, 0));
  f.add(ell(0.09, 0.075, 0.06, 0, 0.9, -0.05));
  for (const sx of [-1, 1]) f.add(new THREE.BoxGeometry(0.075, 0.1, 0.01).rotateX(-0.35).rotateZ(sx * 0.18).translate(sx * 0.055, 0.98, -0.085));
  f.put(b, gold, 3.9, 0, y0 + 1.0, -0.15);
  // 앞 광장: 혼천의 · 측우기 · 앙부일구
  const armil = (x: number, z: number) => {
    b.box(1.4, 0.9, 1.4, granite, x, 0.1, z);
    b.add(new THREE.CylinderGeometry(0.12, 0.2, 0.7, 8).translate(x, 1.35, z), goldD);
    for (const [rx, rz] of [[Math.PI / 2, 0], [Math.PI / 2, Math.PI / 2], [0, 0.4]]) b.add(new THREE.TorusGeometry(0.75, 0.04, 6, 28).rotateX(rx).rotateY(rz).translate(x, 2.25, z), goldD);
    b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.8, 5).rotateZ(0.65).translate(x, 2.25, z), goldD);
  };
  armil(-5.5, 13);
  b.box(1.0, 1.0, 1.0, granite, 0, 0.1, 13.5);
  b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.75, 14).translate(0, 1.47, 13.5), goldD); // 측우기
  b.box(1.2, 1.0, 1.2, granite, 5.5, 0.1, 13);
  b.add(new THREE.SphereGeometry(0.7, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(5.5, 1.85, 13), goldD); // 앙부일구 (솥 모양 해시계)
  for (const sx of [-1, 1]) b.add(new THREE.CylinderGeometry(0.06, 0.08, 0.5, 6).translate(5.5 + sx * 0.6, 1.35, 13), goldD);
  b.build(g);
  addLights(g, night, [[-6, 0.3, 9, 0, 6.5, 0], [6, 0.3, 9, 0, 6.5, 0], [0, 0.3, 11, 0, 8, 0]], "#ffe2ad", 1.6);
  return { group: g, walk: [[-10, 6, 10, 18, 0.1]], path: 0, keep: [12, 16] };
}

// ───────────────── 충무공 이순신 동상 (1968): 갑옷 입은 입상 6.5m + 화강석 기단 10.5m ─────────────────
// 오른손에 긴 칼(칼집 끝이 받침에 닿음), 투구 위 뾰족한 꼭지, 앞에 작은 거북선, 둘레 낮은 울타리, 앞 바닥분수(12·23 분수).
function yiSunsinStatue(night: boolean): DioModel {
  const kit = makeKit(night);
  const jets: THREE.Mesh[] = [];
  const { group, ready } = lmGroup(
    "yi-statue", night, [-3, -3, 3, 5.4, 17], yiSunsinStatueOld,
    (g) => {
      const b = new Batch();
      b.box(13, 0.06, 17, kit.M("#7d8184", undefined, { roughness: 0.25, metalness: 0.2 }), 0, 0.1, 17);
      b.build(g);
      const ins = inscribed("忠武公李舜臣將軍像", true, 0.62, 5, "#c79a3a", 0.5);
      ins.position.set(0, 7.1, 1.72);
      ins.rotation.x = -0.012;
      g.add(ins);
      // 바닥 분수 (12·23 분수)
      const jetM = new THREE.MeshStandardMaterial({ color: "#e6f4ff", transparent: true, opacity: 0.55, roughness: 0.2, depthWrite: false, emissive: new THREE.Color(night ? "#7ec8ff" : "#000"), emissiveIntensity: night ? 1 : 0 });
      for (let i = 0; i < 5; i++)
        for (let k = 0; k < 7; k++) {
          const j = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.09, 1, 6).translate(0, 0.5, 0), jetM);
          j.position.set(-4.8 + i * 2.4, 0.16, 9.8 + k * 2.4);
          g.add(j);
          jets.push(j);
        }
    },
    statueMats(night),
  );
  return {
    group,
    ready,
    walk: [[-11, 8, 11, 24, 0.1]],
    path: 0,
    keep: [12, 18],
    update: (t) => jets.forEach((j, i) => (j.scale.y = 0.8 + 2.4 * Math.max(0, Math.sin(t * 1.8 + i * 0.7)))),
  };
}

/** 예전 three.js 모형 (glb를 받지 못할 때) */
function yiSunsinStatueOld(night: boolean): DioModel {
  const kit = makeKit(night);
  const g = new THREE.Group();
  const b = new Batch();
  const bronze = kit.M("#3f3d36", undefined, { roughness: 0.42, metalness: 0.65 });
  const bronzeL = kit.M("#56544b", undefined, { roughness: 0.4, metalness: 0.6 });
  const granite = kit.M("#c9c4ba", undefined, { roughness: 0.88 });
  const graniteD = kit.M("#aaa49a", undefined, { roughness: 0.92 });
  b.box(26, 0.1, 40, kit.m.paving, 0, 0, 6, 0, [4, 7]);
  // 바닥분수 자리 (젖은 짙은 돌)
  b.box(14, 0.06, 18, kit.M("#5b5f63", undefined, { roughness: 0.25, metalness: 0.2 }), 0, 0.1, 16);
  // 기단: 두 단 굽돌 → 위로 조금 좁아지는 네모 기둥 → 갓돌
  b.box(7.0, 0.55, 7.0, graniteD, 0, 0.1, 0);
  b.box(5.6, 0.55, 5.6, granite, 0, 0.65, 0);
  b.box(4.2, 0.5, 4.2, graniteD, 0, 1.2, 0);
  b.add(flare(3.3, 8.3, 3.3, -0.22, -0.22, 0, 1.7, 0), granite);
  b.box(3.6, 0.35, 3.6, graniteD, 0, 10.0, 0);
  b.box(3.3, 0.15, 3.3, granite, 0, 10.35, 0);
  // 앞면 세로 글씨 (금빛)
  const ins = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 4.2), kit.M("#ffffff", carved("충무공이순신장군상", true, 0.8, 4.2, "#a98a3e", "#c9c4ba"), { roughness: 0.8 }));
  ins.position.set(0, 7.3, 1.6);
  g.add(ins);
  // 둘레 낮은 울타리 (검정 + 금빛 띠)
  const fenceM = kit.M("#1d1d1f", undefined, { roughness: 0.5, metalness: 0.4 });
  const band = goldBand(kit);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    b.add(new THREE.BoxGeometry(1.45, 1.0, 0.08).rotateY(-a + Math.PI / 2).translate(Math.cos(a) * 6.6, 0.6, Math.sin(a) * 6.6), fenceM);
    b.add(new THREE.BoxGeometry(1.45, 0.1, 0.1).rotateY(-a + Math.PI / 2).translate(Math.cos(a) * 6.6, 0.95, Math.sin(a) * 6.6), band);
  }
  // 장군 (사람 크기 → 3.5배), 발 = 기단 위
  const f = new Figure();
  const P = V;
  for (const sx of [-1, 1]) {
    f.add(ell(0.065, 0.05, 0.14, sx * 0.13, 0.05, 0.04, 10)); // 신
    f.add(seg(P(sx * 0.13, 0.05, 0), P(sx * 0.12, 0.3, 0), 0.08, 0.085)); // 장화
  }
  // 갑옷 치마 (비늘 띠 네 줄)
  f.add(lathe([[0.2, 0.31], [0.4, 0.28], [0.6, 0.245], [0.8, 0.21], [0.95, 0.18], [1.0, 0.17]], 22).scale(1.12, 1, 0.82));
  for (let i = 0; i < 5; i++) f.add(new THREE.TorusGeometry(0.305 - i * 0.03, 0.012, 5, 22).rotateX(Math.PI / 2).scale(1.12, 1, 0.82).translate(0, 0.24 + i * 0.15, 0));
  f.add(new THREE.BoxGeometry(0.12, 0.62, 0.02).translate(0, 0.52, 0.245)); // 앞 가리개
  // 몸통 갑옷 + 허리띠
  f.add(lathe([[0.95, 0.17], [1.1, 0.185], [1.28, 0.21], [1.4, 0.2], [1.46, 0.1]], 20).scale(1.28, 1, 0.82));
  f.add(new THREE.TorusGeometry(0.18, 0.025, 6, 22).rotateX(Math.PI / 2).scale(1.28, 1, 0.85).translate(0, 0.98, 0));
  f.add(ell(0.09, 0.09, 0.02, 0, 1.22, 0.165, 10)); // 가슴 호심경
  // 뒤로 늘어진 전포 자락
  f.add(new THREE.CylinderGeometry(0.27, 0.36, 1.15, 16, 1, true, Math.PI * 0.6, Math.PI * 0.8).scale(1.05, 1, 0.7).translate(0, 0.9, -0.03));
  // 어깨 갑옷
  for (const sx of [-1, 1]) f.add(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6).scale(1.1, 0.8, 1).translate(sx * 0.25, 1.36, 0));
  // 왼팔: 옆으로 내려 칼자루 반대편 허리께
  f.add(seg(P(-0.26, 1.36, 0), P(-0.31, 1.06, 0.02), 0.07, 0.065));
  f.add(seg(P(-0.31, 1.06, 0.02), P(-0.27, 0.84, 0.08), 0.065, 0.055));
  f.add(ell(0.045, 0.06, 0.04, -0.26, 0.79, 0.09, 8));
  // 오른팔: 칼자루를 가슴 높이에서 쥠
  f.add(seg(P(0.26, 1.36, 0), P(0.33, 1.08, 0.06), 0.07, 0.065));
  f.add(seg(P(0.33, 1.08, 0.06), P(0.33, 1.2, 0.2), 0.065, 0.055));
  f.add(ell(0.05, 0.055, 0.05, 0.33, 1.22, 0.22, 8));
  // 긴 칼 (칼집 끝이 받침에, 자루가 머리 높이)
  f.add(seg(P(0.33, 0.02, 0.24), P(0.33, 1.15, 0.23), 0.03, 0.035, 8));
  f.add(new THREE.BoxGeometry(0.16, 0.025, 0.07).translate(0.33, 1.17, 0.23)); // 코등이
  f.add(seg(P(0.33, 1.18, 0.23), P(0.33, 1.6, 0.22), 0.022, 0.022, 6)); // 자루
  f.add(ell(0.03, 0.03, 0.03, 0.33, 1.62, 0.22, 8));
  // 목·얼굴·수염
  f.add(seg(P(0, 1.44, 0), P(0, 1.52, 0.005), 0.055, 0.052));
  f.add(ell(0.092, 0.112, 0.098, 0, 1.6, 0.01));
  f.add(ell(0.017, 0.025, 0.02, 0, 1.595, 0.108, 8));
  f.add(new THREE.ConeGeometry(0.035, 0.11, 8).rotateX(Math.PI).translate(0, 1.48, 0.075));
  // 투구: 둥근 몸 + 챙 + 목가리개 + 꼭대기 뾰족한 꼭지와 술
  f.add(new THREE.SphereGeometry(0.118, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1).translate(0, 1.645, 0.0));
  f.add(new THREE.CylinderGeometry(0.135, 0.135, 0.02, 18).translate(0, 1.645, 0.01));
  f.add(new THREE.CylinderGeometry(0.13, 0.17, 0.17, 18, 1, true, Math.PI * 0.75, Math.PI * 1.5).translate(0, 1.56, -0.01));
  f.add(new THREE.CylinderGeometry(0.012, 0.03, 0.24, 8).translate(0, 1.9, 0));
  f.add(ell(0.035, 0.03, 0.035, 0, 1.8, 0, 8));
  f.add(new THREE.ConeGeometry(0.05, 0.08, 8).rotateX(Math.PI).translate(0, 1.74, 0));
  f.put(b, bronze, 3.5, 0, 10.5, 0.1);
  // 거북선 (작은 청동, 앞 받침 위)
  const tz = 5.2;
  b.box(3.4, 0.6, 1.8, graniteD, 0, 0.1, tz);
  const hull = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.75, 0.45, 1.5).rotateY(Math.PI / 2).translate(0, 1.15, tz);
  b.add(hull, bronzeL);
  b.add(new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.4, 0.42, 0.66).translate(0, 1.13, tz), bronze); // 덮개
  for (let i = 0; i < 16; i++) b.add(new THREE.ConeGeometry(0.035, 0.14, 5).translate(-1.1 + (i % 8) * 0.31, 1.47 + (i < 8 ? 0 : -0.06), tz + (i < 8 ? 0.15 : -0.25)), bronzeL); // 쇠못
  b.add(seg(V(1.3, 1.25, tz), V(1.75, 1.6, tz), 0.12, 0.08), bronze); // 용머리 목
  b.add(ell(0.16, 0.12, 0.12, 1.82, 1.65, tz, 8), bronze);
  b.box(0.04, 0.5, 0.04, bronze, 0, 1.4, tz); // 돛대
  // 바닥분수 물줄기
  const jetM = new THREE.MeshStandardMaterial({ color: "#e6f4ff", transparent: true, opacity: 0.7, roughness: 0.2, emissive: new THREE.Color(night ? "#7ec8ff" : "#000"), emissiveIntensity: night ? 1 : 0 });
  const jets: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 6; k++) {
      const j = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.13, 1, 6).translate(0, 0.5, 0), jetM);
      j.position.set(-4.5 + i * 3, 0.16, 9.5 + k * 2.6);
      g.add(j);
      jets.push(j);
    }
  b.build(g);
  addLights(g, night, [[-4, 0.3, 6, 0, 12, 0], [4, 0.3, 6, 0, 12, 0], [0, 0.3, 8, 0, 14, 0]], "#ffe2ad", 1.6);
  return {
    group: g,
    walk: [[-11, 8, 11, 24, 0.1]],
    path: 0,
    keep: [12, 18],
    update: (t) => jets.forEach((j, i) => (j.scale.y = 0.8 + 2.4 * Math.max(0, Math.sin(t * 1.8 + i * 0.7)))),
  };
}
function goldBand(kit: Kit) {
  return kit.M("#b8913a", undefined, { roughness: 0.35, metalness: 0.8 });
}

export const BUILD8: Record<string, (night: boolean) => DioModel> = {
  t129735: sejongCenter, // 세종문화회관 (관광공사 장소)
  t1364932: sejongStatue, // 세종대왕 동상
  t1364975: yiSunsinStatue, // 충무공 이순신 동상
};
