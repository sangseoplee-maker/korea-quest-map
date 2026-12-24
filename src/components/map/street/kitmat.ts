/** 모형(kit.pack) 재질: 사람(걷는 몸짓)·차·소품(바퀴·등·신호)·나무(잎 판) + 그림자용 깊이 재질 */
import * as THREE from "three";
import type { Assets } from "./assets";
import { streetMaterial, U } from "./lit";

// ───────── 사람
const GAIT = `
attribute vec4 aCol; attribute vec4 aLimb;
attribute vec4 iA; // 걸음 위상, 걸음 크기(0 섬 ~1 걷기 ~1.6 뛰기), 씨앗, 오른손에 우산(1)
void rx(inout vec3 p, inout vec3 n, vec3 o, float a){ float c = cos(a), s = sin(a); p -= o; p = vec3(p.x, p.y * c + p.z * s, p.z * c - p.y * s) + o; n = vec3(n.x, n.y * c + n.z * s, n.z * c - n.y * s); }
void pose(inout vec3 p, inout vec3 n){
  float ph = iA.x, am = iA.y, ch = floor(aLimb.x + 0.5);
  vec3 w = aLimb.yzw / 255.0;
  float sgn = (ch == 2.0 || ch == 4.0) ? 1.0 : -1.0;
  float f = ph + (ch == 2.0 || ch == 3.0 ? 3.14159 : 0.0);
  float run = max(0.0, am - 1.0);
  if (ch == 1.0 || ch == 2.0) {
    float k = 0.5 + 0.5 * cos(f + 0.75);
    float knee = (0.06 + (0.88 + run * 1.3) * k * k * k) * min(am, 1.15);
    float hip = 0.43 * am * sin(f) + 0.06 * am;
    rx(p, n, vec3(sgn * 0.104, 0.085, -0.012), w.z * am * 0.3 * sin(f + 0.9));
    rx(p, n, vec3(sgn * 0.1, 0.505, 0.018), -w.y * knee);
    rx(p, n, vec3(sgn * 0.092, 0.93, 0.0), w.x * hip);
  } else if (ch == 3.0 && iA.w > 0.5) {
    rx(p, n, vec3(sgn * 0.235, 1.135, -0.034), w.y * 1.95);
    rx(p, n, vec3(sgn * 0.175, 1.415, -0.012), w.x * (0.42 + 0.05 * am * sin(f)));
  } else if (ch == 3.0 || ch == 4.0) {
    rx(p, n, vec3(sgn * 0.235, 1.135, -0.034), w.y * (0.16 + am * (0.22 + 0.2 * sin(f)) + run * 1.4));
    rx(p, n, vec3(sgn * 0.175, 1.415, -0.012), w.x * (0.4 * am * sin(f)));
  } else if (ch == 5.0) { // 일하는 손 (전 부치기·담기)
    float t = uTimeV * (2.2 + 1.6 * iA.z) + iA.z * 40.0, on = smoothstep(-0.3, 0.4, sin(uTimeV * 0.37 + iA.z * 19.0));
    p += w.x * on * vec3(0.022 * sin(t), 0.03 * sin(t * 1.7), 0.026 * cos(t));
  } else if (ch == 6.0) { // 고개 돌리기
    float a = w.x * (0.34 * sin(uTimeV * 0.31 + iA.z * 50.0) + 0.16 * sin(uTimeV * 0.83 + iA.z * 21.0)), c = cos(a), s = sin(a);
    p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s); n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s);
  }
  float up = smoothstep(0.85, 1.35, p.y);
  float tw = 0.07 * am * sin(ph) * (up - 0.35);
  float ct = cos(tw), st = sin(tw);
  p.xz = vec2(p.x * ct + p.z * st, p.z * ct - p.x * st);
  p.z += up * (0.012 + 0.05 * run) * am;
  p.x += 0.012 * am * sin(ph + 1.57);
  p.y += 0.02 * am * cos(2.0 * ph + 0.4) - 0.015 * am + 0.004 * sin(uTimeV * 1.4 + iA.z * 30.0) * up * (1.0 - min(am, 1.0));
}
`;

export function crowdMaterial() {
  return streetMaterial({
    key: "crowd",
    vertHead: "uniform float uTimeV;\n" + GAIT + "attribute vec3 iT; attribute vec3 iB; attribute vec3 iH; varying vec3 vC; flat varying float vM; varying float vAO; varying vec3 vL;",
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
  // 카메라 바로 앞을 막는 행인은 점점이 비켜 줌
  if (length(vViewPosition) < 1.9 && fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711, 0.00584)))) > smoothstep(1.0, 1.9, length(vViewPosition))) discard;
  diffuseColor.rgb *= 1.0 + cl * (vn(vL.xy * 260.0 + vL.z * 90.0) - 0.5) * 0.22 * (1.0 - smoothstep(2.0, 9.0, d)) + (vn(vL.xy * 9.0) - 0.5) * 0.1;
  sRough = vM > 3.5 ? 0.52 : vM > 2.5 ? 0.42 : 0.88;
  sSpec = vM > 2.5 && vM < 3.5 ? 0.06 : 0.035;
  sAO = 0.55 + 0.45 * smoothstep(0.0, 0.9, vL.y);
  diffuseColor.rgb *= mix(0.3, 1.0, smoothstep(0.004, 0.022, vL.y)); // 신발 밑창
  // 옷감 테두리에 살짝 도는 빛
  float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
  diffuseColor.rgb *= 1.0 + 0.5 * fr * cl;`,
    uniforms: { uTimeV: U.uTime },
  });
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
export const crowdDepth = () => depthMaterial("crowd", "uniform float uTimeV;\n" + GAIT, "vec3 q = vec3(0.0, 1.0, 0.0); pose(transformed, q);", { uTimeV: U.uTime });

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
attribute vec4 iA; // 잎 그림 번호, 씨앗, 잎 많기, 0
void sway(inout vec3 p, vec3 o){ float k = aLimb.x / 255.0; k = k * k * 1.6;
  p.x += k * (sin(uTimeV * 0.9 + o.x * 0.21 + p.y * 0.35) * 0.055 + sin(uTimeV * 2.3 + o.z * 0.4 + p.x * 1.7) * 0.02);
  p.z += k * (cos(uTimeV * 0.7 + o.z * 0.19 + p.y * 0.3) * 0.05 + sin(uTimeV * 2.7 + p.z * 1.9) * 0.018); }
`;
export function treeMaterial(a: Pick<Assets, "leaf">) {
  return streetMaterial(
    {
      key: "tree",
      uniforms: { tLeaf: { value: a.leaf }, uTimeV: U.uTime },
      vertHead: "uniform float uTimeV;\n" + SWAY + "attribute vec3 iT; varying vec3 vC; varying vec2 vUvL; flat varying float vLeaf; flat varying vec4 vI; flat varying vec3 vT; varying vec3 vL;",
      vert: "sway(transformed, instanceMatrix[3].xyz);",
      vertEnd: "vC = aCol.rgb / 255.0; vLeaf = aCol.a; vUvL = aLimb.yz / 255.0; vI = iA; vT = iT; vL = position;",
      fragHead: "uniform sampler2DArray tLeaf; varying vec3 vC; varying vec2 vUvL; flat varying float vLeaf; flat varying vec4 vI; flat varying vec3 vT; varying vec3 vL;",
      frag: `
  if (vLeaf > 0.5) {
    vec4 t = texture(tLeaf, vec3(vUvL, vI.x));
    float px = length(fwidth(vUvL)) * 512.0;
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
    "uniform float uTimeV;\n" + SWAY + "varying vec2 vUvL; flat varying float vLeaf; flat varying float vLay;",
    "sway(transformed, instanceMatrix[3].xyz); vUvL = aLimb.yz / 255.0; vLeaf = aCol.a; vLay = iA.x;",
    { uTimeV: U.uTime, tLeaf: { value: a.leaf } },
    { head: "uniform sampler2DArray tLeaf; varying vec2 vUvL; flat varying float vLeaf; flat varying float vLay;", body: "if (vLeaf > 0.5 && texture(tLeaf, vec3(vUvL, vLay)).a < 0.4) discard;" },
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
  n = 0;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, readonly cap: number, attrs: Record<string, number>, shadow = true, depth?: THREE.Material) {
    const g = new THREE.BufferGeometry();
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
  }
  add(x: number, y: number, z: number, ry: number, s: number, a: Record<string, ArrayLike<number>>, sy = s) {
    if (this.n >= this.cap) return -1;
    const i = this.n++;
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
