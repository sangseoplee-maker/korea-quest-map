/** 군중 걸음 표(walk.pack, scripts/street/walk.mjs): 내 아바타의 걸음 계산을 사람 유형·빠르기마다 미리 구운 것.
 *  그림 한 장(가로 한 주기, 세로 유형×뼈×[방향, 자리]×빠르기)으로 올려 두고, 셰이더가 사람마다 두 뼈를 섞어 몸을 움직임.
 *  발이 미끄러지지 않게 걸음 자리는 실제 옮겨 간 거리 ÷ 그 빠르기의 보폭으로 나아감 (stride) */
import * as THREE from "three";
import { url } from "./assets";

/** 거리 사람 모형 이름 (kit.pack) */
export const KINDS = ["p_puffer_m", "p_coat_f", "p_suit_m", "p_puffer_f", "p_hoodie_m", "p_hanbok_f", "p_robe_m", "p_dress_f", "p_tourist_m"];
/** 걸음 유형 (표의 순서) */
export const WALK = { m: 0, f: 1, pocket: 2, tote: 3, strap: 4, clasp: 5, umb: 6, jog: 7, phone: 8, pocketF: 9, phoneF: 10, umbF: 11, back: 12, toteM: 13 } as const;
/** 서 있는 유형 */
export const IDLE = { m: 0, f: 1, phone: 2, talk: 3, front: 4, umb: 5, tote: 6, pocket: 7, back: 8, give: 9 } as const;
/** 팻말 든 사람의 자세(IDLE.give)는 걸음 자리(ph)가 곧 표의 자리: 0~0.16 왼손으로 건넴, 그 밖엔 그냥 서 있음 */
const CALM = 0.94;

export interface WalkTable {
  tex: THREE.DataTexture;
  /** 앱 셰이더의 뼈 쉬는 자리 */
  rest: number[][];
  /** 보폭(m, 키 1): 유형마다 빠르기 넷 */
  stride: number[][];
  hands: Record<string, number[][]>;
}
let once: Promise<WalkTable> | null = null;
/** 세로 줄 수 등은 셰이더에 숫자로 박음 */
const NW = 14, NI = 10, NB = 16, S = 4, V0 = 0.45, DV = 0.45, J0 = 2.2, DJ = 0.4;
export function loadWalks(tally?: { n: number }) {
  return (once ??= (async () => {
    const r = await fetch(url("walk.pack"));
    if (!r.ok) throw new Error(`walk.pack ${r.status}`);
    const z = await r.blob();
    if (tally) tally.n += z.size;
    const m = new Uint8Array(await z.slice(0, 2).arrayBuffer());
    const buf = await new Response(m[0] === 0x1f && m[1] === 0x8b ? z.stream().pipeThrough(new DecompressionStream("gzip")) : z).arrayBuffer();
    const dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x574b514b) throw new Error("walk magic");
    const hl = dv.getUint32(4, true);
    const h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))) as { w: number; h: number; n: number; qs: number; ps: number; rest: number[][]; walks: [string, number[]][]; idles: string[]; hands: Record<string, number[][]> };
    if (h.walks.length !== NW || h.idles.length !== NI || h.rest.length !== NB) throw new Error("walk size");
    const map = new Uint16Array(buf.slice(8 + hl, 8 + hl + h.h * 2)), N = h.n * h.w * 4, b0 = 8 + hl + h.h * 2;
    const hi = new Uint8Array(buf, b0, N), lo = new Uint8Array(buf, b0 + N, N);
    const rows: Uint16Array[] = [], half = THREE.DataUtils.toHalfFloat;
    for (let i = 0; i < h.n; i++) rows.push(new Uint16Array(0));
    const out = new Uint16Array(h.w * h.h * 4);
    for (let y = 0; y < h.h; y++) {
      const id = map[y];
      if (!rows[id].length) {
        // 방향 줄이면 -1~1, 자리 줄이면 m
        const pos = y < NW * NB * 2 * S ? Math.floor(y / S) & 1 : y & 1, sc = 1 / (pos ? h.ps : h.qs), a = (rows[id] = new Uint16Array(h.w * 4));
        for (let k = 0; k < 4; k++) {
          let v = 0;
          for (let x = 0; x < h.w; x++) {
            const o = id * h.w * 4 + k * h.w + x, d = (hi[o] << 8) | lo[o];
            v = ((v + ((d >> 1) ^ -(d & 1))) << 16) >> 16;
            a[x * 4 + k] = half(v * sc);
          }
        }
      }
      out.set(rows[id], y * h.w * 4);
    }
    const t = new THREE.DataTexture(out, h.w, h.h, THREE.RGBAFormat, THREE.HalfFloatType);
    t.wrapS = THREE.RepeatWrapping;
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    return { tex: t, rest: h.rest, stride: h.walks.map((w) => w[1]), hands: h.hands };
  })().catch((e) => {
    once = null;
    throw e;
  }));
}

/** 그 빠르기(m/초)의 보폭 — 셰이더가 표를 잇는 것과 똑같이 이어야 디딘 발이 안 미끄러짐 */
export function strideOf(T: WalkTable, style: number, v: number) {
  const s = T.stride[style], jog = style === WALK.jog, f = Math.min(S - 1, Math.max(0, (v - (jog ? J0 : V0)) / (jog ? DJ : DV))), i = Math.min(S - 2, Math.floor(f));
  return s[i] + (s[i + 1] - s[i]) * (f - i);
}

/** 걸음에 따라 바뀌는 값들 (군중·내 아바타 대신 모형·디오라마 행인) */
export interface Step {
  /** 걸음 자리(라디안) */
  ph: number;
  /** 빠르기 ÷ 1.25 */
  am: number;
  /** 서 있는 정도 0~1 */
  id: number;
  /** 몸 기울기 (빨라질 때 앞으로) */
  lean: number;
}
export const TAU = 6.283185;
/** 옮겨 간 거리만큼 걸음을 나아가게 */
export function stepOn(T: WalkTable, p: Step, style: number, dist: number, dt: number, tall: number) {
  const v = Math.min(style === WALK.jog ? 3.4 : 2, dist / Math.max(dt, 1e-3)), g0 = p.am * 1.25, go = v > (p.id > 0.5 ? 0.2 : 0.12);
  const g = g0 + (v - g0) * Math.min(1, dt * 7);
  p.am = g / 1.25;
  p.lean += (Math.max(-0.05, Math.min(0.07, ((g - g0) / Math.max(dt, 1e-3)) * 0.035)) - p.lean) * Math.min(1, dt * 6);
  if (go) {
    // 서 있다 떼는 첫발: 두 다리가 모였다 스치는 때부터
    if (p.id > 0.95) p.ph = (0.3 + (p.ph % TAU > Math.PI ? 0.5 : 0)) * TAU;
    p.id = Math.max(0, p.id - dt / 0.28);
    p.ph += (TAU * dist) / (strideOf(T, style, g) * tall);
  } else {
    // 멈춤: 디딘 발 옆으로 뒷발을 마저 모은 뒤 섬
    const u = (p.ph / TAU) % 0.5, left = (0.3 - u + 0.5) % 0.5;
    if (p.id < 0.7) p.ph += Math.min(left, dt * 0.75) * TAU;
    p.id = Math.min(1, p.id + dt / (left > 0.06 && left < 0.44 ? 0.75 : 0.3));
  }
  p.ph %= TAU;
}

const HT = [0, 0, 0];
/** 우산·팻말·휴대폰을 쥔 손 자리 (몸 기준) */
export function handAt(T: WalkTable, walk: number, idle: number, p: Step, seed: number, time: number) {
  const at = (l: number[][] | undefined, x: number, k: number, w: number) => {
    if (!l) return 0;
    const n = l.length, f = (x - Math.floor(x)) * n, i = Math.floor(f);
    return (l[i % n][k] + (l[(i + 1) % n][k] - l[i % n][k]) * (f - i)) * w;
  };
  // 셰이더(wk)가 표를 읽는 자리와 똑같이: 걸음은 빠르기 두 줄 사이, 서 있기는 반 칸 뒤 (어긋나면 막대가 손아귀에서 밀림)
  const v = Math.min(S - 1, Math.max(0, (p.am * 1.25 - V0) / DV)), s = Math.min(S - 2, Math.floor(v));
  const w = T.hands[`w${walk}_${s}`], w1 = T.hands[`w${walk}_${s + 1}`], i = (walk === WALK.umbF && T.hands["i" + idle + "f"]) || T.hands["i" + idle], e = p.id * p.id * (3 - 2 * p.id), a = w ? (i ? e : 0) : 1;
  const u = (idle === IDLE.give ? (p.id > 0.98 ? p.ph / TAU : CALM) : time / 12 + seed * 7.3) - 0.5 / 64;
  for (let k = 0; k < 3; k++) HT[k] = at(w, p.ph / TAU, k, (1 - a) * (1 - v + s)) + at(w1, p.ph / TAU, k, (1 - a) * (v - s)) + at(i, u, k, a);
  return HT;
}

/** 건네는 왼손 자리 (몸 기준). 아직 안 내밀었거나 거두었으면 null */
export function giveAt(T: WalkTable, ph: number) {
  const l = T.hands.give, f = (ph / TAU) * 64, i = Math.floor(f);
  if (!l || i < 1 || i > l.length - 2) return null;
  return l[i].map((a, k) => a + (l[i + 1][k] - a) * (f - i));
}

/** 사람 종류(0~8, KINDS)와 씨앗 → [걸음 유형, 서 있는 유형] */
export function styleOf(kind: number, seed: number, umbrella = false): [number, number] {
  const r = (seed * 41.7) % 1, W = WALK, I = IDLE, fem = kind === 1 || kind === 3 || kind === 5 || kind === 7;
  if (umbrella) return [fem ? W.umbF : W.umb, I.umb];
  const q = (seed * 17.3) % 1;
  switch (kind) {
    case 0:
      return [r < 0.42 ? W.pocket : r < 0.62 ? W.phone : W.m, q < 0.4 ? I.pocket : q < 0.75 ? I.phone : I.m];
    case 1:
      return [r < 0.72 ? W.tote : r < 0.86 ? W.phoneF : W.f, q < 0.6 ? I.tote : I.phone];
    case 2:
      return [r < 0.6 ? W.toteM : r < 0.8 ? W.phone : W.m, q < 0.5 ? I.tote : I.phone];
    case 3:
      return [r < 0.34 ? W.pocketF : r < 0.54 ? W.phoneF : W.f, q < 0.35 ? I.front : q < 0.7 ? I.phone : I.f];
    case 4:
      return [r < 0.3 ? W.strap : r < 0.5 ? W.phone : W.m, q < 0.55 ? I.phone : I.m];
    case 5:
      return [r < 0.45 ? W.clasp : W.f, q < 0.7 ? I.front : I.f];
    case 6:
      return [r < 0.5 ? W.back : W.m, q < 0.6 ? I.back : I.m];
    case 7:
      return [r < 0.22 ? W.phoneF : W.f, q < 0.4 ? I.front : q < 0.7 ? I.phone : I.f];
    default:
      return [r < 0.5 ? W.strap : W.m, q < 0.4 ? I.phone : I.m];
  }
}
/** 휴대폰을 든 유형인가 (걸을 때, 서 있을 때) */
export const holdsPhone = (walk: number, idle: number, id: number) => (id < 0.5 ? walk === WALK.phone || walk === WALK.phoneF : idle === IDLE.phone);

const f1 = (x: number) => x.toFixed(4);
/** 정점 셰이더: 쉬는 자세의 정점 p·법선 n을 지금 걸음의 자세로 */
export const walkGLSL = (T: WalkTable) => `
attribute vec4 aCol; attribute vec4 aLimb;
attribute vec4 iA; // 걸음 자리(라디안), 빠르기 ÷ 1.25, 씨앗, 서 있는 정도(0 걷기 ~ 1)
attribute vec4 iG; // 걸음 유형(-1 = 굽혀 지은 몸: 시장 사람), 서 있는 유형(소수점 = 어깨 틀기 ÷ 2), 고개 돌림, 몸 기울기
uniform highp sampler2D tWalk;
const vec3 JT[${NB}] = vec3[${NB}](${T.rest.map((r) => `vec3(${r.map(f1).join(",")})`).join(",")});
vec3 gI; // 서 있는 정도, 빠르기 줄, 가로 자리
vec4 wk(int b, float k) {
  vec4 a = vec4(0.0), c = vec4(0.0);
  if (gI.x < 0.999) a = textureLod(tWalk, vec2(iA.x * 0.1591549 + ${f1(0.5 / 64)}, ((iG.x * ${f1(NB * 2)} + float(b) * 2.0 + k) * ${f1(S)} + gI.y + 0.5) / ${f1(NW * NB * 2 * S + NI * NB * 2)}), 0.0);
  if (gI.x > 0.001) c = textureLod(tWalk, vec2(gI.z, (${f1(NW * NB * 2 * S)} + (floor(iG.y + 0.5) * ${f1(NB)} + float(b)) * 2.0 + k + 0.5) / ${f1(NW * NB * 2 * S + NI * NB * 2)}), 0.0);
  return mix(a, c, gI.x);
}
vec3 qr(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void bone(int b, vec3 p, vec3 n, float w, inout vec3 P, inout vec3 N) {
  vec4 q = normalize(wk(b, 0.0));
  P += w * (qr(q, p - JT[b]) + wk(b, 1.0).xyz);
  N += w * qr(q, n);
}
void turn(inout vec3 p, inout vec3 n, float a) { float c = cos(a), s = sin(a); p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s); n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s); }
void pose(inout vec3 p, inout vec3 n) {
  float ch = floor(aLimb.x + 0.5);
  vec3 w = aLimb.yzw / 255.0;
  if (iG.x < -0.5) { // 시장 상인·손님
    if (ch == 5.0) { // 일하는 손 (전 부치기·담기)
      float t = uTimeV * (2.2 + 1.6 * iA.z) + iA.z * 40.0, on = smoothstep(-0.3, 0.4, sin(uTimeV * 0.37 + iA.z * 19.0));
      p += w.x * on * vec3(0.022 * sin(t), 0.03 * sin(t * 1.7), 0.026 * cos(t));
    } else if (ch == 6.0) turn(p, n, w.x * (0.34 * sin(uTimeV * 0.31 + iA.z * 50.0) + 0.16 * sin(uTimeV * 0.83 + iA.z * 21.0)));
    p.y += 0.004 * sin(uTimeV * 1.4 + iA.z * 30.0) * smoothstep(0.85, 1.35, p.y);
    return;
  }
  float jog = step(6.5, iG.x) * step(iG.x, 7.5), v = iA.y * 1.25;
  gI = vec3(iA.w * iA.w * (3.0 - 2.0 * iA.w), clamp(jog > 0.5 ? (v - ${f1(J0)}) / ${f1(DJ)} : (v - ${f1(V0)}) / ${f1(DV)}, 0.0, ${f1(S - 1)}), iG.y > ${f1(IDLE.give - 0.4)} ? (iA.w > 0.98 ? iA.x * 0.1591549 : ${f1(CALM)}) : uTimeV / 12.0 + iA.z * 7.3);
  int A = 0, B = 0;
  float k = 0.0; // 두 뼈와 섞는 정도
  bool cloth = false;
  if (ch == 1.0 || ch == 2.0) {
    int o = ch == 2.0 ? 4 : 8;
    cloth = w.x < 0.56 && w.y < 0.01 && p.y < 0.86;
    float toe = smoothstep(0.066, 0.10, p.z) * smoothstep(0.11, 0.06, p.y);
    if (toe > 0.01) { A = o + 2; B = o + 3; k = toe; }
    else if (w.z > 0.004) { A = o + 1; B = o + 2; k = w.z; }
    else if (w.y > 0.004) { A = o; B = o + 1; k = w.y; }
    else { B = o; k = w.x; }
  } else if (ch > 2.5) {
    int o = ch == 4.0 ? 12 : 14;
    if (w.y > 0.004) { A = o; B = o + 1; k = w.y; }
    else { A = p.y > 1.2 ? 2 : 1; B = o; k = w.x; }
  } else {
    float h = smoothstep(1.455, 1.55, p.y);
    if (h > 0.0) { A = 2; B = 3; k = h; vec3 c = JT[3]; p -= c; turn(p, n, iG.z * h); p += c; }
    else if (p.y > 1.125) { A = 1; B = 2; k = smoothstep(1.125, 1.30, p.y); }
    else { B = 1; k = smoothstep(0.98, 1.12, p.y); }
  }
  k = k < 0.004 ? 0.0 : k > 0.996 ? 1.0 : k;
  vec3 P = vec3(0.0), N = vec3(0.0);
  if (k < 0.996) bone(A, p, n, 1.0 - k, P, N);
  if (k > 0.004) bone(B, p, n, k, P, N);
  if (cloth) { // 치마·긴 옷자락: 그 높이에서 두 다리를 감싸는 둘레 밖으로
    vec3 h0 = wk(4, 1.0).xyz, k0 = wk(5, 1.0).xyz, f0 = wk(6, 1.0).xyz, h1 = wk(8, 1.0).xyz, k1 = wk(9, 1.0).xyz, f1 = wk(10, 1.0).xyz;
    vec2 c0 = (h0.xz + h1.xz) * 0.5, d = P.xz - c0;
    float r = max(length(d), 1e-3), su = 0.0;
    d /= r;
    for (int i = 0; i < 2; i++) {
      vec3 a = i == 0 ? h0 : h1, c = i == 0 ? k0 : k1, e = i == 0 ? f0 : f1;
      float t = clamp((a.y - P.y) / max(a.y - c.y, 0.05), 0.0, 1.0), s = clamp((c.y - P.y) / max(c.y - e.y, 0.05), 0.0, 1.0);
      vec3 q = P.y > c.y ? mix(a, c, t) : mix(c, e, s);
      su = max(su, dot(q.xz - c0, d) + (P.y > c.y ? mix(0.108, 0.082, t) : mix(0.082, 0.066, s)) + 0.014);
    }
    float e = min(su - r, 0.13);
    P.xz += d * (e > 0.05 ? e : e > -0.05 ? (e + 0.05) * (e + 0.05) * 5.0 : 0.0);
  }
  n = dot(N, N) > 1e-6 ? normalize(N) : vec3(0.0, 1.0, 0.0);
  float tw = (iG.y - floor(iG.y + 0.5)) * 2.0; // 스쳐 지날 때: 어깨·팔은 다, 골반은 조금, 고개는 앞을 봄
  if (abs(tw) > 0.004) turn(P, n, tw * (ch > 2.5 && ch < 4.5 ? 1.0 : ch > 0.5 && ch < 2.5 ? 0.0 : (0.25 + 0.75 * smoothstep(0.95, 1.25, p.y)) * (1.0 - 0.8 * smoothstep(1.45, 1.56, p.y))));
  p = P + vec3(0.0, 0.0, iG.w * P.y * P.y * 0.6);
}
`;
