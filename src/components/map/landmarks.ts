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
  bridge: 1,
  btower: 1.35,
  temple: 1.5,
  village: 1.5,
  whitevillage: 1.4,
  parasols: 1.6,
  seagull: 1.4,
  lighthouse: 1.6,
  cablecar: 1,
  skywalk: 1.4,
  bigroof: 1.2,
  lct: 1,
  zenith: 1,
  ipark: 1,
  bifc: 1,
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

/** 63빌딩 유리면: 금빛 바탕에 멀리언(세로)·층(가로) 줄. 밤엔 켜진 창 무늬 */
function glassGrid(lit: boolean) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  // 한 장 = 가로 8칸 × 세로 8층
  if (!lit) {
    x.fillStyle = "#ffffff";
    x.fillRect(0, 0, 128, 128);
    x.fillStyle = "#d9cdb5";
    for (let i = 0; i < 8; i++) x.fillRect(i * 16, 0, 2, 128); // 멀리언 (대비 약하게: 잉크 선이 덮지 않게)
    x.fillStyle = "#e6dcc8";
    for (let i = 0; i < 8; i++) x.fillRect(0, i * 16, 128, 2); // 층 띠
  } else {
    x.fillStyle = "#3a2a12";
    x.fillRect(0, 0, 128, 128);
    let seed = 63;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let r = 0; r < 8; r++)
      for (let k = 0; k < 8; k++) {
        const v = rnd();
        if (v < 0.35) continue;
        x.fillStyle = v > 0.85 ? "#fff3d0" : v > 0.6 ? "#ffd27a" : "#c98a2e";
        x.fillRect(k * 16 + 2, r * 16 + 3, 14, 13);
      }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** 다각형 평면을 높이에 따라 줄여 가며 쌓은 탑 (각진 면, 유리 UV는 둘레·높이 미터 기준) */
function prismLoft(
  poly: [number, number][],
  y0: number,
  y1: number,
  steps: number,
  sc: (t: number) => [number, number],
  m: THREE.Material,
  tile: [number, number],
  cap = true,
) {
  const pos: number[] = [];
  const uv: number[] = [];
  const ring = (i: number) => {
    const t = i / steps;
    const [sx, sz] = sc(t);
    return { y: y0 + (y1 - y0) * t, p: poly.map(([px, pz]) => [px * sx, pz * sz] as [number, number]) };
  };
  for (let i = 0; i < steps; i++) {
    const a = ring(i), b = ring(i + 1);
    let u = 0;
    for (let j = 0; j < poly.length; j++) {
      const k = (j + 1) % poly.length;
      const len = Math.hypot(a.p[k][0] - a.p[j][0], a.p[k][1] - a.p[j][1]);
      const u0 = u / tile[0], u1 = (u + len) / tile[0];
      u += len;
      const v0 = a.y / tile[1], v1 = b.y / tile[1];
      const q = [
        [a.p[j][0], a.y, a.p[j][1], u0, v0],
        [a.p[k][0], a.y, a.p[k][1], u1, v0],
        [b.p[k][0], b.y, b.p[k][1], u1, v1],
        [b.p[j][0], b.y, b.p[j][1], u0, v1],
      ];
      for (const n of [0, 2, 1, 0, 3, 2]) {
        pos.push(q[n][0], q[n][1], q[n][2]);
        uv.push(q[n][3], q[n][4]);
      }
    }
  }
  if (cap) {
    const top = ring(steps);
    for (let j = 1; j + 1 < top.p.length; j++)
      for (const n of [0, j + 1, j]) {
        pos.push(top.p[n][0], top.y, top.p[n][1]);
        uv.push(0, 0);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return mesh(g, m);
}

/**
 * 63빌딩: 금빛 유리 탑. 위로 갈수록 양 끝이 안쪽으로 휘어 좁아지고,
 * 꼭대기 전망층은 짙은 띠, 아래엔 63스퀘어(수족관·영화관) 저층부.
 */
function sixtyThree(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const H = 246;
  const gold = new THREE.MeshStandardMaterial({
    color: night ? "#7a5f2c" : "#d8b45e",
    map: glassGrid(false),
    metalness: 0.7,
    roughness: 0.24,
    flatShading: true,
    ...(night ? { emissive: "#ffcf8a", emissiveMap: glassGrid(true), emissiveIntensity: 0.7 } : {}),
  });
  const darkGlass = mat("#3c3a33", { metalness: 0.5, roughness: 0.3, ...(night ? { emissive: "#ffb84d", emissiveIntensity: 0.45 } : {}) });
  const frame = mat("#efe6d2", { metalness: 0.2 });
  const stone = mat("#d8d0bf");

  // 63스퀘어 저층부 + 앞 광장
  g.add(box(120, 0.6, 96, mat("#e9e3d6"), 0, 0, 8));
  g.add(box(96, 14, 44, stone, 0, 0, 30));
  g.add(box(98, 1.4, 46, frame, 14, 0, 30));
  // 수족관 유리 지붕 (반원통)
  const vault = mesh(new THREE.CylinderGeometry(12, 12, 40, 16, 1, false, 0, Math.PI), mat("#a9d3e6", { metalness: 0.3, roughness: 0.25, ...(night ? { emissive: "#4fb3e8", emissiveIntensity: 0.6 } : {}) }));
  vault.rotation.z = Math.PI / 2;
  vault.rotation.y = Math.PI / 2;
  vault.position.set(-26, 15.4, 32);
  g.add(vault);
  // 입구 캐노피
  g.add(box(30, 1.2, 10, frame, 9, 0, -19));
  for (const x of [-13, 13]) g.add(box(1.2, 9, 1.2, frame, 0, x, -23));

  // 탑 평면: 앞면은 곧고 뒷면은 가운데가 살짝 튀어나온 육각형
  const plan: [number, number][] = [[-30, -11], [30, -11], [30, 3], [12, 12], [-12, 12], [-30, 3]];
  const taperAt = (t: number): [number, number] => [1 - 0.36 * Math.pow(t, 1.7), 1 - 0.18 * t];
  const bodyTop = H - 26;
  g.add(prismLoft(plan, 0, bodyTop, 12, (t) => taperAt((t * bodyTop) / H), gold, [30, 28], false));
  // 양 끝 모서리 금속 날 (세로 띠)
  for (const sgn of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let y = 0; y <= bodyTop; y += bodyTop / 10) {
      const [sx, sz] = taperAt(y / H);
      pts.push(new THREE.Vector3(sgn * 30 * sx * 1.01, y, -4 * sz));
    }
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 1.1, 5), frame));
  }
  // 꼭대기: 짙은 전망층 띠 → 금빛 왕관 → 옥상 설비 + 안테나
  const bandTop = H - 10;
  g.add(prismLoft(plan, bodyTop, bandTop, 1, (t) => taperAt((bodyTop + t * (bandTop - bodyTop)) / H).map((v) => v * 1.01) as [number, number], darkGlass, [4, 4], false));
  g.add(prismLoft(plan, bandTop, H, 2, (t) => taperAt((bandTop + t * (H - bandTop)) / H), gold, [30, 28], true));
  const [tx] = taperAt(1);
  g.add(box(30 * tx, 4, 9, frame, H, 0, 0));
  const mast = mesh(new THREE.CylinderGeometry(0.5, 1.2, 20, 6), frame);
  mast.position.set(0, H + 14, 0);
  g.add(mast);

  if (!night) return { group: g, height: H + 22, clear: 60 };
  // 밤: 전망층 띠가 천천히 숨 쉬듯 빛남 + 안테나 끝 빨간 항공등
  const beacon = mesh(new THREE.SphereGeometry(1.6, 8, 6), new THREE.MeshBasicMaterial({ color: "#ff3b30" }));
  beacon.position.set(0, H + 25, 0);
  beacon.castShadow = false;
  g.add(beacon);
  return {
    group: g,
    height: H + 22,
    clear: 60,
    update: (t) => {
      darkGlass.emissiveIntensity = 0.35 + 0.25 * (0.5 + 0.5 * Math.sin(t * 0.8));
      beacon.visible = t % 1.6 < 0.8;
    },
  };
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

// ───────── 부산

/** 광안대교: 2층 현수교. 주탑 두 개와 케이블, 밤엔 무지개 조명. heading으로 방향을 맞춘다(모형은 남북으로 길다) */
function gwanganBridge(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const deck = mat("#dfe3e8");
  const steel = mat("#c4cbd3");
  const L = 900; // 보이는 구간 길이
  const H = 22; // 상판 높이
  // 2층 상판 + 받침 트러스
  g.add(box(16, 2, L, deck, H));
  g.add(box(16, 2, L, deck, H + 8));
  for (let z = -L / 2 + 15; z < L / 2; z += 30) {
    g.add(box(1.2, 8, 1.2, steel, H + 2, -7.4, z));
    g.add(box(1.2, 8, 1.2, steel, H + 2, 7.4, z));
  }
  // 바다에 선 교각 (주탑 사이는 비움)
  for (let z = -L / 2 + 30; z < L / 2; z += 60) if (Math.abs(z) > 280) g.add(box(10, H, 6, mat("#9aa3ad"), 0, 0, z));
  // 주탑 두 개
  const TOWER = 105;
  for (const z of [-250, 250]) {
    g.add(box(3.5, TOWER, 5, steel, 0, -9, z));
    g.add(box(3.5, TOWER, 5, steel, 0, 9, z));
    g.add(box(21.5, 3, 5, steel, TOWER - 8, 0, z));
    g.add(box(21.5, 3, 5, steel, H + 12, 0, z));
  }
  // 주케이블: 탑 꼭대기를 잇는 처진 곡선 + 바깥쪽으로 내려가는 곡선
  const cableMat = mat("#eef1f4");
  const cablePts = (z0: number, z1: number, y0: number, y1: number, sag: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const f = i / 24;
      pts.push(new THREE.Vector3(0, y0 + (y1 - y0) * f - sag * 4 * f * (1 - f), z0 + (z1 - z0) * f));
    }
    return pts;
  };
  const spans = [cablePts(-250, 250, TOWER, TOWER, TOWER - H - 12), cablePts(-450, -250, H + 10, TOWER, 18), cablePts(250, 450, TOWER, H + 10, 18)];
  for (const x of [-9, 9])
    for (const pts of spans) {
      const c = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.8, 5), cableMat);
      c.position.x = x;
      g.add(c);
    }
  // 행어(세로 줄): 주케이블에서 상판으로
  const main = spans[0];
  for (let i = 2; i < main.length - 2; i++) {
    const p = main[i];
    const len = p.y - (H + 10);
    if (len < 2) continue;
    for (const x of [-9, 9]) g.add(box(0.35, len, 0.35, cableMat, H + 10, x, p.z));
  }
  if (!night) return { group: g, height: TOWER + 6, clear: 0 };
  // 밤: 상판 아래와 케이블에 무지개빛 조명이 천천히 흐른다
  const glow = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#5fb3ff", emissiveIntensity: 1.4, flatShading: true });
  const strips: THREE.Mesh[] = [];
  const N = 30;
  for (let i = 0; i < N; i++) {
    const m = glow.clone();
    const s = box(16.4, 1, L / N - 2, m, H - 0.6, 0, -L / 2 + (i + 0.5) * (L / N));
    strips.push(s);
    g.add(s);
  }
  const col = new THREE.Color();
  return {
    group: g,
    height: TOWER + 6,
    clear: 0,
    update: (t) => {
      strips.forEach((s, i) => {
        col.setHSL((t * 0.06 + i / N) % 1, 0.8, 0.55);
        (s.material as THREE.MeshStandardMaterial).emissive.copy(col);
      });
    },
  };
}

/** 부산타워(부산다이아몬드타워): 가는 기둥 위 등대처럼 생긴 전망대 */
function busanTower(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const white = mat("#eef0f3");
  const gray = mat("#b7bec8");
  const glass = mat(night ? "#ffd98a" : "#86b7dc", night ? { emissive: "#ffb347", emissiveIntensity: 1 } : { metalness: 0.2, roughness: 0.35 });
  g.add(box(22, 6, 22, gray));
  // 위로 갈수록 살짝 넓어지는 기둥 (탑의 특징)
  const shaft = mesh(new THREE.CylinderGeometry(5.5, 4.2, 92, 8), white);
  shaft.position.y = 6 + 46;
  g.add(shaft);
  const deck = mesh(new THREE.CylinderGeometry(12, 7, 10, 8), white);
  deck.position.y = 103;
  g.add(deck);
  const win = mesh(new THREE.CylinderGeometry(12.3, 12.3, 4, 8), glass);
  win.position.y = 110;
  g.add(win);
  const top = mesh(new THREE.CylinderGeometry(6, 12, 6, 8), gray);
  top.position.y = 115;
  g.add(top);
  const needle = mesh(new THREE.ConeGeometry(2, 14, 8), white);
  needle.position.y = 125;
  g.add(needle);
  if (!night) return { group: g, height: 134, clear: 25 };
  const shaftLight = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#9b7bff", emissiveIntensity: 1, flatShading: true });
  shaft.material = shaftLight;
  return {
    group: g,
    height: 134,
    clear: 25,
    update: (t) => shaftLight.emissive.setHSL((0.75 + t * 0.03) % 1, 0.7, 0.55),
  };
}

/** 해동용궁사: 바닷가 바위 위 법당과 석탑 */
function temple(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const rockM = mat("#8f8a80");
  for (const [x, z, r, sy] of [[0, 0, 26, 0.45], [-22, 14, 16, 0.4], [20, 16, 14, 0.35], [6, 26, 12, 0.3]] as const) {
    const rk = mesh(new THREE.DodecahedronGeometry(r, 0), rockM);
    rk.scale.set(1, sy, 1);
    rk.position.set(x, r * sy * 0.4, z);
    g.add(rk);
  }
  const top = 9;
  const hall = new THREE.Group();
  hanokPavilion(hall, 18, 11, 6, top, night);
  hall.add(roof(25, 17, 4, 0.4, mat(C.roof), top + 6));
  hall.position.z = -6;
  g.add(hall);
  // 석탑
  const stone = mat(C.stone);
  let y = top;
  for (let i = 0; i < 5; i++) {
    const w = 5 - i * 0.6;
    g.add(box(w, 2.2, w, stone, y, 14, 6));
    g.add(roof(w + 1.8, w + 1.8, 0.8, 0.6, mat(C.stoneDark), y + 2.2, 14, 6));
    y += 3;
  }
  // 연등 줄
  const lanterns = ["#ff6b6b", "#ffd43b", "#69db7c", "#4dabf7", "#f783ac"];
  for (let i = 0; i < 10; i++) {
    const m = mat(lanterns[i % 5], { emissive: lanterns[i % 5], emissiveIntensity: night ? 1.2 : 0.15 });
    const l = mesh(new THREE.SphereGeometry(1.1, 8, 6), m);
    l.position.set(-16 + i * 2.6, top + 4 + Math.sin(i * 0.7) * 0.6, 8);
    g.add(l);
  }
  return { group: g, height: top + 20, clear: 35 };
}

/** 산비탈 마을: 계단처럼 층층이 쌓인 작은 집들 (감천문화마을) */
function hillVillage(night: boolean, palette: string[]): LandmarkModel {
  const g = new THREE.Group();
  const roofs = ["#3b5bdb", "#f08c00", "#2f9e44", "#e03131", "#1098ad"];
  let k = 0;
  for (let row = 0; row < 5; row++) {
    const y = row * 4.5;
    const z = 26 - row * 12;
    for (let i = 0; i < 7; i++) {
      const x = -36 + i * 12 + (row % 2) * 5;
      const h = 4 + ((i * 7 + row * 3) % 3);
      g.add(box(9, y + h, 9, mat(palette[k % palette.length]), 0, x, z));
      g.add(box(9.6, 0.8, 9.6, mat(roofs[k % roofs.length]), y + h, x, z));
      if (night && (i + row) % 2 === 0) g.add(box(3, 2, 9.2, mat("#ffe08a", { emissive: "#ffc94d", emissiveIntensity: 0.9 }), y + h - 3.2, x, z));
      k++;
    }
  }
  return { group: g, height: 30, clear: 50 };
}

/**
 * 흰여울문화마을: 바닷가 절벽 위 계단식 언덕에 하얀 집과 파란 돔 (산토리니풍으로 꾸밈).
 * 바다 = +z(남쪽). 모형은 원점에서 북쪽(-z)으로만 뻗어, 집이 바다 위로 나가지 않는다.
 */
function santorini(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const rock = mat("#cdb896");
  const rockDark = mat("#a8936f");
  const white = mat("#fbfaf6", { roughness: 0.9 });
  const blue = mat("#1c5fb8", { roughness: 0.6 });
  const pink = mat("#e64980");
  const winM = night ? mat("#ffe7a3", { emissive: "#ffc94d", emissiveIntensity: 1.1 }) : blue;
  const W = 84; // 마을 너비 (동서)
  const ROWS = 4;
  const STEP = 13; // 단 깊이
  const RISE = 5.5; // 단 높이
  // 절벽과 계단식 단 (아래로 조금 묻어 경사진 땅에서도 틈이 안 보이게)
  for (let r = 0; r < ROWS; r++) {
    const top = 4 + r * RISE;
    const z0 = -r * STEP;
    g.add(box(W - r * 4, top + 4, STEP, r === 0 ? rockDark : rock, -4, 0, z0 - STEP / 2));
  }
  // 절벽 아래 바위 (바다 쪽으로는 2m만)
  for (const [x, rr] of [[-30, 5], [-12, 6], [8, 5], [26, 6]] as const) {
    const rk = mesh(new THREE.DodecahedronGeometry(rr, 0), rockDark);
    rk.scale.set(1.3, 0.6, 0.5);
    rk.position.set(x, 1.5, -1);
    g.add(rk);
  }
  // 집들
  let k = 0;
  for (let r = 0; r < ROWS; r++) {
    const top = 4 + r * RISE;
    const zc = -r * STEP - STEP * 0.55;
    const half = (W - r * 4) / 2 - 5;
    for (let x = -half + ((r * 5) % 7); x <= half; x += 9.5) {
      k++;
      const w = 6 + (k % 3);
      const h = 3.8 + ((k * 5) % 3) * 0.9;
      const d = 6.5;
      g.add(box(w, h, d, white, top, x, zc));
      g.add(box(w + 0.6, 0.4, d + 0.6, white, top + h, x, zc)); // 평지붕 처마
      // 문과 창 (바다 쪽 면)
      g.add(box(1.3, 2.2, 0.3, blue, top, x - w / 4, zc + d / 2));
      g.add(box(1.1, 1.1, 0.3, winM, top + h - 1.9, x + w / 4, zc + d / 2));
      if (k % 4 === 0) {
        // 파란 돔
        const dome = mesh(new THREE.SphereGeometry(Math.min(w, d) * 0.38, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), blue);
        dome.position.set(x, top + h + 0.4, zc);
        g.add(dome);
      } else if (k % 3 === 0) {
        // 부겐빌레아 꽃 덩굴
        g.add(box(w * 0.6, 1.2, 0.5, pink, top + h - 1.4, x - w * 0.1, zc + d / 2 + 0.2));
      }
    }
    // 단을 잇는 하얀 계단
    if (r > 0) {
      const sx = r % 2 ? 18 : -22;
      for (let i = 0; i < 6; i++) g.add(box(3, 0.9, 2.2, white, top - RISE + i * (RISE / 6), sx, -r * STEP + 1.5 - i * 2.2));
    }
  }
  // 맨 위 단: 파란 돔 성당과 종탑
  const ct = 4 + (ROWS - 1) * RISE;
  const cz = -(ROWS - 1) * STEP - STEP * 0.5;
  g.add(box(9, 7, 9, white, ct, 6, cz));
  const bigDome = mesh(new THREE.SphereGeometry(4.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), blue);
  bigDome.position.set(6, ct + 7, cz);
  g.add(bigDome);
  const cross = box(0.4, 2.2, 0.4, white, ct + 11, 6, cz);
  g.add(cross);
  g.add(box(3.6, 10, 3.6, white, ct, -2, cz + 2));
  g.add(box(4.2, 0.5, 4.2, blue, ct + 10, -2, cz + 2));
  g.add(box(1.4, 1.6, 3.8, night ? winM : mat("#c99a2e", { metalness: 0.4 }), ct + 7.2, -2, cz + 2)); // 종
  // 바닷가 난간 (절벽 끝, 흰여울 해안산책로 느낌)
  for (let x = -W / 2 + 2; x <= W / 2 - 2; x += 4) g.add(box(0.3, 1.2, 0.3, white, 4, x, -0.6));
  g.add(box(W - 4, 0.25, 0.3, white, 5.2, 0, -0.6));
  if (night) {
    for (let i = 0; i < 14; i++) {
      const b = mesh(new THREE.SphereGeometry(0.45, 6, 4), mat("#fff3bf", { emissive: "#ffd43b", emissiveIntensity: 1.5 }));
      b.position.set(-W / 2 + 4 + i * ((W - 8) / 13), 6.2 + Math.sin(i * 0.9) * 0.3, -0.6);
      g.add(b);
    }
  }
  return { group: g, height: ct + 14, clear: 55 };
}

/** 해수욕장: 모래사장 위 줄지어 선 파라솔 */
function parasols(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const cols = ["#ff6b6b", "#4dabf7", "#ffd43b", "#ffffff", "#63e6be"];
  const pole = mat("#f1f3f5");
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 9; i++) {
      const x = -48 + i * 12 + (r % 2) * 6;
      const z = -12 + r * 12;
      g.add(box(0.5, 5, 0.5, pole, 0, x, z));
      const top = mesh(new THREE.ConeGeometry(4.5, 2.2, 8), mat(cols[(i + r) % cols.length]));
      top.position.set(x, 6, z);
      g.add(top);
    }
  if (night) {
    // 밤: 해변 빛 축제처럼 줄 조명
    for (let i = 0; i < 12; i++) {
      const b = mesh(new THREE.SphereGeometry(0.8, 8, 6), mat("#e7f5ff", { emissive: "#74c0fc", emissiveIntensity: 1.4 }));
      b.position.set(-55 + i * 10, 8, -20);
      g.add(b);
    }
  }
  return { group: g, height: 12, clear: 0 };
}

/** 자갈치시장: 갈매기 날개 모양 지붕을 얹은 시장 건물 */
function seagull(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const wall = mat("#e9ecef");
  const glass = mat(night ? "#ffe8a3" : "#7fb2d8", night ? { emissive: "#ffcf5c", emissiveIntensity: 0.9 } : { metalness: 0.2, roughness: 0.4 });
  g.add(box(70, 14, 34, wall));
  g.add(box(70.4, 5, 34.4, glass, 5));
  const wing = mat("#f8f9fa");
  for (const side of [-1, 1]) {
    const w = mesh(new THREE.BoxGeometry(40, 1.6, 30), wing);
    w.position.set(side * 18, 20, 0);
    w.rotation.z = side * 0.32;
    g.add(w);
  }
  return { group: g, height: 30, clear: 45 };
}

/** 등대: 흰 탑에 빨간 띠, 밤에는 불빛이 돌아감 (영도등대·청사포) */
function lighthouse(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const white = mat("#f8f9fa");
  const red = mat("#e03131");
  const rock = mat("#8f8a80");
  const base = mesh(new THREE.DodecahedronGeometry(12, 0), rock);
  base.scale.set(1.2, 0.35, 1);
  base.position.y = 1.5;
  g.add(base);
  const shaft = mesh(new THREE.CylinderGeometry(3.2, 4.6, 24, 10), white);
  shaft.position.y = 4 + 12;
  g.add(shaft);
  for (const y of [10, 18]) {
    const band = mesh(new THREE.CylinderGeometry(4.3 - (y - 4) * 0.055, 4.5 - (y - 4) * 0.055, 2.4, 10), red);
    band.position.y = y;
    g.add(band);
  }
  g.add(box(8, 1, 8, mat("#495057"), 28));
  const lampM = mat(night ? "#fff3bf" : "#a5d8ff", night ? { emissive: "#ffe066", emissiveIntensity: 1.6 } : { metalness: 0.2, roughness: 0.3 });
  const lamp = mesh(new THREE.CylinderGeometry(2.4, 2.4, 3.2, 8), lampM);
  lamp.position.y = 30.6;
  g.add(lamp);
  const cap = mesh(new THREE.ConeGeometry(3.4, 3, 8), red);
  cap.position.y = 33.7;
  g.add(cap);
  if (!night) return { group: g, height: 36, clear: 14 };
  // 밤: 바다 쪽으로 도는 불빛 줄기
  const beamM = new THREE.MeshBasicMaterial({ color: "#fff3bf", transparent: true, opacity: 0.35, depthWrite: false });
  const beamGeo = new THREE.ConeGeometry(4, 60, 12, 1, true);
  beamGeo.rotateZ(Math.PI / 2);
  beamGeo.translate(30, 0, 0);
  const beam = new THREE.Mesh(beamGeo, beamM);
  beam.position.y = 30.6;
  g.add(beam);
  return { group: g, height: 36, clear: 14, update: (t) => (beam.rotation.y = t * 0.8) };
}

/** 해상케이블카: 바다 위를 건너는 줄과 오가는 캐빈 */
function cablecar(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const steel = mat("#adb5bd");
  const station = mat("#e9ecef");
  const SPAN = 160;
  g.add(box(16, 10, 14, station, 0, -SPAN / 2, 0));
  g.add(box(16, 10, 14, station, 0, SPAN / 2, 0));
  for (const x of [-SPAN / 4, SPAN / 4]) {
    g.add(box(2.4, 34, 2.4, steel, 0, x, 0));
    g.add(box(2, 1.6, 10, steel, 34, x, 0));
  }
  const cableM = new THREE.LineBasicMaterial({ color: "#495057" });
  const rails: THREE.Vector3[][] = [];
  for (const z of [-3.5, 3.5]) {
    const pts = [new THREE.Vector3(-SPAN / 2, 9, z), new THREE.Vector3(-SPAN / 4, 35, z), new THREE.Vector3(SPAN / 4, 35, z), new THREE.Vector3(SPAN / 2, 9, z)];
    rails.push(pts);
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), cableM));
  }
  const cols = ["#e03131", "#1c7ed6", "#f08c00", "#2f9e44"];
  const cabins: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const c = mesh(new THREE.BoxGeometry(4.5, 4, 4), mat(cols[i], night ? { emissive: cols[i], emissiveIntensity: 0.8 } : {}));
    cabins.push(c);
    g.add(c);
  }
  const at = (pts: THREE.Vector3[], u: number) => {
    const seg = [SPAN / 4, SPAN / 2, SPAN / 4];
    let d = u * SPAN;
    for (let k = 0; k < 3; k++) {
      if (d <= seg[k] || k === 2) return pts[k].clone().lerp(pts[k + 1], Math.min(1, d / seg[k]));
      d -= seg[k];
    }
    return pts[3].clone();
  };
  const place = (t: number) =>
    cabins.forEach((c, i) => {
      const u = (t * 0.03 + i / 4) % 1;
      const p = at(rails[i % 2], i % 2 ? 1 - u : u);
      c.position.set(p.x, p.y - 3, p.z);
    });
  place(0);
  return { group: g, height: 40, clear: 0, update: place };
}

/** 스카이워크: 바다 절벽 끝에 말발굽 모양으로 나간 유리 다리 */
function skywalk(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const rock = mat("#7d776d");
  for (const [x, z, r, sy] of [[0, 18, 22, 0.9], [-18, 26, 16, 0.7], [16, 28, 14, 0.6]] as const) {
    const rk = mesh(new THREE.DodecahedronGeometry(r, 0), rock);
    rk.scale.set(1, sy, 0.8);
    rk.position.set(x, r * sy * 0.45, z);
    g.add(rk);
  }
  const deckY = 18;
  const glass = mat(night ? "#d0ebff" : "#a5d8ff", { transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.1, ...(night ? { emissive: "#74c0fc", emissiveIntensity: 0.9 } : {}) });
  const rail = mat("#dee2e6");
  // 말발굽: 반지름 9의 반원을 북쪽(-z) 바다로
  const ring = mesh(new THREE.RingGeometry(6, 10, 24, 1, 0, Math.PI), glass);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, deckY, 4);
  g.add(ring);
  for (const x of [-8, 8]) g.add(box(4, 0.6, 10, glass, deckY - 0.3, x, 9));
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    g.add(box(0.4, 2.2, 0.4, rail, deckY, Math.cos(a) * 10, 4 - Math.sin(a) * 10));
  }
  return { group: g, height: deckY + 6, clear: 25 };
}

// ───────────────────────── 부산 초고층 (엘시티·마린시티·BIFC): 실제 높이(m)로, 층·창 무늬를 입힌 유리 탑

/** 초고층 유리면: 4칸 × 4층 한 장. kind = fin(세로 지느러미가 두드러짐) · band(층마다 흰 띠) · grid. lit = 밤 창불 */
const facadeCache = new Map<string, THREE.CanvasTexture>();
function towerFacade(kind: "fin" | "band" | "grid", lit: boolean, seed0 = 7) {
  const key = `${kind}${lit ? 1 : 0}${seed0}`;
  const hit = facadeCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  let seed = seed0;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  if (!lit) {
    // 하늘을 비추는 유리: 위는 밝고 아래로 조금 어두운 결 (재질 색으로 물듦)
    const grd = x.createLinearGradient(0, 0, 0, 128);
    grd.addColorStop(0, "#ffffff");
    grd.addColorStop(1, "#d9dde2");
    x.fillStyle = grd;
    x.fillRect(0, 0, 128, 128);
    for (let k = 0; k < 4; k++) for (let r = 0; r < 4; r++) if (rnd() < 0.25) {
      x.fillStyle = "rgba(120,130,140,0.18)"; // 블라인드 친 창 몇 칸
      x.fillRect(k * 32 + 3, r * 32 + 4, 26, 24);
    }
    x.fillStyle = kind === "band" ? "#f4f6f8" : "#b8c0c8";
    for (let r = 0; r < 4; r++) x.fillRect(0, r * 32, 128, kind === "band" ? 7 : 2); // 층 (band = 흰 슬래브·발코니 띠)
    x.fillStyle = kind === "fin" ? "#f7f9fb" : "#aeb6bf";
    for (let k = 0; k < 4; k++) x.fillRect(k * 32, 0, kind === "fin" ? 5 : 2, 128); // 멀리언 (fin = 흰 세로 핀)
  } else {
    // 밤: 창 셋 중 하나쯤만 켜지고, 빛도 은은하게 — 화면 번짐(블룸) 문턱을 넘는 창은 드물게
    x.fillStyle = "#070b12";
    x.fillRect(0, 0, 128, 128);
    for (let k = 0; k < 4; k++)
      for (let r = 0; r < 4; r++) {
        const v = rnd();
        if (v < 0.62) continue;
        x.fillStyle = v > 0.95 ? "#d9c7a0" : v > 0.8 ? "#a8875a" : "#4f6a8c";
        x.fillRect(k * 32 + 7, r * 32 + 9, 18, 16);
      }
    x.fillStyle = "#03050a";
    for (let r = 0; r < 4; r++) x.fillRect(0, r * 32, 128, kind === "band" ? 7 : 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  facadeCache.set(key, t);
  return t;
}

/** 초고층 유리 재질 (낮: 하늘빛 반사 / 밤: 켜진 창) */
function towerGlass(color: string, kind: "fin" | "band" | "grid", night: boolean, seed = 7) {
  return new THREE.MeshStandardMaterial({
    color: night ? new THREE.Color(color).multiplyScalar(0.22) : color,
    map: towerFacade(kind, false, seed),
    metalness: 0.55,
    roughness: 0.16,
    envMapIntensity: night ? 0.5 : 1.3,
    ...(night ? { emissive: "#ffe6c0", emissiveMap: towerFacade(kind, true, seed), emissiveIntensity: 0.6 } : {}),
  });
}

type Plan = [number, number][];
/** 렌즈(눈) 모양 평면: 길이 w, 폭 d */
function lensPlan(w: number, d: number, n = 28): Plan {
  const p: Plan = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const c = Math.cos(t), s = Math.sin(t);
    p.push([(w / 2) * Math.sign(c) * Math.abs(c) ** 0.8, (d / 2) * s * (0.55 + 0.45 * Math.abs(s))]);
  }
  return p;
}
/** 둥근 모서리 사각형 */
function rrectPlan(w: number, d: number, r: number, n = 5): Plan {
  const p: Plan = [];
  const cs: [number, number, number][] = [[w / 2 - r, d / 2 - r, 0], [-(w / 2 - r), d / 2 - r, 1], [-(w / 2 - r), -(d / 2 - r), 2], [w / 2 - r, -(d / 2 - r), 3]];
  for (const [cx, cz, q] of cs)
    for (let i = 0; i <= n; i++) {
      const a = ((q + i / n) * Math.PI) / 2;
      p.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
    }
  return p;
}
/** 꽃잎(물결) 평면: 반지름 R, lobes 개의 볼록한 면 */
function petalPlan(R: number, lobes: number, amp: number, n = 48): Plan {
  const p: Plan = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const r = R * (1 + amp * Math.cos(lobes * t));
    p.push([r * Math.cos(t), r * Math.sin(t)]);
  }
  return p;
}
/** 돛 모양 평면: 뒤(-z)는 곧고 앞(+z)은 볼록한 호 */
function sailPlan(w: number, d: number, n = 20): Plan {
  const p: Plan = [[-w / 2, -d * 0.35], [w / 2, -d * 0.35]];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = w / 2 - w * t;
    p.push([x, -d * 0.35 + d * Math.sin(Math.PI * t) * 0.95 + d * 0.05]);
  }
  return p;
}

/**
 * 평면을 위로 밀어 올린 초고층 몸통. taper = 꼭대기 축소 비율, slant = 지붕을 한쪽으로 깎는 정도(m)와 방향.
 * 꼭짓점마다 꼭대기 높이가 달라 비스듬한 왕관이 생기고, 꼭대기 테두리에 흰 띠를 두름.
 */
function towerBody(plan: Plan, h: number, glass: THREE.Material, rim: THREE.Material, o: { taper?: number; slant?: number; dir?: [number, number]; steps?: number; tile?: [number, number] } = {}) {
  const g = new THREE.Group();
  const steps = o.steps ?? 10;
  const taper = o.taper ?? 0;
  const [dx, dz] = o.dir ?? [1, 0];
  const proj = plan.map(([x, z]) => x * dx + z * dz);
  const pmin = Math.min(...proj), pmax = Math.max(...proj);
  const topOf = (j: number) => h - (o.slant ?? 0) * (1 - (proj[j] - pmin) / (pmax - pmin || 1));
  const tile = o.tile ?? [24, 14];
  const pos: number[] = [];
  const uv: number[] = [];
  const at = (j: number, t: number) => {
    const s = 1 - taper * t * t;
    return [plan[j][0] * s, topOf(j) * t, plan[j][1] * s];
  };
  const perim: number[] = [0];
  for (let j = 0; j < plan.length; j++) {
    const k = (j + 1) % plan.length;
    perim.push(perim[j] + Math.hypot(plan[k][0] - plan[j][0], plan[k][1] - plan[j][1]));
  }
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps, t1 = (i + 1) / steps;
    for (let j = 0; j < plan.length; j++) {
      const k = (j + 1) % plan.length;
      const a = at(j, t0), b = at(k, t0), c = at(k, t1), d = at(j, t1);
      const u0 = perim[j] / tile[0], u1 = perim[j + 1] / tile[0];
      const q = [[...a, u0, a[1] / tile[1]], [...b, u1, b[1] / tile[1]], [...c, u1, c[1] / tile[1]], [...d, u0, d[1] / tile[1]]];
      for (const n of [0, 2, 1, 0, 3, 2]) {
        pos.push(q[n][0], q[n][1], q[n][2]);
        uv.push(q[n][3], q[n][4]);
      }
    }
  }
  // 지붕: 가운데 점으로 모으는 부채꼴
  const top = plan.map((_, j) => at(j, 1));
  const cy = top.reduce((s, p) => s + p[1], 0) / top.length;
  for (let j = 0; j < top.length; j++) {
    const k = (j + 1) % top.length;
    pos.push(0, cy, 0, top[k][0], top[k][1], top[k][2], top[j][0], top[j][1], top[j][2]);
    uv.push(0, 0, 0, 0, 0, 0);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  g.add(mesh(geo, glass));
  // 꼭대기 테두리 (왕관 윤곽)
  const pts = top.map(([x, y, z]) => new THREE.Vector3(x * 1.01, y, z * 1.01));
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), plan.length * 2, 0.9, 4, true), rim));
  return { group: g, top: Math.max(...top.map((p) => p[1])) };
}

function place(o: THREE.Object3D, x: number, z: number, rotY = 0) {
  o.position.set(x, 0, z);
  o.rotation.y = rotY;
  return o;
}
function beacons(g: THREE.Group, tops: [number, number, number][]) {
  const m = new THREE.MeshBasicMaterial({ color: "#ff3b30" });
  const list = tops.map(([x, y, z]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 6), m);
    b.position.set(x, y + 2, z);
    g.add(b);
    return b;
  });
  return (t: number) => list.forEach((b) => (b.visible = t % 1.5 < 0.7));
}

/**
 * 해운대 엘시티 (2019): 랜드마크타워 411.6m(101층)와 주거타워 339m·333m. 렌즈 모양 평면의 은청색 유리 탑,
 * 흰 세로 핀, 꼭대기는 비스듬히 깎인 왕관. 바다 쪽(+z, 남)에 가장 높은 랜드마크타워, 뒤로 두 동 (배치는 사진 기준 추정).
 */
function lct(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const glass = towerGlass("#bcd3e6", "fin", night, 11);
  const glass2 = towerGlass("#c4d6e4", "fin", night, 23);
  const rim = mat(night ? "#8a96a6" : "#f5f7f9", night ? { emissive: "#cfe6ff", emissiveIntensity: 0.35 } : { metalness: 0.3 });
  const podium = mat("#dfe3e6", { roughness: 0.6 });
  g.add(box(170, 16, 80, podium, 0, 0, 0));
  g.add(box(120, 6, 50, mat("#cfd8de", { metalness: 0.3, roughness: 0.3 }), 16, 0, 10));
  const L = towerBody(lensPlan(62, 34), 411.6, glass, rim, { taper: 0.18, slant: 22, dir: [1, 0], steps: 14 });
  const A = towerBody(lensPlan(54, 30), 339, glass2, rim, { taper: 0.15, slant: 18, dir: [-1, 0], steps: 12 });
  const B = towerBody(lensPlan(54, 30), 333, glass2, rim, { taper: 0.15, slant: 18, dir: [1, 0], steps: 12 });
  g.add(place(L.group, 20, 22, 0.12), place(A.group, -55, -24, -0.18), place(B.group, 55, -30, 0.3));
  // 랜드마크타워 꼭대기 첨탑
  const spire = mesh(new THREE.CylinderGeometry(0.5, 1.6, 16, 6), rim);
  spire.position.set(20, L.top + 6, 22);
  g.add(spire);
  if (!night) return { group: g, height: L.top + 14, clear: 115 };
  const blink = beacons(g, [[20, L.top + 14, 22], [-55, A.top, -24], [55, B.top, -30]]);
  return { group: g, height: L.top + 14, clear: 115, update: (t) => { blink(t); rim.emissiveIntensity = 0.3 + 0.1 * Math.sin(t * 1.2); } };
}

/**
 * 마린시티 두산위브더제니스 (2011): 301m·282m·256m 세 동. 물결치는 꽃잎 모양 평면,
 * 층마다 흰 발코니 띠가 둘러지고 꼭대기는 흰 테두리. 세 동이 삼각형으로 섬.
 */
function zenith(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const glass = towerGlass("#9fb8cc", "band", night, 31);
  const rim = mat(night ? "#8a96a6" : "#ffffff", night ? { emissive: "#d6e8ff", emissiveIntensity: 0.35 } : {});
  g.add(box(150, 12, 120, mat("#d9dcd8", { roughness: 0.7 }), 0, 0, 0));
  const spec: [number, number, number, number][] = [[301, -38, 24, 0.2], [282, 40, 16, 1.1], [256, 0, -40, 2.1]];
  const tops: [number, number, number][] = [];
  for (const [h, x, z, r] of spec) {
    const T = towerBody(petalPlan(23, 3, 0.11), h, glass, rim, { taper: 0.06, slant: 8, dir: [Math.cos(r), Math.sin(r)], steps: 12, tile: [22, 12] });
    g.add(place(T.group, x, z, r));
    // 꼭대기 아래 흰 왕관 띠 두 줄 (평면 윤곽을 따라)
    for (const y of [h - 18, h - 26]) {
      const k = (1 - 0.06 * (y / h) ** 2) * 1.02;
      const pts = petalPlan(23, 3, 0.11).map(([px, pz]) => new THREE.Vector3(px * k, y, pz * k));
      const ring = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 48, 0.7, 4, true), rim);
      g.add(place(ring, x, z, r));
    }
    tops.push([x, T.top, z]);
  }
  if (!night) return { group: g, height: 310, clear: 95 };
  const blink = beacons(g, tops);
  return { group: g, height: 310, clear: 95, update: blink };
}

/**
 * 해운대 아이파크 (2011, 다니엘 리베스킨트): 292m 등 세 동. 바다로 부푼 돛 모양 평면, 지붕은 바다 쪽으로 비스듬히 깎임.
 */
function ipark(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const glass = towerGlass("#a8c4dc", "grid", night, 41);
  const rim = mat(night ? "#8a96a6" : "#f2f4f6", night ? { emissive: "#bcdcff", emissiveIntensity: 0.35 } : { metalness: 0.3 });
  g.add(box(190, 10, 70, mat("#d6dade", { roughness: 0.7 }), 0, 0, 0));
  const spec: [number, number, number][] = [[292, -60, 0], [272, 8, 6], [190, 70, 2]];
  const tops: [number, number, number][] = [];
  for (const [h, x, z] of spec) {
    const T = towerBody(sailPlan(56, 30), h, glass, rim, { taper: 0.05, slant: h * 0.12, dir: [0, -1], steps: 12 });
    g.add(place(T.group, x, z, 0));
    tops.push([x, T.top, z]);
  }
  if (!night) return { group: g, height: 300, clear: 100 };
  const blink = beacons(g, tops);
  return { group: g, height: 300, clear: 100, update: blink };
}

/** 부산국제금융센터 BIFC (2014): 289m 63층. 모서리를 깎은 판상형 유리 탑, 꼭대기는 앞으로 비스듬한 왕관 */
function bifc(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const glass = towerGlass("#9db3c6", "grid", night, 53);
  const rim = mat(night ? "#8a96a6" : "#eef1f4", night ? { emissive: "#b6d4ff", emissiveIntensity: 0.35 } : { metalness: 0.3 });
  g.add(box(110, 14, 80, mat("#d4d8dc", { roughness: 0.6 }), 0, 0, 10));
  const T = towerBody(rrectPlan(64, 36, 9), 289, glass, rim, { taper: 0.04, slant: 26, dir: [0, 1], steps: 12 });
  g.add(T.group);
  // 가운데 세로 홈 (짙은 유리 띠)
  const groove = mat(night ? "#2b3a4f" : "#5d7386", night ? { emissive: "#7fb0ff", emissiveIntensity: 0.25 } : { metalness: 0.5, roughness: 0.2 });
  for (const s of [1, -1]) g.add(box(4, 262, 1.2, groove, 0, 0, s * 18.3));
  if (!night) return { group: g, height: 292, clear: 55 };
  const blink = beacons(g, [[0, T.top, 0]]);
  return { group: g, height: 292, clear: 55, update: blink };
}

/** 영화의전당: 기둥 하나에 얹힌 거대한 지붕, 밤에는 지붕 밑이 빛으로 물듦 */
function bigroof(night: boolean): LandmarkModel {
  const g = new THREE.Group();
  const glass = mat(night ? "#ffe8a3" : "#8fb8d6", night ? { emissive: "#ffd166", emissiveIntensity: 0.6 } : { metalness: 0.25, roughness: 0.35 });
  const gray = mat("#ced4da");
  g.add(box(44, 26, 30, glass, 0, -24, 10));
  g.add(box(30, 34, 26, gray, 0, 26, 12));
  // 비스듬히 선 원뿔 기둥 (두레라움 빅 루프를 받치는 하나의 기둥)
  const pillar = mesh(new THREE.CylinderGeometry(9, 4, 34, 10), glass);
  pillar.position.set(-6, 17, -18);
  g.add(pillar);
  const roofTop = mat("#e9ecef");
  const roofUnder = new THREE.MeshStandardMaterial({ color: night ? "#ffffff" : "#adb5bd", emissive: night ? "#845ef7" : "#000000", emissiveIntensity: night ? 1 : 0, flatShading: true });
  // BoxGeometry 면 순서: +x, -x, +y, -y(밑면), +z, -z
  const slab = new THREE.Mesh(new THREE.BoxGeometry(120, 3, 70), [roofTop, roofTop, roofTop, roofUnder, roofTop, roofTop]);
  slab.castShadow = true;
  slab.position.set(4, 38, 0);
  slab.rotation.z = -0.06;
  g.add(slab);
  if (!night) return { group: g, height: 46, clear: 60 };
  return { group: g, height: 46, clear: 60, update: (t) => roofUnder.emissive.setHSL((0.72 + t * 0.04) % 1, 0.75, 0.5) };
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
    case "bridge":
      return gwanganBridge(night);
    case "btower":
      return busanTower(night);
    case "temple":
      return temple(night);
    case "village":
      return hillVillage(night, ["#ffd8a8", "#a5d8ff", "#ffc9c9", "#b2f2bb", "#ffec99", "#d0bfff"]);
    case "whitevillage":
      return santorini(night);
    case "parasols":
      return parasols(night);
    case "seagull":
      return seagull(night);
    case "lighthouse":
      return lighthouse(night);
    case "cablecar":
      return cablecar(night);
    case "skywalk":
      return skywalk(night);
    case "bigroof":
      return bigroof(night);
    case "lct":
      return lct(night);
    case "zenith":
      return zenith(night);
    case "ipark":
      return ipark(night);
    case "bifc":
      return bifc(night);
  }
}
