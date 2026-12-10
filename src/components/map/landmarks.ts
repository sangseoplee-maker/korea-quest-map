import * as THREE from "three";
import type { LandmarkKind } from "@/lib/places";

/**
 * 랜드마크 로우폴리 모델 (단위: 미터, 원점 = 지면 중심, 북쪽 = -z).
 * 베타용 절차적 모델이며, 정식 버전에서는 3D 아티스트의 glTF 모델로 교체한다.
 */
export interface LandmarkModel {
  group: THREE.Group;
  height: number; // 핀을 올릴 꼭대기 높이
  clear: number; // 이 반경 안의 OSM 건물은 그리지 않음
  update?: (t: number) => void; // 매 프레임 애니메이션 (조명 등)
}

/** 꼭 가봐야 할 명소는 실제보다 크게 (게임 지도처럼 한눈에 보이게) */
export const LANDMARK_SCALE: Record<LandmarkKind, number> = {
  palace: 1.45,
  gate: 1.6,
  hanok: 1.5,
  tower: 1.35,
  cathedral: 1.8,
  lotte: 1.15,
  sixtythree: 1.3,
  castle: 1.5,
  warehouse: 1.7,
  stage: 1.8,
  stalls: 1.7,
  peacegate: 1.6,
  dome: 1.15,
  opera: 1.3,
  fountain: 1,
  ddp: 1.15,
  moon: 1.6,
  jbug: 1.3,
  citywall: 1.5,
};

const SQ2 = Math.SQRT2;

function mat(color: string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.82, ...opts });
}

function mesh(geo: THREE.BufferGeometry, m: THREE.Material) {
  const me = new THREE.Mesh(geo, m);
  me.castShadow = true;
  me.receiveShadow = true;
  return me;
}

/** 바닥이 y에 놓이는 직육면체 */
function box(w: number, h: number, d: number, m: THREE.Material, y = 0, x = 0, z = 0) {
  const me = mesh(new THREE.BoxGeometry(w, h, d), m);
  me.position.set(x, y + h / 2, z);
  return me;
}

/** 사각 절두체 지붕 (아래 w×d, 위는 ratio만큼 줄어듦) */
function roof(w: number, d: number, h: number, ratio: number, m: THREE.Material, y = 0, x = 0, z = 0) {
  const g = new THREE.CylinderGeometry(ratio, 1, h, 4, 1);
  g.rotateY(Math.PI / 4);
  g.scale(w / SQ2, 1, d / SQ2);
  const me = mesh(g, m);
  me.position.set(x, y + h / 2, z);
  return me;
}

/** 아래 w×d, 위 비율 ratio의 사각 탑 */
function taper(w: number, d: number, h: number, ratio: number, m: THREE.Material, y = 0) {
  const g = new THREE.CylinderGeometry(ratio, 1, h, 4, 1);
  g.rotateY(Math.PI / 4);
  g.scale(w / SQ2, 1, d / SQ2);
  const me = mesh(g, m);
  me.position.y = y + h / 2;
  return me;
}

const C = {
  stone: "#d7cfbd",
  stoneDark: "#b9b09c",
  red: "#b5452f",
  green: "#2f7d6d",
  roof: "#46505f",
  white: "#f3eee2",
  wood: "#8a5a3b",
};

function hanokPavilion(g: THREE.Group, w: number, d: number, bodyH: number, y: number, night: boolean) {
  const red = mat(C.red);
  const band = mat(C.green);
  g.add(box(w, bodyH, d, red, y));
  g.add(box(w + 0.6, 1, d + 0.6, band, y + bodyH - 1));
  if (night) g.add(box(w - 2, bodyH * 0.5, d + 0.2, mat("#ffcf7a", { emissive: "#ffb347", emissiveIntensity: 0.9 }), y + 1));
  return y + bodyH;
}

function palace(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const stone = mat(C.stone);
  const stone2 = mat(C.stoneDark);
  const rm = mat(C.roof);
  const wall = mat("#c98f74");
  // 회랑(담장)으로 둘러싼 근정전 마당
  const W = 110, D = 130;
  g.add(box(W, 4, 3, wall, 0, 0, -D / 2));
  g.add(box(W, 4, 3, wall, 0, 0, D / 2));
  g.add(box(3, 4, D, wall, 0, -W / 2, 0));
  g.add(box(3, 4, D, wall, 0, W / 2, 0));
  g.add(roof(W + 4, 6, 2.2, 0.3, rm, 4, 0, -D / 2));
  g.add(roof(W + 4, 6, 2.2, 0.3, rm, 4, 0, D / 2));
  g.add(roof(6, D + 4, 2.2, 0.3, rm, 4, -W / 2, 0));
  g.add(roof(6, D + 4, 2.2, 0.3, rm, 4, W / 2, 0));
  // 박석 마당
  g.add(box(W - 4, 0.3, D - 4, mat("#e6dccb"), 0));
  // 근정문 (남쪽)
  g.add(box(22, 6, 9, mat(C.red), 0, 0, D / 2));
  g.add(roof(28, 13, 5, 0.25, rm, 6, 0, D / 2));
  // 근정전: 2단 월대 + 2층 지붕
  const cz = -18;
  g.add(box(58, 2.2, 46, stone2, 0, 0, cz));
  g.add(box(48, 2.2, 37, stone, 2.2, 0, cz));
  let y = 4.4;
  const hall = new THREE.Group();
  y = hanokPavilion(hall, 30, 20, 9, y, night);
  hall.add(roof(40, 29, 4.5, 0.62, rm, y));
  y += 4.5;
  hall.add(box(25, 5, 15, mat(C.red), y));
  y += 5;
  hall.add(roof(37, 26, 9, 0.18, rm, y));
  y += 9;
  hall.add(box(14, 1, 1.2, rm, y));
  hall.position.z = cz;
  g.add(hall);
  return { group: g, height: y + 6, clear: 80 };
}

function gate(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const stone = mat(C.stone);
  const rm = mat(C.roof);
  const dark = mat("#4b3f36");
  g.add(box(62, 9, 17, stone));
  for (const x of [-14, 0, 14]) g.add(box(7, 6, 17.4, dark, 0, x));
  // 양옆 궁장
  g.add(box(60, 5, 3, mat("#c98f74"), 0, -61));
  g.add(box(60, 5, 3, mat("#c98f74"), 0, 61));
  let y = 9;
  const pav = new THREE.Group();
  y = hanokPavilion(pav, 34, 11, 5, y, night);
  pav.add(roof(43, 18, 3.5, 0.65, rm, y));
  y += 3.5;
  pav.add(box(30, 4, 9, mat(C.red), y));
  y += 4;
  pav.add(roof(40, 17, 7, 0.2, rm, y));
  y += 7;
  g.add(pav);
  return { group: g, height: y + 5, clear: 40 };
}

function hanokVillage(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const base = mat(C.stone);
  const wallM = mat(C.white);
  const rm = mat(C.roof);
  const wood = mat(C.wood);
  const spots: [number, number, number][] = [
    [-28, -22, 0], [-6, -26, 0.2], [18, -20, -0.1], [-30, 4, 0.1], [-6, 2, 0], [20, 6, 0.15], [-18, 28, -0.1], [8, 30, 0],
  ];
  for (const [x, z, rot] of spots) {
    const h = new THREE.Group();
    h.add(box(14, 0.8, 10, base));
    h.add(box(12, 3.2, 8, wallM, 0.8));
    h.add(box(12.2, 0.6, 8.2, wood, 3.6));
    if (night) h.add(box(6, 1.4, 8.3, mat("#ffd27f", { emissive: "#ffb347", emissiveIntensity: 0.8 }), 1.6));
    h.add(roof(16.5, 12, 3.4, 0.3, rm, 4.2));
    h.add(box(9, 0.7, 0.9, rm, 7.6));
    // 담장
    h.add(box(16, 1.6, 0.6, wallM, 0, 0, 7.5));
    h.position.set(x, 0, z);
    h.rotation.y = rot;
    g.add(h);
  }
  return { group: g, height: 18, clear: 55 };
}

function seoulTower(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const white = mat("#f4f4f6");
  const gray = mat("#c7cbd3");
  const glass = mat(night ? "#ffd98a" : "#7fb2d8", night ? { emissive: "#ffb347", emissiveIntensity: 1 } : { metalness: 0.2, roughness: 0.35 });
  g.add(box(26, 9, 26, gray));
  const shaft = mesh(new THREE.CylinderGeometry(4.2, 6.5, 100, 14), white);
  shaft.position.y = 9 + 50;
  g.add(shaft);
  const deck = mesh(new THREE.CylinderGeometry(15, 13, 7, 18), white);
  deck.position.y = 103;
  g.add(deck);
  const win = mesh(new THREE.CylinderGeometry(15.3, 15.3, 3, 18), glass);
  win.position.y = 104;
  g.add(win);
  const deck2 = mesh(new THREE.CylinderGeometry(12, 15, 5, 18), gray);
  deck2.position.y = 109.5;
  g.add(deck2);
  const up = mesh(new THREE.CylinderGeometry(2.5, 3.5, 22, 10), white);
  up.position.y = 123;
  g.add(up);
  const red = mat("#e0473a", night ? { emissive: "#ff3b30", emissiveIntensity: 0.6 } : {});
  for (let i = 0; i < 6; i++) {
    const seg = mesh(new THREE.CylinderGeometry(1.1, 1.3, 9, 8), i % 2 ? white : red);
    seg.position.y = 134 + 4.5 + i * 9;
    g.add(seg);
  }
  if (!night) return { group: g, height: 192, clear: 30 };

  // 밤: 몸통 조명 색이 천천히 바뀌고, 꼭대기에서 빛줄기 네 개가 돈다
  const shaftLight = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#6fa8ff", emissiveIntensity: 1.1, flatShading: true });
  shaft.material = shaftLight;
  const beams = new THREE.Group();
  // 빛줄기: 꼭대기(광원)에서 좁게 시작해 멀어질수록 넓고 흐려짐
  const beamMat = new THREE.MeshBasicMaterial({ color: "#fff2c4", vertexColors: true, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beamGeo = new THREE.ConeGeometry(20, 340, 16, 8, true);
  beamGeo.rotateX(Math.PI); // 뾰족한 쪽(광원)을 아래로
  beamGeo.translate(0, 170, 0); // 광원이 원점
  const bp = beamGeo.attributes.position;
  const bc = new Float32Array(bp.count * 3);
  for (let i = 0; i < bp.count; i++) {
    const f = Math.pow(1 - bp.getY(i) / 340, 1.6);
    bc.set([f, f, f], i * 3);
  }
  beamGeo.setAttribute("color", new THREE.BufferAttribute(bc, 3));
  for (let i = 0; i < 4; i++) {
    const cone = new THREE.Mesh(beamGeo, beamMat);
    cone.position.set(0, 12, 0);
    const arm = new THREE.Group();
    arm.add(cone);
    arm.rotation.set(0, (i * Math.PI) / 2, Math.PI / 2.6);
    beams.add(arm);
  }
  beams.position.y = 180;
  g.add(beams);
  const col = new THREE.Color();
  return {
    group: g,
    height: 192,
    clear: 30,
    update: (t) => {
      beams.rotation.y = t * 0.35;
      col.setHSL((t * 0.04) % 1, 0.75, 0.55);
      shaftLight.emissive.copy(col);
      (glass as THREE.MeshStandardMaterial).emissive.setHSL((t * 0.04 + 0.5) % 1, 0.8, 0.55);
    },
  };
}

function cathedral(): LandmarkModel {
  const g = new THREE.Group();
  const brick = mat("#a4553a");
  const rm = mat("#4a3a33");
  g.add(box(18, 15, 46, brick, 0, 0, -6));
  // 박공 지붕 (삼각 기둥)
  const s = new THREE.Shape();
  s.moveTo(-10, 0);
  s.lineTo(10, 0);
  s.lineTo(0, 8);
  s.lineTo(-10, 0);
  const pr = new THREE.ExtrudeGeometry(s, { depth: 46, bevelEnabled: false });
  pr.translate(0, 15, -29);
  g.add(mesh(pr, rm));
  g.add(box(10, 30, 10, brick, 0, 0, 20));
  const spire = mesh(new THREE.ConeGeometry(6.5, 24, 4), rm);
  spire.rotation.y = Math.PI / 4;
  spire.position.set(0, 42, 20);
  g.add(spire);
  return { group: g, height: 60, clear: 32 };
}

/**
 * 롯데월드타워 (555m): 모서리가 둥근 정사각형 단면이 위로 갈수록 부드럽게(볼록하게) 좁아지고,
 * 네 면 가운데에 세로 이음선(슬릿)이 꼭대기까지 이어지며, 맨 위 약 90m는 격자 무늬의 왕관(랜턴).
 * 연한 은빛 유리. 아래쪽 남·서쪽에는 롯데월드몰 저층부.
 */
const LOTTE_H = 555;
const lotteR = (y: number) => 35 - 26.5 * Math.pow(Math.min(1, y / LOTTE_H), 1.75);
/** 둥근 정사각형(초타원) 단면을 쌓아 올린 매끈한 탑. seam = 면 가운데 이음선 깊이 */
function loft(y0: number, y1: number, steps: number, r: (y: number) => number, m: THREE.Material, seam = 0.07, cap = true) {
  const seg = 72;
  const n = 5; // 초타원 지수 (클수록 각진 사각형)
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const y = y0 + ((y1 - y0) * i) / steps;
    const R = r(y);
    for (let j = 0; j < seg; j++) {
      const th = (j / seg) * Math.PI * 2;
      const c = Math.cos(th), sn = Math.sin(th);
      const q = Math.PI / 2;
      const d = Math.abs(((th + q / 2) % q) - q / 2); // 면 가운데(0·90·180·270°)까지 각도
      const k = 1 - seam * Math.exp(-((d / 0.05) ** 2));
      pos.push(R * k * Math.sign(c) * Math.abs(c) ** (2 / n), y, R * k * Math.sign(sn) * Math.abs(sn) ** (2 / n));
    }
  }
  for (let i = 0; i < steps; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * seg + j, b = i * seg + ((j + 1) % seg), c2 = a + seg, d2 = b + seg;
      idx.push(a, c2, b, b, c2, d2);
    }
  if (cap) {
    const top = pos.length / 3;
    pos.push(0, y1, 0);
    for (let j = 0; j < seg; j++) idx.push(steps * seg + j, top, steps * seg + ((j + 1) % seg));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return mesh(g, m);
}

function lotteTower(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({
    color: night ? "#4a6d99" : "#cfdfea",
    metalness: 0.45,
    roughness: 0.22,
    ...(night ? { emissive: "#5d8fd8", emissiveIntensity: 0.4 } : {}),
  });
  const lantern = new THREE.MeshStandardMaterial({
    color: night ? "#9cc6ff" : "#eef4f8",
    metalness: 0.3,
    roughness: 0.35,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    ...(night ? { emissive: "#bfe0ff", emissiveIntensity: 0.7 } : {}),
  });
  const rib = mat(night ? "#e8f4ff" : "#f7f9fb", night ? { emissive: "#dff0ff", emissiveIntensity: 0.6 } : { metalness: 0.2 });
  const seamM = mat(night ? "#7fb2f0" : "#9fb4c6", night ? { emissive: "#7fb2f0", emissiveIntensity: 0.6 } : {});

  // 저층부: 롯데월드몰 (남·서쪽으로 낮게 이어짐) + 타워 바로 아래 받침
  const podium = mat("#e9e4da");
  const podium2 = mat("#d8dee4");
  g.add(box(84, 10, 84, podium2, 0));
  g.add(box(150, 26, 62, podium, 0, -38, 82));
  g.add(box(62, 34, 120, podium, 0, -108, 14));
  const atrium = mesh(new THREE.CylinderGeometry(20, 22, 30, 24), mat("#cfe3ef", { metalness: 0.3, roughness: 0.3 }));
  atrium.position.set(-100, 15, 82);
  g.add(atrium);

  // 몸통: 매끈하게 좁아지는 유리 탑 (면 가운데 슬릿)
  const BODY = 468;
  g.add(loft(8, BODY, 26, lotteR, glass, 0.075, false));
  // 슬릿을 따라 내려오는 은빛 선 (네 면)
  for (let q = 0; q < 4; q++) {
    const pts: THREE.Vector3[] = [];
    for (let y = 8; y <= LOTTE_H - 6; y += 18) {
      const r = lotteR(y) * 0.93;
      const a = (q * Math.PI) / 2;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const tube = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.9, 5), seamM);
    g.add(tube);
  }
  // 층 띠 (가로 줄무늬, 멀리서 보면 유리 결) — 탑 단면과 같은 둥근 사각 고리
  for (let y = 60; y < BODY; y += 52) {
    const band = loft(0, 1.6, 1, () => 1, rib, 0.075, false);
    const r = lotteR(y) * 1.012;
    band.position.y = y;
    band.scale.set(r, 1, r);
    g.add(band);
  }
  // 왕관(랜턴): 반투명 격자 + 모서리 갈빗대가 한 점으로 모임
  g.add(loft(BODY, LOTTE_H - 8, 8, lotteR, lantern, 0.11, false));
  for (let q = 0; q < 4; q++) {
    const a = Math.PI / 4 + (q * Math.PI) / 2;
    const pts: THREE.Vector3[] = [];
    for (let y = BODY - 30; y <= LOTTE_H; y += 10) {
      const r = lotteR(y) * 1.32 * (y > LOTTE_H - 12 ? 0.6 : 1);
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 1.1, 5), rib));
  }
  // 왕관의 마름모 격자 (사선 두 방향)
  for (let q = 0; q < 8; q++) {
    for (const dir of [1, -1]) {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 8; k++) {
        const y = BODY + ((LOTTE_H - 10 - BODY) * k) / 8;
        const a = (q * Math.PI) / 4 + (dir * k * Math.PI) / 16;
        const r = lotteR(y) * 1.06;
        pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      }
      g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.45, 4), rib));
    }
  }
  const spike = mesh(new THREE.CylinderGeometry(0.4, 1.4, 18, 6), rib);
  spike.position.y = LOTTE_H + 4;
  g.add(spike);

  if (!night) return { group: g, height: LOTTE_H + 15, clear: 70 };
  // 밤: 빛의 띠 세 줄이 타워를 따라 오르내림
  const bandMat = new THREE.MeshBasicMaterial({ color: "#9fd8ff", transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const bands = [0, 1, 2].map(() => {
    const b = loft(0, 6, 1, () => 1, bandMat, 0.075, false);
    b.castShadow = false;
    g.add(b);
    return b;
  });
  return {
    group: g,
    height: LOTTE_H + 15,
    clear: 70,
    update: (t) => {
      bands.forEach((b, i) => {
        const y = 10 + ((t * 60 + i * 157) % (BODY - 10));
        const r = lotteR(y) * 1.02;
        b.position.y = y;
        b.scale.set(r, 1, r);
      });
      bandMat.color.setHSL((t * 0.05) % 1, 0.7, 0.65);
    },
  };
}

function sixtyThree(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const gold = mat("#d6aa3d", {
    metalness: 0.65,
    roughness: 0.28,
    ...(night ? { emissive: "#a36b12", emissiveIntensity: 0.5 } : {}),
  });
  g.add(box(90, 12, 60, mat("#cfc7b5"), 0, 0, 20));
  g.add(taper(58, 28, 238, 0.78, gold, 12));
  g.add(box(14, 10, 10, mat("#e5e1d8"), 250));
  return { group: g, height: 270, clear: 55 };
}


// ───────────────────────── 볼거리 확장 (잠실·성수·홍대·명동·올림픽공원·예술의전당)

/** 롯데월드 매직아일랜드 성: 섬 위 성채 + 뾰족 지붕 탑, 밤엔 조명 */
function castle(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const isle = mesh(new THREE.CylinderGeometry(70, 74, 4, 28), mat("#b9c79b"));
  isle.position.y = 2;
  g.add(isle);
  const wall = mat("#f4efe6", night ? { emissive: "#ffe2a8", emissiveIntensity: 0.25 } : {});
  const roofM = mat("#3b6fd1", night ? { emissive: "#4c7cff", emissiveIntensity: 0.6 } : { roughness: 0.4 });
  const tower = (x: number, z: number, r: number, h: number, roofH: number) => {
    const t = mesh(new THREE.CylinderGeometry(r, r * 1.05, h, 12), wall);
    t.position.set(x, 4 + h / 2, z);
    const c = mesh(new THREE.ConeGeometry(r * 1.35, roofH, 12), roofM);
    c.position.set(x, 4 + h + roofH / 2, z);
    g.add(t, c);
  };
  g.add(box(46, 18, 30, wall, 4));
  tower(0, 0, 9, 34, 26);
  for (const [x, z] of [[-24, -14], [24, -14], [-24, 14], [24, 14]]) tower(x, z, 5, 22, 14);
  const pinkRoof = mat("#ff8fab", night ? { emissive: "#ff5c8a", emissiveIntensity: 0.5 } : {});
  const p = mesh(new THREE.ConeGeometry(6, 10, 12), pinkRoof);
  p.position.set(0, 4 + 18 + 5, 15);
  g.add(p);
  if (!night) return { group: g, height: 70, clear: 70 };
  return {
    group: g,
    height: 70,
    clear: 70,
    update: (t) => {
      (roofM as THREE.MeshStandardMaterial).emissiveIntensity = 0.45 + 0.3 * Math.sin(t * 2);
      (pinkRoof as THREE.MeshStandardMaterial).emissiveIntensity = 0.45 + 0.3 * Math.sin(t * 2 + 1.5);
    },
  };
}

/** 성수 붉은 벽돌 창고 카페: 톱니 지붕, 밤엔 팝업 네온사인 */
function warehouse(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const brick = mat("#9c3f2c");
  g.add(box(44, 11, 26, brick));
  const roofM = mat("#5d5a57");
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(11, 0);
    s.lineTo(0, 6);
    s.lineTo(0, 0);
    const pr = new THREE.ExtrudeGeometry(s, { depth: 26, bevelEnabled: false });
    pr.translate(-22 + i * 11, 11, -13);
    g.add(mesh(pr, roofM));
  }
  const glassM = mat(night ? "#ffd27f" : "#2f3b47", night ? { emissive: "#ffb347", emissiveIntensity: 0.9 } : { metalness: 0.3, roughness: 0.2 });
  g.add(box(30, 6, 0.6, glassM, 1.5, 0, 13.2));
  const neon = mat("#ff4fa3", { emissive: "#ff4fa3", emissiveIntensity: night ? 1.6 : 0.6 });
  const sign = box(18, 3.2, 0.8, neon, 8, 0, 13.6);
  g.add(sign);
  // 옆에 컨테이너 팝업 두 동
  g.add(box(12, 5, 5, mat("#2f9e8f"), 0, 32, 6));
  g.add(box(12, 5, 5, mat("#f2c14e"), 5, 32, 6));
  return {
    group: g,
    height: 26,
    clear: 40,
    update: (t) => {
      // 네온 깜빡임
      (neon as THREE.MeshStandardMaterial).emissiveIntensity = (night ? 1.6 : 0.6) * (Math.sin(t * 9) > -0.85 ? 1 : 0.2);
    },
  };
}

/** 홍대 버스킹 무대: 스포트라이트 + 떠오르는 음표 */
function noteTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff";
  x.font = "bold 52px sans-serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText("♪", 32, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function stage(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  g.add(box(26, 1.6, 16, mat("#3b3b45")));
  g.add(box(3, 5, 3, mat("#222"), 1.6, -9, -4));
  g.add(box(3, 5, 3, mat("#222"), 1.6, 9, -4));
  const beamMat = new THREE.MeshBasicMaterial({ color: "#c77dff", transparent: true, opacity: night ? 0.22 : 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beams = [-1, 1].map((sgn) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(9, 30, 16, 1, true), beamMat);
    cone.position.set(sgn * 10, 17, -2);
    g.add(cone);
    return cone;
  });
  const tex = noteTexture();
  const colors = ["#ff6b9a", "#ffd166", "#4cc9f0", "#c77dff"];
  const notes = [0, 1, 2, 3, 4, 5].map((i) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: colors[i % 4], transparent: true, depthWrite: false, fog: false }));
    sp.scale.setScalar(9);
    g.add(sp);
    return sp;
  });
  return {
    group: g,
    height: 30,
    clear: 22,
    update: (t) => {
      beams.forEach((b, i) => {
        b.rotation.z = Math.sin(t * 1.3 + i * 2) * 0.5;
        beamMat.color.setHSL((t * 0.1 + i * 0.3) % 1, 0.8, 0.6);
      });
      notes.forEach((n, i) => {
        const p = (t * 0.25 + i / notes.length) % 1;
        n.position.set(Math.sin(t + i * 1.7) * 10, 6 + p * 45, Math.cos(t * 0.7 + i) * 4);
        (n.material as THREE.SpriteMaterial).opacity = Math.sin(p * Math.PI);
      });
    },
  };
}

/** 명동 길거리 음식 포장마차 줄 */
function stalls(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const tents = ["#e8590c", "#c92a2a", "#f08c00"];
  const bulbs: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 8; i++) {
    const z = -42 + i * 12;
    g.add(box(6, 2.6, 7, mat("#b0a89a"), 0, 0, z));
    g.add(roof(8, 9, 2.4, 0.15, mat(tents[i % 3]), 3.4, 0, z));
    const bulb = mat("#fff3bf", { emissive: "#ffd43b", emissiveIntensity: night ? 1.4 : 0.2 });
    bulbs.push(bulb as THREE.MeshStandardMaterial);
    const b = mesh(new THREE.SphereGeometry(0.9, 8, 6), bulb);
    b.position.set(3.6, 3.6, z);
    g.add(b);
  }
  return {
    group: g,
    height: 14,
    clear: 0,
    update: (t) => {
      if (!night) return;
      bulbs.forEach((b, i) => (b.emissiveIntensity = 1.1 + 0.4 * Math.sin(t * 3 + i)));
    },
  };
}

/** 올림픽공원 세계평화의 문: 기둥 위로 날개처럼 펼친 지붕 */
function peaceGate(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const stone = mat("#dcd6c8");
  for (const x of [-14, 14]) for (const z of [-8, 8]) g.add(box(3, 20, 3, stone, 0, x, z));
  const wingM = mat("#e9e5dc", night ? { emissive: "#9db4ff", emissiveIntensity: 0.35 } : {});
  const under = mat("#c0392b", night ? { emissive: "#e8590c", emissiveIntensity: 0.4 } : {}); // 사신도 단청 느낌
  for (const sgn of [-1, 1]) {
    const w = box(40, 2.2, 26, wingM, 0);
    w.position.set(sgn * 18, 22, 0);
    w.rotation.z = sgn * 0.22;
    g.add(w);
    const u = box(38, 0.6, 22, under, 0);
    u.position.set(sgn * 18, 20.6, 0);
    u.rotation.z = sgn * 0.22;
    g.add(u);
  }
  const flame = mat("#ff922b", { emissive: "#ff6b00", emissiveIntensity: 1.5 });
  const f = mesh(new THREE.ConeGeometry(2.2, 7, 8), flame);
  f.position.set(0, 3.5, 30);
  g.add(box(6, 1.2, 6, stone, 0, 0, 30), f);
  return {
    group: g,
    height: 40,
    clear: 45,
    update: (t) => {
      f.scale.set(1 + 0.12 * Math.sin(t * 11), 1 + 0.22 * Math.sin(t * 7), 1 + 0.12 * Math.cos(t * 9));
    },
  };
}

/** KSPO DOME: 밤엔 콘서트 조명 */
function dome(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  g.add(box(150, 8, 150, mat("#c9cfd6")));
  const shell = mat("#e9edf1", night ? { emissive: "#7048e8", emissiveIntensity: 0.4 } : { metalness: 0.3, roughness: 0.4 });
  const d = mesh(new THREE.SphereGeometry(70, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), shell);
  d.scale.y = 0.42;
  d.position.y = 8;
  g.add(d);
  if (!night) return { group: g, height: 45, clear: 85 };
  const beamMat = new THREE.MeshBasicMaterial({ color: "#ff4fa3", transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beams = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(16, 260, 12, 1, true), beamMat);
    c.position.y = 130;
    const arm = new THREE.Group();
    arm.add(c);
    arm.rotation.set(0, (i * Math.PI) / 3, 0.4);
    beams.add(arm);
  }
  beams.position.y = 36;
  g.add(beams);
  return {
    group: g,
    height: 45,
    clear: 85,
    update: (t) => {
      beams.rotation.y = t * 0.6;
      beamMat.color.setHSL((t * 0.08) % 1, 0.85, 0.6);
      (shell as THREE.MeshStandardMaterial).emissive.setHSL((t * 0.08 + 0.5) % 1, 0.8, 0.45);
    },
  };
}

/** 예술의전당 오페라하우스: 갓 모양 지붕 */
function opera(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const white = mat("#efece6", night ? { emissive: "#ffd8a8", emissiveIntensity: 0.25 } : {});
  g.add(box(110, 6, 80, mat("#cfc9bd")));
  const body = mesh(new THREE.CylinderGeometry(30, 32, 26, 32), white);
  body.position.y = 6 + 13;
  g.add(body);
  const brim = mesh(new THREE.CylinderGeometry(52, 52, 2.4, 40), mat("#2b2b2b"));
  brim.position.y = 6 + 27;
  const crown = mesh(new THREE.CylinderGeometry(22, 26, 16, 32), mat("#2b2b2b"));
  crown.position.y = 6 + 36;
  g.add(brim, crown);
  return { group: g, height: 50, clear: 70 };
}

/** 반포대교 달빛무지개분수: 다리 양옆으로 물줄기, 밤엔 무지개색 */
function fountain(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const L0 = 80, L1 = -560; // 다리 남쪽 끝 ~ 북쪽(지도 끝)
  const deckM = mat("#b7b2a8");
  const deck = box(26, 4, L0 - L1, deckM, 14, 0, (L0 + L1) / 2);
  g.add(deck);
  for (let z = L0 - 40; z > L1; z -= 60) g.add(box(8, 14, 8, mat("#9a958c"), 0, 0, z));
  const N = 2600;
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), col = new Float32Array(N * 3), life = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.8, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: night ? 0.62 : 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  pts.frustumCulled = false;
  g.add(pts);
  let cursor = 0;
  const c = new THREE.Color();
  return {
    group: g,
    height: 40,
    clear: 0,
    update: (t) => {
      const dt = 1 / 60;
      for (let k = 0; k < 28; k++) {
        const i = cursor;
        cursor = (cursor + 1) % N;
        const side = Math.random() < 0.5 ? -1 : 1;
        const z = L0 - 20 - Math.random() * (L0 - L1 - 40);
        pos.set([side * 13, 16, z], i * 3);
        vel.set([side * (16 + Math.random() * 6), 10 + Math.random() * 5, (Math.random() - 0.5) * 2], i * 3);
        life[i] = 1;
        if (night) c.setHSL(((z - L1) / (L0 - L1) + t * 0.15) % 1, 0.95, 0.45);
        else c.setRGB(0.75, 0.85, 0.95);
        col.set([c.r, c.g, c.b], i * 3);
      }
      for (let i = 0; i < N; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt / 1.8;
        vel[i * 3 + 1] -= 14 * dt;
        pos[i * 3] += vel[i * 3] * dt;
        pos[i * 3 + 1] = Math.max(0, pos[i * 3 + 1] + vel[i * 3 + 1] * dt);
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        if (pos[i * 3 + 1] <= 0) life[i] = 0;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
  };
}

/** 뚝섬 자벌레: 기둥 위에 누운 애벌레 모양 건물 */
function jbug(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const body = mat("#d8dee4", { metalness: 0.4, roughness: 0.35 });
  const caps = mesh(new THREE.CapsuleGeometry(11, 150, 8, 16), body);
  caps.rotation.z = Math.PI / 2;
  caps.position.y = 26;
  g.add(caps);
  for (let x = -60; x <= 60; x += 30) g.add(box(4, 15, 4, mat("#8e959c"), 0, x, 0));
  const strip = mat(night ? "#ffe8a3" : "#5c6f80", night ? { emissive: "#ffcf5c", emissiveIntensity: 1.1 } : { metalness: 0.3 });
  const win = box(140, 3.5, 22.4, strip, 25);
  g.add(win);
  return { group: g, height: 45, clear: 80 };
}

/** 인왕산 정상: 바위 + 봉수대 (성곽은 SceneController가 산을 따라 그림) */
function citywall(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const rock = mesh(new THREE.IcosahedronGeometry(14, 0), mat("#b8b2a6"));
  rock.scale.set(1.3, 0.7, 1);
  rock.position.y = 6;
  g.add(rock);
  const fire = mat("#ff922b", { emissive: "#ff6b00", emissiveIntensity: night ? 1.8 : 0.6 });
  const f = mesh(new THREE.ConeGeometry(2.5, 6, 8), fire);
  f.position.y = 18;
  g.add(box(7, 4, 7, mat("#8d8579"), 11), f);
  return {
    group: g,
    height: 26,
    clear: 0,
    update: (t) => f.scale.set(1 + 0.15 * Math.sin(t * 9), 1 + 0.25 * Math.sin(t * 6), 1),
  };
}

/** DDP: 은빛 곡면 우주선 같은 건물, 밤엔 LED 장미정원 */
function ddp(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const skin = mat("#c9ced6", { metalness: 0.75, roughness: 0.28 });
  const body = mesh(new THREE.CapsuleGeometry(30, 90, 10, 32), skin);
  body.rotation.z = Math.PI / 2;
  body.scale.set(0.42, 1, 0.95);
  body.position.y = 12;
  g.add(body);
  const wing = mesh(new THREE.SphereGeometry(34, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), skin);
  wing.scale.set(1.3, 0.55, 0.9);
  wing.position.set(-58, 0, 30);
  g.add(wing);
  // 패널 줄무늬
  for (let i = -5; i <= 5; i++) {
    const r = mesh(new THREE.TorusGeometry(25, 0.5, 4, 40, Math.PI), mat(night ? "#9fe8ff" : "#aab2bc", night ? { emissive: "#7fd8ff", emissiveIntensity: 0.45 } : {}));
    r.position.set(i * 13, 2, 0);
    r.rotation.y = Math.PI / 2;
    r.scale.set(1, 0.95, 1);
    g.add(r);
  }
  let update: LandmarkModel["update"];
  if (night) {
    // LED 장미 1만 송이 대신 반짝이는 점들
    const N = 400, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) pos.set([60 + Math.random() * 50, 1.5, -40 + Math.random() * 80], i * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ color: "#ffe3ee", size: 2.2, sizeAttenuation: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    g.add(new THREE.Points(geo, pm));
    update = (t) => {
      pm.opacity = 0.4 + Math.sin(t * 3) * 0.2;
    };
  }
  return { group: g, height: 42, clear: 90, update };
}

/** 서울달: 여의도 하늘에 뜨는 달 모양 계류식 가스 기구 (오르락내리락) */
function moon(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const ball = mesh(
    new THREE.SphereGeometry(11, 32, 20),
    mat("#fff4c9", night ? { emissive: "#ffd86b", emissiveIntensity: 1.3, roughness: 0.6 } : { roughness: 0.6, emissive: "#fff1b8", emissiveIntensity: 0.15 }),
  );
  // 달 표면 무늬
  for (const [x, y, z, r] of [[4, 5, 9, 2.2], [-5, -2, 9.4, 1.6], [2, -6, 8.5, 1.3], [-3, 6, 9, 1]]) {
    const c = mesh(new THREE.SphereGeometry(r, 10, 8), mat("#e8d79a", night ? { emissive: "#e0b84a", emissiveIntensity: 0.8 } : {}));
    c.position.set(x, y, z);
    c.scale.z = 0.3;
    ball.add(c);
  }
  const basket = mesh(new THREE.TorusGeometry(4.5, 0.8, 8, 24), mat("#4a5568"));
  basket.rotation.x = Math.PI / 2;
  basket.position.y = -13.5;
  const lift = new THREE.Group();
  lift.add(ball, basket);
  g.add(lift);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1, 4), mat("#333333"));
  g.add(rope);
  g.add(box(14, 2, 14, mat("#9aa5b1"), 1));
  return {
    group: g,
    height: 16, // 핀은 아래쪽에, 달은 핀 위로 떠오름
    clear: 20,
    update: (t) => {
      const h = 40 + (Math.sin(t * 0.15) + 1) * 28; // 천천히 오르내림
      lift.position.y = h;
      lift.rotation.y = t * 0.1;
      rope.scale.y = h - 13;
      rope.position.y = (h - 13) / 2;
    },
  };
}

export function buildLandmark(kind: LandmarkKind, night: boolean): LandmarkModel {
  switch (kind) {
    case "palace":
      return palace(night);
    case "gate":
      return gate(night);
    case "hanok":
      return hanokVillage(night);
    case "tower":
      return seoulTower(night);
    case "cathedral":
      return cathedral();
    case "lotte":
      return lotteTower(night);
    case "sixtythree":
      return sixtyThree(night);
    case "castle":
      return castle(night);
    case "warehouse":
      return warehouse(night);
    case "stage":
      return stage(night);
    case "stalls":
      return stalls(night);
    case "peacegate":
      return peaceGate(night);
    case "dome":
      return dome(night);
    case "opera":
      return opera(night);
    case "fountain":
      return fountain(night);
    case "jbug":
      return jbug(night);
    case "citywall":
      return citywall(night);
    case "ddp":
      return ddp(night);
    case "moon":
      return moon(night);
  }
}
