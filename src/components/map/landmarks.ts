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
  const beamMat = new THREE.MeshBasicMaterial({ color: "#fff2c4", transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 4; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(28, 380, 16, 1, true), beamMat);
    cone.position.set(0, 210, 0);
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

function lotteTower(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const glass = mat(night ? "#3b5b86" : "#a9cde6", {
    metalness: 0.35,
    roughness: 0.3,
    ...(night ? { emissive: "#4f7fd1", emissiveIntensity: 0.45 } : {}),
  });
  const light = mat("#e8f2f8", night ? { emissive: "#bfe0ff", emissiveIntensity: 0.6 } : {});
  // 저층 몰
  const mall = box(150, 34, 95, mat("#d9dde3"), 0, -40, 95);
  g.add(mall);
  g.add(taper(72, 72, 470, 0.36, glass));
  g.add(taper(27, 27, 70, 0.25, light, 470));
  const spike = mesh(new THREE.CylinderGeometry(0.6, 1.6, 30, 6), light);
  spike.position.y = 540 + 15;
  g.add(spike);
  return { group: g, height: 575, clear: 70 };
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
  }
}
