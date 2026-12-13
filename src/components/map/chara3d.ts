import * as THREE from "three";
import type { AnimalSpec, CharDef, PersonSpec } from "@/lib/charas";
import { animalEyeTexture, faceShell, faceTexture } from "./facePaint";

/**
 * 지도 위 작은 캐릭터 (사람 약 3등신, 키 약 1.45 / 동물 키 약 0.8).
 * 앞쪽 = +z, 발바닥 = y 0.
 * update(t, moving): moving 0 = 서 있기, 1 = 보통 걸음, 1보다 크면 그만큼 빠른 종종걸음.
 * 걸을 땐 무릎을 굽히며 걷고 골목을 두리번두리번, 서 있을 땐 숨쉬며 주변을 살펴봄.
 */
export interface CharaModel {
  group: THREE.Group;
  height: number;
  update: (t: number, moving: number) => void;
  hop: () => void;
}

// ───────── 작은 도구

const mat = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.78, ...extra });

function mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  return o;
}
const sph = (r: number, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
/** 늘린 공 (반지름 1 공을 sx,sy,sz 로) */
function blob(m: THREE.Material, sx: number, sy: number, sz: number, x = 0, y = 0, z = 0) {
  const o = mesh(sph(1, 16, 12), m, x, y, z);
  o.scale.set(sx, sy, sz);
  return o;
}
/** 위쪽 끝이 축인 팔·다리 마디: 길이 len, 반지름 r */
function seg(r: number, len: number, m: THREE.Material) {
  const pivot = new THREE.Group();
  const g = new THREE.CapsuleGeometry(r, Math.max(0.001, len - r * 2), 4, 10);
  g.translate(0, -len / 2, 0);
  pivot.add(mesh(g, m));
  return pivot;
}
/** 위는 둥글고 아래 끝이 뾰족한 물방울 (머리 다발). 위쪽 끝이 원점, 아래로 len. */
const dropCache = new Map<string, THREE.BufferGeometry>();
function teardrop(wid: number, len: number, depth: number) {
  const key = `${wid.toFixed(3)}|${len.toFixed(3)}|${depth.toFixed(3)}`;
  const hit = dropCache.get(key);
  if (hit) return hit.clone();
  const g = new THREE.SphereGeometry(1, 14, 12);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const k = y < 0 ? Math.max(0.04, 1 + y * 0.96) : 1; // 아래로 갈수록 가늘게
    const bend = y < 0 ? y * y * 0.25 : 0; // 끝이 살짝 바깥으로
    p.setXYZ(i, p.getX(i) * wid * k, (y - 1) * len * 0.5, p.getZ(i) * depth * k + bend * depth * 2);
  }
  g.computeVertexNormals();
  dropCache.set(key, g);
  return g.clone();
}
const surfZ = (x: number, y: number, r: number) => Math.sqrt(Math.max(0, r * r - x * x - y * y));
/**
 * 갸름한 얼굴: 공 모양 얼굴의 아래쪽을 점점 좁히고 턱을 살짝 내려 턱선을 만듦.
 * amount 0 = 동그란 얼굴, 0.45 정도면 V자에 가까운 턱.
 */
function slimFace(g: THREE.BufferGeometry, r: number, amount: number) {
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const yn = y / r;
    if (yn >= -0.05) continue;
    const t = Math.min(1, (-0.05 - yn) / 0.95);
    const k = 1 - amount * Math.pow(t, 1.3);
    const front = z > 0 ? 1 : 0.6; // 뒤통수는 덜 좁힘
    p.setXYZ(i, x * k, y * (1 + amount * 0.12 * t), z * (1 - amount * 0.25 * front * Math.pow(t, 1.7)));
  }
  g.computeVertexNormals();
  return g;
}
const smooth = (cur: number, goal: number, k: number) => cur + (goal - cur) * Math.min(1, k);
const shadowBlob = (r: number) => {
  const b = new THREE.Mesh(
    new THREE.CircleGeometry(r, 24),
    new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.2, depthWrite: false }),
  );
  b.rotation.x = -Math.PI / 2;
  b.position.y = 0.01;
  return b;
};

/** 복슬복슬한 털: 부드러운 윤기(sheen)가 도는 재질 */
const furMat = (color: string) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.92, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.55) });

/** 털 뭉치: 끝이 뾰족한 다발 n개를 부채꼴로 (각도 a0~a1, z축 회전) */
function tufts(parent: THREE.Object3D, m: THREE.Material, n: number, x: number, y: number, z: number, a0: number, a1: number, len: number, wid: number, ry = 0) {
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? 0.5 : i / (n - 1);
    const d = mesh(teardrop(wid, len * (0.85 + 0.3 * Math.sin(k * Math.PI)), wid * 0.7), m, x, y, z);
    d.rotation.set(0, ry, a0 + (a1 - a0) * k, "YXZ");
    d.castShadow = false;
    parent.add(d);
  }
}

/** 큰 동그란 눈 (그림 원판). 머리 가운데(c)에서 바깥을 보게 붙임. 깜빡일 땐 세로로 납작하게. */
function eyeDisc(iris: string, r: number, pos: THREE.Vector3, center: THREE.Vector3, ring?: string) {
  const g = new THREE.Group();
  g.position.copy(pos);
  g.lookAt(pos.clone().sub(center).add(pos));
  if (ring) {
    // 털이 까만 동물은 눈가를 밝게 둘러 눈이 또렷하게
    const rg = new THREE.Mesh(new THREE.CircleGeometry(r * 1.2, 28), new THREE.MeshBasicMaterial({ color: ring, polygonOffset: true, polygonOffsetFactor: -1 }));
    rg.position.z = -0.001;
    g.add(rg);
  }
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(r, 28),
    new THREE.MeshBasicMaterial({ map: animalEyeTexture(iris), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
  g.add(disc);
  return g;
}

/** ω 모양 입 (작은 반원 두 개) */
function omegaMouth(m: THREE.Material, w: number, x: number, y: number, z: number, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  for (const sx of [-1, 1]) {
    const a = mesh(new THREE.TorusGeometry(w, w * 0.24, 6, 14, Math.PI), m, sx * w, 0, 0);
    a.rotation.z = Math.PI;
    a.castShadow = false;
    g.add(a);
  }
  return g;
}

/** 두리번두리번: 몇 초마다 새로 볼 곳을 정함 */
function makeLooker(walkYaw: number, idleYaw: number) {
  let next = 0;
  let goalYaw = 0, goalPitch = 0, goalTilt = 0;
  return (t: number, w: number) => {
    if (t > next) {
      const r = Math.random();
      if (w > 0.5) {
        // 걸을 땐 앞을 보다가 가끔 골목 양옆을 기웃
        next = t + 0.9 + Math.random() * 1.8;
        goalYaw = r < 0.4 ? 0 : (Math.random() < 0.5 ? -1 : 1) * walkYaw * (0.5 + Math.random() * 0.5);
        goalPitch = Math.random() < 0.25 ? -0.22 : Math.random() * 0.08;
        goalTilt = goalYaw * -0.15;
      } else {
        // 서 있을 땐 천천히 둘러보거나 올려다봄
        next = t + 1.2 + Math.random() * 2.2;
        goalYaw = r < 0.25 ? 0 : (Math.random() * 2 - 1) * idleYaw;
        goalPitch = Math.random() < 0.3 ? -0.32 : Math.random() < 0.2 ? 0.18 : 0;
        goalTilt = Math.random() < 0.3 ? (Math.random() < 0.5 ? -1 : 1) * 0.16 : 0;
      }
    }
    return { yaw: goalYaw, pitch: goalPitch, tilt: goalTilt };
  };
}

export function buildChara(def: CharDef): CharaModel {
  return def.spec.kind === "person" ? buildPerson(def.spec) : def.spec.kind === "magpie" ? buildBird(def.spec) : buildQuad(def.spec);
}

// ───────────────────────── 사람

function buildPerson(p: PersonSpec): CharaModel {
  const root = new THREE.Group();
  const body = new THREE.Group(); // 위아래로 통통
  root.add(body, shadowBlob(0.3));

  // 피부: 살짝 스스로 빛나게 해 그늘진 쪽도 따뜻하고 말랑해 보이게 (나무 인형 느낌 줄임)
  const skin = mat(p.skin, { roughness: 0.62, emissive: new THREE.Color(p.skin).multiplyScalar(0.16) });
  const hairM = mat(p.hair, { roughness: 0.6 });
  const topM = mat(p.topColor);
  const top2 = mat(p.top2 ?? "#ffffff");
  const botM = mat(p.bottomColor);
  const shoeM = mat(p.shoes, { roughness: 0.6 });

  const skirtish = p.bottom === "chima" || p.bottom === "skirt" || p.bottom === "pinafore" || p.bottom === "longskirt";
  const longCoat = p.top === "durumagi" || p.top === "raincoat" || p.top === "coat";
  const HIP = 0.55;

  // ── 다리 (허벅지 → 무릎 → 정강이 → 신발)
  const thighM = p.bottom === "shorts" || p.bottom === "pants" || p.bottom === "overalls" || p.bottom === "chima" ? botM : skin;
  const shinM = p.bottom === "pants" || p.bottom === "overalls" || p.bottom === "chima" ? botM : p.bottom === "longskirt" ? mat("#efe7da") : skin;
  const legs = [-1, 1].map((sx) => {
    const hip = seg(0.062, 0.27, thighM);
    hip.position.set(sx * 0.085, HIP, 0);
    const knee = seg(0.054, 0.25, shinM);
    knee.position.y = -0.26;
    hip.add(knee);
    const shoe = blob(shoeM, 0.068, 0.055, 0.1, 0, -0.245, 0.03);
    knee.add(shoe);
    if (p.bottom === "shorts" || skirtish) {
      // 양말
      knee.add(mesh(new THREE.CylinderGeometry(0.057, 0.057, 0.06, 12), mat("#f6f1e6"), 0, -0.2, 0));
    }
    body.add(hip);
    return { hip, knee };
  });

  // ── 몸통 (허리에서 비틀고 숙임)
  const torso = new THREE.Group();
  torso.position.y = HIP;
  body.add(torso);
  const chest = mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.38, 20), topM, 0, 0.19, 0);
  torso.add(chest);
  // 엉덩이
  torso.add(blob(p.bottom === "shorts" || p.bottom === "pants" || p.bottom === "overalls" ? botM : topM, 0.17, 0.08, 0.15, 0, 0.0, 0));

  const flare = (m: THREE.Material, yTop: number, yBot: number, rTop: number, rBot: number) => {
    const h = yTop - yBot;
    const c = mesh(new THREE.CylinderGeometry(rTop, rBot, h, 24, 1, true), m, 0, (yTop + yBot) / 2 - HIP, 0);
    (c.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    torso.add(c);
    return c;
  };
  if (p.bottom === "chima") flare(botM, HIP + 0.3, 0.07, 0.155, 0.29);
  if (p.bottom === "skirt") flare(botM, HIP + 0.03, 0.27, 0.17, 0.25);
  if (p.bottom === "longskirt") flare(botM, HIP + 0.05, 0.11, 0.165, 0.27);
  if (p.bottom === "pinafore") {
    flare(botM, HIP + 0.04, 0.25, 0.172, 0.26);
    const bib = mesh(new THREE.BoxGeometry(0.17, 0.17, 0.03), botM, 0, 0.17, 0.165);
    torso.add(bib);
    for (const sx of [-1, 1]) torso.add(mesh(new THREE.BoxGeometry(0.035, 0.02, 0.33), botM, sx * 0.07, 0.37, 0));
  }
  if (p.bottom === "overalls") {
    torso.add(mesh(new THREE.CylinderGeometry(0.172, 0.172, 0.16, 20), botM, 0, 0.07, 0));
    torso.add(mesh(new THREE.BoxGeometry(0.17, 0.16, 0.03), botM, 0, 0.2, 0.162));
    for (const sx of [-1, 1]) {
      torso.add(mesh(new THREE.BoxGeometry(0.035, 0.02, 0.34), botM, sx * 0.07, 0.37, 0));
      torso.add(mesh(sph(0.016, 8, 6), mat("#e8c45a", { metalness: 0.4 }), sx * 0.06, 0.26, 0.18));
    }
  }

  // 윗옷 장식
  if (longCoat) {
    const yBot = p.top === "durumagi" ? 0.12 : p.top === "raincoat" ? 0.3 : 0.33;
    flare(topM, HIP + 0.02, yBot, 0.172, p.top === "durumagi" ? 0.27 : 0.24);
  }
  if (p.top === "jeogori" || p.top === "durumagi") {
    // 흰 동정(깃) + 고름
    const collar = mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 20, Math.PI * 1.1), mat("#fbf8f0"), 0, 0.37, 0.07);
    collar.rotation.set(Math.PI / 2 + 0.5, 0, Math.PI * 0.95);
    torso.add(collar);
    const rib = p.top === "jeogori" ? mat(p.top2 ?? "#d9485f") : mat("#3c5a8a");
    const r1 = mesh(new THREE.BoxGeometry(0.035, 0.17, 0.012), rib, 0.04, 0.2, 0.172);
    r1.rotation.z = 0.15;
    const r2 = mesh(new THREE.BoxGeometry(0.03, 0.13, 0.012), rib, 0.07, 0.21, 0.168);
    r2.rotation.z = -0.25;
    torso.add(r1, r2, blob(rib, 0.03, 0.025, 0.02, 0.05, 0.29, 0.168));
    if (p.top === "jeogori") torso.add(mesh(new THREE.CylinderGeometry(0.156, 0.156, 0.03, 20), mat("#fbf8f0"), 0, 0.3, 0)); // 저고리 끝동 선
  }
  if (p.top === "raincoat" || p.top === "hoodie") {
    const hood = blob(p.top === "hoodie" ? top2 : topM, 0.16, 0.12, 0.09, 0, 0.36, -0.13);
    torso.add(hood);
    if (p.top === "hoodie") {
      torso.add(blob(topM, 0.16, 0.11, 0.08, 0, 0.36, -0.14));
      for (const sx of [-1, 1]) torso.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 4), top2, sx * 0.035, 0.3, 0.16));
      torso.add(mesh(new THREE.BoxGeometry(0.16, 0.07, 0.02), mat(p.topColor, { roughness: 0.9 }), 0, 0.08, 0.17));
    }
  }
  if (p.top === "raincoat" || p.top === "coat" || p.top === "cardigan") {
    if (p.top === "cardigan") torso.add(mesh(new THREE.BoxGeometry(0.06, 0.36, 0.02), top2, 0, 0.2, 0.158));
    for (let i = 0; i < 3; i++) torso.add(mesh(sph(0.014, 8, 6), mat(p.top === "raincoat" ? "#fbf6ec" : "#5b3a26"), 0.012, 0.3 - i * 0.1, 0.17));
  }
  if (p.top === "stripe") {
    for (let i = 0; i < 4; i++) {
      const rr = 0.152 + i * 0.0045;
      const ring = mesh(new THREE.TorusGeometry(rr, 0.011, 6, 24), top2, 0, 0.33 - i * 0.075, 0);
      ring.rotation.x = Math.PI / 2;
      torso.add(ring);
    }
  }
  if (p.top === "shirt" || p.top === "explorer" || p.top === "blouse") {
    for (const sx of [-1, 1]) {
      const c = mesh(new THREE.BoxGeometry(0.07, 0.015, 0.06), p.top === "explorer" ? topM : mat("#ffffff"), sx * 0.045, 0.375, 0.12);
      c.rotation.set(-0.5, sx * 0.4, sx * 0.3);
      torso.add(c);
    }
    if (p.top === "explorer") for (const sx of [-1, 1]) torso.add(mesh(new THREE.BoxGeometry(0.06, 0.06, 0.015), mat("#b39c66"), sx * 0.075, 0.25, 0.163));
  }

  // ── 팔 (어깨 → 팔꿈치 → 손)
  const sleeveM = topM;
  const arms = [-1, 1].map((sx) => {
    const sh = seg(0.05, 0.2, sleeveM);
    sh.position.set(sx * 0.19, 0.34, 0);
    sh.rotation.z = sx * 0.12;
    const el = seg(0.045, 0.18, p.top === "shirt" ? mat("#fbf6ec") : sleeveM);
    el.position.y = -0.19;
    sh.add(el);
    const hand = mesh(sph(0.05, 12, 10), skin, 0, -0.19, 0);
    el.add(hand);
    torso.add(sh);
    return { sh, el, hand };
  });

  // ── 머리
  const neck = new THREE.Group(); // 목: 고개 돌리기
  neck.position.y = 0.4;
  torso.add(neck);
  neck.add(mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.08, 10), skin, 0, 0.02, 0));
  const head = new THREE.Group();
  head.position.y = 0.03;
  neck.add(head);
  const R = 0.235, HC = 0.235; // 얼굴 반지름, 얼굴 가운데 높이
  const slim = Math.max(0.3, Math.min(0.5, 0.38 + (1 - (p.face.chin ?? 1)) * 1.0));
  const face = mesh(slimFace(sph(R, 36, 28), R, slim), skin, 0, HC, 0);
  const fw = (p.face.faceW ?? 1) * 0.95;
  face.scale.set(0.97 * fw, 1.0, 0.96);
  head.add(face);
  // 턱: 아래로 갈수록 갸름하게 (애니풍 얼굴선)
  for (const sx of [-1, 1]) head.add(blob(skin, 0.026, 0.04, 0.02, sx * R * 0.95 * fw, HC - 0.025, -0.01));

  // 얼굴 그림 (눈·눈썹·코·입·홍조): 텍스처로 그려 얼굴 앞에 붙임
  const faceOpts = { eye: p.eyes ?? "#6b3f2a", brow: p.hair, skin: p.skin, girl: p.girl ?? false, style: p.face };
  const faceMat = new THREE.MeshBasicMaterial({
    map: faceTexture("open", faceOpts),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const decal = new THREE.Mesh(slimFace(faceShell(R * 1.004, 0.207), R * 1.004, slim), faceMat);
  decal.renderOrder = 2;
  face.add(decal);
  const EYE_Y = HC - 0.021, EYE_X = 0.085;

  // ── 머리카락: 끝이 뾰족한 머리 다발(lock)을 얹어 애니풍 결을 냄
  const HR = R * 1.08;
  const shortCap = p.hairStyle === "boyShort" || p.hairStyle === "topknot" || p.hairStyle === "neat";
  const cap = mesh(new THREE.SphereGeometry(HR, 32, 20, 0, Math.PI * 2, 0, Math.PI * (shortCap ? 0.52 : 0.58)), hairM, 0, HC + 0.004, -0.012);
  cap.rotation.x = -0.45;
  head.add(cap);
  /** a: 머리 둘레 각도(0 = 정면), len·wid: 다발 길이·폭, y0: 시작 높이, curl: 옆으로 휨, out: 바깥으로 뜸 */
  const lock = (a: number, len: number, wid: number, y0 = HC + 0.17, curl = 0, out = -0.32, rr = HR * 0.94) => {
    const m = mesh(teardrop(wid, len, wid * 0.5), hairM, Math.sin(a) * rr, y0, Math.cos(a) * rr - 0.012);
    m.rotation.set(out, a, curl, "YXZ");
    head.add(m);
    return m;
  };
  /** 앞머리: n개 다발을 이마에 고르게 (가운데가 조금 짧게) */
  const tightHat = p.hat === "cap" || p.hat === "beanie";
  const fringe = (n: number, span: number, len: number, wid: number, sweep = 0) => {
    for (let i = 0; i < n; i++) {
      const k = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
      const a = k * span;
      const l = len * (0.85 + Math.abs(k) * 0.3) * (i % 2 ? 0.88 : 1) * (tightHat ? 0.75 : 1);
      lock(a, l * 1.45, wid * 1.3, tightHat ? HC + 0.13 : HC + 0.2, -k * 0.22 + sweep, -0.24, HR * 0.97);
    }
  };
  /** 얼굴 옆 머리 (볼을 감싸는 긴 다발) */
  const sideLocks = (len: number, wid = 0.05) => {
    for (const sx of [-1, 1]) {
      lock(sx * 1.2, len, wid, HC + 0.13, sx * 0.1, -0.12);
      lock(sx * 1.55, len * 0.92, wid, HC + 0.12, sx * 0.05, -0.08);
    }
  };
  /** 뒷머리 (둘레를 덮는 껍질 + 끝을 뾰족한 다발로) */
  const backHair = (len: number, rTop: number, rBot: number, tips: number, tipLen: number) => {
    const open = 0.9;
    const g = new THREE.CylinderGeometry(rTop, rBot, len, 28, 1, true, Math.PI * (open / 2), Math.PI * (2 - open));
    g.translate(0, 0, 0);
    const m = mesh(g, hairM, 0, HC + 0.05 - len / 2, -0.02);
    (m.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    head.add(m);
    for (let i = 0; i < tips; i++) {
      const a = Math.PI * (open / 2 + 0.06) + (i / (tips - 1)) * Math.PI * (2 - open - 0.12);
      lock(a, tipLen * (i % 2 ? 0.8 : 1), 0.055, HC + 0.05 - len + 0.04, 0, 0.1, rBot * 0.98);
    }
  };
  let tail: THREE.Group | undefined; // 흔들리는 머리(포니테일·땋은 머리)
  const swingers: THREE.Group[] = [];
  switch (p.hairStyle) {
    case "bob":
      fringe(7, 0.85, 0.12, 0.05);
      sideLocks(0.2);
      backHair(0.2, HR * 0.99, HR * 1.04, 9, 0.08);
      break;
    case "bangbob":
      fringe(9, 0.9, 0.11, 0.045); // 일자 앞머리
      sideLocks(0.25, 0.045);
      backHair(0.25, HR * 0.99, HR * 1.0, 9, 0.06);
      break;
    case "long":
      fringe(7, 0.8, 0.13, 0.05, 0);
      sideLocks(0.33);
      backHair(0.42, HR * 0.99, HR * 0.86, 9, 0.12);
      break;
    case "braids":
      fringe(7, 0.8, 0.12, 0.05);
      sideLocks(0.15, 0.04);
      for (const sx of [-1, 1]) {
        const br = new THREE.Group();
        br.position.set(sx * 0.17, HC - 0.12, -0.1);
        for (let i = 0; i < 5; i++) {
          const k = blob(hairM, 0.042 - i * 0.003, 0.048, 0.042 - i * 0.003, (i % 2 ? 0.006 : -0.006) * sx, -i * 0.062, 0);
          k.rotation.z = i % 2 ? 0.4 : -0.4;
          br.add(k);
        }
        br.add(blob(mat(p.top2 ?? "#d9485f"), 0.04, 0.02, 0.03, 0, -0.31, 0));
        lock(sx * 2.6, 0.12, 0.05, HC + 0.02, 0, 0.2);
        head.add(br);
        swingers.push(br);
      }
      break;
    case "pony": {
      fringe(7, 0.82, 0.13, 0.05);
      sideLocks(0.17, 0.042);
      tail = new THREE.Group();
      tail.position.set(0, HC + 0.12, -HR * 0.92);
      tail.add(blob(mat("#c8473b"), 0.04, 0.03, 0.03, 0, 0, 0));
      for (const [x, l, w2] of [[0, 0.36, 0.075], [-0.03, 0.3, 0.05], [0.03, 0.31, 0.05]] as const) {
        const tg = new THREE.ConeGeometry(w2, l, 10);
        tg.rotateX(Math.PI);
        tg.translate(0, -l / 2, 0);
        const tm = mesh(tg, hairM, x, 0, -0.03);
        tm.scale.z = 0.7;
        tm.rotation.z = x * 3;
        tail.add(tm);
      }
      tail.rotation.x = 0.35;
      head.add(tail);
      break;
    }
    case "boyShort":
      fringe(6, 0.7, 0.09, 0.045);
      for (const sx of [-1, 1]) lock(sx * 1.35, 0.1, 0.045, HC + 0.11, sx * 0.1, -0.1);
      backHair(0.12, HR * 0.97, HR * 0.93, 7, 0.06);
      break;
    case "boyMessy":
      fringe(7, 0.8, 0.11, 0.05);
      for (const sx of [-1, 1]) lock(sx * 1.35, 0.12, 0.05, HC + 0.12, sx * 0.15, -0.15);
      backHair(0.14, HR * 0.98, HR * 0.95, 8, 0.07);
      for (const [a, c] of [[0.3, -0.5], [-0.4, 0.5], [3.0, 0.3]] as const) {
        const tuft = mesh(new THREE.ConeGeometry(0.035, 0.12, 6), hairM, Math.sin(a) * 0.12, HC + HR + 0.01, Math.cos(a) * 0.12 - 0.05);
        tuft.rotation.set(Math.cos(a) * -0.6, 0, c);
        head.add(tuft);
      }
      break;
    case "topknot":
      // 가르마를 타서 양옆으로 넘긴 앞머리 + 상투
      for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) lock(sx * (0.15 + i * 0.28), 0.1 - i * 0.012, 0.055, HC + 0.19, sx * (0.6 - i * 0.1), -0.42);
      for (const sx of [-1, 1]) lock(sx * 1.4, 0.1, 0.045, HC + 0.11, sx * 0.1, -0.1);
      head.add(blob(hairM, 0.06, 0.07, 0.06, 0, HC + HR + 0.03, -0.02));
      break;
    case "curly":
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 * 2.6;
        const ring = Math.floor(i / 9);
        const phi = 0.25 + ring * 0.42;
        head.add(mesh(sph(0.062, 10, 8), hairM, Math.sin(phi) * Math.sin(a) * HR, HC + Math.cos(phi) * HR * 0.95 + 0.01, Math.sin(phi) * Math.cos(a) * HR - (Math.cos(a) > 0.6 ? 0.03 : 0)));
      }
      for (let i = 0; i < 5; i++) {
        const a = (i / 4 - 0.5) * 1.3;
        const c = mesh(sph(0.05, 10, 8), hairM, Math.sin(a) * HR * 0.9, HC + 0.16 - Math.abs(a) * 0.03, Math.cos(a) * HR * 0.86);
        c.scale.set(1, 0.85, 0.7);
        head.add(c);
      }
      break;
    case "neat":
      // 한쪽으로 넘긴 앞머리
      for (let i = 0; i < 6; i++) lock(-0.75 + i * 0.3, 0.12 - i * 0.008, 0.055, HC + 0.19, 0.55, -0.42);
      for (const sx of [-1, 1]) lock(sx * 1.38, 0.1, 0.045, HC + 0.11, sx * 0.1, -0.1);
      backHair(0.12, HR * 0.97, HR * 0.93, 7, 0.05);
      break;
  }

  // ── 모자
  const hatM = mat(p.hatColor ?? "#9a3b3b");
  if (p.hat === "straw") {
    const hat = new THREE.Group();
    hat.position.set(0, HC + 0.16, -0.02);
    hat.rotation.x = -0.18;
    const straw = mat("#ecd08c", { roughness: 0.95 });
    hat.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.015, 32), straw), mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.12, 24), straw, 0, 0.06, 0));
    hat.add(mesh(new THREE.CylinderGeometry(0.203, 0.203, 0.035, 24), hatM, 0, 0.02, 0));
    head.add(hat);
  } else if (p.hat === "beret") {
    const b = blob(hatM, 0.26, 0.08, 0.25, 0.03, HC + 0.19, -0.01);
    b.rotation.z = -0.2;
    head.add(b, mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.04, 6), hatM, 0.04, HC + 0.28, -0.01));
  } else if (p.hat === "beanie") {
    head.add(mesh(new THREE.SphereGeometry(HR * 1.05, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), hatM, 0, HC + 0.04, -0.01));
    const band = mesh(new THREE.TorusGeometry(HR * 1.04, 0.035, 8, 28), mat("#f4efe3"), 0, HC + 0.05, -0.01);
    band.rotation.x = Math.PI / 2;
    head.add(band, mesh(sph(0.055, 12, 10), mat("#f4efe3"), 0, HC + HR + 0.09, -0.01));
  } else if (p.hat === "gat") {
    const g = mat("#191716", { transparent: true, opacity: 0.88, roughness: 0.4 });
    head.add(mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.012, 32), g, 0, HC + 0.17, 0));
    head.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.17, 20), g, 0, HC + 0.26, 0));
    const strap = mesh(new THREE.TorusGeometry(0.24, 0.007, 4, 24, Math.PI), mat("#191716"), 0, HC + 0.02, 0.02);
    strap.rotation.z = Math.PI;
    head.add(strap);
  } else if (p.hat === "cap") {
    head.add(mesh(new THREE.SphereGeometry(HR * 1.04, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hatM, 0, HC + 0.05, -0.01));
    const brim = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.015, 20, 1, false, -Math.PI / 2, Math.PI), hatM, 0, HC + 0.06, HR * 0.85);
    brim.rotation.x = 0.12;
    head.add(brim);
  }

  // ── 소품
  const propM = mat(p.propColor ?? "#8a6a4e");
  const [armL, armR] = arms;
  let heldL = false;
  for (const pr of p.props) {
    if (pr === "backpack") {
      const bp = mesh(new THREE.BoxGeometry(0.26, 0.26, 0.12), propM, 0, 0.2, -0.21);
      bp.add(mesh(new THREE.BoxGeometry(0.18, 0.09, 0.04), mat(p.propColor ?? "#8a6a4e", { roughness: 0.95 }), 0, -0.06, -0.07));
      torso.add(bp);
      for (const sx of [-1, 1]) {
        const st = mesh(new THREE.TorusGeometry(0.11, 0.012, 4, 14, Math.PI), propM, sx * 0.08, 0.3, -0.04);
        st.rotation.y = Math.PI / 2;
        torso.add(st);
      }
    } else if (pr === "basket") {
      const b = new THREE.Group();
      b.position.set(0, -0.26, 0.03);
      const wicker = mat("#c08a4a", { roughness: 0.95 });
      b.add(mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.08, 14), wicker));
      const h = mesh(new THREE.TorusGeometry(0.08, 0.008, 4, 14, Math.PI), wicker, 0, 0.04, 0);
      b.add(h, blob(mat("#e3b071"), 0.05, 0.03, 0.04, -0.02, 0.05, 0), mesh(sph(0.03), mat("#d9604c"), 0.04, 0.05, 0.01));
      armL.el.add(b);
      heldL = true;
    } else if (pr === "camera") {
      const cam = mesh(new THREE.BoxGeometry(0.12, 0.075, 0.055), mat("#2f2c2a"), 0, 0.2, 0.19);
      cam.add(mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.04, 12), mat("#9fb8c9", { metalness: 0.4, roughness: 0.25 }), 0, 0, 0.04));
      (cam.children[0] as THREE.Mesh).rotation.x = Math.PI / 2;
      cam.add(mesh(new THREE.BoxGeometry(0.03, 0.02, 0.02), mat("#c9c2b6"), -0.035, 0.045, 0));
      const strap = mesh(new THREE.TorusGeometry(0.15, 0.007, 4, 20, Math.PI), mat("#5b3a26"), 0, 0.25, 0.04);
      strap.rotation.x = -0.35;
      torso.add(cam, strap);
    } else if (pr === "sketch") {
      const sk = mesh(new THREE.BoxGeometry(0.02, 0.2, 0.15), mat("#3c5a8a"), 0.03, -0.2, 0.02);
      sk.add(mesh(new THREE.BoxGeometry(0.022, 0.18, 0.13), mat("#fbf8f0"), 0.003, 0, 0));
      armL.el.add(sk);
      heldL = true;
    } else if (pr === "satchel") {
      torso.add(mesh(new THREE.BoxGeometry(0.06, 0.14, 0.17), propM, 0.19, 0.02, 0.02));
      const strap = mesh(new THREE.TorusGeometry(0.21, 0.01, 4, 24), propM, 0.02, 0.2, 0);
      strap.rotation.set(0, Math.PI / 2, 0.75);
      strap.scale.set(1, 1, 0.8);
      torso.add(strap);
    } else if (pr === "scarf") {
      const sc = mat(p.propColor ?? "#c8473b", { roughness: 0.95 });
      const ring = mesh(new THREE.TorusGeometry(0.085, 0.04, 8, 18), sc, 0, 0.39, 0);
      ring.rotation.x = Math.PI / 2;
      const end = mesh(new THREE.BoxGeometry(0.06, 0.16, 0.03), sc, 0.06, 0.3, 0.14);
      end.rotation.z = 0.15;
      torso.add(ring, end);
    } else if (pr === "glasses") {
      const fm = mat("#3a2a22", { roughness: 0.4 });
      for (const sx of [-1, 1]) {
        const x = sx * EYE_X, z = surfZ(x, EYE_Y - HC, R) * 0.96 + 0.03;
        const ring = mesh(new THREE.TorusGeometry(0.05, 0.006, 6, 20), fm, x, EYE_Y, z);
        ring.castShadow = false;
        head.add(ring);
      }
      head.add(mesh(new THREE.BoxGeometry(0.06, 0.008, 0.008), fm, 0, EYE_Y + 0.012, surfZ(0, EYE_Y - HC, R) + 0.03));
    } else if (pr === "map") {
      const m = mesh(new THREE.BoxGeometry(0.16, 0.11, 0.01), mat("#efe2c0"), 0, -0.22, 0.06);
      m.add(mesh(new THREE.BoxGeometry(0.08, 0.004, 0.012), mat("#d9604c"), 0.02, 0.01, 0));
      m.rotation.set(-0.9, 0, 0.1);
      armR.el.add(m);
    } else if (pr === "bundle") {
      const bm = mat(p.propColor ?? "#5e8fc4", { roughness: 0.95 });
      const b = blob(bm, 0.075, 0.065, 0.075, 0, -0.27, 0.03);
      b.add(blob(bm, 0.5, 0.45, 0.4, 0, 1.1, 0));
      armL.el.add(b);
      heldL = true;
    }
  }

  // ── 움직임
  let last = -1;
  let phase = 0;
  let hopT = -10;
  let blinkAt = 1.5;
  const look = makeLooker(0.55, 0.75);
  let yaw = 0, pitch = 0, tilt = 0;
  let faceMode = "open";
  let smileAt = 3 + Math.random() * 4; // 가끔 혼자 배시시 웃음 (골목 구경이 즐거워서)
  return {
    group: root,
    height: 1.55,
    hop: () => {
      hopT = performance.now() / 1000;
    },
    update: (t, moving) => {
      const dt = last < 0 ? 0.016 : Math.min(0.1, Math.max(0, t - last));
      last = t;
      const w = Math.max(0, Math.min(1, moving));
      const fast = Math.max(0, Math.min(1.4, moving - 1)); // 빨리 갈수록 걸음이 잦고 커짐
      phase += dt * 7.2 * (1 + fast * 0.45) * (w > 0.02 ? 1 : 0);
      if (w <= 0.02) phase = smooth(phase, Math.round(phase / Math.PI) * Math.PI, dt * 4); // 멈추면 다리 모으기
      const s = Math.sin(phase), c = Math.cos(phase);

      // 다리: 앞으로 뻗고, 뒤로 넘기며 무릎을 굽힘
      legs.forEach((lg, i) => {
        const ss = i === 0 ? s : -s, cc = i === 0 ? c : -c;
        lg.hip.rotation.x = -ss * (0.55 + fast * 0.12) * w;
        lg.knee.rotation.x = (Math.max(0, cc) * 0.95 + 0.08) * w;
      });
      // 팔: 다리와 반대로
      const hopDt = performance.now() / 1000 - hopT;
      const hopK = hopDt < 0.55 ? Math.sin((hopDt / 0.55) * Math.PI) : 0;
      arms.forEach((a, i) => {
        const ss = i === 0 ? s : -s;
        const holding = i === 0 && heldL;
        a.sh.rotation.x = ss * (holding ? 0.18 : 0.5) * w - hopK * 1.2;
        a.el.rotation.x = -(0.25 + (holding ? 0.5 : 0) + Math.max(0, -ss) * 0.3) * (holding ? 1 : w);
        a.sh.rotation.z = (i === 0 ? -1 : 1) * (0.12 + hopK * 0.5 + (1 - w) * 0.02 * Math.sin(t * 2));
      });
      // 몸: 한 걸음에 두 번 오르내리고, 허리를 살짝 비틀며 앞으로 숙임
      const breathe = Math.sin(t * 2.1);
      body.position.y = (1 + Math.cos(phase * 2)) * 0.5 * 0.035 * w + hopK * 0.28;
      body.position.x = Math.sin(t * 0.9) * 0.008 * (1 - w); // 서 있을 땐 무게 옮기기
      torso.rotation.y = s * 0.1 * w;
      torso.rotation.x = 0.07 * w;
      torso.rotation.z = Math.sin(t * 0.9) * 0.025 * (1 - w);
      chest.scale.set(1 + breathe * 0.012, 1, 1 + breathe * 0.012);

      // 두리번두리번
      const g = look(t, w);
      const k = dt * (w > 0.5 ? 3.2 : 2.2);
      yaw = smooth(yaw, g.yaw, k);
      pitch = smooth(pitch, g.pitch, k);
      tilt = smooth(tilt, g.tilt, k);
      neck.rotation.set(pitch - torso.rotation.x * 0.8 + Math.cos(phase * 2) * 0.03 * w, yaw - torso.rotation.y, tilt);
      torso.rotation.y += yaw * 0.15;
      // 얼굴: 깜빡, 올려다볼 땐 "오?" 하는 궁금한 얼굴
      if (t > blinkAt) blinkAt = t + 2.2 + Math.random() * 3;
      if (t > smileAt) smileAt = t + 5 + Math.random() * 7;
      const smiling = smileAt - t > 5 - 1.4 && smileAt - t < 5; // 웃음이 1.4초쯤 이어짐
      const mode = hopK > 0.2 ? "happy" : blinkAt - t < 0.12 ? "blink" : pitch < -0.18 ? "curious" : smiling ? "happy" : "open";
      if (mode !== faceMode) {
        faceMode = mode;
        faceMat.map = faceTexture(mode, faceOpts);
      }

      // 머리카락 찰랑
      if (tail) {
        tail.rotation.x = 0.35 + Math.cos(phase * 2) * 0.12 * w - pitch * 0.5;
        tail.rotation.z = Math.sin(phase) * 0.15 * w - yaw * 0.4;
      }
      swingers.forEach((b) => {
        b.rotation.x = Math.cos(phase * 2) * 0.1 * w;
        b.rotation.z = -yaw * 0.3;
      });
    },
  };
}

// ───────────────────────── 네 발 동물 (진돗개·고양이·너구리·반달곰)

function buildQuad(a: AnimalSpec): CharaModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body, shadowBlob(0.32));
  const fur = furMat(a.fur);
  const belly = furMat(a.belly);
  const darkM = furMat(a.dark);

  const bear = a.kind === "bear", cat = a.kind === "cat", tanuki = a.kind === "tanuki", dog = a.kind === "jindo";
  const legLen = bear ? 0.12 : cat ? 0.12 : tanuki ? 0.11 : 0.13;
  const bodyR = bear ? 0.18 : cat ? 0.13 : tanuki ? 0.16 : 0.14;
  const bodyL = bear ? 0.17 : cat ? 0.2 : tanuki ? 0.17 : 0.2;
  const legR = bear ? 0.062 : cat ? 0.042 : 0.048;
  const legM = bear || tanuki ? darkM : fur;
  const top = legLen + bodyR * 0.75;

  const trunk = new THREE.Group();
  trunk.position.y = top;
  body.add(trunk);
  const torsoMesh = mesh(new THREE.CapsuleGeometry(bodyR, bodyL, 6, 16), fur);
  torsoMesh.rotation.x = Math.PI / 2;
  trunk.add(torsoMesh);
  const bel = mesh(new THREE.CapsuleGeometry(bodyR * 0.82, bodyL * 0.8, 6, 12), belly, 0, -bodyR * 0.22, 0.02);
  bel.rotation.x = Math.PI / 2;
  trunk.add(bel);
  if (bear) {
    // 가슴 반달 무늬
    const moon = mesh(new THREE.TorusGeometry(0.1, 0.024, 6, 18, Math.PI), belly, 0, 0.0, bodyL / 2 + bodyR * 0.78);
    moon.rotation.z = Math.PI;
    trunk.add(moon);
  }
  if (cat) {
    // 삼색 무늬
    trunk.add(blob(darkM, 0.08, 0.07, 0.1, 0.06, bodyR * 0.6, -0.05), blob(mat("#3a302c"), 0.06, 0.05, 0.07, -0.06, bodyR * 0.7, 0.06));
  }

  const zf = bodyL / 2 + 0.02, zb = -bodyL / 2 + 0.01, xw = bodyR * 0.6;
  const legs = [
    [-xw, zf], [xw, zf], [-xw, zb], [xw, zb],
  ].map(([x, z]) => {
    const lp = seg(legR, legLen + 0.04, legM);
    lp.position.set(x, -bodyR * 0.3, z);
    lp.add(blob(bear || tanuki ? darkM : belly, legR * 1.25, legR * 0.8, legR * 1.5, 0, -legLen - 0.03 + bodyR * 0.3 - 0.02, legR * 0.4));
    trunk.add(lp);
    return lp;
  });

  // 머리: 아기 동물처럼 크고 동그랗게, 주둥이는 짧고 볼록하게
  const neck = new THREE.Group();
  neck.position.set(0, bodyR * 0.55, bodyL / 2 + bodyR * 0.5);
  trunk.add(neck);
  const head = new THREE.Group();
  neck.add(head);
  const hr = (bear ? 0.18 : cat ? 0.165 : 0.17) * 1.18;
  const HZ = hr * 0.2, HY = hr * 0.55;
  const SX = 1.06, SY = 0.96, SZ = 0.95; // 살짝 넓적한 둥근 얼굴
  const skull = mesh(sph(hr, 28, 20), fur, 0, HY, HZ);
  skull.scale.set(SX, SY, SZ);
  head.add(skull);
  /** 머리 겉면 위 점 (x,y는 머리 가운데 기준) */
  const onHead = (x: number, y: number, lift = 0) => new THREE.Vector3(x, HY + y, HZ + surfZ(x / SX, y / SY, hr) * SZ + lift);
  const C = new THREE.Vector3(0, HY, HZ);
  const k = (hr / 0.2) * (dog || cat ? 1.35 : 1.1); // 큰 귀가 더 아기 같음

  // 얼굴 아래쪽 밝은 털 (진돗개·고양이) / 너구리 눈가 가면
  if (dog || cat) {
    const lf = blob(belly, hr * 0.78, hr * 0.58, hr * 0.62, 0, HY - hr * 0.26, HZ + hr * 0.3);
    head.add(lf);
  }
  if (tanuki) {
    for (const sx of [-1, 1]) {
      const p = onHead(sx * hr * 0.44, hr * 0.0, -0.004);
      const m = blob(darkM, hr * 0.34, hr * 0.26, hr * 0.05, p.x, p.y, p.z);
      m.lookAt(p.clone().sub(C).add(p));
      m.rotateZ(sx * 0.3);
      head.add(m);
      const e = onHead(sx * hr * 0.3, hr * 0.42, -0.004);
      head.add(blob(belly, hr * 0.14, hr * 0.08, hr * 0.06, e.x, e.y, e.z)); // 하얀 눈썹 털
    }
  }
  // 주둥이: 볼록한 두 볼(수염 자리) + 가운데 턱
  const muzzleY = HY - hr * 0.3;
  const muzzleZ = HZ + hr * (bear ? 0.72 : tanuki ? 0.74 : 0.78);
  const mW = bear ? 0.2 : tanuki ? 0.18 : dog ? 0.19 : 0.16;
  const mD = bear || dog ? hr * 0.26 : hr * 0.2;
  const muzzleM = bear ? belly : tanuki ? belly : belly;
  for (const sx of [-1, 1]) head.add(blob(muzzleM, hr * mW, hr * 0.16, mD, sx * hr * mW * 0.72, muzzleY, muzzleZ));
  head.add(blob(muzzleM, hr * mW * 0.8, hr * 0.1, mD * 0.8, 0, muzzleY - hr * 0.1, muzzleZ - mD * 0.1));
  const front = muzzleZ + mD;
  // 코: 고양이는 작은 분홍 코, 나머지는 반질반질 까만 코
  const noseM = mat(cat ? "#f0909a" : "#2a2020", { roughness: cat ? 0.5 : 0.25 });
  const nose = blob(noseM, hr * (cat ? 0.075 : 0.11), hr * (cat ? 0.05 : 0.075), hr * 0.06, 0, muzzleY + hr * 0.1, front - hr * 0.02);
  head.add(nose);
  // ω 입
  head.add(omegaMouth(mat("#5a3a36"), hr * 0.055, 0, muzzleY - hr * 0.035, front - hr * 0.035));

  // 눈: 크고 동그란 눈동자에 반짝임
  const eyes: THREE.Group[] = [];
  const eyeR = hr * (cat ? 0.25 : bear ? 0.2 : 0.22);
  for (const sx of [-1, 1]) {
    const e = eyeDisc(a.eye, eyeR, onHead(sx * hr * 0.4, hr * 0.06, tanuki ? 0.014 : 0.004), C, bear ? "#5a4a45" : undefined);
    head.add(e);
    eyes.push(e);
  }
  // 볼 홍조
  const blushM = new THREE.MeshBasicMaterial({ color: "#ff9a8f", transparent: true, opacity: 0.4, depthWrite: false });
  for (const sx of [-1, 1]) {
    const bp = onHead(sx * hr * 0.6, -hr * 0.2, 0.002);
    const b = blob(blushM, hr * 0.14, hr * 0.08, 0.01, bp.x, bp.y, bp.z);
    b.rotation.y = sx * 0.75;
    b.castShadow = false;
    head.add(b);
  }
  // 복슬복슬: 볼 옆 털, 정수리 털, 가슴 털
  const cheekM = dog || cat ? belly : tanuki ? belly : fur;
  for (const sx of [-1, 1]) tufts(head, cheekM, 4, sx * hr * 0.84, HY - hr * 0.18, HZ + hr * 0.2, sx * 0.3, sx * 1.0, hr * 0.3, hr * 0.12);
  tufts(head, fur, 3, 0, HY + hr * 0.84, HZ + hr * 0.22, Math.PI - 0.4, Math.PI + 0.4, hr * 0.2, hr * 0.07);
  tufts(trunk, bear ? fur : belly, 5, 0, bodyR * 0.25, bodyL / 2 + bodyR * 0.72, -0.55, 0.55, bodyR * 0.62, bodyR * 0.24);

  // 귀
  const ears: THREE.Object3D[] = [];
  for (const sx of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(sx * hr * 0.58, HY + hr * 0.66, HZ - 0.01);
    if (dog || cat) {
      const cone = mesh(new THREE.ConeGeometry((dog ? 0.06 : 0.058) * k, (dog ? 0.12 : 0.11) * k, 4), fur, 0, 0.05 * k, 0);
      cone.rotation.y = Math.PI / 4;
      cone.scale.z = 0.55;
      ear.add(cone, mesh(new THREE.ConeGeometry(0.03 * k, 0.07 * k, 3), mat(cat ? "#f4b0b0" : "#f0c9b8"), 0, 0.04 * k, 0.02 * k));
      if (cat && sx > 0) cone.material = darkM;
      ear.rotation.z = -sx * 0.28;
    } else {
      if (tanuki) {
        const c = mesh(new THREE.ConeGeometry(0.05 * k, 0.07 * k, 3), darkM, 0, 0.03 * k, 0);
        c.scale.z = 0.5;
        ear.add(c, mesh(new THREE.ConeGeometry(0.03 * k, 0.045 * k, 3), belly, 0, 0.025 * k, 0.012 * k));
      } else {
        ear.add(mesh(sph(0.055 * k, 12, 10), darkM, 0, 0.01, 0), blob(mat("#6a5a55"), 0.03 * k, 0.03 * k, 0.01, 0, 0.01, 0.045 * k));
      }
      ear.position.y = HY + hr * 0.74;
    }
    head.add(ear);
    ears.push(ear);
  }
  if (cat) for (const sx of [-1, 1]) for (const dy of [0, -0.018]) {
    const wh = mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.1, 4), mat("#d8d0c6"), sx * (hr * 0.3 + 0.05), muzzleY + dy, front - hr * 0.08);
    wh.rotation.z = Math.PI / 2 + sx * dy * 8;
    wh.castShadow = false;
    head.add(wh);
  }

  // 꼬리
  const tail = new THREE.Group();
  tail.position.set(0, bodyR * 0.45, -bodyL / 2 - bodyR * 0.55);
  trunk.add(tail);
  if (dog) {
    // 진돗개: 등 위로 동그랗게 말린 꼬리
    const curl = mesh(new THREE.TorusGeometry(0.06, 0.032, 8, 16, Math.PI * 1.5), fur, 0, 0.07, 0.02);
    curl.rotation.y = Math.PI / 2;
    tail.add(curl);
  } else if (cat) {
    for (let i = 0; i < 4; i++) tail.add(mesh(sph(0.028 - i * 0.002, 10, 8), i === 3 ? darkM : fur, 0, 0.06 + i * 0.065, -0.02 - i * 0.012));
  } else if (tanuki) {
    const tt = blob(fur, 0.06, 0.06, 0.15, 0, -0.02, -0.1);
    tt.rotation.x = 0.5;
    tail.add(tt);
    for (let i = 0; i < 2; i++) {
      const r = mesh(new THREE.TorusGeometry(0.052 - i * 0.008, 0.012, 6, 14), darkM, 0, -0.04 - i * 0.05, -0.09 - i * 0.07);
      r.rotation.x = 0.5 + Math.PI / 2 * 0;
      tail.add(r);
    }
  } else {
    tail.add(mesh(sph(0.04, 10, 8), fur, 0, 0, -0.01));
  }

  // 소품
  if (a.scarf) {
    const sc = mat(a.scarf, { roughness: 0.95 });
    const ring = mesh(new THREE.TorusGeometry(hr * 0.62, 0.026, 6, 18), sc, 0, -0.01, 0.0);
    ring.rotation.x = Math.PI / 2 - 0.5;
    const knot = mesh(new THREE.ConeGeometry(0.05, 0.08, 3), sc, 0, -0.06, hr * 0.55);
    knot.rotation.x = Math.PI;
    neck.add(ring, knot);
  }
  if (a.backpack) {
    const bp = mesh(new THREE.BoxGeometry(0.16, 0.1, 0.15), mat(a.backpack), 0, bodyR + 0.03, -0.02);
    bp.add(mesh(new THREE.BoxGeometry(0.17, 0.02, 0.02), mat("#8a5a3c"), 0, 0, 0.05));
    trunk.add(bp);
  }

  // 움직임
  let last = -1, phase = 0, hopT = -10, blinkAt = 1.2, sniffAt = 4, earAt = 2;
  const look = makeLooker(0.5, 0.8);
  let yaw = 0, pitch = 0;
  const gaitSpeed = bear ? 6.2 : cat ? 8.5 : 9;
  return {
    group: root,
    height: top + hr * 2.2,
    hop: () => {
      hopT = performance.now() / 1000;
    },
    update: (t, moving) => {
      const dt = last < 0 ? 0.016 : Math.min(0.1, Math.max(0, t - last));
      last = t;
      const w = Math.max(0, Math.min(1, moving));
      const fast = Math.max(0, Math.min(1.4, moving - 1)); // 빨리 갈수록 걸음이 잦고 커짐
      if (w > 0.02) phase += dt * gaitSpeed * (1 + fast * 0.45);
      const s = Math.sin(phase);
      // 종종걸음: 대각선 다리끼리 같이 (곰은 네 박자로 뒤뚱)
      const offs = bear ? [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5] : [0, Math.PI, Math.PI, 0];
      legs.forEach((lg, i) => (lg.rotation.x = Math.sin(phase + offs[i]) * (bear ? 0.45 : 0.6) * w));
      const hopDt = performance.now() / 1000 - hopT;
      const hopK = hopDt < 0.5 ? Math.sin((hopDt / 0.5) * Math.PI) : 0;
      body.position.y = Math.abs(Math.cos(phase)) * (bear ? 0.015 : 0.03) * w + hopK * 0.22;
      trunk.rotation.z = bear ? s * 0.06 * w : 0;
      trunk.rotation.x = Math.sin(phase * 2) * 0.03 * w - hopK * 0.25;
      const breathe = Math.sin(t * 2.4);
      torsoMesh.scale.set(1 + breathe * 0.015, 1, 1 + breathe * 0.015);

      // 두리번 + 가끔 킁킁
      const g = look(t, w);
      if (t > sniffAt) sniffAt = t + 5 + Math.random() * 6;
      const sniffing = w < 0.3 && sniffAt - t > 4.2 ? 1 : 0;
      const k = dt * 3;
      yaw = smooth(yaw, sniffing ? 0 : g.yaw, k);
      pitch = smooth(pitch, sniffing ? 0.45 : g.pitch, k);
      neck.rotation.set(pitch + Math.cos(phase * 2) * 0.05 * w, yaw, sniffing ? Math.sin(t * 9) * 0.04 : g.tilt * 0.8);

      // 꼬리: 강아지는 신나게, 고양이는 끝만 살랑
      if (dog) tail.rotation.z = Math.sin(t * (w > 0.3 ? 14 : 9)) * 0.35;
      else if (cat) {
        tail.rotation.x = -0.2 + Math.sin(t * 1.6) * 0.15;
        tail.rotation.z = Math.sin(t * 1.2) * 0.25;
      } else tail.rotation.y = Math.sin(t * (tanuki ? 3 : 5)) * 0.3;

      // 귀 쫑긋
      if (t > earAt) earAt = t + 2 + Math.random() * 4;
      const twitch = earAt - t > 1.85 ? 0.35 : 0;
      ears[1].rotation.x = -twitch;

      if (t > blinkAt) blinkAt = t + 2 + Math.random() * 3;
      const bl = blinkAt - t < 0.11 ? 0.12 : 1;
      eyes.forEach((e) => (e.scale.y = bl));
    },
  };
}

// ───────────────────────── 까치 (폴짝폴짝)

function buildBird(a: AnimalSpec): CharaModel {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body, shadowBlob(0.22));
  const black = mat(a.fur, { roughness: 0.45 });
  const whiteM = mat(a.belly, { roughness: 0.8 });
  const sheen = mat(a.dark, { roughness: 0.3, metalness: 0.25 });

  const trunk = new THREE.Group();
  trunk.position.y = 0.24;
  body.add(trunk);
  const torsoMesh = blob(black, 0.13, 0.12, 0.18);
  trunk.add(torsoMesh, blob(whiteM, 0.11, 0.085, 0.13, 0, -0.045, 0.045));
  const wings = [-1, 1].map((sx) => {
    const wg = new THREE.Group();
    wg.position.set(sx * 0.115, 0.03, 0);
    const wm = blob(sheen, 0.03, 0.075, 0.14, 0, -0.01, -0.05);
    wm.rotation.x = 0.25;
    wg.add(wm, blob(whiteM, 0.026, 0.045, 0.06, sx * 0.008, 0.02, 0.02));
    trunk.add(wg);
    return wg;
  });
  const tail = new THREE.Group();
  tail.position.set(0, 0.04, -0.17);
  const tm = mesh(new THREE.BoxGeometry(0.06, 0.02, 0.32), sheen, 0, 0, -0.15);
  tail.add(tm);
  tail.rotation.x = -0.35;
  trunk.add(tail);

  const neck = new THREE.Group();
  neck.position.set(0, 0.08, 0.12);
  trunk.add(neck);
  const hr = 0.112;
  neck.add(mesh(sph(hr, 22, 16), black, 0, hr * 0.7, 0.04));
  const beak = mesh(new THREE.ConeGeometry(0.022, 0.06, 8), mat("#3a3a40"), 0, hr * 0.55, 0.04 + hr + 0.018);
  beak.rotation.x = Math.PI / 2;
  neck.add(beak);
  // 볼 흰 깃털 살짝
  for (const sx of [-1, 1]) neck.add(blob(whiteM, hr * 0.06, hr * 0.05, hr * 0.03, sx * hr * 0.55, hr * 0.42, 0.04 + hr * 0.78));
  const eyes: THREE.Group[] = [];
  const BC = new THREE.Vector3(0, hr * 0.7, 0.04);
  for (const sx of [-1, 1]) {
    const x = sx * hr * 0.46, y = hr * 0.02;
    const e = eyeDisc(a.eye, hr * 0.3, new THREE.Vector3(x, BC.y + y, BC.z + surfZ(x, y, hr) + 0.003), BC, "#e9eef2");
    neck.add(e);
    eyes.push(e);
  }
  const legs = [-1, 1].map((sx) => {
    const lg = seg(0.012, 0.15, mat("#2a2a2e"));
    lg.position.set(sx * 0.045, -0.09, 0.02);
    lg.add(blob(mat("#2a2a2e"), 0.025, 0.008, 0.04, 0, -0.15, 0.015));
    trunk.add(lg);
    return lg;
  });

  let last = -1, phase = 0, hopT = -10, blinkAt = 1, peckAt = 3, flickAt = 2;
  const look = makeLooker(0.7, 1.0);
  let yaw = 0, pitch = 0;
  return {
    group: root,
    height: 0.6,
    hop: () => {
      hopT = performance.now() / 1000;
    },
    update: (t, moving) => {
      const dt = last < 0 ? 0.016 : Math.min(0.1, Math.max(0, t - last));
      last = t;
      const w = Math.max(0, Math.min(1, moving));
      const fast = Math.max(0, Math.min(1.4, moving - 1)); // 빨리 갈수록 걸음이 잦고 커짐
      if (w > 0.02) phase += dt * 11 * (1 + fast * 0.4);
      // 걸을 땐 두 발로 폴짝폴짝
      const hopY = Math.abs(Math.sin(phase)) * 0.09 * w;
      const hopDt = performance.now() / 1000 - hopT;
      const hopK = hopDt < 0.5 ? Math.sin((hopDt / 0.5) * Math.PI) : 0;
      body.position.y = hopY + hopK * 0.25;
      legs.forEach((lg) => (lg.rotation.x = -Math.abs(Math.sin(phase)) * 0.6 * w));
      wings.forEach((wg, i) => (wg.rotation.z = (i === 0 ? 1 : -1) * (hopY * 3 + hopK * 1.2)));
      trunk.rotation.x = -0.12 + Math.cos(phase * 2) * 0.05 * w;

      // 고개 갸웃·콕콕 쪼기
      const g = look(t, w);
      if (t > peckAt) peckAt = t + 3 + Math.random() * 5;
      const peck = w < 0.3 && peckAt - t > 2.7 ? Math.max(0, Math.sin((peckAt - t - 2.7) * 20)) : 0;
      const k = dt * 6; // 새는 고개를 홱홱
      yaw = smooth(yaw, g.yaw, k);
      pitch = smooth(pitch, g.pitch, k);
      neck.rotation.set(pitch + peck * 0.8, yaw, g.tilt * 2 + (w < 0.3 ? Math.sin(t * 1.3) * 0.15 : 0));
      // 꼬리 까딱
      if (t > flickAt) flickAt = t + 1.5 + Math.random() * 3;
      tail.rotation.x = -0.35 + (flickAt - t > 1.3 ? 0.4 : 0) + Math.cos(phase * 2) * 0.1 * w;

      if (t > blinkAt) blinkAt = t + 2 + Math.random() * 3;
      const bl = blinkAt - t < 0.1 ? 0.12 : 1;
      eyes.forEach((e) => (e.scale.y = bl));
    },
  };
}
