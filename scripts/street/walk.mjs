/** 군중 걸음 굽기 → public/street/walk.pack
 *    node --experimental-strip-types scripts/street/walk.mjs
 *  내 아바타의 걸음 계산(src/components/map/street/gait.ts)을 사람 유형·빠르기마다 한 주기씩 돌려
 *  뼈대 16개의 자리·방향을 표로 남김. 앱은 이 표를 그림 한 장으로 올려 셰이더가 사람마다 몸을 움직임 (street/walkers.ts).
 *  줄 순서: 걸음 유형 × 뼈 × [방향, 자리] × 빠르기 4, 그 뒤에 서 있는 유형 × 뼈 × [방향, 자리]. 가로 64칸 = 한 주기(서 있기는 12초) */
import * as THREE from "three";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { armBend, armSwing, BONE as B, Gait, HABIT } from "../../src/components/map/street/gait.ts";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "public", "street", "walk.pack");
const W = 64, SPEEDS = [0.45, 0.9, 1.35, 1.8], JOG = [2.2, 2.6, 3.0, 3.4], IDLE = 12;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mir = (v) => V(-v.x, v.y, v.z);
// 군중 모형의 쉬는 자세 관절 (scripts/street/people.py). 왼쪽 = +x
const HIP = V(0.092, 0.93, 0), KNEE = V(0.1, 0.505, 0.018), ANK = V(0.104, 0.085, -0.012), TOE = V(0.108, 0.03, 0.082);
const SHO = V(0.176, 1.415, -0.012), ELB = V(0.236, 1.135, -0.034), WRI = V(0.254, 0.885, 0.03);
const HAND = V(0.254, 0.815, 0.048); // 휴대폰을 얹는 자리
const GRIP = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "grip.json"), "utf8")); // 막대를 감아쥔 손 (griphand.py)
const ARM = 0.5, spread = (v) => v.clone().sub(SHO).applyAxisAngle(V(0, 0, 1), ARM).add(SHO); // gait.ts는 팔을 벌린 몸을 받음
const rest = [];
const put = (k, v) => (rest[B[k]] = v);
put("hips", V(0, 0.95, 0)); put("spine", V(0, 1.07, -0.012)); put("chest", V(0, 1.22, -0.018)); put("neck", V(0, 1.475, -0.022)); put("head", V(0, 1.565, -0.004));
for (const [n, v] of [["thigh", HIP], ["shin", KNEE], ["foot", ANK], ["toe", TOE], ["uarm", SHO], ["farm", spread(ELB)], ["hand", spread(WRI)]]) {
  put(n + "L", v.clone());
  put(n + "R", mir(v));
}
/** 표에 넣는 뼈 (앱 셰이더와 같은 순서) */
const BONES = ["hips", "spine", "chest", "head", "thighL", "shinL", "footL", "toeL", "thighR", "shinR", "footR", "toeR", "uarmL", "farmL", "uarmR", "farmR"];

const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const Q = (a, r) => new THREE.Quaternion().setFromAxisAngle(a, r);
const c1 = (x) => Math.cos(2 * Math.PI * x), s1 = (x) => Math.sin(2 * Math.PI * x);
const mix = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 뻗은 쪽 u, 앞 f → 돌림 (쉬는 자세 기준은 따로 곱함) */
function aim(u, f) {
  const y = u.clone().negate().normalize(), z = f.clone().addScaledVector(y, -f.dot(y)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z));
}

// ───────── 바탕 걸음: 남·여·조깅 × 빠르기, 서 있기
const MOD = { ...HABIT, j: { list: 1, yaw: 1, width: 1, cad: 1 } };
function still(g) {
  g.look.set(0, 0);
  g.lookTo.set(0, 0);
  g.lookAt = 1e9;
}
const snap = (g) => ({ P: g.pos.map((p) => p.clone()), Q: g.rot.map((q) => q.clone()) });
function walkBase(mod, v) {
  const g = new Gait(rest);
  g.mod = MOD[mod];
  still(g);
  let z = 0, dt = 1 / 120;
  const cadOf = () => {
    const p = g.ph;
    z += v * dt;
    g.update(dt, { x: 0, y: 0, z, face: 0 }, () => 0, false);
    return ((g.ph - p + 1) % 1) / dt;
  };
  let cad = 0;
  for (let i = 0; i < 120 * 5; i++) cad = cadOf();
  // 표 칸에 꼭 맞는 걸음 간격으로 바꿔 몇 주기 더
  dt = 1 / (cad * W * 2);
  g.ph = Math.round(g.ph * W * 2) / (W * 2);
  while (Math.abs(((g.ph + 0.5 / W) % 1) - 0.5 / W) > 1e-3) cadOf();
  for (let i = 0; i < W * 2 * 4; i++) cadOf();
  const f = [];
  for (let i = 0; i < W; i++) {
    f.push({ u: i / W, m: 1, v, ...snap(g) });
    cadOf();
    cadOf();
  }
  return { f, stride: v / cad };
}
function idleBase(fem) {
  const g = new Gait(rest);
  g.mod = MOD[fem ? "f" : "m"];
  still(g);
  g.t = 0;
  g.shiftAt = 3;
  const dt = IDLE / W / 24, all = [];
  const rnd = Math.random;
  Math.random = () => 1 / 6; // 6초마다 짝다리를 바꿈 → 12초에 한 바퀴
  for (let i = 0; i < W * 4; i++) {
    for (let k = 0; k < 24; k++) {
      g.blinkAt = 1e9;
      g.update(dt, { x: 0, y: 0, z: 0, face: 0 }, () => 0, false);
    }
    all.push(snap(g));
  }
  Math.random = rnd;
  // 처음과 끝을 이어 붙임
  const f = [];
  for (let i = 0; i < W; i++) {
    const a = all[W * 2 + i], b = all[W * 3 + i], t = sm(0, 1, i / W);
    f.push({ u: i / W, m: 0, v: 0, P: a.P.map((p, k) => b.P[k].clone().lerp(p, t)), Q: a.Q.map((q, k) => b.Q[k].clone().slerp(q, t)) });
  }
  return { f };
}

// ───────── 윗몸·팔
const swing = (k = 1, o = {}) => (c, sg) => {
  const u = c.u + (sg < 0 ? 0.5 : 0) - 0.045, w = Math.min(1.15, 0.35 + 0.42 * c.v) * c.m * k, fw = -c1(u);
  const t = c.u;
  return {
    flex: mix(-0.02 + 0.015 * s1(2 * t + (sg < 0 ? 0.3 : 0)), armSwing(fw, w), c.m) + (o.flex ?? 0),
    elb: mix(0.12 + 0.02 * s1(t + (sg < 0 ? 0.2 : 0)), 0.01 + armBend(-c1(u - 0.06), w), c.m) + (o.elb ?? 0),
    abd: mix(-0.075, -0.05, c.m) + (o.abd ?? 0),
    tw: 0.05 + (o.tw ?? 0),
  };
};
const jog = (c, sg) => {
  const fw = -c1(c.u + (sg < 0 ? 0.5 : 0) - 0.045);
  return { flex: 0.52 * fw - 0.12, elb: 1.45 + 0.2 * fw, abd: 0.1, tw: 0.45 };
};
/** 손이 닿을 자리(가슴에서 재지 않고 쉬는 몸 자리로 적음)와 팔꿈치가 가는 쪽. sway: 걸음 따라 앞뒤로 */
const reach = (x, y, z, px, py, pz, move) => (c, sg) => ({ ik: V(sg * x, y, z).add(move ? move(c, sg) : V(0, 0.004 * c1(2 * c.u), 0.012 * c.m * c1(c.u + (sg > 0 ? 0.5 : 0)))), pole: V(sg * px, py, pz) });
const pocket = reach(0.178, 1.05, -0.005, 0.6, 0, -1);
const strap = reach(0.158, 1.225, 0.135, 0.42, -1, -0.3);
const tote = (c, sg) => (sg > 0 ? reach(0.205, 1.215, 0.125, 0.45, -1, -0.5)(c, sg) : null);
const phone = reach(0.115, 1.145, 0.215, 0.4, -1, -0.5);
const clasp = reach(0.085, 1.045, 0.19, 0.9, -0.3, -0.5);
const front = reach(0.086, 0.985, 0.185, 0.9, -0.1, -0.6);
const back = reach(0.088, 1.01, -0.15, 1, 0.1, -0.45);
/** 막대를 쥔 팔: 위팔만 정하면 아래팔은 막대가 똑바로 서는 방향으로 (우산은 몸 가까이, 팻말은 조금 앞으로) */
const carry = (flex, abd) => () => ({ flex, abd, rod: true });
const umb = carry(0.04, 0.09), sign = carry(0.3, 0.16);
const pair = (l, r) => (c, sg) => (sg > 0 ? l : r)(c, sg);
const M = swing(1), F = swing(0.82, { elb: 0.07, abd: 0.01 });
const talk = (c, sg) => {
  // 말하며 오른손 놀리기: 12초에 두 번쯤 손을 들어 올림
  if (sg > 0) return swing(1, { elb: 0.12 })(c, sg);
  const t = c.u, up = sm(0.06, 0.12, t) * (1 - sm(0.36, 0.43, t)) + 0.8 * sm(0.56, 0.62, t) * (1 - sm(0.8, 0.88, t));
  const beat = up * 0.035 * s1(t * 11);
  return { ik: V(mix(-0.235, -0.2 + 0.05 * s1(t * 5) * up, up), mix(0.87, 1.14, up) + beat, mix(0.06, 0.27, up)), pole: V(-0.6, -0.8, -0.5) };
};
// 팻말을 든 채 왼손으로 쿠폰 건네기 (한 번에 2초: 내밂 → 기다림 → 거둠, 나머지는 그냥 서 있음. 자리는 앱이 직접 넘김)
const GIVE = [0.035, 0.1, 0.16];
const give = (c, sg) => {
  if (sg < 0) return sign();
  const k = sm(0, GIVE[0], c.u) * (1 - sm(GIVE[1], GIVE[2], c.u));
  return { ik: V(mix(0.235, 0.06, k), mix(0.87, 1.13, k) + 0.05 * Math.sin(Math.PI * k), mix(0.06, 0.42, k)), pole: V(0.6, -0.8, -0.5) };
};
/** head: 고개 숙임, stoop: 등 굽힘 */
const WALKS = [
  ["m", "m", M], ["f", "f", F], ["pocket", "m", pocket], ["tote", "f", (c, sg) => tote(c, sg) ?? F(c, sg)], ["strap", "m", strap], ["clasp", "f", clasp], ["umb", "m", pair(M, umb)], ["jog", "j", jog],
  ["phone", "m", pair(swing(0.7), phone), { head: 0.42, stoop: 0.05 }], ["pocketF", "f", pocket], ["phoneF", "f", pair(swing(0.6, { elb: 0.07 }), phone), { head: 0.42, stoop: 0.05 }], ["umbF", "f", pair(F, umb)], ["back", "m", back, { head: -0.02, stoop: -0.03 }], ["toteM", "m", (c, sg) => tote(c, sg) ?? M(c, sg)],
];
const IDLES = [["m", 0, M], ["f", 1, F], ["phone", 0, pair(swing(1), phone), { head: 0.45, stoop: 0.05 }], ["talk", 1, talk, { nod: 1 }], ["front", 1, front], ["umb", 0, pair(M, umb)], ["tote", 1, (c, sg) => tote(c, sg) ?? F(c, sg)], ["pocket", 0, pocket], ["back", 0, back, { stoop: -0.03 }], ["give", 0, give]];

const uL = SHO.distanceTo(ELB), fL = ELB.distanceTo(WRI);
/** 바탕 + 유형 → 표에 넣을 뼈마다 [방향, 자리] */
function pose(c, arm, o = {}) {
  const P = c.P.map((p) => p.clone()), q = c.Q.map((r) => r.clone());
  if (o.stoop) {
    q[B.spine].multiply(Q(X, o.stoop * 0.5));
    q[B.chest].multiply(Q(X, o.stoop));
  }
  const nod = o.nod ? 0.06 * Math.max(0, s1(c.u * 7)) * sm(0.42, 0.5, c.u) * (1 - sm(0.55, 0.6, c.u)) : 0;
  q[B.head].multiply(Q(X, (o.head ?? 0) + nod));
  const chain = (b, a) => P[b].subVectors(rest[b], rest[a]).applyQuaternion(q[a]).add(P[a]);
  chain(B.spine, B.hips);
  chain(B.chest, B.spine);
  q[B.neck].copy(q[B.chest]).slerp(q[B.head], 0.5);
  chain(B.neck, B.chest);
  chain(B.head, B.neck);
  let hand = null, left = null, rod = null;
  for (const sg of [1, -1]) {
    const s = sg > 0 ? "L" : "R", ua = B["uarm" + s], fa = B["farm" + s];
    const S = SHO.clone().setX(SHO.x * sg), E = ELB.clone().setX(ELB.x * sg), Wr = WRI.clone().setX(WRI.x * sg);
    chain(ua, B.chest);
    const a = arm(c, sg), ch = q[B.chest];
    if (a.ik) {
      // 두 마디 팔을 손 자리에 맞춤 (몸통에 붙은 자리라 척추 방향으로 옮김)
      const T = a.ik.clone().sub(rest[B.spine]).applyQuaternion(q[B.spine]).add(P[B.spine]);
      const u = T.clone().sub(P[ua]), d = Math.min(u.length(), (uL + fL) * 0.995);
      u.normalize();
      const ca = Math.min(1, Math.max(-1, (uL * uL + d * d - fL * fL) / (2 * uL * d)));
      const pole = a.pole.clone().applyQuaternion(ch);
      pole.addScaledVector(u, -pole.dot(u)).normalize();
      const el = P[ua].clone().addScaledVector(u, uL * ca).addScaledVector(pole, uL * Math.sqrt(1 - ca * ca));
      const a1 = el.clone().sub(P[ua]).normalize(), a2 = P[ua].clone().addScaledVector(u, d).sub(el).normalize();
      const f1 = a2.clone().addScaledVector(a1, -a2.dot(a1)).normalize(), cc = a1.dot(a2), f2 = f1.clone().multiplyScalar(cc).addScaledVector(a1, -Math.sqrt(1 - cc * cc));
      q[ua].copy(aim(a1, f1)).multiply(aim(E.clone().sub(S), Z).invert());
      q[fa].copy(aim(a2, f2)).multiply(aim(Wr.clone().sub(E), Z).invert());
    } else if (a.rod) {
      const a1 = V(sg * Math.sin(a.abd), -Math.cos(a.abd) * Math.cos(a.flex), Math.sin(a.flex)).normalize().applyQuaternion(ch), g = GRIP.q;
      const G = new THREE.Quaternion(g[0], g[1] * sg, g[2] * sg, g[3]), r0 = spread(ELB), a2 = spread(WRI).sub(r0).multiply(V(sg, 1, 1)).normalize().applyQuaternion(G);
      q[ua].copy(aim(a1, a2.clone().addScaledVector(a1, -a2.dot(a1)).normalize())).multiply(aim(E.clone().sub(S), Z).invert());
      q[fa].copy(G).multiply(Q(Z, sg * ARM));
      rod = (k) => V(...GRIP[k]).sub(r0).multiply(V(sg, 1, 1)).applyQuaternion(G);
    } else {
      q[ua].copy(ch).multiply(Q(X, -a.flex)).multiply(Q(Z, sg * a.abd)).multiply(Q(Y, -sg * a.tw));
      q[fa].copy(q[ua]).multiply(Q(X, -a.elb));
    }
    P[fa].copy(E).sub(S).applyQuaternion(q[ua]).add(P[ua]);
    if (sg > 0) left = HAND.clone().sub(E).applyQuaternion(q[fa]).add(P[fa]);
    else if (rod) hand = { m: rod("m").add(P[fa]), f: rod("f").add(P[fa]) };
    else hand = HAND.clone().setX(-HAND.x).sub(E).applyQuaternion(q[fa]).add(P[fa]);
  }
  // 모형은 팔을 벌린 채 지어 둠 (people.py) → 그만큼 되돌림
  for (const n of ["uarm", "farm"]) for (const sg of [1, -1]) q[B[n + (sg > 0 ? "L" : "R")]].multiply(Q(Z, -sg * ARM));
  return { b: BONES.map((n) => [q[B[n]], P[B[n]]]), hand, left };
}

// ───────── 줄 모으기 (같은 줄은 한 번만)
const uniq = new Map(), order = [], rowOf = [];
function row(vals) {
  const a = new Int16Array(W * 4);
  vals.forEach((v, i) => v.forEach((x, k) => (a[i * 4 + k] = Math.round(x))));
  const key = Buffer.from(a.buffer).toString("latin1");
  let id = uniq.get(key);
  if (id === undefined) {
    uniq.set(key, (id = order.length));
    order.push(a);
  }
  rowOf.push(id);
}
const QS = 32767, PS = 16000;
const qv = (q) => { const s = q.w < 0 ? -QS : QS; return [q.x * s, q.y * s, q.z * s, q.w * s]; };
const pv = (p) => [p.x * PS, p.y * PS, p.z * PS, 0];
const head = { w: W, idle: IDLE, qs: QS, ps: PS, speeds: SPEEDS, jog: JOG, rest: BONES.map((n) => { const s = n.endsWith("R") ? -1 : 1, v = n.startsWith("uarm") ? SHO : n.startsWith("farm") ? spread(ELB) : rest[B[n.endsWith("R") ? n.slice(0, -1) + "L" : n]]; return [v.x * s, v.y, v.z].map((x) => +x.toFixed(4)); }), walks: [], idles: [], hands: {} };
const base = {};
for (const [mod, sp] of [["m", SPEEDS], ["f", SPEEDS], ["j", JOG]]) base[mod] = sp.map((v) => walkBase(mod, v));
const idle = [idleBase(false), idleBase(true)];
const HANDS = Array.from({ length: W / 2 }, (_, i) => i * 2); // 걷는 손 자리는 두 칸마다
const r3 = (v) => [v.x, v.y, v.z].map((x) => +x.toFixed(3));
for (const [n, mod, arm, o] of WALKS) {
  const S = base[mod].map((b) => b.f.map((c) => pose(c, arm, o)));
  head.walks.push([n, base[mod].map((b) => +b.stride.toFixed(4))]);
  if (n.startsWith("umb") || n.startsWith("phone")) S.forEach((f, s) => (head.hands[`w${head.walks.length - 1}_${s}`] = HANDS.map((i) => r3(f[i].hand[mod] ?? f[i].hand)))); // 빠르기마다
  for (let b = 0; b < BONES.length; b++) for (const k of [0, 1]) for (const s of S) row(s.map((f) => (k ? pv : qv)(f.b[b][k])));
}
for (const [n, fem, arm, o] of IDLES) {
  const S = idle[fem].f.map((c) => pose(c, arm, o));
  head.idles.push(n);
  if (n === "give") head.hands.give = S.slice(0, 13).map((f) => r3(f.left)); // 건네는 손: u 0 ~ 12/64
  const all = (f) => S.map((q) => r3(f(q.hand))), key = "i" + (head.idles.length - 1);
  if (n === "phone") head.hands[key] = all((h) => h);
  if (n === "umb" || n === "give") [head.hands[key], head.hands[key + "f"]] = [all((h) => h.m), all((h) => h.f)]; // 막대를 쥔 자리는 남녀가 조금 다름
  for (let b = 0; b < BONES.length; b++) for (const k of [0, 1]) row(S.map((f) => (k ? pv : qv)(f.b[b][k])));
}
head.n = order.length;
head.h = rowOf.length;
// 이웃 칸과의 차이 → 위아래 바이트를 따로 모아 압축이 잘 되게
const N = order.length * W * 4, hi = Buffer.alloc(N), lo = Buffer.alloc(N);
order.forEach((a, r) => {
  for (let i = 0; i < W * 4; i++) {
    const d = ((a[i] - (i >= 4 ? a[i - 4] : 0)) << 16) >> 16, z = ((d << 1) ^ (d >> 31)) & 0xffff, o = r * W * 4 + ((i & 3) * W + (i >> 2));
    hi[o] = z >> 8;
    lo[o] = z & 255;
  }
});
const js = Buffer.from(JSON.stringify(head)), map = Buffer.from(new Uint16Array(rowOf).buffer);
const h = Buffer.alloc(8);
h.writeUInt32LE(0x574b514b, 0);
h.writeUInt32LE(js.length, 4);
fs.writeFileSync(OUT, zlib.gzipSync(Buffer.concat([h, js, map, hi, lo]), { level: 9 }));
console.log("rows", rowOf.length, "unique", order.length, "bytes", fs.statSync(OUT).size);
for (const [n, s] of head.walks) console.log(n, s.join(" "));
