/**
 * 디오라마 공통 재질: 바위(결·금·이끼), 물(잔물결·하늘 비침·얕은 물빛·물가 거품), 민무늬 재질의 잔 얼룩, 하늘 반사 그림.
 * 모두 셰이더로 그 자리에서 셈하므로 그림 파일이 없음. 조명을 늘리지 않고 uniform도 몇 개뿐이라 휴대폰에서도 안전.
 */
import * as THREE from "three";
import { DRY_LAWN, dryLawn } from "@/lib/season";
import { mergeVertices, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const NOISE3 = `
float dh(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float dn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(dh(i), dh(i + vec3(1,0,0)), f.x), mix(dh(i + vec3(0,1,0)), dh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(dh(i + vec3(0,0,1)), dh(i + vec3(1,0,1)), f.x), mix(dh(i + vec3(0,1,1)), dh(i + vec3(1,1,1)), f.x), f.y), f.z); }
float df(vec3 p){ return dn(p) * 0.52 + dn(p * 2.13 + 7.1) * 0.29 + dn(p * 4.7 + 3.7) * 0.19; }
`;
const WPOS_V = `#include <project_vertex>
  vec4 dW = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    dW = instanceMatrix * dW;
  #endif
  vDW = (modelMatrix * dW).xyz;`;

/** 셰이더를 끼운 재질. 지도에 놓을 때 복제해도(clone) 셰이더가 따라가게 함 */
export function patched(m: THREE.MeshStandardMaterial, key: string, fn: (s: THREE.WebGLProgramParametersWithUniforms) => void) {
  m.onBeforeCompile = fn;
  m.customProgramCacheKey = () => key;
  m.clone = function (this: THREE.MeshStandardMaterial) {
    const c = new THREE.MeshStandardMaterial().copy(m);
    c.userData = m.userData;
    return patched(c, key, fn) as typeof this;
  };
  return m;
}

/**
 * 바위: 자리(세계 좌표)로 셈하는 화강암 결 — 큰 얼룩, 갈라진 금, 잔 알갱이, 위쪽 이끼, 물가 젖은 밑동.
 * unit: 무늬 한 칸의 크기(m) — 줄인 모형은 작게. moss 0~1, layer: 가로 층(퇴적암·응회암) 세기
 */
export function rockMaterial(color: string, o: { unit?: number; moss?: number; layer?: number; wet?: number; /** 갈라진 금의 진하기 0~1 */ crack?: number; /** 완만한 곳은 이 그림(땅)으로: lo~hi = 위를 보는 정도 */ turf?: { map: THREE.Texture | null; lo: number; hi: number } } = {}) {
  const crk = o.crack ?? 0.55, unit = o.unit ?? 1, moss = o.moss ?? 0.25, layer = o.layer ?? 0, wet = o.wet ?? -99;
  const f = (v: number) => v.toFixed(3), tf = o.turf, C = new THREE.Color(color);
  const m = new THREE.MeshStandardMaterial({ color: tf ? "#ffffff" : color, map: tf?.map ?? null, roughness: 0.94 });
  return patched(m, `dio-rock-${f(unit)}-${f(moss)}-${f(layer)}-${f(wet)}-${f(crk)}${tf ? `-${color}-${tf.lo}-${tf.hi}` : ""}`, (s) => {
    s.vertexShader = "varying vec3 vDW;\n" + s.vertexShader.replace("#include <project_vertex>", WPOS_V);
    s.fragmentShader =
      "varying vec3 vDW;\n" + NOISE3 +
      `float rockH(vec3 q){ float w = df(q * 0.45) ; float c = abs(dn(q * vec3(0.55, 0.32, 0.55) + w * 1.7) - 0.5); float l = ${f(layer)} * (0.5 + 0.5 * sin(q.y * 3.2 + w * 5.0));
  return w * 0.9 + dn(q * 2.7) * 0.28 + dn(q * 8.0) * 0.09 - (1.0 - smoothstep(0.0, 0.05, c)) * ${f(crk * 0.4)} + l * 0.35; }\n` +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
  vec3 rq = vDW / ${f(unit)};
  float rw = df(rq * 0.45), rm = df(rq * 1.9 + 11.0), rg = dn(rq * 13.0) * 0.6 + dn(rq * 29.0) * 0.4;
  float rc = abs(dn(rq * vec3(0.55, 0.32, 0.55) + rw * 1.7) - 0.5);
  float crack = 1.0 - smoothstep(0.0, 0.045, rc);
  float rl = ${f(layer)} * (0.5 + 0.5 * sin(rq.y * 3.2 + rw * 5.0${layer >= 1 ? " + dn(vDW * 0.055) * 16.0 + dn(vDW * 0.21) * 5.0" : ""}));
  vec3 rk = ${tf ? `vec3(${f(C.r)}, ${f(C.g)}, ${f(C.b)})` : "diffuseColor.rgb"} * (0.62 + 0.62 * rw) * (0.82 + 0.36 * rm) * (0.84 + 0.32 * rg);
  rk = mix(rk, rk * vec3(1.12, 1.0, 0.84), smoothstep(0.5, 0.75, rm)); // 누렇게 삭은 자리
  rk *= 1.0 - ${f(crk)} * crack - 0.28 * rl;`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
  {
    vec3 nW0 = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
    float up = smoothstep(0.55, 0.95, nW0.y);
    rk = mix(rk, vec3(0.13, 0.17, 0.07) * (0.6 + rg), ${f(moss)} * up * smoothstep(0.42, 0.62, rm + rw * 0.4));
    rk *= mix(0.72, 1.0, smoothstep(-0.5, 0.35, nW0.y)); // 아래로 파인 곳은 어둡게
    float dw = 1.0 - smoothstep(${f(wet)}, ${f(wet)} + ${f(0.9 * unit)}, vDW.y + rm * ${f(0.5 * unit)});
    rk *= 1.0 - 0.5 * dw;
    ${tf ? `float tfK = smoothstep(${f(tf.lo)}, ${f(tf.hi)}, nW0.y + (rm - 0.5) * 0.22 + (rw - 0.5) * 0.2); rk = mix(rk, diffuseColor.rgb * (0.86 + 0.28 * rg) * (0.9 + 0.2 * rm), tfK);` : ""}
    diffuseColor.rgb = rk;
    float h0 = rockH(rq); vec3 sx = dFdx(vDW), sy = dFdy(vDW);
    float hx = dFdx(h0), hy = dFdy(h0);
    vec3 r1 = cross(sy, nW0), r2 = cross(nW0, sx); float dt = dot(sx, r1);
    float fade = (1.0 - smoothstep(0.12, 0.6, length(fwidth(rq))))${tf ? " * (1.0 - tfK)" : ""};
    vec3 gr = sign(dt) * (hx * r1 + hy * r2) * ${f(unit * 0.55)} * fade;
    vec3 nW1 = normalize(abs(dt) * nW0 - gr + nW0 * 1e-6);
    normal = normalize((viewMatrix * vec4(nW1, 0.0)).xyz);
  }`,
        );
  });
}

/** 깨짐 없는 바윗덩이: 둥근 공을 여러 평면으로 깎고 잔 굴곡을 줌 (같은 방향 = 같은 높이라 틈이 안 생김) */
const bCache = new Map<string, THREE.BufferGeometry>();
export function boulderGeo(seed: number, detail = 4) {
  const key = `${Math.round(seed) % 24}/${detail}`;
  const hit = bCache.get(key);
  if (hit) return hit.clone();
  let a = (Math.round(seed) % 24) * 7919 + 13;
  const r = () => {
    a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff;
    return a / 0x7fffffff;
  };
  const planes = Array.from({ length: 11 }, () => {
    const y = r() * 1.7 - 0.7, t = r() * 6.283, q = Math.sqrt(Math.max(0, 1 - y * y));
    return { n: new THREE.Vector3(Math.cos(t) * q, y, Math.sin(t) * q).normalize(), d: 0.66 + r() * 0.24 };
  });
  const ph = [r() * 6, r() * 6, r() * 6, r() * 6];
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, detail).deleteAttribute("uv").deleteAttribute("normal"), 1e-4);
  const p = g.getAttribute("position") as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let k = 1;
    for (const q of planes) {
      const c = v.dot(q.n);
      if (c > 0.05) k = Math.min(k, q.d / c);
    }
    k *= 1 + 0.05 * Math.sin(v.x * 4.1 + ph[0]) * Math.sin(v.y * 3.7 + ph[1]) + 0.03 * Math.sin(v.z * 8.3 + ph[2] + v.x * 5) + 0.018 * Math.sin(v.y * 15 + ph[3] + v.z * 9);
    v.multiplyScalar(k);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  const out = toCreasedNormals(g, 0.55);
  out.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(out.getAttribute("position").count * 2), 2));
  bCache.set(key, out);
  return out.clone();
}

// ───────── 물

const TIME = { value: 0 };
/** 물 재질을 가려내는 표시 */
export const isWater = (m: THREE.Material | THREE.Material[] | undefined): m is THREE.MeshStandardMaterial => !!m && !Array.isArray(m) && m.userData.water === true;

/**
 * 물: 잔물결 + 비스듬히 볼수록 하늘빛. 창(DioramaView)에서는 물가 그림(uShore: r 뭍까지 가까운 정도, g 바짝 붙은 정도)을 받아
 * 얕은 물빛과 물가 거품을 그림. sea: 바다빛(에메랄드), 아니면 연못·강
 */
export function waterMaterial(night: boolean, o: { deep?: string; shallow?: string; wave?: number } = {}) {
  const deep = new THREE.Color(o.deep ?? "#14566f"), shallow = new THREE.Color(o.shallow ?? "#4fb3ad");
  if (night) {
    deep.multiplyScalar(0.28);
    shallow.multiplyScalar(0.25);
  }
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.12, metalness: 0 });
  const u = { uDeep: { value: deep }, uShal: { value: shallow }, uSky: { value: new THREE.Color(night ? "#1b2a4c" : "#a9cfe6") }, uShore: { value: null as THREE.Texture | null }, uSB: { value: new THREE.Vector4(1, 0, 0, 0) }, uT: TIME, uWv: { value: o.wave ?? 1 } };
  m.userData.water = true;
  m.userData.u = u;
  m.onBeforeRender = () => {
    TIME.value = (performance.now() / 1000) % 3600;
  };
  return patched(m, "dio-water", (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = "varying vec3 vDW;\n" + s.vertexShader.replace("#include <project_vertex>", WPOS_V);
    s.fragmentShader =
      "varying vec3 vDW; uniform vec3 uDeep, uShal, uSky; uniform sampler2D uShore; uniform vec4 uSB; uniform float uT, uWv;\n" + NOISE3 +
      `float wvH(vec2 p){ return dn(vec3(p * 0.16 + vec2(uT * 0.10, uT * 0.05), uT * 0.10)) * 1.0 + dn(vec3(p * vec2(0.42, 0.55) - vec2(uT * 0.13, -uT * 0.09), uT * 0.22)) * 0.42 + dn(vec3(p * 1.5 + vec2(uT * 0.3, 0.0), uT * 0.5)) * 0.13; }\n` +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
  vec2 wp = vDW.xz;
  vec4 sh = uSB.x < 0.5 ? texture2D(uShore, vec2(wp.x, -wp.y) * uSB.y + 0.5) : vec4(0.35, 0.0, 0.0, 1.0);
  float wl = dn(vec3(wp * 0.03, 3.0));
  diffuseColor.rgb = mix(uDeep, uShal, clamp(sh.r * 1.25 + (wl - 0.5) * 0.3, 0.0, 1.0));
  // 거품: 물가를 따라 드나드는 띠 + 바짝 붙은 흰 테두리
  float fw = 0.0;
  if (uSB.x < 0.5) {
    float ns = dn(vec3(wp * 0.55, uT * 0.25)) * 0.6 + dn(vec3(wp * 1.9, uT * 0.4)) * 0.4;
    float ph = sh.r * 5.0 - uT * 0.16 + dn(vec3(wp * 0.05, 1.0)) * 1.6;
    float band = smoothstep(0.80, 0.98, 1.0 - abs(fract(ph) * 2.0 - 1.0)) * smoothstep(0.30, 0.85, sh.r);
    fw = clamp(band * smoothstep(0.40, 0.62, ns) * 0.75 + smoothstep(0.30, 0.62, sh.g + (ns - 0.5) * 0.7) * 0.85, 0.0, 1.0) * uWv;
  }`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
  {
    float px = length(fwidth(wp));
    float am = 0.17 * uWv * (1.0 - smoothstep(0.5, 6.0, px));
    float e = 0.35, h0 = wvH(wp);
    vec3 nW = normalize(vec3((h0 - wvH(wp + vec2(e, 0.0))) / e * am * 3.0, 1.0, (h0 - wvH(wp + vec2(0.0, e))) / e * am * 3.0));
    normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
    float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, uSky, fr * 0.55);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${night ? "0.16, 0.2, 0.28" : "0.93, 0.96, 0.97"}), fw);
    roughnessFactor = mix(roughnessFactor, 0.7, fw);
  }`,
        );
  });
}

/** 민무늬 재질에 아주 옅은 얼룩·먼지: 플라스틱처럼 보이지 않게 (창에서만, 모든 재질이 셰이더 하나를 같이 씀) */
export function grain(m: THREE.MeshStandardMaterial, unit = 1) {
  if (m.userData.grain || m.userData.water || m.transparent || m.metalness > 0.55 || m.roughness < 0.3) return;
  if (m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return;
  m.userData.grain = true;
  const u = { value: unit };
  m.onBeforeCompile = (s) => {
    s.uniforms.uGrain = u;
    s.vertexShader = "varying vec3 vDW;\n" + s.vertexShader.replace("#include <project_vertex>", WPOS_V);
    s.fragmentShader =
      "varying vec3 vDW; uniform float uGrain;\n" + NOISE3 +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
  { vec3 gq = vDW / uGrain; float gp = length(fwidth(gq));
    float g1 = df(gq * 0.23), g2 = dn(gq * 5.0) * 0.6 + dn(gq * 13.0) * 0.4;
    diffuseColor.rgb *= 0.86 + 0.28 * g1 + (g2 - 0.5) * 0.16 * (1.0 - smoothstep(0.05, 0.4, gp)); }`,
      );
  };
  m.customProgramCacheKey = () => "dio-grain";
  m.needsUpdate = true;
}

/** 풀밭 (받침 윗면): 짧은 풀 결 + 마른 자리 */
export function grassMaterial(night: boolean, unit = 1) {
  const m = new THREE.MeshStandardMaterial({ color: dryLawn() ? (night ? "#6b6345" : DRY_LAWN) : night ? "#4f6a3c" : "#7d9a52", roughness: 1 });
  return patched(m, "dio-grass" + unit, (s) => {
    s.vertexShader = "varying vec3 vDW;\n" + s.vertexShader.replace("#include <project_vertex>", WPOS_V);
    s.fragmentShader =
      "varying vec3 vDW;\n" + NOISE3 +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
  { vec3 q = vDW / ${unit.toFixed(3)}; float a = df(q * 0.11), b = dn(q * vec3(2.1, 1.0, 2.6)), c = dn(q * vec3(9.0, 3.0, 11.0));
    float px = 1.0 - smoothstep(0.05, 0.35, length(fwidth(q)));
    diffuseColor.rgb *= 0.72 + 0.5 * a + (b - 0.5) * 0.22 + (c - 0.5) * 0.3 * px;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.32, 1.1, 0.72), smoothstep(0.55, 0.75, df(q * 0.31 + 5.0)) * 0.6); }`,
      );
  });
}

/** 하늘·땅 반사 그림 (유리·청동·물이 까맣게 죽지 않게) */
export function skyEnv(r: THREE.WebGLRenderer, night: boolean) {
  const s = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { n: { value: night ? 1 : 0 } },
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 d; uniform float n;
    void main(){ vec3 v = normalize(d); float y = v.y;
      vec3 day = mix(vec3(0.80, 0.88, 0.96), vec3(0.20, 0.42, 0.78), pow(clamp(y, 0.0, 1.0), 0.55));
      float cl = smoothstep(0.15, 0.6, sin(v.x * 5.0 + v.z * 3.0) * 0.5 + sin(v.z * 9.0 - v.x * 4.0) * 0.3 + sin(v.x * 17.0 + v.y * 11.0) * 0.15) * smoothstep(0.02, 0.35, y);
      day = mix(day, vec3(1.05), cl * 0.55);
      vec3 sun = normalize(vec3(1.4, 2.2, 1.1)); day += vec3(1.0, 0.9, 0.72) * (pow(max(dot(v, sun), 0.0), 180.0) * 14.0 + pow(max(dot(v, sun), 0.0), 9.0) * 0.4);
      vec3 gnd = mix(vec3(0.42, 0.40, 0.36), vec3(0.30, 0.30, 0.26), clamp(-y, 0.0, 1.0));
      day = mix(gnd, day, smoothstep(-0.03, 0.03, y));
      vec3 ng = mix(vec3(0.10, 0.12, 0.22), vec3(0.02, 0.03, 0.08), clamp(y, 0.0, 1.0)); ng = mix(vec3(0.05, 0.045, 0.05), ng, smoothstep(-0.05, 0.05, y));
      ng += vec3(1.0, 0.7, 0.4) * 0.5 * smoothstep(0.09, 0.0, abs(y - 0.03)) * (0.5 + 0.5 * sin(atan(v.z, v.x) * 23.0));
      gl_FragColor = vec4(mix(day, ng, n), 1.0); }`,
  });
  const g = new THREE.SphereGeometry(10, 48, 24);
  s.add(new THREE.Mesh(g, mat));
  const pm = new THREE.PMREMGenerator(r);
  const rt = pm.fromScene(s, 0, 0.1, 100);
  pm.dispose();
  g.dispose();
  mat.dispose();
  return rt;
}

/**
 * 물가 그림: 장면을 위에서 내려다보며 물 높이 아래만 그려, 뒷면이 보이면(덩어리 속) 뭍, 앞면이면 높이로 뭍·바닥을 가림.
 * 두 가지 넓이로 흐려서 r = 뭍까지 멀고 가까움, g = 바짝 붙은 곳
 */
export function shoreMap(r: THREE.WebGLRenderer, root: THREE.Object3D, R: number, waterY: number, skip: (o: THREE.Object3D) => boolean, unit: number) {
  const N = 512;
  const opt = { type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } as const;
  const a = new THREE.WebGLRenderTarget(N, N, opt), b = new THREE.WebGLRenderTarget(N, N, { ...opt, depthBuffer: false }), c = new THREE.WebGLRenderTarget(N, N, { ...opt, depthBuffer: false });
  const top = waterY + 2.2 * unit;
  const land = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { wy: { value: waterY + 0.02 }, top: { value: top } },
    vertexShader: `varying float y;
void main(){ vec4 p = vec4(position, 1.0);
#ifdef USE_INSTANCING
 p = instanceMatrix * p;
#endif
 p = modelMatrix * p; y = p.y; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying float y; uniform float wy, top;
void main(){ if (y > top) discard; float l = (!gl_FrontFacing || y > wy) ? 1.0 : 0.0; gl_FragColor = vec4(l, l, l, 1.0); }`,
  });
  const cam = new THREE.OrthographicCamera(-R, R, R, -R, 1, R * 40 + 4000);
  cam.up.set(0, 0, -1);
  cam.position.set(0, R * 20 + 2000, 0);
  cam.lookAt(0, 0, 0);
  const hid: THREE.Object3D[] = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (o.visible && skip(o)) {
      o.visible = false;
      hid.push(o);
    }
  });
  const sc = new THREE.Scene();
  const par = root.parent;
  sc.add(root);
  sc.overrideMaterial = land;
  const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), sm = r.shadowMap.autoUpdate, tm = r.toneMapping, old = r.getRenderTarget();
  r.shadowMap.autoUpdate = false;
  r.toneMapping = THREE.NoToneMapping;
  r.setClearColor(0x000000, 1);
  r.setRenderTarget(a);
  r.clear();
  r.render(sc, cam);
  sc.remove(root);
  par?.add(root);
  for (const o of hid) o.visible = true;
  const blur = new THREE.ShaderMaterial({
    uniforms: { t: { value: a.texture }, d: { value: new THREE.Vector2() }, k: { value: new THREE.Vector2(1, 1) } },
    vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `varying vec2 v; uniform sampler2D t; uniform vec2 d, k;
    void main(){ float x = 0.0, y = 0.0, w = 0.0; for (int i = -14; i <= 14; i++) { float g = exp(-float(i * i) / 70.0); w += g; x += texture2D(t, v + d * float(i) * k.x).r * g; y += texture2D(t, v + d * float(i) * k.y).g * g; } gl_FragColor = vec4(x / w, y / w, 0.0, 1.0); }`,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blur);
  q.frustumCulled = false;
  const qs = new THREE.Scene();
  qs.add(q);
  const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const wide = Math.min(0.012, (16 * unit) / R / 14), slim = Math.min(0.004, (1.5 * unit) / R / 14);
  blur.uniforms.k.value.set(wide, slim);
  const pass = (from: THREE.Texture, to: THREE.WebGLRenderTarget, x: number, y: number) => {
    blur.uniforms.t.value = from;
    blur.uniforms.d.value.set(x, y);
    r.setRenderTarget(to);
    r.render(qs, qc);
  };
  pass(a.texture, b, 1, 0);
  pass(b.texture, c, 0, 1);
  r.setRenderTarget(old);
  r.setClearColor(cc, ca);
  r.shadowMap.autoUpdate = sm;
  r.toneMapping = tm;
  a.dispose();
  b.dispose();
  land.dispose();
  blur.dispose();
  q.geometry.dispose();
  return c;
}

/** 물 재질에 물가 그림을 물림 */
export function setShore(m: THREE.MeshStandardMaterial, t: THREE.Texture, R: number) {
  m.userData.u.uShore.value = t;
  (m.userData.u.uSB.value as THREE.Vector4).set(0, 1 / (2 * R), 0, 0);
}

/** 위에서 본 겉면 높이표: at(x, z) = 그 자리 맨 위 면의 높이(없으면 -999), wet(x, z) = 맨 위가 물 */
export function heightMap(r: THREE.WebGLRenderer, root: THREE.Object3D, R: number, y0: number, y1: number, skip: (o: THREE.Object3D) => boolean) {
  const N = 384, rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const make = (wet: boolean) =>
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { a: { value: y0 }, b: { value: y1 } },
      vertexShader: `varying float y;
void main(){ vec4 p = vec4(position, 1.0);
#ifdef USE_INSTANCING
 p = instanceMatrix * p;
#endif
 p = modelMatrix * p; y = p.y; gl_Position = projectionMatrix * viewMatrix * p; }`,
      fragmentShader: `varying float y; uniform float a, b;
void main(){ float t = clamp((y - a) / (b - a), 0.0, 1.0) * 255.0; gl_FragColor = vec4(floor(t) / 255.0, fract(t), ${wet ? "1.0" : "0.0"}, 1.0); }`,
    });
  const dry = make(false), wetM = make(true), cam = new THREE.OrthographicCamera(-R, R, R, -R, 1, (y1 - y0) * 2 + 40);
  cam.up.set(0, 0, -1);
  cam.position.set(0, y1 + 10, 0);
  cam.lookAt(0, 0, 0);
  const par = root.parent, sc = new THREE.Scene(), swap: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [], hid: THREE.Object3D[] = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (o.visible && skip(o)) {
      o.visible = false;
      hid.push(o);
      return;
    }
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    swap.push([m, m.material]);
    m.material = isWater(m.material) ? wetM : dry;
  });
  sc.add(root);
  const cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), sm = r.shadowMap.autoUpdate, tm = r.toneMapping, old = r.getRenderTarget();
  r.shadowMap.autoUpdate = false;
  r.toneMapping = THREE.NoToneMapping;
  r.setClearColor(0x000000, 0);
  r.setRenderTarget(rt);
  r.clear();
  r.render(sc, cam);
  const d = new Uint8Array(N * N * 4);
  r.readRenderTargetPixels(rt, 0, 0, N, N, d);
  r.setRenderTarget(old);
  r.setClearColor(cc, ca);
  r.shadowMap.autoUpdate = sm;
  r.toneMapping = tm;
  sc.remove(root);
  par?.add(root);
  for (const [m, q] of swap) m.material = q;
  for (const o of hid) o.visible = true;
  rt.dispose();
  dry.dispose();
  wetM.dispose();
  const ix = (x: number, z: number) => {
    const i = Math.floor((x / (2 * R) + 0.5) * N), j = Math.floor((-z / (2 * R) + 0.5) * N);
    return i < 0 || j < 0 || i >= N || j >= N ? -1 : (j * N + i) * 4;
  };
  return {
    at: (x: number, z: number) => {
      const k = ix(x, z);
      return k < 0 || !d[k + 3] ? -999 : y0 + ((d[k] + d[k + 1] / 255) / 255) * (y1 - y0);
    },
    wet: (x: number, z: number) => {
      const k = ix(x, z);
      return k >= 0 && d[k + 3] > 0 && d[k + 2] > 127;
    },
  };
}

/** 민무늬 초록 땅 → 풀밭 (잎·솔잎처럼 각진 재질은 빼고) */
export function meadow(m: THREE.MeshStandardMaterial, unit = 1) {
  if (m.map || m.transparent || m.flatShading || m.roughness < 0.9 || m.userData.grain) return false;
  const hsl = m.color.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);
  if (hsl.h < 0.19 || hsl.h > 0.42 || hsl.s < 0.16) return false;
  const g = grassMaterial(false, unit), c = m.color.clone();
  m.color.setHSL(0.235 + (hsl.h - 0.25) * 0.25, Math.min(0.34, hsl.s * 0.8), Math.min(0.46, hsl.l * 0.92), THREE.SRGBColorSpace);
  if (dryLawn()) m.color.set(DRY_LAWN);
  m.onBeforeCompile = g.onBeforeCompile;
  m.customProgramCacheKey = g.customProgramCacheKey;
  m.userData.grain = true;
  m.userData.was = c;
  m.needsUpdate = true;
  return true;
}
