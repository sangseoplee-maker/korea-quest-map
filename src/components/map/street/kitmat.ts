/** 모형(kit.pack) 재질: 사람(걷는 몸짓)·차·소품(바퀴·등·신호)·나무(잎 판) + 그림자용 깊이 재질 */
import * as THREE from "three";
import type { Assets } from "./assets";
import { folkGLSL, type FolkSex, lookOf } from "./folks";
import { streetMaterial, U } from "./lit";
import { walkGLSL, type WalkTable } from "./walkers";

// ───────── 사람
const CLEAR = `
  // 카메라 바로 앞을 막는 행인은 점점이 비켜 줌
  if (length(vViewPosition) < 1.9 && fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711, 0.00584)))) > smoothstep(1.0, 1.9, length(vViewPosition))) discard;`;
/** 사진 여섯 사람 (folks.ts): 그림 옅기 0.4~1 = 머리 칸은 머리털 정도, 옷 칸은 0 그대로·0.25~1 물들일 옷감의 밝기 결 */
function folkMaterial({ walk, folk }: Pick<Assets, "walk" | "folk">) {
  return streetMaterial({
    key: "folk",
    vertHead: "uniform float uTimeV;\n" + walkGLSL(walk) + folkGLSL + "attribute vec3 iT; attribute vec3 iB; varying vec2 vU; flat varying vec2 vK; flat varying vec3 vT; flat varying vec3 vS; varying float vAO; varying vec3 vL;",
    vertN: "vec3 sP = position; bool on = mine(); if (on) { if (aCol.x > 5.5 && aCol.z < 0.5) sP -= objectNormal * 0.016 * smoothstep(0.80, 0.90, sP.y); /* 바지허리가 윗옷 밖으로 비치지 않게 */ pose(sP, objectNormal); } else sP = vec3(0.0, 1.0, 0.0);",
    vert: "transformed = sP;",
    vertEnd: `
  vU = aUv; vAO = aCol.y / 255.0; vL = position;
  float base = aCol.w > 2.5 ? 3.0 : 0.0, r = fract(iA.z * 87.13);
  vK = vec2(aCol.z, aCol.z > 0.5 && aCol.z < 1.5 ? base + iH.x : aCol.w);
  // 살결은 조금씩, 머리는 열에 셋쯤 갈색·잿빛 염색
  vS = aCol.z > 2.5 ? (r < 0.72 ? vec3(0.85 + 0.4 * r) : r < 0.9 ? vec3(2.3, 1.55, 1.15) : vec3(1.7, 1.6, 1.6)) : vec3(1.0);
  vT = aCol.x > 5.5 ? iB : iT;
  if (aCol.z > 4.5) { // 한복: 정점 빛깔
    vec2 q = floor(aUv * 65535.0 + 0.5), hi = floor(q / 256.0); vec3 c = vec3(q.x - hi.x * 256.0, hi.x, q.y - hi.y * 256.0) / 255.0;
    vT = pow(c, vec3(hi.y < 0.5 ? 2.2 : 1.3)) * (hi.y < 0.5 ? vec3(1.0) : hi.y < 1.5 ? iT : iB); vS.x = hi.y;
  }`,
    fragHead: "uniform sampler2DArray tFolk; varying vec2 vU; flat varying vec2 vK; flat varying vec3 vT; flat varying vec3 vS; varying vec3 vL; varying float vAO;",
    frag: `${CLEAR}
  float d = length(vW - uEye), cl = 0.0;
  if (vK.x > 4.5) {
    cl = step(0.5, vS.x); diffuseColor.rgb = vT * (1.0 + (vn(vL.xy * 9.0) - 0.5) * 0.12); sRough = 0.8;
  } else {
    vec4 t = texture(tFolk, vec3(vU, vK.y));
    float a = clamp((t.a - 0.4) / 0.6, 0.0, 1.0);
    vec3 c = t.rgb;
    if (vK.x < 0.5) {
      cl = 1.0; sRough = 0.86;
      if (vT.x > -0.5) c = mix(c, vT * clamp((a - 0.25) / 0.75, 0.0, 1.0) * 2.5, smoothstep(0.08, 0.2, a));
      c *= 1.0 + (vn(vL.xy * 260.0 + vL.z * 90.0) - 0.5) * 0.14 * (1.0 - smoothstep(0.9, 2.2, d));
    } else if (vK.x < 1.5) { sRough = 0.55; }
    else if (vK.x < 2.5) { sRough = 0.45; }
    else { float hr = vK.x > 3.5 ? 1.0 : a; c *= mix(vec3(1.0), vS, hr); sRough = mix(0.5, 0.46, hr); sSpec = mix(0.028, 0.05, hr); }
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
    depthMaterial("folk", head + folkGLSL, "vec3 q = normal; if (mine()) { pose(transformed, q); transformed -= q * 0.016; } else transformed = vec3(0.0, 1.0, 0.0);", u()),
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
    // 가까이: 또렷한 잎 가장자리, 멀리: 잔가지가 뭉개지지 않게 옅기를 그대로 (alphaToCoverage)
    float a = mix(clamp((t.a - 0.42) / max(fwidth(t.a), 0.04) + 0.5, 0.0, 1.0), clamp(t.a * (abs(vI.x - 3.0) < 0.5 ? 1.15 : 1.9), 0.0, 1.0), fr);
    if (a < 0.08 || (vI.x > 5.5 && length(vViewPosition) < 1.5)) discard; // 눈앞의 억새·풀은 비켜 줌
    diffuseColor.a = a;
    diffuseColor.rgb = t.rgb * vT * (0.55 + 0.6 * vC.r);
    sRough = 0.85; sSpec = 0.025; sF90 = 0.12;
    // 잎은 위를 보는 둥근 덩어리처럼 빛 받게 + 뒤에서 비치는 빛
    vec3 nu = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    normal = normalize(normal * faceDirection * 0.8 + nu * 0.55);
    sAO = 0.45 + 0.55 * vC.r;
    if (abs(vI.x - 3.0) > 0.5) sEmis = diffuseColor.rgb * 0.05 * (1.0 - uNight);
  } else {
    float g = vn(vec2(vL.x * 14.0 + vL.z * 14.0, vL.y * 3.2)) * 0.6 + vn(vL.xy * 31.0) * 0.4;
    diffuseColor.rgb = pow(vC, vec3(2.0)) * (0.62 + 0.75 * g);
    sRough = 0.95; sAO = 0.85;
  }
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.83, 0.88), uSnow * 0.55 * smoothstep(0.3, 0.8, (vec4(normal, 0.0) * viewMatrix).y));`,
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
export function billboardMaterial(atlas: THREE.Texture, cols = 4) {
  return streetMaterial(
    {
      key: "treefar" + cols,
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
  diffuseColor.rgb = t.rgb / max(t.a, 0.001)${cols > 4 ? " * vec3(0.68, 0.71, 0.63)" : ""};
  diffuseColor.a = clamp(t.a * 1.25, 0.0, 1.0);
  normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz * 0.8 + normalize(vViewPosition) * 0.6);
  sAO = 0.6 + 0.4 * vQ.y; sRough = 0.95; sF90 = 0.1;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.83, 0.88), uSnow * 0.3);`,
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
  n = 0;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, readonly cap: number, attrs: Record<string, number>, shadow = true, depth?: THREE.Material) {
    const g = new THREE.BufferGeometry(), P = geo.userData.parts as THREE.BufferGeometry[] | undefined;
    if ((this.folk = geo.userData.folk)) {
      mat = mat.userData.folk ?? mat;
      depth = depth?.userData.folk ?? depth;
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
    if (this.folk) a = lookOf(this.folk, a.iA[2], a);
    if (this.parts.length) {
      for (let p = 0; p < 3; p++) this.parts[p * 3 + a.iH[p]]?.add(x, y, z, ry, s, a, sy);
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
