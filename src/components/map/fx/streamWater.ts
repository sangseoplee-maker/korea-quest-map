/**
 * 물 흐름 셰이더 (직접 만든 도구 — 청계천에 처음 쓰고, 다른 개울에도 쓸 수 있게 따로 뗌)
 *
 * MeshStandardMaterial 위에 얹어서 햇빛·그림자·안개·주변 반사는 three.js 것을 그대로 쓰고, 물에 필요한 것만 더함.
 *  - 흐름: uv.x(물길을 따라 잰 미터) 쪽으로 물결이 실제로 흘러감. 두 장을 엇갈려 섞어(flow map 방식) 이음매가 튀지 않음
 *  - 빠르기: 가운데는 빠르고 물가는 느림. 징검다리·턱 뒤에서는 빨라지며 흰 물살이 생김
 *  - 깊이: 물가는 바닥 자갈이 비치고 가운데는 짙음. 비스듬히 볼수록 하늘빛이 비침(프레넬)
 *
 * 쓰는 법: 꼭짓점마다 uv = (물길을 따라 잰 m, 가로 m), aFlow = (가운데 1 · 물가 0, 물살 0~1) 을 넣고
 *   const w = streamWater({ normalMap, tile: [9, 6] }); 매 프레임 w.uniforms.uT.value = 초
 */
import * as THREE from "three";

export interface StreamWaterOpt {
  /** 잔물결 요철 무늬 (이어 붙는 것) */
  normalMap: THREE.Texture;
  /** 요철 무늬 한 장이 덮는 크기 (m) */
  tile: [number, number];
  /** 가운데 흐름 빠르기 (m/초) */
  speed?: number;
  shallow?: THREE.ColorRepresentation;
  deep?: THREE.ColorRepresentation;
  sky?: THREE.ColorRepresentation;
  /** 낮은 눈높이에서 물에 비치는 물가(벽·풀) 색 */
  bank?: THREE.ColorRepresentation;
}

export function streamWater(o: StreamWaterOpt) {
  const uniforms = {
    uT: { value: 0 },
    uSpd: { value: o.speed ?? 0.9 },
    uTile: { value: new THREE.Vector2(1 / o.tile[0], 1 / o.tile[1]) },
    uShallow: { value: new THREE.Color(o.shallow ?? "#6d8072") },
    uDeep: { value: new THREE.Color(o.deep ?? "#2d413c") },
    uSky: { value: new THREE.Color(o.sky ?? "#93aab6") },
    uBank: { value: new THREE.Color(o.bank ?? "#555a50") },
  };
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", normalMap: o.normalMap, roughness: 0.2, metalness: 0, transparent: true, depthWrite: false });
  m.defines = { ...m.defines, USE_UV: "" };
  m.customProgramCacheKey = () => "streamWater3";
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 aFlow;\nvarying vec2 vFlow;\nvarying vec2 vM;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFlow = aFlow; vM = uv;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec2 vFlow; varying vec2 vM;
uniform float uT, uSpd; uniform vec2 uTile; uniform vec3 uShallow, uDeep, uSky, uBank;
vec3 swN; float swFoam;`,
      )
      .replace(
        "#include <normalmap_pars_fragment>",
        `#include <normalmap_pars_fragment>
vec2 swWave(vec2 q, vec2 d, float r) {
  // 같은 무늬를 반 박자 어긋나게 두 번 흘려 섞음 → 흘러가다 되감기는 순간이 보이지 않음
  float a = fract(uT * r), b = fract(uT * r + 0.5), k = abs(1.0 - 2.0 * a);
  vec2 n0 = texture2D(normalMap, (q - d * a / r) * uTile).xy;
  vec2 n1 = texture2D(normalMap, (q - d * b / r) * uTile + vec2(0.37, 0.19)).xy;
  return mix(n0, n1, k) * 2.0 - 1.0;
}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{
  float mid = smoothstep(0.0, 0.6, vFlow.x), rip = vFlow.y;
  float v = uSpd * mix(0.3, 1.0, mid) * (1.0 + 1.3 * rip);
  vec2 big = swWave(vM, vec2(v, 0.0), 0.16);
  // 잔물결은 고른 빠르기로 한 번만 읽음 (휴대폰에서 그림 읽기 한 번 아낌)
  vec2 fine = texture2D(normalMap, (vM * vec2(2.3, 3.4) + 7.0 - vec2(uT * uSpd * 1.9, uT * 0.06)) * uTile).xy * 2.0 - 1.0;
  vec2 n = big * mix(0.22, 0.5, mid) + fine * (0.22 + 0.85 * rip);
  swN = normalize(vec3(n * 0.8, 1.0));
  // 흰 물살: 물살이 센 곳에서 잔물결 마루만
  float crest = fine.x * 0.6 + fine.y * 0.35 + big.x * 0.5;
  swFoam = smoothstep(0.16, 0.42, crest + rip * 0.34 - 0.2) * rip;
  float glint = smoothstep(0.3, 0.55, crest) * 0.1 * mid;
  diffuseColor.rgb = mix(mix(uShallow, uDeep, mid * 0.85), vec3(0.95, 0.97, 0.96), swFoam * 0.9) + glint;
  diffuseColor.a = max(mix(0.42, 0.8, mid), swFoam * 0.92);
}`,
      )
      .replace("#include <normal_fragment_maps>", "normal = normalize(tbn * swN);")
      .replace(
        "#include <opaque_fragment>",
        `{
  // 해가 정면일 때 물이 통째로 하얗게 뜨지 않게 반짝임을 눌러 줌
  outgoingLight = totalDiffuse + min(totalSpecular, vec3(0.6)) * 0.4 + totalEmissiveRadiance;
  float fr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.2);
  // 비친 방향이 낮으면 물가 벽·풀, 높으면 하늘 → 눈높이에서 물결마다 밝고 어두운 줄이 생김
  float ry = dot(reflect(-normalize(vViewPosition), normal), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
  outgoingLight = mix(outgoingLight, mix(uBank, uSky, smoothstep(0.1, 0.5, ry)), fr * 0.72 * (1.0 - swFoam));
  diffuseColor.a = mix(diffuseColor.a, 1.0, fr * 0.8);
}
#include <opaque_fragment>`,
      );
  };
  let night = false, gain = 1;
  const paint = () => {
    uniforms.uSky.value.set(night ? "#2a3a4c" : (o.sky ?? "#93aab6")).multiplyScalar(gain);
    uniforms.uBank.value.set(night ? "#1c2422" : (o.bank ?? "#555a50")).multiplyScalar(gain);
    uniforms.uDeep.value.set(night ? "#1f3a42" : (o.deep ?? "#2d413c")).multiplyScalar(gain);
    uniforms.uShallow.value.set(night ? "#3d5553" : (o.shallow ?? "#6d8072")).multiplyScalar(gain);
  };
  return {
    material: m,
    uniforms,
    setNight(n: boolean) {
      night = n;
      paint();
    },
    /** 주변 반사(environment)가 없는 장면에서 물빛을 밝힘 (1 = 그대로) */
    setGain(k: number) {
      gain = k;
      paint();
    },
  };
}
