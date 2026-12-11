import * as THREE from "three";

/**
 * 만화풍 스타일: 3단 명암(셀 셰이딩) + 화면 후처리 잉크 윤곽선 + 물결 무늬.
 * 장면은 평소처럼 MeshStandardMaterial로 만들고, 만화풍일 때만 같은 설정의
 * MeshToonMaterial로 바꿔 끼운다. 원래 재질은 남겨 두고 매 프레임 색을 옮겨 와서
 * 밤 조명·눈·애니메이션 같은 기존 효과가 그대로 동작한다.
 */

let gradient: THREE.DataTexture | undefined;
function gradientMap() {
  if (gradient) return gradient;
  // 그늘 · 중간 · 밝은 면 (밝은 면을 넓게 → 그림책 느낌)
  const steps = [150, 205, 255, 255];
  const data = new Uint8Array(steps.length * 4);
  steps.forEach((v, i) => data.set([v, v, v, 255], i * 4));
  gradient = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;
  return gradient;
}

/** 만화 셀 그림자: 명암을 2단으로 딱 끊기 (끄면 원래 3단) */
export function setCelHard(hard: boolean) {
  const g = gradientMap();
  const steps = hard ? [128, 128, 255, 255] : [150, 205, 255, 255];
  const d = g.image.data as Uint8Array;
  steps.forEach((v, i) => d.set([v, v, v, 255], i * 4));
  g.needsUpdate = true;
}

export interface ToonPair {
  std: THREE.MeshStandardMaterial;
  toon: THREE.MeshToonMaterial;
  tag: string;
}

function toToon(m: THREE.MeshStandardMaterial): THREE.MeshToonMaterial {
  const t = new THREE.MeshToonMaterial({
    color: m.color,
    map: m.map,
    vertexColors: m.vertexColors,
    emissive: m.emissive,
    emissiveIntensity: m.emissiveIntensity,
    transparent: m.transparent,
    opacity: m.opacity,
    side: m.side,
    depthWrite: m.depthWrite,
    blending: m.blending,
    fog: m.fog,
    gradientMap: gradientMap(),
  });
  // 각진 면 그대로 (MeshToonMaterial에는 속성이 없지만 셰이더는 지원)
  (t as unknown as { flatShading: boolean }).flatShading = m.flatShading;
  if (m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) {
    t.onBeforeCompile = m.onBeforeCompile;
    const key = m.customProgramCacheKey();
    t.customProgramCacheKey = () => "toon-" + key;
  }
  return t;
}

/** root 아래 표준 재질을 만화풍 재질로 바꾼다 */
export function toonify(root: THREE.Object3D, pairs: ToonPair[], tag: string) {
  const made = new Map<THREE.Material, THREE.MeshToonMaterial>();
  const swap = (m: THREE.Material) => {
    if (!(m instanceof THREE.MeshStandardMaterial)) return m;
    let t = made.get(m);
    if (!t) {
      t = toToon(m);
      made.set(m, t);
      pairs.push({ std: m, toon: t, tag });
    }
    return t;
  };
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
  });
}

/** 원래 재질의 바뀐 색·밝기를 만화풍 재질로 옮긴다 (매 프레임) */
export function syncToon(pairs: ToonPair[]) {
  for (const { std, toon } of pairs) {
    toon.color.copy(std.color);
    toon.emissive.copy(std.emissive);
    toon.emissiveIntensity = std.emissiveIntensity;
    toon.opacity = std.opacity;
  }
}

/** 화면 후처리: 색이 갑자기 바뀌는 곳에 잉크 선 + 채도 살짝 올리기 */
export const InkShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTexel: { value: new THREE.Vector2(1 / 1024, 1 / 1024) },
    uInk: { value: new THREE.Color("#2b2118") },
    uStrength: { value: 0.85 },
    uSat: { value: 1.08 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uTexel;
    uniform vec3 uInk;
    uniform float uStrength;
    uniform float uSat;
    varying vec2 vUv;
    vec3 px(float x, float y) {
      vec3 c = texture2D(tDiffuse, vUv + vec2(x, y) * uTexel).rgb;
      return c / (1.0 + c); // 밝기 차이를 고르게 (어두운 밤에도 선이 보이도록)
    }
    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      vec3 tl = px(-1., 1.), t = px(0., 1.), tr = px(1., 1.);
      vec3 l = px(-1., 0.), r = px(1., 0.);
      vec3 bl = px(-1., -1.), b = px(0., -1.), br = px(1., -1.);
      vec3 gx = -tl - 2.0 * l - bl + tr + 2.0 * r + br;
      vec3 gy = -bl - 2.0 * b - br + tl + 2.0 * t + tr;
      float e = length(gx) + length(gy);
      float ink = smoothstep(0.24, 0.52, e) * uStrength;
      vec3 c = base.rgb;
      float g = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(g), c, uSat);
      gl_FragColor = vec4(mix(c, uInk * (0.3 + 0.7 * g / (g + 0.2)), ink), base.a);
    }`,
};

/** 물: 흰 물결 무늬 '〰'가 흩어져 천천히 흐름 */
export const TOON_WATER = { uTime: { value: 0 } };
export function patchToonWater(mat: THREE.MeshStandardMaterial) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, TOON_WATER);
    sh.vertexShader =
      "varying vec3 vWPos2;\n" +
      sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n  vWPos2 = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader =
      "varying vec3 vWPos2;\nuniform float uTime;\n" +
      "float wHash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }\n" +
      sh.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          vec2 p = (vWPos2.xz + vec2(uTime * 6.0, 0.0)) / vec2(110.0, 64.0);
          vec2 cell = floor(p);
          vec2 f = fract(p) - 0.5;
          float h = wHash(cell);
          if (h > 0.62) {
            f += (vec2(wHash(cell + 1.7), wHash(cell + 4.2)) - 0.5) * 0.35;
            float y = f.y - 0.09 * sin(f.x * 18.85 + uTime * 1.5);
            float stroke = (1.0 - smoothstep(0.045, 0.075, abs(y))) * (1.0 - smoothstep(0.22, 0.28, abs(f.x)));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), stroke * 0.9);
          }
        }`,
      );
  };
  mat.customProgramCacheKey = () => "kqm-toon-water";
}
