/** 내 아바타의 몸짓: 실제 걸음·달리기의 관절 각도(한 걸음 주기)로 다리를 움직이고, 디딘 발은 땅에 붙잡아 둠(미끄럼 없음).
 *  골반이 돌고 기울고 오르내리며, 가슴·팔은 반대로 흔들리고, 멈추면 발을 고쳐 디디고 숨 쉬며 둘러봄.
 *  자리는 모두 아바타 기준(앞 +z, 왼쪽 +x, 위 +y, m) */
import * as THREE from "three";

export const BONE = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, thighL: 5, shinL: 6, footL: 7, toeL: 8, thighR: 9, shinR: 10, footR: 11, toeR: 12, uarmL: 13, farmL: 14, handL: 15, uarmR: 16, farmR: 17, handR: 18 };

const R = Math.PI / 180;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const sm = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const damp = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** 주기 0~1의 꺾인 점들 → 매끈한 곡선 표 */
function curve(k: number[]) {
  const n = k.length / 2, N = 128;
  const X = (i: number) => k[(((i % n) + n) % n) * 2] + Math.floor(i / n);
  const Y = (i: number) => k[(((i % n) + n) % n) * 2 + 1];
  const D = (i: number) => (Y(i + 1) - Y(i - 1)) / (X(i + 1) - X(i - 1));
  const t = new Float32Array(N + 1);
  for (let j = 0; j <= N; j++) {
    const x = (j % N) / N;
    let i = 0;
    while (i < n - 1 && X(i + 1) <= x) i++;
    const h = X(i + 1) - X(i), u = (x - X(i)) / h, u2 = u * u, u3 = u2 * u;
    t[j] = Y(i) * (2 * u3 - 3 * u2 + 1) + D(i) * h * (u3 - 2 * u2 + u) + Y(i + 1) * (3 * u2 - 2 * u3) + D(i + 1) * h * (u3 - u2);
  }
  return (x: number) => {
    const f = (x - Math.floor(x)) * N, i = Math.floor(f);
    return t[i] + (t[Math.min(N, i + 1)] - t[i]) * (f - i);
  };
}
// 발뒤꿈치 닿는 순간 0, 도: 넓적다리(곧게 선 자리에서 앞으로) / 무릎 굽힘 / 발목 젖힘 / 발가락 젖힘.
// 걷기의 넓적다리는 골반에서 잰 엉덩이 굽힘이 아니라 수직에서 잰 각이어야 함(골반이 10°쯤 앞으로 숙어 있어 둘이 다름 —
// 그대로 쓰면 뒷다리가 몸 뒤로 안 가고 무릎을 굽힌 채 걷게 됨). 실제 걷는 사람 영상·보행 분석 값과 견줘 맞춤
const WALK = {
  T: 0.62, a: 0.03, b: 0.5, mean: 3,
  hip: curve([0, 22, 0.1, 18.5, 0.2, 10.5, 0.3, 1, 0.4, -9, 0.5, -17.5, 0.55, -18.5, 0.62, -11, 0.7, 4, 0.8, 19, 0.88, 25, 0.95, 24]),
  knee: curve([0, 4, 0.05, 9.5, 0.1, 15, 0.15, 17.5, 0.2, 16, 0.3, 9.5, 0.4, 5.5, 0.46, 7.5, 0.52, 14, 0.58, 27, 0.64, 44, 0.72, 62, 0.78, 57, 0.85, 35, 0.92, 12, 0.97, 3]),
  ank: curve([0, 0, 0.06, -5, 0.12, -2, 0.2, 3.5, 0.3, 7.5, 0.4, 10.5, 0.46, 10, 0.52, 4, 0.58, -9, 0.63, -17, 0.7, -9, 0.78, 0, 0.88, 3, 0.95, 1]),
};
const RUN = {
  T: 0.37, a: 0.05, b: 0.31, mean: 15,
  hip: curve([0, 37, 0.08, 33, 0.18, 19, 0.28, 2, 0.36, -9, 0.43, -10, 0.52, 3, 0.6, 24, 0.7, 45, 0.8, 53, 0.9, 47, 0.96, 40]),
  knee: curve([0, 16, 0.06, 28, 0.14, 40, 0.2, 38, 0.28, 26, 0.35, 17, 0.41, 24, 0.48, 48, 0.56, 80, 0.64, 101, 0.7, 103, 0.78, 84, 0.86, 50, 0.93, 22, 0.97, 15]),
  ank: curve([0, 2, 0.07, 10, 0.15, 20, 0.22, 18, 0.3, 0, 0.37, -20, 0.43, -20, 0.52, -9, 0.64, 0, 0.8, 4, 0.92, 4]),
};

// 쉬는 자세의 관절 (scripts/street/human.py rest)
export const L1 = Math.hypot(0.008, 0.425, 0.018), L2 = Math.hypot(0.004, 0.42, 0.03);
const ARM = 0.5; // 쉬는 자세에서 팔을 벌린 만큼 (scripts/street/people.py)
const REACH = (L1 + L2) * 0.9985;
const ANK_H = 0.085, HEEL = 0.066, BALL = 0.094, TOE = 0.072;

/** 발꿈치를 많이 들면(29°부터) 발가락 뿌리도 떨어지고 발끝으로 민다: 발가락이 땅과 이루는 각 */
const tip = (p: number) => Math.max(0, -p - 0.5);

/** 발목 각(위로 +)일 때 발목 높이와, 발바닥을 다 댔을 때 자리에서 앞으로 간 거리 */
function roll(p: number): [number, number] {
  const c = Math.cos(p), s = Math.sin(p);
  if (p >= 0) return [ANK_H * c + HEEL * s, HEEL * c - ANK_H * s - HEEL];
  const e = tip(p);
  return [ANK_H * c - BALL * s + TOE * Math.sin(e), BALL - BALL * c - ANK_H * s + TOE * (1 - Math.cos(e))];
}

interface Foot {
  on: boolean;
  lx: number;
  lz: number;
  lyaw: number;
  ex: number;
  ez: number;
  eyaw: number;
  // 멈췄을 때 디딘 자리
  x: number;
  z: number;
  yaw: number;
  lift: number;
  step: number;
  sx: number;
  sz: number;
  syaw: number;
}
const foot = (): Foot => ({ on: false, lx: 0, lz: 0, lyaw: 0, ex: 0, ez: 0, eyaw: 0, x: 0, z: 0, yaw: 0, lift: 0, step: -1, sx: 0, sz: 0, syaw: 0 });

const KEY: number[] = [];
const EYES = [[0, 0, -0.3], [0.5, -0.05, -0.85], [1.05, -0.05, -0.95], [1.75, 0.03, -0.48], [2.45, 0.05, -0.44], [2.85, 0.16, -0.62], [3.35, 0.16, -0.6], [3.7, 0, 0.06]];
// 받을 때: 앞사람 얼굴 → 건네는 손 → 쿠폰
const EYES_HAND = [[0, 0, 0.02], [0.3, 0, -0.05], [0.8, -0.03, -0.42], [1.05, -0.03, -0.45], ...EYES.slice(3)];
const hv1 = new THREE.Vector3(), hv2 = new THREE.Vector3(), hv3 = new THREE.Vector3(), hv4 = new THREE.Vector3(), hv5 = new THREE.Vector3();
const hv6 = new THREE.Vector3(), hv7 = new THREE.Vector3(), hv8 = new THREE.Vector3(), hv9 = new THREE.Vector3(), hv10 = new THREE.Vector3();
const hq = new THREE.Quaternion(), hq2 = new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3();
const m1 = new THREE.Matrix4();
/** 남녀 걸음 버릇: 골반 기울기·돌림, 두 발 사이, 잰걸음 (내 아바타와 군중 walk.mjs가 같이 씀) */
export const HABIT = { m: { list: 0.9, yaw: 1, width: 1.05, cad: 0.98 }, f: { list: 1.35, yaw: 1.15, width: 0.72, cad: 1.04 } };
/** 걸을 때 팔: 앞보다 뒤로 더 많이 가고(위팔 앞 12°·뒤 24°쯤), 뒤에서는 거의 펴지고 앞에서만 굽음. fw -1 뒤 ~ 1 앞, w 세기. 군중 걸음을 굽는 walk.mjs도 씀 */
export const armSwing = (fw: number, w: number) => (0.32 * fw - 0.08) * w;
export const armBend = (fw: number, w: number) => 0.07 + 0.3 * (0.5 + 0.5 * fw) ** 1.5 * w;
/** 뻗은 방향 u, 앞 f로 뼈 돌리기 */
export function aim(out: THREE.Quaternion, u: THREE.Vector3, f: THREE.Vector3) {
  v3.copy(u).negate().normalize();
  v4.copy(f).addScaledVector(v3, -f.dot(v3));
  if (v4.lengthSq() < 1e-8) v4.set(0, 0, 1);
  v4.normalize();
  v5.crossVectors(v3, v4);
  return out.setFromRotationMatrix(m1.makeBasis(v5, v3, v4));
}

/** 쿠폰 줍기 몸짓의 때 (초): 쥠 → 들고 봄 → 가방에 넣음 → 끝 */
export const PICK = { grab: 0.95, show: 1.75, stow: 3.2, end: 4.1 };
export interface Act {
  t: number;
  /** 쥘 자리 (아바타 기준: 앞, 발밑에서 높이) */
  z: number;
  y: number;
  /** 등에 멘 배낭에 어깨 너머로 넣기 (아니면 앞에 멘 작은 가방) */
  pack: boolean;
  /** 바닥이 아니라 앞사람 손에서 받기 (쪼그리지 않음) */
  hand?: boolean;
}
/** 때에 따라 옮겨 가는 값들: [때, 값…]을 부드럽게 이음 */
function track(k: number[][], t: number, out: number[]) {
  let i = 0;
  while (i < k.length - 2 && t > k[i + 1][0]) i++;
  const a = k[i], b = k[i + 1], u = sm(a[0], b[0], t);
  for (let j = 1; j < a.length; j++) out[j - 1] = mix(a[j], b[j], u);
  return out;
}
// 오른손: 손끝 자리 3, 손가락 쪽 3, 엄지 쪽 3
const HAND_R = (y: number, z: number, pack: boolean, hand?: boolean): number[][] => [
  ...(hand
    ? [
        [0.15, -0.16, 0.8, 0.24, 0.05, -0.5, 0.7, 0.2, 0.8, 0.4],
        [0.8, -0.03, y, z, 0.12, 0.05, 1, -0.1, 1, 0],
        [1.05, -0.03, y, z, 0.12, 0.05, 1, -0.1, 1, 0],
      ]
    : [
        [0.15, -0.16, 0.72, 0.26, 0, -0.9, 0.3, 0.6, 0, 0.6],
        [0.85, -0.02, y + 0.03, z, 0.12, -0.8, 0.45, 1, 0.1, 0.1],
        [1.02, -0.02, y, z, 0.12, -0.8, 0.45, 1, 0.1, 0.1],
        [1.35, -0.06, 0.78, 0.44, 0.35, -0.3, 0.6, 0.8, 0.6, 0],
      ]),
  [PICK.show, 0.0, 1.255, 0.33, 0.8, 0.22, 0.42, -0.2, 1, 0],
  [2.45, 0.0, 1.265, 0.32, 0.8, 0.22, 0.42, -0.2, 1, 0],
  ...(pack
    ? [
        [2.85, -0.27, 1.56, 0.1, 0.05, 0.45, -0.85, 1, 0, 0],
        [PICK.stow, -0.17, 1.47, -0.16, 0.15, -0.6, -0.75, 1, 0, 0],
        [3.4, -0.17, 1.46, -0.16, 0.15, -0.6, -0.75, 1, 0, 0],
        [3.75, -0.24, 1.42, 0.16, -0.1, 0.1, 0.8, 1, 0.4, 0],
      ]
    : [
        [2.85, 0.055, 1.175, 0.235, 0.15, -0.9, -0.2, 0.9, 0.1, -0.2],
        [PICK.stow, 0.07, 1.075, 0.175, 0.15, -0.9, -0.2, 0.9, 0.1, -0.2],
        [3.4, 0.07, 1.075, 0.175, 0.15, -0.9, -0.2, 0.9, 0.1, -0.2],
        [3.7, 0.03, 1.13, 0.26, 0.4, -0.6, 0.1, 0.7, 0.6, 0],
      ]),
];
// 왼손: 같이 받쳐 들었다가 가방 가장자리를 벌려 잡음
const HAND_L: number[][] = [
  [PICK.show, 0.085, 1.25, 0.33, -0.8, 0.2, 0.42, 0.2, 1, 0],
  [2.4, 0.085, 1.26, 0.32, -0.8, 0.2, 0.42, 0.2, 1, 0],
  [2.75, 0.165, 1.075, 0.165, -0.75, -0.35, -0.2, 0, 0.6, 0.6],
  [3.5, 0.165, 1.075, 0.165, -0.75, -0.35, -0.2, 0, 0.6, 0.6],
];
// 쿠폰: 가운데 자리 3 (손끝에서), 바라보는 쪽 3, 돌림(도)
const TICKET = (pack: boolean): number[][] => [
  [0.9, 0.01, -0.015, 0.02, 0, 0.35, -1, 0],
  [1.35, 0.035, 0.01, 0.02, 0, 0.6, -0.8, 0],
  [PICK.show, 0.045, 0.03, 0.005, -0.12, 0.5, -0.8, 0],
  [2.45, 0.045, 0.03, 0.005, -0.12, 0.5, -0.8, 0],
  [2.85, 0, -0.04, 0, pack ? 0 : 0.35, pack ? 0.7 : 0.1, pack ? -0.7 : -1, 90],
  [PICK.stow, 0, -0.045, 0, pack ? 0 : 0.42, pack ? 0.7 : 0, pack ? -0.7 : -1, 90],
];

export interface GaitIn {
  x: number;
  y: number;
  z: number;
  face: number;
}

export class Gait {
  pos: THREE.Vector3[] = [];
  rot: THREE.Quaternion[] = [];
  /** 0 멈춤 ~ 1 움직임, 0 걷기 ~ 1 뛰기 */
  m = 0;
  r = 0;
  v = 0;
  blink = 0;
  gaze = new THREE.Vector2();
  /** 바라볼 쪽 [좌우, 위아래] — 사진관에서 카메라를 볼 때. 없으면 이리저리 둘러봄 */
  eye: THREE.Vector2 | null = null;
  /** 머리카락·치마가 뒤처지는 쪽 (m) */
  sway = new THREE.Vector3();
  /** 하고 있는 몸짓 (쿠폰 줍기) */
  act: Act | null = null;
  /** 손에 든 쿠폰의 자리·방향 (아바타 기준), k = 크기 (0이면 안 보임) */
  ticket = { p: new THREE.Vector3(), q: new THREE.Quaternion(), k: 0 };
  /** 사람 사이를 스칠 때 어깨를 틀 만큼 (+면 왼쪽 어깨가 뒤로) */
  brush = 0;
  private tw = 0;
  /** 뛰기 전·내려선 뒤 무릎을 굽혀 몸을 낮춘 정도 (m) */
  dip = 0;
  /** 공중에서 오르내리는 빠르기 (머리카락·치마가 날림) */
  rise = 0;
  /** 부딪혀 휘청임: 기울기(좌우, 앞뒤)와 그 빠르기 — 되돌아오는 용수철 */
  private jx = 0;
  private jz = 0;
  private jvx = 0;
  private jvz = 0;
  /** (nx, nz) 쪽(세계)으로 k(0~1) 세기로 떠밀림 */
  jolt(nx: number, nz: number, k: number) {
    const c = Math.cos(this.face), s = Math.sin(this.face);
    this.jvx += (nx * c - nz * s) * k * 2.6;
    this.jvz += (nx * s + nz * c) * k * 2.6;
  }
  /** 시험: 걸음 자리 */
  ph = 0.62;
  /** 사람마다 다른 버릇 (HABIT) */
  mod = { list: 1, yaw: 1, width: 1, cad: 1 };
  // 공중 몸짓(air.ts)도 같이 씀
  readonly rest: THREE.Vector3[];
  readonly invT: THREE.Quaternion;
  readonly invS: THREE.Quaternion;
  readonly invA: THREE.Quaternion[] = [];
  /** 막대(우산)를 감아쥔 오른손: 손목에서 쥔 자리까지, 막대가 똑바로 서는 손·아래팔 방향 (griphand.py) */
  rod: { c: THREE.Vector3; hand: THREE.Quaternion; arm: THREE.Quaternion } | null = null;
  armL: [number, number] = [0.28, 0.25];
  private bend = 0;
  private F = [foot(), foot()];
  private px = NaN;
  private pz = 0;
  private face = 0;
  private ys = 0;
  private vx = 0;
  private vz = 0;
  private acc = 0;
  private bank = 0;
  private drop = 0;
  private s = 1;
  private t = Math.random() * 50;
  readonly look = new THREE.Vector2();
  private lookTo = new THREE.Vector2();
  private lookAt = 1;
  private shift = 1;
  private shiftX = 0;
  private shiftAt = 4;
  private blinkAt = 2;
  private swV = new THREE.Vector3();
  private vyaw = 0;
  private lim = new Float32Array(12);

  constructor(rest: THREE.Vector3[]) {
    this.rest = rest;
    for (let i = 0; i < rest.length; i++) {
      this.pos.push(rest[i].clone());
      this.rot.push(new THREE.Quaternion());
    }
    const B = BONE;
    this.invT = aim(new THREE.Quaternion(), v1.subVectors(rest[B.shinL], rest[B.thighL]).setX(0), Z).invert();
    this.invS = aim(new THREE.Quaternion(), v1.subVectors(rest[B.footL], rest[B.shinL]).setX(0), Z).invert();
    for (const [a, b] of [[B.uarmL, B.farmL], [B.farmL, B.handL], [B.uarmR, B.farmR], [B.farmR, B.handR]]) this.invA.push(aim(new THREE.Quaternion(), v1.subVectors(rest[b], rest[a]), Z).invert());
    this.armL = [rest[B.uarmL].distanceTo(rest[B.farmL]), rest[B.farmL].distanceTo(rest[B.handL])];
  }

  private legAt(ph: number, T: number, r: number, s: number, out: number[]) {
    ph -= Math.floor(ph);
    const g = (c: typeof WALK, sc: number) => {
      const p = ph < T ? (ph / T) * c.T : c.T + ((ph - T) / (1 - T)) * (1 - c.T);
      const k = c.knee(p), lift = clamp(sc, 0.45, 1.12);
      return [c.mean * Math.min(1, sc + 0.25) + (c.hip(p) - c.mean) * sc, k * mix(p < c.T * 0.75 ? Math.min(1, sc + 0.2) : lift, 1, 0.25), c.ank(p) * clamp(sc, 0.5, 1.1)];
    };
    const a = r < 1 ? g(WALK, s) : null, b = r > 0 ? g(RUN, s) : null;
    for (let i = 0; i < 3; i++) out[i] = (a && b ? mix(a[i], b[i], r) : (a ?? b)![i]) * R;
    return out;
  }
  /** 엉덩이에서 본 발목 (앞, 위)과 발 각 → out: [앞, 위, 발 각, 다 댔을 때 앞, 디딘 엉덩이 높이] */
  private fk(a: number[], out: number[]) {
    const [h, k, d] = a;
    let p = h - k + d;
    p = Math.abs(p) < 0.12 ? p * sm(0.03, 0.12, Math.abs(p)) : p; // 발바닥을 댄 동안은 판판히
    const z = L1 * Math.sin(h) + L2 * Math.sin(h - k), y = -(L1 * Math.cos(h) + L2 * Math.cos(h - k));
    const [ht, dz] = roll(p);
    out[0] = z;
    out[1] = y;
    out[2] = p;
    out[3] = z - dz;
    out[4] = ht - y;
    return out;
  }

  /** ground: 그 자리 땅 높이(세계), umbrella: 오른손에 우산 */
  update(dt: number, p: GaitIn, ground: (x: number, z: number) => number, umbrella: boolean) {
    dt = Math.min(dt, 0.1);
    this.t += dt;
    const t = this.t;
    const jump = !(Math.hypot(p.x - this.px, p.z - this.pz) < 2.5);
    if (jump) {
      this.ys = p.y;
      this.face = p.face;
      this.vx = this.vz = this.m = this.v = 0;
      this.px = p.x;
      this.pz = p.z;
    }
    // ── 빠르기는 실제로 옮겨 간 만큼에서
    const k = damp(dt, 0.07), ivx = (p.x - this.px) / Math.max(dt, 1e-4), ivz = (p.z - this.pz) / Math.max(dt, 1e-4);
    this.vx += (ivx - this.vx) * k;
    this.vz += (ivz - this.vz) * k;
    this.px = p.x;
    this.pz = p.z;
    const dy = wrap(p.face - this.face);
    this.vyaw += (dy / Math.max(dt, 1e-4) - this.vyaw) * damp(dt, 0.1);
    this.face = p.face;
    const v0 = this.v, v = (this.v = Math.hypot(this.vx, this.vz));
    this.ys += (p.y - this.ys) * damp(dt, 0.07);
    if (Math.abs(p.y - this.ys) > 0.6) this.ys = p.y;
    const go = v > 0.22;
    const act = this.act;
    if (act) act.t += dt;
    const C = (this.bend = act && !act.hand ? sm(0.1, 0.88, act.t) * (1 - sm(1.04, 1.8, act.t)) : this.bend * Math.exp(-dt / 0.12)); // 쪼그려 앉은 정도
    if (go && this.m < 0.05) this.start();
    this.m += ((go ? 1 : 0) - this.m) * damp(dt, go ? 0.09 : 0.13);
    this.r += (sm(2.15, 3.3, v) - this.r) * damp(dt, 0.12);
    const m = sm(0, 1, this.m), r = this.r;
    this.acc += (clamp((v - v0) / Math.max(dt, 1e-3), -9, 9) - this.acc) * damp(dt, 0.12);
    this.tw += (this.brush - this.tw) * damp(dt, Math.abs(this.brush) > Math.abs(this.tw) ? 0.13 : 0.28);
    for (let i = 0, h = dt / 2; i < 2; i++) {
      this.jvx += (-120 * this.jx - 13 * this.jvx) * h;
      this.jvz += (-120 * this.jz - 13 * this.jvz) * h;
      this.jx = clamp(this.jx + this.jvx * h, -0.3, 0.3);
      this.jz = clamp(this.jz + this.jvz * h, -0.3, 0.3);
    }
    this.bank += (clamp(this.vyaw * Math.min(v, 6) * 0.02, -0.16, 0.16) - this.bank) * damp(dt, 0.14);
    // 몸이 보는 쪽과 가는 쪽의 차이
    const cf = Math.cos(p.face), sf = Math.sin(p.face);
    const dl = v > 0.3 ? clamp(wrap(Math.atan2(this.vx, this.vz) - p.face), -0.9, 0.9) : 0;
    const fx = Math.sin(dl), fz = Math.cos(dl);

    // ── 발걸음 수와 보폭 (빠를수록 둘 다 늘어남)
    const cad = this.mod.cad * mix(0.83 * Math.pow(clamp(v, 0.12, 3), 0.47), 1.3 + 0.05 * v + 0.14 * Math.max(0, v - 5.6), r);
    const T = mix(clamp(0.665 - 0.044 * v, 0.56, 0.65), clamp(0.42 - 0.029 * v, 0.24, 0.35), r);
    const a: number[] = [0, 0, 0], o: number[] = [0, 0, 0, 0, 0];
    const pa = mix(WALK.a, RUN.a, r) * (T / mix(WALK.T, RUN.T, r)), pb = mix(WALK.b, RUN.b, r) * (T / mix(WALK.T, RUN.T, r));
    const want = (v / Math.max(cad, 0.05)) * (pb - pa);
    let s = this.s;
    for (let i = 0; i < 2; i++) {
      const d = this.fk(this.legAt(pa, T, r, s, a), o)[3] - this.fk(this.legAt(pb, T, r, s, a), o)[3];
      s = clamp(s * clamp(want / Math.max(d, 0.02), 0.6, 1.6), 0.25, 1.55);
    }
    this.s = s;
    if (this.m > 0.02) this.ph = (this.ph + dt * cad) % 1;
    const ph = this.ph;
    // 디딘 동안의 평균 엉덩이 높이
    let hipH = 0;
    for (let i = 0; i < 5; i++) hipH += this.fk(this.legAt(T * (0.12 + 0.17 * i), T, r, s, a), o)[4] / 5;
    const c1 = (x: number) => Math.cos(2 * Math.PI * x), s1 = (x: number) => Math.sin(2 * Math.PI * x);

    // ── 골반
    const B = BONE, P = this.pos, Q = this.rot, Re = this.rest;
    const amp = clamp(s, 0.4, 1.25) * m;
    // 엉덩이 높이 물결: 디딘 다리가 닿는 만큼만 (발이 닿는 순간 골반이 툭 떨어지지 않게 한 주기를 미리 보고 매끈하게)
    let h0 = 0, hc = 0, hs = 0;
    if (m > 0.01) {
      const N = 12, zs = this.fk(this.legAt(0, T, r, s, a), o)[3] - 0.03 * r, V = v / Math.max(cad, 0.05), lim = this.lim;
      for (let j = 0; j < N; j++) {
        const f = (j * 0.5) / N;
        let l = 9, wh = 0, ww = 1e-4;
        for (let k = 0; k < 2; k++) {
          const u = (f + 0.5 * k) % 1;
          if (u >= T) continue;
          const q = this.fk(this.legAt(u, T, r, s, a), o), [ht, dz] = roll(q[2]), zc = zs - V * u + dz, e = Math.sin((Math.PI * u) / T);
          l = Math.min(l, ht + Math.sqrt(Math.max(0.05, (REACH * mix(0.9985, 0.99, r)) ** 2 - zc * zc)) + 0.06 * (1 - r) * sm(T - 0.1, T, u)); // 밀고 난 발끝은 조금 일찍 떨어져도 됨
          wh += e * q[4]; // 디딘 다리가 떠받치는 높이 (두 발을 디딘 동안은 나눠 받침)
          ww += e;
        }
        lim[j] = l;
        const y = Math.min(l, mix((ww > 0.01 ? wh / ww : hipH) + 0.005 + 0.007 * c1(2 * f), hipH - 0.044 * c1(2 * (f - 0.15)) * amp, r));
        h0 += y / N;
        hc += (2 / N) * y * c1(2 * f);
        hs += (2 / N) * y * s1(2 * f);
      }
      let over = 0;
      for (let j = 0; j < N; j++) over = Math.max(over, h0 + hc * c1(j / N) + hs * s1(j / N) - lim[j]);
      h0 -= over * 0.55 * r;
    }
    const bob = hc * c1(2 * ph) + hs * s1(2 * ph);
    if (t > this.shiftAt) {
      this.shiftAt = t + 5 + Math.random() * 6;
      this.shift = -this.shift;
    }
    this.shiftX += (this.shift * 0.026 - this.shiftX) * damp(dt, 0.7);
    const idle = 1 - m, breath = Math.sin(t * 1.55);
    const lean = clamp(this.acc * 0.022, -0.11, 0.17) * (0.4 + 0.6 * m) + mix(0.035, 0.115 + 0.008 * v, r) * m;
    let hy = mix(Re[B.thighL].y - 0.006 + 0.0015 * breath, h0 + bob, m) - Re[B.thighL].y;
    hy -= 0.5 * C + this.dip;
    const hipX = this.shiftX * idle * (1 - C) + mix(0.023, 0.008, r) * s1(ph - 0.05) * amp + Math.sin(t * 0.7) * 0.003 * idle;
    const pyaw = -mix(0.095, 0.15, r) * this.mod.yaw * c1(ph - 0.02) * amp + dl * 0.55 + (this.shiftX / 0.026) * 0.04 * idle;
    const list = mix(0.07, 0.085, r) * this.mod.list * s1(ph + 0.1) * amp + (this.shiftX / 0.026) * 0.045 * idle;
    Q[B.hips].setFromAxisAngle(Y, pyaw + this.tw * 0.3).multiply(q1.setFromAxisAngle(Z, list - this.bank * 0.5 - this.jx * 0.3)).multiply(q2.setFromAxisAngle(X, 0.04 * m + lean * 0.45 + 0.34 * C + 0.5 * this.dip + this.jz * 0.3));
    const hipZ = lean * -0.02 + 0.09 * C;

    // ── 발
    const inv = (wx: number, wz: number, out: THREE.Vector3) => {
      const dx = wx - p.x, dz = wz - p.z;
      out.x = dx * cf - dz * sf;
      out.z = dx * sf + dz * cf;
    };
    const A = [v1, v2], pit = [0, 0], fyaw = [0, 0], te = [0, 0];
    const gy = (x: number, z: number) => clamp(ground(x, z), p.y - 0.42, p.y + 0.42);
    let top = 9;
    for (let i = 0; i < 2; i++) {
      const f = this.F[i], sg = i ? -1 : 1;
      if (jump) Object.assign(f, foot(), this.stand(p, sg));
      const u = (ph + (i ? 0.5 : 0)) % 1;
      this.fk(this.legAt(u, T, r, s, a), o);
      const by = u < T ? 0 : Math.sin((Math.PI * (u - T)) / (1 - T)); // 내딛는 발은 디딘 다리 곁을 스치듯 지나감
      const sx = sg * (mix(mix(0.092, 0.055, Math.min(1, s)), 0.04, r) * this.mod.width - 0.011 * by * (1 - r) * m);
      const mz = o[3] + mix(0.0, -0.03, r), mx = sx * fz + mz * fx, mzz = mz * fz - sx * fx;
      const wx = p.x + mx * cf + mzz * sf, wz = p.z - mx * sf + mzz * cf, wyaw = p.face + dl * 0.8 + sg * mix(0.105, 0.07, r);
      if (u < T) {
        if (!f.on) {
          f.on = true;
          f.lx = wx + f.ex;
          f.lz = wz + f.ez;
          f.lyaw = wyaw + f.eyaw;
        }
        f.ex = f.lx - wx;
        f.ez = f.lz - wz;
        f.eyaw = clamp(wrap(f.lyaw - wyaw), -0.6, 0.6);
        const e = Math.hypot(f.ex, f.ez), lim = 0.24;
        if (e > lim) {
          f.ex *= lim / e;
          f.ez *= lim / e;
          f.lx = wx + f.ex;
          f.lz = wz + f.ez;
        }
      } else {
        f.on = false;
        const q = Math.exp(-dt / 0.085);
        f.ex *= q;
        f.ez *= q;
        f.eyaw *= q;
      }
      const rx = wx + f.ex, rz = wz + f.ez, g = gy(rx, rz);
      const ws = u < T * 0.5 ? 1 : Math.max(1 - sm(T - 0.055 * (1 - r), T + mix(0.055, 0.03, r), u), sm(0.965, 1, u)); // 발끝은 툭 떼지 않고 무릎이 굽는 대로 살며시 떨어짐
      const [ht, dz] = roll(o[2]);
      const swing = Math.max(this.ys + Re[B.thighL].y + hy + o[1], g + ht + 0.012 + 0.012 * r);
      const cy = mix(swing, g + ht, ws);
      // 멈춰 서는 자리: 반 발짝씩 고쳐 디딤
      if (this.m > 0.55) {
        f.x = rx;
        f.z = rz;
        f.yaw = wyaw + f.eyaw;
        f.lift = Math.max(0, cy - g - ht);
        f.step = -1;
      } else {
        const st = this.stand(p, sg), o2 = this.F[1 - i];
        const off = Math.hypot(st.x - f.x, st.z - f.z) + Math.abs(wrap(st.yaw - f.yaw)) * 0.16;
        if (f.step < 0) {
          f.lift *= Math.exp(-dt / 0.06);
          if (off > (this.m > 0.1 ? 0.05 : 0.085) && (o2.step < 0 || o2.step > 0.8) && !go) {
            f.step = 0;
            f.sx = f.x;
            f.sz = f.z;
            f.syaw = f.yaw;
          }
        } else {
          f.step = Math.min(1, f.step + dt / (0.26 + Math.min(0.14, off * 0.3)));
          const e = sm(0, 1, f.step);
          f.x = mix(f.sx, st.x, e);
          f.z = mix(f.sz, st.z, e);
          f.yaw = f.syaw + wrap(st.yaw - f.syaw) * e;
          f.lift = Math.sin(Math.PI * f.step) * 0.055;
          if (f.step >= 1) f.step = -1;
        }
      }
      const ig = gy(f.x, f.z), ip = f.step >= 0 ? -0.28 * Math.sin(Math.PI * Math.min(1, f.step * 1.5)) : i ? -0.72 * C : 0; // 쪼그리면 뒷발꿈치가 들림
      pit[i] = mix(ip, o[2], m);
      const [iht, idz] = roll(ip);
      const wd = mix(idz, dz, m), yw = f.yaw + wrap(wyaw + f.eyaw - f.yaw) * m;
      const ax = mix(f.x, rx, m) + Math.sin(yw) * wd, az = mix(f.z, rz, m) + Math.cos(yw) * wd;
      inv(ax, az, A[i]);
      A[i].y = mix(ig + iht + f.lift, cy, m) - p.y;
      fyaw[i] = wrap(yw - p.face);
      te[i] = pit[i] < 0 ? Math.min(-pit[i] - tip(pit[i]), 0.95) * (m > 0.5 ? (u < T ? 1 : Math.max(0.25, 1 - sm(T, T + 0.13, u))) : 1) : 0.12 * m;
      // 이 발이 닿으려면 골반이 얼마나 높아도 되나
      v3.subVectors(Re[i ? B.thighR : B.thighL], Re[B.hips]).applyQuaternion(Q[B.hips]);
      const hx = v3.x + hipX, hz = v3.z + hipZ, dd = (A[i].x - hx) ** 2 + (A[i].z - hz) ** 2;
      const h = A[i].y + Math.sqrt(Math.max(0.05, REACH * REACH - dd)) - v3.y - Re[B.hips].y;
      top = Math.min(top, mix(h, h + 0.35, m * (1 - ws)));
    }
    const base = this.ys - p.y;
    const need = Math.min(0, top - (hy + base));
    this.drop += (need - this.drop) * damp(dt, need < this.drop ? 0.05 : 0.14);
    hy += base + this.drop;
    P[B.hips].set(Re[B.hips].x + hipX, Re[B.hips].y + hy, Re[B.hips].z + hipZ);

    for (let i = 0; i < 2; i++) {
      const [th, sh, ft, to] = i ? [B.thighR, B.shinR, B.footR, B.toeR] : [B.thighL, B.shinL, B.footL, B.toeL];
      const sg = i ? -1 : 1, H = P[th].subVectors(Re[th], Re[B.hips]).applyQuaternion(Q[B.hips]).add(P[B.hips]);
      const T_ = A[i], u = v3.subVectors(T_, H);
      let d = u.length();
      const da = REACH * mix(0.995, 0.985, r);
      if (d > da) {
        // 다 뻗기 직전부터 살살 (무릎이 톡 튕기지 않게)
        const e = da + (REACH - da) * (1 - Math.exp((da - d) / (REACH - da)));
        T_.copy(H).addScaledVector(u, e / d);
        d = e;
      }
      u.subVectors(T_, H).normalize();
      const ca = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), al = L1 * ca, pe = L1 * Math.sqrt(1 - ca * ca);
      const ky = mix(pyaw, fyaw[i], 0.6) + sg * 0.03;
      const pole = v4.set(Math.sin(ky), 0, Math.cos(ky));
      pole.addScaledVector(u, -pole.dot(u)).normalize();
      P[sh].copy(H).addScaledVector(u, al).addScaledVector(pole, pe);
      P[ft].copy(T_);
      const pl = new THREE.Vector3(Math.sin(ky), 0.05, Math.cos(ky));
      aim(Q[th], new THREE.Vector3().subVectors(P[sh], H), pl).multiply(this.invT);
      aim(Q[sh], new THREE.Vector3().subVectors(P[ft], P[sh]), pl).multiply(this.invS);
      Q[ft].setFromAxisAngle(Y, fyaw[i]).multiply(q1.setFromAxisAngle(X, -pit[i]));
      P[to].subVectors(Re[to], Re[ft]).applyQuaternion(Q[ft]).add(P[ft]);
      Q[to].setFromAxisAngle(Y, fyaw[i]).multiply(q1.setFromAxisAngle(X, -pit[i] - te[i]));
    }

    // ── 몸통·머리
    this.eyes(dt, t, m, v);
    const cyaw = mix(0.12, 0.21, r) * c1(ph - 0.045) * amp + dl * 0.25 + this.shift * -0.02 * idle + this.tw;
    const wob = Math.sin(t * 0.83 + 1) * 0.012;
    const ch = Q[B.chest].setFromAxisAngle(Y, cyaw + this.look.x * 0.16);
    if (C > 0.001) ch.premultiply(q1.setFromAxisAngle(Y, 0.3 * C));
    ch.multiply(q1.setFromAxisAngle(Z, -list * 0.45 - this.bank * 0.9 + wob * 0.4 - this.jx)).multiply(q2.setFromAxisAngle(X, lean + this.jz + 0.92 * C + 1.1 * this.dip + (act ? 0.07 * sm(1.6, 2, act.t) * (1 - sm(3.4, 3.9, act.t)) : 0) + 0.012 * breath * (idle * 0.8 + 0.3) - 0.012 - (1 - m) * 0.012));
    Q[B.spine].copy(Q[B.hips]).slerp(ch, 0.5);
    Q[B.head].setFromAxisAngle(Y, this.look.x + this.vyaw * 0.05 * m).multiply(q1.setFromAxisAngle(X, -this.look.y + lean * 0.25 + 0.012 * c1(2 * ph) * amp)).multiply(q2.setFromAxisAngle(Z, -this.bank * 0.25 + wob + this.jx * 0.35));
    Q[B.neck].copy(ch).slerp(Q[B.head], 0.5);
    const chain = (c: number, p0: number) => P[c].subVectors(Re[c], Re[p0]).applyQuaternion(Q[p0]).add(P[p0]);
    chain(B.spine, B.hips);
    chain(B.chest, B.spine);
    chain(B.neck, B.chest);
    chain(B.head, B.neck);

    // ── 팔: 같은 쪽 다리와 반대로
    for (let i = 0; i < 2; i++) {
      const [ua, fa, ha] = i ? [B.uarmR, B.farmR, B.handR] : [B.uarmL, B.farmL, B.handL];
      const sg = i ? -1 : 1, u = ph + (i ? 0.5 : 0) - 0.045;
      const w = Math.min(1.15, 0.35 + 0.42 * v) * m, fw = -c1(u);
      const run = 0.61 * fw + 0.07 * c1(2 * u) - 0.16, wk = armSwing(fw, w);
      let flex = mix(mix(-0.02 + 0.015 * Math.sin(t * 0.9 + i * 2), wk, m), run, r * m);
      let elb = mix(mix(0.1 + 0.02 * Math.sin(t * 0.6 + i), armBend(-c1(u - 0.06), w), m), 1.42 + 0.24 * fw, r * m);
      let abd = mix(mix(-0.075, -0.05, m), 0.12, r * m), tw = mix(0.05, 0.5, r * m);
      const up = 0.006 * breath * idle;
      chain(ua, B.chest);
      P[ua].y += up * 0.5;
      if (i && umbrella) {
        flex = 0.44 + 0.03 * fw * m;
        elb = 1.92;
        abd = 0.03;
        tw = 0.12;
        P[ua].y += 0.012;
      }
      Q[ua].copy(ch).multiply(q1.setFromAxisAngle(X, -flex)).multiply(q2.setFromAxisAngle(Z, sg * abd)).multiply(q1.setFromAxisAngle(Y, -sg * tw));
      Q[fa].copy(Q[ua]).multiply(q1.setFromAxisAngle(X, -elb));
      Q[ua].multiply(q2.setFromAxisAngle(Z, -sg * ARM)); // 벌려 지은 만큼 되돌림
      chain(fa, ua);
      q0.copy(Q[fa]);
      Q[fa].multiply(q2);
      chain(ha, fa);
      const hg = i && umbrella ? 0 : 1 - r * m; // 늘어뜨린 손: 손가락이 앞으로 모이지 않고 바지 옆을 따라 아래로
      Q[ha].copy(q0).multiply(q1.setFromAxisAngle(Y, sg * 0.1 * hg)).multiply(q1.setFromAxisAngle(X, i && umbrella ? 0.35 : 0.06 + 0.08 * hg - 0.12 * fw * w * (1 - r) + 0.1 * r * m)).multiply(q2.setFromAxisAngle(Z, sg * (0.35 * hg + 0.05 * r - ARM)));
      if (i && umbrella && this.rod) {
        // 위팔은 몸 가까이, 아래팔과 손은 우산대가 똑바로 서게. 걸음에 따라 위팔만 조금 흔들림
        const f = 0.04 + 0.03 * fw * m, a1 = hv1.set(-Math.sin(0.09), -Math.cos(0.09) * Math.cos(f), Math.sin(f)).normalize().applyQuaternion(ch);
        const a2 = hv2.subVectors(Re[ha], Re[fa]).normalize().applyQuaternion(this.rod.arm);
        aim(Q[ua], a1, hv3.copy(a2).addScaledVector(a1, -a2.dot(a1)).normalize()).multiply(this.invA[2]);
        chain(fa, ua);
        Q[fa].copy(this.rod.arm);
        chain(ha, fa);
        Q[ha].copy(this.rod.hand);
      }
      if (act) this.hold(act, i, C, ua, fa, ha);
    }
    if (act && act.t >= PICK.end) this.act = null;

    // ── 머리카락·치마 뒤처짐 (용수철)
    const tx = -(this.vx * cf - this.vz * sf) * 0.02 - this.vyaw * 0.012, tz = -(this.vx * sf + this.vz * cf) * 0.022;
    const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.swV.x += ((tx - this.sway.x) * 90 - this.swV.x * 9) * h;
      this.swV.z += ((tz - this.sway.z) * 90 - this.swV.z * 9) * h;
      this.swV.y += ((bob * -0.7 - this.rise * 0.022 - this.sway.y) * 160 - this.swV.y * 11) * h;
      this.sway.addScaledVector(this.swV, h);
    }
    this.sway.clampLength(0, 0.16);
  }

  /** 줍기: 손끝이 갈 자리로 팔을 굽히고(어깨-팔꿈치-손목), 쿠폰을 손끝에 붙임 */
  private hold(act: Act, i: number, C: number, ua: number, fa: number, ha: number) {
    const t = act.t, P = this.pos, Q = this.rot, B = BONE, sg = i ? -1 : 1, k = KEY;
    let w: number;
    if (i) {
      track(HAND_R(act.y, act.z, act.pack, act.hand), t, k);
      w = sm(0.15, 0.6, t) * (1 - sm(3.6, PICK.end, t));
    } else {
      // 쪼그린 동안은 왼 무릎을 짚고, 일어서며 두 손으로 받쳐 듦
      const u = act.hand ? 1 : sm(1.15, PICK.show, t), kn = P[B.shinL];
      track(HAND_L, Math.max(t, PICK.show), k);
      const g = [kn.x - 0.03, kn.y + 0.075, kn.z + 0.05, -0.25, -0.55, 0.8, -1, 0.1, 0];
      for (let j = 0; j < 9; j++) k[j] = mix(g[j], k[j], u);
      w = (act.hand ? sm(1.1, PICK.show, t) : sm(0.35, 0.85, t)) * (1 - sm(3.45, PICK.end - 0.1, t));
      if (act.pack) w *= 1 - sm(2.35, 2.75, t);
    }
    if (w <= 0) return;
    const [L1a, L2a] = this.armL, S = P[ua];
    const dir = hv1.set(k[3], k[4], k[5]).normalize();
    const T = hv2.set(k[0], k[1], k[2]).addScaledVector(dir, -0.155); // 손목
    const u = hv3.subVectors(T, S), d = Math.min(u.length(), (L1a + L2a) * 0.995);
    u.normalize();
    T.copy(S).addScaledVector(u, d);
    const ca = clamp((L1a * L1a + d * d - L2a * L2a) / (2 * L1a * d), -1, 1);
    const over = i && act.pack ? sm(2.45, 2.85, t) * (1 - sm(3.4, 3.7, t)) : 0; // 어깨 너머로 넘길 땐 팔꿈치가 위로
    const pole = hv4.set(sg * mix(0.75, 1.15, over), mix(-0.75, 0.85, over), mix(-0.55 + 0.35 * C, 0.25, over));
    pole.addScaledVector(u, -pole.dot(u)).normalize();
    const E = hv5.copy(S).addScaledVector(u, L1a * ca).addScaledVector(pole, L1a * Math.sqrt(1 - ca * ca));
    const a1 = hv6.subVectors(E, S).normalize(), a2 = hv7.subVectors(T, E).normalize();
    const f1 = hv8.copy(a2).addScaledVector(a1, -a2.dot(a1)).normalize(); // 팔이 굽는 쪽
    const n = i ? 2 : 0;
    Q[ua].slerp(aim(hq, a1, f1).multiply(this.invA[n]), w);
    const c = clamp(a1.dot(a2), -1, 1), s = Math.sqrt(1 - c * c);
    const f2 = hv9.copy(f1).multiplyScalar(c).addScaledVector(a1, -s);
    // 아래팔 비틂은 손과 어깨 사이 절반쯤
    f2.lerp(hv10.set(k[6], k[7], k[8]).normalize(), 0.45);
    aim(hq2, a2, f2).multiply(this.invA[n + 1]);
    P[fa].subVectors(this.rest[fa], this.rest[ua]).applyQuaternion(Q[ua]).add(P[ua]);
    Q[fa].slerp(hq2, w);
    P[ha].subVectors(this.rest[ha], this.rest[fa]).applyQuaternion(Q[fa]).add(P[fa]);
    Q[ha].slerp(aim(hq, dir, hv10).multiply(this.invA[n + 1]), w);
    if (!i) return;
    // 쿠폰
    const tk = this.ticket;
    tk.k = t < PICK.grab - 0.06 || t > PICK.stow + 0.12 ? 0 : 1 - 0.55 * sm(PICK.stow - 0.12, PICK.stow + 0.1, t);
    track(TICKET(act.pack), t, k);
    tk.p.set(k[0], k[1], k[2]).add(P[ha]).addScaledVector(dir, 0.155);
    const nz = hv5.set(k[3], k[4], k[5]).normalize(), nx = hv6.crossVectors(Y, nz).normalize(), ny = hv7.crossVectors(nz, nx);
    tk.q.setFromRotationMatrix(m1.makeBasis(nx, ny, nz)).multiply(hq.setFromAxisAngle(Z, (k[6] * Math.PI) / 180));
  }

  /** 서 있을 때 두 발 자리 */
  private stand(p: GaitIn, sg: number) {
    const st = this.act && !this.act.hand ? sm(0, 0.02, this.act.t) * (1 - sm(1.35, 1.4, this.act.t)) : 0; // 줍는 동안 왼발은 반걸음 앞
    const x = sg * 0.103, z = sg * 0.022 + (sg > 0 ? 0.3 : -0.05) * st, c = Math.cos(p.face), s = Math.sin(p.face);
    return { x: p.x + x * c + z * s, z: p.z - x * s + z * c, yaw: p.face + sg * 0.13 };
  }
  /** 걷기 시작: 뒤에 있는 발부터 뗌 */
  private start() {
    const s = Math.sin(this.face), c = Math.cos(this.face), a = this.F[0], b = this.F[1];
    const left = a.x * s + a.z * c <= b.x * s + b.z * c;
    this.ph = left ? WALK.T - 0.02 : WALK.T - 0.52;
    for (const f of this.F) {
      f.on = false;
      f.ex = f.ez = f.eyaw = 0;
    }
  }
  /** 시선·눈 깜빡임 */
  private eyes(dt: number, t: number, m: number, v: number) {
    if (t > this.lookAt) {
      const calm = m < 0.5;
      this.lookAt = t + (calm ? 1.8 + Math.random() * 3.4 : 2.5 + Math.random() * 4);
      const far = Math.random();
      this.lookTo.set((Math.random() - 0.5) * (calm ? (far < 0.35 ? 1.25 : 0.5) : v > 3 ? 0.1 : 0.42), (Math.random() - 0.45) * (calm ? 0.24 : 0.1));
      if (Math.random() < 0.45) this.blinkAt = Math.min(this.blinkAt, t + 0.05);
    }
    const act = this.act, eye = this.eye;
    if (eye) this.lookTo.set(clamp(eye.x * 0.45, -0.5, 0.5), eye.y * 0.5);
    if (act && act.t < 3.7) {
      // 물건 → 손에 든 쿠폰 → 가방을 차례로 봄
      track(act.hand ? EYES_HAND : EYES, act.t, KEY);
      this.lookTo.set(KEY[0], KEY[1]);
      this.lookAt = t + 0.6;
    }
    const k = damp(dt, act ? 0.13 : 0.32);
    this.look.x += (this.lookTo.x - this.look.x) * k;
    this.look.y += (this.lookTo.y - this.look.y) * k;
    // 눈이 먼저 가고 머리가 따라감 + 잔떨림
    const j = Math.floor(t * 1.7), jx = (Math.sin(j * 12.99) * 43758.5) % 1, jy = (Math.sin(j * 78.2) * 12543.1) % 1;
    const ex = eye ? eye.x - this.look.x : (this.lookTo.x - this.look.x) * 0.9, ey = eye ? eye.y - this.look.y : (this.lookTo.y - this.look.y) * 0.9, je = eye ? 0.4 : 1;
    const gx = clamp(ex + jx * 0.03 * je, -0.42, 0.42), gy = clamp(ey + jy * 0.02 * je, -0.25, 0.25);
    this.gaze.x += (gx - this.gaze.x) * damp(dt, 0.03);
    this.gaze.y += (gy - this.gaze.y) * damp(dt, 0.03);
    const b = t - this.blinkAt;
    if (b > 0.24) this.blinkAt = t + 1.6 + Math.random() * 3.8;
    this.blink = b < 0 ? 0 : b < 0.07 ? sm(0, 0.07, b) : 1 - sm(0.09, 0.23, b);
  }
}
