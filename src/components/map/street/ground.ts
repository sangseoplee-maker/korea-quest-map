/**
 * 걸어보기 땅: 48m 조각마다 차도(낮음)와 보도·골목(턱만큼 높음)을 나눠 짓고 사이에 화강석 연석을 세움.
 * 바닥 재질(아스팔트·보도블록·판석·전돌·콘크리트·잔디·마사토)은 셰이더가 자리마다 골라 입힘.
 */
import * as THREE from "three";
import { GROUND_SIZE, G, type Assets } from "./assets";
import { sm, type StreetField } from "./field";
import { carveGeometry, type Band } from "../carve";
import { streetMaterial } from "./lit";

export const CH = 48;
export const FAR = 144;

/** 시골 땅(강원 1·제주 2)의 색: 모래, 바위 */
export interface RuralLook {
  kind: 1 | 2;
  sand: [number, number, number];
  rock: [number, number, number];
}
/** 들판 바닥: 숲 바닥·밭이랑·억새밭·바위 비탈. w = (읍내, 숲, 밭, 억새), code = 밭 종류 */
const RURAL = (l: RuralLook) => `
varying vec4 vD;
const vec3 ROCK = vec3(${l.rock.map((v) => v.toFixed(3)).join(", ")});
const vec3 SAND = vec3(${l.sand.map((v) => v.toFixed(3)).join(", ")});
vec3 rockC(vec3 p, float y){
  float a = fbm(vec2(p.x * 0.31 + p.z * 0.17, y * 0.9 + p.z * 0.23)), b = vn(vec2(p.x * 1.7 - p.z * 1.1, y * 2.3)), c = abs(fbm(vec2(p.x + p.z * 0.6, y * 1.3 - p.z * 0.4) * 0.8 + 7.0) - 0.5);
  vec3 r = ROCK * (0.45 + 0.8 * a + 0.35 * b) * (0.55 + 0.45 * smoothstep(0.004, 0.05, c));
  ${l.kind === 2 ? "return r * (0.7 + 0.5 * smoothstep(0.3, 0.6, fbm(vec2(y * 1.6, (p.x + p.z) * 0.05))));" : "return mix(r, r * vec3(0.55, 0.5, 0.42), smoothstep(0.55, 0.72, fbm(vec2((p.x + p.z) * 0.5, y * 0.12))));"}
}
vec3 fieldG(vec3 grass, vec2 P, vec4 w, float code, float n1, float n2, float px, float dry, out vec2 slopeN){
  slopeN = vec2(0.0);
  float far = smoothstep(0.03, 0.16, px);
  // 숲 바닥: 솔잎·낙엽 / 제주는 검은 흙과 고사리
  float lf = vn(P * 6.3) * 0.5 + vn(P * 15.0 + 3.0) * 0.5;
  vec3 fl = ${l.kind === 2 ? "mix(vec3(0.060, 0.047, 0.032), vec3(0.125, 0.092, 0.055), lf) ; fl = mix(fl, vec3(0.055, 0.095, 0.030) * (0.6 + 0.8 * lf), smoothstep(0.48, 0.62, fbm(P * 0.45 + 8.0)))" : "mix(vec3(0.105, 0.066, 0.036), vec3(0.235, 0.150, 0.080), lf) ; fl = mix(fl, vec3(0.17, 0.155, 0.075) * (0.6 + 0.8 * lf), smoothstep(0.55, 0.68, fbm(P * 0.35 + 8.0)))"};
  vec3 o = mix(grass, fl, smoothstep(0.35, 0.65, w.y + (n2 - 0.5) * 0.3));
  // 억새밭
  vec3 me = mix(vec3(0.150, 0.170, 0.060), vec3(0.330, 0.255, 0.135), 0.35 + 0.65 * dry) * (0.55 + 0.6 * lf) * (0.8 + 0.4 * n1);
  o = mix(o, me, smoothstep(0.35, 0.65, w.w + (n2 - 0.5) * 0.3));
  // 밭: 이랑은 뙈기마다 방향·작물이 다름
  float cr = smoothstep(0.4, 0.6, w.z + (n2 - 0.5) * 0.1);
  if (cr > 0.01) {
    vec2 q = vec2((P.x * 0.94 + P.y * 0.34) / 46.0 + sin(P.y * 0.011) * 0.35, (P.y * 0.94 - P.x * 0.34) / 34.0 + sin(P.x * 0.009) * 0.4);
    vec2 id = floor(q), hh = h22(id + 0.5), dir = hh.x < 0.5 ? vec2(-0.34, 0.94) : vec2(0.94, 0.34);
    float sp = code > 10.5 && code < 11.5 ? 0.30 : 0.72, u = dot(P, dir) / sp, v = dot(P, vec2(dir.y, -dir.x));
    float f = abs(fract(u) - 0.5) * 2.0, mid = smoothstep(0.012, 0.075, px), ridge = mix(smoothstep(0.8, 0.15, f), 0.55, mid * 0.85);
    vec3 soil = ${l.kind === 2 ? "vec3(0.078, 0.053, 0.038)" : "vec3(0.215, 0.150, 0.095)"} * (0.74 + 0.38 * ridge) * (0.75 + 0.5 * mix(lf, 0.5, far));
    float plant;
    vec3 leaf;
    if (code > 13.5) { plant = 0.82; leaf = mix(vec3(0.13, 0.22, 0.035), vec3(0.72, 0.52, 0.02), smoothstep(0.25, 0.5, lf + 0.12)); ridge = 0.8; } // 유채
    else if (code > 10.5) { plant = 0.75; leaf = mix(vec3(0.12, 0.24, 0.04), vec3(0.36, 0.28, 0.15), dry); } // 벼·그루터기
    else {
      plant = ${l.kind === 2 ? "step(0.24, hh.y)" : "mix(step(0.2, hh.y), step(0.8, hh.y) * 0.8, dry)"};
      leaf = mix(vec3(0.075, 0.150, 0.030), hh.x < 0.35 ? vec3(0.115, 0.185, 0.095) : vec3(0.105, 0.205, 0.040), step(0.6, hh.y));
    }
    float cl = smoothstep(0.30, 0.55, vn(vec2(floor(u) * 7.1, v * (code > 10.5 ? 9.0 : 3.3))) * 0.65 + 0.42 * lf);
    float cov = plant * mix(ridge * cl, 0.5, far);
    vec3 fc = mix(soil, leaf * (0.65 + 0.75 * lf), cov);
    o = mix(o, fc * (0.86 + 0.28 * n1), cr);
    float dd = (fract(u) - 0.5) < 0.0 ? 1.0 : -1.0;
    slopeN = -dir * dd * 0.5 * smoothstep(0.15, 0.5, f) * smoothstep(1.0, 0.8, f) * cr * (1.0 - far) * (code > 10.5 ? 0.3 : 1.0);
  }
  return o;
}`;

export function groundMaterial(a: Assets, rural?: RuralLook) {
  const R = !!rural, jeju = rural?.kind === 2;
  return streetMaterial({
    key: rural ? `ground${rural.kind}${rural.sand.join()}${rural.rock.join()}` : "ground",
    uniforms: { tC: { value: a.groundC }, tN: { value: a.groundN } },
    vertHead: `
attribute vec4 aA; // 차도까지, 골목까지, 벽까지, 하늘
attribute vec4 aB; // 잔디, 마사토, 광장, 보도
attribute vec4 aC; // 보도·골목·빈땅 바닥 번호, 종류(0 차도 1 보도 2 연석 옆면 3 물가 옹벽·벼랑)
attribute vec4 aP; // 산책로까지, 산책로 종류, 물가까지, 모래사장
varying vec4 vA; varying vec4 vB; flat varying vec4 vC; varying vec4 vP; flat varying float vPk;${R ? " attribute vec4 aD; varying vec4 vD;" : ""}`,
    vertEnd: "vA = aA; vB = aB; vC = aC; vP = aP; vPk = aP.y;" + (R ? " vD = aD;" : ""),
    fragHead: `
uniform sampler2DArray tC; uniform sampler2DArray tN;
varying vec4 vA; varying vec4 vB; flat varying vec4 vC; varying vec4 vP; flat varying float vPk;
// 박석: 크기가 제각각인 넓적한 화강석. xy 돌 번호, z 이음까지 거리(m)
vec3 bak(vec2 p){
  p += vec2(vn(p * 0.9 + 3.0), vn(p * 0.9 + 17.0)) * 0.2;
  float r = floor(p.y / 0.74), h = h21(vec2(r, 5.0)), w = 0.66 + 0.62 * h, x = p.x / w + h * 9.0, c = floor(x);
  float fy = p.y / 0.74 - r, fx = x - c;
  return vec3(c, r, min(min(fx, 1.0 - fx) * w, min(fy, 1.0 - fy) * 0.74));
}
float gSize(float l){ return l < 0.5 ? ${GROUND_SIZE[0].toFixed(2)} : l < 2.5 ? 2.40 : l < 3.5 ? 1.84 : l < 4.5 ? 3.0 : l < 5.5 ? 2.4 : l < 6.5 ? 2.0 : 2.4; }
${rural ? RURAL(rural) : ""}`,
    frag: `
  float steep = 0.0; vec2 furrow = vec2(0.0);
  float kind = vC.w;
  vec2 P = vW.xz;
  float px = max(length(dFdx(P)), length(dFdy(P)));
  vec2 ddx = dFdx(P), ddy = dFdy(P);
  float n1 = fbm(P * 0.21), n2 = vn(P * 1.7);
  float lay = 0.0, gut = 0.0, curb = 0.0, tact = 0.0, wetS = 0.0;
  vec3 tint = vec3(1.0);
  if (kind < 0.5) {
    lay = 0.0;
    gut = smoothstep(-0.46, -0.44, vA.x)${R ? " * step(0.4, vD.x)" : ""}; // 차도 가장자리 콘크리트 측구
  } else if (kind < 1.5) {
    float e = (n2 - 0.5) * 0.35;
    lay = vC.z;
    if (vB.w + e * 0.2 > 0.5) lay = vC.x;
    if (vA.y < 0.0 && vA.x > 0.0) { lay = vC.y; gut = (lay < 0.5) ? smoothstep(-0.42, -0.40, vA.y)${R ? " * step(0.4, vD.x)" : ""} : 0.0; }
    if (vB.z > 0.5) lay = 2.0;
    if (${R ? "min(vA.x, vA.y) > (vD.x < 0.15 ? 0.32 + e * 0.8 : 0.0) && (vB.x + vB.y > 0.24 + e * 0.12 || (vD.x < 0.15 && vB.x > 0.04))" : "vB.x + vB.y > 0.5 + e * 0.5"}) lay = vB.x + e > vB.y ? 6.0 : 7.0; // 잔디와 마사토가 만나는 곳은 둘 중 하나로
    float sandy = step(0.5, vP.w + e * 0.7);
    if (vP.x + (n2 - 0.5) * (vPk > 1.5 ? ${R ? "0.3" : "0.5"} : 0.06) < 0.0 && (lay > 5.5 || sandy > 0.5)) lay = vPk < 0.5 ? 1.0 : vPk < 1.5 ? 0.0 : 7.0; // 공원 산책로·자전거길·흙길
    else if (sandy > 0.5) { lay = 8.0; wetS = 1.0 - smoothstep(1.5, 6.5, vP.z + e * 2.0); }
    curb = ${R ? "vD.x > 0.12 ? 1.0 - smoothstep(0.17, 0.18, vA.x) : 0.0" : "1.0 - smoothstep(0.17, 0.18, vA.x)"};
    ${R ? "if (vA.x < 0.5 && vD.x <= 0.12 && lay > 5.5) lay = vA.x < 0.22 + e * 0.6 ? 4.0 : 7.0; // 들길 갓길" : ""}
    ${R ? "if (lay < 5.5 && min(vA.x, vA.y) > 0.6 && abs(normalize((vec4(normal, 0.0) * viewMatrix).xyz).y) < 0.87) lay = 7.0; // 가파른 비탈엔 포장을 깔지 않음" : ""}
    // 점자블록 줄 (보도 가운데쯤)
    if (vB.w > 0.6 && lay < 2.5 && vA.y > 1.2) tact = step(2.35, vA.x) * step(vA.x, 2.65);
  } else curb = 2.0;
  ${R ? "if (curb > 1.5 && kind < 2.5 && vD.x < 0.12) curb = 1.0;" : ""}
  if (gut > 0.5) lay = 4.0;
  vec3 base; vec3 nr;
  if (kind > 2.5) {
    // 물가 돌 옹벽 · 높으면 갯바위 벼랑
    vec3 nw = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
    float al = dot(vW, normalize(vec3(nw.z, 0.0, -nw.x) + vec3(1e-4)));
    vec2 uv = vec2(al, vW.y);
    base = texture(tC, vec3(uv / 2.0, 5.0)).rgb;
    base = mix(vec3(dot(base, vec3(0.33))), base, 0.4) * (0.62 + 0.4 * fbm(uv * 0.7));
    float cr = fbm(vec2(al * 0.16, vW.y * 0.42 + al * 0.05)), c2 = vn(vec2(al * 0.9, vW.y * 2.6 + al * 0.4));
    vec3 rock = ${R ? "ROCK * mix(0.4, 1.25, cr * 0.75 + c2 * 0.35)" : "mix(vec3(0.13, 0.115, 0.095), vec3(0.34, 0.31, 0.265), cr * 0.75 + c2 * 0.35)"} * (0.55 + 0.75 * smoothstep(0.25, 0.6, vn(vec2(al * 0.34 + vW.y * 0.2, vW.y * 0.9))));
    ${jeju ? "base *= 0.42;" : ""}
    base = mix(base, rock, ${R ? "max(smoothstep(2.5, 4.5, vA.x), smoothstep(0.55, 0.3, vD.x))" : "smoothstep(2.5, 4.5, vA.x)"});
    base *= 0.42 + 0.58 * smoothstep(vA.y + 0.05, vA.y + 0.7, vW.y); // 물때
    nr = vec3(0.5, 0.5, 0.8);
  } else if (curb > 0.5) {
    // 화강석 연석: 1m 토막 이음
    vec2 uv = curb > 1.5 ? vec2(P.x + P.y, vW.y) : P;
    base = texture(tC, vec3(uv / 2.4 * 0.97 + 0.013, 2.0)).rgb;
    base = mix(vec3(dot(base, vec3(0.33))), base, 0.7) * 1.06;
    nr = vec3(0.5, 0.5, 0.75);
    if (curb > 1.5) base *= 0.78 + 0.22 * smoothstep(0.0, 0.1, vA.y);
  } else if (lay > 8.5) {
    // 정전 마당의 박석
    vec3 k = bak(P);
    float id = h21(k.xy + 0.5), e = k.z + (n2 - 0.5) * 0.03;
    vec2 uv = P / 3.1 + vec2(id * 7.3, id * 3.1);
    float stone = smoothstep(0.018, 0.032 + px * 0.5, e);
    base = textureGrad(tC, vec3(uv * vec2(0.42, 0.40), 4.0), ddx / 7.4, ddy / 7.7).rgb;
    base = vec3(dot(base, vec3(0.36))) * vec3(1.05, 1.0, 0.93) * (0.72 + 0.42 * id) * (0.82 + 0.36 * vn(P * 9.0) * (1.0 - smoothstep(0.02, 0.1, px)) + 0.2 * n1);
    base *= 1.0 - 0.28 * smoothstep(0.09, 0.02, e);
    vec3 soil = textureGrad(tC, vec3(P / 2.4, 7.0), ddx / 2.4, ddy / 2.4).rgb * 0.52;
    base = mix(mix(soil, base, stone), base * 0.9, smoothstep(0.08, 0.3, px));
    vec2 q = vec2(bak(P + vec2(0.02, 0.0)).z - bak(P - vec2(0.02, 0.0)).z, bak(P + vec2(0.0, 0.02)).z - bak(P - vec2(0.0, 0.02)).z) / 0.04;
    vec2 bev = -q * 0.42 * smoothstep(0.075, 0.02, e) + (vec2(vn(P * 5.0), vn(P * 5.0 + 9.0)) - 0.5) * 0.16;
    nr = vec3(0.5 + bev.x * 0.5, 0.5 - bev.y * 0.5, 0.82);
  } else {
    float S = gSize(lay);
    vec2 uv = P / S;
    vec2 dx = ddx / S, dy = ddy / S;
    base = textureGrad(tC, vec3(uv, min(lay, 7.0)), dx, dy).rgb;
    nr = textureGrad(tN, vec3(uv, min(lay, 7.0)), dx, dy).rgb;
    if (lay < 0.5) {
      // 같은 무늬가 되풀이돼 보이지 않게 돌려 겹침 + 땜질·기름때·실금
      vec2 r2 = vec2(P.y, -P.x) * 0.31;
      vec3 b2 = textureGrad(tC, vec3(r2, 0.0), ddx * 0.31, ddy * 0.31).rgb;
      base = mix(base, b2, 0.4) * (0.86 + 0.3 * n1);
      vec2 pc = floor(P / vec2(7.0, 4.6)), pf = fract(P / vec2(7.0, 4.6)) * vec2(7.0, 4.6);
      vec2 ph = h22(pc);
      if (ph.x < 0.16) {
        vec2 lo = vec2(0.6, 0.5) + ph * 0.8, hi = vec2(3.2, 2.0) + h22(pc + 3.3) * vec2(3.0, 2.0);
        float dE = min(min(pf.x - lo.x, hi.x - pf.x), min(pf.y - lo.y, hi.y - pf.y));
        base *= dE > 0.0 ? 0.78 : 1.0;
        base *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.035, abs(dE)));
      }
      float ck = abs(fbm(P * 0.55 + 4.0) - 0.5);
      base *= 1.0 - 0.26 * (1.0 - smoothstep(0.001, 0.006 + px * 0.4, ck)) * smoothstep(0.56, 0.74, vn(P * 0.11 + 9.0)) * smoothstep(0.35, 0.6, vn(P * 0.9 + 2.0));
      base *= 1.0 - 0.22 * smoothstep(0.62, 0.8, vn(P * 0.8 + 31.0)) * smoothstep(0.5, 0.7, vn(P * 0.13));
      base *= 1.0 - 0.18 * smoothstep(-1.6, -0.45, vA.x) * step(kind, 0.5);
    } else if (lay > 5.5 && lay < 6.5) {
      vec3 gA = mix(vec3(0.33, 0.29, 0.17), vec3(0.40, 0.36, 0.22), n1); // 겨울 잔디
      vec3 gB = mix(vec3(0.11, 0.19, 0.05), vec3(0.17, 0.25, 0.08), n1);
      base = base * 2.6 * mix(gB, gA, uDry);
      float bare = smoothstep(0.62, 0.78, fbm(P * 0.33 + 12.0));
      base = mix(base, vec3(0.30, 0.24, 0.17) * (0.8 + 0.4 * n2), bare * 0.6);
      ${R ? "base = fieldG(base, P, vD, vC.z, n1, n2, px, uDry, furrow);" : ""}
      // 산자락: 멀리서는 나무 우듬지로 덮인 숲
      float wood = ${R ? "smoothstep(0.4, 0.6, vD.y)" : "smoothstep(9.0, 15.0, vW.y)"} * smoothstep(60.0, 220.0, length(vW - uEye));
      float cn = vn(P * 0.16) * 0.6 + vn(P * 0.37 + 5.0) * 0.4;
      vec3 fo = ${jeju ? "mix(vec3(0.030, 0.052, 0.020), vec3(0.055, 0.075, 0.028), smoothstep(0.4, 0.62, fbm(P * 0.02 + 3.0)))" : "mix(mix(vec3(0.050, 0.085, 0.028), vec3(0.125, 0.100, 0.075), uDry), vec3(0.034, 0.047, 0.025), smoothstep(0.45, 0.6, fbm(P * 0.012 + 3.0)))"};
      base = mix(base, fo * (0.35 + 1.25 * cn), wood);
    } else if (lay > 7.5) {
      // 바닷모래: 밟힌 자국과 바람 결, 물가는 젖어 짙고 번들거림
      float gr = dot(base, vec3(0.33)) * 2.6;
      float foot = smoothstep(0.35, 0.75, vn(P * 2.3)) * smoothstep(0.3, 0.6, vn(P * 0.6 + 9.0));
      base = ${R ? "SAND * (0.83 + 0.24 * n1)" : "mix(vec3(0.44, 0.36, 0.255), vec3(0.53, 0.45, 0.335), n1)"} * (0.7 + 0.32 * gr) * (1.0 - 0.16 * foot);
      base *= mix(1.0, 0.46, wetS);
    } else {
      base *= (0.84 + 0.3 * n1) * (lay < 2.5 ? 0.86 : 1.0);
      ${R ? "if (lay > 6.5 && lay < 7.5 && vPk > 1.5 && vP.x < 0.6) base *= mix(vec3(0.60, 0.53, 0.45), vec3(1.0), 0.35 * n2); // 산길 흙" : ""}
      if (lay > 4.5 && lay < 5.5) base = mix(vec3(dot(base, vec3(0.33))) * vec3(1.02, 1.0, 0.97), base, 0.5); // 돌판 색 얼룩은 차분하게
      // 껌 자국·물때
      vec2 gc = floor(P * 2.1); vec2 gh = h22(gc);
      float gum = 1.0 - smoothstep(0.012, 0.022, length(fract(P * 2.1) - 0.2 - gh * 0.6) / 2.1);
      base *= 1.0 - 0.35 * gum * step(gh.x, 0.16) * (1.0 - smoothstep(0.004, 0.02, px));
      if (gut > 0.5) { float jt = abs(fract((P.x + P.y) * 0.5) - 0.5); base *= (0.86 + 0.14 * smoothstep(0.0, 0.01 + px, jt)) * 0.92; }
    }
    if (tact > 0.5) {
      vec2 q = fract(P / 0.3) - 0.5;
      float bar = smoothstep(0.02, 0.0, abs(abs(fract(P.x / 0.075 + P.y / 0.075) - 0.5) - 0.25) - 0.1);
      base = mix(vec3(0.46, 0.315, 0.07), vec3(0.56, 0.40, 0.10), bar) * (0.72 + 0.4 * n1) * (0.85 + 0.15 * step(max(abs(q.x), abs(q.y)), 0.485));
      nr = vec3(0.5, 0.5, 0.8);
    }
  }
  ${R ? `if (kind < 1.5 && lay > 5.5 && curb < 0.5) {
    // 가파른 비탈과 갯바위: 흙 대신 바위
    vec3 gw = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
    steep = smoothstep(${jeju ? "0.80, 0.68" : "0.76, 0.62"}, gw.y + (fbm(P * 0.21 + 5.0) - 0.5) * 0.24);
    if (vC.z > 12.5 && vC.z < 13.5) steep = max(steep, smoothstep(0.42, 0.52, vB.x * 0.4 + 0.3 * n1 + 0.1 * n2));
    base = mix(base, rockC(vW, vW.y), steep);
    furrow *= 1.0 - steep;
    furrow += steep * (vec2(fbm(P * 0.9 + vec2(0.3, 0.0)) - fbm(P * 0.9 - vec2(0.3, 0.0)), fbm(P * 0.9 + vec2(0.0, 0.3)) - fbm(P * 0.9 - vec2(0.0, 0.3)))) * -1.6;
    nr.b = mix(nr.b, 0.86, steep);
  }` : ""}
  // 떨어진 꽃잎·낙엽: 군데군데 모이고, 연석·벽 밑에 더 쌓임
  if (uLitter > 0.5 && kind < 1.5) {
    bool lf = uLitter > 1.5;
    float gather = smoothstep(0.48, 0.74, fbm(P * 0.42 + 11.0)), side = max(1.0 - smoothstep(0.0, 0.7, abs(vA.x)), 1.0 - smoothstep(0.1, 1.0, vA.z));
    float dens = (kind < 0.5 ? 0.05 : 0.14) + (kind < 0.5 ? 0.10 : 0.32) * gather + 0.34 * side;
    dens *= lf ? 0.72 : 0.9;
    vec3 far_ = lf ? vec3(0.36, 0.17, 0.04) : vec3(0.86, 0.60, 0.67);
    float cell = lf ? 0.13 : 0.055, far = smoothstep(0.25, 0.9, px / cell);
    vec2 g = P / cell; vec3 one = vec3(0.0); float on = 0.0;
    for (int i = 0; i < 2; i++) {
      vec2 q = g + float(i) * vec2(0.5, 0.37), id = floor(q) + float(i) * 31.0; vec2 r = h22(id);
      if (h21(id + 3.7) > dens) continue;
      float an = r.x * 6.283; vec2 f = fract(q) - 0.5 - (r - 0.5) * 0.35; f = mat2(cos(an), -sin(an), sin(an), cos(an)) * f;
      float d = lf ? abs(f.x) / (0.24 * (1.0 - min(1.0, f.y * f.y * 7.0)) + 1e-3) : length(f * vec2(3.6, 2.5));
      float m = 1.0 - smoothstep(0.85, 1.15, d);
      vec3 c = lf ? (r.y < 0.34 ? vec3(0.62, 0.36, 0.045) : r.y < 0.6 ? vec3(0.46, 0.10, 0.03) : r.y < 0.82 ? vec3(0.52, 0.20, 0.04) : vec3(0.22, 0.12, 0.055)) : mix(vec3(0.82, 0.50, 0.59), vec3(0.95, 0.80, 0.84), r.y);
      one = mix(one, c, m); on = max(on, m);
    }
    base = mix(base, mix(one, far_, far), mix(on, dens * 0.34, far));
  }
  // 벽 밑·연석 밑 때와 그늘
  float wall = vA.z;
  float con = 1.0 - smoothstep(0.0, 1.1, wall);
  base *= 1.0 - 0.24 * con * (0.6 + 0.8 * n2);
  if (kind > 0.5 && kind < 1.5 && lay < 7.5) base *= 1.0 - 0.12 * (1.0 - smoothstep(0.0, 0.5, abs(vA.y))) * step(0.3, vA.x);
  // 눈·비
  float up = clamp(normal.y, 0.0, 1.0);
  float pud = smoothstep(0.52, 0.64, fbm(P * 0.5 + 21.0)) * uWet;
  ${R ? "pud *= smoothstep(0.955, 0.985, (vec4(normal, 0.0) * viewMatrix).y) * (lay > 5.5 ? 0.12 : 1.0); // 비탈·흙·모래엔 물이 고이지 않음" : ""}
  float snow = uSnow * smoothstep(0.25, 0.55, fbm(P * 0.6 + 5.0) + 0.25 * smoothstep(-1.0, 1.0, vA.x) + 0.2 * smoothstep(0.0, 1.5, 1.6 - wall));
  if (kind < 0.5) snow *= 0.55;
  base = mix(base, vec3(0.82, 0.85, 0.9), snow);
  base *= 1.0 - 0.42 * uWet;
  diffuseColor.rgb = base;
  sRough = mix(nr.b, 0.92, snow);
  sRough = mix(sRough, mix(0.34, 0.05, pud), uWet);
  sRough = mix(sRough, 0.2, wetS * wetS * (1.0 - snow));
  sSpec = mix(0.035, 0.025, uWet);
  sRefl = mix(1.0, 0.5 + 0.25 * (1.0 - uNight), uWet); // 나머지는 젖은 길 반사(wet.ts)가 채움
  float nk = (1.0 - smoothstep(0.012, 0.09, px)) * (1.0 - pud) * (1.0 - snow * 0.8);
  if (curb < 0.5) {
    vec2 nn = (nr.xy * 2.0 - 1.0) * nk * 1.15 * (1.0 - 0.8 * wetS) + vec2(furrow.x, -furrow.y);
    if (lay > 7.5 && lay < 8.5) nn += (vec2(vn(P * 2.3 + 0.35), vn(P.yx * 2.3 + 3.1)) - 0.5) * 0.5 * (1.0 - wetS) * nk; // 울퉁불퉁한 모래
    // 비탈(모래사장·산길·다리 어귀)은 땅 기울기를 따름
    vec3 gn = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
    vec3 wn = normalize(gn + vec3(nn.x, 0.0, -nn.y));
    normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
  }
  sAO = vA.w * (1.0 - 0.5 * con * con);
  if (kind < 0.5) sAO *= 0.72 + 0.28 * smoothstep(0.0, -0.35, vA.x);
  sBounce = 0.6;`,
  });
}

/** uDry(겨울 잔디)는 계절마다 한 번 정함 */
export function setSeason(m: THREE.MeshStandardMaterial, dry: number) {
  const f = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    f.call(m, sh, r);
    sh.uniforms.uDry = { value: dry };
    sh.fragmentShader = "uniform float uDry;\n" + sh.fragmentShader;
  };
}

/** 조각 하나 짓기. (cx, cz) = 조각 번호. 물 위 칸은 비움 */
/** 한 번에 끝까지 짓기 */
export function buildChunk(f: StreetField, cx: number, cz: number, heightAt: (x: number, z: number) => number, y0: number, mat: THREE.Material, far = false): THREE.Mesh | null {
  const g = chunkSteps(f, cx, cz, heightAt, y0, mat, far);
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}
/** 몇 줄씩 나눠 짓기 (걷는 중 화면이 멈칫하지 않게) */
export function* chunkSteps(f: StreetField, cx: number, cz: number, heightAt: (x: number, z: number) => number, y0: number, mat: THREE.Material, far = false): Generator<void, THREE.Mesh | null> {
  // 멀리(far): 144m 칸을 6m 격자로 성기게, 16cm 낮춰 깔아 가까운 촘촘한 칸에 가려지게
  const size = far ? FAR : CH, N = far ? 24 : 32, CELL = size / N;
  const x0 = cx * size, z0 = cz * size;
  y0 -= far ? 0.16 : 0;
  const n1 = N + 1;
  const A = new Float32Array(n1 * n1 * 4);
  const B = new Uint8Array(n1 * n1 * 4);
  const C = new Uint8Array(n1 * n1 * 3);
  const FC = new Float32Array(n1 * n1);
  const RY = new Float32Array(n1 * n1);
  const HY = new Float32Array(n1 * n1);
  const D = new Float32Array(n1 * n1 * 4);
  const R = f.rural, W2 = R ? new Uint8Array(n1 * n1 * 4) : null; // 읍내·숲·밭·억새
  const LD = new Float32Array(n1 * n1); // 땅이 있는 정도 (0보다 작으면 물·물길)
  const r = new Float64Array(4), pt = new Float64Array(2);
  let any = false;
  for (let j = 0; j < n1; j++) {
    if (j % 3 === 2) yield;
    for (let i = 0; i < n1; i++) {
      const x = x0 + i * CELL, z = z0 + j * CELL, k = j * n1 + i;
      if (Math.abs(x) > f.hw + CELL || Math.abs(z) > f.hd + CELL) {
        LD[k] = -9;
        continue;
      }
      f.roads(x, z, r);
      const wall = f.wall(x, z);
      const c = Math.max(r[0], 1.9 - wall);
      const inB = wall > 3.9 && f.building(x, z) >= 0;
      FC[k] = c;
      A[k * 4] = c;
      A[k * 4 + 1] = r[1];
      A[k * 4 + 2] = wall;
      A[k * 4 + 3] = inB ? 0.3 : f.sky(x, z);
      const zn = f.zone(x, z);
      const town = R ? R.town(x, z) : 1;
      const major = r[0] < (r[3] >= 3 ? 11 : 6.5) && town > 0.12;
      const hy = heightAt(x, z);
      const sh = f.shore?.d(x, z) ?? 60;
      const sand = f.shore ? (f.sandy(x, z) ? 1 : sh < 20 ? f.shore.sand(x, z) : 0) : 0;
      const nat = R ? R.nature(x, z, town) : 0;
      const green = R ? nat !== 0 && c > 0.3 : ((f.inside("g", x, z) && c > 1.2) || f.wild(x, z, hy, c, wall)) && r[1] > 0.4 && !f.court(x, z); // 산자락은 숲 바닥
      const yard = f.yards.length > 0 && f.yard(x, z); // 정전 마당은 돌판
      const her = !green && !yard && f.inside("h", x, z);
      const plaza = !green && !yard && !her && f.inside("q", x, z);
      const park = !green && !yard && !her && !plaza && f.inside("p", x, z);
      LD[k] = f.land(x, z, !far);
      if (far) pt[0] = 3;
      else f.path(x, z, pt);
      if (yard || c < 0.6 || r[1] < 0.3) pt[0] = 3; // 돌마당과 찻길 위로는 산책로를 긋지 않음
      D[k * 4] = pt[0];
      D[k * 4 + 1] = pt[1];
      D[k * 4 + 2] = Math.min(40, sh);
      D[k * 4 + 3] = c > 1 && r[1] > 0.5 ? sand : 0;
      B[k * 4] = green ? 255 : 0;
      if (R && W2) {
        // 풀밭 가장자리가 계단지지 않게: 길·집·읍내까지의 거리로 부드럽게
        const own = nat === 0 ? Math.min(-0.01, (0.3 - town) * 25) : R.mapped(x, z) || town < 0.02 ? 9 : Math.max(0.01, (0.3 - town) * 25);
        const gd = Math.min(own, r[1] - 0.25, r[0] - 0.3, f.wall(x, z, false) - 1.7);
        B[k * 4] = her || plaza || park ? 0 : Math.max(0, Math.min(255, 128 + (gd / CELL) * 128));
        W2[k * 4] = town * 255;
        W2[k * 4 + 1] = nat === 1 ? 255 : 0;
        W2[k * 4 + 2] = nat === 3 || nat === 7 ? 255 : 0;
        W2[k * 4 + 3] = nat === 2 ? 255 : 0;
      }
      B[k * 4 + 1] = her ? 255 : 0;
      B[k * 4 + 2] = plaza ? 255 : 0;
      B[k * 4 + 3] = major && !yard && !her && (R || !green) ? (R ? 255 * Math.min(1, town * 1.8) : 255) : 0;
      C[k * 3] = zn.side;
      C[k * 3 + 1] = r[2] >= 1 ? zn.road : zn.alley;
      C[k * 3 + 2] = yard ? G.bak : park ? G.asphalt : zn.lot;
      if (R && nat > 2 && nat < 8) C[k * 3 + 2] = nat === 6 ? 13 : nat === 7 ? 11 : nat === 3 ? (zn.canola && R.bloom(x, z) ? 14 : 10) : 12;
      RY[k] = f.over?.sunk(x, z) ? 0 : R ? f.raise(r[0], r[1]) * town : green || her ? f.raise(r[0], r[1]) + 0.04 : f.raise(r[0], r[1]);
      HY[k] = heightAt(x, z);
      any = true;
    }
  }
  if (!any) return null;
  if (!R && !far) {
    // 잔디·마사토·광장 가장자리가 격자대로 톱니지지 않게 이웃과 섞음 (칸 둘레 줄은 옆 칸과 맞도록 그대로)
    const S = B.slice();
    for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) for (let q = 0; q < 3; q++) {
      const v = (a: number, b: number) => S[((j + b) * n1 + i + a) * 4 + q];
      B[(j * n1 + i) * 4 + q] = (v(0, 0) * 4 + (v(-1, 0) + v(1, 0) + v(0, -1) + v(0, 1)) * 2 + v(-1, -1) + v(1, -1) + v(-1, 1) + v(1, 1)) / 16;
    }
  }
  const pos: number[] = [], aA: number[] = [], aB: number[] = [], aC: number[] = [], aP: number[] = [], aD: number[] = [], nor: number[] = [], idx: number[] = [];
  type P = { u: number; v: number };
  const vtx = (p: P, kind: number, k0: number) => {
    const i = Math.min(N - 1, Math.floor(p.u)), j = Math.min(N - 1, Math.floor(p.v)), fu = p.u - i, fv = p.v - j;
    const a = j * n1 + i, b = a + 1, c = a + n1, d = c + 1;
    const wa = (1 - fu) * (1 - fv), wb = fu * (1 - fv), wc = (1 - fu) * fv, wd = fu * fv;
    const L = (arr: Float32Array | Uint8Array, s: number, o: number) => arr[a * s + o] * wa + arr[b * s + o] * wb + arr[c * s + o] * wc + arr[d * s + o] * wd;
    const h = L(HY, 1, 0);
    const y = y0 + h + (kind === 0 ? 0 : L(RY, 1, 0));
    pos.push(x0 + p.u * CELL, y, z0 + p.v * CELL);
    aA.push(L(A, 4, 0), L(A, 4, 1), L(A, 4, 2), L(A, 4, 3));
    aB.push(L(B, 4, 0), L(B, 4, 1), L(B, 4, 2), L(B, 4, 3));
    if (W2) aD.push(L(W2, 4, 0), L(W2, 4, 1), L(W2, 4, 2), L(W2, 4, 3));
    aC.push(C[k0 * 3], C[k0 * 3 + 1], C[k0 * 3 + 2], kind);
    aP.push(L(D, 4, 0), D[k0 * 4 + 1], L(D, 4, 2), L(D, 4, 3));
    // 땅 기울기 (비탈에서 빛이 맞게)
    const gx = (HY[b] - HY[a]) * (1 - fv) + (HY[d] - HY[c]) * fv, gz = (HY[c] - HY[a]) * (1 - fu) + (HY[d] - HY[b]) * fu;
    const gl = Math.hypot(gx, CELL, gz);
    nor.push(-gx / gl, CELL / gl, -gz / gl);
    return pos.length / 3 - 1;
  };
  const bil = (A2: Float32Array, p: P) => {
    const i = Math.min(N - 1, Math.floor(p.u)), j = Math.min(N - 1, Math.floor(p.v)), fu = p.u - i, fv = p.v - j, a = j * n1 + i;
    return (A2[a] * (1 - fu) + A2[a + 1] * fu) * (1 - fv) + (A2[a + n1] * (1 - fu) + A2[a + n1 + 1] * fu) * fv;
  };
  /** 옆면 하나: 위 두 점(p, s), 아래 두 점, 보는 쪽 = 값이 작아지는 쪽 (-gx, -gz) */
  const side4 = (p: P, s: P, lo: number[], hi: number[], gx: number, gz: number, kind: number) => {
    const gl = Math.hypot(gx, gz) || 1;
    for (const id of [...lo, ...hi]) {
      nor[id * 3] = -gx / gl;
      nor[id * 3 + 1] = 0;
      nor[id * 3 + 2] = -gz / gl;
      aC[id * 4 + 3] = kind;
    }
    const dx = s.u - p.u, dz = s.v - p.v;
    if (dx * gz - dz * gx > 0) idx.push(lo[0], hi[1], lo[1], lo[0], hi[0], hi[1]);
    else idx.push(lo[0], lo[1], hi[1], lo[0], hi[1], hi[0]);
  };
  /** 땅이 끊기는 자리(물가)에서 자르고, 물 쪽엔 옹벽을 세움 */
  const clip = (ps: P[], kind: number, k0: number, q: number[]) => {
    const out: P[] = [], cut: P[] = [];
    for (let e = 0; e < ps.length; e++) {
      const a = ps[e], b = ps[(e + 1) % ps.length], va = bil(LD, a), vb = bil(LD, b);
      if (va > 0) out.push(a);
      if (va > 0 !== vb > 0) {
        const t = va / (va - vb), p = { u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t };
        out.push(p);
        cut.push(p);
      }
    }
    if (out.length > 2) poly(out, kind, k0);
    for (let e = 0; e + 1 < cut.length; e += 2) {
      const p = cut[e], s = cut[e + 1];
      const x = x0 + ((p.u + s.u) / 2) * CELL, z = z0 + ((p.v + s.v) / 2) * CELL;
      if (!f.shore || (f.over && f.over.gap(x, z) < 2) || (f.shore.d(x, z) < -0.9 && f.deck(x, z) < 1.2)) continue; // 청계천 옹벽·다리 옆면은 따로 지음
      const hi = [vtx(p, kind, k0), vtx(s, kind, k0)], lo = [vtx(p, kind, k0), vtx(s, kind, k0)];
      const wl = f.shore.level(x, z);
      for (const [h, l] of [[hi[0], lo[0]], [hi[1], lo[1]]]) {
        const y = pos[h * 3 + 1];
        pos[l * 3 + 1] = Math.min(y - 0.1, wl - 1.4);
        aA[h * 4] = aA[l * 4] = y - wl;
        aA[h * 4 + 1] = aA[l * 4 + 1] = wl; // 옆면에선 물 높이
      }
      side4(p, s, lo, hi, LD[q[1]] + LD[q[2]] - LD[q[0]] - LD[q[3]], LD[q[2]] + LD[q[3]] - LD[q[0]] - LD[q[1]], 3);
    }
  };
  const poly = (ps: P[], kind: number, k0: number) => {
    const ids = ps.map((p) => vtx(p, kind, k0));
    for (let i = 1; i + 1 < ids.length; i++) idx.push(ids[0], ids[i + 1], ids[i]);
  };
  // 같은 칸 꼭짓점을 나눠 쓰기: 통짜 칸은 격자 번호를 기억
  const share = [new Int32Array(n1 * n1).fill(-1), new Int32Array(n1 * n1).fill(-1)];
  const gv = (i: number, j: number, kind: number, k0: number) => {
    const k = j * n1 + i;
    const s = share[kind][k];
    if (s >= 0 && aC[s * 4] === C[k0 * 3] && aC[s * 4 + 1] === C[k0 * 3 + 1] && aC[s * 4 + 2] === C[k0 * 3 + 2]) return s;
    return (share[kind][k] = vtx({ u: i, v: j }, kind, k0));
  };
  yield;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = j * n1 + i;
      const q = [k, k + 1, k + 1 + n1, k + n1];
      const dry = q.filter((t) => LD[t] > 0).length;
      if (!dry) continue;
      const c = q.map((t) => FC[t]);
      const inn = c.filter((t) => t < 0).length;
      if (inn === 0 || inn === 4) {
        const kind = inn === 4 ? 0 : 1;
        if (dry < 4) {
          clip([{ u: i, v: j }, { u: i + 1, v: j }, { u: i + 1, v: j + 1 }, { u: i, v: j + 1 }], kind, k, q);
          continue;
        }
        const a = gv(i, j, kind, k), b = gv(i + 1, j, kind, k), d = gv(i + 1, j + 1, kind, k), e = gv(i, j + 1, kind, k);
        idx.push(a, d, b, a, e, d);
        continue;
      }
      // 경계 칸: 0인 곳을 이어 차도·보도로 나누고 연석 세움
      const cs: P[] = [{ u: i, v: j }, { u: i + 1, v: j }, { u: i + 1, v: j + 1 }, { u: i, v: j + 1 }];
      const road: P[] = [], side: P[] = [], cut: P[] = [];
      for (let e = 0; e < 4; e++) {
        const a = cs[e], b = cs[(e + 1) % 4], va = c[e], vb = c[(e + 1) % 4];
        (va < 0 ? road : side).push(a);
        if (va < 0 !== vb < 0) {
          const t = va / (va - vb);
          const p = { u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t };
          road.push(p);
          side.push(p);
          cut.push(p);
        }
      }
      if (dry < 4) {
        if (road.length > 2) clip(road, 0, k, q);
        if (side.length > 2) clip(side, 1, k, q);
        if (cut.some((p) => bil(LD, p) <= 0)) continue;
      } else {
        if (road.length > 2) poly(road, 0, k);
        if (side.length > 2) poly(side, 1, k);
      }
      for (let e = 0; e + 1 < cut.length; e += 2) {
        const p = cut[e], s = cut[e + 1];
        const lo = [vtx(p, 0, k), vtx(s, 0, k)], hi = [vtx(p, 1, k), vtx(s, 1, k)];
        // 옆면 법선: 차도 쪽 (거리값이 작아지는 쪽)
        const gx = c[1] + c[2] - c[0] - c[3], gz = c[2] + c[3] - c[0] - c[1];
        aA[lo[0] * 4 + 1] = aA[lo[1] * 4 + 1] = 0; // 옆면 높이 (아래 0, 위 0.14)
        aA[hi[0] * 4 + 1] = aA[hi[1] * 4 + 1] = 0.14;
        side4(p, s, lo, hi, gx, gz, 2); // 보는 쪽이 차도가 되게
      }
    }
  if (!idx.length) return null;
  yield;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Int8BufferAttribute(new Int8Array(nor.map((v) => Math.round(v * 127))), 3, true));
  g.setAttribute("aA", new THREE.Float32BufferAttribute(aA, 4));
  g.setAttribute("aB", new THREE.Uint8BufferAttribute(new Uint8Array(aB.map((v) => Math.round(v))), 4, true));
  if (W2) g.setAttribute("aD", new THREE.Uint8BufferAttribute(new Uint8Array(aD.map((v) => Math.round(v))), 4, true));
  g.setAttribute("aP", new THREE.Float32BufferAttribute(aP, 4));
  g.setAttribute("aC", new THREE.Uint8BufferAttribute(new Uint8Array(aC), 4));
  g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  let cut = f.over ? carve(g, f.over.band) : g;
  for (const p of f.ponds) if (Math.hypot(p.x - x0 - size / 2, p.z - z0 - size / 2) < p.r + size * 0.71 && cut.getAttribute("position").count) cut = carve(cut, p.band);
  if (!cut.getAttribute("position").count) return null;
  cut.computeBoundingSphere();
  const m = new THREE.Mesh(cut, mat);
  m.receiveShadow = true;
  m.matrixAutoUpdate = false;
  return m;
}

/** 물길 자리를 도려냄 (정수로 줄여 담은 속성은 되돌려 담음) */
function carve(g: THREE.BufferGeometry, b: Band) {
  const c = carveGeometry(g, b);
  if (!c) return g;
  for (const k of Object.keys(g.attributes)) {
    const o = g.getAttribute(k) as THREE.BufferAttribute, n = c.getAttribute(k) as THREE.BufferAttribute;
    if (o.array instanceof Float32Array) continue;
    const T = o.array.constructor as Uint8ArrayConstructor | Int8ArrayConstructor;
    c.setAttribute(k, new THREE.BufferAttribute(new T(n.array.length).map((_, i) => Math.round(n.array[i])), n.itemSize, o.normalized));
  }
  g.dispose();
  return c;
}

/** 바닥 높이 (걷는 사람 발밑) */
export function floorY(f: StreetField, x: number, z: number, h: number, y0: number) {
  return y0 + h + f.step(x, z);
}
export { sm };
