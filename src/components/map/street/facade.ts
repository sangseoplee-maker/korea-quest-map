/**
 * 걸어보기 건물: 벽마다 창 칸 수를 딱 맞춘 새 외벽. 지도의 외벽 셰이더(map/facade.ts)는 그대로 두고 걷는 동안만 이걸로 바꿔 봄.
 *
 * 벽 한 면 = 사각형 하나. 셰이더가 층·칸을 나눠 벽 재질(벽돌·석재·타일…) 위에 창 그림을, 1층엔 가게 앞 그림을 얹고
 * 가게 유리 너머는 상자 방(인테리어 매핑)으로 안이 들여다보이게 함. 유리는 둘레 풍경(환경 맵)을 비춤.
 */
import * as THREE from "three";
import { W, WALL_SIZE, type Assets } from "./assets";
import { hash, type StreetField } from "./field";
import { streetMaterial } from "./lit";
import type { StreetZone } from "./zones";
import { giveNames, type SignName } from "./names";

export function facadeMaterial(a: Assets) {
  return streetMaterial({
    key: "facade",
    uniforms: { tWC: { value: a.wallC }, tWN: { value: a.wallN }, tIC: { value: a.winC }, tIM: { value: a.winM }, tSC: { value: a.shopC }, tSM: { value: a.shopM }, tRm: { value: a.room } },
    vertHead: `
attribute vec4 aU; // 벽 따라 m, 높이 m, 벽 길이, 건물 높이
attribute vec4 aG; // 창 칸 너비, 층고, 1층 높이, 가게 칸 너비
attribute vec4 aS; // 벽 재질, 창 그림, 1층 그림, 표시(1 가게 거리 2 필로티 4 로비)
attribute vec4 aT; // 벽 색 물들임 rgb, 씨앗
attribute float aV; // 하늘 보이는 정도
attribute float aK; // 이름 있는 가게의 업종 (일곱 칸씩, 9진수 한 자리에 하나, 0 = 모름)
flat varying float vK; varying vec4 vU; flat varying vec4 vG; flat varying vec4 vS; flat varying vec4 vT; varying float vV; flat varying vec3 vWN;`,
    vertEnd: "vU = aU; vG = aG; vS = aS; vT = aT; vV = aV; vK = aK; vWN = normal;",
    fragHead: `
uniform sampler2DArray tWC; uniform sampler2DArray tWN; uniform sampler2DArray tIC; uniform sampler2DArray tIM;
uniform sampler2DArray tSC; uniform sampler2DArray tSM; uniform sampler2DArray tRm;
flat varying float vK; varying vec4 vU; flat varying vec4 vG; flat varying vec4 vS; flat varying vec4 vT; varying float vV; flat varying vec3 vWN;
float wSize(float l){ return ${WALL_SIZE.map((s, i) => (i < WALL_SIZE.length - 1 ? `l < ${i}.5 ? ${s.toFixed(2)} : ` : s.toFixed(2))).join("")}; }
vec3 roomView(vec2 p, vec3 rd, vec2 size, float lay, float seed, float lod){
  // 유리 뒤 상자 방: 광선이 닿는 벽·바닥 자리를 원근 그림에서 찾음 (방 깊이 = 카메라 거리로 찍은 그림)
  float D = 4.5;
  vec3 inv = 1.0 / max(abs(rd), vec3(1e-4));
  float tx = (rd.x > 0.0 ? size.x - p.x : p.x) * inv.x;
  float ty = (rd.y > 0.0 ? size.y - p.y : p.y) * inv.y;
  float t = min(min(tx, ty), D * inv.z);
  vec3 h = vec3(p, 0.0) + rd * t;
  vec2 q = h.xy / size - 0.5;
  if (fract(seed * 7.0) > 0.5) q.x = -q.x;
  vec2 uv = q / (1.0 + max(h.z, 0.0) / D) + 0.5;
  return textureLod(tRm, vec3(clamp(uv, 0.004, 0.996), lay), lod).rgb * mix(1.0, 0.62, clamp(h.z / D, 0.0, 1.0));
}`,
    frag: `
  float u = vU.x, v = vU.y, L = vU.z, H = vU.w;
  float seed = vT.w;
  vec2 dU = vec2(dFdx(u), dFdy(u)), dV = vec2(dFdx(v), dFdy(v));
  float px = max(length(dU), length(dV));
  vec2 ddx = vec2(dU.x, dV.x), ddy = vec2(dU.y, dV.y);
  float wl = vS.x, flagv = vS.w;
  float S = wSize(wl);
  vec2 wuv = vec2(u + seed * 17.0, v) / S;
  vec3 wc = textureGrad(tWC, vec3(wuv, wl), ddx / S, ddy / S).rgb;
  vec3 wn = textureGrad(tWN, vec3(wuv, wl), ddx / S, ddy / S).rgb;
  vec3 T = normalize(vec3(vWN.z, 0.0, -vWN.x));
  // 물때·빗물 자국·아래쪽 때
  float n1 = fbm(vec2(u * 0.31 + seed * 40.0, v * 0.13));
  float st = vn(vec2(u * 2.4 + seed * 9.0, v * 0.11)) * vn(vec2(u * 0.7, v * 0.3));
  vec3 col = wc * vT.rgb * (0.84 + 0.3 * n1) * (1.0 - 0.22 * smoothstep(0.35, 0.7, st));
  col *= 0.74 + 0.26 * smoothstep(0.0, 1.3, v + (n1 - 0.5));
  float rough = wn.b, glass = 0.0, relief = 1.0, lit = 0.0, cavity = 1.0;
  vec3 emis = vec3(0.0);
  float bw = vG.x, fh = vG.y, gh = vG.z, sw = vG.w;
  float par = H - (H > 7.0 ? 0.85 : 0.35);
  float m0 = 0.0;
  if (v > par) {
    // 옥상 난간·두겁
    float cap = smoothstep(H - 0.17, H - 0.16, v);
    col = mix(col * 0.96, vec3(0.42, 0.41, 0.39), cap);
    cavity *= 1.0 - 0.35 * smoothstep(par + 0.12, par, v);
  } else if (v < 0.0) {
    // 비탈에 드러난 밑단: 거친 콘크리트 기초
    col = vec3(0.30, 0.295, 0.28) * (0.7 + 0.5 * n1) * (1.0 - 0.3 * smoothstep(0.3, 0.7, st));
    rough = 0.92;
    cavity *= 1.0 - 0.3 * smoothstep(-0.12, 0.0, v);
  } else if (v < gh) {
    float cu = u / sw, ci = floor(cu);
    vec2 cuv = vec2(fract(cu), v / (gh - 0.62));
    float rnd = h21(vec2(ci, seed * 91.0));
    float lay = vS.z;
    if (flagv > 0.5 && flagv < 1.5) {
      lay = floor(rnd * 8.0);
      if (vS.z > 0.5) lay = rnd < 0.36 ? 2.0 : rnd < 0.62 ? 6.0 : rnd < 0.78 ? 4.0 : rnd < 0.88 ? 0.0 : rnd < 0.95 ? 5.0 : 7.0; // 전통 공방 거리
    } else if (flagv < 0.5) lay = rnd < 0.3 ? 9.0 : 10.0;
    // 이름을 아는 가게: 업종에 맞는 유리창과 가게 안
    float kd = 0.0;
    if (vK > 0.5) {
      float kq = vK, kn = mod(ci, 7.0);
      for (int i = 0; i < 6; i++) if (float(i) < kn) kq = floor(kq / 9.0 + 0.05);
      kd = floor(kq - 9.0 * floor(kq / 9.0 + 0.05) + 0.5);
    }
    if (kd > 0.5 && flagv < 1.5) {
      lay = kd < 1.5 ? 0.0 : kd < 2.5 ? 1.0 : kd < 3.5 ? 2.0 : kd < 4.5 ? 3.0 : kd < 5.5 ? 4.0 : kd < 7.5 ? 5.0 : 8.0;
      if (vS.z > 0.5 && kd < 4.5 && rnd < 0.6) lay = 2.0;
    }
    if (cuv.y < 1.0) {
      vec2 gx = vec2(ddx.x / sw, ddx.y / (gh - 0.62)), gy = vec2(ddy.x / sw, ddy.y / (gh - 0.62));
      vec4 sm = textureGrad(tSM, vec3(cuv, lay), gx, gy);
      vec3 sc = textureGrad(tSC, vec3(cuv, lay), gx, gy).rgb;
      m0 = smoothstep(0.3, 0.7, sm.r);
      if (flagv < 0.5 && L < 3.2) m0 = 0.0;
      glass = smoothstep(0.35, 0.65, sm.g) * m0;
      col = mix(col, sc, m0);
      rough = mix(rough, 0.5, m0);
      relief *= 1.0 - m0;
      if (glass > 0.01 && flagv > 0.5) {
        vec3 rd = normalize(vW - uEye);
        vec3 rl = vec3(dot(rd, T), rd.y, max(0.02, -dot(rd, vWN)));
        float rlay = lay < 0.5 ? 0.0 : lay < 1.5 ? 1.0 : lay < 2.5 ? 2.0 : lay < 3.5 ? 3.0 : lay < 4.5 ? 7.0 : lay < 5.5 ? (rnd > 0.92 ? 5.0 : 4.0) : lay < 6.5 ? 2.0 : 6.0;
        if (kd > 0.5) rlay = kd < 4.5 ? kd - 1.0 : kd < 5.5 ? 7.0 : kd - 2.0;
        float lod = log2(max(1.0, px * 512.0 / sw * 0.7));
        vec3 rm = roomView(vec2(cuv.x * sw, v), rl, vec2(sw, gh - 0.62), rlay, rnd, lod);
        float inside = 0.62 + 0.6 * uNight;
        // 창호지 문은 안이 비치지 않고 빛만
        if (lay > 5.5 && lay < 6.5) rm = sc * 0.8;
        rm = mix(vec3(0.06, 0.066, 0.07), rm, uRoom);
        emis = rm * inside * glass;
        col = mix(col, vec3(0.012), glass);
      } else if (glass > 0.01) lit = step(0.55, h21(vec2(ci, seed * 33.0)));
      cavity *= 1.0 - 0.45 * smoothstep(0.86, 1.0, cuv.y) * m0;
    } else {
      // 간판 자리: 어두운 바탕판 (간판은 따로 붙음)
      if (flagv > 0.5 && flagv < 1.5) { col = mix(vec3(0.10, 0.10, 0.105), col, 0.25); rough = 0.6; relief = 0.2; }
      cavity *= 0.92;
    }
  } else {
    float n = max(1.0, floor((L + 0.4) / bw));
    float mg = (L - n * bw) * 0.5;
    float x = (u - mg) / bw;
    float fy = (v - gh) / fh;
    if (x > 0.0 && x < n && L > 1.6 && vS.y < 20.0) {
      vec2 id = vec2(floor(x), floor(fy));
      vec2 cuv = vec2(fract(x), fract(fy));
      float rnd = h21(id + seed * 57.0);
      float lay = vS.y;
      // 같은 건물에서도 칸마다 커튼·블라인드가 조금씩 다르게
      if (lay < 0.5) lay = rnd < 0.45 ? 0.0 : rnd < 0.8 ? 1.0 : 3.0;
      else if (lay > 1.5 && lay < 2.5) lay = rnd < 0.4 ? 2.0 : rnd < 0.75 ? 11.0 : 3.0;
      else if (lay > 3.5 && lay < 4.5) lay = rnd < 0.62 ? 4.0 : 5.0;
      else if (lay > 5.5 && lay < 6.5) lay = rnd < 0.3 ? 6.0 : 7.0;
      vec2 gx = vec2(ddx.x / bw, ddx.y / fh), gy = vec2(ddy.x / bw, ddy.y / fh);
      vec4 im = textureGrad(tIM, vec3(cuv, lay), gx, gy);
      vec3 ic = textureGrad(tIC, vec3(cuv, lay), gx, gy).rgb;
      m0 = smoothstep(0.25, 0.75, im.r);
      glass = im.g * m0;
      col = mix(col, ic, m0);
      rough = mix(rough, 0.55, m0);
      relief *= 1.0 - m0;
      lit = im.b * m0 * step(0.62, h21(id + seed * 13.0 + 4.0)) * (0.5 + 0.5 * rnd);
      // 창턱 밑 물 흐른 자국
      col *= 1.0 - 0.14 * (1.0 - m0) * smoothstep(0.24, 0.1, cuv.y) * smoothstep(0.3, 0.14, abs(cuv.x - 0.5) - 0.12) * vn(vec2(u * 9.0, v * 0.8));
    }
    // 층 이음 그늘
    cavity *= 1.0 - 0.1 * (1.0 - smoothstep(0.0, 0.05 + px, abs(fract(fy + 0.5) - 0.5) * fh));
  }
  diffuseColor.rgb = col * cavity;
  sRough = mix(rough, 0.055, clamp(glass, 0.0, 1.0));
  sSpec = mix(0.035, v < gh ? 0.05 : 0.10, clamp(glass, 0.0, 1.0)) * mix(1.0, 0.55 + 0.45 * vV, clamp(glass, 0.0, 1.0));
  if (v < gh) sRefl = mix(1.0, 0.5, clamp(glass, 0.0, 1.0));
  sEmis = emis + ic0(col, lit) * uNight;
  float nk = relief * (1.0 - smoothstep(0.012, 0.08, px));
  vec2 nn = (wn.xy * 2.0 - 1.0) * nk;
  vec3 w = normalize(vWN + T * nn.x + vec3(0.0, nn.y, 0.0));
  // 유리는 살짝 울렁여 반사가 자로 잰 듯하지 않게
  if (glass > 0.4) { vec2 wb = vec2(vn(vW.xy * 0.7 + seed * 30.0) - 0.5, vn(vW.zy * 0.7 + seed * 11.0) - 0.5) * 0.03 + (h22(floor(vec2(u / max(bw, 1.0), v / 3.0)) + seed) - 0.5) * 0.02; w = normalize(w + T * wb.x + vec3(0.0, wb.y, 0.0)); }
  normal = normalize((viewMatrix * vec4(w, 0.0)).xyz);
  sAO = clamp(vV, 0.0, 1.0) * mix(0.72, 1.0, smoothstep(0.0, 1.6, v));
  sBounce = 1.0 - 0.6 * smoothstep(3.0, 22.0, v);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.83, 0.88), uSnow * step(H - 0.1, v));`,
  });
}

/** 켜진 창 빛 (fragHead 뒤에 붙음) */
const LIT = `
vec3 ic0(vec3 c, float lit){ return (c * 1.6 + vec3(0.05, 0.035, 0.018)) * vec3(1.0, 0.78, 0.5) * lit * 1.5; }`;

export interface ShopSpot {
  x: number;
  z: number;
  y: number; // 간판 띠 아래 높이 (땅 기준 월드)
  nx: number;
  nz: number;
  w: number;
  seed: number;
  tall: boolean; // 2층 이상 (돌출 간판 자리)
  craft: boolean;
  H: number;
  /** 큰 건물 로비 층·한옥 처마 밑: 실제 이름이 있을 때만 간판을 걺 */
  big?: boolean;
  low?: boolean;
  name?: SignName;
  /** 위층 가게 (옆으로 내건 세로 간판) */
  up?: SignName[];
}
export interface AcSpot {
  x: number;
  z: number;
  y: number;
  nx: number;
  nz: number;
}

type Style = { wall: number; win: number; bw: number; fh: number; gh: number; shop: number; tint: [number, number, number]; pilotis?: boolean; apt?: boolean };

const T1: [number, number, number][] = [[1, 1, 1], [0.93, 0.91, 0.88], [0.84, 0.84, 0.86], [1.04, 0.99, 0.9], [0.9, 0.95, 0.96]];
const APT: [number, number, number][] = [[1.02, 1.0, 0.95], [0.98, 0.99, 1.0], [1.04, 0.97, 0.86], [0.9, 0.92, 0.94], [1.0, 0.94, 0.9]];
const PASTEL: [number, number, number][] = [[1.12, 0.72, 0.7], [0.6, 0.86, 1.06], [0.64, 1.0, 0.86], [1.16, 1.0, 0.6], [0.82, 0.76, 1.05], [1.16, 0.84, 0.62], [1.05, 1.03, 0.98], [0.5, 0.74, 0.92], [1.0, 1.0, 1.0]];
const HIP: [number, number, number][] = [[1.05, 1.04, 1.0], [0.5, 0.5, 0.52], [1.0, 0.86, 0.66], [0.62, 0.7, 0.66], [0.95, 0.62, 0.52], [0.82, 0.84, 0.88]];
/** 동네 결이 정해진 낮은 건물 (없으면 null → 기본) */
function lookOf(h: number, area: number, i: number, z: StreetZone): Style | null {
  const r = hash(i * 7 + 1), r2 = hash(i * 11 + 5), r3 = hash(i * 5 + 2);
  const low = h < 13;
  switch (z.look) {
    case "villa": {
      const wall = r < 0.56 ? W.red : r < 0.74 ? W.ivory : r < 0.86 ? W.stucco : r < 0.94 ? W.exposed : W.hanok;
      return { wall, win: r2 < 0.6 ? 0 : r2 < 0.85 ? 2 : 11, bw: 2.7, fh: 2.95, gh: 3.2, shop: 0, tint: [0.94 + r3 * 0.12, 0.94 + r3 * 0.08, 0.92 + r3 * 0.06], pilotis: h > 9 && area < 330 };
    }
    case "brick": {
      const wall = r < 0.6 ? W.red : r < 0.76 ? W.exposed : r < 0.9 ? W.ivory : W.metal;
      return { wall, win: r2 < 0.4 ? 11 : r2 < 0.7 ? 9 : 2, bw: 3.1, fh: 3.6, gh: 4.1, shop: 0, tint: wall === W.metal ? [1.6, 1.6, 1.6] : [0.92 + r3 * 0.14, 0.9 + r3 * 0.1, 0.88 + r3 * 0.08] };
    }
    case "luxe": {
      const wall = r < 0.34 ? W.stucco : r < 0.56 ? W.exposed : r < 0.72 ? W.panel : r < 0.86 ? W.metal : r < 0.94 ? W.ivory : W.wood;
      return { wall, win: r2 < 0.4 ? 9 : r2 < 0.75 ? 11 : 7, bw: r2 < 0.75 ? 2.8 : 1.8, fh: 3.6, gh: 4.4, shop: 0, tint: wall === W.stucco ? [1.08, 1.07, 1.04] : wall === W.metal ? [1.5, 1.5, 1.5] : [1, 1, 1] };
    }
    case "pastel":
      return { wall: W.stucco, win: r2 < 0.6 ? 0 : r2 < 0.85 ? 2 : 11, bw: 2.5, fh: 2.7, gh: 2.8, shop: 0, tint: PASTEL[Math.floor(r3 * PASTEL.length)] };
    case "white":
      return { wall: r < 0.82 ? W.stucco : W.exposed, win: r2 < 0.5 ? 0 : 11, bw: 2.5, fh: 2.7, gh: 2.8, shop: 0, tint: r3 < 0.66 ? [1.1, 1.1, 1.08] : r3 < 0.86 ? [0.55, 0.78, 1.02] : [1.1, 1.0, 0.84] };
    case "market": {
      const wall = r < 0.3 ? W.mosaic : r < 0.5 ? W.ivory : r < 0.72 ? W.stucco : r < 0.88 ? W.red : W.panel;
      return { wall, win: r2 < 0.5 ? 2 : 0, bw: 2.6, fh: 3.1, gh: 3.6, shop: 0, tint: [0.82 + r3 * 0.12, 0.8 + r3 * 0.12, 0.76 + r3 * 0.12] };
    }
    case "young": {
      const wall = r < 0.3 ? W.stucco : r < 0.46 ? W.panel : r < 0.6 ? W.exposed : r < 0.74 ? W.red : r < 0.88 ? W.metal : W.mosaic;
      return { wall, win: r2 < 0.3 ? 9 : r2 < 0.6 ? 4 : r2 < 0.8 ? 11 : 6, bw: r2 < 0.3 ? 2.7 : r2 < 0.8 ? 3.1 : 1.7, fh: 3.5, gh: 4.1, shop: 0, tint: wall === W.metal ? [1.5, 1.5, 1.5] : HIP[Math.floor(r3 * HIP.length)] };
    }
    case "old": {
      const wall = r < 0.34 ? W.mosaic : r < 0.54 ? W.red : r < 0.72 ? W.ivory : r < 0.88 ? W.exposed : W.stucco;
      return { wall, win: r2 < 0.55 ? 2 : 0, bw: 2.6, fh: 3.2, gh: 3.6, shop: 0, tint: [0.86 + r3 * 0.12, 0.84 + r3 * 0.12, 0.8 + r3 * 0.12] };
    }
    case "village": {
      const wall = r < 0.36 ? W.stucco : r < 0.6 ? W.red : r < 0.76 ? W.ivory : r < 0.9 ? W.mosaic : W.exposed;
      return { wall, win: r2 < 0.7 ? 0 : 2, bw: 2.8, fh: 2.8, gh: 2.8, shop: 0, tint: wall === W.stucco ? (r3 < 0.6 ? [1.05, 1.02, 0.94] : r3 < 0.8 ? [0.98, 0.9, 0.74] : [0.8, 0.92, 0.94]) : [0.95 + r3 * 0.1, 0.94 + r3 * 0.08, 0.92] };
    }
    case "jeju": {
      const wall = r < 0.5 ? W.stucco : r < 0.72 ? W.palace : r < 0.84 ? W.exposed : W.ivory;
      return { wall, win: r2 < 0.72 ? 0 : 11, bw: 2.7, fh: 2.8, gh: 2.8, shop: 0, tint: wall === W.palace ? [0.3, 0.29, 0.285] : wall === W.stucco ? (r3 < 0.62 ? [1.1, 1.09, 1.04] : r3 < 0.82 ? [1.04, 0.95, 0.76] : [0.72, 0.9, 0.98]) : [1, 0.99, 0.96] };
    }
    case "choga":
      return { wall: W.palace, win: 10, bw: 2.5, fh: 2.6, gh: 2.4, shop: 0, tint: r < 0.85 ? [0.32, 0.31, 0.3] : [0.7, 0.62, 0.5] };
    case "china":
      return { wall: r < 0.5 ? W.red : r < 0.8 ? W.stucco : W.ivory, win: r2 < 0.5 ? 10 : 2, bw: 2.6, fh: 3.2, gh: 3.7, shop: 0, tint: r < 0.5 ? [1.1, 0.7, 0.62] : r < 0.8 ? [1.15, 0.42, 0.34] : [1.05, 0.95, 0.74] };
    case "glass":
      if (low) return { wall: r < 0.5 ? W.panel : r < 0.72 ? W.exposed : r < 0.86 ? W.ivory : W.metal, win: r2 < 0.5 ? 6 : 4, bw: r2 < 0.5 ? 1.8 : 3.4, fh: 3.8, gh: 4.4, shop: 0, tint: r < 0.86 ? [1.05, 1.05, 1.06] : [1.9, 1.95, 2.0] };
  }
  return null;
}
function styleOf(h: number, area: number, i: number, z: StreetZone, use: number): Style {
  const r = hash(i * 7 + 1), r2 = hash(i * 11 + 5), tint = T1[Math.floor(hash(i * 5 + 2) * T1.length)];
  if (h >= 24 && (use === 1 || (z.id === "home" && h >= 30)) && !z.craft) {
    // 아파트: 발코니 새시가 줄지은 긴 면, 새 단지는 유리와 흰 틀
    const c = APT[Math.floor(hash(i * 5 + 2) * APT.length)];
    return h >= 70 && r < 0.7 ? { wall: W.panel, win: r2 < 0.5 ? 4 : 11, bw: 3.3, fh: 2.95, gh: 4.2, shop: 8, tint: [1.12, 1.12, 1.12], apt: true } : { wall: W.stucco, win: 8, bw: 3.4, fh: 2.8, gh: 3.1, shop: 0, tint: c, apt: true };
  }
  if (h < 24 || (h < 34 && area < 500)) {
    const l = lookOf(h, area, i, z);
    if (l) return l;
  }
  if (z.look === "glass" && h >= 24) {
    const k = r < 0.4 ? [1.3, 1.5, 1.7] : r < 0.7 ? [1.6, 1.62, 1.62] : [1.25, 1.4, 1.38];
    if (r2 < 0.72) return { wall: W.metal, win: r2 < 0.5 ? 6 : 7, bw: 1.6, fh: 3.9, gh: 5.6, shop: 8, tint: k as [number, number, number] };
    return { wall: W.panel, win: 4, bw: 3.4, fh: 3.7, gh: 5.2, shop: 8, tint: [1.08, 1.08, 1.08] };
  }
  if (h >= 40 || (h >= 24 && area > 900)) {
    // 도심 큰 건물
    if (r < 0.36) return { wall: W.metal, win: 6, bw: 1.6, fh: 3.9, gh: 5.2, shop: 8, tint: [1.4, 1.45, 1.5] };
    if (r < 0.72) return { wall: W.panel, win: 4, bw: 3.6, fh: 3.7, gh: 5.0, shop: 8, tint };
    return { wall: r2 < 0.5 ? W.ivory : W.panel, win: 2, bw: 3.0, fh: 3.6, gh: 4.8, shop: 8, tint: [0.86, 0.78, 0.7] };
  }
  if (z.craft) {
    const wall = r < 0.3 ? W.red : r < 0.48 ? W.hanok : r < 0.62 ? W.ivory : r < 0.76 ? W.exposed : r < 0.88 ? W.wood : W.stucco;
    return { wall, win: r2 < 0.34 ? 10 : r2 < 0.62 ? 9 : 2, bw: 2.6, fh: 3.2, gh: 3.7, shop: 1, tint: wall === W.stucco || wall === W.exposed ? [0.95, 0.92, 0.87] : [1, 1, 1] };
  }
  if (h >= 13) {
    if (area > 380 && r < 0.22) return { wall: W.stucco, win: 8, bw: 3.3, fh: 2.9, gh: 3.4, shop: 0, tint };
    const wall = r < 0.3 ? W.panel : r < 0.52 ? W.mosaic : r < 0.7 ? W.ivory : r < 0.84 ? W.red : W.exposed;
    return { wall, win: r2 < 0.55 ? 4 : 2, bw: r2 < 0.55 ? 3.2 : 2.7, fh: 3.4, gh: 4.0, shop: 0, tint };
  }
  const wall = r < 0.32 ? W.red : r < 0.5 ? W.ivory : r < 0.68 ? W.stucco : r < 0.8 ? W.mosaic : r < 0.92 ? W.exposed : W.panel;
  return { wall, win: r2 < 0.55 ? 0 : 2, bw: 2.7, fh: 3.1, gh: 3.6, shop: 0, tint };
}

export function patchFacadeHead(m: THREE.MeshStandardMaterial) {
  const f = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    f.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace("vec3 roomView(", LIT + "\nvec3 roomView(");
  };
  return m;
}

/** 건물 번호 목록을 한 메시로. 가게·실외기 자리도 돌려줌 */
const ROOM: Record<string, number> = { cafe: 1, mart: 2, pharm: 2, health: 8, shop: 3, wood: 3, food: 4, bar: 4, style: 6, art: 7, stay: 8, bank: 8 };
/** 가게 안 그림 번호: 1 카페 2 편의점·약국 3 기념품 4 식당 5 책방 6 옷 7 전시 8 접수대 (0 = 모름) */
const roomOf = (n: SignName) => (/문고|서점|책방|북스|books?\b/i.test(n.ko || n.t) ? 5 : /올리브영|이니스프리|에뛰드|더페이스샵|아리따움|토니모리|미샤|다이소|아트박스|화장품/.test(n.ko || n.t) ? 2 : (ROOM[n.k] ?? 0));

export function buildWalls(f: StreetField, ids: number[], heightAt: (x: number, z: number) => number, y0: number, mat: THREE.Material, shops: ShopSpot[], acs: AcSpot[]): THREE.Mesh | null {
  const pos: number[] = [], nor: number[] = [], U: number[] = [], Gm: number[] = [], S: number[] = [], T: number[] = [], V: number[] = [], K: number[] = [], idx: number[] = [];
  const r = new Float64Array(4);
  for (const i of ids) {
    const b = f.data.b[i], names = f.named.get(i), spots: ShopSpot[] = [], rows: [number, number, number][] = [];
    const pitched = f.pitch.has(i), H0 = Math.max(pitched ? 2.3 : 3.4, b[0]);
    let area = 0, cx = 0, cz = 0;
    const n = (b.length - 2) / 2;
    for (let k = 2, j = b.length - 2; k + 1 < b.length; j = k, k += 2) {
      area += b[j] * b[k + 1] - b[k] * b[j + 1];
      cx += b[k];
      cz += b[k + 1];
    }
    cx /= n;
    cz /= n;
    const sg = area > 0 ? 1 : -1;
    const A = Math.abs(area) / 2;
    const zn = f.zone(cx, cz);
    const st = styleOf(H0, A, i, zn, f.opt.plain && H0 < 40 ? 0 : f.use(cx, cz));
    // 아파트는 긴 면에만 발코니 창, 짧은 옆면은 거의 민벽
    let mL = 0;
    if (st.apt) for (let k = 0; k < n; k++) mL = Math.max(mL, Math.hypot(b[2 + ((k + 1) % n) * 2] - b[2 + k * 2], b[3 + ((k + 1) % n) * 2] - b[3 + k * 2]));
    const g0 = y0 + f.base(i, heightAt);
    const par = pitched ? 0.04 : H0 > 7 ? 0.85 : 0.35;
    const gh = Math.min(st.gh, H0 - par);
    const nf = Math.max(0, Math.round((H0 - par - gh) / st.fh));
    const fh = nf ? (H0 - par - gh) / nf : 3;
    const seed = hash(i * 13 + 3);
    const sc = 1 - 0.002 - 0.003 * hash(i * 3 + 11);
    for (let k = 0; k < n; k++) {
      const e = (k + 1) % n;
      let ax = b[2 + k * 2], az = b[3 + k * 2], bx = b[2 + e * 2], bz = b[3 + e * 2];
      ax = cx + (ax - cx) * sc;
      az = cz + (az - cz) * sc;
      bx = cx + (bx - cx) * sc;
      bz = cz + (bz - cz) * sc;
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 0.25) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L;
      const nx = uz * sg, nz = -ux * sg;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      // 옆 건물에 붙은 벽은 가게·창 없이
      const nb = L > 1.5 ? f.building(mx + nx * 0.9, mz + nz * 0.9) : -1;
      const nb2 = f.pitch.size && H0 < 9 && L > 3 ? f.building(mx + nx * 2.2, mz + nz * 2.2) : -1; // 코앞 이웃집의 비탈지붕이 덮는 벽
      const shut = (nb >= 0 && f.data.b[nb][0] > H0 * 0.72) || (nb2 >= 0 && nb2 !== i && f.pitch.has(nb2));
      f.roads(mx + nx * 2.5, mz + nz * 2.5, r);
      const face = !shut && L > 3 && (r[0] < 13 || r[1] < 5);
      const big = st.shop === 8;
      const lively = zn.craft || zn.look === "market" || (zn.look === "young" && zn.nocar);
      const pk = !names && !!st.pilotis && face && r[0] > 9 && hash(i * 37 + 9) < 0.5; // 빌라 1층 주차 필로티
      const rise = f.opt.plain ? 0 : y0 + heightAt(mx + nx, mz + nz) - g0; // 비탈: 이 벽 앞 땅이 1층 바닥보다 얼마나 높은가
      const shop = !pk && face && rise > -0.6 && rise < 0.45 && !st.apt && (big || H0 < 60) && (st.win !== 8 || !!names) && (!!names || lively || (r[0] < 13 && zn.look !== "choga") || hash(i * 31 + 1) < (zn.look === "villa" ? (zn.id === "home" ? 0.2 : 0.5) : zn.look === "pastel" || zn.look === "white" ? 0.24 : zn.look === "jeju" || zn.look === "village" ? (pitched ? 0.12 : 0.42) : zn.look === "choga" ? 0.1 : 0.62));
      const flag = pk ? 2 : shop || (st.apt && big && face) ? (big ? 4 : 1) : 0;
      const blind = st.apt && L < mL * 0.42 && L < 16;
      const v0 = pos.length / 3;
      const s0 = f.sky(mx + nx * 1.6, mz + nz * 1.6, 1.5), s1 = f.sky(mx + nx * 1.6, mz + nz * 1.6, H0);
      const ns = Math.max(1, Math.round(L / (big ? 6 : pk ? 3.6 : zn.craft || zn.look === "market" ? 4.2 : 4.6)));
      const P = sg > 0 ? [[bx, bz, 0], [ax, az, L]] : [[ax, az, 0], [bx, bz, L]]; // 밖에서 볼 때 왼쪽 → 오른쪽
      const sold = flag === 1 || (flag === 4 && names), cut = names && sold ? Math.ceil(ns / 7) : 1; // 이름 있는 가게 줄은 일곱 칸씩 끊어 업종을 적음
      const Q = cut < 2 ? P : Array.from({ length: cut * 2 }, (_, q) => {
        const t = Math.min(1, (((q + 1) >> 1) * 7) / ns);
        return [P[0][0] + (P[1][0] - P[0][0]) * t, P[0][1] + (P[1][1] - P[0][1]) * t, L * t];
      });
      if (names && sold) rows.push([v0, ns, spots.length]);
      for (const [px, pz, pu] of Q)
        for (const top of [0, 1]) {
          const lo = f.opt.plain ? -1.6 : Math.min(-1.6, y0 + heightAt(px, pz) - g0 - 0.8);
          pos.push(px, top ? g0 + H0 : g0 + lo, pz);
          nor.push(nx, 0, nz);
          U.push(pu, top ? H0 : lo, L, H0);
          Gm.push(st.bw, fh, gh, L / ns);
          S.push(st.wall, shut || blind ? 30 : st.win, pk ? 11 : zn.craft ? 1 : st.shop, flag);
          T.push(st.tint[0], st.tint[1], st.tint[2], seed);
          V.push(0.5 * (top ? s1 : s0) + (top ? 0.5 * s1 : 0.5 * s0));
          K.push(0);
        }
      for (let q = 0; q < cut; q++) {
        const w0 = v0 + q * 4;
        idx.push(w0, w0 + 2, w0 + 1, w0 + 1, w0 + 2, w0 + 3);
      }
      if (sold) {
        // 비탈지붕 집은 처마가 벽 윗선 바로 앞으로 나와 있어, 간판을 그 밑으로 내려 걺
        const under = pitched && H0 < 3.7, sy = g0 + Math.min(gh - (big ? 0.95 : 0.62), pitched ? H0 - (under ? 0.86 : 1.0) : 99);
        for (let q = 0; q < ns; q++) {
          const t = (q + 0.5) / ns;
          const x = P[0][0] + (P[1][0] - P[0][0]) * t, z = P[0][1] + (P[1][1] - P[0][1]) * t;
          spots.push({ x, z, y: sy, nx, nz, w: L / ns, seed: hash(i * 97 + k * 13 + q), tall: H0 > 7, craft: zn.craft, H: H0, ...(big ? { big } : {}), ...(under ? { low: true } : {}) });
        }
      }
      if (!shop && !shut && H0 > 6 && H0 < 30 && L > 4 && r[1] < 9 && !big && !st.apt) {
        const m = Math.min(3, Math.floor(L / 5));
        for (let q = 0; q < m; q++) {
          if (hash(i * 41 + k * 7 + q) > 0.5) continue;
          const t = (q + 0.5 + (hash(i + q * 3) - 0.5) * 0.3) / m;
          const fl = Math.floor(hash(i * 17 + q * 5 + k) * nf);
          acs.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, y: g0 + gh + fl * fh + 0.05, nx, nz });
        }
      }
    }
    if (names) giveNames(spots, names);
    for (const [v0, ns, at] of rows)
      for (let q = 0; q < ns; q++) {
        const n = spots[at + q].name, k = n ? roomOf(n) * 9 ** (q % 7) : 0;
        if (k) for (let c = 0; c < 4; c++) K[v0 + Math.floor(q / 7) * 4 + c] += k;
      }
    for (const s of spots) if (s.name || !s.big) shops.push(s);
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  const fa = (a: number[], s: number) => new THREE.Float32BufferAttribute(a, s);
  g.setAttribute("position", fa(pos, 3));
  g.setAttribute("normal", fa(nor, 3));
  g.setAttribute("aU", fa(U, 4));
  g.setAttribute("aG", fa(Gm, 4));
  g.setAttribute("aS", new THREE.Uint8BufferAttribute(new Uint8Array(S), 4));
  g.setAttribute("aT", fa(T, 4));
  g.setAttribute("aV", fa(V, 1));
  g.setAttribute("aK", fa(K, 1));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  m.matrixAutoUpdate = false;
  return m;
}
