/** 걸어보기 재질이 함께 쓰는 값과 셰이더 조각 */
import * as THREE from "three";

export const U = {
  uTime: { value: 0 },
  uNight: { value: 0 }, // 0 낮 ~ 1 밤
  uWet: { value: 0 },
  uRoom: { value: 1 }, // 가게 안 보이기 (비교해 볼 때 0)
  uSnow: { value: 0 },
  uRime: { value: 0 }, // 나무의 눈꽃 (땅에 눈이 없어도)
  uLitter: { value: 0 }, // 길에 떨어진 것: 1 벚꽃잎 · 2 낙엽
  uEye: { value: new THREE.Vector3() },
  uBounce: { value: new THREE.Color(0.2, 0.19, 0.17) }, // 햇빛 받은 땅·벽에서 되튄 빛
  uLamp: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, 0)) }, // 밤: 가까운 가로등 8개 (자리, 세기)
  uHall: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, // 시장 비가림 지붕 토막: 시작 자리, 뻗은 쪽
  uHallP: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, // 반너비, 지붕 높이, 그늘 세기, 트인 끝(1 처음 2 끝)
};

export const NOISE = `
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 h22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * 0.55 + vn(p * 2.3 + 7.1) * 0.29 + vn(p * 5.1 + 3.7) * 0.16; }
`;

/** 둘레가 막힌 만큼 주변광을 줄이고(sAO), 햇빛이 되튀는 빛을 조금 더함 */
export const HALL = `
uniform vec4 uHall[6]; uniform vec4 uHallP[6];
// x: 지붕 그늘, y: 가게 앞 전구 빛 (진열대 둘레가 환하고 통로·천장은 어두움)
vec2 hallAt(vec3 p){
  vec2 h = vec2(0.0);
  for (int i = 0; i < 6; i++) {
    vec4 q = uHallP[i]; if (q.z <= 0.0) break;
    vec2 a = p.xz - uHall[i].xy, d = uHall[i].zw;
    float L = max(dot(d, d), 0.01), t = clamp(dot(a, d) / L, 0.0, 1.0), r = length(a - d * t), m = sqrt(L), e = 99.0, k = floor(q.w);
    if (mod(k, 2.0) > 0.5) e = t * m;
    if (k > 1.5) e = min(e, (1.0 - t) * m);
    float y = p.y - q.y + fract(q.w) * 100.0, in1 = (1.0 - smoothstep(q.x, q.x + 0.4, r)) * (1.0 - smoothstep(q.y - 0.1, q.y + 0.2, p.y));
    h.x = max(h.x, q.z * in1 * mix(0.35, 1.0, smoothstep(0.0, 9.0, e)));
    h.y = max(h.y, in1 * (q.z < 0.06 ? 3.4 + 2.6 * smoothstep(q.x - 5.0, q.x - 2.6, r) : smoothstep(q.x - 5.2, q.x - 3.2, r)) * (1.0 - 0.72 * smoothstep(2.3, 3.6, y)) * (0.55 + 0.45 * smoothstep(0.0, 0.9, y)));
  }
  return h;
}
`;
export const AO = `
  vec2 sHl = hallAt(vW); float sHall = sHl.x, sLit = max(uNight * (1.0 - 0.6 * sHall), sHall * mix(0.7, 0.4, uNight));
  reflectedLight.indirectDiffuse *= mix(sAO, 1.0, 0.5 * uNight) * (1.0 - 0.70 * sHall); // 밤엔 하늘이 아니라 가게·창문 불빛이 비추니 좁은 골목도 덜 어둡게
  reflectedLight.indirectDiffuse += diffuseColor.rgb * uBounce * (1.0 - 0.55 * sAO) * sBounce;
  reflectedLight.indirectSpecular *= sRefl * mix(1.0, sAO, clamp(roughnessFactor * 1.6, 0.0, 1.0));
  reflectedLight.indirectSpecular *= 1.0 - 0.6 * sHall;
  reflectedLight.indirectDiffuse += diffuseColor.rgb * (vec3(0.10, 0.098, 0.092) + vec3(0.42, 0.355, 0.265) * sHl.y) * max(sHall, uNight * step(0.001, sHl.y)) * (0.25 + 0.75 * sAO) * mix(1.0, 0.42, uNight);
  if (sLit > 0.03) {
    vec3 Lk = vec3(0.0), Ls = vec3(0.0);
    vec3 nW = normalize((vec4(normal, 0.0) * viewMatrix).xyz), vWd = normalize(uEye - vW);
    for (int i = 0; i < 8; i++) {
      vec3 q = uLamp[i].xyz - vW; float d2 = dot(q, q);
      if (d2 > 900.0) continue;
      vec3 qn = q * inversesqrt(d2);
      float at = uLamp[i].w / (d2 + 3.0) * smoothstep(900.0, 300.0, d2) * smoothstep(-0.15, 0.55, qn.y);
      Lk += vec3(1.0, 0.80, 0.56) * at * max(0.0, dot(nW, qn));
      Ls += vec3(1.0, 0.80, 0.56) * at * pow(max(0.0, dot(nW, normalize(qn + vWd))), mix(160.0, 8.0, roughnessFactor)) * (1.0 - roughnessFactor);
    }
    reflectedLight.directDiffuse += (diffuseColor.rgb * Lk * mix(0.6, 1.0, sAO) + Ls * 0.5) * sLit;
  }
`;

type Patch = {
  key: string;
  vertHead?: string;
  /** #include <begin_vertex> 뒤 (transformed) */
  vert?: string;
  /** #include <beginnormal_vertex> 뒤 (objectNormal) */
  vertN?: string;
  /** #include <skinning_vertex> 뒤 (뼈대로 옮긴 자리) */
  vertSkin?: string;
  /** #include <project_vertex> 뒤 */
  vertEnd?: string;
  fragHead?: string;
  /** 색·거칠기·금속·법선(nView)·발광 정하기: diffuseColor, sRough, sMetal, sAO, sBounce, sEmis, sSpec, sF90(비스듬히 볼 때 반사) 사용 */
  frag: string;
  uniforms?: Record<string, THREE.IUniform>;
  /** 햇빛 받는 셈 바꾸기: RE_Direct를 새로 정의 (살결·머리카락) */
  light?: string;
};

/** MeshStandardMaterial에 거리 셰이더를 끼움 (그림자·안개·환경 반사는 three 것을 그대로 씀) */
export function streetMaterial(p: Patch, params: THREE.MeshStandardMaterialParameters = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, ...params });
  // 옅기로 덮는 비율만 정하고 화면의 알파는 1로 남김 — 안 그러면 잎 가장자리로 웹 화면 바탕색이 비쳐 하얗게 뜸
  if (m.alphaToCoverage) Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, p.uniforms);
    sh.vertexShader = (p.vertHead ?? "") + "\nvarying vec3 vW;\n" + sh.vertexShader;
    if (p.vertN) sh.vertexShader = sh.vertexShader.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n" + p.vertN);
    if (p.vertSkin) sh.vertexShader = sh.vertexShader.replace("#include <skinning_vertex>", "#include <skinning_vertex>\n" + p.vertSkin);
    if (p.light) sh.fragmentShader = sh.fragmentShader.replace("#include <lights_physical_pars_fragment>", "#include <lights_physical_pars_fragment>\n" + p.light);
    sh.vertexShader = sh.vertexShader
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + (p.vert ?? ""))
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
  vec4 sW = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    sW = instanceMatrix * sW;
  #endif
  vW = (modelMatrix * sW).xyz;
${p.vertEnd ?? ""}`,
      );
    sh.fragmentShader =
      "precision highp sampler2DArray;\nvarying vec3 vW;\nuniform float uTime;\nuniform float uNight;\nuniform float uWet;\nuniform float uRoom;\nuniform float uSnow;\nuniform float uRime;\nuniform float uLitter;\nuniform vec3 uEye;\nuniform vec3 uBounce;\nuniform vec4 uLamp[8];\n" +
      NOISE +
      HALL +
      (p.fragHead ?? "") + "\n" +
      sh.fragmentShader
        .replace("#include <color_fragment>", "float sRough = roughness, sMetal = metalness, sAO = 1.0, sBounce = 1.0, sSpec = 0.04, sF90 = 1.0, sRefl = 1.0;\nvec3 sEmis = vec3(0.0);\nvec3 sN = vec3(0.0);\n")
        .replace("#include <roughnessmap_fragment>", "")
        .replace("#include <metalnessmap_fragment>", "")
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${p.frag}\n  float roughnessFactor = sRough;\n  float metalnessFactor = sMetal;`)
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += sEmis;")
        .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n  material.specularColor = mix(vec3(sSpec), diffuseColor.rgb, sMetal); material.specularF90 *= sF90;")
        .replace("#include <aomap_fragment>", AO);
  };
  m.customProgramCacheKey = () => "kqm-street-" + p.key;
  return m;
}
