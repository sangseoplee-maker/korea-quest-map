/** 공중에 뜬 동안의 몸짓: 제자리 뛰기, 달리며 뛰기, 손 짚고 넘기, 짚고 올라서기, 하늘 날기.
 *  걸음 계산(gait.ts)이 끝난 자세 위에 덧씌우고(섞는 정도 w), 뜨고 내릴 때는 걸음 자세로 자연스럽게 이어짐.
 *  자리·각도는 gait.ts와 같은 약속: 앞 +z, 왼쪽 +x, 위 +y */
import * as THREE from "three";
import { aim, BONE, L1, L2, type Gait } from "./gait";

export type AirKind = "jump" | "stride" | "vault" | "climb" | "soar" | "flight";
export interface Air {
  kind: AirKind;
  /** 0 발을 뗌 ~ 1 디딤. flight는 0 떠 있음 ~ 1 앞으로 뻗어 낢 ~ 1.35 두 팔을 다 뻗음 */
  s: number;
  /** 걸음 자세와 섞는 정도 0~1 */
  w: number;
  /** 1 왼 다리가 앞(오른손을 짚음), -1 반대 */
  side: 1 | -1;
  /** 손으로 짚는 자리 (세계)와 짚은 정도 0~1 */
  hand: [number, number, number] | null;
  grip: number;
  /** 뛰기 전·내려선 뒤 무릎을 굽힌 정도 (m) */
  dip: number;
  /** 몸 전체를 엉덩이 둘레로 기울임 (rad): 앞으로 눕기, 가는 쪽을 축으로 돌기 (flight) */
  root?: { pitch: number; roll: number };
  /** 머리카락·치마에 부는 바람 (몸 기준, m) */
  wind?: THREE.Vector3;
}

const R = Math.PI / 180;
// 때, 왼 다리(엉덩이 굽힘·무릎·발목), 오른 다리(같음), 골반(앞으로·왼쪽으로 눕힘·돌림), 가슴(같음), 머리 앞으로,
// 왼팔(앞으로·벌림·팔꿈치), 오른팔(같음). 모두 도. 짚고 넘기는 오른손을 짚고 다리를 왼쪽으로 넘기는 자세
const POSE: Record<AirKind, number[][]> = {
  jump: [
    [0, 8, 14, -32, 2, 10, -34, 6, 0, 0, 2, 0, 0, -8, 62, 14, 40, 56, 14, 46],
    [0.22, 40, 62, -26, 28, 56, -28, 9, 0, 0, 6, 0, 0, -4, 96, 26, 38, 88, 26, 44],
    [0.5, 66, 92, -12, 52, 84, -14, 13, 0, 0, 12, 0, 0, 6, 62, 42, 42, 58, 42, 46],
    [0.78, 44, 48, -4, 36, 48, -8, 10, 0, 0, 10, 0, 0, 12, 30, 44, 38, 28, 44, 40],
    [1, 24, 26, -4, 20, 28, -8, 8, 0, 0, 8, 0, 0, 10, 14, 30, 34, 12, 30, 36],
  ],
  stride: [
    [0, 62, 78, -4, -20, 12, -34, 5, 0, -9, 7, 0, 12, -4, -34, 14, 74, 48, 10, 84],
    [0.25, 88, 86, -6, -16, 44, -28, 7, 0, -10, 10, 0, 14, 0, -40, 22, 66, 62, 14, 76],
    [0.5, 86, 62, 0, 12, 92, -18, 8, 0, -5, 13, 0, 7, 4, -20, 34, 58, 44, 24, 64],
    [0.78, 54, 24, 4, 32, 100, -12, 8, 0, 3, 12, 0, -5, 6, 14, 28, 62, 6, 26, 66],
    [1, 30, 14, 4, 22, 82, -10, 8, 0, 6, 10, 0, -10, 4, 34, 14, 76, -22, 14, 76],
  ],
  vault: [
    [0, 46, 62, -6, -14, 16, -32, 14, 6, 0, 24, -2, -8, -8, 24, 34, 40, 52, 8, 30],
    [0.24, 74, 78, -14, 34, 52, -26, 20, 40, 6, 34, 16, -10, -14, 34, 62, 36, 40, 8, 8],
    [0.48, 80, 58, -16, 66, 74, -20, 18, 64, 10, 30, 22, -4, -12, 24, 78, 34, 14, 10, 6],
    [0.74, 62, 44, -6, 56, 80, -14, 12, 30, 6, 20, 8, 4, 0, 18, 58, 38, -26, 16, 14],
    [1, 30, 18, 2, 18, 56, -12, 8, 0, 0, 12, 0, 0, 6, 16, 30, 40, -8, 20, 34],
  ],
  climb: [
    [0, 24, 34, -30, 6, 18, -34, 12, 0, 0, 20, 0, 0, -16, 82, 10, 40, 82, 10, 40],
    [0.3, 74, 96, -20, 48, 78, -24, 24, 4, 0, 40, 0, 0, -26, 66, 14, 24, 66, 14, 24],
    [0.58, 108, 122, -6, 84, 112, -16, 34, 4, 0, 50, 0, 0, -30, 40, 16, 18, 40, 16, 18],
    [0.82, 98, 112, 4, 78, 104, -8, 28, 0, 0, 38, 0, 0, -18, 12, 24, 30, 12, 24, 30],
    [1, 66, 78, 4, 56, 74, 0, 18, 0, 0, 24, 0, 0, -6, 4, 26, 34, 4, 26, 34],
  ],
  // 높은 점프: 팔을 쳐들며 솟고(0~0.4), 꼭대기에서 몸을 모았다가(0.5), 팔을 벌려 균형을 잡으며 내려와(0.85) 발을 뻗음
  soar: [
    [0, 8, 12, -38, -14, 10, -40, 2, 0, 0, -6, 0, 0, -16, 128, 16, 18, 118, 16, 22],
    [0.16, 58, 84, -30, -10, 26, -40, 2, 0, -4, -4, 0, 4, -14, 160, 14, 14, 112, 22, 40],
    [0.36, 70, 98, -24, 2, 46, -34, 6, 0, -4, 2, 0, 3, -6, 142, 26, 18, 84, 38, 40],
    [0.5, 78, 104, -14, 44, 88, -20, 14, 0, 0, 12, 0, 0, 4, 74, 58, 30, 62, 60, 34],
    [0.7, 52, 70, -6, 30, 66, -10, 10, 0, 0, 14, 0, 0, 16, 34, 84, 24, 28, 84, 26],
    [0.88, 38, 40, 0, 22, 38, -2, 8, 0, 0, 12, 0, 0, 18, 30, 74, 26, 24, 74, 28],
    [1, 30, 34, 2, 20, 34, 0, 10, 0, 0, 12, 0, 0, 12, 22, 46, 32, 18, 46, 32],
  ],
  // 몸 전체를 눕히는 것은 root.pitch가 맡고, 여기서는 곧게 선 몸을 기준으로 적음
  flight: [
    [0, 5, 10, -36, 24, 56, -34, 3, 0, 0, -2, 0, 0, 5, 8, 24, 20, 12, 26, 24],
    [0.4, 2, 8, -46, 14, 46, -42, 2, 0, 3, -4, 0, 5, -14, -16, 20, 14, 70, 14, 46],
    [1, -5, 5, -58, 6, 30, -56, -3, 0, 6, -10, -5, 12, -46, -12, 9, 14, 170, -2, 5],
    [1.35, -5, 4, -60, -3, 8, -60, -3, 0, 0, -12, 0, 0, -48, 168, 0, 6, 170, 0, 5],
  ],
};
const K = new Float64Array(20);
/** 자세 사이를 끊김 없이 이음 (지나는 자세에서 멈칫하지 않게) */
function at(k: number[][], s: number) {
  let i = 0;
  while (i < k.length - 2 && s > k[i + 1][0]) i++;
  const a = k[i], b = k[i + 1], h = b[0] - a[0], u = Math.min(1, Math.max(0, (s - a[0]) / h)), u2 = u * u, u3 = u2 * u;
  const p = k[i - 1], n = k[i + 2];
  for (let j = 1; j < a.length; j++) {
    const da = p ? (b[j] - p[j]) / (b[0] - p[0]) : (b[j] - a[j]) / h, db = n ? (n[j] - a[j]) / (n[0] - a[0]) : (b[j] - a[j]) / h;
    K[j - 1] = (a[j] * (2 * u3 - 3 * u2 + 1) + da * h * (u3 - 2 * u2 + u) + b[j] * (3 * u2 - 2 * u3) + db * h * (u3 - u2)) * R;
  }
}

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const V = () => new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), F = new THREE.Quaternion(), U = new THREE.Quaternion();
const u = V(), f = V(), T = V(), S = V(), E = V(), a1 = V(), a2 = V(), f1 = V(), f2 = V(), pole = V(), hip = V();
const O = Array.from({ length: 19 }, () => new THREE.Quaternion()), OP = Array.from({ length: 19 }, V), Q0 = Array.from({ length: 19 }, () => new THREE.Quaternion());
const turn = (out: THREE.Quaternion, yaw: number, roll: number, pitch: number) => out.setFromAxisAngle(Y, yaw).multiply(q1.setFromAxisAngle(Z, roll)).multiply(q2.setFromAxisAngle(X, pitch));

/** g에 든 걸음 자세를 공중 자세로 바꿈. p = 아바타 자리·얼굴 쪽, umbrella면 오른팔은 우산을 든 채로 */
export function fly(g: Gait, a: Air, p: { x: number; y: number; z: number; face: number }, umbrella: boolean) {
  if (a.w <= 0.001) return;
  const B = BONE, P = g.pos, Q = g.rot, Re = g.rest, m = a.side, w = a.w;
  at(POSE[a.kind], a.s);
  for (let i = 0; i < 19; i++) {
    O[i].copy(Q[i]);
    OP[i].copy(P[i]);
  }
  // ── 새 자세의 뼈 방향 (Q0). m이 -1이면 좌우를 뒤집음
  const chest0 = O[B.chest];
  turn(Q0[B.hips], K[8] * m, K[7] * m, K[6]);
  turn(Q0[B.chest], K[11] * m + (g.look.x * 0.1), K[10] * m, K[9]);
  Q0[B.spine].copy(Q0[B.hips]).slerp(Q0[B.chest], 0.5);
  turn(Q0[B.head], g.look.x * 0.6, K[10] * m * 0.25, K[12]);
  Q0[B.neck].copy(Q0[B.chest]).slerp(Q0[B.head], 0.5);
  F.setFromAxisAngle(Y, K[8] * m).multiply(q1.setFromAxisAngle(Z, K[7] * m)); // 다리는 골반의 돌림·눕힘만 따라감
  for (let i = 0; i < 2; i++) {
    const [th, sh, ft, to] = i ? [B.thighR, B.shinR, B.footR, B.toeR] : [B.thighL, B.shinL, B.footL, B.toeL];
    const o = (i === 0) === (m > 0) ? 0 : 3, h = K[o], k = h - K[o + 1], out = (i ? -1 : 1) * 0.07;
    u.set(out, -Math.cos(h), Math.sin(h)).normalize().applyQuaternion(F);
    f.set(0, Math.sin(h), Math.cos(h)).applyQuaternion(F);
    aim(Q0[th], u, f).multiply(g.invT);
    u.set(out * 0.4, -Math.cos(k), Math.sin(k)).normalize().applyQuaternion(F);
    f.set(0, Math.sin(k), Math.cos(k)).applyQuaternion(F);
    aim(Q0[sh], u, f).multiply(g.invS);
    Q0[ft].copy(F).multiply(q1.setFromAxisAngle(X, -(k + K[o + 2])));
    Q0[to].copy(F).multiply(q1.setFromAxisAngle(X, -(k + K[o + 2]) - Math.max(0, -K[o + 2]) * 0.4));
  }
  for (let i = 0; i < 2; i++) {
    const [ua, fa, ha] = i ? [B.uarmR, B.farmR, B.handR] : [B.uarmL, B.farmL, B.handL], sg = i ? -1 : 1;
    if (i && umbrella) {
      // 우산 든 팔: 몸통에서 본 자세 그대로
      U.copy(chest0).invert().premultiply(Q0[B.chest]);
      for (const b of [ua, fa, ha]) Q0[b].copy(U).multiply(O[b]);
      continue;
    }
    const o = (i === 0) === (m > 0) ? 13 : 16;
    Q0[ua].copy(Q0[B.chest]).multiply(q1.setFromAxisAngle(X, -K[o])).multiply(q2.setFromAxisAngle(Z, sg * K[o + 1])).multiply(q1.setFromAxisAngle(Y, -sg * 0.15));
    Q0[fa].copy(Q0[ua]).multiply(q1.setFromAxisAngle(X, -K[o + 2]));
    q2.setFromAxisAngle(Z, -sg * ARM);
    Q0[ua].multiply(q2);
    Q0[ha].copy(Q0[fa]).multiply(q1.setFromAxisAngle(X, -0.12)).multiply(q2);
    Q0[fa].multiply(q2);
  }
  // ── 섞고, 뼈 길이대로 다시 이음
  for (let i = 0; i < 19; i++) Q[i].slerpQuaternions(O[i], Q0[i], w);
  hip.copy(Re[B.hips]);
  P[B.hips].lerp(hip, w);
  const keep = 1 - Math.min(1, w * 5); // 막 섞이기 시작할 땐 걸음 계산의 자리 그대로
  for (const [c, q] of LINKS) {
    P[c].subVectors(Re[c], Re[q]).applyQuaternion(Q[q]).add(P[q]);
    if (keep) P[c].lerp(OP[c], keep);
  }
  // ── 손 짚기
  if (!a.hand || a.grip <= 0.001) return;
  const c = Math.cos(p.face), s = Math.sin(p.face), dx = a.hand[0] - p.x, dz = a.hand[2] - p.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c, ly = a.hand[1] - p.y;
  for (let i = 0; i < 2; i++) {
    if (a.kind === "climb" ? i && umbrella : (i === 1) !== m > 0) continue;
    const off = a.kind === "climb" ? (i ? -0.2 : 0.2) : 0;
    plant(g, i, T.set(lx + off, ly + 0.055, lz), a.grip * w);
  }
}
/** 손목을 T(아바타 기준)에 두고 손바닥을 아래로 짚음 */
function plant(g: Gait, i: number, T: THREE.Vector3, w: number) {
  const B = BONE, P = g.pos, Q = g.rot, Re = g.rest, sg = i ? -1 : 1;
  const [ua, fa, ha] = i ? [B.uarmR, B.farmR, B.handR] : [B.uarmL, B.farmL, B.handL], [la, lb] = g.armL;
  S.copy(P[ua]);
  T.z -= 0.06; // 손목은 손바닥 뒤
  u.subVectors(T, S);
  const d = Math.min(u.length(), (la + lb) * 0.997), far = Math.max(0, u.length() - d);
  w *= 1 - Math.min(1, far / 0.22); // 팔이 안 닿으면 놓음
  if (w <= 0) return;
  u.normalize();
  T.copy(S).addScaledVector(u, d);
  const ca = Math.max(-1, Math.min(1, (la * la + d * d - lb * lb) / (2 * la * d)));
  pole.set(sg * 0.9, 0.1, -0.6);
  pole.addScaledVector(u, -pole.dot(u)).normalize();
  E.copy(S).addScaledVector(u, la * ca).addScaledVector(pole, la * Math.sqrt(1 - ca * ca));
  a1.subVectors(E, S).normalize();
  a2.subVectors(T, E).normalize();
  f1.copy(a2).addScaledVector(a1, -a2.dot(a1));
  if (f1.lengthSq() < 1e-6) f1.copy(pole).negate();
  f1.normalize();
  const n = i ? 2 : 0, cs = Math.max(-1, Math.min(1, a1.dot(a2))), sn = Math.sqrt(1 - cs * cs);
  Q[ua].slerp(aim(q1, a1, f1).multiply(g.invA[n]), w);
  P[fa].subVectors(Re[fa], Re[ua]).applyQuaternion(Q[ua]).add(P[ua]);
  f2.copy(f1).multiplyScalar(cs).addScaledVector(a1, -sn);
  f2.lerp(f.set(sg * -0.2, 0.2, 1).normalize(), 0.45);
  Q[fa].slerp(aim(q1, a2, f2).multiply(g.invA[n + 1]), w);
  P[ha].subVectors(Re[ha], Re[fa]).applyQuaternion(Q[fa]).add(P[fa]);
  // 손가락은 앞으로, 손바닥은 아래로 (엄지 쪽이 안쪽)
  Q[ha].slerp(aim(q1, u.set(sg * 0.35, -0.12, 0.93).normalize(), f.set(-sg, 0, 0.3)).multiply(g.invA[n + 1]), w);
}
const ARM = 0.5; // gait.ts와 같음
const b = BONE;
const LINKS: [number, number][] = [
  [b.spine, b.hips], [b.chest, b.spine], [b.neck, b.chest], [b.head, b.neck],
  [b.thighL, b.hips], [b.shinL, b.thighL], [b.footL, b.shinL], [b.toeL, b.footL], [b.thighR, b.hips], [b.shinR, b.thighR], [b.footR, b.shinR], [b.toeR, b.footR],
  [b.uarmL, b.chest], [b.farmL, b.uarmL], [b.handL, b.farmL], [b.uarmR, b.chest], [b.farmR, b.uarmR], [b.handR, b.farmR],
];
/** 엉덩이 높이에서 발까지 (서 있을 때) — 넘을 높이를 정할 때 씀 */
export const HIP = L1 + L2 + 0.085;
