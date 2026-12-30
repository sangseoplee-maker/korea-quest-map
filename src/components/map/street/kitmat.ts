/** 모형(kit.pack) 재질: 사람(걷는 몸짓)·차·소품(바퀴·등·신호)·나무(잎 판) + 그림자용 깊이 재질 */
import * as THREE from "three";
import type { Assets } from "./assets";
import { folkGLSL, type FolkSex, GRIP_RUN, holdsRod, lookOf, type Only } from "./folks";
import { streetMaterial, U } from "./lit";
import { walkGLSL, type WalkTable } from "./walkers";

// ───────── 사람
const CLEAR = `
  // 카메라 바로 앞을 막는 행인은 점점이 비켜 줌
  if (length(vViewPosition) < 1.9 && fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711, 0.00584)))) > smoothstep(1.0, 1.9, length(vViewPosition))) discard;`;
/** 얼굴 섞기(눈매·코입을 다른 얼굴에서), 옷 무늬, 모자·안경·마스크. 여섯 얼굴은 눈·코·입 자리와 살빛이 맞춰져 있음 (scripts/street/folkface.py) */
const FOLK_FRAG = `
vec3 tone() { float r = vF.z; return r < 0.55 ? mix(vec3(1.10, 1.11, 1.13), vec3(0.98, 0.96, 0.95), r / 0.55) : r < 0.9 ? mix(vec3(0.98, 0.96, 0.95), vec3(0.80, 0.735, 0.68), (r - 0.55) / 0.35) : vec3(0.64, 0.545, 0.48); }
/** 물들일 옷감의 밝기 결. 가장자리(칸 사이에서 옅어지는 곳)가 까만 줄로 보이지 않게 */
float shadeOf(float a) { return max(clamp((a - 0.25) / 0.75, 0.0, 1.0), 0.32 * smoothstep(0.36, 0.24, a)) * 2.5; }
vec3 at(float k) { return vec3(fract(k) > 0.25 ? 0.609375 - vU.x : vU.x, vU.y, floor(k + 0.01)); }
/** 목: 사진에 없던 옆·아래쪽은 고른 살빛으로 */
vec3 neck(vec3 c, inout float hr) {
  float n = smoothstep(1.532, 1.512, vD.x + max(vD.y - 0.02, 0.0) * 0.9) * smoothstep(-0.055, -0.03, vD.y);
  if (n <= 0.0) return c;
  vec3 s = textureLod(tFolk, vec3(312.0 / 1024.0, 372.0 / 1152.0, vK.y), 4.5).rgb * 0.62 + texture(tFolk, vec3(vU, vK.y), 4.0).rgb * 0.18;
  hr *= 1.0 - n; return mix(c, s * (0.94 + 0.10 * vn(vL.xy * 60.0)), n);
}
vec3 blend(vec3 c, float hair) {
  vec2 q = vU * vec2(1024.0, 1152.0) - vec2(312.0, 0.0);
  float man = step(2.5, vG.w), ex = q.x / 100.0, ey = max(q.y - 209.0, 0.0) / 42.0, et = mix(198.0, 179.0, smoothstep(10.0, 26.0, abs(q.x))), mx = q.x / 88.0, my = (q.y - (man > 0.5 ? 322.0 : 316.0)) / 74.0;
  float we = smoothstep(1.0, 0.35, ex * ex * ex * ex + ey * ey * ey * ey) * smoothstep(et, et + 9.0, q.y), wm = smoothstep(1.0, 0.35, mx * mx * mx * mx + my * my * my * my);
  if (we + wm <= 0.0) return c;
  vec3 pe = at(vF.x), pm = at(vF.y); vec4 e = texture(tFolk, pe), m = texture(tFolk, pm);
  float he = texture(tFolk, pe, 1.0).a * 1.6667 - 0.6667, hm = texture(tFolk, pm, 2.0).a * 1.6667 - 0.6667, keep = 1.0 - smoothstep(0.15, 0.5, hair);
  c = mix(c, e.rgb, we * keep * smoothstep(0.10, 0.015, he));
  c = mix(c, m.rgb, wm * keep * smoothstep(0.12, 0.02, hm));
  float red = (c.r - c.g) / (c.r + c.g + 1e-3), lip = smoothstep(0.33, 0.42, red) * step(abs(q.x), 56.0) * smoothstep(30.0, 18.0, abs(q.y - 320.0));
  if (man < 0.5) c = mix(c, c * (vF.w < 0.3 ? vec3(1.12, 0.62, 0.60) : vF.w < 0.6 ? vec3(1.0, 0.86, 0.80) : vec3(1.08, 0.80, 0.88)), lip * 0.85);
  else if (vF.w < 0.3) { // 수염 자국
    vec2 o = vec2(q.x / 86.0, (q.y - 352.0) / 62.0); float k = smoothstep(1.0, 0.55, length(o)) * smoothstep(284.0, 300.0, q.y) * (1.0 - lip);
    k *= smoothstep(26.0, 40.0, length(vec2(q.x * 0.55, q.y - 322.0)) + (q.y < 312.0 ? 22.0 : 0.0));
    c *= mix(vec3(1.0), vec3(0.62, 0.64, 0.68), k * (0.35 + 1.6 * vF.w) * (0.7 + 0.5 * vn(q * 0.9)));
  }
  return c;
}
/** 옷 무늬: 물들일 옷감(a)에만. 바탕이 밝으면 짙은 둘째 빛깔, 어두우면 밝은 둘째 빛깔 */
vec3 design(vec3 c, float a) {
  float m = smoothstep(0.17, 0.24, a), k = vG.y;
  if (m < 0.5) { // 속에 받쳐 입은 티셔츠도 다른 빛깔로
    float w = smoothstep(0.04, 0.09, a) * (1.0 - m);
    vec3 t = vG.z < 0.4 ? vec3(1.0) : vG.z < 0.55 ? vec3(0.09, 0.10, 0.12) : vG.z < 0.7 ? vec3(0.72, 0.64, 0.52) : vG.z < 0.85 ? vec3(0.42, 0.50, 0.62) : vec3(0.40, 0.12, 0.13);
    return c * mix(vec3(1.0), t, w);
  }
  if (vG.x < 0.5) return c;
  float shade = shadeOf(a), lum = dot(vT.x > -0.5 ? vT : c / max(shade, 0.3), vec3(0.3, 0.6, 0.1));
  vec3 two = lum > 0.16 ? (k < 0.3 ? vec3(0.018, 0.028, 0.065) : k < 0.5 ? vec3(0.20, 0.03, 0.035) : k < 0.7 ? vec3(0.03, 0.085, 0.05) : k < 0.85 ? vec3(0.13, 0.075, 0.04) : vec3(0.03, 0.032, 0.036))
    : (k < 0.45 ? vec3(0.62, 0.58, 0.49) : k < 0.65 ? vec3(0.30, 0.33, 0.37) : k < 0.8 ? vec3(0.42, 0.10, 0.09) : k < 0.92 ? vec3(0.50, 0.34, 0.08) : vec3(0.16, 0.26, 0.40));
  if (vG.z > 0.55) { vec3 own = vT.x > -0.5 ? vT : c / max(shade, 0.3); two = lum > 0.16 ? own * mix(vec3(0.34), vec3(0.42, 0.36, 0.34), k) : lum > 0.05 ? own * 0.34 : own * 2.2 + 0.045; } // 절반은 같은 빛깔의 짙고 옅은 짝
  two *= shade;
  vec2 p = vD; float px = fwidth(p.y) + 1e-4, s = 0.0;
  if (vG.x < 1.5) { float T = 0.021 + 0.008 * k; s = 0.34 * step(T, px * 1.2); if (px * 1.2 < T) { float f = abs(fract(p.y / T) - 0.5) * T; s = 1.0 - smoothstep(T * 0.17 - px * 0.5, T * 0.17 + px * 0.5, f); } }
  else if (vG.x < 2.5) { float T = 0.085 + 0.03 * k, f = abs(fract(p.y / T) - 0.5) * T; s = 1.0 - smoothstep(T * 0.25 - px, T * 0.25 + px, f); }
  else if (vG.x < 3.5) { // 체크: 굵은 띠 + 가는 줄
    float T = 0.062 + 0.02 * k, pq = fwidth(p.x) + 1e-4; vec2 f = abs(fract(p / T) - 0.5) * T, g = abs(fract(p / T + 0.5) - 0.5) * T;
    s = 0.42 * (1.0 - smoothstep(T * 0.2 - pq, T * 0.2 + pq, f.x)) + 0.42 * (1.0 - smoothstep(T * 0.2 - px, T * 0.2 + px, f.y));
    float t = max(1.0 - smoothstep(0.0012, 0.0012 + pq, g.x), 1.0 - smoothstep(0.0012, 0.0012 + px, g.y));
    c = mix(c, c * 1.0 + vec3(0.16, 0.13, 0.08) * shade * 0.6, t * 0.6);
  }
  else if (vG.x < 4.5) { float y = p.y - 1.205 + 0.03 * k; s = 1.0 - smoothstep(0.048 - px, 0.048 + px, abs(y)); s = max(s, 1.0 - smoothstep(0.004, 0.004 + px, abs(abs(y) - 0.064))); }
  else if (vG.x < 5.5) { float y = 1.285 + 0.03 * k; s = smoothstep(y - px, y + px, p.y); }
  else { // 작은 물방울 (어긋나게)
    float T = 0.030 + 0.016 * k, R = 0.0042 + 0.003 * vG.z; vec2 g = p / T; g.x += 0.5 * mod(floor(g.y), 2.0); float l = length((fract(g) - 0.5) * T);
    s = mix(1.0 - smoothstep(R - px, R + px, l), 3.14159 * R * R / (T * T), smoothstep(0.004, 0.012, px));
  }
  return mix(c, two, s * m);
}
/** 모자(8)·안경테(9)·선글라스 알(10)·마스크(11). vG.x = 벌 번호 + 10 */
vec3 wearing(inout float rough, inout float spec, inout float cloth) {
  float k = vG.y, id = vG.x - 19.0;
  if (vK.x < 8.5) {
    vec3 c = k < 0.24 ? vec3(0.018, 0.019, 0.022) : k < 0.38 ? vec3(0.022, 0.035, 0.085) : k < 0.52 ? vec3(0.55, 0.50, 0.41) : k < 0.62 ? vec3(0.20, 0.21, 0.22) : k < 0.72 ? vec3(0.30, 0.17, 0.08) : k < 0.80 ? vec3(0.055, 0.10, 0.06) : k < 0.88 ? vec3(0.33, 0.035, 0.035) : k < 0.95 ? vec3(0.66, 0.65, 0.62) : vec3(0.40, 0.18, 0.22);
    cloth = 1.0; rough = 0.9; float w = fwidth(vU.x) * 6.283 * 0.1;
    if (id < 0.5) { // 야구 모자: 여섯 쪽 이음매, 챙 박음질
      if (vU.y > 0.002) { float s = abs(fract(vU.x * 6.0 + 0.5) - 0.5) / 6.0 * 0.6; c *= 1.0 - 0.45 * (1.0 - smoothstep(0.0012, 0.0012 + w, s)) * smoothstep(1.0, 0.8, vU.y); }
      else c *= 0.92 + 0.08 * step(0.5, fract(vL.z * 160.0));
    } else if (id < 1.5) { // 비니: 골지
      float f = vU.x * 74.0, s = fwidth(f); c *= 1.0 - (0.46 * pow(abs(sin(f * 3.14159)), 6.0) + 0.05) * (1.0 - smoothstep(0.25, 0.7, s)) - 0.12 * smoothstep(0.25, 0.7, s);
      c *= 0.94 + 0.1 * vn(vL.xy * 300.0); rough = 0.96;
    } else c *= 0.93 + 0.12 * vn(vec2(vL.x + vL.z, vL.y) * 220.0) - 0.12 * step(0.93, fract(vL.y * 85.0)) * step(vU.y, 0.002);
    return c;
  }
  if (vK.x < 9.5) { rough = id < 3.5 ? 0.28 : 0.2; spec = 0.09; return id < 3.5 ? (k < 0.5 ? vec3(0.42, 0.30, 0.14) : k < 0.8 ? vec3(0.30, 0.31, 0.33) : vec3(0.02)) : (k < 0.7 ? vec3(0.012) : k < 0.9 ? vec3(0.10, 0.045, 0.018) : vec3(0.30, 0.29, 0.27)); }
  if (vK.x < 10.5) { rough = 0.06; spec = 0.12; return vec3(0.010, 0.011, 0.013) + vec3(0.03, 0.018, 0.008) * smoothstep(1.64, 1.61, vL.y); }
  rough = 0.93; cloth = 1.0; // 마스크: 가로 접힌 줄
  vec3 c = k < 0.55 ? vec3(0.78, 0.79, 0.80) : k < 0.9 ? vec3(0.022, 0.023, 0.026) : vec3(0.42, 0.36, 0.33);
  float y = vU.y, s = (1.0 - smoothstep(0.006, 0.03, abs(y - 0.36))) + (1.0 - smoothstep(0.006, 0.03, abs(y - 0.7))) + 0.7 * (1.0 - smoothstep(0.004, 0.018, abs(y - 0.055)));
  return c * (1.0 - 0.22 * s);
}
`;
/** 사진 여섯 사람 (folks.ts): 그림 옅기 0.4~1 = 머리 칸은 머리털 정도, 옷 칸은 0 그대로·0.25~1 물들일 옷감의 밝기 결 */
function folkMaterial({ walk, folk }: Pick<Assets, "walk" | "folk">) {
  return streetMaterial({
    key: "folk",
    vertHead: "uniform float uTimeV;\n" + walkGLSL(walk) + folkGLSL + "attribute vec3 iT; attribute vec3 iB; varying vec2 vU; flat varying vec2 vK; flat varying vec3 vT; flat varying vec3 vS; flat varying vec4 vF; flat varying vec4 vG; varying vec2 vD; varying float vAO; varying vec3 vL;",
    vertN: "vec3 sP = position; bool on = mine(); if (on) { warp(sP); if (aCol.x > 5.5 && aCol.z < 0.5) sP -= objectNormal * 0.016 * smoothstep(0.80, 0.90, sP.y); /* 바지허리가 윗옷 밖으로 비치지 않게 */ pose(sP, objectNormal); } else sP = vec3(0.0, 1.0, 0.0);",
    vert: "transformed = sP;",
    vertEnd: `
  vU = aUv; vAO = aCol.y / 255.0; vL = position;
  float base = aCol.w > 2.5 ? 3.0 : 0.0, r = fract(iA.z * 87.13);
  vK = vec2(aCol.z, aCol.z > 0.5 && aCol.z < 1.5 ? base + iH.x : aCol.w);
  // 살결은 조금씩, 머리는 열에 셋쯤 갈색·잿빛 염색
  vS = aCol.z > 2.5 ? (r < 0.72 ? vec3(0.85 + 0.4 * r) : r < 0.9 ? vec3(2.3, 1.55, 1.15) : vec3(1.7, 1.6, 1.6)) : vec3(1.0);
  vT = aCol.x > 5.5 ? iB : iT;
  // 눈매·코입을 가져올 얼굴 (소수점 .5 = 좌우 바꿈), 살빛, 수염·입술 빛
  float fe = mod(iF.x, 9.0), ff = floor(iF.x / 9.0 + 0.01), r2 = fract(iA.z * 313.7), r3 = fract(iA.z * 457.1);
  vF = vec4(base + mod(fe, 3.0) + 0.5 * mod(ff, 2.0), base + floor(fe / 3.0 + 0.01) + 0.5 * floor(ff / 2.0 + 0.01), r2, r3);
  vG = vec4(aCol.x > 2.5 && aCol.x < 5.5 ? iF.z : aCol.x + 10.0, fract(iA.z * 521.3), fract(iA.z * 677.9), base);
  { // 옷감 자리: 몸통은 높이, 소매는 어깨에서 내려온 길이로 이어짐 (머리는 선 자세의 높이·앞뒤, 굽혀 둔 시장 사람은 없음)
    float sd = aLimb.x > 2.5 && aLimb.x < 4.5 ? (aLimb.x < 3.5 ? -1.0 : 1.0) : 0.0;
    vec3 o = position - vec3(0.175 * sd, 1.42, -0.012);
    vD = aCol.x < 2.5 ? (iG.x < -0.5 ? vec2(9.0) : position.yz) : sd == 0.0 ? position.xy : vec2(position.z + 0.3, 1.42 - dot(o, vec3(0.479 * sd, -0.878, 0.0)));
  }
  if (aCol.z > 5.5) { // 시장 상인: 꽃무늬 누비 조끼(6)·앞치마(7) — 사람마다 빛깔
    float q = fract(iA.z * 53.7) * 6.0;
    vec3 v = q < 1.0 ? vec3(0.20, 0.035, 0.09) : q < 2.0 ? vec3(0.055, 0.05, 0.16) : q < 3.0 ? vec3(0.30, 0.045, 0.05) : q < 4.0 ? vec3(0.05, 0.12, 0.085) : q < 5.0 ? vec3(0.22, 0.07, 0.20) : vec3(0.10, 0.045, 0.03);
    vec3 a = q < 1.0 ? vec3(0.50, 0.03, 0.035) : q < 2.0 ? vec3(0.50, 0.35, 0.07) : q < 3.0 ? vec3(0.03, 0.06, 0.16) : q < 4.0 ? vec3(0.05, 0.20, 0.10) : q < 5.0 ? vec3(0.52, 0.12, 0.17) : vec3(0.36, 0.30, 0.21);
    if (aCol.w > 2.5 && q > 3.999) a = q < 5.0 ? vec3(0.055, 0.06, 0.065) : vec3(0.10, 0.13, 0.17); // 남자 상인은 짙은 빛깔로
    vT = aCol.z < 6.5 ? v : a; vU = vec2(aUv.x * 2.0 - 1.0, aUv.y * 2.0); vS.x = 1.0;
  } else if (aCol.z > 4.5) { // 한복: 정점 빛깔
    vec2 q = floor(aUv * 65535.0 + 0.5), hi = floor(q / 256.0); vec3 c = vec3(q.x - hi.x * 256.0, hi.x, q.y - hi.y * 256.0) / 255.0;
    vT = pow(c, vec3(hi.y < 0.5 ? 2.2 : 1.3)) * (hi.y < 0.5 ? vec3(1.0) : hi.y < 1.5 ? iT : iB); vS.x = hi.y;
  }`,
    fragHead: "uniform sampler2DArray tFolk; varying vec2 vU; flat varying vec2 vK; flat varying vec3 vT; flat varying vec3 vS; flat varying vec4 vF; flat varying vec4 vG; varying vec2 vD; varying vec3 vL; varying float vAO;" + FOLK_FRAG,
    frag: `${CLEAR}
  float d = length(vW - uEye), cl = 0.0;
  if (vK.x > 7.5) { diffuseColor.rgb = wearing(sRough, sSpec, cl); }
  else if (vK.x > 5.5) {
    cl = 1.0; sRough = 0.88;
    vec3 c = vT;
    float w = fwidth(vU.y) + fwidth(vU.x);
    if (vK.x < 6.5) { // 잔꽃 무늬 + 마름모 누빔 + 앞 지퍼
      vec2 g = vU * 21.0, i = floor(g), f = fract(g) - 0.5; float r = fract(sin(dot(i, vec2(12.9, 78.2))) * 43758.5), r2 = fract(r * 57.3), fine = 1.0 - smoothstep(0.012, 0.045, w);
      f -= (vec2(r, r2) - 0.5) * 0.42;
      float l = length(f), th = atan(f.y, f.x), R = 0.21 + 0.075 * cos(th * 5.0 + r * 6.0), on = step(0.34, r2);
      vec3 fl = r < 0.4 ? vec3(0.72, 0.30, 0.38) : r < 0.75 ? vec3(0.78, 0.62, 0.34) : vec3(0.62, 0.58, 0.60);
      c = mix(c, vec3(0.07, 0.20, 0.07), on * fine * smoothstep(0.03, 0.0, abs(l - 0.34) - 0.03) * step(0.25, sin(th * 3.0 + r * 9.0)));
      c = mix(c, fl * (0.72 + 0.9 * l), on * fine * smoothstep(0.03, -0.03, l - R));
      c = mix(c, vec3(0.60, 0.42, 0.08), on * fine * smoothstep(0.02, -0.02, l - 0.065));
      c = mix(c, mix(vT, vec3(0.42, 0.28, 0.24), 0.2), 1.0 - fine);
      vec2 k = abs(fract(vec2(vU.x + vU.y, vU.x - vU.y) * 7.5) - 0.5);
      c *= 1.0 - 0.42 * smoothstep(0.05, 0.0, min(k.x, k.y)) * fine;
      if (vL.z > 0.0) c = mix(c, vec3(0.05), smoothstep(0.0075, 0.005, vU.x));
    } else { // 앞치마: 주머니 박음질과 단
      vec2 k = abs(vec2(vU.x, vU.y - 0.86)) - vec2(0.105, 0.085); float e = max(k.x, k.y), s = smoothstep(0.0035 + w, 0.0015, abs(e)) * step(0.0, vL.z);
      s = max(s, smoothstep(0.003 + w, 0.001, abs(vU.x)) * step(e, 0.0) * step(0.0, vL.z));
      c *= 1.0 - 0.38 * s; c *= 1.0 + 0.06 * smoothstep(0.01, -0.01, e) * step(0.0, vL.z);
      c = mix(c, c * vec3(0.72, 0.68, 0.62), 0.5 * smoothstep(0.45, 0.75, vn(vU * vec2(9.0, 7.0) + vL.z * 3.0)) * smoothstep(1.25, 0.75, vU.y)); // 일하다 묻은 얼룩
      sRough = 0.7;
    }
    diffuseColor.rgb = c * (1.0 + (vn(vL.xy * 260.0 + vL.z * 90.0) - 0.5) * 0.14 * (1.0 - smoothstep(0.9, 2.2, d)));
  } else if (vK.x > 4.5) {
    cl = step(0.5, vS.x); diffuseColor.rgb = vT * (1.0 + (vn(vL.xy * 9.0) - 0.5) * 0.12); sRough = 0.8;
  } else {
    vec4 t = texture(tFolk, vec3(vU, vK.y));
    float a = clamp((t.a - 0.4) / 0.6, 0.0, 1.0);
    vec3 c = t.rgb;
    if (vK.x < 0.5) {
      cl = 1.0; sRough = 0.86;
      if (vT.x > -0.5) c = mix(c, vT * shadeOf(a), smoothstep(0.17, 0.24, a));
      if (vG.x < 6.5) c = design(c, a);
      c *= 1.0 + (vn(vL.xy * 260.0 + vL.z * 90.0) - 0.5) * 0.14 * (1.0 - smoothstep(0.9, 2.2, d));
    } else if (vK.x < 1.5) { sRough = 0.55; c *= tone(); }
    else if (vK.x < 2.5) { sRough = 0.45; }
    else { float hr = vK.x > 3.5 ? 1.0 : a; if (vK.x < 3.5) { c = blend(c, a); c = neck(c, hr); } c *= mix(tone(), vS, hr); sRough = mix(0.5, 0.60, hr); sSpec = mix(0.028, 0.045, hr); }
    diffuseColor.rgb = c;
  }
  sAO = clamp(vAO, 0.0, 1.0) * (0.6 + 0.4 * smoothstep(0.0, 0.8, vL.y));
  diffuseColor.rgb *= mix(0.45, 1.0, smoothstep(0.002, 0.018, vL.y));
  float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
  diffuseColor.rgb *= 1.0 + 0.4 * fr * cl;`,
    uniforms: { uTimeV: U.uTime, tWalk: { value: walk.tex }, tFolk: { value: folk } },
  });
}
/** 짝 재질: Pool이 행인 모형이면 이것을 씀 (같이 버림) */
const pair = <M extends THREE.Material>(m: M, folk: THREE.Material) => {
  m.userData.folk = folk;
  m.addEventListener("dispose", () => folk.dispose());
  return m;
};

/** 몸짓은 걸음 표에서 (walkers.ts). 시장 사람 등 정점 빛깔 모형용 + 짝으로 사진 행인 재질 */
export function crowdMaterial(a: Pick<Assets, "walk" | "folk">) {
  const { walk } = a;
  return pair(streetMaterial({
    key: "crowd",
    vertHead: "uniform float uTimeV;\n" + walkGLSL(walk) + "attribute vec3 iT; attribute vec3 iB; attribute vec3 iH; varying vec3 vC; flat varying float vM; varying float vAO; varying vec3 vL;",
    vertN: "vec3 sP = position; if (aCol.a > 1.5 && aCol.a < 2.5) sP -= objectNormal * 0.02 * smoothstep(0.80, 0.90, sP.y); /* 바지허리가 윗옷 밖으로 비치지 않게 */ pose(sP, objectNormal);",
    vert: "transformed = sP;",
    vertEnd: `
  float ti = floor(aCol.a + 0.5);
  vec3 b = aCol.rgb / 255.0;
  vec3 skin = mix(vec3(0.78, 0.56, 0.43), vec3(0.56, 0.36, 0.25), fract(iA.z * 7.7) * fract(iA.z * 3.1));
  vec3 t = ti < 0.5 ? vec3(1.0) : ti < 1.5 ? iT : ti < 2.5 ? iB : ti < 3.5 ? iH : skin;
  vC = pow(b, vec3(ti < 0.5 ? 2.2 : 1.3)) * t; vM = ti; vL = position;`,
    fragHead: "varying vec3 vC; flat varying float vM; varying vec3 vL;",
    frag: `
  diffuseColor.rgb = vC;
  float cl = step(0.5, vM) * step(vM, 2.5);
  float d = length(vW - uEye);
  ${CLEAR}
  diffuseColor.rgb *= 1.0 + cl * (vn(vL.xy * 260.0 + vL.z * 90.0) - 0.5) * 0.22 * (1.0 - smoothstep(2.0, 9.0, d)) + (vn(vL.xy * 9.0) - 0.5) * 0.1;
  sRough = vM > 3.5 ? 0.52 : vM > 2.5 ? 0.42 : 0.88;
  sSpec = vM > 2.5 && vM < 3.5 ? 0.06 : 0.035;
  sAO = 0.55 + 0.45 * smoothstep(0.0, 0.9, vL.y);
  diffuseColor.rgb *= mix(0.3, 1.0, smoothstep(0.004, 0.022, vL.y)); // 신발 밑창
  // 옷감 테두리에 살짝 도는 빛
  float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
  diffuseColor.rgb *= 1.0 + 0.5 * fr * cl;`,
    uniforms: { uTimeV: U.uTime, tWalk: { value: walk.tex } },
  }), folkMaterial(a));
}

function depthMaterial(key: string, head: string, body: string, uniforms: Record<string, THREE.IUniform> = {}, frag?: { head: string; body: string }) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = head + "\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + body);
    if (frag) sh.fragmentShader = "precision highp sampler2DArray;\n" + frag.head + "\n" + sh.fragmentShader.replace("#include <map_fragment>", frag.body);
  };
  m.customProgramCacheKey = () => "kqm-street-d-" + key;
  return m;
}
export const crowdDepth = (walk: WalkTable) => {
  const head = "uniform float uTimeV;\n" + walkGLSL(walk), u = () => ({ uTimeV: U.uTime, tWalk: { value: walk.tex } });
  return pair(
    depthMaterial("crowd", head, "vec3 q = normal; pose(transformed, q); transformed -= q * 0.012;", u()), // 제 몸에 지는 그림자가 줄무늬로 얼룩지지 않게 조금 안쪽으로
    depthMaterial("folk", head + folkGLSL, "vec3 q = normal; if (mine()) { warp(transformed); pose(transformed, q); transformed -= q * 0.016; } else transformed = vec3(0.0, 1.0, 0.0);", u()),
  );
};

// ───────── 차·소품
const WHEEL = `
attribute vec4 aCol; attribute vec4 aLimb;
attribute vec4 iA; // 바퀴 굴림, 켜짐(차: 브레이크, 신호등: 1 차량 초록), 씨앗, 앞바퀴 축 z
attribute vec3 iW; // 뒷바퀴 축 z, 바퀴 반지름, 앞바퀴 꺾임
void roll(inout vec3 p, inout vec3 n){
  float k = floor(aLimb.x + 0.5);
  if (k > 0.5) {
    vec3 o = vec3(0.0, iW.y, k < 1.5 ? iA.w : iW.x);
    float c = cos(iA.x), s = sin(iA.x);
    p -= o; p = vec3(p.x, p.y * c - p.z * s, p.z * c + p.y * s) + o; n = vec3(n.x, n.y * c - n.z * s, n.z * c + n.y * s);
  }
}
`;
export function objectMaterial() {
  return streetMaterial({
    key: "object",
    vertHead: WHEEL + "attribute vec3 iT; varying vec3 vC; flat varying float vM; flat varying vec4 vI; varying vec3 vL; varying float vAO;",
    vertN: "vec3 sP = position; roll(sP, objectNormal);",
    vert: "transformed = sP;",
    vertEnd: `
  vec3 b = pow(aCol.rgb / 255.0, vec3(2.2));
  vC = aCol.a > 0.5 ? aCol.rgb / 255.0 * iT : b; vM = floor(aLimb.y + 0.5); vI = iA; vL = position; vAO = aLimb.z / 255.0;`,
    fragHead: "varying vec3 vC; flat varying float vM; flat varying vec4 vI; varying vec3 vL; varying float vAO;",
    frag: `
  vec3 c = vC;
  float n = vn(vL.xy * 3.0 + vL.z * 2.0 + vI.z * 50.0);
  sRough = 0.8; sAO = clamp(vAO, 0.25, 1.0);
  if (vM < 0.5) { c *= 0.88 + 0.24 * n; }
  else if (vM < 1.5) { // 도장: 맑은 겉칠 + 아래쪽 흙먼지
    sRough = 0.17 + 0.1 * n; sSpec = 0.06; sMetal = 0.1; sRefl = 0.62;
    float dirt = smoothstep(0.75, 0.2, vL.y) * 0.4 * (0.4 + n);
    c = mix(c, vec3(0.16, 0.145, 0.125), dirt); sRough = mix(sRough, 0.85, dirt);
  } else if (vM < 2.5) { sRough = 0.045; sSpec = 0.13; c = vec3(0.008, 0.011, 0.013); }
  else if (vM < 3.5) { sRough = 0.34; sMetal = 0.75; c *= 0.92 + 0.16 * n; }
  else if (vM < 4.5) { sRough = 0.12; sSpec = 0.1; sMetal = 0.3; sEmis = vec3(1.0, 0.93, 0.8) * (0.04 + 2.6 * uNight); }
  else if (vM < 5.5) { sRough = 0.15; sSpec = 0.08; sEmis = vec3(0.9, 0.03, 0.015) * (0.03 + 0.9 * uNight + 1.3 * vI.y); }
  else if (vM < 6.5) { sRough = 0.93; }
  else if (vM < 7.5) { sEmis = c * (step(0.35, vn(vL.xy * vec2(9.0, 16.0))) * 1.1 + 0.08); c = vec3(0.01); sRough = 0.3; }
  else if (vM < 8.5) { sEmis = c * (0.10 + 2.6 * uNight); sRough = 0.4; }
  else if (vM < 10.5) { // 신호등
    float veh = step(4.0, vL.y);
    float grn = step(9.5, vM);
    float on = abs(grn - (veh > 0.5 ? vI.y : 1.0 - vI.y)) < 0.5 ? 1.0 : 0.0;
    vec3 lc = grn > 0.5 ? vec3(0.03, 1.0, 0.45) : vec3(1.0, 0.05, 0.03);
    sEmis = lc * on * 2.2; c = lc * 0.06; sRough = 0.3;
  } else if (vM > 11.5) { // 바위
    vec3 q = vL * 3.1 + vI.z * 40.0; float a = vn(q.xy + q.z * 0.7) * 0.6 + vn(q.zy * 2.7 + q.x) * 0.4, b = vn(vL.xz * 23.0 + vL.y * 19.0);
    c *= (0.5 + 0.85 * a) * (0.78 + 0.44 * b); sRough = 0.93; sSpec = 0.03;
    float wl = 1.0 - smoothstep(-0.35, 0.45, vW.y + a * 0.25); c *= 1.0 - 0.55 * wl; sRough = mix(sRough, 0.4, wl); // 물에 젖은 밑동
  } else { c = mix(vec3(0.07, 0.13, 0.04), vec3(0.16, 0.2, 0.07), n); }
  diffuseColor.rgb = c;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.83, 0.88), uSnow * smoothstep(0.6, 0.9, (vec4(normal, 0.0) * viewMatrix).y) * 0.85);
  sRough = mix(sRough, sRough * 0.55, uWet);`,
  });
}

// ───────── 나무
const SWAY = `
attribute vec4 aCol; attribute vec4 aLimb;
attribute vec4 iA; // 잎 그림 번호, 씨앗, 잎 많기, 판 안에 되풀이할 수(0·1 = 그대로)
void sway(inout vec3 p, vec3 o){ float k = aLimb.x / 255.0; k = k * k * 1.6;
  p.x += k * (sin(uTimeV * 0.9 + o.x * 0.21 + p.y * 0.35) * 0.055 + sin(uTimeV * 2.3 + o.z * 0.4 + p.x * 1.7) * 0.02);
  p.z += k * (cos(uTimeV * 0.7 + o.z * 0.19 + p.y * 0.3) * 0.05 + sin(uTimeV * 2.7 + p.z * 1.9) * 0.018); }
`;
/** 잎 판을 키워 덜 심는 나무(iA.w): 판 안에 작은 잎 그림을 되풀이하고, 큰 그림의 흐린 옅기로 덩어리 윤곽만 남김 */
const LEAF = `
vec4 leafAt(sampler2DArray m, vec2 uv, float lay, float n){
  if (n < 1.5) return texture(m, vec3(uv, lay));
  vec2 q = uv * n, c = floor(q), f = fract(q);
  float h = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453);
  if (h > 0.5) f.x = 1.0 - f.x; if (fract(h * 7.0) > 0.5) f.y = 1.0 - f.y; if (fract(h * 13.0) > 0.5) f = f.yx;
  vec4 t = textureGrad(m, vec3(f, lay), dFdx(uv) * n, dFdy(uv) * n);
  vec2 e = abs(uv - 0.5) * 2.0; float r = length(e) + 0.5 * (h - 0.5);
  t.a *= 1.0 - smoothstep(0.8, 1.05, r);
  t.rgb *= 0.82 + 0.36 * fract(h * 29.0);
  return t;
}
`;
export function treeMaterial(a: Pick<Assets, "leaf">) {
  return streetMaterial(
    {
      key: "tree",
      uniforms: { tLeaf: { value: a.leaf }, uTimeV: U.uTime },
      vertHead: "uniform float uTimeV;\n" + SWAY + "attribute vec3 iT; varying vec3 vC; varying vec2 vUvL; flat varying float vLeaf; flat varying vec4 vI; flat varying vec3 vT; varying vec3 vL;",
      vert: "sway(transformed, instanceMatrix[3].xyz);",
      vertEnd: "vC = aCol.rgb / 255.0; vLeaf = aCol.a; vUvL = aLimb.yz / 255.0; vI = iA; vT = iT; vL = position;",
      fragHead: "uniform sampler2DArray tLeaf; varying vec3 vC; varying vec2 vUvL; flat varying float vLeaf; flat varying vec4 vI; flat varying vec3 vT; varying vec3 vL;" + LEAF,
      frag: `
  if (vLeaf > 0.5) {
    vec4 t = leafAt(tLeaf, vUvL, vI.x, vI.w);
    float px = length(fwidth(vUvL)) * 512.0 * max(1.0, vI.w);
    float fr = smoothstep(1.0, 5.0, px);
    // 눈꽃 없는 빈 가지: 디오라마 창처럼 아주 멀리서 보면 옅어져 사라지므로 짙게 (걸어보기의 모형 나무는 52m 안쪽이라 그대로)
    float bare = (1.0 - uRime) * step(abs(vI.x - 3.0), 0.5) * smoothstep(24.0, 110.0, px) * smoothstep(60.0, 220.0, length(vViewPosition));
    // 가까이: 또렷한 잎 가장자리, 멀리: 잔가지가 뭉개지지 않게 옅기를 그대로 (alphaToCoverage)
    float a = mix(clamp((t.a - 0.42) / max(fwidth(t.a), 0.04) + 0.5, 0.0, 1.0), clamp(t.a * (abs(vI.x - 3.0) < 0.5 ? 1.15 + 2.6 * bare : 1.9), 0.0, 1.0), fr);
    // 눈꽃: 눈이 쌓이면 잔가지마다 하얀 눈이 도톰하게 앉음 (흐린 그림으로 가지 둘레를 부풀리고 송이송이 끊음)
    float twig = uRime * step(abs(vI.x - 3.0), 0.5), rime = 0.0;
    if (twig > 0.0) {
      float soft = textureLod(tLeaf, vec3(vI.w > 1.5 ? fract(vUvL * vI.w) : vUvL, vI.x), clamp(log2(max(px, 1.0)) + 0.6, 2.4, 6.0)).a;
      float lump = vn(vUvL * 34.0 * max(1.0, vI.w) + vI.y * 17.0) * 0.65 + vn(vUvL * 83.0 * max(1.0, vI.w)) * 0.35;
      rime = smoothstep(mix(0.16, 0.03, fr), mix(0.36, 0.15, fr), soft * (0.55 + 0.95 * lump)); // 멀면 그림이 뭉개져 옅어지므로 문턱을 낮춤
      if (vI.w > 1.5) rime *= 1.0 - smoothstep(0.7, 1.05, length(abs(vUvL - 0.5) * 2.0) + 0.5 * (lump - 0.5));
      a = max(a, rime * 0.96 * twig);
    }
    if (a < 0.08 || (vI.x > 5.5 && length(vViewPosition) < 1.5)) discard; // 눈앞의 억새·풀은 비켜 줌
    diffuseColor.a = a;
    diffuseColor.rgb = t.rgb * vT * (0.55 + 0.6 * vC.r) * (1.0 + 0.9 * bare);
    sRough = 0.85; sSpec = 0.025; sF90 = 0.12;
    // 잎은 위를 보는 둥근 덩어리처럼 빛 받게 + 뒤에서 비치는 빛
    vec3 nu = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    normal = normalize(normal * faceDirection * 0.8 + nu * 0.55);
    sAO = 0.45 + 0.55 * vC.r;
    if (twig > 0.0) {
      float core = smoothstep(0.55, 0.95, t.a) * (1.0 - fr) * 0.8; // 가까이서는 눈 사이로 가지가 비침
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.77, 0.86) * mix(vec3(0.62 + 0.42 * vC.r), vec3(0.60, 0.67, 0.78) + 0.42 * vC.r, fr) * (0.86 + 0.2 * rime), twig * max(0.72, rime) * (1.0 - core));
      sAO = mix(sAO, 0.8 + 0.2 * vC.r, twig);
      sEmis = vec3(0.86, 0.9, 1.0) * 0.03 * twig * (1.0 - 0.6 * uNight);
    } else if ((vI.x > 5.5 ? uSnow : uRime) > 0.0) { // 풀·억새에는 눈이 덮였을 때만
      float cap = smoothstep(0.42, 0.72, vn(vL.xz * 2.6 + vI.y * 9.0) * 0.55 + vn(vL.xy * 7.0) * 0.25 + 0.42 * vC.r); // 솔잎 뭉치 위에 소복이
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.85, 0.9), (vI.x > 5.5 ? uSnow : uRime) * cap * 0.86);
    }
    if (abs(vI.x - 3.0) > 0.5) sEmis = diffuseColor.rgb * 0.05 * (1.0 - uNight);
  } else {
    float g = vn(vec2(vL.x * 14.0 + vL.z * 14.0, vL.y * 3.2)) * 0.6 + vn(vL.xy * 31.0) * 0.4;
    diffuseColor.rgb = pow(vC, vec3(2.0)) * (0.62 + 0.75 * g);
    sRough = 0.95; sAO = 0.85;
    if (uRime > 0.0) { // 가지 윗면에 얹힌 눈, 줄기 한쪽에 들러붙은 눈
      vec3 wn = (vec4(normal, 0.0) * viewMatrix).xyz;
      float k = smoothstep(0.02, 0.34, wn.y + (g - 0.5) * 0.35) * smoothstep(1.6, 3.4, vL.y);
      k = max(k, 0.7 * smoothstep(0.62, 0.9, dot(wn.xz, vec2(-0.7, -0.7)) + (g - 0.5) * 0.7));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.87, 0.92), uRime * k * 0.95);
    }
  }`,
    },
    { side: THREE.DoubleSide, alphaToCoverage: true },
  );
}
export const treeDepth = (a: Pick<Assets, "leaf">) => {
  const m = depthMaterial(
    "tree",
    "uniform float uTimeV;\n" + SWAY + "varying vec2 vUvL; flat varying float vLeaf; flat varying vec2 vLay;",
    "sway(transformed, instanceMatrix[3].xyz); vUvL = aLimb.yz / 255.0; vLeaf = aCol.a; vLay = iA.xw;",
    { uTimeV: U.uTime, tLeaf: { value: a.leaf } },
    { head: "uniform sampler2DArray tLeaf; varying vec2 vUvL; flat varying float vLeaf; flat varying vec2 vLay;" + LEAF, body: "if (vLeaf > 0.5 && leafAt(tLeaf, vUvL, vLay.x, vLay.y).a < 0.4) discard;" },
  );
  m.side = THREE.DoubleSide;
  return m;
};

/** 멀리 있는 나무: 카메라를 보는 판 한 장 (가까운 나무를 미리 찍은 그림) */
export function billboardMaterial(atlas: THREE.Texture, cols = 4, rural = false) {
  return streetMaterial(
    {
      key: "treefar" + cols + (rural ? "r" : ""),
      uniforms: { tAt: { value: atlas } },
      vertHead: "attribute vec4 iA; varying vec2 vQ; flat varying float vS4;",
      vert: `
  vec3 o = instanceMatrix[3].xyz;
  vec2 d = normalize(cameraPosition.xz - o.xz);
  float sc = length(instanceMatrix[1].xyz);
  transformed = vec3(position.x * d.y, position.y, -position.x * d.x);
  // 인스턴스 회전은 무시하고 크기만
  mat3 inv3 = transpose(mat3(instanceMatrix)) / (sc * sc);
  transformed = inv3 * (transformed * sc);`,
      vertEnd: "vQ = uv; vS4 = iA.x;",
      fragHead: "uniform sampler2D tAt; varying vec2 vQ; flat varying float vS4;",
      frag: `
  vec4 t = texture2D(tAt, vec2((vQ.x + vS4) / ${cols}.0, vQ.y));
  if (t.a < 0.08) discard;
  diffuseColor.rgb = t.rgb / max(t.a, 0.001)${rural ? " * vec3(0.68, 0.71, 0.63)" : ""};
  diffuseColor.a = clamp(t.a * 1.25, 0.0, 1.0);
  normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz * 0.8 + normalize(vViewPosition) * 0.6);
  sAO = 0.6 + 0.4 * vQ.y; sRough = 0.95; sF90 = 0.1;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.83, 0.88), uRime * 0.15);`,
    },
    { side: THREE.DoubleSide, alphaToCoverage: true },
  );
}

/** 인스턴스 묶음: 자리 행렬 + 덧붙인 속성을 매번 채워 넣는 통 */
export class Pool {
  readonly mesh: THREE.InstancedMesh;
  private at: Record<string, THREE.InstancedBufferAttribute> = {};
  /** 행인: 머리·윗옷·바지를 벌마다 따로 그림 (가까운 모형) */
  private parts: Pool[] = [];
  private folk?: FolkSex;
  private only?: Only;
  n = 0;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, readonly cap: number, attrs: Record<string, number>, shadow = true, depth?: THREE.Material) {
    const g = new THREE.BufferGeometry(), P = geo.userData.parts as THREE.BufferGeometry[] | undefined;
    if ((this.folk = geo.userData.folk)) {
      this.only = geo.userData.pick;
      mat = mat.userData.folk ?? mat;
      depth = depth?.userData.folk ?? depth;
      attrs = { ...attrs, iF: 4 };
    }
    if (P) {
      for (const q of P) {
        const e = new THREE.BufferGeometry(); // 정점은 나눠 쓰고 번호만 따로
        e.setIndex(q.index);
        for (const [k, v] of Object.entries(q.attributes)) e.setAttribute(k, v);
        this.parts[q.userData.id] = new Pool(e, mat, cap, attrs, shadow, depth);
      }
      this.mesh = new THREE.InstancedMesh(g, mat, 1);
      this.mesh.count = 0;
      this.mesh.castShadow = shadow;
      this.mesh.frustumCulled = false;
      this.parts.forEach((q) => this.mesh.add(q.mesh));
      return;
    }
    g.setIndex(geo.index);
    for (const [k, v] of Object.entries(geo.attributes)) g.setAttribute(k, v);
    for (const [k, s] of Object.entries(attrs)) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s);
      a.setUsage(THREE.DynamicDrawUsage);
      this.at[k] = a;
      g.setAttribute(k, a);
    }
    this.mesh = new THREE.InstancedMesh(g, mat, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = shadow;
    this.mesh.receiveShadow = true;
    if (depth) this.mesh.customDepthMaterial = depth;
    this.mesh.count = 0;
  }
  reset() {
    this.n = 0;
    this.parts.forEach((p) => p.reset());
  }
  add(x: number, y: number, z: number, ry: number, s: number, a: Record<string, ArrayLike<number>>, sy = s) {
    if (this.n >= this.cap) return -1;
    const i = this.n++;
    if (this.folk) a = lookOf(this.folk, a.iA[2], a, this.only);
    if (this.parts.length) {
      for (let p = 0; p < 3; p++) this.parts[p * 3 + a.iH[p]]?.add(x, y, z, ry, s, a, sy);
      const w = a.iF[3], g = (w >> 3) & 7;
      if (w & 7) this.parts[8 + (w & 7)]?.add(x, y, z, ry, s, a, sy); // 모자
      if (g) this.parts[11 + g]?.add(x, y, z, ry, s, a, sy); // 안경
      if (w > 63) this.parts[15]?.add(x, y, z, ry, s, a, sy); // 마스크
      if (holdsRod(a.iG[0])) this.parts[GRIP_RUN]?.add(x, y, z, ry, s, a, sy); // 막대를 쥔 손
      return i;
    }
    const m = this.mesh.instanceMatrix.array as Float32Array, o = i * 16, c = Math.cos(ry), q = Math.sin(ry);
    m[o] = c * s;
    m[o + 1] = 0;
    m[o + 2] = -q * s;
    m[o + 3] = 0;
    m[o + 4] = 0;
    m[o + 5] = sy;
    m[o + 6] = 0;
    m[o + 7] = 0;
    m[o + 8] = q * s;
    m[o + 9] = 0;
    m[o + 10] = c * s;
    m[o + 11] = 0;
    m[o + 12] = x;
    m[o + 13] = y;
    m[o + 14] = z;
    m[o + 15] = 1;
    for (const k in a) {
      const t = this.at[k];
      if (t) (t.array as Float32Array).set(a[k], i * t.itemSize);
    }
    return i;
  }
  flush() {
    const M = this.mesh;
    if (this.parts.length) {
      M.visible = this.n > 0;
      this.parts.forEach((p) => {
        p.mesh.castShadow = M.castShadow;
        p.flush();
      });
      return;
    }
    M.count = this.n;
    M.visible = this.n > 0;
    if (!this.n) return;
    M.instanceMatrix.clearUpdateRanges();
    M.instanceMatrix.addUpdateRange(0, this.n * 16);
    M.instanceMatrix.needsUpdate = true;
    for (const t of Object.values(this.at)) {
      t.clearUpdateRanges();
      t.addUpdateRange(0, this.n * t.itemSize);
      t.needsUpdate = true;
    }
  }
  dispose() {
    this.parts.forEach((p) => p.dispose());
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }
}

export function mirrorX(g: THREE.BufferGeometry) {
  const o = g.clone();
  const p = o.getAttribute("position"), n = o.getAttribute("normal");
  const N = new Float32Array(n.count * 3);
  for (let i = 0; i < p.count; i++) {
    p.setX(i, -p.getX(i));
    N[i * 3] = -n.getX(i);
    N[i * 3 + 1] = n.getY(i);
    N[i * 3 + 2] = n.getZ(i);
  }
  o.setAttribute("normal", new THREE.BufferAttribute(N, 3));
  const ix = o.index!.array;
  for (let i = 0; i < ix.length; i += 3) {
    const t = ix[i];
    ix[i] = ix[i + 1];
    ix[i + 1] = t;
  }
  return o;
}
